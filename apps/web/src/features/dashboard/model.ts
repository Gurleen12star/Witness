import {
  addDays,
  ATTENDANCE_DAYS,
  type Attendance,
  type Catalog,
  type CourseOutline,
  type PracticeEntry,
  type PracticeList,
  type Workspace,
} from "@witness/content";
import type { CourseId, Difficulty } from "@witness/shared";
import { pageHref } from "@/config/site";
import { courseShare } from "@/features/workspace/progress";

/* ------------------------------------------------------------------------------------ Tabs */

export const TABS = [
  { id: "home", label: "Dashboard" },
  { id: "roadmaps", label: "Roadmaps" },
  { id: "learn", label: "Learn" },
  { id: "practice", label: "Practice" },
  { id: "contests", label: "Contests" },
  { id: "repo", label: "Repo rounds" },
  { id: "hiring", label: "Hiring" },
  { id: "college", label: "College" },
  { id: "progress", label: "Progress" },
  { id: "profile", label: "Profile" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

/**
 * The tabs on the top bar. Roadmaps are journeys towards a goal (a kind of company, an
 * interview, a role); Learn holds the learning paths, course by course and language by language.
 */
export const NAV_TABS = TABS;
/** The top-bar tab a route belongs to. */
export const navTabOf = (tab: TabId): TabId => tab;

/** Where the dashboard is: a tab, and for Learn the course whose roadmap is open. */
export type Route = {
  tab: TabId;
  course: CourseId | null;
  practiceCourse: string | null;
  /** For Roadmaps: the roadmap that's open. */
  roadmap?: string | null;
  /** For Learn: the interview list that's open. */
  interview?: string | null;
  /** For Repo round: the round that's open. */
  round?: string | null;
  /** For College: the part that's open, and what's open in it (`labs_<sheet>-2`). */
  view?: string | null;
};

const isTab = (value: string | null): value is TabId => TABS.some((tab) => tab.id === value);
const SLUG = /^[a-z][a-z0-9_-]{1,47}$/;

export function routeFromSearch(search: string): Route {
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  const course = params.get("course");
  const map = params.get("map");
  const interview = params.get("interview");
  const round = params.get("round");
  const view = params.get("view");
  return {
    tab: isTab(tab) ? tab : "home",
    course: course && SLUG.test(course) ? (course as CourseId) : null,
    practiceCourse:
      params.get("topic") && SLUG.test(params.get("topic") ?? "") ? params.get("topic") : null,
    roadmap: map && /^[a-z0-9-]{2,40}$/.test(map) ? map : null,
    interview: interview && /^[a-z]{3,16}$/.test(interview) ? interview : null,
    round: round && /^[a-z0-9-]{2,40}$/.test(round) ? round : null,
    view: view && /^[a-z0-9_-]{2,60}$/.test(view) ? view : null,
  };
}

export function searchFor(route: Route): string {
  const params = new URLSearchParams();
  if (route.tab !== "home") params.set("tab", route.tab);
  if (route.tab === "learn" && route.interview) params.set("interview", route.interview);
  else if (route.tab === "learn" && route.course) params.set("course", route.course);
  if (route.tab === "practice" && route.practiceCourse) params.set("topic", route.practiceCourse);
  if (route.tab === "roadmaps" && route.interview) params.set("interview", route.interview);
  else if (route.tab === "roadmaps" && route.roadmap) params.set("map", route.roadmap);
  if ((route.tab === "repo" || route.tab === "hiring") && route.round)
    params.set("round", route.round);
  if ((["college", "contests", "hiring"] as TabId[]).includes(route.tab) && route.view)
    params.set("view", route.view);
  const text = params.toString();
  return text ? `?${text}` : "?";
}

/* ------------------------------------------------------------------------------- Workspace */

/** A link into the workspace, from the dashboard. */
export const workspaceHref = (query = "") => pageHref("learn", { from: "dashboard", query });
export const lessonHref = (id: string) => workspaceHref(`?lesson=${encodeURIComponent(id)}`);
/** A task opens in the workspace; a repo round's task opens its room. */
export const taskHref = (id: string) =>
  /^(?:fs|r)-/.test(id)
    ? pageHref("dashboard", { from: "learn", query: `?tab=repo&round=${encodeURIComponent(id)}` })
    : workspaceHref(`?task=${encodeURIComponent(id)}`);
export const testHref = (id: string) => workspaceHref(`?test=${encodeURIComponent(id)}`);

/* ---------------------------------------------------------------------------------- Report */

export type Report = {
  lessons: number;
  tasks: number;
  practice: number;
  points: number;
};

/** What the student has done, counted once each: course tasks and practice apart. */
export function reportOf(progress: Workspace["progress"]): Report {
  let tasks = 0;
  let practice = 0;
  let points = 0;
  for (const [id, entry] of Object.entries(progress.tasks)) {
    points += entry.points;
    if (!entry.solved) continue;
    if (id.startsWith("p-")) practice += 1;
    else tasks += 1;
  }
  return { lessons: progress.lessons.length, tasks, practice, points };
}

/* --------------------------------------------------------------------------------- Courses */

export type CourseState = "done" | "active" | "new" | "soon";

/** How far a course is: written modules count; a course with none written yet is coming soon. */
export function courseState(course: CourseOutline, progress: Workspace["progress"]) {
  const ready = course.levels.flatMap((level) => level.modules).filter((module) => module.ready);
  const lessons = ready.flatMap((module) => module.lessonIds);
  const tasks = ready.flatMap((module) => module.taskIds);
  const share = courseShare(course, progress);
  const state: CourseState =
    ready.length === 0 ? "soon" : share >= 1 ? "done" : share > 0 ? "active" : "new";
  return {
    state,
    share,
    lessons: lessons.length,
    tasks: tasks.length,
    lessonsDone: lessons.filter((id) => progress.lessons.includes(id)).length,
    tasksDone: tasks.filter((id) => progress.tasks[id]?.solved).length,
    modules: ready.length,
  };
}

/** The first lesson or task of a course the student hasn't done, for its Start or Continue. */
export function nextInCourse(
  course: CourseOutline,
  progress: Workspace["progress"],
): { kind: "lesson" | "task"; id: string } | null {
  for (const level of course.levels) {
    for (const module of level.modules) {
      if (!module.ready || progress.skipped.includes(module.id)) continue;
      const lesson = module.lessonIds.find((id) => !progress.lessons.includes(id));
      if (lesson) return { kind: "lesson", id: lesson };
      const task = module.taskIds.find((id) => !progress.tasks[id]?.solved);
      if (task) return { kind: "task", id: task };
    }
  }
  const first = course.levels.flatMap((level) => level.modules).find((module) => module.ready);
  const lesson = first?.lessonIds[0];
  return lesson ? { kind: "lesson", id: lesson } : null;
}

export const hrefFor = (step: { kind: "lesson" | "task"; id: string }) =>
  step.kind === "lesson" ? lessonHref(step.id) : taskHref(step.id);

/** Whether a course is already in the workspace: on the plan's path or added. */
export const inWorkspace = (catalog: Catalog, courseId: CourseId) =>
  catalog.path.includes(courseId) || catalog.enrolled.includes(courseId);

/* -------------------------------------------------------------------------------- Practice */

export type PracticeFilter = {
  course: string | "all";
  difficulty: Difficulty | "all";
  status: "all" | "solved" | "unsolved" | "tried";
  query: string;
};

export const NO_FILTER: PracticeFilter = {
  course: "all",
  difficulty: "all",
  status: "all",
  query: "",
};

export function filterPractice(list: PracticeList, filter: PracticeFilter): PracticeEntry[] {
  const query = filter.query.trim().toLowerCase();
  return list.problems.filter((problem) => {
    const status = list.status[problem.id];
    if (filter.course !== "all" && problem.courseId !== filter.course) return false;
    if (filter.difficulty !== "all" && problem.difficulty !== filter.difficulty) return false;
    if (filter.status === "solved" && !status?.solved) return false;
    if (filter.status === "unsolved" && status?.solved) return false;
    if (filter.status === "tried" && (!status || status.solved)) return false;
    if (!query) return true;
    return (
      problem.title.toLowerCase().includes(query) ||
      problem.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });
}

/** Solved and total by difficulty, for the summary. */
/** A list of problems, whichever track's, and what the student has done on each. */
export type ProblemList = {
  problems: readonly { id: string; courseId: string; difficulty: Difficulty }[];
  status: Readonly<Record<string, { solved: boolean } | undefined>>;
};

export function practiceTally(list: ProblemList, problems = list.problems) {
  const tally = {
    easy: { solved: 0, total: 0 },
    medium: { solved: 0, total: 0 },
    hard: { solved: 0, total: 0 },
  } satisfies Record<Difficulty, { solved: number; total: number }>;
  for (const problem of problems) {
    tally[problem.difficulty].total += 1;
    if (list.status[problem.id]?.solved) tally[problem.difficulty].solved += 1;
  }
  const solved = tally.easy.solved + tally.medium.solved + tally.hard.solved;
  return { ...tally, solved, total: problems.length };
}

/** The next practice problem after this one in the same course, for "Next problem". */
export function nextProblem(problems: PracticeEntry[], id: string): PracticeEntry | undefined {
  const at = problems.findIndex((problem) => problem.id === id);
  const current = problems[at];
  if (!current) return undefined;
  return problems.slice(at + 1).find((problem) => problem.courseId === current.courseId);
}

/* ------------------------------------------------------------------------------ Attendance */

export type HeatCell = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4; future: boolean };

/** How dark a day's square is: nothing, then four steps up to a busy day. */
export const levelOf = (count: number): HeatCell["level"] =>
  count <= 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;

/** Monday-first weekday, 0 to 6, of a YYYY-MM-DD date. */
const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/**
 * The calendar as columns of weeks, Monday at the top, ending with the week holding today. Days
 * after today are blank. `weeks` columns are shown (a year is 53).
 */
export function heatmap(attendance: Attendance, weeks = 53): HeatCell[][] {
  const counts = new Map(attendance.days.map((day) => [day.date, day.count]));
  const lastMonday = addDays(attendance.today, -weekday(attendance.today));
  const start = addDays(lastMonday, -(weeks - 1) * 7);
  const columns: HeatCell[][] = [];
  for (let week = 0; week < weeks; week += 1) {
    const column: HeatCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(start, week * 7 + day);
      const count = counts.get(date) ?? 0;
      column.push({ date, count, level: levelOf(count), future: date > attendance.today });
    }
    columns.push(column);
  }
  return columns;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Month names over the columns where a month starts. */
export function monthLabels(columns: HeatCell[][]): { index: number; label: string }[] {
  const labels: { index: number; label: string }[] = [];
  let last = -1;
  columns.forEach((column, index) => {
    const first = column[0];
    if (!first) return;
    const month = Number(first.date.slice(5, 7)) - 1;
    if (month !== last) {
      // A label needs room: skip one squeezed in right after the previous.
      if (labels.length === 0 || index - (labels.at(-1)?.index ?? 0) >= 3)
        labels.push({ index, label: MONTHS[month] ?? "" });
      last = month;
    }
  });
  return labels;
}

/** A date as people say it: "10 Dec 2026". */
export function longDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1] ?? ""} ${year}`;
}

export { ATTENDANCE_DAYS };

/* -------------------------------------------------------------------------------- Greeting */

/** Good morning, afternoon or evening, by the student's own clock. */
export function greeting(hour: number): string {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Up to two initials for an avatar. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts.at(-1)] : [parts[0]];
  return (
    letters
      .map((part) => [...(part ?? "")][0] ?? "")
      .join("")
      .toUpperCase() || "W"
  );
}

/** The first name, for a friendly greeting. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** Counts with the right word: "1 lesson", "3 lessons". */
export const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

/** Set when the student moves to another tab, so its heading takes focus once it's drawn. */
export const headingFocus = { pending: false };
