import type { CourseId, Plan, Stack } from "@witness/shared";
import type { CourseOutline } from "./index.js";
import { COURSES, coursePath } from "./outlines.js";
import type { PracticeEntry } from "./practice/build.js";

/* -------------------------------------------------------------------------------- Attendance */

/**
 * Attendance is counted by the calendar in India, where Witness's students are: a day is present
 * when the student learned something that day (ran code, finished a lesson, submitted a task or
 * a test). Opening the site alone doesn't count.
 */
export const ATTENDANCE_ZONE = "Asia/Kolkata";

/** How many days back the calendar shows: a full year, like a contribution graph. */
export const ATTENDANCE_DAYS = 371;

/** One day the student learned on, and how many things they did. Dates are YYYY-MM-DD. */
export type ActivityDay = { date: string; count: number };

export type Attendance = {
  /** Days with activity, oldest first, within the last ATTENDANCE_DAYS. */
  days: ActivityDay[];
  /** Today's date in ATTENDANCE_ZONE. */
  today: string;
  /** Days in a row up to today, or up to yesterday when today has nothing yet. */
  current: number;
  longest: number;
  /** Days present in the window. */
  present: number;
  /** Days present in the last 30 days, today included. */
  lastThirty: number;
};

/** The calendar date of a moment in ATTENDANCE_ZONE. */
export function dayOf(moment: Date, zone = ATTENDANCE_ZONE): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(moment);
}

/** A YYYY-MM-DD date moved by a number of days. Works in UTC, so no daylight saving gets in. */
export function addDays(date: string, days: number): string {
  const moment = new Date(`${date}T00:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + days);
  return moment.toISOString().slice(0, 10);
}

/** Streaks and counts from the days a student was active. */
export function attendanceFrom(input: ActivityDay[], today: string): Attendance {
  const first = addDays(today, -(ATTENDANCE_DAYS - 1));
  const merged = new Map<string, number>();
  for (const day of input) {
    if (day.count <= 0 || day.date < first || day.date > today) continue;
    merged.set(day.date, (merged.get(day.date) ?? 0) + day.count);
  }
  const days = [...merged.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, count]) => ({ date, count }));

  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const { date } of days) {
    run = previous !== null && addDays(previous, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }

  let current = 0;
  let cursor = merged.has(today) ? today : addDays(today, -1);
  while (merged.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  const monthStart = addDays(today, -29);
  return {
    days,
    today,
    current,
    longest,
    present: days.length,
    lastThirty: days.filter((day) => day.date >= monthStart).length,
  };
}

/* ----------------------------------------------------------------------------------- Catalog */

/** A set of courses taken together, such as "Full stack": the Learn tab's paths. */
export type Bundle = {
  id: "frontend" | "backend" | "fullstack";
  title: string;
  summary: string;
  courseIds: CourseId[];
};

/** The paths through the student's stack: front end, back end, and the whole of it. */
export function bundlesFor(stack: Stack): Bundle[] {
  const unique = (ids: CourseId[]) => [...new Set(ids)];
  return [
    {
      id: "fullstack",
      title: "Full stack",
      summary: "Every course in your plan, from your first web page to your database.",
      courseIds: unique(coursePath(stack)),
    },
    {
      id: "frontend",
      title: "Front end",
      summary: "What people see and use: pages, styles, scripts and your framework.",
      courseIds: unique(["html", "css", "javascript", "git", stack.frontend]),
    },
    {
      id: "backend",
      title: "Back end",
      summary: "What runs on the server: APIs, data and the code behind them.",
      courseIds: unique([
        ...(stack.backend === "node_express" ? (["javascript"] as CourseId[]) : []),
        "git",
        stack.backend,
        stack.database,
      ]),
    },
  ];
}

/** What a course is for, in the Learn tab's groups. */
export type CourseArea = "foundations" | "frontend" | "backend" | "database";

const AREAS: Partial<Record<CourseId, CourseArea>> = {
  html: "foundations",
  css: "foundations",
  javascript: "foundations",
  git: "foundations",
  react: "frontend",
  nextjs: "frontend",
  angular: "frontend",
  vue: "frontend",
  node_express: "backend",
  spring_boot: "backend",
  django: "backend",
  fastapi: "backend",
  aspnet: "backend",
  go: "backend",
  postgresql: "database",
  mysql: "database",
  mongodb: "database",
};

export const areaOf = (courseId: CourseId): CourseArea => AREAS[courseId] ?? "foundations";

/** Every course of the full stack track, in the order the Learn tab lists them. */
export const TRACK_COURSES: CourseId[] = COURSES.map((course) => course.id);

/** Whether an id names a course of the track. */
export const isCourseId = (id: string): id is CourseId => (TRACK_COURSES as string[]).includes(id);

/** The Learn tab: every course of the full stack track, and which are the student's. */
export type Catalog = {
  /** Every course of the track, as the course map outlines it. */
  courses: CourseOutline[];
  /** The courses of the student's plan, in order. */
  path: CourseId[];
  /** Courses they added themselves. */
  enrolled: CourseId[];
  bundles: Bundle[];
};

/* ---------------------------------------------------------------------------------- Practice */

/** How a student has done on each practice problem they've tried, by id. */
export type PracticeStatus = Record<string, { solved: boolean; points: number }>;

/** The Practice tab: every problem, and how the student has done on the ones they've tried. */
export type PracticeList = { problems: PracticeEntry[]; status: PracticeStatus };
export type { PracticeEntry };

/* ----------------------------------------------------------------------------------- Profile */

/** What the profile page shows and lets the student change. */
export type ProfileDetails = {
  college: string | null;
  city: string | null;
  about: string | null;
  /** A GitHub username, without the address. */
  github: string | null;
};

/** The profile page: who the student is, what they've told us, and the plan they're on. */
export type ProfileView = {
  name: string;
  email: string;
  joinedAt: string;
  /** "B.Tech student" and the like, from the role chosen at sign-up. */
  role: string | null;
  details: ProfileDetails;
  /**
   * The plan the questionnaire made: stack, the modules in order with their hours, the daily time
   * and the deadline check. Its `decided` is true when Witness chose the stack.
   */
  plan: Plan | null;
};

/** What the profile form sends: only the fields that changed; empty text clears a field. */
export type ProfileChanges = Partial<{
  name: string;
  college: string;
  city: string;
  about: string;
  github: string;
}>;

export const PROFILE_LIMITS = { name: 100, college: 120, city: 60, about: 280 } as const;

/** GitHub usernames: letters, digits and single hyphens, at most 39 characters. */
export const GITHUB_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
