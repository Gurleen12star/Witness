import type {
  CourseOutline,
  PublicTask,
  TestResult,
  TestSession,
  TestState,
} from "@witness/content";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { contestById, phaseOf, type Contest } from "@witness/content/contests";
import { pageHref } from "@/config/site";
import { deskHref } from "@/features/desk/desk-home";
import { LessonBlocks } from "../blocks/LessonBlocks";
import { CodeArea, type CodeAreaControls } from "../CodeArea";
import { useIntegrityWatch } from "../watch";
import { WorkReport } from "../WorkReport";
import { WittyPanel } from "../coach/WittyPanel";
import { Difficulty } from "../Difficulty";
import { TestList } from "../output/OutputDock";
import { ExampleCards } from "../statement/StatementParts";
import { placementNote } from "../placement-state";
import { LearnError, type LearnSource } from "../source";
import type { EditorState } from "../Workspace";
import { TestAnalysis } from "./TestAnalysis";
import { firstFiles } from "../solve-in";

type Props = {
  source: LearnSource;
  testId: string;
  fontSize: number;
  /** Tells the workspace a test is under way, so it can keep the student in it. */
  onRunning: (running: boolean) => void;
  onNotice: (text: string) => void;
  /** For a placement test: its course, and what to do once the result is in. */
  placement?: PlacementRoom | undefined;
};

export type PlacementRoom = {
  course: CourseOutline;
  /** The result is in: the workspace reads the student's new path. */
  onFinished: () => void;
  /** "Continue": on to the first lesson the student hasn't skipped. */
  onContinue: () => void;
};

const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  return `${String(minutes).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" });

/**
 * A level or final test: the rules first, then the questions against the clock, full screen and
 * with Witty off, then the result, with each answer to replay.
 */
export function TestRoom({ source, testId, fontSize, onRunning, onNotice, placement }: Props) {
  const placementRef = useRef(placement);
  useLayoutEffect(() => {
    placementRef.current = placement;
  }, [placement]);
  const [state, setState] = useState<TestState | null>(null);
  const [session, setSession] = useState<TestSession | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);
  const [current, setCurrent] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [problem, setProblem] = useState<string | null>(null);
  const [warning, setWarning] = useState<"tab" | "fullscreen" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const codeArea = useRef<CodeAreaControls>(null);
  const finishing = useRef(false);

  const load = useCallback(() => {
    source.tests.state(testId).then(
      (loaded) => {
        setState(loaded);
        setSession(loaded.session);
      },
      (error: unknown) =>
        setProblem(error instanceof LearnError ? error.message : "The test didn't load."),
    );
  }, [source, testId]);
  useEffect(load, [load]);

  const running = session !== null && result === null;
  useEffect(() => {
    onRunning(running);
    return () => onRunning(false);
  }, [running, onRunning]);

  const finish = useCallback(
    async (outcome: Promise<TestResult>) => {
      if (finishing.current) return;
      finishing.current = true;
      setSubmitting(true);
      try {
        const done = await outcome;
        setResult(done);
        if (done.placement) placementRef.current?.onFinished();
        setSession(null);
        setCurrent(0);
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
        load();
      } catch (error) {
        finishing.current = false;
        setProblem(
          error instanceof LearnError ? error.message : "Submitting didn't work. Try again.",
        );
      } finally {
        setSubmitting(false);
      }
    },
    [load],
  );

  // The clock. At zero the test submits itself.
  const sessionId = session?.id;
  const deadline = session ? new Date(session.deadlineAt).getTime() : 0;
  useEffect(() => {
    if (!running || !sessionId) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= deadline) void finish(source.tests.submit(sessionId));
    }, 1000);
    return () => clearInterval(timer);
  }, [running, sessionId, deadline, finish, source]);
  const left = session ? deadline - now : 0;

  // Leaving: the tab twice submits the test; full screen is noted and the student asked back.
  useEffect(() => {
    if (!running || !session) return;
    const onVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      source.tests.leave(session.id, "tab_hidden").then(
        (left) => {
          if (left.submitted && left.result) void finish(Promise.resolve(left.result));
          else setWarning("tab");
        },
        () => setWarning("tab"),
      );
    };
    const onFullscreen = () => {
      if (document.fullscreenElement) return;
      void source.tests.leave(session.id, "fullscreen_exit").catch(() => undefined);
      setWarning("fullscreen");
    };
    const onLeavePage = (event: BeforeUnloadEvent) => event.preventDefault();
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("beforeunload", onLeavePage);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("beforeunload", onLeavePage);
    };
  }, [running, session, source, finish]);

  async function start() {
    setProblem(null);
    try {
      await document.documentElement.requestFullscreen?.().catch(() => undefined);
      const started = await source.tests.start(testId);
      finishing.current = false;
      setSession(started);
      setResult(null);
      setCurrent(0);
    } catch (error) {
      setProblem(error instanceof LearnError ? error.message : "The test didn't start. Try again.");
    }
  }

  async function showResult(sessionId: string) {
    try {
      setResult(await source.tests.result(sessionId));
      setCurrent(0);
    } catch (error) {
      setProblem(error instanceof LearnError ? error.message : "The result didn't load.");
    }
  }

  // After the results: the answer being reviewed, for the editor and for Witty.
  const [reviewed, setReviewed] = useState<EditorState | null>(null);
  const reviewRun = result?.questions[current]?.runId ?? null;
  useEffect(() => {
    if (!reviewRun) return;
    let live = true;
    source.run(reviewRun).then(
      (run) => live && setReviewed({ files: run.files, flowchart: run.flowchart, given: false }),
      () => live && setReviewed(null),
    );
    return () => {
      live = false;
    };
  }, [reviewRun, source]);

  // Answers save a moment after typing stops.
  const question = session?.questions[current] ?? null;
  // Switching windows, developer tools and the like are noted for the report; the tab and full
  // screen rules above have their own handling.
  useIntegrityWatch({
    enabled: running && question !== null,
    skip: ["tab_hidden", "fullscreen_exit"],
    onSignal: (kind) => {
      if (question) void source.integrity(question.id, kind);
    },
  });
  const answer = question && session ? session.answers[question.id] : undefined;
  const [pending, setPending] = useState<{ taskId: string; draft: EditorState } | null>(null);
  useEffect(() => {
    if (!pending || !session) return;
    const timer = setTimeout(() => {
      void source.tests
        .save(session.id, pending.taskId, {
          files: pending.draft.files,
          flowchart: pending.draft.flowchart,
        })
        .catch(() =>
          onNotice("An answer didn't save. Check your connection; it'll try again as you type."),
        );
    }, 1500);
    return () => clearTimeout(timer);
  }, [pending, session, source, onNotice]);

  function change(next: EditorState) {
    if (!session || !question) return;
    setSession({
      ...session,
      answers: {
        ...session.answers,
        [question.id]: { files: next.files, flowchart: next.flowchart },
      },
    });
    setPending({ taskId: question.id, draft: next });
  }

  if (problem && !state) {
    return (
      <div className="p-6">
        <p role="alert" className="rounded-xl border border-line bg-surface p-4 text-ink">
          {problem}
        </p>
      </div>
    );
  }
  if (!state) return <p className="p-6 text-muted">Opening the test…</p>;

  const resultQuestion = result?.questions[current];
  const asTask = (entry: NonNullable<typeof question>): PublicTask => ({
    ...entry,
    hintsTaken: [],
    hintsLeft: 0,
  });

  return (
    <div
      className={`grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(300px,40%)_minmax(0,1fr)] ${result ? "xl:grid-cols-[minmax(320px,30%)_minmax(0,1fr)_minmax(260px,300px)]" : ""}`}
    >
      <div className="min-h-0 overflow-y-auto overscroll-contain border-line px-4 py-6 sm:px-6 lg:border-r">
        {result ? (
          <Results
            result={result}
            current={current}
            onPick={setCurrent}
            placement={placement}
            source={source}
          />
        ) : session && question ? (
          <article aria-labelledby="test-question" className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2">
              <p className="text-[0.8125rem] text-muted">{state.test.title}</p>
              <p
                className={`font-mono text-[1.125rem] font-semibold ${left < 5 * 60_000 ? "text-signal" : "text-ink"}`}
                role="timer"
                aria-label={`Time left: ${clock(left)}`}
              >
                {clock(left)}
              </p>
            </div>
            <nav aria-label="Questions" className="mb-4 flex flex-wrap gap-1.5">
              {session.questions.map((entry, index) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-current={index === current ? "step" : undefined}
                  onClick={() => setCurrent(index)}
                  className="h-9 min-w-9 rounded-md border border-line-strong px-2.5 text-[0.8125rem] font-medium text-ink aria-[current=step]:border-ink aria-[current=step]:bg-ink aria-[current=step]:text-canvas"
                >
                  Q{index + 1}
                </button>
              ))}
            </nav>
            <p className="flex flex-wrap items-center gap-2 text-[0.75rem] text-muted">
              <Difficulty level={question.difficulty} />
              <span>{question.points} points</span>
            </p>
            <h1
              id="test-question"
              tabIndex={-1}
              className="mt-1 text-[1.375rem] font-semibold text-ink outline-none"
            >
              {question.title}
            </h1>
            <div className="mt-3">
              <LessonBlocks
                blocks={question.statement}
                answered={new Set()}
                onAnswered={() => undefined}
                onTry={() => undefined}
              />
            </div>
            {question.solve ? (
              // Its examples are the tests a student can see.
              <ExampleCards examples={question.examples} />
            ) : (
              <>
                <h2 className="mt-5 text-[0.875rem] font-semibold text-ink">Tests you can see</h2>
                <ul className="mt-2 grid gap-1.5 text-[0.875rem] text-ink/90">
                  {question.visibleChecks.map((check) => (
                    <li key={check.label} className="break-words">
                      · {check.label}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <button
              type="button"
              onClick={() => setConfirming(true)}
              disabled={submitting}
              className="mt-6 inline-flex h-11 items-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal disabled:opacity-50"
            >
              {submitting
                ? "Submitting…"
                : testId.startsWith("contest-")
                  ? "Submit the contest"
                  : "Submit the test"}
            </button>
          </article>
        ) : (
          <Intro
            state={state}
            placement={placement}
            onStart={() => void start()}
            onResult={(id) => void showResult(id)}
          />
        )}
        {problem && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-signal-soft px-3 py-2 text-[0.875rem] text-ink"
          >
            {problem}
          </p>
        )}
      </div>

      <div className="hidden min-h-0 min-w-0 flex-col lg:flex">
        {result && resultQuestion ? (
          <ResultCode
            key={resultQuestion.taskId}
            runId={resultQuestion.runId}
            answer={reviewed}
            source={source}
            fontSize={fontSize}
          />
        ) : session && question ? (
          <CodeArea
            key={question.id}
            editor={{
              files: answer?.files ?? firstFiles(question),
              flowchart: answer?.flowchart ?? null,
              given: false,
            }}
            onChange={change}
            mode="task"
            refId={null}
            task={asTask(question)}
            source={source}
            fontSize={fontSize}
            onPasteBlocked={(kind) => {
              onNotice("Pasting is off in tests.");
              void source.integrity(
                question.id,
                kind === "drop" ? "drop_blocked" : "paste_blocked",
              );
            }}
            onBurst={() => void source.integrity(question.id, "burst")}
            controls={codeArea}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-[0.9375rem] text-muted">
            The editor opens when the test starts.
          </div>
        )}
      </div>

      <div className={`hidden min-h-0 border-l border-line ${result ? "xl:block" : ""}`}>
        {/* Off while the test runs; afterwards Witty goes through each answer with the student. */}
        <WittyPanel
          key={running ? "test" : (resultQuestion?.taskId ?? "none")}
          source={source}
          refId={running ? null : (resultQuestion?.taskId ?? null)}
          mode={running || !resultQuestion ? "test" : "task"}
          submitted
          files={reviewed?.files ?? {}}
          activeFile={Object.keys(reviewed?.files ?? {})[0] ?? "index.html"}
          cursorLine={1}
          run={
            resultQuestion
              ? {
                  errors: [],
                  failing: resultQuestion.results
                    .filter((check) => !check.passed && !check.hidden)
                    .map((check) => ({
                      label: check.label,
                      expected: check.expected,
                      got: check.got,
                    })),
                  printed: [],
                  passed: resultQuestion.results.filter((check) => check.passed).length,
                  total: resultQuestion.results.length,
                }
              : null
          }
          onEdit={() =>
            onNotice("Your test answers stay as you submitted them. Practise the fix in a task.")
          }
          onUndo={null}
          celebrate={result?.passed ? 1 : 0}
        />
      </div>

      <Dialog open={confirming} title="Submit the test?" onClose={() => setConfirming(false)}>
        <p>
          Your answers are graded now, and you can't change them after. {clock(left)} is left on the
          clock.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="h-10 rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium"
          >
            Keep working
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirming(false);
              if (session) void finish(source.tests.submit(session.id));
            }}
            className="h-10 rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas"
          >
            Submit
          </button>
        </div>
      </Dialog>

      <Dialog
        open={warning !== null && running}
        title={warning === "tab" ? "You left the test" : "You left full screen"}
        onClose={() => setWarning(null)}
      >
        <p>
          {warning === "tab"
            ? "That's been noted. Leaving the tab once more submits your test as it is."
            : "Tests run full screen. Go back to it to keep working; leaving the tab twice submits the test."}
        </p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setWarning(null);
              void document.documentElement.requestFullscreen?.().catch(() => undefined);
            }}
            className="h-10 rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas"
          >
            Back to the test
          </button>
        </div>
      </Dialog>
    </div>
  );
}

function Intro({
  state,
  placement,
  onStart,
  onResult,
}: {
  state: TestState;
  placement: PlacementRoom | undefined;
  onStart: () => void;
  onResult: (sessionId: string) => void;
}) {
  const { test } = state;
  const contest = contestById(test.id);
  const rules = placement
    ? [
        `${test.minutes} minutes, starting when you press Start.`,
        `One question for each ${placement.course.title} Foundation module.`,
        `${test.passMark}% of the points tests you out of ${placement.course.title}. Below that, you skip the modules you got right, up to the first you didn't.`,
        "Only your code counts: no flowcharts needed here.",
        "Full screen, and Witty is off. Pasting is off; leaving the tab twice submits the test.",
        "Skipped lessons stay open to read whenever you like.",
      ]
    : contest
      ? [
          `${test.minutes} minutes, starting when you press Start. The clock runs on if you close the page.`,
          "Each test a problem passes earns its share of the points. Harder problems are worth more.",
          state.attempts.length || phaseOf(contest, new Date()) !== "live"
            ? "This one is practice: it doesn't change the leaderboard."
            : "Your first try while the contest is open is the one that counts.",
          "Full screen, no hints, and Witty is off.",
          "Pasting is off. Leaving the tab twice hands it in as it is.",
          "Afterwards, see your place, and replay every answer step by step.",
        ]
      : [
          `${test.minutes} minutes, starting when you press Start.`,
          `${test.passMark}% of the points to pass. Each test a question passes earns its share.`,
          "Full screen, and Witty is off: this one is all you.",
          "Pasting is off. Leaving the tab twice submits the test as it is.",
          /^(?:set|oa)-/.test(test.id) && !state.retakeAt
            ? "Take it again whenever you like: the next one draws other problems."
            : "A retake opens a day later, with different questions.",
          "Afterwards, replay every answer step by step.",
        ];
  return (
    <article aria-labelledby="test-title" className="min-w-0">
      <p className="text-[0.75rem] font-medium text-muted">
        {placement ? "Placement test" : contest ? "Contest" : "Test"} · {test.questions} questions
      </p>
      <h1
        id="test-title"
        tabIndex={-1}
        className="mt-1 text-[1.5rem] font-semibold text-ink outline-none"
      >
        {test.title}
      </h1>
      <ul className="mt-4 grid list-disc gap-2 pl-5 text-[0.9375rem] text-ink/90 marker:text-muted">
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      {state.status === "ready" && (
        <>
          <button
            type="button"
            onClick={onStart}
            className="mt-6 hidden h-11 items-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal lg:inline-flex"
          >
            {contest ? "Start the contest" : "Start the test"}
          </button>
          <p className="mt-6 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-muted lg:hidden">
            Tests need a laptop or a tablet held sideways: there's code to write and a page to see
            side by side.
          </p>
        </>
      )}
      {state.status === "locked" && (
        <p className="mt-6 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-muted">
          Placement tests are for students who said they already know this course.
        </p>
      )}
      {state.status === "soon" && (
        <p className="mt-6 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-muted">
          This test is still being written.
        </p>
      )}
      {state.status === "waiting" && state.retakeAt && (
        <p className="mt-6 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-muted">
          You can retake it from {when(state.retakeAt)}.
        </p>
      )}
      {state.attempts.length > 0 && (
        <section aria-labelledby="attempts-title" className="mt-8">
          <h2 id="attempts-title" className="text-[0.875rem] font-semibold text-ink">
            Your attempts
          </h2>
          <ul className="mt-2 grid gap-1.5">
            {state.attempts.map((attempt) => (
              <li key={attempt.id}>
                <button
                  type="button"
                  onClick={() => onResult(attempt.id)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-line px-3 text-left text-[0.875rem] hover:border-ink"
                >
                  <span
                    className={`font-semibold ${attempt.passed ? "text-success" : "text-signal"}`}
                  >
                    {contest ? "Handed in" : attempt.passed ? "Passed" : "Not passed"}
                  </span>
                  <span className="text-ink">
                    {attempt.points} / {attempt.max}
                  </span>
                  <span className="ml-auto text-muted">{when(attempt.submittedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

/** A contest's page, on the dashboard of its track. */
function contestHref({ track, id }: Contest) {
  const query = `?tab=contests&view=${id}`;
  return track === "full_stack"
    ? pageHref("dashboard", { from: "learn", query })
    : deskHref(track, "learn", query);
}

/** Where a submitted test lives on GitHub, or a button to put it there. */
function SavedToGitHub({ source, result }: { source: LearnSource; result: TestResult }) {
  const [push, setPush] = useState(result.github ?? null);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const [problem, setProblem] = useState("");
  useEffect(() => {
    if (push) return;
    let live = true;
    source.github.status().then(
      (status) => {
        if (live) setReady(status.connected && status.repo !== null);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [source, push]);

  if (push)
    return (
      <p className="mt-2 text-[0.8125rem] text-ink/85">
        Saved to GitHub:{" "}
        <a
          href={push.url}
          target="_blank"
          rel="noreferrer"
          className="font-medium break-all text-ink underline underline-offset-2"
        >
          your commit in {push.repo}
        </a>
      </p>
    );
  if (!ready) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.8125rem]">
      <button
        type="button"
        disabled={state === "saving"}
        onClick={() => {
          setState("saving");
          source.github.push(result.sessionId).then(
            (saved) => setPush(saved),
            (error: unknown) => {
              setState("failed");
              setProblem(error instanceof LearnError ? error.message : "GitHub didn't answer.");
            },
          );
        }}
        className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-canvas px-3 font-semibold text-ink hover:border-ink disabled:opacity-60"
      >
        {state === "saving" ? "Saving…" : "Save to GitHub"}
      </button>
      {state === "failed" && (
        <span role="alert" className="text-signal">
          {problem}
        </span>
      )}
    </div>
  );
}

function Results({
  result,
  current,
  onPick,
  placement,
  source,
}: {
  result: TestResult;
  current: number;
  onPick: (index: number) => void;
  placement?: PlacementRoom | undefined;
  source: LearnSource;
}) {
  const percent = result.max ? Math.round((result.points / result.max) * 100) : 0;
  const question = result.questions[current];
  const contest = contestById(result.testId);
  return (
    <article aria-labelledby="result-title" className="min-w-0">
      {placement && result.placement && (
        <div className="mb-4 rounded-xl border border-line bg-surface p-4">
          <p className="text-[0.9375rem] font-semibold text-pretty text-ink">
            {placementNote(placement.course, result.placement)}
          </p>
          <button
            type="button"
            onClick={placement.onContinue}
            className="mt-3 inline-flex h-10 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal hover:bg-signal/90"
          >
            Continue learning
          </button>
        </div>
      )}
      <div
        className={`rounded-xl border p-4 ${result.passed ? "border-success/50 bg-success-soft" : result.placement ? "border-line bg-surface" : "border-signal/40 bg-signal-soft"}`}
      >
        <h1
          id="result-title"
          tabIndex={-1}
          className="text-[1.375rem] font-semibold text-ink outline-none"
        >
          {result.placement
            ? result.placement.testedOut
              ? "Tested out"
              : "Placed"
            : contest
              ? "Handed in"
              : result.passed
                ? "Passed"
                : "Not passed this time"}
          : {percent}%
        </h1>
        <p className="mt-1 text-[0.875rem] text-ink/85">
          {result.points} of {result.max} points
          {contest ? "." : `; ${String(result.passMark)}% passes.`}
          {result.autoSubmitted
            ? " It was submitted for you (time ran out, or the tab was left twice)."
            : ""}
        </p>
        {contest && (
          <a
            href={contestHref(contest)}
            className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal"
          >
            See the leaderboard
          </a>
        )}
        <WorkReport
          seconds={result.seconds}
          integrity={result.integrity}
          label="test"
          tone="boxed"
        />
        <SavedToGitHub source={source} result={result} />
      </div>
      <TestAnalysis result={result} current={current} onPick={onPick} />
      {question && (
        <section aria-label={`Tests for ${question.title}`} className="mt-4">
          <TestList results={question.results} />
          <p className="mt-3 text-[0.8125rem] text-muted">
            Your answer is in the editor: open Replay to step through it.
          </p>
        </section>
      )}
    </article>
  );
}

/** A test answer, read-only, run again so it can be replayed. */
function ResultCode({
  runId,
  answer,
  source,
  fontSize,
}: {
  runId: string | null;
  answer: EditorState | null;
  source: LearnSource;
  fontSize: number;
}) {
  const codeArea = useRef<CodeAreaControls>(null);
  useEffect(() => {
    if (!runId || !answer) return;
    const frame = requestAnimationFrame(() => codeArea.current?.openRun(runId));
    return () => cancelAnimationFrame(frame);
  }, [runId, answer]);
  if (!answer)
    return (
      <p className="p-6 text-[0.875rem] text-muted">
        {runId ? "Opening your answer…" : "No answer was saved."}
      </p>
    );
  return (
    <CodeArea
      editor={answer}
      onChange={() => undefined}
      mode="task"
      refId={null}
      task={null}
      readOnly
      source={source}
      fontSize={fontSize}
      controls={codeArea}
    />
  );
}

function Dialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-canvas p-5 text-ink backdrop:bg-black/50"
    >
      <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
      <div className="mt-2 text-[0.9375rem] text-ink/85">{children}</div>
    </dialog>
  );
}
