import { FileIcon } from "./FileIcon";
import { FileTree } from "./FileTree";
import type { ExecResult, PublicTask } from "@witness/content";
import {
  ENTRY_FILE,
  isFrameworkLanguage,
  isEngineLanguage,
  isServerLanguage,
  givenCases,
  isOwnResult,
  paramNames,
  readyToRun,
  withOwn,
  type OwnCase,
  solveLanguage,
  FILE_NAMES,
  isFilePath,
  languageOfFiles,
  MAX_FILES,
  resolvePath,
  type CheckResult,
  type FilePath,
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
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { CodeEditor, type Explained, type HoverExplain, type LineMark } from "./editor/CodeEditor";
import { FlowchartView } from "./flow/FlowchartView";
import type { Layout } from "./layout";
import { TestcasePanel } from "./output/TestcasePanel";
import { OutputDock, type OutputTab } from "./output/OutputDock";
import { ReplayLauncher } from "./replay/ReplayLauncher";

// The studio loads when a student first opens a replay, not with the editor.
const SimStudio = lazy(() =>
  import("../simulate/SimStudio").then((module) => ({ default: module.SimStudio })),
);
const ReplayStudio = lazy(() =>
  import("./replay/ReplayStudio").then((module) => ({ default: module.ReplayStudio })),
);
import { edgeCases } from "./edge-cases";
import { SolvePicker } from "./SolvePicker";
import { warmPython } from "../python/runtime";
import { simLanguageOf } from "../simulate/sim-language";
import { Runner, RUNNER_SRC, type LogLine, type RunResult } from "./run/runner";
import type { LearnSource, RunSummary } from "./source";
import type { EditorState } from "./Workspace";

const FlowEditor = lazy(() =>
  import("./flow/FlowEditor").then((module) => ({ default: module.FlowEditor })),
);
// Only Node and SQL tasks have these tabs, so the other courses never download them.
const RequestPanel = lazy(() =>
  import("./output/RequestPanel").then((module) => ({ default: module.RequestPanel })),
);
const ResultTable = lazy(() =>
  import("./output/ResultTable").then((module) => ({ default: module.ResultTable })),
);
const OPENING = <p className="p-4 text-[0.875rem] text-muted">Opening…</p>;

export type CodeAreaControls = {
  /** Runs the code and its visible tests, as the Run button does. */
  run: () => void;
  /** Runs the code for a submission (no history entry: the submission is kept instead). */
  runForSubmit: () => Promise<RunResult | null>;
  /** Shows a submission's results (hidden tests included) and keeps its run for replay. */
  showSubmission: (results: CheckResult[]) => void;
  /** Opens an earlier run, read-only, ready to replay (a test's answers, after the results). */
  openRun: (id: string) => void;
  /** Shows a file in the editor, as clicking its tab does (a repo round's explorer). */
  openFile: (name: string) => void;
};

type Props = {
  /** Which of the flowchart and output are open, when the workspace decides. */
  panels?: { flow: boolean; output: boolean; onChange: (patch: Partial<Layout>) => void };
  editor: EditorState;
  onChange: (next: EditorState) => void;
  mode: "lesson" | "task";
  /** The lesson or task being worked on, for recording runs. */
  refId: string | null;
  task: PublicTask | null;
  /** Show the files without letting them be changed (a submitted answer under review). */
  readOnly?: boolean | undefined;
  source: LearnSource;
  fontSize: number;
  onPasteBlocked?: ((kind: "paste" | "drop") => void) | undefined;
  onBurst?: (() => void) | undefined;
  /** Extra lines to light up (Witty's edits). */
  marks?: readonly LineMark[];
  /** Task controls beside Run: hints and Submit. */
  actions?: ReactNode;
  /** Lets the workspace run the code (its keyboard shortcut) and show submissions. */
  controls?: Ref<CodeAreaControls>;
  /** Tells the coach about each run, so it can talk about what happened. */
  onRan?: (result: RunResult) => void;
  /** Where the cursor is, for the coach. */
  onCursor?: (file: FilePath, line: number) => void;
  /** Lessons only: lines of the lesson's examples that ghost text may finish. */
  ghost?: readonly string[] | undefined;
  /** Clicking a keyword or boilerplate line explains it (lessons and practice, never tests). */
  explain?: boolean;
};

const runnerSrc = RUNNER_SRC;
const NO_MARKS: readonly LineMark[] = [];

type Viewing = { files: Files; flowchart: Flowchart | null; label: string };

/** Languages whose answer is a table: a query, a sheet or a report. */
const showsTable = (language: string) =>
  language === "sql" || language === "mysql" || language === "excel" || language === "dax";

/** The middle column: files, the flowchart beside them, and the output below. */
export function CodeArea({
  editor,
  onChange,
  mode,
  refId,
  task,
  source,
  readOnly: fixed = false,
  fontSize,
  onPasteBlocked,
  onBurst,
  marks = NO_MARKS,
  actions,
  controls,
  onRan,
  onCursor,
  panels,
  ghost,
  explain = false,
}: Props) {
  const [explained, setExplained] = useState<Explained | null>(null);
  const [hovered, setHovered] = useState<HoverExplain | null>(null);
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const files = viewing?.files ?? editor.files;
  const flowchart = viewing ? viewing.flowchart : editor.flowchart;
  const readOnly = fixed || viewing !== null;
  // A project shows whatever files the student made, folders first by path; others the usual three.
  const project = Boolean(task?.project);
  // What the code is: a web page, a script, an Express server, a React app or SQL.
  const language = task?.solve ? solveLanguage(files) : (task?.language ?? languageOfFiles(files));
  const server = isServerLanguage(language);
  /** Programs play in the simulation; pages and apps in the page replay. */
  const plays = simLanguageOf(language, files);
  const framework = isFrameworkLanguage(language);
  const engine = isEngineLanguage(language);
  const stack = language === "node" || framework || language === "sql" || server || engine;
  const canAddFiles =
    project || language === "node" || framework || (server && language !== "mysql" && !task?.solve);
  // A script written as modules gives the student every file it imports from.
  const modules =
    !stack && Object.keys(files).some((name) => !(FILE_NAMES as readonly string[]).includes(name));
  const names =
    project || stack || modules
      ? Object.keys(files)
          .filter((name) => files[name] !== undefined)
          // The file the student writes in comes first (server.js, App.jsx), then the rest by name:
          // a task can hand over files such as db.js, which are there to be read and used.
          .sort((a, b) =>
            a === ENTRY_FILE[language] ? -1 : b === ENTRY_FILE[language] ? 1 : a.localeCompare(b),
          )
      : FILE_NAMES.filter((name) => files[name] !== undefined);
  const [active, setActive] = useState<FilePath>(names[0] ?? ENTRY_FILE[language]);
  // When Witty writes in a file, that file opens, so the student sees the tinted lines.
  const [seenMarks, setSeenMarks] = useState(marks);
  if (marks !== seenMarks) {
    setSeenMarks(marks);
    const written = marks.find((mark) => mark.tone === "witty");
    if (written && files[written.file] !== undefined) setActive(written.file);
  }
  const file: FilePath | null = names.includes(active)
    ? active
    : (names[0] ?? (project ? null : ENTRY_FILE[language]));
  const [tree, setTree] = useState(true);
  const tabList = useRef<HTMLDivElement>(null);
  // The open file's tab is always in view, however many tabs the strip holds.
  useEffect(() => {
    tabList.current
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [file, names.length]);
  // The page the preview shows: index.html, or another page a link in it led to.
  const [entry, setEntry] = useState<FilePath>("index.html");
  const [making, setMaking] = useState<string | null>(null);
  const [makeProblem, setMakeProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [runner] = useState(() => new Runner());
  const [result, setResult] = useState<RunResult | null>(null);
  const [replayed, setReplayed] = useState<RunResult | null>(null);
  /** The replay studio, when open: from the start or at the mistake. */
  const [studio, setStudio] = useState<null | { atMistake: boolean }>(null);
  const [history, setHistory] = useState<RunSummary[]>([]);
  const [live, setLive] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<OutputTab>(
    framework
      ? "preview"
      : language === "node"
        ? "request"
        : showsTable(language)
          ? "result"
          : names.includes("index.html")
            ? "preview"
            : task && givenCases(task).length
              ? "cases"
              : "console",
  );
  // The flowchart and output open and close here or from the activity bar; the workspace keeps
  // the choice when it gives `panels`, and this column keeps it otherwise.
  const [ownMinimised, setOwnMinimised] = useState(false);
  const minimised = panels ? !panels.output : ownMinimised;
  const setMinimised = useCallback(
    (value: boolean) => (panels ? panels.onChange({ output: !value }) : setOwnMinimised(value)),
    [panels],
  );
  const [dock, setDock] = useState(40);
  /** Cases the student wrote for this problem, run beside the given ones. */
  const [own, setOwn] = useState<OwnCase[]>([]);
  const given = useMemo(() => (task ? givenCases(task) : []), [task]);
  const [cursorLine, setCursorLine] = useState(1);
  const [picked, setPicked] = useState<FlowNode | null>(null);
  const [reveal, setReveal] = useState<{ line: number; at: number }>();
  const [ownFlow, setOwnFlow] = useState(true);
  const showFlow = panels ? panels.flow : ownFlow;
  const setShowFlow = (next: (value: boolean) => boolean) =>
    panels ? panels.onChange({ flow: next(panels.flow) }) : setOwnFlow(next);
  /** The student opened a tab while the code ran: it stays open when the run is done. */
  const choseTab = useRef(false);
  const lastRun = useRef(0);
  const followLink = useRef<(href: string) => void>(() => undefined);
  const runFinished = useRef(false);
  const column = useRef<HTMLDivElement>(null);
  const hasPage =
    framework || (!stack && (files[entry] !== undefined || files["index.html"] !== undefined));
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
      } else if (message.type === "link") {
        followLink.current(String(message.href ?? ""));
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
    async (target: Files, record: "run" | "submit" | false, page?: FilePath) => {
      setRunning(true);
      runFinished.current = false;
      choseTab.current = false;
      const showTab = (next: OutputTab) => {
        if (!choseTab.current) setTab(next);
      };
      const ready = task ? readyToRun(record === "run" ? withOwn(task, own) : task, target) : null;
      // Without a server the browser runs the further tests of a submission as well.
      const further =
        record === "submit" && source.local && task?.solve && !server
          ? await edgeCases(task.id).catch(() => [])
          : [];
      const checks =
        record && ready
          ? further.length && task?.solve
            ? readyToRun(
                { ...task, solve: { ...task.solve, cases: [...task.solve.cases, ...further] } },
                target,
              ).shown
            : ready.shown
          : [];
      const shown = page ?? (target[entry] !== undefined ? entry : "index.html");
      try {
        if (server) {
          // These run on a server: only when the student asks, and a submit is graded there too.
          if (!record || record === "submit") {
            const empty: RunResult = {
              id: lastRun.current,
              files: target,
              logs: [],
              steps: [],
              problems: [],
              timedOut: false,
              results: [],
              startedAt: Date.now(),
            };
            return empty;
          }
          const draft = { files: target, flowchart: editor.flowchart };
          let done: ExecResult;
          try {
            done = task
              ? await source.exec(task.id, draft, own)
              : await source.snippet(language, target);
          } catch (failure) {
            done = {
              results: [],
              printed: [],
              problems: [failure instanceof Error ? failure.message : "It could not run."],
              table: null,
            };
          }
          const outcome: RunResult = {
            id: ++lastRun.current,
            files: target,
            logs: [
              ...done.problems.map((text): LogLine => ({
                level: "error",
                text,
                at: null,
                uncaught: true,
              })),
              ...done.printed.map((text): LogLine => ({ level: "log", text, at: null })),
            ],
            steps: [],
            problems: [],
            timedOut: false,
            results: done.results.filter((check) => !isOwnResult(check)),
            own: done.results.filter(isOwnResult),
            startedAt: Date.now(),
            ...(done.table ? { table: done.table } : {}),
          };
          setLive([]);
          setResult(outcome);
          setReplayed(outcome);
          setMinimised(false);
          // When nothing could run, the reason is in the console, not among the tests.
          const stopped = done.problems.length > 0 && done.results.length === 0;
          showTab(
            stopped
              ? "console"
              : showsTable(language)
                ? "result"
                : checks.length
                  ? "tests"
                  : "console",
          );
          onRan?.(outcome);
          if (refId) {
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
        }
        // A page or app that talks to a server is shown with the task's pretend one, even when no
        // checks run, so the preview isn't left calling a server that isn't there.
        const api = task?.visibleChecks.find(
          (check) => check.kind === "scenario" && check.api !== undefined,
        );
        const ran = await runner.run(
          ready?.files ?? target,
          checks,
          shown,
          language,
          api?.kind === "scenario" ? api.api : undefined,
        );
        const outcome = {
          ...ran,
          results: ran.results.filter((check) => !isOwnResult(check)),
          own: ran.results.filter(isOwnResult),
          files: target,
        };
        lastRun.current = outcome.id;
        runFinished.current = true;
        // Lines printed during the run are in the result; only later ones (clicks) are live.
        setLive([]);
        setResult((previous) =>
          record ? outcome : { ...outcome, results: previous?.results ?? [] },
        );
        if (record) {
          setReplayed(outcome);
          setMinimised(false);
          showTab(
            checks.length
              ? "tests"
              : framework
                ? "preview"
                : language === "node"
                  ? "request"
                  : showsTable(language)
                    ? "result"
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
    [
      runner,
      task,
      onRan,
      refId,
      source,
      mode,
      editor.flowchart,
      refreshHistory,
      entry,
      language,
      framework,
      server,
      setMinimised,
      own,
    ],
  );

  // A link clicked in the preview opens that page when it's one of the student's own files.
  useLayoutEffect(() => {
    followLink.current = (href) => {
      const path = resolvePath(entry, href);
      if (path && path.endsWith(".html") && files[path] !== undefined) {
        setEntry(path);
        setLive((lines) => [...lines, { level: "info", text: `Opened ${path}`, at: null }]);
        void execute(files, false, path);
      } else {
        setLive((lines) => [
          ...lines,
          {
            level: "info",
            text: path
              ? `This link goes to ${href}, which isn't one of your files yet.`
              : `This link goes to ${href}`,
            at: null,
          },
        ]);
      }
    };
  });

  // The page redraws as the student types (not recorded).
  const filesKey = JSON.stringify(editor.files);
  const shownPage = editor.files[entry] !== undefined ? entry : "index.html";
  const hasShownPage =
    framework || language === "node"
      ? editor.files[ENTRY_FILE[language as keyof typeof ENTRY_FILE]] !== undefined
      : language === "sql"
        ? false
        : editor.files[shownPage] !== undefined;
  // Each language gets ready as soon as the task opens, so the first Run isn't a wait.
  const { local } = source;
  useEffect(() => {
    if (language === "sql") runner.warmSql();
    else if (!local) return;
    else if (language === "python") warmPython();
    else if (language === "java" || language === "cpp")
      void import("../simulate/engine").then((engine) => engine.warmMini());
  }, [language, runner, local]);
  useEffect(() => {
    if (!hasShownPage || readOnly) return;
    const timer = setTimeout(() => void execute(editor.files, false), 700);
    return () => clearTimeout(timer);
    // Only the files' text: re-running when `execute` changes identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filesKey, shownPage, hasShownPage, readOnly]);

  /** Makes a new file in a project, at a path the student types, folders and all. */
  function makeFile(raw: string) {
    // Folders and most files are lower case; a React component keeps its capital: Card.jsx.
    const typed = raw.trim().replace(/^\.?\//, "");
    const cut = typed.lastIndexOf("/") + 1;
    // A React component keeps its capital, and so does a Java or C# class: Card.jsx, Main.java.
    const component = /\.(?:jsx|tsx|vue|java|cs)$/.test(typed);
    const path =
      typed.slice(0, cut).toLowerCase() +
      (component ? typed.slice(cut) : typed.slice(cut).toLowerCase());
    if (!isFilePath(path)) {
      setMakeProblem(
        language === "react"
          ? "Name a component with a capital letter and end it in .jsx: like components/Card.jsx."
          : language === "vue"
            ? "Name a component with a capital letter and end it in .vue: like components/Card.vue."
            : language === "nextjs"
              ? "Use lower-case folders and end in .jsx or .js: like app/about/page.jsx or components/Card.jsx."
              : language === "angular"
                ? "Use lower-case letters, dots and dashes, ending in .ts: like card.component.ts."
                : language === "node"
                  ? "Use lower-case letters, numbers and dashes, folders separated by /, ending in .js: like routes/todos.js."
                  : server
                    ? `Name the file with its extension, like helpers${language === "python" ? ".py" : language === "go" ? ".go" : language === "java" ? "/Helpers.java" : "/Helpers.cs"}.`
                    : "Use lower-case letters, numbers and dashes, folders separated by /, ending in .html, .css or .js: like pages/about.html.",
      );
      return;
    }
    if (files[path] !== undefined) {
      setMakeProblem(`${path} is already there.`);
      return;
    }
    if (names.length >= MAX_FILES) {
      setMakeProblem(`A project can have at most ${MAX_FILES} files.`);
      return;
    }
    onChange({ ...editor, files: { ...editor.files, [path]: "" } });
    setActive(path);
    setMaking(null);
    setMakeProblem(null);
  }

  function deleteFile(path: FilePath) {
    const next: Files = Object.fromEntries(
      Object.entries(editor.files).filter(([name]) => name !== path),
    );
    onChange({ ...editor, files: next });
    setDeleting(false);
    if (entry === path) setEntry("index.html");
  }

  /** Opens an earlier run: its code, read-only, run again to replay it step by step. */
  const openRun = useCallback(
    /** `studio` opens the replay studio too: when the student picked the run themselves. */
    async (id: string, studio = false) => {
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
        setTab("replay");
        if (studio) setStudio({ atMistake: false });
      } catch {
        // The list refreshes; an old run that's gone simply doesn't open.
        refreshHistory();
      }
    },
    [source, execute, refreshHistory, setViewing, setReplayed, setTab, setStudio],
  );

  useImperativeHandle(
    controls,
    () => ({
      run: () => {
        if (!readOnly) void execute(editor.files, "run");
      },
      openFile: (name) => {
        if (editor.files[name] !== undefined) setActive(name);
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
    [execute, editor.files, readOnly, refreshHistory, openRun, setMinimised],
  );

  const closeStudio = useCallback(() => setStudio(null), [setStudio]);
  const firstFailed = replayed?.results.findIndex((entry) => !entry.passed) ?? -1;
  // A script whose output differs opens beside what was expected, at the line that printed it.
  const compares = Boolean(studio?.atMistake && replayed && replayed.steps.length > 0);
  const failedAt = firstFailed < 0 ? null : firstFailed;

  function closeRun() {
    setViewing(null);
    setReplayed(result);
  }

  const errorMarks = useMemo<LineMark[]>(() => {
    const lines = new Map<FilePath, Set<number>>();
    const add = (name: string, line: number) => {
      if (!isFilePath(name)) return;
      const set = lines.get(name) ?? new Set<number>();
      set.add(line);
      lines.set(name, set);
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

  const allMarks: LineMark[] = [
    ...(viewing ? [] : errorMarks),
    ...marks,
    ...(picked?.lines?.length && file
      ? [{ file, lines: picked.lines, tone: "focus" as const }]
      : []),
  ];

  function pickNode(node: FlowNode | null) {
    setPicked(node);
    const first = node?.lines?.[0];
    if (first) setReveal({ line: first, at: Date.now() });
  }

  function jump(name: string, line: number) {
    if (files[name] !== undefined) setActive(name);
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
    ...(language === "node" ? (["request"] as const) : []),
    ...(showsTable(language) ? (["result"] as const) : []),
    "console",
    ...(given.length ? (["cases"] as const) : []),
    ...(task ? (["tests"] as const) : []),
    // Pages, scripts, Python, Java and C++ play line by line; queries and servers don't.
    ...((!stack || plays) && (replayed || history.length) ? (["replay"] as const) : []),
  ];
  const lit = picked ? [picked.id] : [];

  return (
    <div ref={column} className="@container/code flex h-full min-h-0 flex-col" data-tour="code">
      {/* Two rows that never wrap: the open files, then what you do with them. */}
      <div className="flex h-10 shrink-0 items-stretch border-b border-line bg-[var(--code-gutter)]">
        {canAddFiles && names.length > 0 && (
          <button
            type="button"
            aria-pressed={tree}
            aria-label="Project files"
            title="Project files"
            onClick={() => setTree((value) => !value)}
            className="mx-1 hidden size-8 shrink-0 place-items-center self-center rounded-md text-muted hover:bg-canvas hover:text-ink aria-pressed:text-signal @[44rem]/code:grid"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            >
              <path d="M2.5 5.500a1.500 1.500 0 0 1 1.500-1.500h3.200l1.800 2h7a1.500 1.500 0 0 1 1.500 1.500v7a1.500 1.500 0 0 1-1.500 1.500H4a1.500 1.500 0 0 1-1.500-1.500z" />
            </svg>
          </button>
        )}
        <div
          ref={tabList}
          role="tablist"
          aria-label="Files"
          className="flex min-w-0 flex-1 items-stretch overflow-x-auto [scrollbar-width:none]"
        >
          {names.map((name) => {
            const slash = name.lastIndexOf("/");
            return (
              <button
                key={name}
                type="button"
                role="tab"
                title={name}
                aria-selected={name === file}
                onClick={() => {
                  setActive(name);
                  setDeleting(false);
                }}
                className="relative inline-flex shrink-0 items-center gap-1.5 border-r border-line px-3.5 font-mono text-[0.8125rem] text-muted transition-colors hover:text-ink aria-selected:bg-[var(--code-bg)] aria-selected:text-ink aria-selected:shadow-[inset_0_2px_0_var(--signal)]"
              >
                <FileIcon name={name} />
                {/* One flex item, so the tab's name reads as the path with no gap in it. */}
                <span>
                  {slash >= 0 && <span className="text-muted">{name.slice(0, slash + 1)}</span>}
                  {name.slice(slash + 1)}
                </span>
              </button>
            );
          })}
        </div>
        {task?.solve && (
          <SolvePicker
            task={task.id}
            fn={task.solve.fn}
            files={files}
            disabled={readOnly || running}
            onFiles={(next) => onChange({ ...editor, files: next })}
          />
        )}
        {canAddFiles && !readOnly && (
          <div className="flex shrink-0 items-center gap-0.5 border-l border-line px-1">
            <button
              type="button"
              onClick={() => {
                setMaking((value) => (value === null ? "" : null));
                setMakeProblem(null);
              }}
              aria-expanded={making !== null}
              aria-label="New file"
              title="New file"
              className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink aria-expanded:bg-canvas aria-expanded:text-signal"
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
                <path d="M8 3v10M3 8h10" />
              </svg>
            </button>
            {file && (
              <button
                type="button"
                onClick={() => (deleting ? deleteFile(file) : setDeleting(true))}
                onBlur={() => setDeleting(false)}
                aria-label={deleting ? `Delete ${file}?` : "Delete file"}
                title={deleting ? undefined : `Delete ${file}`}
                className={`inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md text-[0.8125rem] font-medium ${deleting ? "bg-signal px-2.5 text-on-signal" : "text-muted hover:bg-canvas hover:text-ink"}`}
              >
                {deleting ? (
                  "Delete?"
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2.5 4.5h11M6 4.5V3h4v1.5M4 4.5l.7 8.5h6.6l.7-8.5" />
                  </svg>
                )}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex h-11 min-w-0 shrink-0 items-center gap-1 overflow-x-auto border-b border-line bg-canvas px-2 [scrollbar-width:none]">
        {wantsFlow && (
          <button
            type="button"
            aria-pressed={showFlow}
            onClick={() => setShowFlow((value) => !value)}
            title="Flowchart"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[0.8125rem] font-medium text-muted hover:bg-surface hover:text-ink aria-pressed:text-signal"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path d="M5.500 2h5v3h-5zM8 5v2.500M8 7.500l3 2.500-3 2.500-3-2.500zM11 10h2.500v3.500M5 10H2.500v3.500" />
            </svg>
            <span className="sr-only @[42rem]/code:not-sr-only">Flowchart</span>
          </button>
        )}
        {actions}
        {refId !== null && (plays !== null || (replayed !== null && replayed.steps.length > 0)) && (
          <button
            type="button"
            onClick={() => setStudio({ atMistake: false })}
            disabled={running}
            title="Play your code line by line"
            className="order-[97] ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-2.5 text-[0.8125rem] font-semibold text-ink hover:border-ink disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.5 3h5M2.5 8h3M2.5 13h5M9 5.500v5l4.500-2.500z" />
            </svg>
            <span className="sr-only @[30rem]/code:not-sr-only">Simulate</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => void execute(editor.files, "run")}
          disabled={running || readOnly}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          className="group order-[98] inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-ink px-3 text-[0.8125rem] font-semibold text-canvas transition hover:bg-ink/85 active:translate-y-px disabled:opacity-50"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            <path d="M4.5 3v10l8-5z" />
          </svg>
          Run
        </button>
      </div>

      {canAddFiles && making !== null && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            makeFile(making);
          }}
          className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-canvas px-3 py-2"
        >
          <label htmlFor="new-file" className="text-[0.8125rem] font-medium text-ink">
            File path
          </label>
          <input
            id="new-file"
            value={making}
            onChange={(event) => setMaking(event.target.value)}
            placeholder={
              language === "react"
                ? "components/Card.jsx"
                : language === "vue"
                  ? "components/Card.vue"
                  : language === "nextjs"
                    ? "app/about/page.jsx"
                    : language === "angular"
                      ? "card.component.ts"
                      : language === "node"
                        ? "routes/todos.js"
                        : "pages/about.html"
            }
            autoComplete="off"
            spellCheck={false}
            aria-invalid={makeProblem ? true : undefined}
            aria-describedby={makeProblem ? "new-file-problem" : undefined}
            className="h-8 min-w-0 flex-1 basis-40 rounded-md border border-line-strong bg-canvas px-2 font-mono text-[0.8125rem] text-ink"
          />
          <button
            type="submit"
            className="h-8 shrink-0 rounded-md bg-ink px-3 text-[0.8125rem] font-semibold text-canvas hover:bg-ink/85"
          >
            Make it
          </button>
          {makeProblem && (
            <p id="new-file-problem" role="alert" className="basis-full text-[0.75rem] text-signal">
              {makeProblem}
            </p>
          )}
        </form>
      )}

      <div className="@container flex min-h-0 flex-1 flex-col">
        <div
          className="flex min-h-0 flex-col @2xl:flex-row"
          style={{ flex: `1 1 ${minimised ? 100 : 100 - dock}%` }}
        >
          {canAddFiles && tree && names.length > 0 && (
            <aside className="hidden w-44 shrink-0 flex-col border-r border-line bg-surface @[44rem]:flex">
              <FileTree
                files={files}
                given={task?.starter}
                active={file}
                onOpen={(path) => {
                  setActive(path);
                  setDeleting(false);
                }}
              />
            </aside>
          )}
          <div
            role="tabpanel"
            aria-label={file ?? "No files yet"}
            className="relative min-h-[140px] min-w-0 flex-1"
          >
            {file === null ? (
              <div className="grid h-full place-items-center p-6 text-center">
                <div className="max-w-[36ch]">
                  <p className="font-semibold text-ink">Your project is empty</p>
                  <p className="mt-1 text-[0.875rem] text-muted">
                    Make your first file with <strong className="text-ink">New file</strong>. Type
                    folders with a slash: <span className="font-mono">css/site.css</span>.
                  </p>
                </div>
              </div>
            ) : (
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
                onBurst={onBurst}
                onRun={() => {
                  if (!readOnly) void execute(editor.files, "run");
                }}
                onCursor={(line) => {
                  setCursorLine(line);
                  onCursor?.(file, line);
                }}
                reveal={reveal}
                ghost={ghost}
                onExplain={explain ? setExplained : undefined}
                onHoverExplain={explain ? setHovered : undefined}
              />
            )}
            {hovered && file !== null && <HoverCard hover={hovered} />}
            {explained && <ExplainCard found={explained} onClose={() => setExplained(null)} />}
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
            onTab={(next) => {
              choseTab.current = true;
              setTab(next);
            }}
            tabs={outputTabs}
            frameRef={frameRef}
            runnerSrc={runnerSrc}
            result={result}
            live={live}
            running={running}
            minimised={minimised}
            onMinimise={setMinimised}
            onLine={jump}
            request={
              <Suspense fallback={OPENING}>
                <RequestPanel
                  send={(method, url, body) => runner.request(method, url, body)}
                  ready={result !== null && !result.timedOut && result.problems.length === 0}
                />
              </Suspense>
            }
            cases={
              task && (
                <TestcasePanel given={given} names={paramNames(task)} own={own} onOwn={setOwn} />
              )
            }
            resultView={
              <Suspense fallback={OPENING}>
                <ResultTable
                  table={result?.table}
                  error={result?.logs.find((line) => line.level === "error")?.text}
                  empty="Press Run to see the result here."
                />
              </Suspense>
            }
            emptyTests={
              mode === "task" ? "Run your code to check it against the tests." : "No tests here."
            }
            replay={
              <ReplayLauncher
                result={replayed}
                history={history}
                onOpen={(atMistake) => setStudio({ atMistake })}
                onOpenRun={(id) => void openRun(id, true)}
                viewing={viewing ? { label: viewing.label, onBack: closeRun } : null}
              />
            }
          />
        </div>
      </div>
      {studio && plays && !compares && (
        <Suspense fallback={null}>
          <SimStudio
            files={files}
            language={plays}
            task={task}
            failed={failedAt}
            onClose={closeStudio}
          />
        </Suspense>
      )}
      {studio && (!plays || compares) && replayed && (
        <Suspense fallback={null}>
          <ReplayStudio
            result={replayed}
            checks={task?.visibleChecks ?? []}
            flowchart={null}
            title={task?.title ?? "your code"}
            atMistake={studio.atMistake}
            onClose={() => setStudio(null)}
          />
        </Suspense>
      )}
      <StatusBar
        language={language}
        file={file}
        line={cursorLine}
        running={running}
        result={result}
        readOnly={readOnly}
      />
    </div>
  );
}

const LANGUAGE_NAMES: Record<string, string> = {
  html: "HTML",
  javascript: "JavaScript",
  react: "React (JSX)",
  node: "Node.js",
  sql: "PostgreSQL",
  mongo: "MongoDB",
  python: "Python",
  java: "Java",
  go: "Go",
  csharp: "C#",
  mysql: "MySQL",
};

/** The strip along the bottom, as in an editor: the language, where the cursor is, how it ran. */
function StatusBar({
  language,
  file,
  line,
  running,
  result,
  readOnly,
}: {
  language: string;
  file: string | null;
  line: number;
  running: boolean;
  result: RunResult | null;
  readOnly: boolean;
}) {
  const problems = result
    ? result.problems.length + result.logs.filter((entry) => entry.level === "error").length
    : 0;
  return (
    <div
      aria-label="Status"
      role="status"
      className="flex h-6 shrink-0 items-center gap-4 overflow-hidden border-t border-line bg-surface px-3 font-mono text-[0.6875rem] whitespace-nowrap text-muted"
    >
      <span className="inline-flex items-center gap-1.5 text-ink">
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full ${running ? "animate-pulse bg-signal" : problems > 0 ? "bg-[#dc2626]" : result ? "bg-success" : "bg-line-strong"}`}
        />
        {running
          ? "Running"
          : result
            ? problems > 0
              ? `${problems} problem${problems === 1 ? "" : "s"}`
              : "Ran cleanly"
            : "Ready"}
      </span>
      {readOnly && <span>Read only</span>}
      <span className="ml-auto hidden @[18rem]/code:inline">{file ? `Ln ${line}` : ""}</span>
      {file && !/\.go$/i.test(file) && (
        <span className="hidden @[24rem]/code:inline">
          Spaces: {/\.(py|java|cs)$/i.test(file) ? 4 : 2}
        </span>
      )}
      <span className="hidden @[28rem]/code:inline">UTF-8</span>
      <span className="shrink-0 text-ink">{LANGUAGE_NAMES[language] ?? language}</span>
    </div>
  );
}

/** A small coloured mark for a file's type, as an editor's tabs show. */
const HOVER_KIND: Record<"keyword" | "yours" | "line" | "error", string> = {
  keyword: "Keyword",
  yours: "Yours",
  line: "This line",
  error: "Problem",
};

/**
 * Beside a word the pointer rested on: first a ring that fills while it waits, then a card with
 * what the word means: a keyword, a name the student made, the line, or a problem found there.
 * It never takes the pointer, so moving on simply puts it away.
 */
function HoverCard({ hover }: { hover: HoverExplain }) {
  const box = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState<{ up: boolean; left: number } | null>(null);
  useLayoutEffect(() => {
    const card = box.current;
    const parent = card?.parentElement;
    if (!card || !parent) return;
    const room = parent.clientHeight - (hover.y + hover.height + 8);
    const width = card.offsetWidth;
    setFlip({
      up: room < card.offsetHeight && hover.y > card.offsetHeight,
      left: Math.max(8, Math.min(hover.x, parent.clientWidth - width - 8)),
    });
  }, [hover]);
  if (hover.phase === "waiting") {
    const left = hover.x - 4;
    const remaining = Math.max(200, hover.remainingMs);
    return (
      <span
        aria-hidden="true"
        className="hover-ring pointer-events-none absolute z-20 size-4"
        style={
          { left: left - 8, top: hover.y - 12, "--hover-ms": `${remaining}ms` } as CSSProperties
        }
      >
        <svg viewBox="0 0 20 20" className="size-4 -rotate-90">
          <circle
            cx="10"
            cy="10"
            r="8"
            fill="var(--canvas)"
            stroke="var(--line-strong)"
            strokeWidth="3"
          />
          <circle
            cx="10"
            cy="10"
            r="8"
            fill="none"
            stroke="var(--signal)"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength="100"
            className="hover-ring-fill"
          />
        </svg>
      </span>
    );
  }
  const { found } = hover;
  const error = found.kind === "error";
  return (
    <div
      ref={box}
      role="status"
      aria-live="polite"
      className={`hover-card pointer-events-none absolute z-20 w-[min(22rem,calc(100%-1rem))] rounded-xl border bg-canvas p-3 shadow-[0_16px_32px_-18px_rgb(0_0_0/0.5)] ${
        error ? "border-[#f5b5b5] dark:border-[#7f1d1d]" : "border-line-strong"
      } ${flip?.up ? "hover-card-up" : ""}`}
      style={{
        left: flip?.left ?? hover.x,
        top: flip?.up ? undefined : hover.y + hover.height + 6,
        bottom: flip?.up ? `calc(100% - ${hover.y - 6}px)` : undefined,
        visibility: flip ? "visible" : "hidden",
      }}
    >
      <p className="flex items-center gap-2">
        <span
          className={`rounded-md px-1.5 py-0.5 text-[0.625rem] font-semibold ${
            error
              ? "bg-[#fde8e8] text-[#991b1b] dark:bg-[#3b1414] dark:text-[#fca5a5]"
              : found.kind === "yours"
                ? "bg-success-soft text-ink"
                : "bg-signal-soft text-ink"
          }`}
        >
          {HOVER_KIND[found.kind]}
        </span>
        <span className="min-w-0 truncate font-mono text-[0.875rem] font-semibold">
          {found.title}
        </span>
      </p>
      <p className="mt-1.5 text-[0.8125rem] leading-snug break-words">{found.meaning}</p>
    </div>
  );
}

/**
 * What a clicked keyword or boilerplate line means, in a card over the bottom of the editor.
 * Announced politely; Escape or the close button puts it away.
 */
function ExplainCard({ found, onClose }: { found: Explained; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      role="status"
      aria-live="polite"
      className="explain-card absolute inset-x-3 bottom-3 z-10 flex items-start gap-3 rounded-xl border border-line-strong bg-canvas px-3.5 py-3 shadow-lg sm:right-auto sm:max-w-md"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-signal text-[0.75rem] font-bold text-on-signal"
      >
        ?
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[0.8125rem] font-semibold break-words text-ink">
          {found.title}
          <span className="ml-2 font-sans text-[0.6875rem] font-normal text-muted">
            line {found.line}
          </span>
        </p>
        <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink/85">{found.meaning}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close the explanation"
        className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"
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
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
        </svg>
      </button>
    </div>
  );
}
