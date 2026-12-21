import type { PublicTask, SubmitResult, TaskProgress } from "@witness/content";
import { isPyCheck, type CheckResult, type Files } from "@witness/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeEditor } from "@/features/workspace/editor/CodeEditor";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { RichText } from "@/features/workspace/blocks/RichText";
import type { LearnSource } from "@/features/workspace/source";
import { onPyStatus, runPython, warmPython, type PyStatus } from "@/features/python/runtime";
import { nextStep, placeOf, type AiRoute } from "./model";
import { Tag } from "./parts";
import { DIFFICULTY_TONE } from "./styles";

type Console = {
  kind: "run" | "submit";
  results: CheckResult[];
  printed: string[];
  figures: string[];
  error: string | null;
  submit?: SubmitResult | undefined;
  where: "browser" | "server";
};

type LeftTab = "description" | "hints" | "result";
type BottomTab = "tests" | "result" | "output";

const LOADING: Record<PyStatus, string> = {
  idle: "",
  loading: "Getting Python ready (downloaded once, then cached)…",
  packages: "Loading NumPy, pandas and matplotlib…",
  running: "Running your code…",
};

/**
 * A problem, LeetCode style: the statement on the left; a slim editor with line numbers on the
 * right; tests, results and output underneath. Runs in the browser with Pyodide; the server grades
 * submissions against hidden tests.
 */
export function ProblemRoom({
  id,
  source,
  onSolved,
  onNavigate,
}: {
  id: string;
  source: LearnSource;
  onSolved: () => void;
  onNavigate: (route: AiRoute) => void;
}) {
  const [task, setTask] = useState<PublicTask | null | "missing">(null);
  const [progress, setProgress] = useState<TaskProgress | null>(null);
  const [files, setFiles] = useState<Files>({});
  const [left, setLeft] = useState<LeftTab>("description");
  const [bottom, setBottom] = useState<BottomTab>("tests");
  const [pane, setPane] = useState<"problem" | "code">("problem");
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [status, setStatus] = useState<PyStatus>("idle");
  const [out, setOut] = useState<Console | null>(null);
  const [hints, setHints] = useState<{ taken: string[]; left: number }>({ taken: [], left: 0 });
  const [hintBusy, setHintBusy] = useState(false);
  const started = useRef(0);
  const place = placeOf(id);
  const next = nextStep(id);

  useEffect(() => {
    let live = true;
    started.current = Date.now();
    source.task(id).then(
      ({ task: found, progress: saved }) => {
        if (!live) return;
        setTask(found);
        setProgress(saved);
        setFiles(saved.draft?.files ?? found.starter);
        setHints({ taken: found.hintsTaken, left: found.hintsLeft });
      },
      () => live && setTask("missing"),
    );
    warmPython();
    return () => {
      live = false;
    };
  }, [id, source]);

  useEffect(() => (busy ? onPyStatus(setStatus) : undefined), [busy]);

  // Keep the draft as they type, a moment after the last key.
  useEffect(() => {
    if (!task || task === "missing") return;
    const timer = window.setTimeout(() => {
      void source.saveDraft(id, { files, flowchart: null }).catch(() => undefined);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [files, id, source, task]);

  const code = files["main.py"] ?? "";

  const run = useCallback(async (): Promise<Console | null> => {
    if (!task || task === "missing") return null;
    const checks = task.visibleChecks.filter(isPyCheck);
    const local = await runPython(files, checks, { limitMs: 30_000, figures: true });
    if (!local.unavailable) {
      return {
        kind: "run",
        results: local.results,
        printed: local.printed,
        figures: local.figures,
        error: local.error,
        where: "browser",
      };
    }
    if (source.local) {
      return {
        kind: "run",
        results: [],
        printed: [],
        figures: [],
        error:
          "Python couldn't start in this browser, and the preview has no server. Check your connection and try again.",
        where: "browser",
      };
    }
    const remote = await source.exec(id, { files, flowchart: null });
    return {
      kind: "run",
      results: remote.results,
      printed: remote.printed,
      figures: remote.figures ?? [],
      error: remote.problems.length ? remote.problems.join("\n") : null,
      where: "server",
    };
  }, [files, id, source, task]);

  async function onRun() {
    setBusy("run");
    setBottom("result");
    setPane("code");
    try {
      setOut(await run());
    } catch (error) {
      setOut({
        kind: "run",
        results: [],
        printed: [],
        figures: [],
        error: error instanceof Error ? error.message : "It didn't run.",
        where: "server",
      });
    } finally {
      setBusy(null);
    }
  }

  async function onSubmit() {
    setBusy("submit");
    setBottom("result");
    setPane("code");
    try {
      const ran = source.local ? await run() : null;
      const seconds = Math.round((Date.now() - started.current) / 1000);
      const result = await source.submit(
        id,
        { files, flowchart: null, seconds },
        ran?.results ?? [],
      );
      setOut({
        kind: "submit",
        results: result.results,
        printed: ran?.printed ?? [],
        figures: ran?.figures ?? [],
        error: ran?.error ?? null,
        submit: result,
        where: source.local ? "browser" : "server",
      });
      if (result.solved) onSolved();
      setProgress((p) =>
        p
          ? {
              ...p,
              solved: p.solved || result.solved,
              submitted: true,
              bestPoints: result.bestPoints,
            }
          : p,
      );
    } catch (error) {
      setOut({
        kind: "submit",
        results: [],
        printed: [],
        figures: [],
        error: error instanceof Error ? error.message : "It wasn't submitted.",
        where: "server",
      });
    } finally {
      setBusy(null);
    }
  }

  async function takeHint() {
    setHintBusy(true);
    try {
      const hint = await source.takeHint(id);
      setHints({ taken: hint.hintsTaken, left: hint.hintsLeft });
    } finally {
      setHintBusy(false);
    }
  }

  // Ctrl/Cmd + Enter runs; with Shift it submits.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== "Enter" || busy) return;
      event.preventDefault();
      void (event.shiftKey ? onSubmit() : onRun());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (task === "missing" || !place) {
    return (
      <div className="grid gap-3 py-10 text-center">
        <h1 tabIndex={-1} data-view-heading className="text-[1.5rem] font-semibold outline-none">
          This problem isn&apos;t open yet
        </h1>
        <div>
          <button
            type="button"
            className="text-signal underline"
            onClick={() => onNavigate({ tab: "practice" })}
          >
            Back to practice
          </button>
        </div>
      </div>
    );
  }

  const passed = out?.results.filter((r) => r.passed).length ?? 0;
  const total = out?.results.length ?? 0;

  return (
    <div className="room -mx-4 -mt-6 -mb-16 grid min-w-0 sm:-mx-6 sm:-mt-8">
      {/* Phones and tablets: one pane at a time. */}
      <div
        role="tablist"
        aria-label="Problem or code"
        className="flex border-b border-line bg-canvas px-2 lg:hidden"
      >
        {(["problem", "code"] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={pane === p}
            onClick={() => setPane(p)}
            className={`h-10 px-3 text-[0.875rem] font-medium ${pane === p ? "border-b-2 border-signal text-ink" : "text-muted"}`}
          >
            {p === "problem" ? "Problem" : "Code"}
          </button>
        ))}
      </div>
      <div className="grid min-w-0 gap-2 bg-surface p-2 lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* The problem. */}
        <section
          aria-label="Problem"
          className={`${pane === "problem" ? "flex" : "hidden"} min-h-[70dvh] min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-canvas lg:flex lg:min-h-0`}
        >
          <div className="flex h-10 shrink-0 items-center gap-1 border-b border-line px-2">
            <div role="tablist" aria-label="About the problem" className="flex items-center gap-1">
              <PaneTab on={left === "description"} onClick={() => setLeft("description")}>
                Description
              </PaneTab>
              <PaneTab on={left === "hints"} onClick={() => setLeft("hints")}>
                Hints
              </PaneTab>
              {out?.submit && (
                <PaneTab on={left === "result"} onClick={() => setLeft("result")}>
                  Submission
                </PaneTab>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate({ tab: "learn", course: place.course.id as AiRoute["course"] })
              }
              className="ml-auto truncate px-2 text-[0.78rem] text-muted hover:text-ink"
            >
              {place.course.title}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
            {!task ? (
              <div className="grid gap-3" aria-live="polite">
                <span className="sr-only">Opening the problem…</span>
                <div className="h-7 w-2/3 animate-pulse rounded bg-surface" />
                <div className="h-28 animate-pulse rounded bg-surface" />
              </div>
            ) : left === "description" ? (
              <div className="ai-rise grid min-w-0 gap-4">
                <div className="min-w-0">
                  <h1
                    tabIndex={-1}
                    data-view-heading
                    className="text-[1.375rem] leading-tight font-semibold break-words outline-none"
                  >
                    {task.title}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[0.8125rem] font-semibold capitalize ${DIFFICULTY_TONE[task.difficulty]}`}
                    >
                      {task.difficulty}
                    </span>
                    <Tag>{task.points} points</Tag>
                    {progress?.solved && <Tag tone="success">Solved</Tag>}
                    {task.tags?.map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </div>
                </div>
                <LessonBlocks
                  blocks={task.statement}
                  answered={new Set()}
                  onAnswered={() => undefined}
                  onTry={() => undefined}
                />
                {task.examples.map((example, i) => (
                  <div key={i} className="grid min-w-0 gap-1">
                    <p className="text-[0.875rem] font-semibold">Example {i + 1}</p>
                    <pre className="min-w-0 overflow-x-auto rounded-lg border-l-2 border-line-strong bg-surface px-3 py-2 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap">
                      <span className="font-semibold">Input: </span>
                      {example.input}
                      {"\n"}
                      <span className="font-semibold">Output: </span>
                      {example.output}
                      {example.explanation ? `\n${example.explanation}` : ""}
                    </pre>
                  </div>
                ))}
              </div>
            ) : left === "hints" ? (
              <div className="ai-rise grid gap-3">
                <p className="text-[0.875rem] text-muted">
                  Each hint costs a few points, more for later ones. They point the way; they never
                  give code.
                </p>
                {hints.taken.map((hint, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-line bg-surface px-3 py-2.5 text-[0.9rem]"
                  >
                    <p className="mb-0.5 text-[0.75rem] font-semibold text-muted">Hint {i + 1}</p>
                    <RichText text={hint} />
                  </div>
                ))}
                {hints.left > 0 ? (
                  <button
                    type="button"
                    onClick={() => void takeHint()}
                    disabled={hintBusy}
                    className="h-9 w-fit rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium hover:border-ink disabled:opacity-60"
                  >
                    {hintBusy ? "Opening…" : `Show hint ${hints.taken.length + 1}`}
                  </button>
                ) : (
                  <p className="text-[0.875rem] text-muted">That's every hint.</p>
                )}
              </div>
            ) : out?.submit ? (
              <SubmissionView result={out.submit} next={next} onNavigate={onNavigate} />
            ) : null}
          </div>
          <div className="shrink-0 border-t border-line p-2 lg:hidden">
            <button
              type="button"
              onClick={() => setPane("code")}
              className="h-10 w-full rounded-lg bg-ink text-[0.875rem] font-semibold text-canvas"
            >
              Write the code
            </button>
          </div>
        </section>

        {/* The code. */}
        <section
          aria-label="Code"
          className={`${pane === "code" ? "flex" : "hidden"} min-h-[80dvh] min-w-0 flex-col gap-2 lg:flex lg:min-h-0`}
        >
          <div className="flex min-h-0 flex-[3] flex-col overflow-hidden rounded-xl border border-line bg-canvas">
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-3">
              <span className="font-mono text-[0.78rem] text-muted">main.py</span>
              <span className="text-[0.72rem] text-muted">Python 3</span>
              <button
                type="button"
                onClick={() => task && setFiles(task.starter)}
                disabled={!task}
                className="ml-auto h-7 rounded-md px-2 text-[0.78rem] text-muted hover:bg-surface hover:text-ink"
                title="Put the starting code back"
              >
                Reset code
              </button>
            </div>
            <div className="min-h-[18rem] flex-1">
              <CodeEditor
                file="main.py"
                value={code}
                onChange={(value) => setFiles((current) => ({ ...current, "main.py": value }))}
                readOnly={!task}
                fontSize={14}
                marks={[]}
                onRun={() => void onRun()}
              />
            </div>
          </div>
          <div className="flex min-h-[14rem] flex-[2] flex-col overflow-hidden rounded-xl border border-line bg-canvas">
            <div className="flex h-10 shrink-0 items-center gap-1 border-b border-line px-2">
              <div
                role="tablist"
                aria-label="Tests and output"
                className="flex min-w-0 items-center gap-1"
              >
                <PaneTab on={bottom === "tests"} onClick={() => setBottom("tests")}>
                  Tests
                </PaneTab>
                <PaneTab on={bottom === "result"} onClick={() => setBottom("result")}>
                  Result{out && total ? ` ${passed}/${total}` : ""}
                </PaneTab>
                <PaneTab on={bottom === "output"} onClick={() => setBottom("output")}>
                  Output
                </PaneTab>
              </div>
              <div className="ml-auto flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => void onRun()}
                  disabled={!task || Boolean(busy)}
                  title="Ctrl or ⌘ + Enter"
                  className="h-8 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink disabled:opacity-60"
                >
                  {busy === "run" ? "Running…" : "Run"}
                </button>
                <button
                  type="button"
                  onClick={() => void onSubmit()}
                  disabled={!task || Boolean(busy)}
                  title="Ctrl or ⌘ + Shift + Enter"
                  className="h-8 rounded-lg bg-success px-3 text-[0.8125rem] font-semibold text-on-success transition-transform active:scale-[0.97] disabled:opacity-60"
                >
                  {busy === "submit" ? "Submitting…" : "Submit"}
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-live="polite">
              {busy ? (
                <p className="flex items-center gap-2 text-[0.875rem] text-muted">
                  <span
                    aria-hidden="true"
                    className="size-3 animate-spin rounded-full border-2 border-line-strong border-t-signal"
                  />
                  {LOADING[status] || "Working…"}
                </p>
              ) : bottom === "tests" ? (
                <ul className="grid gap-1.5">
                  {task &&
                    task.visibleChecks.map((check) => (
                      <li
                        key={check.label}
                        className="rounded-lg bg-surface px-3 py-2 text-[0.8125rem]"
                      >
                        {check.label}
                      </li>
                    ))}
                  <li className="px-1 pt-1 text-[0.75rem] text-muted">
                    Hidden tests run when you submit.
                  </li>
                </ul>
              ) : bottom === "result" ? (
                out ? (
                  <Results out={out} />
                ) : (
                  <p className="text-[0.875rem] text-muted">
                    Run your code to see which tests pass.
                  </p>
                )
              ) : out ? (
                <div className="grid gap-2">
                  <pre
                    className={`min-w-0 overflow-x-auto font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap ${out.error ? "text-signal" : ""}`}
                  >
                    {[
                      ...out.printed,
                      ...(out.error && !out.printed.length ? [out.error] : []),
                    ].join("\n") || "(Nothing printed.)"}
                  </pre>
                  {out.figures.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt={`Chart ${i + 1} your code drew`}
                      className="max-w-full rounded-lg border border-line bg-white"
                    />
                  ))}
                </div>
              ) : (
                <p className="text-[0.875rem] text-muted">
                  What your code prints, and any chart it draws, shows here.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function PaneTab({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`h-7 shrink-0 rounded-md px-2.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${on ? "bg-surface text-ink" : "text-muted hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

function Results({ out }: { out: Console }) {
  if (out.error && !out.results.length) {
    return (
      <pre className="min-w-0 overflow-x-auto font-mono text-[0.8125rem] whitespace-pre-wrap text-signal">
        {out.error}
      </pre>
    );
  }
  const passed = out.results.filter((r) => r.passed).length;
  const all = passed === out.results.length && out.results.length > 0;
  return (
    <div className="ai-rise grid gap-2">
      <p className={`text-[1rem] font-semibold ${all ? "text-success" : "text-signal"}`}>
        {out.kind === "submit"
          ? out.submit?.passed
            ? "Accepted"
            : "Not accepted yet"
          : all
            ? "Every visible test passes"
            : `${passed} of ${out.results.length} tests pass`}
      </p>
      <ul className="grid gap-1.5">
        {out.results.map((result, i) => (
          <li
            key={`${result.label}-${i}`}
            className={`min-w-0 rounded-lg border px-3 py-2 text-[0.8125rem] ${result.passed ? "border-success/30 bg-success-soft" : "border-signal/30 bg-signal-soft"}`}
          >
            <p className="flex min-w-0 items-start gap-2">
              <span aria-hidden="true" className={result.passed ? "text-success" : "text-signal"}>
                {result.passed ? "✓" : "✕"}
              </span>
              <span className="min-w-0 break-words">
                {result.hidden ? `Hidden test ${i + 1}` : result.label}
              </span>
              <span className="sr-only">{result.passed ? "passed" : "failed"}</span>
            </p>
            {!result.passed && (result.expected !== undefined || result.got !== undefined) && (
              <div className="mt-1.5 grid gap-0.5 pl-5 font-mono text-[0.75rem]">
                {result.expected !== undefined && (
                  <p className="break-all">
                    <span className="text-muted">Expected </span>
                    {result.expected}
                  </p>
                )}
                {result.got !== undefined && (
                  <p className="break-all">
                    <span className="text-muted">Got </span>
                    {result.got}
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="text-[0.72rem] text-muted">
        {out.where === "browser" ? "Ran in your browser." : "Ran on Witness's server."}
      </p>
    </div>
  );
}

function SubmissionView({
  result,
  next,
  onNavigate,
}: {
  result: SubmitResult;
  next: { kind: "lesson" | "task"; id: string } | undefined;
  onNavigate: (route: AiRoute) => void;
}) {
  return (
    <div className="ai-rise grid gap-4">
      <div>
        <p
          className={`text-[1.375rem] font-semibold ${result.passed ? "text-success" : "text-signal"}`}
        >
          {result.passed ? "Accepted" : "Not accepted yet"}
        </p>
        <p className="text-[0.875rem] text-muted">
          {result.score.points} of {result.score.max} points this time; your best is{" "}
          {result.bestPoints}.
        </p>
      </div>
      <ul className="grid gap-1 text-[0.8125rem]">
        {result.score.parts.map((part) => (
          <li key={part.label} className="flex justify-between gap-3 border-b border-line py-1.5">
            <span className="min-w-0">{part.label}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {part.points > 0 ? `+${part.points}` : part.points}
            </span>
          </li>
        ))}
      </ul>
      {result.passed && next && (
        <button
          type="button"
          onClick={() =>
            onNavigate(
              next.kind === "lesson"
                ? { tab: "learn", lesson: next.id }
                : { tab: "practice", task: next.id },
            )
          }
          className="h-10 w-fit rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas"
        >
          Next {next.kind === "lesson" ? "lesson" : "problem"}
        </button>
      )}
    </div>
  );
}
