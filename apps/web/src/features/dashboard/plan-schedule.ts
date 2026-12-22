import type { ModulePace, Plan } from "@witness/shared";

/** Practice days a week, as the plan counts them. */
const DAYS_A_WEEK = 6;

export type ScheduledModule = {
  id: string;
  label: string;
  pace: ModulePace;
  hours: number;
  /** First and last week this module falls in, counting from 1. */
  fromWeek: number;
  toWeek: number;
  start: boolean;
};

/**
 * Lays the plan's modules on a calendar at the student's daily target: each module takes its
 * hours at six practice days a week, one after another. A module always spans at least one week.
 */
export function schedule(plan: Plan): ScheduledModule[] {
  const hoursAWeek = Math.max((plan.dailyMinutes * DAYS_A_WEEK) / 60, 0.25);
  let done = 0;
  return plan.modules.map((module) => {
    const fromWeek = Math.floor(done / hoursAWeek) + 1;
    done += module.hours;
    const toWeek = Math.max(fromWeek, Math.ceil(done / hoursAWeek - 1e-9));
    return {
      id: module.id,
      label: module.label,
      pace: module.pace,
      hours: module.hours,
      fromWeek,
      toWeek,
      start: module.id === plan.startModule,
    };
  });
}

/** "Week 3" or "Weeks 3–5". */
export function weekSpan(item: Pick<ScheduledModule, "fromWeek" | "toWeek">): string {
  return item.fromWeek === item.toWeek
    ? `Week ${item.fromWeek}`
    : `Weeks ${item.fromWeek}–${item.toWeek}`;
}

/** What each step of the plan is for, in our own words: shown in the written plan. */
export const MODULE_OUTCOMES: Record<string, readonly string[]> = {
  html: [
    "Structure a real page with headings, lists, links and forms",
    "Make it readable for screen readers",
  ],
  css: ["Lay out pages with flexbox and grid", "Make them work on phones and in dark mode"],
  javascript: [
    "Write functions, loops and objects with confidence",
    "Make pages respond to clicks and typing",
  ],
  frontend: ["Build components and manage state", "Fetch data and show loading and error states"],
  backend: ["Write an API with routes and validation", "Handle sign-in and errors safely"],
  database: ["Design tables or documents for your app", "Query, join and keep data correct"],
  deploy: ["Use Git and pull requests like a team", "Put your app online with a live link"],
};

/** How each pace reads in the written plan. */
export const PACE_NOTE: Record<ModulePace, string> = {
  full: "Every lesson, from the first idea.",
  fast: "The basics quickly, then harder problems.",
  check: "A short check. Pass it and you skip ahead.",
};
