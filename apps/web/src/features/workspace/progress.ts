import type { CourseOutline, PlacementView, Workspace } from "@witness/content";
import type { Module } from "@witness/shared";

/** What the workspace shows: a lesson or a task, named in the address so it can be shared. */
export type View = { kind: "lesson" | "task" | "test"; id: string };

export type Place = {
  course: CourseOutline;
  level: CourseOutline["levels"][number];
  module: Module;
};

/** The course, level and module an item belongs to, if it's on the student's path. */
export function locate(courses: CourseOutline[], view: View): Place | undefined {
  if (view.kind === "test") return undefined;
  for (const course of courses) {
    for (const level of course.levels) {
      for (const module of level.modules) {
        const ids = view.kind === "lesson" ? module.lessonIds : module.taskIds;
        if (ids.includes(view.id)) return { course, level, module };
      }
    }
  }
  return undefined;
}

/**
 * Whether the module's lessons are done. Tasks and tests are open to every student, so this only
 * decides whether to suggest the lessons first. A module a placement test showed they know counts
 * as done.
 */
export function lessonsDone(module: Module, progress: Workspace["progress"]): boolean {
  return (
    progress.skipped.includes(module.id) ||
    module.lessonIds.every((id) => progress.lessons.includes(id))
  );
}

/** The first lesson of the module the student hasn't done, if any. */
export function nextLesson(module: Module, progress: Workspace["progress"]): string | undefined {
  if (progress.skipped.includes(module.id)) return undefined;
  return module.lessonIds.find((id) => !progress.lessons.includes(id));
}

/** A level's test is open as soon as it's written; the lessons are suggested, not required. */
export function testState(level: CourseOutline["levels"][number]) {
  return level.test.ready ? ("open" as const) : ("soon" as const);
}

/** Share of a course's written lessons and tasks done, from 0 to 1. Skipped modules count as done. */
export function courseShare(course: CourseOutline, progress: Workspace["progress"]): number {
  let total = 0;
  let done = 0;
  for (const level of course.levels) {
    for (const module of level.modules) {
      if (!module.ready) continue;
      total += module.lessonIds.length + module.taskIds.length;
      if (progress.skipped.includes(module.id)) {
        done += module.lessonIds.length + module.taskIds.length;
        continue;
      }
      done += module.lessonIds.filter((id) => progress.lessons.includes(id)).length;
      done += module.taskIds.filter((id) => progress.tasks[id]?.solved).length;
    }
  }
  return total === 0 ? 0 : done / total;
}

/** Every lesson and task in path order, for previous and next. */
export function sequence(courses: CourseOutline[]): View[] {
  return courses.flatMap((course) =>
    course.levels.flatMap((level) =>
      level.modules
        .filter((module) => module.ready)
        .flatMap((module) => [
          ...module.lessonIds.map((id) => ({ kind: "lesson" as const, id })),
          ...module.taskIds.map((id) => ({ kind: "task" as const, id })),
        ]),
    ),
  );
}

export function neighbours(courses: CourseOutline[], view: View) {
  const list = sequence(courses);
  const index = list.findIndex((item) => item.kind === view.kind && item.id === view.id);
  return {
    previous: index > 0 ? list[index - 1] : undefined,
    next: index >= 0 ? list[index + 1] : undefined,
  };
}

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** The view named in a query string, if it's well formed. */
export function viewFromSearch(search: string): View | null {
  const params = new URLSearchParams(search);
  const lesson = params.get("lesson");
  if (lesson && ID.test(lesson)) return { kind: "lesson", id: lesson };
  const task = params.get("task");
  if (task && ID.test(task)) return { kind: "task", id: task };
  const test = params.get("test");
  if (test && ID.test(test)) return { kind: "test", id: test };
  return null;
}

export const searchFor = (view: View) => `?${view.kind}=${encodeURIComponent(view.id)}`;

/** The course a test belongs to, and its level (none for a final or placement test). */
export function locateTest(
  courses: CourseOutline[],
  testId: string,
  placements: PlacementView[] = [],
) {
  const placement = placements.find((entry) => entry.testId === testId);
  if (placement) {
    const course = courses.find((entry) => entry.id === placement.courseId);
    if (course) {
      const test = {
        id: placement.testId,
        title: placement.title,
        minutes: placement.minutes,
        passMark: placement.passMark,
        ready: true,
        questions: placement.questions,
      };
      return { course, level: null, test, placement };
    }
  }
  for (const course of courses) {
    if (course.finalTest.id === testId) return { course, level: null, test: course.finalTest };
    for (const level of course.levels)
      if (level.test.id === testId) return { course, level, test: level.test };
  }
  return undefined;
}
