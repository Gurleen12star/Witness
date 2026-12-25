import { loadSim, type PublicSim } from "@witness/content/sims";
import {
  markWritten,
  reviewBoard,
  scoreSim,
  roomRole,
  SIM_SCREENS,
  type CheckResult,
  type Files,
  type SimMode,
  type SimRound,
  type SimScreenId,
  type SimWork,
  type Task,
} from "@witness/shared";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { warmPython } from "../python/runtime";
import { RichText } from "../workspace/blocks/RichText";
import type { LearnSource } from "../workspace/source";
import { primaryButton, quietButton } from "../desk/styles";
import { AgentPlayground } from "./AgentPlayground";
import { BoardEditor } from "./BoardEditor";
import { Report } from "./Report";
import { RoundArt } from "./RoundArt";
import { useRunner } from "./runner";
import { useWebRunner } from "./web-runner";
import { AppPlayground } from "./AppPlayground";
import { keepResult } from "./scores";
import {
  DataScreen,
  DefendScreen,
  ExamplesScreen,
  PlaygroundScreen,
  ProposalScreen,
  QuestionScreen,
} from "./screens";
import {
  clock,
  dropSession,
  newSession,
  savedSession,
  saveSession,
  useSession,
  type Session,
} from "./session";
import { TestsScreen } from "./TestsScreen";
import { Workbench } from "./Workbench";

/** A round in JavaScript: its playground is the student's own app and server, live. */
const isWeb = (round: SimRound) => Boolean(round.stack && round.stack !== "python");

const PROPOSAL_ONLY: readonly SimScreenId[] = ["proposal"];
const CODE_ONLY: readonly SimScreenId[] = ["code", "tests"];

/** Opens one simulation: loads it, offers the two ways to take it, then the room itself. */
export function SimRoom({
  id,
  mode,
  source,
  student,
  load = loadSim,
  allLabel = "All repo rounds",
  onLeave: leave,
  onFinished,
}: {
  id: string;
  mode: SimMode | undefined;
  source: LearnSource;
  student: string;
  /** Finds the round: a simulation, unless the page says otherwise. */
  load?: (id: string) => Promise<PublicSim | undefined>;
  /** Where the way out leads. */
  allLabel?: string;
  onLeave: () => void;
  onFinished: () => void;
}) {
  const [sim, setSim] = useState<PublicSim | "missing" | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [chosen, setChosen] = useState<{ mode: SimMode; session: Session } | null>(null);
  useEffect(() => {
    let live = true;
    load(id).then(
      (found) => live && setSim(found ?? "missing"),
      () => live && setSim("failed"),
    );
    return () => {
      live = false;
    };
  }, [id, attempt, load]);

  if (sim === null)
    return (
      <main
        id="ai-main"
        className="grid min-h-dvh place-items-center bg-canvas text-muted"
        aria-live="polite"
      >
        Preparing the room…
      </main>
    );
  if (typeof sim === "string")
    return (
      <main
        id="ai-main"
        className="grid min-h-dvh place-items-center bg-canvas px-5 text-center text-ink"
      >
        <div>
          <h1 className="text-[1.5rem] font-semibold">
            {sim === "missing" ? "There's no such round" : "The room didn't load"}
          </h1>
          <p className="mt-2 text-muted">
            {sim === "missing" ? "The link may be old." : "Check your connection and try again."}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {sim === "failed" && (
              <button
                type="button"
                className={primaryButton}
                onClick={() => {
                  setSim(null);
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            )}
            <button type="button" className={quietButton} onClick={leave}>
              {allLabel}
            </button>
          </div>
        </div>
      </main>
    );

  const start = (next: SimMode, fresh: boolean) => {
    const files: Files = sim.task?.starter ?? {};
    const kept = fresh ? null : savedSession(id, next);
    const session = kept ?? newSession(id, next, files, sim.round.minutes);
    if (!kept) saveSession(session);
    setChosen({ mode: next, session });
  };
  if (!chosen)
    return (
      <Lobby
        sim={sim}
        preferred={mode}
        onStart={start}
        onLeave={leave}
        student={student}
        allLabel={allLabel}
      />
    );
  return (
    <Room
      key={`${chosen.mode}-${chosen.session.startedAt}`}
      round={sim.round}
      task={sim.task}
      initial={chosen.session}
      source={source}
      onLeave={leave}
      onFinished={onFinished}
      onRestart={(next) => {
        dropSession(id, next);
        start(next, true);
      }}
    />
  );
}

/* ------------------------------------------------------------------------------ Lobby */

function Lobby({
  sim: { round, task },
  preferred,
  onStart,
  onLeave,
  student,
  allLabel,
}: {
  sim: PublicSim;
  allLabel: string;
  preferred: SimMode | undefined;
  onStart: (mode: SimMode, fresh: boolean) => void;
  onLeave: () => void;
  student: string;
}) {
  const role = roomRole(round.role);
  const saved = {
    practice: savedSession(round.id, "practice"),
    timed: savedSession(round.id, "timed"),
  };
  useEffect(() => {
    if (task && !isWeb(round)) warmPython();
  }, [round, task]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const ways = [
    {
      mode: "practice" as const,
      title: "Practice",
      lines: [
        "No clock. Leave and come back whenever you like.",
        "Hints, a checked design and checked answers as you go.",
        "No score, and it never counts towards your readiness.",
      ],
    },
    {
      mode: "timed" as const,
      title: "Timed",
      lines: [
        `${round.minutes} minutes, as in a real round. The clock can't be paused.`,
        "No hints. The assistant is allowed, and how you direct it is marked.",
        "A score out of 100, a hiring decision, a full report and a replay.",
      ],
    },
  ];
  return (
    <main id="ai-main" className="min-h-dvh bg-canvas text-ink">
      <div className="mx-auto grid max-w-[64rem] min-w-0 gap-8 px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={quietButton} onClick={onLeave}>
            {allLabel}
          </button>
          <ThemeToggle />
        </div>
        <header className="grid min-w-0 items-center gap-6 md:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0">
            <p className="text-[0.9375rem] text-muted">
              {round.company}, {role.title} round
            </p>
            <h1
              ref={heading}
              tabIndex={-1}
              className="mt-2 text-[2.125rem] leading-[1.1] font-semibold tracking-[-0.025em] text-balance outline-none sm:text-[2.75rem]"
            >
              {round.title}
            </h1>
            <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-pretty text-muted">
              {round.hook}
            </p>
            <p className="mt-4 flex flex-wrap gap-2">
              {round.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-line-strong px-3 py-1 text-[0.8125rem]"
                >
                  {skill}
                </span>
              ))}
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-line">
            <RoundArt role={round.role} seed={round.id} className="h-36 md:h-44" />
          </div>
        </header>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          {ways.map((way) => {
            const kept = saved[way.mode];
            const running = kept && !kept.finished;
            return (
              <section
                key={way.mode}
                aria-label={way.title}
                className={`flex min-w-0 flex-col rounded-2xl border p-6 ${
                  way.mode === "timed" ? "border-signal/60 bg-signal-soft" : "border-line bg-canvas"
                } ${preferred === way.mode ? "ring-2 ring-signal" : ""}`}
              >
                <h2 className="text-[1.375rem] font-semibold">{way.title}</h2>
                <ul className="mt-3 grid gap-2 text-[0.9375rem] leading-relaxed">
                  {way.lines.map((line) => (
                    <li key={line} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-signal"
                      />
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 pt-6">
                  <button
                    type="button"
                    className={primaryButton}
                    onClick={() => onStart(way.mode, !kept)}
                  >
                    {running
                      ? way.mode === "timed"
                        ? "Back to your round"
                        : "Carry on"
                      : kept
                        ? "Open the last report"
                        : `Start ${way.title.toLowerCase()}`}
                  </button>
                  {kept && (
                    <button
                      type="button"
                      className={quietButton}
                      onClick={() => onStart(way.mode, true)}
                    >
                      Start again from zero
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
        <p className="text-[0.9375rem] text-muted">
          {student ? `Good luck, ${student.split(" ")[0]}. ` : ""}
          Your work is kept in this browser as you go.
          {task ? " The code screen needs a computer; everything else works on a phone." : ""}
        </p>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------------------- Room */

const WIDE = "(min-width: 1024px)";
const subscribeWide = (listener: () => void) => {
  const query = window.matchMedia?.(WIDE);
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
};
const isWide = () => window.matchMedia?.(WIDE).matches ?? true;

function Room({
  round,
  task,
  initial,
  source,
  onLeave,
  onFinished,
  onRestart,
}: {
  round: SimRound;
  task: Task | null;
  initial: Session;
  source: LearnSource;
  onLeave: () => void;
  onFinished: () => void;
  onRestart: (mode: SimMode) => void;
}) {
  const [session, update] = useSession(initial);
  const web = isWeb(round);
  const python = useRunner({ round, task, source, session, update });
  const javascript = useWebRunner({ round, task, session, update });
  const runner = web ? javascript : python;
  const [asking, setAsking] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  }, [session]);
  const timed = session.mode === "timed";
  const over = Boolean(session.finished);
  const screens = useMemo(
    () => SIM_SCREENS.filter((screen) => !(task ? PROPOSAL_ONLY : CODE_ONLY).includes(screen.id)),
    [task],
  );
  const index = screens.findIndex((screen) => screen.id === session.screen);
  const title = session.screen === "report" ? "Report" : (screens[index]?.title ?? "Question");

  useEffect(() => {
    if (task && !isWeb(round)) warmPython();
  }, [round, task]);

  const go = useCallback(
    (screen: Session["screen"]) => {
      update(
        (s) => ({
          screen,
          visited: s.visited.includes(screen) ? s.visited : [...s.visited, screen],
        }),
        latest.current.finished
          ? undefined
          : {
              kind: "screen",
              text: `Opened ${SIM_SCREENS.find((entry) => entry.id === screen)?.title ?? "the report"}`,
            },
      );
      document.getElementById("room-scroll")?.scrollTo({ top: 0 });
    },
    [update],
  );

  /** Hands the round in: every test, hidden ones on the server, then the score. */
  const busyRef = useRef(false);
  /** Set the moment it's handed in: the clock can ask again before the page has drawn the report. */
  const handedIn = useRef(false);
  const { handIn } = runner;
  const finish = useCallback(
    async (late: boolean) => {
      if (busyRef.current || handedIn.current || latest.current.finished) return;
      busyRef.current = true;
      setAsking(false);
      setGrading(true);
      setError(null);
      const current = latest.current;
      try {
        let results: CheckResult[] = [];
        let own = 0;
        if (task) {
          const run = await handIn(current.files, current.cases);
          const visible = run.visible;
          own = run.own;
          const done = await source.submit(
            round.id,
            {
              files: current.files,
              flowchart: null,
              seconds: Math.round((Date.now() - current.startedAt) / 1000),
            },
            visible,
          );
          results = done.results;
        }
        const defence = round.defend.map((entry, i) =>
          markWritten(current.defence[String(i)] ?? "", entry.points),
        );
        const written = (round.proposal ?? []).map((section) =>
          markWritten(current.proposal[section.id] ?? "", section.points),
        );
        const sum = (marks: { score: number; max: number }[]) =>
          marks.reduce((t, m) => ({ score: t.score + m.score, max: t.max + m.max }), {
            score: 0,
            max: 0,
          });
        const work: SimWork = {
          tests: {
            passed: results.filter((result) => result.passed).length,
            total: results.length,
          },
          board: reviewBoard(current.board, round.board.needs).share,
          prompts: current.prompts,
          plannedFirst: current.plannedFirst,
          decisions: current.decisions,
          testedAfterKeeping: current.testedAfterKeeping,
          ownTests: own,
          tried: current.tried.length,
          defence: sum(defence),
          ...(task ? {} : { proposal: sum(written) }),
          factsFound: current.facts.length,
          factsTotal: round.question.client.length,
        };
        const score = scoreSim(work);
        handedIn.current = true;
        keepResult(round.id, current.mode, score);
        update(
          () => ({
            finished: { score, results, at: new Date().toISOString(), late },
            screen: "report",
          }),
          { kind: "finish", text: late ? "Time ran out" : "Handed in the round" },
        );
        onFinished();
        window.setTimeout(
          () => document.querySelector<HTMLElement>("[data-room-heading]")?.focus(),
          80,
        );
      } catch (caught) {
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : "The round couldn't be handed in. Check your connection and try again.",
        );
      } finally {
        busyRef.current = false;
        setGrading(false);
      }
    },
    [handIn, onFinished, round, source, task, update],
  );

  // A timed round notes when the page is left, as a real assessment does.
  useEffect(() => {
    if (!timed || over) return;
    const note = () => {
      if (document.visibilityState !== "hidden") return;
      update((s) => ({ leaves: s.leaves + 1 }), { kind: "screen", text: "Left the page" });
      void source.integrity(round.id, "tab_hidden").catch(() => undefined);
    };
    document.addEventListener("visibilitychange", note);
    return () => document.removeEventListener("visibilitychange", note);
  }, [timed, over, round.id, source, update]);

  const next = screens[index + 1];
  const fill = session.screen === "code" || session.screen === "board";
  return (
    <div className="flex h-dvh min-h-0 flex-col bg-canvas text-ink">
      <a
        href="#room"
        className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to the round
      </a>
      <header className="shrink-0 border-b border-line">
        <div className="flex h-14 min-w-0 items-center gap-3 px-3 sm:px-4">
          <button
            type="button"
            onClick={onLeave}
            aria-label="Leave the room"
            title="Leave the room"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line-strong transition-colors hover:border-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
            </svg>
          </button>
          <div className="min-w-0">
            <p className="truncate text-[0.9375rem] leading-tight font-semibold">{round.title}</p>
            <p className="truncate text-[0.8125rem] text-muted">{round.company}</p>
          </div>
          <Steps className="mx-auto hidden xl:flex" screens={screens} session={session} go={go} />
          <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-0">
            {timed && !over && session.endsAt ? (
              <Countdown endsAt={session.endsAt} onEnd={() => void finish(true)} />
            ) : (
              <span className="hidden text-[0.8125rem] text-muted sm:inline">
                {over ? "Finished" : "Practice"}
              </span>
            )}
            <ThemeToggle />
            {over ? (
              <button type="button" className={quietButton} onClick={() => go("report")}>
                Report
              </button>
            ) : (
              <button
                type="button"
                className={primaryButton}
                disabled={grading}
                onClick={() => setAsking(true)}
              >
                {grading ? "Marking…" : "Finish"}
              </button>
            )}
          </div>
        </div>
        <Steps
          className="flex border-t border-line px-2 xl:hidden"
          screens={screens}
          session={session}
          go={go}
        />
      </header>
      {error && (
        <p
          role="alert"
          className="shrink-0 border-b border-line bg-signal-soft px-4 py-2.5 text-[0.9375rem]"
        >
          {error}
        </p>
      )}
      <main
        id="room"
        className={`min-h-0 flex-1 ${fill ? "" : "overflow-hidden"}`}
        aria-label={title}
      >
        <div
          id="room-scroll"
          key={session.screen}
          className={`sim-screen h-full min-h-0 min-w-0 ${
            fill ? "overflow-hidden p-2 sm:p-3" : "overflow-y-auto overscroll-contain"
          }`}
        >
          {fill ? (
            session.screen === "board" ? (
              <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto">
                <h1 className="sr-only">Whiteboard</h1>
                <BoardEditor
                  board={session.board}
                  onChange={(board) => update(() => ({ board }))}
                  readOnly={over}
                  needs={timed && !over ? undefined : round.board.needs}
                  model={timed && !over ? undefined : round.board.model}
                  subject={web ? "web" : "ai"}
                />
              </div>
            ) : wide && task ? (
              <>
                <h1 className="sr-only">Code</h1>
                <Workbench
                  round={round}
                  task={task}
                  given={task.starter}
                  session={session}
                  update={update}
                  source={source}
                  runner={runner}
                  onTests={() => go("tests")}
                />
              </>
            ) : (
              <ReadingCode round={round} files={session.files} />
            )
          ) : session.screen === "report" ? (
            <div className="px-4 pt-6 sm:px-6 sm:pt-8">
              <Report
                round={round}
                starter={task?.starter ?? {}}
                session={session}
                source={source}
                onAgain={() => onRestart(session.mode)}
                onTimed={() => onRestart("timed")}
                onLeave={onLeave}
              />
            </div>
          ) : (
            <div className="mx-auto grid max-w-[80rem] min-w-0 gap-6 px-4 pt-6 pb-16 sm:px-6 sm:pt-8">
              <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2rem]">
                {title}
              </h1>
              {session.screen === "question" && (
                <QuestionScreen round={round} session={session} update={update} />
              )}
              {session.screen === "data" && (
                <DataScreen
                  round={round}
                  session={session}
                  update={update}
                  files={task?.starter ?? {}}
                />
              )}
              {session.screen === "examples" && (
                <ExamplesScreen round={round} session={session} update={update} />
              )}
              {session.screen === "playground" &&
                (web && task ? (
                  <AppPlayground round={round} task={task} session={session} update={update} />
                ) : round.agent && task ? (
                  <AgentPlayground
                    lab={round.agent}
                    round={round}
                    task={task}
                    session={session}
                    update={update}
                    source={source}
                  />
                ) : (
                  <PlaygroundScreen round={round} session={session} update={update} />
                ))}
              {session.screen === "proposal" && (
                <ProposalScreen round={round} session={session} update={update} />
              )}
              {session.screen === "tests" && task && (
                <TestsScreen
                  round={round}
                  task={task}
                  session={session}
                  update={update}
                  runner={runner}
                />
              )}
              {session.screen === "defend" && (
                <DefendScreen round={round} session={session} update={update} />
              )}
              {!over && (
                <div className="flex flex-wrap gap-3 border-t border-line pt-5">
                  {next ? (
                    <button type="button" className={primaryButton} onClick={() => go(next.id)}>
                      Next: {next.title}
                    </button>
                  ) : (
                    <button type="button" className={primaryButton} onClick={() => setAsking(true)}>
                      Finish the round
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      {asking && (
        <FinishDialog
          round={round}
          session={session}
          hasCode={Boolean(task)}
          preview={source.local}
          onCancel={() => setAsking(false)}
          onFinish={() => void finish(false)}
        />
      )}
    </div>
  );
}

function Steps({
  screens,
  session,
  go,
  className,
}: {
  screens: readonly { id: SimScreenId; title: string }[];
  session: Session;
  go: (screen: SimScreenId) => void;
  className: string;
}) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current
      ?.querySelector("[aria-current]")
      ?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [session.screen]);
  return (
    <nav aria-label="Screens" className={`min-w-0 ${className}`}>
      <ol
        ref={list}
        className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]"
      >
        {screens.map((screen, i) => {
          const on = screen.id === session.screen;
          const seen = session.visited.includes(screen.id);
          return (
            <li key={screen.id} className="flex shrink-0 items-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-px w-2 ${seen ? "bg-signal" : "bg-line-strong"}`}
                />
              )}
              <button
                type="button"
                aria-current={on ? "step" : undefined}
                onClick={() => go(screen.id)}
                className={`flex h-10 items-center gap-2 rounded-lg px-2 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${
                  on ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full transition-[background-color,box-shadow] ${
                    on ? "bg-signal ring-4 ring-signal/20" : seen ? "bg-signal" : "bg-line-strong"
                  }`}
                />
                {screen.title}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= endsAt) end.current();
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  const left = Math.max(0, (endsAt - now) / 1000);
  const low = left < 300;
  return (
    <p
      role="timer"
      aria-label={`${Math.ceil(left / 60)} minutes left`}
      className={`rounded-lg px-2.5 py-1.5 font-mono text-[0.9375rem] font-semibold tabular-nums ${low ? "sim-low bg-signal text-on-signal" : "bg-surface"}`}
    >
      {clock(left)}
    </p>
  );
}

function FinishDialog({
  round,
  session,
  hasCode,
  preview,
  onCancel,
  onFinish,
}: {
  round: SimRound;
  session: Session;
  hasCode: boolean;
  preview: boolean;
  onCancel: () => void;
  onFinish: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (typeof element.showModal === "function") element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, []);
  const passed = session.results?.filter((result) => result.passed).length ?? 0;
  const answered = round.defend.filter((_, i) => session.defence[String(i)]?.trim()).length;
  const written = (round.proposal ?? []).filter((s) => session.proposal[s.id]?.trim()).length;
  const rows = [
    ...(hasCode
      ? [
          {
            label: "Tests",
            ok: Boolean(session.results) && passed === session.results?.length,
            text: session.results ? `${passed} of ${session.results.length} pass` : "Not run yet",
          },
          {
            label: "Your own cases",
            ok: session.cases.length >= 2,
            text: `${session.cases.length} written`,
          },
        ]
      : [
          {
            label: "Proposal",
            ok: written === round.proposal?.length,
            text: `${written} of ${round.proposal?.length ?? 0} sections`,
          },
        ]),
    {
      label: "Whiteboard",
      ok: session.board.nodes.length >= 3,
      text: session.board.nodes.length ? `${session.board.nodes.length} parts` : "Empty",
    },
    {
      label: "Defence",
      ok: answered === round.defend.length,
      text: `${answered} of ${round.defend.length} answered`,
    },
  ];
  return (
    <dialog
      ref={dialog}
      aria-labelledby="finish-title"
      onClose={onCancel}
      className="sim-palette m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-canvas p-6 text-ink shadow-[0_30px_80px_-24px_rgb(0_0_0/0.55)]"
    >
      <h2 id="finish-title" className="text-[1.375rem] font-semibold">
        Hand in this round?
      </h2>
      <p className="mt-1.5 text-[0.9375rem] text-muted">
        {preview
          ? "This preview has no server, so only the tests you can see are marked."
          : "The hidden tests run now, and then you see your report."}
      </p>
      <dl className="mt-4 divide-y divide-line border-y border-line text-[0.9375rem]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
            <dt>{row.label}</dt>
            <dd className={row.ok ? "text-success" : "text-signal"}>{row.text}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" className={quietButton} onClick={onCancel}>
          Keep working
        </button>
        <button type="button" className={primaryButton} onClick={onFinish}>
          Hand it in
        </button>
      </div>
    </dialog>
  );
}

/** On a phone the code can be read, not written: a real editor needs the room of a computer. */
function ReadingCode({ round, files }: { round: SimRound; files: Files }) {
  const paths = Object.keys(files).sort(
    (a, b) =>
      Number(round.write.includes(b)) - Number(round.write.includes(a)) || a.localeCompare(b),
  );
  const [open, setOpen] = useState(paths[0] ?? "");
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-1">
      <h1 className="text-[1.375rem] font-semibold">Read the code here</h1>
      <p className="text-[0.9375rem] text-muted">
        Writing it needs a wider screen. Open this round on a computer and carry on from where you
        are if it&apos;s the same browser.
      </p>
      <label className="grid gap-1 text-[0.875rem] font-medium">
        File
        <select
          value={open}
          onChange={(event) => setOpen(event.currentTarget.value)}
          className="h-11 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem]"
        >
          {paths.map((path) => (
            <option key={path}>{path}</option>
          ))}
        </select>
      </label>
      <pre
        // Scrolls both ways, so it must be reachable with a keyboard.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="region"
        aria-label={`${open}, to read`}
        className="min-h-40 flex-1 overflow-auto rounded-xl border border-line bg-[var(--code-bg)] p-3 text-[0.8125rem] leading-relaxed [font-family:var(--font-code)]"
      >
        {files[open as keyof Files]}
      </pre>
      <p className="text-[0.875rem]">
        <RichText text={`You write ${round.write.map((path) => `\`${path}\``).join(" and ")}.`} />
      </p>
    </div>
  );
}
