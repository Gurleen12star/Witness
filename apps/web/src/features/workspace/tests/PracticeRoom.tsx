import { findTest, type CoachRun, type PublicTask, type SubmitResult } from "@witness/content";
import type { Files } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { LessonBlocks } from "../blocks/LessonBlocks";
import { CodeArea, type CodeAreaControls } from "../CodeArea";
import { WittyPanel } from "../coach/WittyPanel";
import { Difficulty } from "../Difficulty";
import { drawnTest, readyTest } from "../drawn-tests";
import { TestList } from "../output/OutputDock";
import { firstFiles } from "../solve-in";
import { LearnError, type LearnSource } from "../source";
import { ExampleCards } from "../statement/StatementParts";
import type { EditorState } from "../Workspace";

type Props = {
  source: LearnSource;
  testId: string;
  fontSize: number;
  onNotice: (text: string) => void;
  /** On to the graded one. */
  timedHref: string;
};
type Question = { task: PublicTask; draft: EditorState; outcome: SubmitResult | null };

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
const DRAW = "witness-oa-draw";

/** The last check, in the form Witty reads. */
const failing = (outcome: SubmitResult | null): CoachRun | null =>
  outcome && {
    errors: [],
    failing: outcome.results
      .filter((check) => !check.passed && !check.hidden)
      .map((check) => ({ label: check.label, expected: check.expected, got: check.got })),
    printed: [],
    passed: outcome.results.filter((check) => check.passed).length,
    total: outcome.results.length,
  };

/** The questions of a practice run: another draw than the one a timed attempt begins with. */
async function questionsOf(testId: string, turn: number) {
  await readyTest(testId);
  const test = drawnTest(testId) ?? findTest(testId)?.test;
  const sets = test?.sets.filter((set) => set.length > 0) ?? [];
  return {
    title: test?.title ?? "Online Assessment",
    minutes: test?.minutes ?? 60,
    ids: sets.length
      ? (sets[(sets.length - 1 - (turn % sets.length) + sets.length) % sets.length] ?? [])
      : [],
  };
}

/**
 * An online assessment to practise on: the same room and the same kind of questions as the timed
 * one, with nothing at stake. Each answer can be checked as often as wanted, hints and Witty are
 * there, the clock only counts up, and nothing is graded.
 */
export function PracticeRoom({ source, testId, fontSize, onNotice, timedHref }: Props) {
  const [turn, setTurn] = useState(() => Number(sessionStorage.getItem(DRAW) ?? 0) || 0);
  const [about, setAbout] = useState<{ title: string; minutes: number } | null>(null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [current, setCurrent] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(false);
  const code = useRef<CodeAreaControls>(null);

  useEffect(() => {
    let live = true;
    questionsOf(testId, turn)
      .then(async ({ ids, ...rest }) => {
        const tasks = await Promise.all(ids.map((id) => source.task(id)));
        if (!live) return;
        if (tasks.length === 0) throw new Error("This assessment has no questions yet.");
        setAbout(rest);
        setQuestions(
          tasks.map(({ task }) => ({
            task,
            draft: { files: firstFiles(task), flowchart: null, given: false },
            outcome: null,
          })),
        );
        setCurrent(0);
        setSeconds(0);
        setDone(false);
      })
      .catch(
        (error: unknown) =>
          live &&
          setProblem(
            error instanceof LearnError || error instanceof Error
              ? error.message
              : "The questions didn't load.",
          ),
      );
    return () => {
      live = false;
    };
  }, [source, testId, turn]);
  useEffect(() => {
    if (!questions || done) return;
    const timer = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [questions, done]);

  if (problem)
    return (
      <p role="alert" className="m-6 rounded-xl border border-line bg-surface p-4">
        {problem}
      </p>
    );
  const now = questions?.[current];
  if (!questions || !now || !about)
    return <p className="p-6 text-muted">Getting your questions ready…</p>;

  const put = (patch: Partial<Question>) =>
    setQuestions((all) => (all ?? []).map((q, i) => (i === current ? { ...q, ...patch } : q)));
  const check = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const browser = await code.current?.runForSubmit();
      const outcome = await source.submit(
        now.task.id,
        { files: now.draft.files, flowchart: now.draft.flowchart },
        browser?.results ?? [],
      );
      code.current?.showSubmission(outcome.results);
      put({ outcome });
      onNotice(
        outcome.passed
          ? "Every test passes. On to the next one."
          : "Not yet. The failing tests are listed beside the question.",
      );
    } catch (error) {
      onNotice(error instanceof LearnError ? error.message : "Checking didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const passed = questions.filter((q) => q.outcome?.passed).length;
  const over = seconds > about.minutes * 60;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(300px,36%)_minmax(0,1fr)] xl:grid-cols-[minmax(320px,30%)_minmax(0,1fr)_minmax(260px,300px)]">
      <div className="min-h-0 overflow-y-auto overscroll-contain border-line px-4 py-6 sm:px-6 lg:border-r">
        <div className="mb-4 grid gap-3 rounded-xl border border-line bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-[0.8125rem]">
              <span className="font-semibold text-success">Practice, not graded</span>
              <span className="block truncate text-muted">{about.title}</span>
            </p>
            <p
              role="timer"
              aria-label={`Time so far: ${clock(seconds)}`}
              className={`font-mono text-[1.125rem] font-semibold ${over ? "text-signal" : ""}`}
            >
              {clock(seconds)}
            </p>
          </div>
          <p className="text-[0.75rem] text-muted">
            {over
              ? `The real one ends after ${String(about.minutes)} minutes. Take your time here.`
              : `The real one gives you ${String(about.minutes)} minutes. Here the clock only counts up.`}
          </p>
        </div>
        <nav aria-label="Questions" className="mb-4 flex flex-wrap gap-1.5">
          {questions.map((entry, i) => (
            <button
              key={entry.task.id}
              type="button"
              aria-current={i === current ? "step" : undefined}
              onClick={() => setCurrent(i)}
              className="inline-flex h-9 min-w-9 items-center gap-1.5 rounded-md border border-line-strong px-2.5 text-[0.8125rem] font-medium text-ink aria-[current=step]:border-ink aria-[current=step]:bg-ink aria-[current=step]:text-canvas"
            >
              Q{i + 1}
              {entry.outcome && (
                <span
                  aria-label={entry.outcome.passed ? "passes" : "doesn't pass yet"}
                  role="img"
                  className={`size-2 rounded-full ${entry.outcome.passed ? "bg-success" : "bg-signal"}`}
                />
              )}
            </button>
          ))}
        </nav>
        {done ? (
          <Summary
            questions={questions}
            seconds={seconds}
            minutes={about.minutes}
            timedHref={timedHref}
            onBack={() => setDone(false)}
            onAgain={() => {
              sessionStorage.setItem(DRAW, String(turn + 1));
              setQuestions(null);
              setTurn(turn + 1);
            }}
          />
        ) : (
          <article aria-labelledby="practice-question" className="min-w-0">
            <p className="text-[0.75rem] text-muted">
              <Difficulty level={now.task.difficulty} />
            </p>
            <h1 id="practice-question" className="mt-1 text-[1.375rem] font-semibold text-ink">
              {now.task.title}
            </h1>
            <div className="mt-3">
              <LessonBlocks
                blocks={now.task.statement}
                answered={new Set()}
                onAnswered={() => undefined}
                onTry={() => undefined}
              />
            </div>
            {now.task.solve && <ExampleCards examples={now.task.examples} />}
            {now.outcome && (
              <section aria-label="Your last check" className="mt-5">
                <h2 className="text-[0.875rem] font-semibold">
                  {now.outcome.passed
                    ? "Every test passes"
                    : `${String(now.outcome.results.filter((r) => r.passed).length)} of ${String(now.outcome.results.length)} tests pass`}
                </h2>
                <div className="mt-2">
                  <TestList results={now.outcome.results} />
                </div>
              </section>
            )}
            <div className="sticky -bottom-6 -mx-4 mt-6 flex flex-wrap gap-2.5 border-t border-line bg-canvas px-4 py-3 sm:-mx-6 sm:px-6">
              <button
                type="button"
                onClick={() => void check()}
                disabled={busy}
                className="inline-flex h-11 items-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal disabled:opacity-50"
              >
                {busy ? "Checking…" : "Check my answer"}
              </button>
              <button
                type="button"
                onClick={() =>
                  current + 1 < questions.length ? setCurrent(current + 1) : setDone(true)
                }
                className="inline-flex h-11 items-center rounded-lg border border-line-strong px-5 text-[0.9375rem] font-medium hover:border-ink"
              >
                {current + 1 < questions.length ? "Next question" : "Finish the practice"}
              </button>
            </div>
            <p className="mt-3 text-[0.8125rem] text-muted">
              {passed} of {questions.length} solved. Stuck? Ask Witty for a hint.
            </p>
          </article>
        )}
      </div>
      <div className="hidden min-h-0 min-w-0 flex-col lg:flex">
        <CodeArea
          key={now.task.id}
          editor={now.draft}
          onChange={(draft) => put({ draft })}
          mode="task"
          refId={now.task.id}
          task={now.task}
          source={source}
          fontSize={fontSize}
          controls={code}
        />
      </div>
      <div className="hidden min-h-0 border-l border-line xl:block">
        <WittyPanel
          key={now.task.id}
          source={source}
          refId={now.task.id}
          mode="task"
          submitted={now.outcome !== null}
          files={now.draft.files as Files}
          activeFile={Object.keys(now.draft.files)[0] ?? "main.py"}
          cursorLine={1}
          run={failing(now.outcome)}
          onEdit={() => onNotice("Witty explains here; the typing stays yours.")}
          onUndo={null}
          celebrate={now.outcome?.passed ? current + 1 : 0}
        />
      </div>
    </div>
  );
}

function Summary({
  questions,
  seconds,
  minutes,
  timedHref,
  onBack,
  onAgain,
}: {
  questions: Question[];
  seconds: number;
  minutes: number;
  timedHref: string;
  onBack: () => void;
  onAgain: () => void;
}) {
  const solved = questions.filter((q) => q.outcome?.passed);
  const open = questions.filter((q) => !q.outcome?.passed);
  const inTime = seconds <= minutes * 60;
  return (
    <article aria-labelledby="practice-done" className="min-w-0">
      <h1 id="practice-done" className="text-[1.5rem] font-semibold">
        {solved.length} of {questions.length} solved in {clock(seconds)}
      </h1>
      <p className="mt-2 text-[0.9375rem] text-pretty text-muted">
        {solved.length === questions.length && inTime
          ? "Ready for the timed one: everything solved, and inside the time."
          : solved.length === questions.length
            ? "Everything solved, but slower than the real one allows. Practise once more for speed."
            : "Look again at what's open below, then take another practice run."}
      </p>
      <ul className="mt-5 grid gap-3">
        {questions.map((q, i) => {
          const failed = q.outcome?.results.filter((r) => !r.passed) ?? [];
          return (
            <li key={q.task.id} className="min-w-0 rounded-xl border border-line p-4">
              <p className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-semibold break-words">
                  Q{i + 1}: {q.task.title}
                </span>
                <span
                  className={`shrink-0 text-[0.8125rem] font-semibold ${q.outcome?.passed ? "text-success" : "text-signal"}`}
                >
                  {q.outcome?.passed ? "Solved" : q.outcome ? "Not yet" : "Not checked"}
                </span>
              </p>
              {failed.length > 0 && (
                <p className="mt-1.5 text-[0.8125rem] text-pretty text-muted">
                  Look at: {failed[0]?.label}. It fails first, so start there.
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {open.length > 0 && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-11 items-center rounded-lg border border-line-strong px-5 text-[0.9375rem] font-medium hover:border-ink"
          >
            Back to the questions
          </button>
        )}
        <button
          type="button"
          onClick={onAgain}
          className="inline-flex h-11 items-center rounded-lg border border-line-strong px-5 text-[0.9375rem] font-medium hover:border-ink"
        >
          New questions
        </button>
        <a
          href={timedHref}
          className="inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-semibold text-canvas"
        >
          Take the timed one
        </a>
      </div>
    </article>
  );
}
