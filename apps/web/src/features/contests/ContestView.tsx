import type { ContestBoard } from "@witness/content/contests";
import { TASK_POINTS } from "@witness/shared";
import { useEffect, useState } from "react";
import { Panel, Pill, TabHeading } from "@/features/dashboard/parts";
import { Difficulty } from "@/features/workspace/Difficulty";
import { Board } from "./Board";
import { goTo, useNow, type ContestDesk } from "./ContestsTab";
import { dayOfContest, pacesOf, phaseAt, stretch, taken } from "./time";

/** One contest: when it is, what it asks, the student's result, and its leaderboard. */
export function ContestView({ desk, id }: { desk: ContestDesk; id: string }) {
  const { source, track } = desk;
  const [board, setBoard] = useState<ContestBoard | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [mine, setMine] = useState(false);
  const now = useNow();
  const phase = board ? phaseAt(board.contest, now) : null;
  // While it's open the leaderboard moves, so it's read again every half minute.
  useEffect(() => {
    let live = true;
    const read = () =>
      source.contests.board(track, id).then(
        (loaded) => {
          if (!live) return;
          setBoard(loaded);
          setProblem(null);
        },
        (error: unknown) =>
          live && setProblem(error instanceof Error ? error.message : "The contest didn't load."),
      );
    void read();
    if (phase !== "live") return () => void (live = false);
    const timer = window.setInterval(() => void read(), 30_000);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [source, track, id, phase]);

  const back = (
    <a
      href={desk.href()}
      onClick={(event) => goTo(event, () => desk.onOpen())}
      className="text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
    >
      All contests
    </a>
  );
  if (!board)
    return (
      <div className="grid gap-6">
        {back}
        {problem ? (
          <p role="alert" className="rounded-2xl border border-line p-6">
            {problem}
          </p>
        ) : (
          <div className="h-96 animate-pulse rounded-2xl bg-surface" />
        )}
      </div>
    );

  const { contest, me } = board;
  const college = me?.college ?? null;
  const entries =
    mine && college ? board.entries.filter((e) => e.college === college) : board.entries;
  const max = contest.levels.reduce((sum, level) => sum + TASK_POINTS[level], 0);
  const paces = pacesOf(contest, TASK_POINTS).map((pace) => {
    const at = entries.findIndex(
      (entry) =>
        entry.points < pace.points ||
        (entry.points === pace.points && entry.seconds > pace.seconds),
    );
    return {
      name: pace.name,
      line: pace.line,
      value: `${String(pace.points)}/${String(max)}`,
      note: taken(pace.seconds),
      after: at < 0 ? entries.length : at,
    };
  });
  const row = (entry: ContestBoard["entries"][number]) => ({
    ...entry,
    value: `${String(entry.points)}/${String(entry.max)}`,
    note: taken(entry.seconds),
  });
  const until = Date.parse(phase === "live" ? contest.closesAt : contest.opensAt) - now;
  return (
    <div className="grid min-w-0 gap-6">
      {back}
      <TabHeading
        title={contest.title}
        lead={`${dayOfContest(contest)}, ${String(contest.minutes)} minutes on your own clock.`}
      />
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)]">
        <Panel className="min-w-0 p-5 sm:p-6" delay={1} label="The contest">
          <Pill tone={phase === "live" ? "signal" : "muted"}>
            {phase === "live" ? "Open now" : phase === "over" ? "Finished" : "Coming up"}
          </Pill>
          {phase !== "over" && (
            <p role="timer" className="mt-3 font-mono text-[1.5rem] font-semibold tabular-nums">
              {stretch(until)}
              <span className="ml-2 font-sans text-[0.875rem] font-normal text-muted">
                {phase === "live" ? "left" : "to go"}
              </span>
            </p>
          )}
          <ol className="mt-4 divide-y divide-line border-y border-line">
            {contest.levels.map((level, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 py-2.5 text-[0.9375rem]"
              >
                <span className="flex items-center gap-3">
                  Problem {i + 1}
                  <Difficulty level={level} />
                </span>
                <span className="font-mono text-[0.875rem] text-muted">{TASK_POINTS[level]}</span>
              </li>
            ))}
          </ol>
          {me && (
            <p className="mt-4 text-[0.9375rem] text-pretty">
              {me.points ? (
                <>
                  You came in at place <b>{me.rank}</b> with <b>{me.points}</b> of {me.max} points
                  in {taken(me.seconds)}.
                </>
              ) : (
                "You handed it in without points this time. Read how each answer went, then take a past contest as practice."
              )}
            </p>
          )}
          {!me && contest.practice && (
            <p className="mt-4 text-[0.9375rem] text-muted">
              Your best as practice: {contest.practice.points} of {contest.practice.max} points.
            </p>
          )}
          {phase === "upcoming" ? (
            <p className="mt-4 text-[0.875rem] text-pretty text-muted">
              The problems open at midnight. Until then, a past contest is the best way to warm up.
            </p>
          ) : (
            <a
              href={desk.testHref(contest.id)}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5"
            >
              {me
                ? "See my answers"
                : phase === "live"
                  ? "Enter the contest"
                  : "Take it as practice"}
            </a>
          )}
        </Panel>
        <Panel className="min-w-0 p-5 sm:p-6" delay={2} label="Leaderboard">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1.0625rem] font-semibold">
              Leaderboard
              <span className="ml-2 text-[0.875rem] font-normal text-muted">
                {contest.entrants} {contest.entrants === 1 ? "student" : "students"}
              </span>
            </h2>
            {college && (
              <button
                type="button"
                aria-pressed={mine}
                onClick={() => setMine((value) => !value)}
                className="min-h-9 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
              >
                My college only
              </button>
            )}
          </div>
          <Board
            className="mt-4"
            rows={entries.map(row)}
            me={me && row(me)}
            paces={paces}
            empty={
              phase === "upcoming"
                ? "The board fills up on the day."
                : source.local
                  ? "This preview has no other students."
                  : "Nobody has handed it in yet."
            }
          />
        </Panel>
      </div>
    </div>
  );
}
