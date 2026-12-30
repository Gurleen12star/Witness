import type { Contest, ContestPhase } from "@witness/content/contests";

/** "2 days 4 h", "3 h 12 min", "4 min 09 s": the two largest parts of a stretch of time. */
export function stretch(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const [d, h, m] = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60];
  if (d) return `${String(d)} ${d === 1 ? "day" : "days"} ${String(h)} h`;
  if (h) return `${String(h)} h ${String(m)} min`;
  return `${String(m)} min ${String(s % 60).padStart(2, "0")} s`;
}
export const taken = (seconds: number) =>
  `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;

export const phaseAt = (contest: Contest, now: number): ContestPhase =>
  now < Date.parse(contest.opensAt)
    ? "upcoming"
    : now < Date.parse(contest.closesAt)
      ? "live"
      : "over";

const day = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Asia/Kolkata",
});
export const dayOfContest = (contest: Contest) => day.format(new Date(contest.opensAt));
export const monthName = (month: string) =>
  new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-15T00:00:00Z`),
  );

/**
 * Paces to measure yourself against, worked out from the contest and not from people: they're
 * drawn as lines across the leaderboard and never take a place in it.
 */
export function pacesOf(contest: Contest, points: Record<string, number>) {
  const each = contest.levels.map((level) => points[level] ?? 0);
  const all = each.reduce((a, b) => a + b, 0);
  const seconds = (share: number) => Math.round(contest.minutes * 60 * share);
  return [
    {
      name: "Interview pace",
      line: "Every problem, with time to spare",
      points: all,
      seconds: seconds(0.8),
    },
    {
      name: "Steady pace",
      line: "All but the last problem",
      points: all - (each.at(-1) ?? 0),
      seconds: seconds(0.9),
    },
    {
      name: "First contest pace",
      line: "The first problem, unhurried",
      points: each[0] ?? 0,
      seconds: seconds(0.5),
    },
  ].filter((pace, i, list) => list.findIndex((other) => other.points === pace.points) === i);
}
