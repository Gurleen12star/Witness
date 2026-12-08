import {
  COURSES,
  coursePath,
  findModule,
  getCourse,
  getLesson,
  getTask,
  outlineOf,
  type CourseOutline,
} from "@witness/content";
import { TASK_POINTS, type Lesson, type Stack, type Task } from "@witness/shared";
import type { Db } from "../../db/db.js";
import { conflict, notFound } from "../../lib/errors.js";
import { readOnboarding } from "../onboarding/service.js";

/** A task as the student sees it: hints only once they've been taken (and paid for). */
export type PublicTask = Omit<Task, "hints"> & {
  points: number;
  hintsTaken: string[];
  hintsLeft: number;
};

export type Workspace = {
  stack: Stack;
  courses: CourseOutline[];
  progress: {
    lessons: string[];
    tasks: Record<string, { points: number; solved: boolean }>;
  };
  /** Where to pick up: the first lesson or task not yet done. */
  next: { kind: "lesson" | "task"; id: string } | null;
};

/** The student's stack, from their finished questionnaire. Learning starts after it. */
export async function stackOf(db: Db, userId: string): Promise<Stack> {
  const onboarding = await readOnboarding(db, userId);
  if (!onboarding.plan) {
    throw conflict("onboarding_required", "Finish setting up your plan first.");
  }
  return onboarding.plan.stack;
}

export async function readWorkspace(db: Db, userId: string): Promise<Workspace> {
  const stack = await stackOf(db, userId);
  const [lessonRows, taskRows] = await Promise.all([
    db.selectFrom("lesson_progress").select("lesson_id").where("user_id", "=", userId).execute(),
    db
      .selectFrom("task_progress")
      .select(["task_id", "best_points", "solved_at"])
      .where("user_id", "=", userId)
      .execute(),
  ]);
  const lessons = new Set(lessonRows.map((row) => row.lesson_id));
  const tasks: Workspace["progress"]["tasks"] = {};
  for (const row of taskRows) {
    tasks[row.task_id] = { points: row.best_points, solved: row.solved_at !== null };
  }
  const courses = coursePath(stack).flatMap((id) => {
    const course = getCourse(id);
    return course ? [outlineOf(course)] : [];
  });
  return {
    stack,
    courses,
    progress: { lessons: [...lessons].sort(), tasks },
    next: nextStep(courses, lessons, tasks),
  };
}

function nextStep(
  courses: CourseOutline[],
  lessons: Set<string>,
  tasks: Workspace["progress"]["tasks"],
): Workspace["next"] {
  for (const course of courses) {
    for (const level of course.levels) {
      for (const module of level.modules) {
        if (!module.ready) continue;
        const lesson = module.lessonIds.find((id) => !lessons.has(id));
        if (lesson) return { kind: "lesson", id: lesson };
        const task = module.taskIds.find((id) => !tasks[id]?.solved);
        if (task) return { kind: "task", id: task };
      }
    }
  }
  return null;
}

/** A lesson of a module that's ready. Anything else is not found, never a hint of what exists. */
export function lessonFor(lessonId: string): Lesson {
  const lesson = getLesson(lessonId);
  const owner =
    lesson && COURSES.flatMap((course) => course.levels).flatMap((level) => level.modules);
  if (!lesson || !owner?.some((module) => module.ready && module.lessonIds.includes(lessonId))) {
    throw notFound("That lesson doesn't exist.");
  }
  return lesson;
}

/** A practice task of a ready module (test questions are reached only through a test). */
export function moduleTaskFor(taskId: string): Task {
  const task = getTask(taskId);
  const place = task ? findModule(task.moduleId) : undefined;
  if (!task || !place?.module.ready || !place.module.taskIds.includes(taskId)) {
    throw notFound("That task doesn't exist.");
  }
  return task;
}

export async function completeLesson(db: Db, userId: string, lessonId: string, now: Date) {
  lessonFor(lessonId);
  await stackOf(db, userId);
  const row = await db
    .insertInto("lesson_progress")
    .values({ user_id: userId, lesson_id: lessonId, completed_at: now })
    .onConflict((oc) => oc.columns(["user_id", "lesson_id"]).doNothing())
    .returning("completed_at")
    .executeTakeFirst();
  if (row) return row.completed_at;
  const existing = await db
    .selectFrom("lesson_progress")
    .select("completed_at")
    .where("user_id", "=", userId)
    .where("lesson_id", "=", lessonId)
    .executeTakeFirstOrThrow();
  return existing.completed_at;
}

/** The task with the hints the student has already taken, and their saved work. */
export async function readTask(db: Db, userId: string, taskId: string) {
  const task = moduleTaskFor(taskId);
  await stackOf(db, userId);
  const progress = await db
    .selectFrom("task_progress")
    .select(["hints_used", "failed_submissions", "best_points", "solved_at", "draft"])
    .where("user_id", "=", userId)
    .where("task_id", "=", taskId)
    .executeTakeFirst();
  return {
    task: publicTask(task, progress?.hints_used ?? 0),
    progress: {
      failedSubmissions: progress?.failed_submissions ?? 0,
      bestPoints: progress?.best_points ?? 0,
      solved: Boolean(progress?.solved_at),
      draft: progress?.draft ?? null,
    },
  };
}

export function publicTask(task: Task, hintsUsed: number): PublicTask {
  const { hints, ...rest } = task;
  return {
    ...rest,
    points: TASK_POINTS[task.difficulty],
    hintsTaken: hints.slice(0, hintsUsed),
    hintsLeft: hints.filter(Boolean).length - Math.min(hintsUsed, hints.length),
  };
}
