/** Rules the website checks as the student types and the API enforces. */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 100;
export const EMAIL_MAX = 254;

/** The age of majority in India; younger students need a parent's consent (DPDP Act). */
export const ADULT_AGE = 18;
/** The youngest age that may sign up at all. The API can raise it, never lower it, by setting. */
export const MIN_AGE = 13;

/** The rules a new password must meet, in the order the form lists them. */
export function passwordChecks(password: string) {
  return [
    {
      id: "length",
      label: `At least ${PASSWORD_MIN} characters`,
      met: password.length >= PASSWORD_MIN,
    },
    {
      id: "mix",
      label: "A letter and a number",
      met: /\p{L}/u.test(password) && /\p{N}/u.test(password),
    },
  ] as const;
}

export const PASSWORD_MESSAGE = `Use at least ${PASSWORD_MIN} characters, with a letter and a number.`;

export const isStrongEnough = (password: string) =>
  password.length <= PASSWORD_MAX && passwordChecks(password).every((check) => check.met);

/**
 * Today's date in India as YYYY-MM-DD. Ages count from this, so a student born on 8 December
 * turns 18 at midnight in India, not at midnight UTC.
 */
export function todayInIndia(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** True for a real calendar date written YYYY-MM-DD (not 2004-02-30). */
export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Whole years between a YYYY-MM-DD date of birth and a YYYY-MM-DD day. */
export function ageOn(dateOfBirth: string, day: string): number {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = day.split("-").map(Number) as [number, number, number];
  const hadBirthday = tm > bm || (tm === bm && td >= bd);
  return ty - by - (hadBirthday ? 0 : 1);
}
