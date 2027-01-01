import type { TrackId } from "./desk/tracks.js";

/**
 * A college's placement batch. Somebody of the placement cell makes one and hands out its code; a
 * student joins with it, sees first what they share, and can leave at any time. The cell never
 * sees code, chats, notes, resumes or mock interviews: only how much was done, and where it's hard.
 */
export const CAMPUS_LIMITS = {
  name: 60,
  college: 120,
  roll: 30,
  batches: 20,
  students: 1000,
} as const;
/** Letters and digits that can't be taken for one another on a blackboard. */
export const CAMPUS_CODE = /^[A-HJ-NP-Z2-9]{8}$/;
export const readCampusCode = (text: string): string | null => {
  const code = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return CAMPUS_CODE.test(code) ? code : null;
};
/** As it's written on a board: ABCD-EFGH. */
export const showCampusCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** What a student shares, and what they don't. Shown before they join, word for word. */
export const CAMPUS_SHARES = [
  "Your name and roll number",
  "How many lessons, tasks and tests you finished, and your test marks",
  "The days you learned on",
  "The modules where you got stuck",
] as const;
export const CAMPUS_KEEPS = [
  "Your code and your submissions",
  "What you ask Witty, and your notes",
  "Mock interviews and your resume",
  "Your email address",
] as const;

export type CampusBatch = {
  id: string;
  name: string;
  college: string;
  code: string;
  /** Whether new students can join. */
  open: boolean;
  createdAt: string;
  students: number;
};
export type CampusStudent = {
  id: string;
  name: string;
  roll: string;
  joinedAt: string;
  /** The last day they learned on, as YYYY-MM-DD in India; null when they haven't begun. */
  lastDay: string | null;
  /** Days they learned on in the last 30. */
  days: number;
  lessons: number;
  solved: number;
  points: number;
  tests: { taken: number; average: number | null };
  /** Tasks solved, by track. */
  tracks: Partial<Record<TrackId, number>>;
};
export type CampusTopic = {
  course: string;
  courseTitle: string;
  module: string;
  title: string;
  track: TrackId;
  /** Students who tried a task of this module, and those who haven't solved what they tried. */
  tried: number;
  stuck: number;
};
export type CampusReport = {
  batch: CampusBatch;
  students: CampusStudent[];
  topics: CampusTopic[];
  /** The last eight weeks, each named by its Monday: who learned, and how many tasks were solved. */
  weeks: { week: string; active: number; solved: number }[];
  /** Today, in India. */
  today: string;
};
/** A batch a student is in. */
export type CampusMembership = {
  id: string;
  batch: string;
  college: string;
  roll: string;
  joinedAt: string;
};
/** What a code leads to, with the name of who made the batch, so a student can tell whose it is. */
export type CampusInvite = { name: string; college: string; by: string };

export type CampusStanding = "active" | "quiet" | "away" | "new";
export const CAMPUS_STANDING: Record<CampusStanding, string> = {
  active: "Learned this week",
  quiet: "Quiet for a week or more",
  away: "Away for three weeks",
  new: "Hasn't begun",
};
const DAY = 86_400_000;
export function campusStanding(student: CampusStudent, today: string): CampusStanding {
  if (!student.lastDay) return "new";
  const days = Math.round((Date.parse(today) - Date.parse(student.lastDay)) / DAY);
  return days < 7 ? "active" : days < 21 ? "quiet" : "away";
}

/** One cell of a CSV file. A text that a spreadsheet would run as a formula stays a text. */
const cell = (value: string | number | null) => {
  const text = value === null ? "" : String(value);
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export function campusCsv(report: CampusReport): string {
  const head = [
    "Roll number",
    "Name",
    "Standing",
    "Last day",
    "Days in the last 30",
    "Lessons",
    "Tasks solved",
    "Points",
    "Tests",
    "Average mark (%)",
  ];
  const rows = report.students.map((student) => [
    student.roll,
    student.name,
    CAMPUS_STANDING[campusStanding(student, report.today)],
    student.lastDay,
    student.days,
    student.lessons,
    student.solved,
    student.points,
    student.tests.taken,
    student.tests.average,
  ]);
  return [head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
