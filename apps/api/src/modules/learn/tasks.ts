import { findModule, type HintResult, type SubmitResult } from "@witness/content";
import { getTaskPrivate } from "@witness/content/private";
import {
  flowchartProblems,
  hideDetails,
  HINT_COSTS,
  scoreTask,
  type Flowchart,
  type Module,
} from "@witness/shared";
import { sql } from "kysely";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { conflict, forbidden } from "../../lib/errors.js";
import { newId } from "../../lib/ids.js";
import type { Grader } from "../grading/grader.js";
import { skippedModules } from "./placement.js";
import { jsonb, moduleTaskFor, readWork, stackOf } from "./service.js";

/** A flowchart counts when it follows every rule and has a step between Start and Stop. */
export const flowchartCounts = (chart: Flowchart | null) =>
  chart !== null && chart.nodes.length >= 3 && flowchartProblems(chart).length === 0;

/**
 * Tasks open once every lesson of their module is done: the lessons teach what they test. A
 * module a placement test showed they know is open from the start.
 */
async function assertTasksOpen(db: Db, userId: string, module: Module) {
  if (module.lessonIds.length === 0) return;
  if ((await skippedModules(db, userId)).has(module.id)) return;
  const done = await db
    .selectFrom("lesson_progress")
    .select("lesson_id")
    .where("user_id", "=", userId)
    .where("lesson_id", "in", module.lessonIds)
    .execute();
  if (done.length < module.lessonIds.length) {
    throw forbidden("tasks_locked", "Finish this module's lessons to open its tasks.");
  }
}

async function openTask(db: Db, userId: string, taskId: string) {
  const task = moduleTaskFor(taskId);
  await stackOf(db, userId);
  const place = findModule(task.moduleId);
  if (place) await assertTasksOpen(db, userId, place.module);
  return task;
}

/**
 * Takes the next hint, which costs points on the task from then on (10%, then 20%, then 30% more).
 * One atomic update, so two clicks at once can't take a hint twice or go past three.
 */
export async function takeHint(db: Db, userId: string, taskId: string): Promise<HintResult> {
  const task = await openTask(db, userId, taskId);
  const row = await db
    .insertInto("task_progress")
    .values({ user_id: userId, task_id: taskId, hints_used: 1 })
    .onConflict((oc) =>
      oc
        .columns(["user_id", "task_id"])
        .doUpdateSet({ hints_used: sql`task_progress.hints_used + 1` })
        .where("task_progress.hints_used", "<", task.hints.length),
    )
    .returning("hints_used")
    .executeTakeFirst();
  if (!row) throw conflict("no_hints_left", "You've taken every hint for this task.");
  const number = row.hints_used;
  return {
    hint: task.hints[number - 1] ?? "",
    number,
    hintsTaken: task.hints.slice(0, number),
    hintsLeft: task.hints.length - number,
    cost: HINT_COSTS[number - 1] ?? 0,
  };
}

/**
 * Grades a submission on the server against the visible and hidden tests, scores it, and keeps it
 * for replay. The student's progress is read and written in one transaction, locked, so two
 * submissions at once can't both count as the free attempt or lose a failure.
 */
export async function submitTask(
  db: Db,
  grader: Grader,
  userId: string,
  taskId: string,
  input: unknown,
  now: Date,
): Promise<SubmitResult> {
  const task = await openTask(db, userId, taskId);
  const secret = getTaskPrivate(taskId);
  if (!secret) throw new Error(`No private data for ${taskId}`);
  const { files, flowchart } = readWork(input);

  const graded = await grader.grade(files, [...task.visibleChecks, ...secret.hiddenChecks]);
  const visible = graded.slice(0, task.visibleChecks.length);
  const hidden = graded.slice(task.visibleChecks.length).map(hideDetails);
  const results = [...visible, ...hidden];
  const passed = results.every((result) => result.passed);
  const problems =
    task.flowchartRequired && flowchart
      ? flowchartProblems(flowchart).map((problem) => problem.message)
      : [];
  const flowchartValid = flowchartCounts(flowchart);

  return db.transaction().execute(async (trx) => {
    await trx
      .insertInto("task_progress")
      .values({ user_id: userId, task_id: taskId })
      .onConflict((oc) => oc.columns(["user_id", "task_id"]).doNothing())
      .execute();
    const progress = await trx
      .selectFrom("task_progress")
      .select(["hints_used", "failed_submissions", "best_points", "solved_at"])
      .where("user_id", "=", userId)
      .where("task_id", "=", taskId)
      .forUpdate()
      .executeTakeFirstOrThrow();

    const score = scoreTask({
      difficulty: task.difficulty,
      passed,
      flowchartRequired: task.flowchartRequired,
      flowchartValid,
      hintsUsed: progress.hints_used,
      failedSubmissions: progress.failed_submissions,
    });
    const solved = progress.solved_at !== null || passed;
    const bestPoints = Math.max(progress.best_points, score.points);
    await trx
      .updateTable("task_progress")
      .set({
        best_points: bestPoints,
        solved_at: progress.solved_at ?? (passed ? now : null),
        // Failures count until the task is solved; practising after that is free.
        failed_submissions: progress.failed_submissions + (passed || progress.solved_at ? 0 : 1),
        draft: { files, flowchart },
      })
      .where("user_id", "=", userId)
      .where("task_id", "=", taskId)
      .execute();

    const runId = newId();
    await trx
      .insertInto("runs")
      .values({
        id: runId,
        user_id: userId,
        ref_id: taskId,
        mode: "task",
        kind: "submit",
        files,
        flowchart,
        results: jsonb(results),
        passed,
        points: score.points,
        created_at: now,
      })
      .execute();

    return { passed, results, score, flowchartProblems: problems, solved, bestPoints, runId };
  });
}

const integrityBody = z.object({
  refId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  kind: z.enum(["paste_blocked", "tab_hidden", "fullscreen_exit"]),
});

/**
 * Notes a paste that was refused or the tab being left during a task. Recorded for the student's
 * own review and their college's reports; in practice tasks it never costs points.
 */
export async function recordIntegrity(db: Db, userId: string, input: unknown, now: Date) {
  const body = integrityBody.parse(input);
  moduleTaskFor(body.refId);
  await db
    .insertInto("integrity_events")
    .values({ id: newId(), user_id: userId, ref_id: body.refId, kind: body.kind, created_at: now })
    .execute();
}
