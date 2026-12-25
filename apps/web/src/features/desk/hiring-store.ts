import { PLAN_DAYS, type CompanyKind, type PlanDays } from "@witness/content";
import { isSimRole, type SimRoleId } from "@witness/shared";

/** What the student keeps while preparing: answers they can give aloud, and one company's plan. */
export type SavedCheck = {
  company: string;
  advert: string;
  role?: SimRoleId | undefined;
  kind?: CompanyKind | undefined;
  days: PlanDays;
  /** The day it was made, as YYYY-MM-DD, so the plan knows which day today is. */
  made: string;
  done: string[];
};
export type HiringNotes = { said: string[]; check: SavedCheck | null };

const KEY = "witness-hiring";
export const ADVERT_LIMIT = 8000;
const KINDS = ["big_tech", "product_india", "fintech", "ai_first", "analytics", "services"];
const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.length <= 300)
    : [];

/** Reads anything and returns only what's sound; storage can hold whatever an older page wrote. */
export function readNotes(raw: string | null): HiringNotes {
  const empty: HiringNotes = { said: [], check: null };
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    if (!value || typeof value !== "object") return empty;
    const check = value["check"] as Record<string, unknown> | null | undefined;
    const days = PLAN_DAYS.find((n) => n === check?.["days"]);
    const made = check?.["made"];
    const good =
      check &&
      days &&
      typeof made === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(made) &&
      typeof check["advert"] === "string" &&
      typeof check["company"] === "string";
    return {
      said: strings(value["said"]).slice(0, 200),
      check: good
        ? {
            company: (check["company"] as string).slice(0, 80),
            advert: (check["advert"] as string).slice(0, ADVERT_LIMIT),
            ...(isSimRole(check["role"]) ? { role: check["role"] } : {}),
            ...(KINDS.includes(check["kind"] as string)
              ? { kind: check["kind"] as CompanyKind }
              : {}),
            days,
            made,
            done: strings(check["done"]).slice(0, 200),
          }
        : null,
    };
  } catch {
    return empty;
  }
}

export function loadNotes(): HiringNotes {
  try {
    return readNotes(localStorage.getItem(KEY));
  } catch {
    return { said: [], check: null };
  }
}
export function saveNotes(notes: HiringNotes) {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
  } catch {
    // Kept for this visit only.
  }
}

/** Today in the student's own time zone, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}
/** Which day of the plan it is, counted from 1 and never past the last. */
export function planDay(made: string, days: number, now = today()): number {
  const gap = Math.round((Date.parse(`${now}T00:00Z`) - Date.parse(`${made}T00:00Z`)) / 86_400_000);
  return Math.min(days, Math.max(1, gap + 1));
}
