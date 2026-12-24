import {
  ALL_COURSES,
  coursePath,
  findModule,
  getCourse,
  getLesson,
  openLesson,
  getTask,
  isLabModuleId,
  nextStep,
  outlineOf,
  REPO_MODULE,
  setupFromPlan,
  toPublicTask,
  type Workspace,
  NOTE_LIMIT,
} from "@witness/content";
import { getPracticeTask } from "@witness/content/practice";
import { getSimTask } from "@witness/content/sims/private";
import {
  MAX_TASK_SECONDS,
  readFiles,
  readFlowchart,
  type Files,
  type Flowchart,
  type Lesson,
  type Stack,
  type Task,
} from "@witness/shared";
import { sql } from "kysely";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { isUuid, newId } from "../../lib/ids.js";
import { readOnboarding } from "../onboarding/service.js";
import { readPlacements, skippedModules } from "./placement.js";
import { aiPlanCourses, hasAiPlan } from "./ai-track.js";

/** A value stored as JSON. Arrays need this: the driver would otherwise send a Postgres array. */
export const jsonb = <T>(value: T) => sql<T>`${JSON.stringify(value)}::jsonb`;

/** The student's stack, from their finished questionnaire. Learning starts after it. */
export async function stackOf(db: Db, userId: string): Promise<Stack> {
  const onboarding = await readOnboarding(db, userId);
  if (!onboarding.plan) {
    throw conflict("onboarding_required", "Finish setting up your plan first.");
  }
  return onboarding.plan.stack;
}

/**
 * Lessons, tasks, tests and Witty open once a student has a plan, from either questionnaire:
 * the full stack track's or the data and AI tracks'.
 */
export async function requireLearner(db: Db, userId: string): Promise<void> {
  const onboarding = await readOnboarding(db, userId);
  if (onboarding.plan) return;
  if (await hasAiPlan(db, userId)) return;
  throw conflict("onboarding_required", "Finish setting up your plan first.");
}

export async function readWorkspace(db: Db, userId: string, now = new Date()): Promise<Workspace> {
  const onboarding = await readOnboarding(db, userId);
  if (!onboarding.plan) return aiWorkspace(db, userId);
  const stack = onboarding.plan.stack;
  const webLevel = onboarding.answers.webLevel ?? null;
  const [lessonRows, taskRows, skipped, placements] = await Promise.all([
    db.selectFrom("lesson_progress").select("lesson_id").where("user_id", "=", userId).execute(),
    db
      .selectFrom("task_progress")
      .select(["task_id", "best_points", "solved_at"])
      .where("user_id", "=", userId)
      .execute(),
    skippedModules(db, userId),
    readPlacements(db, userId, webLevel, now),
  ]);
  const lessons = new Set(lessonRows.map((row) => row.lesson_id));
  const tasks: Workspace["progress"]["tasks"] = {};
  for (const row of taskRows) {
    tasks[row.task_id] = { points: row.best_points, solved: row.solved_at !== null };
  }
  // The plan's path first, then any course the student added from the Learn tab.
  const enrolled = await enrolledCourses(db, userId);
  const ids = [...new Set([...coursePath(stack), ...enrolled])];
  const courses = ids.flatMap((id) => {
    const course = getCourse(id);
    return course ? [outlineOf(course)] : [];
  });
  const progress = { lessons: [...lessons].sort(), tasks, skipped: [...skipped].sort() };
  const setup = setupFromPlan(onboarding.plan, onboarding.answers.target ?? "not_sure");
  return { stack, courses, progress, placements, setup, next: nextStep(courses, progress, setup) };
}

/**
 * The workspace of a student whose only plan is on the data and AI tracks: their AI courses and
 * progress, with nothing from the full stack track suggested.
 */
async function aiWorkspace(db: Db, userId: string): Promise<Workspace> {
  const courses = await aiPlanCourses(db, userId);
  if (!courses) throw conflict("onboarding_required", "Finish setting up your plan first.");
  const [lessonRows, taskRows] = await Promise.all([
    db.selectFrom("lesson_progress").select("lesson_id").where("user_id", "=", userId).execute(),
    db
      .selectFrom("task_progress")
      .select(["task_id", "best_points", "solved_at"])
      .where("user_id", "=", userId)
      .execute(),
  ]);
  const tasks: Workspace["progress"]["tasks"] = {};
  for (const row of taskRows)
    tasks[row.task_id] = { points: row.best_points, solved: row.solved_at !== null };
  const progress = { lessons: lessonRows.map((row) => row.lesson_id).sort(), tasks, skipped: [] };
  const outlines = courses.map(outlineOf);
  return {
    stack: { frontend: "react", backend: "node_express", database: "postgresql" },
    courses: outlines,
    progress,
    placements: [],
    setup: { level: "foundation", target: "not_sure", dailyMinutes: 60, paces: {} },
    next: nextStep(outlines, progress),
  };
}

/** A lesson of a module that's ready. Anything else is not found, never a hint of what exists. */
export function lessonFor(lessonId: string): Lesson {
  const lesson = getLesson(lessonId);
  const owner =
    lesson && ALL_COURSES.flatMap((course) => course.levels).flatMap((level) => level.modules);
  if (!lesson || !owner?.some((module) => module.ready && module.lessonIds.includes(lessonId))) {
    throw notFound("That lesson doesn't exist.");
  }
  return lesson;
}

/** The same lesson with its text: that of a course's notes is read when it's asked for. */
export async function lessonWithText(lessonId: string): Promise<Lesson> {
  const lesson = lessonFor(lessonId);
  return (await openLesson(lessonId)) ?? lesson;
}

/** Courses the student added from the Learn tab, oldest first. */
export async function enrolledCourses(db: Db, userId: string): Promise<string[]> {
  const rows = await db
    .selectFrom("course_enrolments")
    .select("course_id")
    .where("user_id", "=", userId)
    .orderBy("enrolled_at")
    .execute();
  return rows.map((row) => row.course_id);
}

/**
 * A task the student may open on its own: one of a ready module, or a practice problem (test
 * questions are reached only through a test).
 */
export function moduleTaskFor(taskId: string): Task {
  const practice = getPracticeTask(taskId);
  if (practice) return practice;
  const task = getTask(taskId);
  const sim = getSimTask(taskId);
  if (sim) return sim;
  // Repo rounds belong to no course: any signed-in student may take them.
  if (task?.moduleId === REPO_MODULE) return task;
  const place = task ? findModule(task.moduleId) : undefined;
  if (!task || !place?.module.ready || !place.module.taskIds.includes(taskId)) {
    throw notFound("That task doesn't exist.");
  }
  return task;
}

export async function completeLesson(db: Db, userId: string, lessonId: string, now: Date) {
  // A Lab module is finished the same way a lesson is; its text lives in the website.
  if (!isLabModuleId(lessonId)) lessonFor(lessonId);
  await requireLearner(db, userId);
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
  await requireLearner(db, userId);
  const progress = await db
    .selectFrom("task_progress")
    .select([
      "hints_used",
      "failed_submissions",
      "best_points",
      "solved_at",
      "draft",
      "seconds_spent",
    ])
    .where("user_id", "=", userId)
    .where("task_id", "=", taskId)
    .executeTakeFirst();
  return {
    task: toPublicTask(task, progress?.hints_used ?? 0),
    progress: {
      failedSubmissions: progress?.failed_submissions ?? 0,
      bestPoints: progress?.best_points ?? 0,
      solved: Boolean(progress?.solved_at),
      submitted: Boolean(progress?.solved_at) || (progress?.failed_submissions ?? 0) > 0,
      draft: progress?.draft ?? null,
      seconds: progress?.seconds_spent ?? 0,
    },
  };
}

/* ------------------------------------------------------------------- Drafts and runs */

const draftBody = z.object({ files: z.unknown(), flowchart: z.unknown().optional() });

/** Checks a draft or run's code and flowchart, as sent by the browser. */
export function readWork(input: unknown): { files: Files; flowchart: Flowchart | null } {
  const body = draftBody.safeParse(input);
  const files = body.success ? readFiles(body.data.files) : null;
  if (!body.success || !files) throw badRequest("invalid_files", "Those files can't be saved.");
  const raw = body.data.flowchart;
  const flowchart = raw === undefined || raw === null ? null : readFlowchart(raw);
  if (raw !== undefined && raw !== null && !flowchart) {
    throw badRequest("invalid_flowchart", "That flowchart can't be saved.");
  }
  return { files, flowchart };
}

/**
 * The time the browser reports on a task, in seconds. Clamped: it can't be negative or past the
 * most a task may record.
 */
export function readSeconds(input: unknown): number | null {
  const value =
    input && typeof input === "object" ? (input as { seconds?: unknown }).seconds : undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(MAX_TASK_SECONDS, Math.max(0, Math.floor(value)));
}

/** The most one report may add: a draft is saved every few seconds, so more means a made-up number. */
export const MAX_SECONDS_PER_REPORT = 600;

/** The new total time: only ever up, and by no more than one report's worth. */
export const nextSeconds = (before: number, reported: number | null) =>
  reported === null
    ? before
    : Math.min(
        MAX_TASK_SECONDS,
        Math.max(before, Math.min(reported, before + MAX_SECONDS_PER_REPORT)),
      );

/** Saves the editor's work on a task as the student types, so it's there on any device. */
export async function saveTaskDraft(db: Db, userId: string, taskId: string, input: unknown) {
  moduleTaskFor(taskId);
  await requireLearner(db, userId);
  const draft = readWork(input);
  const reported = readSeconds(input);
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto("task_progress")
      .values({ user_id: userId, task_id: taskId, draft })
      .onConflict((oc) => oc.columns(["user_id", "task_id"]).doUpdateSet({ draft }))
      .execute();
    if (reported === null) return;
    const row = await trx
      .selectFrom("task_progress")
      .select("seconds_spent")
      .where("user_id", "=", userId)
      .where("task_id", "=", taskId)
      .forUpdate()
      .executeTakeFirstOrThrow();
    await trx
      .updateTable("task_progress")
      .set({ seconds_spent: nextSeconds(row.seconds_spent, reported) })
      .where("user_id", "=", userId)
      .where("task_id", "=", taskId)
      .execute();
  });
}

const noteBody = z.object({ note: z.string().trim().max(NOTE_LIMIT) });

/** Keeps the student's own note on a task; an empty one removes it. */
export async function saveTaskNote(db: Db, userId: string, taskId: string, input: unknown) {
  moduleTaskFor(taskId);
  await requireLearner(db, userId);
  const { note } = noteBody.parse(input);
  await db
    .insertInto("task_progress")
    .values({ user_id: userId, task_id: taskId, note })
    .onConflict((oc) => oc.columns(["user_id", "task_id"]).doUpdateSet({ note }))
    .execute();
}

const checkResult = z.object({
  label: z.string().max(200),
  passed: z.boolean(),
  expected: z.string().max(2000).optional(),
  got: z.string().max(2000).optional(),
  hidden: z.boolean().optional(),
});
const runBody = z.object({
  refId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  mode: z.enum(["lesson", "task"]),
  results: z.array(checkResult).max(60).optional(),
});

/** Most runs kept per lesson or task; older ones are let go. */
export const RUNS_KEPT = 200;

/**
 * Records a Run: the code as it was and what the visible checks said, so it can be replayed. The
 * results are the browser's, kept for the student's own history; grading happens on Submit.
 */
export async function recordRun(db: Db, userId: string, input: unknown, now: Date) {
  const body = runBody.parse(input);
  if (body.mode === "lesson") lessonFor(body.refId);
  else moduleTaskFor(body.refId);
  await requireLearner(db, userId);
  const { files, flowchart } = readWork(input);
  const results = (body.results ?? []).map((result) => ({
    label: result.label,
    passed: result.passed,
    ...(result.expected === undefined ? {} : { expected: result.expected }),
    ...(result.got === undefined ? {} : { got: result.got }),
  }));
  const id = newId();
  await db
    .insertInto("runs")
    .values({
      id,
      user_id: userId,
      ref_id: body.refId,
      mode: body.mode,
      kind: "run",
      files,
      flowchart,
      results: jsonb(results),
      passed: results.length ? results.every((result) => result.passed) : null,
      created_at: now,
    })
    .execute();
  await db
    .deleteFrom("runs")
    .where("user_id", "=", userId)
    .where("ref_id", "=", body.refId)
    .where("kind", "=", "run")
    .where(
      "id",
      "not in",
      db
        .selectFrom("runs")
        .select("id")
        .where("user_id", "=", userId)
        .where("ref_id", "=", body.refId)
        .where("kind", "=", "run")
        .orderBy("created_at", "desc")
        .orderBy("id", "desc")
        .limit(RUNS_KEPT),
    )
    .execute();
  return { id, createdAt: now.toISOString() };
}

/** A student's runs and submissions of one lesson or task, newest first. */
export async function listRuns(db: Db, userId: string, refId: string) {
  const rows = await db
    .selectFrom("runs")
    .select(["id", "kind", "passed", "points", "created_at"])
    .where("user_id", "=", userId)
    .where("ref_id", "=", refId)
    .where("mode", "<>", "test")
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .limit(50)
    .execute();
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    passed: row.passed,
    points: row.points,
    createdAt: row.created_at.toISOString(),
  }));
}

/** One run, in full, for replay. Only its owner can read it. */
export async function readRun(db: Db, userId: string, runId: string) {
  if (!isUuid(runId)) throw notFound("That run doesn't exist.");
  const row = await db
    .selectFrom("runs")
    .select([
      "id",
      "ref_id",
      "mode",
      "kind",
      "files",
      "flowchart",
      "results",
      "passed",
      "points",
      "created_at",
      "test_session_id",
    ])
    .where("id", "=", runId)
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!row) throw notFound("That run doesn't exist.");
  // A test's runs open for replay only once the test is over.
  if (row.test_session_id) {
    const session = await db
      .selectFrom("test_sessions")
      .select("submitted_at")
      .where("id", "=", row.test_session_id)
      .executeTakeFirst();
    if (!session?.submitted_at) throw notFound("That run doesn't exist.");
  }
  return {
    id: row.id,
    refId: row.ref_id,
    mode: row.mode,
    kind: row.kind,
    files: row.files,
    flowchart: row.flowchart,
    results: row.results ?? [],
    passed: row.passed,
    points: row.points,
    createdAt: row.created_at.toISOString(),
  };
}
