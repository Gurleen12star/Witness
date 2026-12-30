import type { PublicTask } from "@witness/content";
import type { AiFluency, Files } from "@witness/shared";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { Splitter } from "@/features/workspace/Splitter";
import type { LearnSource } from "@/features/workspace/source";
import type { CodeDeskControls, Handed } from "./CodeDesk";
import type { RepoDeskControls } from "./RepoDesk";
import { workMinutes, type StudioQuestion } from "./questions";
import type { Probe, Solved } from "./use-interview";

const CodeDesk = lazy(() => import("./CodeDesk").then((m) => ({ default: m.CodeDesk })));
const RepoDesk = lazy(() => import("./RepoDesk").then((m) => ({ default: m.RepoDesk })));
const RepoTicket = lazy(() => import("./RepoDesk").then((m) => ({ default: m.RepoTicket })));
const ProblemStatement = lazy(() =>
  import("./ProblemStatement").then((m) => ({ default: m.ProblemStatement })),
);

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
const OPENING = <p className="p-6 text-muted">Opening the problem…</p>;
const FAILED = "The tests didn't run. Check your connection and submit again.";
/** The interview's own clock keeps this many seconds to take the work in. */
const SPARE = 25;
const COUNTDOWN = 8;

/** Between Witty's last words and the editor: what's coming, and a short countdown. */
export function Handover({
  asked,
  speaking,
  onOpen,
}: {
  asked: StudioQuestion;
  speaking: boolean;
  onOpen: () => void;
}) {
  const [left, setLeft] = useState(COUNTDOWN);
  // It counts only once Witty has finished speaking.
  useEffect(() => {
    if (speaking || left <= 0) return;
    const timer = window.setTimeout(() => setLeft(left - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [speaking, left]);
  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  });
  useEffect(() => {
    if (left <= 0) open.current();
  }, [left]);
  const repo = Boolean(asked.repo);
  const facts: [string, string][] = [
    ["What", repo ? "One ticket in a real repository" : "One problem, with everything about it"],
    ["Time", `${String(workMinutes(asked))} minutes on a clock of its own`],
    [
      "How",
      repo
        ? "Read, plan, change, run the tests, submit"
        : "Write, run, fix, and submit when the tests pass",
    ],
    ["Witty", "Quiet until you submit"],
  ];
  return (
    <div className="mx-auto grid w-full max-w-[44rem] content-start gap-6 px-5 py-8 sm:px-10 lg:my-auto">
      <h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.01em] text-balance sm:text-[2.125rem]">
        {repo ? "Over to the repository" : "Over to the editor"}
      </h2>
      <dl className="grid divide-y divide-line border-y border-line">
        {facts.map(([name, text]) => (
          <div key={name} className="flex gap-4 py-3 text-[1rem]">
            <dt className="w-16 shrink-0 text-muted">{name}</dt>
            <dd className="min-w-0 font-medium text-pretty">{text}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={primaryButton} onClick={onOpen}>
          {repo ? "Open the repository" : "Open the editor"}
        </button>
        <p role="status" className="text-[0.9375rem] text-muted">
          {speaking ? "It opens when Witty has finished." : `It opens in ${String(left)} seconds.`}
        </p>
      </div>
    </div>
  );
}

type Work = Handed & { probes?: Probe[] | undefined; ai?: AiFluency | null };

/**
 * The work itself, on the whole screen and without Witty: the question in full on one side, the
 * editor on the other, a clock, and Submit. It ends when the student takes the result back.
 */
export function WorkScreen({
  source,
  asked,
  real,
  elapsed,
  interviewLeft,
  warning,
  kept,
  onCode,
  onFiles,
  onPaste,
  onDone,
}: {
  source: LearnSource;
  asked: StudioQuestion;
  real: boolean;
  /** Seconds into the interview, which is what makes the clock here tick. */
  elapsed: number;
  interviewLeft: number;
  warning: string | null;
  kept?: Files | undefined;
  onCode: (code: string) => void;
  onFiles: (files: Files) => void;
  onPaste: () => void;
  onDone: (work: Solved, ai: AiFluency | null) => void;
}) {
  const repo = asked.repo;
  const [task, setTask] = useState<PublicTask | "failed" | null>(null);
  const [from] = useState(elapsed);
  const [share, setShare] = useState(0.42);
  const [side, setSide] = useState<"read" | "write">("read");
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [work, setWork] = useState<Work | null>(null);
  const [tries, setTries] = useState(0);
  const root = useRef<HTMLElement>(null);
  const start = useRef(share);
  const desk = useRef<CodeDeskControls>(null);
  const repoDesk = useRef<RepoDeskControls>(null);

  useEffect(() => {
    root.current?.focus();
  }, []);
  useEffect(() => {
    if (!asked.task) return;
    let live = true;
    source.task(asked.task).then(
      ({ task: found }) => live && setTask(found),
      () => live && setTask("failed"),
    );
    return () => {
      live = false;
    };
  }, [source, asked.task]);

  const spent = elapsed - from;
  const own = workMinutes(asked) * 60 - spent;
  const left = Math.max(0, real ? Math.min(own, interviewLeft - SPARE) : own);
  const over = left <= 0;

  const submit = useCallback(async () => {
    setChecking(true);
    setProblem(null);
    try {
      const done = await (repo ? repoDesk.current?.submit() : desk.current?.submit());
      if (!done) setProblem(FAILED);
      else {
        setWork(done);
        setTries((n) => n + 1);
      }
    } catch {
      setProblem(FAILED);
    } finally {
      setChecking(false);
    }
  }, [repo]);
  // In a real interview the work is taken in when its time is up.
  const taken = useRef(false);
  useEffect(() => {
    if (!real || !over || taken.current || checking || work) return;
    taken.current = true;
    void submit();
  }, [real, over, checking, work, submit]);

  const done = (entry: Work) =>
    onDone(
      {
        passed: entry.passed,
        total: entry.total,
        code: entry.code,
        ...(entry.probes ? { probes: entry.probes } : {}),
        minutes: Math.max(1, Math.round(spent / 60)),
        tries,
      },
      entry.ai ?? null,
    );
  const drop = () =>
    onDone({ passed: 0, total: 0, code: "", probes: [], minutes: 0, tries: 0 }, null);

  const key = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || !event.shiftKey) return;
    event.preventDefault();
    if (!checking && !work) void submit();
  };
  const submitButton = (
    <button
      type="button"
      disabled={checking || (!repo && (!task || task === "failed"))}
      onClick={() => void submit()}
      className="inline-flex h-9 shrink-0 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold whitespace-nowrap text-on-signal transition-transform active:scale-[0.98] disabled:opacity-50"
    >
      {checking ? "Running every test…" : "Submit"}
    </button>
  );

  return (
    // The keyboard shortcut belongs to the whole screen.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      ref={root}
      tabIndex={-1}
      onKeyDown={key}
      aria-label={repo ? "Repository round" : "Coding round"}
      className="relative flex min-h-0 min-w-0 flex-1 flex-col outline-none"
    >
      <header className="flex min-w-0 items-center gap-3 border-b border-line px-3 py-2 sm:px-4">
        <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold">
          {repo ? "Repository round" : "Coding round"}
          <span className="ml-2 font-normal text-muted max-md:hidden">
            Witty is quiet until you submit
          </span>
        </p>
        <p
          role="timer"
          aria-label={over ? "Time is up" : `Time left: ${clock(left)}`}
          className={`shrink-0 rounded-lg px-3 py-1.5 font-mono text-[1.0625rem] font-semibold tabular-nums ${left < 120 ? "bg-signal-soft text-signal" : "bg-surface"}`}
        >
          {clock(left)}
        </p>
        {submitButton}
      </header>
      {(problem ?? warning) && (
        <p role="alert" className="bg-signal-soft px-4 py-2 text-center text-[0.875rem]">
          {problem ?? warning}
        </p>
      )}
      {!real && over && !work && (
        <p role="status" className="bg-signal-soft px-4 py-2 text-center text-[0.875rem]">
          The time is up. In a real interview your code would be taken in now. Here you may finish.
        </p>
      )}
      <div role="group" aria-label="What to show" className="grid grid-cols-2 lg:hidden">
        {(["read", "write"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={side === id}
            onClick={() => setSide(id)}
            className="h-11 border-b-2 border-line text-[0.9375rem] font-medium text-muted aria-pressed:border-signal aria-pressed:text-ink"
          >
            {id === "read" ? (repo ? "Ticket" : "Problem") : repo ? "Repository" : "Code"}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 min-w-0 flex-1">
        <div
          role="region"
          aria-label={repo ? "The ticket" : "The problem"}
          // It scrolls, so the keyboard needs to reach it.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          style={{ ["--share" as string]: `${String((repo ? share * 0.52 : share) * 100)}%` }}
          className={`min-h-0 min-w-0 overflow-y-auto overscroll-contain max-lg:flex-1 lg:block lg:w-(--share) lg:shrink-0 ${side === "read" ? "" : "max-lg:hidden"}`}
        >
          <Suspense fallback={OPENING}>
            {repo ? (
              <RepoTicket repo={repo} />
            ) : task === "failed" ? (
              <div className="p-6">
                <p>The problem couldn&apos;t be opened. Go back, and tell Witty about it.</p>
                <button type="button" className={`${quietButton} mt-4`} onClick={drop}>
                  Back to Witty
                </button>
              </div>
            ) : task ? (
              <ProblemStatement task={task} />
            ) : (
              OPENING
            )}
          </Suspense>
        </div>
        <div className="hidden border-l border-line lg:flex">
          <Splitter
            label="Resize the problem"
            value={share * 100}
            min={25}
            max={65}
            grows="right"
            onDragStart={() => {
              start.current = share;
            }}
            onDrag={(moved) =>
              setShare(
                Math.min(0.65, Math.max(0.25, start.current + moved / Math.max(1, innerWidth))),
              )
            }
            onStep={(way) => setShare((now) => Math.min(0.65, Math.max(0.25, now + way * 0.03)))}
          />
        </div>
        <div
          className={`min-h-0 min-w-0 flex-1 flex-col overflow-y-auto lg:flex ${side === "write" ? "flex" : "hidden"}`}
        >
          <Suspense fallback={<p className="p-6 text-muted">Opening the editor…</p>}>
            {repo ? (
              <RepoDesk source={source} repo={repo} help={!real} controls={repoDesk} />
            ) : task && task !== "failed" ? (
              <CodeDesk
                source={source}
                task={task}
                language={asked.language}
                kept={kept}
                onCode={onCode}
                onFiles={onFiles}
                onPaste={onPaste}
                controls={desk}
              />
            ) : null}
          </Suspense>
        </div>
      </div>
      {work && (
        <Verdict
          work={work}
          // Out of time, there's nothing left to go back to.
          onKeep={over && real ? null : () => setWork(null)}
          onBack={() => done(work)}
        />
      )}
    </section>
  );
}

/** What a submission gave: each test, and the way back to Witty or to the code. */
function Verdict({
  work,
  onKeep,
  onBack,
}: {
  work: Work;
  onKeep: (() => void) | null;
  onBack: () => void;
}) {
  const all = work.total > 0 && work.passed === work.total;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const failed = work.results.find((result) => !result.passed && !result.hidden);
  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-black/60 p-4">
      <div
        role="alertdialog"
        aria-labelledby="work-verdict"
        className="studio-ask w-full max-w-[34rem] min-w-0 rounded-2xl border border-line-strong bg-canvas p-6 shadow-2xl sm:p-7"
      >
        <h2
          id="work-verdict"
          ref={heading}
          tabIndex={-1}
          className={`text-[1.5rem] font-semibold outline-none ${all ? "text-success" : ""}`}
        >
          {all ? "Accepted" : work.passed ? "Not all tests pass yet" : "No test passes yet"}
        </h2>
        <p className="mt-1 text-muted">
          {work.passed} of {work.total} tests pass
        </p>
        <ul aria-label="Tests" className="mt-5 flex flex-wrap gap-1.5">
          {work.results.map((result, i) => (
            <Test key={i} passed={result.passed} title={result.hidden ? "Hidden" : result.label}>
              {i + 1}
            </Test>
          ))}
        </ul>
        {failed && (failed.expected ?? failed.got) !== undefined && (
          <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-xl bg-surface p-4 font-mono text-[0.8125rem]">
            <dt className="font-sans text-muted">Test</dt>
            <dd className="break-words">{failed.label}</dd>
            {failed.expected !== undefined && (
              <>
                <dt className="font-sans text-muted">Expected</dt>
                <dd className="break-words">{failed.expected}</dd>
              </>
            )}
            <dt className="font-sans text-muted">Yours</dt>
            <dd className="break-words">{failed.got ?? "Nothing came back"}</dd>
          </dl>
        )}
        {!all && !failed && (
          <p className="mt-4 text-[0.9375rem] text-pretty">
            Every example works, and a hidden test doesn&apos;t. Think of the smallest input, equal
            values, and the largest one the constraints allow.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-2.5">
          {!all && onKeep && (
            <button type="button" className={primaryButton} onClick={onKeep}>
              Keep working
            </button>
          )}
          <button
            type="button"
            className={all || !onKeep ? primaryButton : quietButton}
            onClick={onBack}
          >
            {all || !onKeep ? "Back to Witty" : "Leave it so and go back to Witty"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Test({
  passed,
  title,
  children,
}: {
  passed: boolean;
  title: string;
  children: ReactNode;
}) {
  return (
    <li
      title={title}
      className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-mono text-[0.8125rem] font-semibold ${passed ? "bg-success-soft text-success" : "bg-signal-soft text-signal"}`}
    >
      <span aria-hidden="true">{passed ? "✓" : "✕"}</span>
      <span className="sr-only">{passed ? "Passes: test " : "Fails: test "}</span>
      {children}
    </li>
  );
}
