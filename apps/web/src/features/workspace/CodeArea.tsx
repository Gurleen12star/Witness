import type { PublicTask } from "@witness/content";
import { FILE_NAMES, type FileName, type FlowNode } from "@witness/shared";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { CodeEditor, type LineMark } from "./editor/CodeEditor";
import { MOD } from "./editor/keys";
import { FlowchartView } from "./flow/FlowchartView";
import { OutputDock, type OutputTab } from "./output/OutputDock";
import { Runner, type LogLine, type RunResult } from "./run/runner";
import type { LearnSource } from "./source";
import type { EditorState } from "./Workspace";

const FlowEditor = lazy(() =>
  import("./flow/FlowEditor").then((module) => ({ default: module.FlowEditor })),
);

type Props = {
  editor: EditorState;
  onChange: (next: EditorState) => void;
  mode: "lesson" | "task";
  /** The lesson or task being worked on, for recording runs. */
  refId: string | null;
  task: PublicTask | null;
  locked: boolean;
  source: LearnSource;
  fontSize: number;
  onPasteBlocked?: (() => void) | undefined;
  /** Extra lines to light up (Witty's edits). */
  marks?: readonly LineMark[];
  /** Task controls beside Run: hints and Submit. */
  actions?: ReactNode;
  /** Called after each Run, with what it produced. */
  onRan?: (result: RunResult) => void;
  /** A replay panel to show in the output, and the step it's on. */
  replay?: {
    panel: ReactNode;
    line: { file: FileName; line: number } | null;
    nodes: string[];
  } | null;
  /** Lets the workspace run the code (its keyboard shortcut). */
  controls?: Ref<CodeAreaControls>;
  /** The output tab to open, asked for from outside (replay). */
  openTab?: { tab: OutputTab; at: number } | undefined;
};

export type CodeAreaControls = { run: () => void };

const runnerSrc = "../runner/index.html";
const NO_MARKS: readonly LineMark[] = [];

/** The middle column: files, the flowchart beside them, and the output below. */
export function CodeArea({
  editor,
  onChange,
  mode,
  refId,
  task,
  locked,
  source,
  fontSize,
  onPasteBlocked,
  marks = NO_MARKS,
  actions,
  onRan,
  replay,
  controls,
  openTab,
}: Props) {
  const names = FILE_NAMES.filter((name) => editor.files[name] !== undefined);
  const [active, setActive] = useState<FileName>(names[0] ?? "index.html");
  const file: FileName = names.includes(active) ? active : (names[0] ?? "index.html");
  const [runner] = useState(() => new Runner());
  const [result, setResult] = useState<RunResult | null>(null);
  const [live, setLive] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<OutputTab>(names.includes("index.html") ? "preview" : "console");
  const [minimised, setMinimised] = useState(false);
  const [dock, setDock] = useState(40);
  const [cursorLine, setCursorLine] = useState(1);
  const [picked, setPicked] = useState<FlowNode | null>(null);
  const [reveal, setReveal] = useState<{ line: number; at: number }>();
  const [showFlow, setShowFlow] = useState(true);
  const lastRun = useRef(0);
  const runFinished = useRef(false);
  const column = useRef<HTMLDivElement>(null);
  const hasPage = editor.files["index.html"] !== undefined;
  const wantsFlow = Boolean(editor.flowchart) || Boolean(task?.flowchartRequired);
  const editableFlow = mode === "task" && Boolean(task?.flowchartRequired) && !locked;

  const frameRef = useCallback((frame: HTMLIFrameElement | null) => runner.attach(frame), [runner]);
  useEffect(() => {
    runner.connect();
    const stop = runner.subscribe((message) => {
      // Only what the latest run prints after it finished (a click on its page).
      if (message.run !== lastRun.current || !runFinished.current) return;
      if (message.type === "error") {
        setLive((lines) => [...lines, { level: "error", text: String(message.message), at: null }]);
      } else if (message.type === "log") {
        const level =
          typeof message.level === "string" ? (message.level as LogLine["level"]) : "log";
        setLive((lines) => [...lines, { level, text: String(message.text), at: null }]);
      }
    });
    return () => {
      stop();
      runner.dispose();
    };
  }, [runner]);

  const run = useCallback(
    async (record: boolean) => {
      setRunning(true);
      runFinished.current = false;
      const checks = record ? (task?.visibleChecks ?? []) : [];
      try {
        const outcome = await runner.run(editor.files, checks);
        lastRun.current = outcome.id;
        runFinished.current = true;
        // Lines printed during the run are in the result; only later ones (clicks) are live.
        setLive([]);
        setResult((previous) =>
          record ? outcome : { ...outcome, results: previous?.results ?? [] },
        );
        if (record) {
          setMinimised(false);
          setTab(checks.length ? "tests" : outcome.logs.length || !hasPage ? "console" : "preview");
          onRan?.(outcome);
          if (refId) {
            void source
              .recordRun({
                refId,
                mode,
                files: editor.files,
                flowchart: editor.flowchart,
                results: outcome.results,
              })
              .catch(() => undefined);
          }
        }
      } finally {
        setRunning(false);
      }
    },
    [runner, task, editor.files, editor.flowchart, hasPage, onRan, refId, source, mode],
  );

  // The page redraws as the student types (not recorded).
  const page = editor.files["index.html"];
  const style = editor.files["style.css"];
  const script = editor.files["script.js"];
  useEffect(() => {
    if (page === undefined || locked) return;
    const timer = setTimeout(() => void run(false), 700);
    return () => clearTimeout(timer);
    // Only the files' text: re-running when `run` changes identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, style, script, locked]);

  // The workspace's keyboard shortcut runs the code from anywhere on the page.
  useImperativeHandle(controls, () => ({ run: () => (locked ? undefined : void run(true)) }), [
    run,
    locked,
  ]);

  // A tab asked for from outside opens once per request (adjusted while rendering).
  const [shownTab, setShownTab] = useState(openTab?.at);
  if (openTab && openTab.at !== shownTab) {
    setShownTab(openTab.at);
    setTab(openTab.tab);
    setMinimised(false);
  }

  const errorMarks = useMemo<LineMark[]>(() => {
    const lines = new Map<FileName, Set<number>>();
    const add = (name: string, line: number) => {
      if (!(FILE_NAMES as readonly string[]).includes(name)) return;
      const set = lines.get(name as FileName) ?? new Set<number>();
      set.add(line);
      lines.set(name as FileName, set);
    };
    for (const problem of result?.problems ?? []) add(problem.file, problem.line);
    for (const line of result?.logs ?? [])
      if (line.level === "error" && line.at) add(line.at.f, line.at.l);
    return [...lines].map(([name, set]) => ({
      file: name,
      lines: [...set],
      tone: "error" as const,
    }));
  }, [result]);

  const replayLine = replay?.line ?? null;
  const allMarks: LineMark[] = [
    ...errorMarks,
    ...marks,
    ...(picked?.lines?.length ? [{ file, lines: picked.lines, tone: "focus" as const }] : []),
    ...(replayLine
      ? [{ file: replayLine.file, lines: [replayLine.line], tone: "focus" as const }]
      : []),
  ];

  // Following a replay: the step's file opens and its line comes into view.
  const followed = useRef<string>("");
  useEffect(() => {
    if (!replayLine) return;
    const key = `${replayLine.file}:${replayLine.line}`;
    if (key === followed.current) return;
    followed.current = key;
    setActive(replayLine.file);
    setReveal({ line: replayLine.line, at: Date.now() });
  }, [replayLine]);

  function pickNode(node: FlowNode | null) {
    setPicked(node);
    const first = node?.lines?.[0];
    if (first) setReveal({ line: first, at: Date.now() });
  }

  function jump(name: string, line: number) {
    if ((FILE_NAMES as readonly string[]).includes(name)) setActive(name as FileName);
    setReveal({ line, at: Date.now() });
  }

  function onSeparatorKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowUp") setDock((value) => Math.min(75, value + 5));
    else if (event.key === "ArrowDown") setDock((value) => Math.max(20, value - 5));
    else return;
    event.preventDefault();
  }

  function onSeparatorDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const box = column.current?.getBoundingClientRect();
    if (!box) return;
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    const move = (moveEvent: PointerEvent) => {
      const share = ((box.bottom - moveEvent.clientY) / box.height) * 100;
      setDock(Math.min(75, Math.max(20, share)));
    };
    const stop = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", stop);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", stop);
  }

  const outputTabs: OutputTab[] = [
    ...(hasPage ? (["preview"] as const) : []),
    "console",
    ...(task ? (["tests"] as const) : []),
    ...(replay ? (["replay"] as const) : []),
  ];
  const lit = [...(picked ? [picked.id] : []), ...(replay?.nodes ?? [])];

  return (
    <div ref={column} className="flex h-full min-h-0 flex-col" data-tour="code">
      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-1 border-b border-line bg-surface px-2 py-1">
        <div
          role="tablist"
          aria-label="Files"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {names.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={name === file}
              onClick={() => setActive(name)}
              className="h-8 shrink-0 rounded-md px-2.5 font-mono text-[0.8125rem] text-muted hover:text-ink aria-selected:bg-canvas aria-selected:text-ink aria-selected:shadow-[inset_0_-2px_0_var(--signal)]"
            >
              {name}
            </button>
          ))}
        </div>
        {wantsFlow && (
          <button
            type="button"
            aria-pressed={showFlow}
            onClick={() => setShowFlow((value) => !value)}
            className="h-8 shrink-0 rounded-md px-2 text-[0.8125rem] text-muted hover:text-ink aria-pressed:text-ink"
          >
            Flowchart
          </button>
        )}
        {actions}
        <button
          type="button"
          onClick={() => void run(true)}
          disabled={running || locked}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-ink px-3 text-[0.8125rem] font-semibold text-canvas transition-opacity hover:bg-ink/85 disabled:opacity-50"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            <path d="M4.5 3v10l8-5z" />
          </svg>
          Run
          <span className="hidden font-mono text-[0.6875rem] font-normal opacity-70 xl:inline">
            {MOD}↵
          </span>
        </button>
      </div>

      <div className="@container flex min-h-0 flex-1 flex-col">
        <div
          className="flex min-h-0 flex-col @2xl:flex-row"
          style={{ flex: `1 1 ${minimised ? 100 : 100 - dock}%` }}
        >
          <div role="tabpanel" aria-label={file} className="min-h-[140px] min-w-0 flex-1">
            <CodeEditor
              file={file}
              value={editor.files[file] ?? ""}
              onChange={(value) =>
                onChange({ ...editor, files: { ...editor.files, [file]: value } })
              }
              readOnly={locked}
              fontSize={fontSize}
              marks={allMarks}
              onPasteBlocked={onPasteBlocked}
              onRun={() => void run(true)}
              onCursor={setCursorLine}
              reveal={reveal}
            />
          </div>
          {wantsFlow && showFlow && (
            <aside
              aria-label="Flowchart"
              className="flex h-[45%] min-h-[180px] shrink-0 flex-col border-t border-line bg-surface @2xl:h-auto @2xl:min-h-0 @2xl:w-[42%] @2xl:border-t-0 @2xl:border-l"
            >
              {editableFlow ? (
                <Suspense
                  fallback={
                    <p className="p-4 text-[0.875rem] text-muted">Opening the flowchart…</p>
                  }
                >
                  <FlowEditor
                    chart={editor.flowchart}
                    onChange={(flowchart) => onChange({ ...editor, flowchart })}
                    readOnly={false}
                    cursorLine={cursorLine}
                    onSelect={pickNode}
                    active={replay?.nodes ?? []}
                  />
                </Suspense>
              ) : editor.flowchart ? (
                <div className="min-h-0 flex-1 overflow-auto p-3">
                  <p className="mb-2 text-[0.75rem] text-muted">Click a box to see its lines.</p>
                  <FlowchartView
                    chart={editor.flowchart}
                    active={lit}
                    onSelect={(id) =>
                      pickNode(editor.flowchart?.nodes.find((node) => node.id === id) ?? null)
                    }
                  />
                </div>
              ) : (
                <p className="p-4 text-[0.875rem] text-muted">No flowchart yet.</p>
              )}
            </aside>
          )}
        </div>
        {!minimised && (
          // A focusable separator is the ARIA window splitter: arrow keys and dragging resize.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize the output"
            aria-valuenow={Math.round(dock)}
            aria-valuemin={20}
            aria-valuemax={75}
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            onKeyDown={onSeparatorKey}
            onPointerDown={onSeparatorDrag}
            className="h-1.5 shrink-0 cursor-row-resize touch-none bg-line hover:bg-signal/50 focus-visible:bg-signal focus-visible:outline-none"
          />
        )}
        <div
          className="min-h-10 shrink-0"
          style={{ flex: minimised ? "0 0 auto" : `0 0 ${dock}%` }}
        >
          <OutputDock
            tab={outputTabs.includes(tab) ? tab : (outputTabs[0] ?? "console")}
            onTab={setTab}
            tabs={outputTabs}
            frameRef={frameRef}
            runnerSrc={runnerSrc}
            result={result}
            live={live}
            running={running}
            minimised={minimised}
            onMinimise={setMinimised}
            onLine={jump}
            replay={replay?.panel}
            emptyTests={
              mode === "task" ? "Run your code to check it against the tests." : "No tests here."
            }
          />
        </div>
      </div>
    </div>
  );
}
