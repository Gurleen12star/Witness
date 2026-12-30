import type { DeskCourseId, DeskTrackId, Difficulty, TestDefinition } from "@witness/shared";
import { drawTest, type TestCard } from "./desk/desk-tests.js";
import type { PracticeCourse } from "./practice/build.js";

/**
 * Contests, the same on the server and in the preview. Two run every week on every track: a Weekly
 * on Sunday and a Sprint on Wednesday, open the whole day in India. A student's clock starts when
 * they open the problems, so a lab class or a power cut doesn't decide who may take part. Nobody
 * writes them down: the problems are drawn from the track's own, by the contest's name.
 */
export type ContestTrack = DeskTrackId | "full_stack";
export type ContestKind = "weekly" | "sprint";
export type ContestPhase = "upcoming" | "live" | "over";
export type Contest = {
  id: string;
  track: ContestTrack;
  kind: ContestKind;
  number: number;
  title: string;
  minutes: number;
  levels: readonly Difficulty[];
  opensAt: string;
  closesAt: string;
};
/** One line of a leaderboard: a student, or for the student themselves `me`. */
export type ContestEntry = {
  rank: number;
  name: string;
  college: string | null;
  points: number;
  max: number;
  /** From opening the problems to handing them in. */
  seconds: number;
  me: boolean;
};
export type ContestResult = { points: number; max: number; seconds: number; rank: number | null };
export type ContestRow = Contest & {
  phase: ContestPhase;
  /** Students who handed it in while it was open. */
  entrants: number;
  /** What the student did in it: while it was open, or afterwards as practice. */
  mine: ContestResult | null;
  practice: { points: number; max: number } | null;
};
export type SeasonEntry = {
  rank: number;
  name: string;
  college: string | null;
  points: number;
  contests: number;
  me: boolean;
};
export type ContestSeason = { month: string; entries: SeasonEntry[]; me: SeasonEntry | null };
export type ContestHome = { contests: ContestRow[]; season: ContestSeason };
export type ContestBoard = {
  contest: ContestRow;
  entries: ContestEntry[];
  me: ContestEntry | null;
};

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;
/** Sunday 6 September 2026, midnight in India: the first Weekly. */
const FIRST = Date.parse("2026-09-05T18:30:00Z");
/** The Sprint of a week is on the Wednesday after its Weekly. */
const KINDS: Record<
  ContestKind,
  { after: number; minutes: number; levels: readonly Difficulty[]; name: string }
> = {
  weekly: { after: 0, minutes: 90, levels: ["easy", "medium", "medium", "hard"], name: "Weekly" },
  sprint: { after: 3, minutes: 30, levels: ["easy", "medium"], name: "Sprint" },
};

type Pool = { desk: readonly DeskCourseId[] } | { web: readonly PracticeCourse[] };
/** Where each question of a track's contests comes from, in turn. */
const POOLS: Record<ContestTrack, Pool> = {
  full_stack: { web: ["javascript", "css", "postgresql", "react", "html"] },
  ai_ml: { desk: ["python_ml", "ml", "sql_ds", "dl", "stats_ml", "nlp"] },
  data_science: { desk: ["excel", "sql_ds", "data_analysis", "descriptive", "power_bi"] },
  fundamentals: { desk: ["oop", "dbms", "os", "cn"] },
  dsa: {
    desk: ["dsa_arrays", "dsa_strings", "dsa_trees", "dsa_dp", "dsa_hashing", "dsa_graphs"],
  },
  hft: { desk: ["hft_mental", "hft_prob", "hft_cpp", "hft_options", "hft_stats", "hft_lowlat"] },
};
const TRACK_KEYS: Record<ContestTrack, string> = {
  full_stack: "web",
  ai_ml: "ai",
  data_science: "data",
  fundamentals: "core",
  dsa: "dsa",
  hft: "hft",
};
const TRACKS = Object.keys(TRACK_KEYS) as ContestTrack[];
export const isContestTrack = (value: string): value is ContestTrack => value in TRACK_KEYS;

function make(track: ContestTrack, kind: ContestKind, number: number): Contest {
  const { after, minutes, levels, name } = KINDS[kind];
  const opens = FIRST + (number - 1) * WEEK + after * DAY;
  return {
    id: `contest-${TRACK_KEYS[track]}-${kind}-${number}`,
    track,
    kind,
    number,
    title: `${name} Contest ${number}`,
    minutes,
    levels,
    opensAt: new Date(opens).toISOString(),
    closesAt: new Date(opens + DAY).toISOString(),
  };
}

export const phaseOf = (contest: Contest, now: Date): ContestPhase =>
  now.getTime() < Date.parse(contest.opensAt)
    ? "upcoming"
    : now.getTime() < Date.parse(contest.closesAt)
      ? "live"
      : "over";

export function contestById(id: string): Contest | undefined {
  const [, key, kind, number] = /^contest-([a-z]+)-(weekly|sprint)-([1-9]\d{0,3})$/.exec(id) ?? [];
  const track = TRACKS.find((entry) => TRACK_KEYS[entry] === key);
  return track && kind && number ? make(track, kind as ContestKind, Number(number)) : undefined;
}

/** A track's contests around now, the soonest first: the next two, then what's been. */
export function contestsAround(track: ContestTrack, now: Date, past = 10): Contest[] {
  const week = Math.floor((now.getTime() - FIRST) / WEEK) + 1;
  const all = Array.from({ length: Math.ceil(past / 2) + 4 }, (_, i) => week + 2 - i)
    .filter((number) => number > 0)
    .flatMap((number) => [make(track, "weekly", number), make(track, "sprint", number)])
    .sort((a, b) => b.opensAt.localeCompare(a.opensAt));
  const ahead = all.filter((contest) => phaseOf(contest, now) === "upcoming").slice(-2);
  const rest = all.filter((contest) => phaseOf(contest, now) !== "upcoming");
  const live = rest.filter((contest) => phaseOf(contest, now) === "live");
  const over = rest.filter((contest) => phaseOf(contest, now) === "over");
  return [...live, ...ahead.reverse(), ...over.slice(0, past)];
}

export const contestPool = (track: ContestTrack) => POOLS[track];

/** The problems of a contest, from its track's pools in the order `contestPool` names them. */
export function contestTest(
  contest: Contest,
  pools: readonly (readonly TestCard[])[],
): TestDefinition {
  const drawn = drawTest(
    {
      id: contest.id,
      title: contest.title,
      minutes: contest.minutes,
      levels: [...contest.levels],
      courses: [],
    },
    // Another course opens each contest, so the hard one isn't always from the same place.
    pools.map((_, i) => pools[(i + contest.number) % pools.length] ?? []),
  );
  return { ...drawn, sets: drawn.sets.slice(0, 1) };
}

/** The first names of a leaderboard: "Asha K.", never a whole name. */
export function shortName(full: string): string {
  const [first = "Student", last = ""] = full.trim().split(/\s+/);
  return last ? `${first} ${last[0] ?? ""}.` : first || "Student";
}

type Finished = Omit<ContestEntry, "rank">;
/** More points first, then less time; equal on both share a place. */
export function rankEntries(list: readonly Finished[]): ContestEntry[] {
  const sorted = [...list].sort((a, b) => b.points - a.points || a.seconds - b.seconds);
  let rank = 0;
  return sorted.map((entry, i) => {
    const before = sorted[i - 1];
    if (!before || before.points !== entry.points || before.seconds !== entry.seconds) rank = i + 1;
    return { ...entry, rank };
  });
}

/** The month a contest counts for, as it is in India. */
export const seasonOf = (contest: Contest) =>
  monthOf(new Date(Date.parse(contest.opensAt) + DAY / 2));
export const monthOf = (now: Date) =>
  new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 7);
