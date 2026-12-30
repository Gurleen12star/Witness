import {
  contestById,
  contestsAround,
  isContestTrack,
  monthOf,
  phaseOf,
  rankEntries,
  seasonOf,
  shortName,
  type Contest,
  type ContestBoard,
  type ContestEntry,
  type ContestHome,
  type ContestRow,
  type SeasonEntry,
} from "@witness/content/contests";
import type { Db } from "../../db/db.js";
import { conflict, notFound } from "../../lib/errors.js";

/**
 * Contests are timed tests that everybody takes on the same day (tests.ts runs them). This reads
 * their leaderboards from the finished sessions: a student's first session, started while the
 * contest was open, is the one that counts. Any later one is practice.
 */
type Counted = Omit<ContestEntry, "rank"> & { userId: string };

/** How many rows of a leaderboard are sent; the student's own place comes with it wherever it is. */
const SHOWN = 100;

const secondsOf = (row: { started_at: Date; submitted_at: Date | null }) =>
  Math.max(
    0,
    Math.round(((row.submitted_at ?? row.started_at).getTime() - row.started_at.getTime()) / 1000),
  );

async function counted(db: Db, contests: readonly Contest[], userId: string) {
  const out = new Map<string, Counted[]>(contests.map((contest) => [contest.id, []]));
  if (!contests.length) return out;
  const rows = await db
    .selectFrom("test_sessions as s")
    .innerJoin("users as u", "u.id", "s.user_id")
    .leftJoin("profile_details as p", "p.user_id", "s.user_id")
    .distinctOn(["s.test_id", "s.user_id"])
    .select([
      "s.test_id",
      "s.user_id",
      "s.started_at",
      "s.submitted_at",
      "s.points",
      "s.max_points",
      "u.display_name",
      "p.college",
    ])
    .where(
      "s.test_id",
      "in",
      contests.map((contest) => contest.id),
    )
    .orderBy("s.test_id")
    .orderBy("s.user_id")
    .orderBy("s.started_at")
    .execute();
  const byId = new Map(contests.map((contest) => [contest.id, contest]));
  for (const row of rows) {
    const contest = byId.get(row.test_id);
    // A session still running has no score yet; one begun after closing is practice.
    if (!contest || !row.submitted_at || row.started_at >= new Date(contest.closesAt)) continue;
    out.get(row.test_id)?.push({
      userId: row.user_id,
      name: shortName(row.display_name),
      college: row.college,
      points: row.points ?? 0,
      max: row.max_points ?? 0,
      seconds: secondsOf(row),
      me: row.user_id === userId,
    });
  }
  return out;
}

const open = ({ userId: _, ...entry }: Counted & { rank?: number }) => entry;

function rowOf(
  contest: Contest,
  entries: readonly ContestEntry[],
  practice: ContestRow["practice"],
  now: Date,
): ContestRow {
  const me = entries.find((entry) => entry.me);
  return {
    ...contest,
    phase: phaseOf(contest, now),
    entrants: entries.length,
    mine: me ? { points: me.points, max: me.max, seconds: me.seconds, rank: me.rank } : null,
    practice: me ? null : practice,
  };
}

/** The best the student did in contests that had closed when they took them. */
async function practised(db: Db, ids: readonly string[], userId: string) {
  const best = new Map<string, { points: number; max: number }>();
  if (!ids.length) return best;
  const rows = await db
    .selectFrom("test_sessions")
    .select(["test_id", "points", "max_points"])
    .where("user_id", "=", userId)
    .where("test_id", "in", [...ids])
    .where("submitted_at", "is not", null)
    .execute();
  for (const row of rows)
    if ((row.points ?? 0) >= (best.get(row.test_id)?.points ?? 0))
      best.set(row.test_id, { points: row.points ?? 0, max: row.max_points ?? 0 });
  return best;
}

export async function readContests(
  db: Db,
  userId: string,
  track: string,
  now: Date,
): Promise<ContestHome> {
  if (!isContestTrack(track)) throw notFound("That track has no contests.");
  const contests = contestsAround(track, now);
  const month = monthOf(now);
  const [lists, best] = await Promise.all([
    counted(db, contests, userId),
    practised(
      db,
      contests.map((contest) => contest.id),
      userId,
    ),
  ]);
  const season = new Map<string, Omit<SeasonEntry, "rank">>();
  for (const contest of contests) {
    if (seasonOf(contest) !== month) continue;
    for (const { userId: id, name, college, points, me } of lists.get(contest.id) ?? []) {
      const entry = season.get(id) ?? { name, college, points: 0, contests: 0, me };
      season.set(id, { ...entry, points: entry.points + points, contests: entry.contests + 1 });
    }
  }
  const table = [...season.values()].sort((a, b) => b.points - a.points || a.contests - b.contests);
  let rank = 0;
  const entries = table.map((entry, i): SeasonEntry => {
    const before = table[i - 1];
    if (!before || before.points !== entry.points || before.contests !== entry.contests)
      rank = i + 1;
    return { ...entry, rank };
  });
  return {
    contests: contests.map((contest) =>
      rowOf(
        contest,
        rankEntries((lists.get(contest.id) ?? []).map(open)),
        best.get(contest.id) ?? null,
        now,
      ),
    ),
    season: {
      month,
      entries: entries.slice(0, SHOWN),
      me: entries.find((entry) => entry.me) ?? null,
    },
  };
}

export async function readContest(
  db: Db,
  userId: string,
  id: string,
  now: Date,
): Promise<ContestBoard> {
  const contest = contestById(id);
  if (!contest) throw notFound("There's no such contest.");
  const [lists, best] = await Promise.all([
    counted(db, [contest], userId),
    practised(db, [id], userId),
  ]);
  const entries = rankEntries((lists.get(id) ?? []).map(open));
  return {
    contest: rowOf(contest, entries, best.get(id) ?? null, now),
    entries: entries.slice(0, SHOWN),
    me: entries.find((entry) => entry.me) ?? null,
  };
}

/** A contest's problems stay shut until it opens. */
export function assertOpened(testId: string, now: Date) {
  const contest = contestById(testId);
  if (contest && phaseOf(contest, now) === "upcoming")
    throw conflict("contest_not_open", `${contest.title} hasn't opened yet.`);
}
