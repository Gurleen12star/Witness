import {
  TASK_POINTS,
  type Course,
  type ModulePace,
  type Plan,
  type Target,
  type Task,
} from "@witness/shared";
import type { Setup, Workspace } from "./index.js";
import { getOaTest } from "./hiring.js";
import { COURSES, stackTrackCourse } from "./outlines.js";
import { getPlacement, type PlacementTest } from "./placement.js";
import { STACK_TITLES } from "./stack-titles.js";
import { findTestIn } from "./tests.js";

/*
 * What pages need to know about the courses without their text: outlines, the next step, and the
 * tests of the full stack track. The lessons and tasks themselves are in index.ts, which a page
 * downloads only when one is opened.
 */

/** A course as the drawer shows it: every module, and each test's size but not its questions. */
export type CourseOutline = Omit<Course, "levels" | "finalTest"> & {
  levels: (Omit<Course["levels"][number], "test"> & { test: TestSummary })[];
  finalTest: TestSummary;
  /** The titles of its lessons and practice tasks, for the course map. */
  titles: Record<string, string>;
  /** Each practice task's difficulty, for its label. */
  difficulties: Record<string, Task["difficulty"]>;
};
export type TestSummary = {
  id: string;
  title: string;
  minutes: number;
  passMark: number;
  ready: boolean;
  questions: number;
};

export const summariseTest = (test: Course["finalTest"]): TestSummary => ({
  id: test.id,
  title: test.title,
  minutes: test.minutes,
  passMark: test.passMark,
  ready: test.sets.length > 0,
  questions: test.sets[0]?.length ?? 0,
});

/** What an outline shows of a lesson or task: its title, and a task's difficulty. */
export type Named = { title: string; difficulty?: Task["difficulty"] };

/** Makes outlines from a list of what lessons and tasks are called. */
export const outlinesFrom =
  (named: (id: string) => Named | undefined) =>
  (course: Course): CourseOutline => ({
    id: course.id,
    title: course.title,
    summary: course.summary,
    levels: course.levels.map((level) => ({ ...level, test: summariseTest(level.test) })),
    finalTest: summariseTest(course.finalTest),
    ...itemsOf(course, named),
  });

function itemsOf(course: Course, named: (id: string) => Named | undefined) {
  const titles: Record<string, string> = {};
  const difficulties: Record<string, Task["difficulty"]> = {};
  for (const module of course.levels.flatMap((level) => level.modules)) {
    if (!module.ready) continue;
    for (const id of module.lessonIds) {
      const lesson = named(id);
      if (lesson) titles[id] = lesson.title;
    }
    for (const id of module.taskIds) {
      const task = named(id);
      if (task?.difficulty) {
        titles[id] = task.title;
        difficulties[id] = task.difficulty;
      }
    }
  }
  return { titles, difficulties };
}

/** A task as the student sees it: hints only once they've been taken (and paid for). */
export type PublicTask = Omit<Task, "hints"> & {
  points: number;
  hintsTaken: string[];
  hintsLeft: number;
};

export function toPublicTask(task: Task, hintsUsed: number): PublicTask {
  const { hints, ...rest } = task;
  const taken = Math.max(0, Math.min(hintsUsed, hints.length));
  return {
    ...rest,
    points: TASK_POINTS[task.difficulty],
    hintsTaken: hints.slice(0, taken),
    hintsLeft: hints.length - taken,
  };
}

/** A full stack course as the drawer shows it. For a course of any track, see `outlineOf`. */
export const stackOutlineOf = outlinesFrom((id) => {
  const found = STACK_TITLES[id];
  return found && { title: found[0], ...(found[1] ? { difficulty: found[1] } : {}) };
});

/** Reads the setup from a plan. Git goes with "Git and deployment"; each stack course with its part. */
export function setupFromPlan(plan: Plan, target: Target): Setup {
  const pace = (id: string): ModulePace => plan.modules.find((m) => m.id === id)?.pace ?? "full";
  return {
    level: plan.level,
    target,
    dailyMinutes: plan.dailyMinutes,
    paces: {
      html: pace("html"),
      git: pace("deploy"),
      css: pace("css"),
      javascript: pace("javascript"),
      [plan.stack.frontend]: pace("frontend"),
      [plan.stack.backend]: pace("backend"),
      [plan.stack.database]: pace("database"),
    },
  };
}

/**
 * The first lesson or task not yet done, in course order. On a fast track a module starts with its
 * medium task (the lessons are there when it's needed); a course taken as a short check is left
 * to its placement test.
 */
export function nextStep(
  courses: CourseOutline[],
  progress: Workspace["progress"],
  setup?: Pick<Setup, "paces">,
): Workspace["next"] {
  const lessons = new Set(progress.lessons);
  const skipped = new Set(progress.skipped);
  const pending = (course: CourseOutline) => {
    for (const level of course.levels) {
      for (const module of level.modules) {
        if (!module.ready || skipped.has(module.id)) continue;
        if (setup?.paces[course.id] === "fast") {
          const medium = module.taskIds.find((id) => id.endsWith("-medium"));
          const taken = module.lessonIds.every((id) => lessons.has(id));
          if (medium && !taken && !progress.tasks[medium]?.solved)
            return { kind: "task" as const, id: medium };
        }
        const lesson = module.lessonIds.find((id) => !lessons.has(id));
        if (lesson) return { kind: "lesson" as const, id: lesson };
        const task = module.taskIds.find((id) => !progress.tasks[id]?.solved);
        if (task) return { kind: "task" as const, id: task };
      }
    }
    return null;
  };
  // Courses taken as a short check come last: the student passes their placement test, or comes
  // back to them once the rest is done.
  const checks = (course: CourseOutline) => setup?.paces[course.id] === "check";
  for (const course of courses.filter((entry) => !checks(entry))) {
    const found = pending(course);
    if (found) return found;
  }
  for (const course of courses.filter(checks)) {
    const found = pending(course);
    if (found) return found;
  }
  return null;
}

/** A test question as the student sees it during a test: no hints. */
export type TestQuestion = Omit<PublicTask, "hintsTaken" | "hintsLeft">;

export function toTestQuestion(task: Task): TestQuestion {
  const { hints: _hints, ...rest } = task;
  return { ...rest, points: TASK_POINTS[task.difficulty] };
}

/**
 * A test and where it sits: a level's test, a course's final test (level null), or a placement
 * test (level null, with `placement`).
 */
export function findStackTest(
  testId: string,
): (NonNullable<ReturnType<typeof findTestIn>> & { placement?: PlacementTest }) | undefined {
  const placement = getPlacement(testId);
  if (placement) {
    const course = stackTrackCourse(placement.courseId);
    return course ? { course, level: null, test: placement, placement } : undefined;
  }
  // A company's online assessment: practice problems on a clock, filed under JavaScript.
  const assessment = getOaTest(testId);
  if (assessment) {
    const course = stackTrackCourse("javascript");
    return course ? { course, level: null, test: assessment } : undefined;
  }
  return findTestIn(COURSES, testId);
}
