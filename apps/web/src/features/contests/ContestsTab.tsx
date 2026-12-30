import type { ContestHome, ContestRow, ContestTrack } from "@witness/content/contests";
import { TASK_POINTS } from "@witness/shared";
import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { Panel, Pill, TabHeading } from "@/features/dashboard/parts";
import type { LearnSource } from "@/features/workspace/source";
import { ContestView } from "./ContestView";
import { Board } from "./Board";
import { dayOfContest, monthName, phaseAt, stretch, taken } from "./time";

/** What a track's page gives the contests: its data, and the way to one of them and back. */
export type ContestDesk = {
  source: LearnSource;
  track: ContestTrack;
  name: string;
  /** The open contest's id, or undefined for the list. */
  view: string | undefined;
  href: (view?: string) => string;
  onOpen: (view?: string) => void;
  testHref: (id: string) => string;
};

/** The time, once a second: every countdown on the page reads the same clock. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export const goTo = (event: MouseEvent, go: () => void) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
  event.preventDefault();
  go();
};
const primary =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5 active:translate-y-0";

export function ContestsTab({ desk }: { desk: ContestDesk }) {
  return desk.view ? <ContestView desk={desk} id={desk.view} /> : <ContestList desk={desk} />;
}

function ContestList({ desk }: { desk: ContestDesk }) {
  const { source, track } = desk;
  const [home, setHome] = useState<ContestHome | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const now = useNow();
  useEffect(() => {
    let live = true;
    source.contests.home(track).then(
      (loaded) => {
        if (!live) return;
        setHome(loaded);
        setFailed(false);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [source, track, attempt]);

  const phases = new Map(home?.contests.map((contest) => [contest.id, phaseAt(contest, now)]));
  const live = home?.contests.filter((contest) => phases.get(contest.id) === "live") ?? [];
  const ahead = home?.contests.filter((contest) => phases.get(contest.id) === "upcoming") ?? [];
  const over = home?.contests.filter((contest) => phases.get(contest.id) === "over") ?? [];
  return (
    <div className="grid min-w-0 gap-8">
      <TabHeading
        title="Contests"
        lead={`The same problems for everyone on ${desk.name}, on the same day. A Weekly every Sunday, a Sprint every Wednesday, open from midnight to midnight.`}
      />
      {failed ? (
        <p role="alert" className="rounded-2xl border border-line p-6 text-[0.9375rem]">
          The contests didn&apos;t load.{" "}
          <button
            type="button"
            className="font-medium text-signal underline-offset-4 hover:underline"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Try again
          </button>
        </p>
      ) : !home ? (
        <div role="status" className="h-96 animate-pulse rounded-2xl bg-surface">
          <span className="sr-only">Loading the contests…</span>
        </div>
      ) : (
        <>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:gap-5">
            {[...live, ...ahead].slice(0, 2).map((contest, i) => (
              <Next key={contest.id} contest={contest} desk={desk} now={now} delay={i + 1} />
            ))}
          </div>
          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
            <section aria-labelledby="past-contests" className="min-w-0">
              <h2 id="past-contests" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
                Past contests
              </h2>
              <p className="mt-1 text-[0.9375rem] text-muted">
                Take any of them as practice, on the same clock. It doesn&apos;t change the
                leaderboard.
              </p>
              <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-canvas">
                {over.map((contest) => (
                  <Past key={contest.id} contest={contest} desk={desk} />
                ))}
              </ul>
            </section>
            <Panel className="min-w-0 p-5 sm:p-6" delay={3} label="This month">
              <h2 className="text-[1.0625rem] font-semibold">
                Leaderboard, {monthName(home.season.month)}
              </h2>
              <p className="mt-1 text-[0.875rem] text-muted">
                Points from every contest of the month, added up.
              </p>
              <Board
                className="mt-4"
                empty={
                  source.local
                    ? "This preview has no other students. Finish a contest while it's open and your place shows here."
                    : "Nobody has points yet this month. The first contest decides who stands here."
                }
                rows={home.season.entries.map((entry) => ({
                  ...entry,
                  value: `${String(entry.points)} pts`,
                  note: `${String(entry.contests)} ${entry.contests === 1 ? "contest" : "contests"}`,
                }))}
                me={
                  home.season.me && {
                    ...home.season.me,
                    value: `${String(home.season.me.points)} pts`,
                    note: `${String(home.season.me.contests)} ${home.season.me.contests === 1 ? "contest" : "contests"}`,
                  }
                }
              />
            </Panel>
          </div>
          <Rules />
        </>
      )}
    </div>
  );
}

/** A contest that's open or about to: how long is left, what's in it, and the way in. */
function Next({
  contest,
  desk,
  now,
  delay,
}: {
  contest: ContestRow;
  desk: ContestDesk;
  now: number;
  delay: number;
}) {
  const live = phaseAt(contest, now) === "live";
  const until = Date.parse(live ? contest.closesAt : contest.opensAt) - now;
  return (
    <article
      aria-label={contest.title}
      className={`dash-rise relative flex min-w-0 flex-col overflow-hidden rounded-2xl border p-5 sm:p-7 ${live ? "border-signal bg-signal-soft" : "border-line bg-canvas"}`}
      style={{ "--dash-delay": `${String(delay * 70)}ms` } as CSSProperties}
    >
      <Trophy className={live ? "text-signal" : "text-line-strong"} />
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={live ? "signal" : "muted"}>{live ? "Open now" : "Coming up"}</Pill>
        <span className="text-[0.8125rem] text-muted">{dayOfContest(contest)}</span>
      </div>
      <h2 className="mt-3 max-w-[80%] text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">
        {contest.title}
      </h2>
      <p className="mt-1 text-[0.9375rem] text-muted">
        {contest.levels.length} problems, {contest.minutes} minutes,{" "}
        {contest.levels.reduce((sum, level) => sum + TASK_POINTS[level], 0)} points
      </p>
      <p className="mt-5 text-[0.8125rem] text-muted">{live ? "Closes in" : "Opens in"}</p>
      <p role="timer" className="font-mono text-[1.75rem] leading-tight font-semibold tabular-nums">
        {stretch(until)}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {live && !contest.mine && (
          <a href={desk.testHref(contest.id)} className={primary}>
            Enter the contest
          </a>
        )}
        <a
          href={desk.href(contest.id)}
          onClick={(event) => goTo(event, () => desk.onOpen(contest.id))}
          className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-canvas px-4 text-[0.9375rem] font-medium transition-colors hover:border-ink"
        >
          {live ? "Leaderboard" : "What to expect"}
        </a>
        {contest.mine && (
          <p className="text-[0.9375rem]">
            You have <b>{contest.mine.points}</b> of {contest.mine.max} points
            {contest.mine.rank && contest.mine.points ? `, place ${String(contest.mine.rank)}` : ""}
          </p>
        )}
      </div>
    </article>
  );
}

function Past({ contest, desk }: { contest: ContestRow; desk: ContestDesk }) {
  const { mine, practice } = contest;
  return (
    <li className="grid min-w-0 items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-5">
      <div className="min-w-0">
        <a
          href={desk.href(contest.id)}
          onClick={(event) => goTo(event, () => desk.onOpen(contest.id))}
          className="font-medium underline-offset-4 hover:underline"
        >
          {contest.title}
        </a>
        <p className="text-[0.8125rem] text-muted">
          {dayOfContest(contest)}, {contest.minutes} minutes
        </p>
      </div>
      <p className="text-[0.875rem] tabular-nums sm:text-right">
        {mine ? (
          <>
            <b className="font-semibold">
              {mine.points}/{mine.max}
            </b>{" "}
            <span className="text-muted">in {taken(mine.seconds)}</span>
          </>
        ) : practice ? (
          <span className="text-muted">
            Practice: {practice.points}/{practice.max}
          </span>
        ) : (
          <span className="text-muted">Not taken</span>
        )}
      </p>
      <a
        href={desk.testHref(contest.id)}
        aria-label={`Practise ${contest.title}`}
        className="inline-flex min-h-9 w-fit items-center rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium transition-colors hover:border-ink"
      >
        Practise
      </a>
    </li>
  );
}

function Rules() {
  return (
    <section aria-labelledby="contest-rules" className="rounded-2xl bg-surface p-5 sm:p-7">
      <h2 id="contest-rules" className="text-[1.0625rem] font-semibold">
        How a contest works
      </h2>
      <dl className="mt-4 grid gap-x-8 gap-y-4 text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-4">
        {[
          [
            "Your clock is your own",
            "It starts when you open the problems, any time that day. Closing the page doesn't stop it.",
          ],
          ["Points", "Every hidden test you pass earns its part. Harder problems are worth more."],
          ["Places", "More points come first. With equal points, the one who needed less time."],
          [
            "Fair play",
            "Full screen, no hints, and Witty stays out. Leave the tab twice and it's handed in.",
          ],
        ].map(([title, text]) => (
          <div key={title}>
            <dt className="font-medium">{title}</dt>
            <dd className="mt-1 text-[0.875rem] text-pretty text-muted">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Trophy({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`pointer-events-none absolute top-5 right-5 size-16 sm:size-20 ${className}`}
    >
      <path d="M20 10h24v14a12 12 0 0 1-24 0V10ZM20 14h-9c0 9 3 13 10 14M44 14h9c0 9-3 13-10 14M32 36v10M22 54h20M26 54c0-5 2-8 6-8s6 3 6 8" />
    </svg>
  );
}
