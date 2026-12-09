import type { PublicTask } from "@witness/content";
import {
  FILE_NAMES,
  nodesForLine,
  type CheckResult,
  type FileName,
  type Files,
  type Flowchart,
  type FlowNode,
} from "@witness/shared";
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
import { ReplayPanel } from "./output/ReplayPanel";
import { Runner, type LogLine, type RunResult } from "./run/runner";
import type { LearnSource, RunSummary } from "./source";
import type { EditorState } from "./Workspace";

const FlowEditor = lazy(() =>
  import("./flow/FlowEditor").then((module) => ({ default: module.FlowEditor })),
);

export type CodeAreaControls = {
  /** Runs the code and its visible tests, as the Run button does. */
  run: () => void;
  /** Runs the code for a submission (no history entry: the submission is kept instead). */
  runForSubmit: () => Promise<RunResult | null>;
  /** Shows a submission's results (hidden tests included) and keeps its run for replay. */
  showSubmission: (results: CheckResult[]) => void;
  /** Opens an earlier run, read-only, ready to replay (a test's answers, after the results). */
  openRun: (id: string) => void;
};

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
  /** Lets the workspace run the code (its keyboard shortcut) and show submissions. */
  controls?: Ref<CodeAreaControls>;
  /** Tells the coach about each run, so it can talk about what happened. */
  onRan?: (result: RunResult) => void;
  /** Where the cursor is, for the coach. */
  onCursor?: (file: FileName, line: number) => void;
};

const runnerSrc = "../runner/index.html";
const NO_MARKS: readonly LineMark[] = [];

type Viewing = { files: Files; flowchart: Flowchart | null; label: string };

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
  controls,
  onRan,
  onCursor,
}: Props) {
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const files = viewing?.files ?? editor.files;
  const flowchart = viewing ? viewing.flowchart : editor.flowchart;
  const readOnly = locked || viewing !== null;
  const names = FILE_NAMES.filter((name) => files[name] !== undefined);
  const [active, setActive] = useState<FileName>(names[0] ?? "index.html");
  const file: FileName = names.includes(active) ? active : (names[0] ?? "index.html");
  const [runner] = useState(() => new Runner());
  const [result, setResult] = useState<RunResult | null>(null);
  const [replayed, setReplayed] = useState<RunResult | null>(null);
  const [step, setStep] = useState(0);
  const [history, setHistory] = useState<RunSummary[]>([]);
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
  const hasPage = files["index.html"] !== undefined;
  const wantsFlow = Boolean(flowchart) || Boolean(task?.flowchartRequired);
  const editableFlow = mode === "task" && Boolean(task?.flowchartRequired) && !readOnly;

  const frameRef = useCallback((frame: HTMLIFrameElement | null) => runner.attach(frame), [runner]);
  useEffect(() => {
    runner.connect();
    const stop = runner.subscribe((message) => {
      // Only what the latest run prints after it finished (a click on its page).
      if (message.run !== lastRun.current || !runFinished.current) return;
      if (message.type === "error") {
        setLive((lines) => [
          ...lines,
          { level: "error", text: String(message.message), at: null, uncaught: true },
        ]);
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

  const refreshHistory = useCallback(() => {
    if (!refId) return;
    source.runs(refId).then(setHistory, () => undefined);
  }, [refId, source]);
  useEffect(refreshHistory, [refreshHistory]);

  /** Runs some files; `record` makes it a Run the student asked for (tests, history, replay). */
  const execute = useCallback(
    async (target: Files, record: "run" | "submit" | false) => {
      setRunning(true);
      runFinished.current = false;
      const checks = record ? (task?.visibleChecks ?? []) : [];
      try {
        const outcome = await runner.run(target, checks);
        lastRun.current = outcome.id;
        runFinished.current = true;
        // Lines printed during the run are in the result; only later ones (clicks) are live.
        setLive([]);
        setResult((previous) =>
          record ? outcome : { ...outcome, results: previous?.results ?? [] },
        );
        if (record) {
          setReplayed(outcome);
          setStep(0);
          setMinimised(false);
          setTab(
            checks.length
              ? "tests"
              : outcome.logs.length || target["index.html"] === undefined
                ? "console"
                : "preview",
          );
          onRan?.(outcome);
        }
        if (record === "run" && refId) {
          source
            .recordRun({
              refId,
              mode,
              files: target,
              flowchart: editor.flowchart,
              results: outcome.results,
            })
            .then(refreshHistory, () => undefined);
        }
        return outcome;
      } finally {
        setRunning(false);
      }
    },
    [runner, task, onRan, refId, source, mode, editor.flowchart, refreshHistory],
  );

  // The page redraws as the student types (not recorded).
  const page = editor.files["index.html"];
  const style = editor.files["style.css"];
  const script = editor.files["script.js"];
  useEffect(() => {
    if (page === undefined || readOnly) return;
    const timer = setTimeout(() => void execute(editor.files, false), 700);
    return () => clearTimeout(timer);
    // Only the files' text: re-running when `execute` changes identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, style, script, readOnly]);

  /** Opens an earlier run: its code, read-only, run again to replay it step by step. */
  const openRun = useCallback(
    async (id: string) => {
      try {
        const saved = await source.run(id);
        setViewing({
          files: saved.files,
          flowchart: saved.flowchart,
          label: new Date(saved.createdAt).toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
          }),
        });
        const outcome = await execute(saved.files, false);
        setReplayed({ ...outcome, results: saved.results });
        setStep(0);
        setTab("replay");
      } catch {
        // The list refreshes; an old run that's gone simply doesn't open.
        refreshHistory();
      }
    },
    [source, execute, refreshHistory, setViewing, setReplayed, setStep, setTab],
  );

  useImperativeHandle(
    controls,
    () => ({
      run: () => {
        if (!readOnly) void execute(editor.files, "run");
      },
      runForSubmit: () => (readOnly ? Promise.resolve(null) : execute(editor.files, "submit")),
      showSubmission: (results) => {
        setResult((previous) => (previous ? { ...previous, results } : previous));
        setReplayed((previous) => (previous ? { ...previous, results } : previous));
        setTab("tests");
        setMinimised(false);
        refreshHistory();
      },
      openRun: (id) => void openRun(id),
    }),
    [execute, editor.files, readOnly, refreshHistory, openRun],
  );

  function closeRun() {
    setViewing(null);
    setReplayed(result);
    setStep(0);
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

  // While replaying, the step's line is lit in the editor and its boxes in the flowchart.
  const replaying = tab === "replay" && !minimised && replayed !== null;
  const current = replaying ? replayed.steps[step] : undefined;
  const replayFile =
    current && (FILE_NAMES as readonly string[]).includes(current.f)
      ? (current.f as FileName)
      : null;
  const replayAt = current?.l ?? 0;
  const replayLine = useMemo(
    () => (replayFile ? { file: replayFile, line: replayAt } : null),
    [replayFile, replayAt],
  );
  const replayNodes =
    replayLine &&
    flowchart &&
    replayLine.file === (files["script.js"] !== undefined ? "script.js" : "index.html")
      ? nodesForLine(flowchart, replayLine.line)
      : [];
  const allMarks: LineMark[] = [
    ...(viewing ? [] : errorMarks),
    ...marks,
    ...(picked?.lines?.length ? [{ file, lines: picked.lines, tone: "focus" as const }] : []),
    ...(replayLine
      ? [{ file: replayLine.file, lines: [replayLine.line], tone: "focus" as const }]
      : []),
  ];

  // Following a replay: the step's file opens and its line comes into view.
  const followed = useRef("");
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
    ...(replayed || history.length ? (["replay"] as const) : []),
  ];
  const lit = [...(picked ? [picked.id] : []), ...replayNodes];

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
          onClick={() => void execute(editor.files, "run")}
          disabled={running || readOnly}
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
              value={files[file] ?? ""}
              onChange={(value) => {
                if (!viewing) onChange({ ...editor, files: { ...editor.files, [file]: value } });
              }}
              readOnly={readOnly}
              fontSize={fontSize}
              marks={allMarks}
              onPasteBlocked={onPasteBlocked}
              onRun={() => {
                if (!readOnly) void execute(editor.files, "run");
              }}
              onCursor={(line) => {
                setCursorLine(line);
                onCursor?.(file, line);
              }}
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
                    chart={flowchart}
                    onChange={(chart) => onChange({ ...editor, flowchart: chart })}
                    readOnly={false}
                    cursorLine={cursorLine}
                    onSelect={pickNode}
                    active={replayNodes}
                  />
                </Suspense>
              ) : flowchart ? (
                <div className="min-h-0 flex-1 overflow-auto p-3">
                  <p className="mb-2 text-[0.75rem] text-muted">Click a box to see its lines.</p>
                  <FlowchartView
                    chart={flowchart}
                    active={lit}
                    onSelect={(id) =>
                      pickNode(flowchart.nodes.find((node) => node.id === id) ?? null)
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
            emptyTests={
              mode === "task" ? "Run your code to check it against the tests." : "No tests here."
            }
            replay={
              replayed ? (
                <ReplayPanel
                  result={replayed}
                  step={Math.min(step, Math.max(0, replayed.steps.length - 1))}
                  onStep={(next) => setStep(Math.max(0, Math.min(next, replayed.steps.length - 1)))}
                  checks={task?.visibleChecks ?? []}
                  css={replayed.files["style.css"] ?? ""}
                  history={history}
                  onOpenRun={(id) => void openRun(id)}
                  viewing={viewing ? { label: viewing.label, onBack: closeRun } : null}
                />
              ) : (
                <div className="p-3 text-[0.875rem] text-muted">
                  <p>Run your code to replay it step by step, or open an earlier run.</p>
                  <ul className="mt-2 grid gap-1">
                    {history.slice(0, 10).map((entry) => (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() => void openRun(entry.id)}
                          className="text-ink underline underline-offset-2"
                        >
                          {entry.kind === "submit" ? "Submitted" : "Ran"} at{" "}
                          {new Date(entry.createdAt).toLocaleTimeString()}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            }
          />
        </div>
      </div>
    </div>
  );
}
