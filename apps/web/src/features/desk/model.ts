import { BANK_CARDS } from "@witness/content/bank";
import { readFoundryId } from "@witness/content/foundry";
import {
  DESK_COURSES,
  DESK_LESSONS,
  DESK_TASK_CARDS,
  type DeskState,
  type InterviewTopicId,
} from "@witness/content";
import {
  DESK_COURSES_INFO,
  COURSE_LEVELS,
  isDeskCourseId,
  isSimRole,
  type DeskCourseId,
  type DeskPlan,
  type DeskTrackId,
  type Course,
  type Module,
  type SimMode,
  type SimRoleId,
  type Task,
} from "@witness/shared";
import type { MouseEvent } from "react";
import { pageHref } from "@/config/site";

export const DESK_TABS = [
  { id: "home", label: "Dashboard" },
  { id: "learn", label: "Learn" },
  { id: "practice", label: "Practice" },
  { id: "contests", label: "Contests" },
  { id: "roadmaps", label: "Roadmaps" },
  { id: "simulation", label: "Repo Rounds" },
  { id: "lab", label: "Visualization" },
  { id: "hiring", label: "Hiring" },
  { id: "college", label: "College" },
  { id: "progress", label: "Progress" },
  { id: "profile", label: "Profile" },
] as const;
export type DeskTab = (typeof DESK_TABS)[number]["id"];
const isTab = (value: string | null): value is DeskTab => DESK_TABS.some((tab) => tab.id === value);
/** Interview prep lives inside Hiring now; links from before still work. */
const tabOf = (value: string | null): DeskTab =>
  value === "interview" ? "hiring" : isTab(value) ? value : "home";

/** Where the student is on the AI page; every part of it is in the address. */
export type DeskRoute = {
  tab: DeskTab;
  course?: DeskCourseId | undefined;
  lesson?: string | undefined;
  task?: string | undefined;
  company?: string | undefined;
  topic?: InterviewTopicId | undefined;
  roadmap?: string | undefined;
  /** An off-platform project: train anywhere, upload predictions. */
  project?: string | undefined;
  /** A role: its simulations, or its path in Hiring. */
  role?: SimRoleId | undefined;
  /** An open simulation, and how it's being taken. */
  round?: string | undefined;
  mode?: SimMode | undefined;
  /** An open Lab module. */
  lab?: string | undefined;
  /** A language or tool in Learn, with its modules from every course. */
  tool?: string | undefined;
  /** An open practice set: a course's problems, or `all`. */
  set?: string | undefined;
  /** The part of Hiring or Practice that's open. */
  view?: string | undefined;
  /** An open drill, or a paper such as `placement-7`. */
  drill?: string | undefined;
  paper?: string | undefined;
  /** The questionnaire, to start or change the plan. */
  setup?: boolean | undefined;
};

const ID = /^[a-z0-9_-]{1,60}$/;

export function routeFromSearch(search: string): DeskRoute {
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  const pick = (key: string) => {
    const value = params.get(key);
    return value && ID.test(value) ? value : undefined;
  };
  const course = params.get("course");
  const role = params.get("role");
  return {
    tab: tabOf(tab),
    course: isDeskCourseId(course) ? course : undefined,
    lesson: pick("lesson"),
    task: pick("task"),
    company: pick("company"),
    topic: pick("topic") as InterviewTopicId | undefined,
    roadmap: pick("roadmap"),
    project: pick("project"),
    role: isSimRole(role) ? role : undefined,
    round: pick("round"),
    mode: params.get("mode") === "timed" ? "timed" : undefined,
    lab: pick("lab"),
    tool: pick("tool"),
    set: pick("set"),
    view: pick("view"),
    drill: pick("drill"),
    paper: pick("paper"),
    setup: params.get("setup") === "1" || undefined,
  };
}

export function searchFor(route: DeskRoute): string {
  const params = new URLSearchParams();
  if (route.tab !== "home") params.set("tab", route.tab);
  for (const key of [
    "course",
    "lesson",
    "task",
    "company",
    "topic",
    "roadmap",
    "project",
    "role",
    "round",
    "mode",
    "lab",
    "tool",
    "set",
    "view",
    "drill",
    "paper",
  ] as const) {
    const value = route[key];
    if (value) params.set(key, value);
  }
  if (route.setup) params.set("setup", "1");
  const text = params.toString();
  return text ? `?${text}` : "./";
}

/* ------------------------------------------------------------------------------ Workspace */

/** The coding workspace, which is its own page: the same one the full stack track uses. */
export const taskHref = (id: string) =>
  pageHref("learn", { from: "ai", query: `?task=${encodeURIComponent(id)}` });
/** A timed test in the workspace: a set's own test, or a company's online assessment. */
export const testPage = (id: string) =>
  pageHref("learn", { from: "ai", query: `?test=${encodeURIComponent(id)}` });
export const lessonHref = (id: string) =>
  pageHref("learn", { from: "ai", query: `?lesson=${encodeURIComponent(id)}` });

/** A lesson with something to write opens in the editor; reading opens here, with room to read. */
export const opensInEditor = (id: string) => Boolean(lessonsById.get(id)?.practice);

/** Where a step of a course opens: a view of this page, or the workspace. */
export function placeForStep(step: { kind: "lesson" | "task"; id: string }): {
  href: string;
  route: DeskRoute | null;
} {
  if (step.kind === "task") return { href: taskHref(step.id), route: null };
  if (opensInEditor(step.id)) return { href: lessonHref(step.id), route: null };
  const route: DeskRoute = { tab: "learn", lesson: step.id };
  return { href: searchFor(route), route };
}

/* ----------------------------------------------------------------------- Course lookups */

export const courseById = (id: DeskCourseId): Course | undefined =>
  DESK_COURSES.find((course) => course.id === id);

/** Every module of a course, with the level it sits in. */
export function modulesWithLevel(course: Course) {
  return course.levels.flatMap((level) => level.modules.map((module) => ({ level, module })));
}

/** Every module of every course, by its id. */
export const DESK_MODULES: ReadonlyMap<string, { course: Course; module: Module }> = new Map(
  DESK_COURSES.flatMap((course) =>
    course.levels.flatMap((level) =>
      level.modules.map((module) => [module.id, { course, module }] as const),
    ),
  ),
);

/** The course, level and module a lesson or task belongs to. */
export function placeOf(
  id: string,
): { course: Course; module: Module; index: number; kind: "lesson" | "task" } | undefined {
  for (const course of DESK_COURSES) {
    for (const level of course.levels) {
      for (const module of level.modules) {
        const lesson = module.lessonIds.indexOf(id);
        if (lesson >= 0) return { course, module, index: lesson, kind: "lesson" };
        const task = module.taskIds.indexOf(id);
        if (task >= 0) return { course, module, index: task, kind: "task" };
      }
    }
  }
  return undefined;
}

/** The step after this one in its module: the next lesson, then the module's tasks. */
export function nextStep(id: string): { kind: "lesson" | "task"; id: string } | undefined {
  const place = placeOf(id);
  if (!place) return undefined;
  const steps = [
    ...place.module.lessonIds.map((lesson) => ({ kind: "lesson" as const, id: lesson })),
    ...place.module.taskIds.map((task) => ({ kind: "task" as const, id: task })),
  ];
  const at = steps.findIndex((step) => step.id === id);
  return steps[at + 1];
}

/** Every graded problem by id, as lists show it: those of the modules and those of the bank. */
export type TaskCard = Pick<Task, "id" | "title" | "difficulty" | "tags">;
export const tasksById = new Map<string, TaskCard>(
  [...DESK_TASK_CARDS, ...BANK_CARDS].map((task) => [task.id, task]),
);
export const lessonsById = new Map(DESK_LESSONS.map((lesson) => [lesson.id, lesson]));

const bankCourse = new Map(BANK_CARDS.map((card) => [card.id, card.course as string]));
/** The course a lesson, task or practice problem belongs to; none for a simulation. */
export const courseOf = (id: string): string | undefined =>
  readFoundryId(id)?.course ?? bankCourse.get(id) ?? placeOf(id)?.course.id;

/** A student's progress on one track alone: work on another track counts there, not here. */
const scoped = new WeakMap<DeskState, { track: DeskTrackId; state: DeskState }>();
export function onTrack(state: DeskState, track: DeskTrackId): DeskState {
  // The same object for the same state, so that nothing below is worked out again.
  const known = scoped.get(state);
  if (known?.track === track) return known.state;
  const mine = new Set(coursesForTrack(track).map((course) => course.id as string));
  const counts = (id: string) => {
    const course = courseOf(id);
    return course ? mine.has(course) : track === "ai_ml";
  };
  const mineOnly: DeskState = {
    ...state,
    progress: {
      ...state.progress,
      lessons: state.progress.lessons.filter(counts),
      tasks: Object.fromEntries(Object.entries(state.progress.tasks).filter(([id]) => counts(id))),
    },
  };
  scoped.set(state, { track, state: mineOnly });
  return mineOnly;
}

/** Courses on a track, the required ones first, then the electives. */
export function coursesForTrack(track: DeskTrackId) {
  const list = DESK_COURSES.filter((course) =>
    isDeskCourseId(course.id) ? DESK_COURSES_INFO[course.id].tracks.includes(track) : false,
  );
  return list.sort((a, b) => {
    const ea = isDeskCourseId(a.id) && DESK_COURSES_INFO[a.id].elective ? 1 : 0;
    const eb = isDeskCourseId(b.id) && DESK_COURSES_INFO[b.id].elective ? 1 : 0;
    return ea - eb;
  });
}

export { storedTrack, storeTrack } from "./desk-home";

/** Ready lessons and tasks of a course, and how many the student has done. */
export function courseProgress(
  course: Course,
  done: { lessons: ReadonlySet<string>; tasks: ReadonlySet<string> },
) {
  const modules = course.levels.flatMap((level) => level.modules).filter((m) => m.ready);
  const lessons = modules.flatMap((m) => m.lessonIds);
  const tasks = modules.flatMap((m) => m.taskIds);
  const finished =
    lessons.filter((id) => done.lessons.has(id)).length +
    tasks.filter((id) => done.tasks.has(id)).length;
  const total = lessons.length + tasks.length;
  return { finished, total, share: total ? finished / total : 0, ready: modules.length };
}

/** What to do next: the first unfinished lesson or task in the plan's ready modules. */
export function nextUp(
  state: DeskState,
): { kind: "lesson" | "task"; id: string; course: string } | null {
  if (!state.plan) return null;
  const lessons = new Set(state.progress.lessons);
  const solved = new Set(
    Object.entries(state.progress.tasks)
      .filter(([, t]) => t.solved)
      .map(([id]) => id),
  );
  // Where the student chose to start comes first, then the rest of the path, checks last.
  const courses = state.plan.courses;
  const first =
    state.answers.start === "course" && state.answers.startCourse
      ? state.answers.startCourse
      : state.plan.startCourse;
  const start = courses.filter((c) => c.id === first);
  const order = [
    ...start,
    ...courses.filter((c) => c.pace !== "check" && c.id !== first),
    ...courses.filter((c) => c.pace === "check" && c.id !== first),
  ];
  for (const planned of order) {
    const course = courseById(planned.id);
    if (!course) continue;
    for (const level of course.levels)
      for (const module of level.modules) {
        if (!module.ready) continue;
        for (const id of module.lessonIds)
          if (!lessons.has(id)) return { kind: "lesson", id, course: course.title };
        for (const id of module.taskIds)
          if (!solved.has(id)) return { kind: "task", id, course: course.title };
      }
  }
  return null;
}

/** Lessons done and tasks solved, as sets. */
export function doneSets(state: DeskState) {
  return {
    lessons: new Set(state.progress.lessons),
    tasks: new Set(
      Object.entries(state.progress.tasks)
        .filter(([, t]) => t.solved)
        .map(([id]) => id),
    ),
  };
}

/** The stages of a track that hold at least one of its courses, with those courses. */
export function levelsForTrack(track: DeskTrackId) {
  const mine = new Set(coursesForTrack(track).map((course) => course.id));
  return COURSE_LEVELS[track]
    .map((stage) => ({
      ...stage,
      courses: stage.courses.filter((id) => mine.has(id)),
    }))
    .filter((stage) => stage.courses.length > 0);
}

/** A plain click moves within the page; a click with a modifier opens a new tab. */
export const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** The plan's courses on a calendar: which weeks each one takes at the student's pace. */
export function planWeeks(plan: DeskPlan) {
  let spent = 0;
  return plan.courses.map((course) => {
    const from = Math.floor(spent / plan.hoursPerWeek) + 1;
    spent += course.hours;
    const to = Math.max(from, Math.ceil(spent / plan.hoursPerWeek));
    return { ...course, from, to };
  });
}

/** A course's title from its id, for text that names it. */
export const courseTitle = (id: string) => (isDeskCourseId(id) ? DESK_COURSES_INFO[id].title : id);

/** What a module's three longer lessons are called, from the easiest to the hardest. */
export const DEPTH_NAMES = { start: "Easy start", core: "At work", deep: "Deep dive" } as const;
