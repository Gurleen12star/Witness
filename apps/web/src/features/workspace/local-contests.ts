import {
  contestById,
  contestsAround,
  monthOf,
  phaseOf,
  seasonOf,
  type Contest,
  type ContestBoard,
  type ContestEntry,
  type ContestHome,
  type ContestRow,
  type ContestTrack,
} from "@witness/content/contests";
import type { TestResult } from "@witness/content";
import { LearnError } from "./source";

/**
 * Contests in the preview, which has no server: the leaderboard holds the one student there is.
 * Everybody else's rows would have to be invented, so there are none.
 */
type Attempts = (testId: string) => { startedAt: string; result: TestResult }[];

function readOne(contest: Contest, attempts: Attempts, now: Date) {
  const list = attempts(contest.id);
  const first = list[0];
  const counts = first && first.startedAt < contest.closesAt ? first : undefined;
  const best = list.reduce<TestResult | null>(
    (top, { result }) => (top && top.points >= result.points ? top : result),
    null,
  );
  const me: ContestEntry | null = counts
    ? {
        rank: 1,
        name: "You",
        college: null,
        points: counts.result.points,
        max: counts.result.max,
        seconds: counts.result.seconds ?? 0,
        me: true,
      }
    : null;
  const row: ContestRow = {
    ...contest,
    phase: phaseOf(contest, now),
    entrants: me ? 1 : 0,
    mine: me && { points: me.points, max: me.max, seconds: me.seconds, rank: me.rank },
    practice: !me && best ? { points: best.points, max: best.max } : null,
  };
  return { row, me };
}

export function localHome(track: ContestTrack, attempts: Attempts): ContestHome {
  const now = new Date();
  const month = monthOf(now);
  const all = contestsAround(track, now).map((contest) => readOne(contest, attempts, now));
  const counted = all.filter(({ row, me }) => me && seasonOf(row) === month);
  const me = counted.length
    ? {
        rank: 1,
        name: "You",
        college: null,
        points: counted.reduce((sum, entry) => sum + (entry.me?.points ?? 0), 0),
        contests: counted.length,
        me: true,
      }
    : null;
  return {
    contests: all.map(({ row }) => row),
    season: { month, entries: me ? [me] : [], me },
  };
}

export function localBoard(id: string, attempts: Attempts): ContestBoard {
  const contest = contestById(id);
  if (!contest) throw new LearnError("not-found", "There's no such contest.");
  const { row, me } = readOne(contest, attempts, new Date());
  return { contest: row, entries: me ? [me] : [], me };
}
