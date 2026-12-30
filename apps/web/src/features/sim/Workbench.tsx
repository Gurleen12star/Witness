import {
  diffHunks,
  diffLines,
  isFilePath,
  MAX_FILES,
  type FilePath,
  type Files,
  type SimRound,
  type Task,
} from "@witness/shared";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useEditorSize } from "../workspace/editor/zoom-state";
import { FontPicker, ZoomButtons } from "../workspace/editor/zoom";
import { Splitter } from "../workspace/Splitter";
import { WALKTHROUGH_AFTER, type LearnSource } from "../workspace/source";
import { AssistantPane } from "./AssistantPane";
import { LiveApp } from "./LiveApp";
import { CommandPalette, type Command } from "./CommandPalette";
import type { Runner } from "./runner";
import type { Session, Update } from "./session";

const CodeEditor = lazy(() =>
  import("../workspace/editor/CodeEditor").then((module) => ({ default: module.CodeEditor })),
);

type Side = "files" | "search";
type Dock = "terminal" | "app" | "changes" | "problems" | "runs";

const WIDTHS_KEY = "witness-sim-widths";
const DOCK_LIMITS = { min: 120, max: 640, start: 208, app: 340 };
const LIMITS = {
  chat: { min: 260, max: 560, start: 340 },
  side: { min: 160, max: 380, start: 208 },
};
function storedWidths(): { chat: number; side: number } {
  try {
    const value = JSON.parse(localStorage.getItem(WIDTHS_KEY) ?? "null") as {
      chat?: number;
      side?: number;
    } | null;
    const fit = (n: unknown, range: { min: number; max: number; start: number }) =>
      typeof n === "number" && Number.isFinite(n)
        ? Math.min(range.max, Math.max(range.min, n))
        : range.start;
    return { chat: fit(value?.chat, LIMITS.chat), side: fit(value?.side, LIMITS.side) };
  } catch {
    return { chat: LIMITS.chat.start, side: LIMITS.side.start };
  }
}

/**
 * The coding screen: the files, the editor with tabs and a split view, a dock below with the
 * terminal, the changes, the problems and every run so far, and the assistant on the right.
 */
export function Workbench({
  round,
  task,
  given,
  session,
  update,
  source,
  runner,
  onTests,
}: {
  round: SimRound;
  task: Task;
  /** The repo as it was handed over: these files stay as they are, apart from the ones to write. */
  given: Files;
  session: Session;
  update: Update;
  source: LearnSource;
  runner: Runner;
  onTests: () => void;
}) {
  const web = task.language !== "python";
  const main = round.write[0] ?? "main.py";
  const [tabs, setTabs] = useState<string[]>(() =>
    [main, web ? "README.md" : "main.py"].filter((p, i, a) => a.indexOf(p) === i && p in given),
  );
  const [active, setActive] = useState<string>(main);
  const [second, setSecond] = useState<string | null>(null);
  // On a narrow screen the code comes first; the rest opens from the rail.
  const [side, setSide] = useState<Side | null>(() => (innerWidth >= 768 ? "files" : null));
  const [chat, setChat] = useState(() => innerWidth >= 1024);
  const [dock, setDock] = useState<Dock | null>(web ? "app" : "terminal");
  const [palette, setPalette] = useState<"files" | "commands" | null>(null);
  const [reveal, setReveal] = useState<{ line: number; at: number } | undefined>(undefined);
  const [widths, setWidths] = useState(storedWidths);
  const from = useRef(widths);
  const [tall, setTall] = useState(web ? DOCK_LIMITS.app : DOCK_LIMITS.start);
  const fromTall = useRef(tall);
  /** Work that's open below: a run shows its app at once. */
  const run = useCallback(() => {
    if (web) setDock((value) => value ?? "app");
    void runner.program();
  }, [runner, web]);
  const [size, setSize] = useEditorSize();
  const paths = Object.keys(session.files).sort(
    (a, b) => rank(a, round) - rank(b, round) || a.localeCompare(b),
  );
  const over = Boolean(session.finished);
  const mine = useCallback(
    (path: string) => round.write.includes(path) || path === "main.py" || !(path in given),
    [round, given],
  );

  useEffect(() => {
    try {
      localStorage.setItem(WIDTHS_KEY, JSON.stringify(widths));
    } catch {
      // The widths last for this visit.
    }
  }, [widths]);

  const open = useCallback((path: string, line?: number) => {
    setTabs((current) => (current.includes(path) ? current : [...current, path]));
    setActive(path);
    if (line) setReveal({ line, at: Date.now() });
  }, []);
  const close = (path: string) => {
    const left = tabs.filter((entry) => entry !== path);
    const next = left.length ? left : [main];
    setTabs(next);
    if (active === path) setActive(next.at(-1) ?? main);
  };
  const write = (path: string, text: string) =>
    update((s) => ({ files: { ...s.files, [path as FilePath]: text } }));
  const remove = (path: string) => {
    update((s) => {
      const files = Object.fromEntries(
        Object.entries(s.files).filter(([name]) => name !== path),
      ) as Files;
      return { files };
    });
    close(path);
    if (second === path) setSecond(null);
  };

  const commands: Command[] = [
    { id: "run", label: "Run the program", keys: "Ctrl Enter", run },
    {
      id: "test",
      label: "Run the tests",
      keys: "Ctrl Shift Enter",
      run: () => void runner.tests(),
    },
    {
      id: "split",
      label: second ? "Close the split view" : "Split the editor",
      run: () => setSecond((path) => (path ? null : active)),
    },
    {
      id: "chat",
      label: chat ? "Hide the assistant" : "Show the assistant",
      run: () => setChat((v) => !v),
    },
    { id: "files", label: "Show the files", run: () => setSide("files") },
    {
      id: "search",
      label: "Search in all files",
      keys: "Ctrl Shift F",
      run: () => setSide("search"),
    },
    ...(web ? [{ id: "app", label: "Show your app", run: () => setDock("app") }] : []),
    { id: "terminal", label: "Show the terminal", keys: "Ctrl J", run: () => setDock("terminal") },
    { id: "changes", label: "Show my changes", run: () => setDock("changes") },
    { id: "problems", label: "Show problems", run: () => setDock("problems") },
    { id: "bigger", label: "Bigger code", run: () => setSize((n) => n + 1) },
    { id: "smaller", label: "Smaller code", run: () => setSize((n) => n - 1) },
    { id: "cases", label: "Write a test case of my own", run: onTests },
  ];

  const onKey = (event: KeyboardEvent) => {
    const mod = event.ctrlKey || event.metaKey;
    if (!mod) return;
    const key = event.key.toLowerCase();
    const act = (run: () => void) => {
      event.preventDefault();
      event.stopPropagation();
      run();
    };
    if (key === "p") act(() => setPalette(event.shiftKey ? "commands" : "files"));
    else if (key === "j") act(() => setDock((value) => (value ? null : "terminal")));
    else if (key === "f" && event.shiftKey) act(() => setSide("search"));
    else if (key === "enter" && event.shiftKey) act(() => void runner.tests());
    else if (key === "enter") act(run);
  };

  const editor = (path: string, first: boolean) => (
    <Suspense
      fallback={
        <pre className="h-full overflow-auto p-4 text-[0.9375rem] [font-family:var(--font-code)]">
          {session.files[path as FilePath]}
        </pre>
      }
    >
      <CodeEditor
        file={path as FilePath}
        value={session.files[path as FilePath] ?? ""}
        onChange={(text) => write(path, text)}
        readOnly={over || !mine(path)}
        fontSize={size}
        marks={NO_MARKS}
        onRun={run}
        reveal={first ? reveal : undefined}
        onBurst={
          session.mode === "timed"
            ? () => void source.integrity(round.id, "burst").catch(() => undefined)
            : undefined
        }
      />
    </Suspense>
  );

  const failing = runner.problems.length;
  const changed = paths.filter(
    (path) => session.files[path as FilePath] !== given[path as FilePath],
  );
  return (
    // Shortcuts work anywhere on this screen; every one also has a button.
    <div
      onKeyDownCapture={onKey}
      className="sim-bench flex h-full min-h-0 min-w-0 overflow-hidden rounded-xl border border-line bg-canvas"
    >
      <nav
        aria-label="Panels"
        className="flex w-11 shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-2"
      >
        <RailButton
          label="Assistant"
          on={chat}
          onClick={() => setChat((v) => !v)}
          path="M10 2.5 12 8l5.5 2L12 12l-2 5.500L8 12l-5.5-2L8 8z"
        />
        <RailButton
          label="Files"
          on={side === "files"}
          onClick={() => setSide((v) => (v === "files" ? null : "files"))}
          path="M4 4.500A1.5 1.5 0 0 1 5.5 3H9l2 2.500h3.500A1.5 1.5 0 0 1 16 7v8.500a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 4 15.500z"
        />
        <RailButton
          label="Search"
          on={side === "search"}
          onClick={() => setSide((v) => (v === "search" ? null : "search"))}
          path="M9 14.500a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11m4-1.5 4 4"
        />
        <RailButton
          label="Commands"
          on={palette === "commands"}
          onClick={() => setPalette("commands")}
          path="m5 6 4 4-4 4M11 14h5"
        />
      </nav>

      {side && (
        <>
          <div
            className="min-h-0 shrink-0 overflow-y-auto bg-surface"
            style={{ width: widths.side }}
          >
            {side === "files" ? (
              <Explorer
                paths={paths}
                active={active}
                mine={mine}
                write={round.write}
                given={given}
                over={over}
                count={paths.length}
                onOpen={open}
                onCreate={(path) => {
                  write(path, "");
                  open(path);
                }}
                onRemove={remove}
              />
            ) : (
              <Search files={session.files} onOpen={open} />
            )}
          </div>
          <Splitter
            label="Files width"
            value={widths.side}
            min={LIMITS.side.min}
            max={LIMITS.side.max}
            grows="right"
            onDragStart={() => {
              from.current = widths;
            }}
            onDrag={(moved) =>
              setWidths((w) => ({ ...w, side: fit(from.current.side + moved, LIMITS.side) }))
            }
            onStep={(direction) =>
              setWidths((w) => ({ ...w, side: fit(w.side + direction * 24, LIMITS.side) }))
            }
          />
        </>
      )}

      <div className="@container/code flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-stretch border-b border-line bg-surface">
          <div
            role="group"
            aria-label="Open files"
            className="flex min-w-0 flex-1 items-stretch overflow-x-auto [scrollbar-width:none]"
          >
            {tabs
              .filter((path) => path in session.files)
              .map((path) => (
                <div
                  key={path}
                  className={`group relative flex shrink-0 items-center border-r border-line ${path === active ? "bg-canvas" : "hover:bg-canvas/60"}`}
                >
                  {path === active && (
                    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-signal" />
                  )}
                  <button
                    type="button"
                    aria-current={path === active ? "true" : undefined}
                    onClick={() => setActive(path)}
                    className={`h-full pr-1.5 pl-3 text-[0.8125rem] whitespace-nowrap ${path === active ? "font-medium" : "text-muted"}`}
                  >
                    {path.split("/").at(-1)}
                  </button>
                  <button
                    type="button"
                    aria-label={`Close ${path}`}
                    onClick={() => close(path)}
                    className="mr-1 grid size-6 place-items-center rounded text-muted hover:bg-surface hover:text-ink"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="size-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    >
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </button>
                </div>
              ))}
          </div>
          <div className="flex shrink-0 items-center gap-1 px-1.5">
            <FontPicker className="hidden @[54rem]/code:inline-flex" />
            <ZoomButtons size={size} onSize={setSize} />
            <button
              type="button"
              aria-pressed={Boolean(second)}
              aria-label="Split the editor"
              title="Split the editor"
              onClick={() => setSecond((path) => (path ? null : active))}
              className="hidden size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink aria-pressed:text-signal @[40rem]/code:grid"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <rect x="3" y="4" width="14" height="12" rx="1.5" />
                <path d="M10 4v12" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => void runner.tests()}
              disabled={Boolean(runner.busy)}
              className="h-8 rounded-md border border-line-strong bg-canvas px-2.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors hover:border-ink disabled:opacity-50"
            >
              {runner.busy === "tests" ? "Testing…" : "Test"}
            </button>
            {runner.busy && runner.canStop ? (
              <button
                type="button"
                onClick={runner.stop}
                className="h-8 rounded-md bg-signal px-2.5 text-[0.8125rem] font-semibold text-on-signal"
              >
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={run}
                disabled={Boolean(runner.busy)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-2.5 text-[0.8125rem] font-semibold text-canvas hover:bg-ink/85"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
                  <path d="M4 2.500v11l9-5.500z" />
                </svg>
                Run
              </button>
            )}
          </div>
        </div>
        {!mine(active) && (
          <p className="shrink-0 border-b border-line bg-surface px-3 py-1.5 text-[0.8125rem] text-muted">
            {active} is given to you, so it can be read but not changed.
          </p>
        )}
        <div className="flex min-h-0 flex-1">
          <div className="min-h-0 min-w-0 flex-1 bg-[var(--code-bg)]">{editor(active, true)}</div>
          {second && second in session.files && (
            <div className="hidden min-h-0 min-w-0 flex-1 flex-col border-l border-line bg-[var(--code-bg)] @[40rem]/code:flex">
              <label className="shrink-0 border-b border-line bg-surface px-2 py-1">
                <span className="sr-only">File in the second editor</span>
                <select
                  value={second}
                  onChange={(event) => setSecond(event.currentTarget.value)}
                  className="h-7 w-full rounded bg-transparent text-[0.8125rem]"
                >
                  {paths.map((path) => (
                    <option key={path}>{path}</option>
                  ))}
                </select>
              </label>
              <div className="min-h-0 flex-1">{editor(second, false)}</div>
            </div>
          )}
        </div>
        {dock && (
          <Splitter
            label="Height of the output"
            value={tall}
            min={DOCK_LIMITS.min}
            max={DOCK_LIMITS.max}
            grows="up"
            onDragStart={() => {
              fromTall.current = tall;
            }}
            onDrag={(moved) => setTall(fit(fromTall.current + moved, DOCK_LIMITS))}
            onStep={(direction) => setTall((h) => fit(h + direction * 24, DOCK_LIMITS))}
          />
        )}
        <div className="shrink-0 border-t border-line">
          <div
            className="flex h-9 items-center gap-1 bg-surface px-2"
            role="group"
            aria-label="Output"
          >
            {(
              [
                ...(web ? [["app", task.language === "node" ? "Server" : "App"] as const] : []),
                ["terminal", "Terminal"],
                ["changes", changed.length ? `Changes (${changed.length})` : "Changes"],
                ["problems", failing ? `Problems (${failing})` : "Problems"],
                ["runs", "Runs"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={dock === id}
                onClick={() => setDock((value) => (value === id ? null : id))}
                className={`h-7 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink ${id === "problems" && failing ? "text-signal" : ""}`}
              >
                {label}
              </button>
            ))}
            {runner.busy && (
              <span role="status" className="ml-auto truncate text-[0.8125rem] text-muted">
                {web
                  ? "Running…"
                  : runner.status === "loading"
                    ? "Starting Python, about ten seconds the first time…"
                    : runner.status === "packages"
                      ? "Downloading the packages your code uses…"
                      : "Running…"}
              </span>
            )}
          </div>
          {web && (
            // Kept while hidden: the app the student was using stays as they left it.
            <div
              hidden={dock !== "app"}
              className="@container/live min-h-0 overflow-y-auto p-2"
              style={{ height: tall }}
            >
              <LiveApp task={task} files={session.files} start={runner.started} compact />
            </div>
          )}
          {dock && dock !== "app" && (
            <div className="min-h-0" style={{ height: tall }}>
              {dock === "terminal" ? (
                <Terminal runner={runner} size={size} web={web} />
              ) : dock === "changes" ? (
                <Changes paths={changed} given={given} files={session.files} onOpen={open} />
              ) : dock === "problems" ? (
                <Problems runner={runner} onOpen={open} onTests={onTests} />
              ) : (
                <Runs runner={runner} />
              )}
            </div>
          )}
        </div>
        {session.mode === "practice" && !over && <Hints id={round.id} source={source} />}
      </div>
      {chat && (
        <>
          <Splitter
            label="Assistant width"
            value={widths.chat}
            min={LIMITS.chat.min}
            max={LIMITS.chat.max}
            grows="left"
            onDragStart={() => {
              from.current = widths;
            }}
            onDrag={(moved) =>
              setWidths((w) => ({ ...w, chat: fit(from.current.chat + moved, LIMITS.chat) }))
            }
            onStep={(direction) =>
              setWidths((w) => ({ ...w, chat: fit(w.chat + direction * 24, LIMITS.chat) }))
            }
          />
          <div className="min-h-0 shrink-0" style={{ width: widths.chat }}>
            <AssistantPane
              round={round}
              session={session}
              update={update}
              source={source}
              onOpen={open}
            />
          </div>
        </>
      )}
      {palette && (
        <CommandPalette
          kind={palette}
          files={paths}
          commands={commands}
          onFile={open}
          onClose={() => setPalette(null)}
        />
      )}
    </div>
  );
}

/** Everything that differs from the repository as it was handed over. */
function Changes({
  paths,
  given,
  files,
  onOpen,
}: {
  paths: string[];
  given: Files;
  files: Files;
  onOpen: (path: string) => void;
}) {
  if (!paths.length)
    return (
      <p className="p-3 text-[0.875rem] text-muted">
        Nothing has changed yet. Every line you or the assistant change shows here.
      </p>
    );
  return (
    <div className="h-full overflow-auto">
      {paths.map((path) => {
        const lines = diffLines(given[path as FilePath] ?? "", files[path as FilePath] ?? "");
        const count = (kind: string) => lines.filter((line) => line.kind === kind).length;
        return (
          <section key={path} aria-label={path} className="border-b border-line last:border-0">
            <h3 className="sticky top-0 flex items-center gap-3 bg-surface px-3 py-1.5 text-[0.8125rem]">
              <button
                type="button"
                onClick={() => onOpen(path)}
                className="min-w-0 truncate font-medium hover:underline"
              >
                {path}
              </button>
              <span className="font-mono text-success">+{count("add")}</span>
              <span className="font-mono text-signal">−{count("remove")}</span>
            </h3>
            <pre className="sim-diff overflow-x-auto text-[0.8125rem] leading-[1.6] [font-family:var(--font-code)]">
              {diffHunks(lines, 2).map((line, i) => (
                <span key={i} data-kind={line?.kind ?? "gap"} className="block min-w-max px-3">
                  {line
                    ? `${line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}  ${line.text}`
                    : "…"}
                </span>
              ))}
            </pre>
          </section>
        );
      })}
    </div>
  );
}

const NO_MARKS: readonly never[] = [];
const fit = (n: number, range: { min: number; max: number }) =>
  Math.round(Math.min(range.max, Math.max(range.min, n)));
/** Files to write come first, then main.py, then the rest; data and notes last. */
const rank = (path: string, round: SimRound) =>
  round.write.includes(path)
    ? 0
    : path === "main.py"
      ? 1
      : /\.md$/i.test(path)
        ? 4
        : path.includes("/")
          ? 3
          : 2;

function RailButton({
  label,
  on,
  onClick,
  path,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
  path: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink aria-pressed:bg-canvas aria-pressed:text-signal"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-[1.125rem]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={path} />
      </svg>
    </button>
  );
}

function Explorer({
  paths,
  active,
  mine,
  write,
  given,
  over,
  count,
  onOpen,
  onCreate,
  onRemove,
}: {
  paths: string[];
  active: string;
  mine: (path: string) => boolean;
  write: string[];
  given: Files;
  over: boolean;
  count: number;
  onOpen: (path: string) => void;
  onCreate: (path: string) => void;
  onRemove: (path: string) => void;
}) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const create = () => {
    const path = name.trim().replace(/^\.?\//, "");
    if (!path) return setNaming(false);
    if (!isFilePath(path))
      return setError("Use letters, digits and a normal ending, such as rules.py or price.js.");
    if (paths.includes(path)) return setError("There's already a file with that name.");
    setNaming(false);
    setName("");
    setError(null);
    onCreate(path);
  };
  return (
    <div className="p-2">
      <div className="flex items-center justify-between px-1.5 pb-1">
        <h3 className="text-[0.8125rem] font-semibold text-muted">Files</h3>
        <button
          type="button"
          disabled={over || count >= MAX_FILES}
          onClick={() => setNaming(true)}
          aria-label="New file"
          title="New file"
          className="grid size-7 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink disabled:opacity-40"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M8 3.500v9M3.5 8h9" />
          </svg>
        </button>
      </div>
      {naming && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
          className="px-1 pb-2"
        >
          <input
            // The box appears because the student asked for it, so the cursor goes there.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            value={name}
            aria-label="Name of the new file"
            aria-invalid={Boolean(error)}
            placeholder="A name, with its ending"
            onChange={(event) => {
              setName(event.currentTarget.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setNaming(false);
                setError(null);
              }
            }}
            onBlur={() => !name.trim() && setNaming(false)}
            className="h-8 w-full rounded-md border border-line-strong bg-canvas px-2 text-[0.8125rem] [font-family:var(--font-code)] focus:border-ink"
          />
          {error && (
            <p role="alert" className="mt-1 text-[0.75rem] text-signal">
              {error}
            </p>
          )}
        </form>
      )}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-px">
        {paths.map((path) => {
          const slash = path.lastIndexOf("/");
          return (
            <li key={path} className="group relative min-w-0">
              <button
                type="button"
                onClick={() => onOpen(path)}
                aria-current={path === active ? "true" : undefined}
                className={`flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left text-[0.8125rem] transition-colors ${path === active ? "bg-canvas font-medium shadow-sm" : "text-muted hover:bg-canvas/70 hover:text-ink"}`}
              >
                <FileIcon path={path} />
                <span className="min-w-0 flex-1 truncate">
                  {slash > 0 && <span className="text-muted">{path.slice(0, slash + 1)}</span>}
                  {path.slice(slash + 1)}
                </span>
                {write.includes(path) ? (
                  <span className="shrink-0 rounded bg-signal-soft px-1.5 text-[0.6875rem] font-semibold text-ink">
                    Write
                  </span>
                ) : (
                  !mine(path) && (
                    <svg
                      aria-label="Read only"
                      viewBox="0 0 16 16"
                      className="size-3 shrink-0 opacity-60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" />
                      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                    </svg>
                  )
                )}
              </button>
              {!(path in given) && !over && (
                <button
                  type="button"
                  aria-label={`Delete ${path}`}
                  onClick={() => onRemove(path)}
                  className="absolute top-1.5 right-1 grid size-5 place-items-center rounded bg-canvas text-muted opacity-0 group-hover:opacity-100 hover:text-signal focus-visible:opacity-100"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  >
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FileIcon({ path }: { path: string }) {
  const kind = /\.py$/.test(path)
    ? { text: "py", tone: "text-[var(--code-function)]" }
    : /\.jsx$/.test(path)
      ? { text: "⚛", tone: "text-[var(--code-function)]" }
      : /\.js$/.test(path)
        ? { text: "js", tone: "text-[var(--code-number)]" }
        : /\.css$/.test(path)
          ? { text: "#", tone: "text-[var(--code-type)]" }
          : /\.(json|csv|ya?ml|toml)$/.test(path)
            ? { text: "{}", tone: "text-[var(--code-number)]" }
            : /\.md$/i.test(path)
              ? { text: "M", tone: "text-[var(--code-type)]" }
              : { text: "·", tone: "text-muted" };
  return (
    <span
      aria-hidden="true"
      className={`w-4 shrink-0 text-center font-mono text-[0.6875rem] font-bold ${kind.tone}`}
    >
      {kind.text}
    </span>
  );
}

function Search({ files, onOpen }: { files: Files; onOpen: (path: string, line: number) => void }) {
  const [text, setText] = useState("");
  const hits = useMemo(() => {
    const wanted = text.trim().toLowerCase();
    if (wanted.length < 2) return [];
    return Object.entries(files)
      .flatMap(([path, body]) =>
        (body ?? "")
          .split("\n")
          .flatMap((line, i) =>
            line.toLowerCase().includes(wanted) ? [{ path, line: i + 1, text: line.trim() }] : [],
          ),
      )
      .slice(0, 120);
  }, [files, text]);
  return (
    <div className="p-2">
      <h3 className="px-1.5 pb-1.5 text-[0.8125rem] font-semibold text-muted">Search</h3>
      <input
        type="search"
        value={text}
        aria-label="Search in all files"
        placeholder="A word in any file"
        onChange={(event) => setText(event.currentTarget.value)}
        className="h-9 w-full rounded-md border border-line-strong bg-canvas px-2.5 text-[0.8125rem] focus:border-ink"
      />
      <p role="status" className="px-1.5 py-2 text-[0.75rem] text-muted">
        {text.trim().length < 2 ? "Type two letters or more." : `${hits.length} found`}
      </p>
      <ul className="grid gap-px">
        {hits.map((hit) => (
          <li key={`${hit.path}-${hit.line}`}>
            <button
              type="button"
              onClick={() => onOpen(hit.path, hit.line)}
              className="w-full min-w-0 rounded-md px-2 py-1.5 text-left hover:bg-canvas"
            >
              <span className="block truncate text-[0.75rem] text-muted">
                {hit.path}, line {hit.line}
              </span>
              <span className="block truncate text-[0.8125rem] [font-family:var(--font-code)]">
                {hit.text}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Terminal({ runner, size, web }: { runner: Runner; size: number; web: boolean }) {
  const [text, setText] = useState("");
  const [past, setPast] = useState<string[]>([]);
  const [at, setAt] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [runner.lines.length]);
  const TONE = {
    in: "font-semibold text-ink",
    out: "text-ink",
    err: "text-signal",
    ok: "text-success",
    image: "",
  } as const;
  return (
    <div
      className="flex h-full min-h-0 flex-col [font-family:var(--font-code)]"
      style={{ fontSize: Math.max(12, size - 2) }}
    >
      <div
        ref={box}
        role="log"
        aria-label="Terminal"
        className="min-h-0 flex-1 overflow-auto px-3 py-2 leading-[1.6]"
      >
        {runner.lines.length === 0 && (
          <p className="text-muted">
            Press Run, or type {runner.start}. {web && "To ask your server, type curl /health. "}
            Type help to see every command.
          </p>
        )}
        {runner.lines.map((line) =>
          line.kind === "image" ? (
            <img
              key={line.id}
              src={line.text}
              alt="A chart your program drew"
              className="my-2 max-w-full rounded-lg border border-line bg-white"
            />
          ) : (
            <p key={line.id} className={`break-words whitespace-pre-wrap ${TONE[line.kind]}`}>
              {line.kind === "in" ? `$ ${line.text}` : line.text || " "}
            </p>
          ),
        )}
      </div>
      <form
        className="flex shrink-0 items-center gap-2 border-t border-line px-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          setPast((list) => [text, ...list].slice(0, 40));
          setAt(-1);
          runner.command(text);
          setText("");
        }}
      >
        <span aria-hidden="true" className="text-signal">
          $
        </span>
        <input
          value={text}
          aria-label="Terminal command"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          onChange={(event) => setText(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            const next = Math.max(
              -1,
              Math.min(past.length - 1, at + (event.key === "ArrowUp" ? 1 : -1)),
            );
            setAt(next);
            setText(next < 0 ? "" : (past[next] ?? ""));
          }}
          className="h-9 min-w-0 flex-1 bg-transparent outline-none"
        />
      </form>
    </div>
  );
}

function Problems({
  runner,
  onOpen,
  onTests,
}: {
  runner: Runner;
  onOpen: (path: string, line?: number) => void;
  onTests: () => void;
}) {
  if (runner.problems.length === 0)
    return <p className="p-4 text-[0.875rem] text-muted">Nothing wrong in the last run.</p>;
  return (
    <ul className="h-full overflow-y-auto p-2">
      {runner.problems.map((problem, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() =>
              problem.file === "tests" ? onTests() : onOpen(problem.file, problem.line ?? undefined)
            }
            className="flex w-full min-w-0 items-baseline gap-3 rounded-md px-2.5 py-2 text-left text-[0.875rem] hover:bg-surface"
          >
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-signal" />
            <span className="min-w-0 flex-1 break-words">{problem.text}</span>
            <span className="shrink-0 text-[0.8125rem] text-muted">
              {problem.file === "tests"
                ? "Test"
                : problem.line
                  ? `${problem.file}, line ${problem.line}`
                  : problem.file}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Every run so far, with the steps the program printed: an agent's trace, in order. */
function Runs({ runner }: { runner: Runner }) {
  if (runner.runs.length === 0)
    return (
      <p className="p-4 text-[0.875rem] text-muted">
        Each run is kept here with the steps it took.
      </p>
    );
  return (
    <ol className="h-full overflow-y-auto p-2">
      {runner.runs.map((run, i) => (
        <li key={run.id} className="rounded-md px-2.5 py-2 text-[0.875rem]">
          <details open={i === 0}>
            <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3">
              <span className={`font-semibold ${run.ok ? "text-success" : "text-signal"}`}>
                {run.what}
              </span>
              <span className="min-w-0 break-words">{run.note}</span>
              <span className="ml-auto text-[0.8125rem] text-muted tabular-nums">{run.ms} ms</span>
            </summary>
            {run.steps.length > 0 ? (
              <ol className="mt-1.5 grid gap-1 border-l-2 border-line pl-3">
                {run.steps.map((step, k) => (
                  <li
                    key={k}
                    className="text-[0.8125rem] break-words [font-family:var(--font-code)]"
                  >
                    {step.trim().replace(/^[-*>]\s*/, "")}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1 text-[0.8125rem] text-muted">It printed no steps.</p>
            )}
          </details>
        </li>
      ))}
    </ol>
  );
}

/** Practice only: three hints, one at a time, from the server so they can't be read early. */
function Hints({ id, source }: { id: string; source: LearnSource }): ReactNode {
  const [hints, setHints] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    source.task(id).then(
      ({ task }) => {
        if (!live) return;
        setHints(task.hintsTaken);
        setLeft(task.hintsLeft);
      },
      () => live && setLeft(null),
    );
    return () => {
      live = false;
    };
  }, [id, source]);
  if (left === null) return null;
  return (
    <details className="shrink-0 border-t border-line text-[0.875rem]">
      <summary className="cursor-pointer px-3 py-2 font-medium">
        Hints {hints.length > 0 && `(${hints.length} taken)`}
      </summary>
      <div className="max-h-40 overflow-y-auto px-3 pb-3">
        <ol className="grid list-decimal gap-1.5 pl-5">
          {hints.map((hint) => (
            <li key={hint} className="break-words">
              {hint}
            </li>
          ))}
        </ol>
        {left > 0 && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              source.takeHint(id).then(
                (result) => {
                  setHints(result.hintsTaken);
                  setLeft(result.hintsLeft);
                },
                () => setError("The hint didn't load. Try again."),
              );
            }}
            className="mt-2 h-8 rounded-md border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
          >
            {hints.length ? "Another hint" : "Take a hint"}
          </button>
        )}
        {error && (
          <p role="alert" className="mt-1 text-signal">
            {error}
          </p>
        )}
        <p className="mt-2 text-[0.8125rem] text-muted">
          The full solution opens after you solve it, or after {WALKTHROUGH_AFTER} honest tries.
        </p>
      </div>
    </details>
  );
}
