/** The current time. Injected so tests can move time forward without waiting. */
export type Clock = { now: () => Date };

export const systemClock: Clock = { now: () => new Date() };

export const addSeconds = (date: Date, seconds: number) =>
  new Date(date.getTime() + seconds * 1000);

/**
 * Today's date in India as YYYY-MM-DD. Ages are worked out from this, so a student born on
 * 8 December turns 18 at midnight in India, not at midnight UTC (05:30 in India).
 */
export function todayInIndia(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Whole years between a YYYY-MM-DD date of birth and a YYYY-MM-DD day. */
export function ageOn(dateOfBirth: string, day: string): number {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = day.split("-").map(Number) as [number, number, number];
  const hadBirthday = tm > bm || (tm === bm && td >= bd);
  return ty - by - (hadBirthday ? 0 : 1);
}
