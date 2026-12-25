import { type ExecResult, type HintResult, type SubmitResult } from "@witness/content";
import { getTaskPrivate } from "@witness/content/private";
import { getPracticePrivate } from "@witness/content/practice/private";
import { getSimPrivate, getSimRound } from "@witness/content/sims/private";
import {
  flowchartProblems,
  hideDetails,
  HINT_COSTS,
  INTEGRITY_KINDS,
  summariseIntegrity,
  isNativeLanguage,
  NATIVE_LANGUAGES,
  readyToRun,
  scoreTask,
  type Files,
  type Flowchart,
} from "@witness/shared";
import { sql } from "kysely";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { conflict, forbidden, notFound } from "../../lib/errors.js";
import { newId } from "../../lib/ids.js";
import type { Grader } from "../grading/grader.js";
import { runMysql } from "../grading/native/mysql.js";
import { runNative } from "../grading/native/run.js";
import {
  jsonb,
  moduleTaskFor,
  nextSeconds,
  readSeconds,
  readWork,
  requireLearner,
} from "./service.js";

/** A flowchart counts when it follows every rule and has a step between Start and Stop. */
export const flowchartCounts = (chart: Flowchart | null) =>
  chart !== null && chart.nodes.length >= 3 && flowchartProblems(chart).length === 0;

async function openTask(db: Db, userId: string, taskId: string) {
  const task = moduleTaskFor(taskId);
  await requireLearner(db, userId);
  return task;
}

/**
 * Runs a task's visible tests for the Run button, for the languages that run on the server. The
 * checks come from the task, never from the browser, and nothing is scored or saved.
 */
export async function execTask(
  db: Db,
  grader: Grader,
  userId: string,
  taskId: string,
  input: unknown,
): Promise<ExecResult> {
  const task = await openTask(db, userId, taskId);
  const { files, language, shown } = readyToRun(task, readWork(input).files);
  if (isNativeLanguage(language)) {
    const done = await runNative(files, shown, language);
    return {
      results: done.results,
      printed: done.printed,
      problems: done.problems,
      table: null,
      ...(done.figures?.length ? { figures: done.figures } : {}),
    };
  }
  const results = await grader.grade(files, shown, language);
  if (language !== "mysql") return { results, printed: [], problems: [], table: null };
  const [own] = await runMysql(files, [{ kind: "sql", label: "Your query", rows: [] }]);
  return {
    results,
    printed: [],
    problems: own && !own.ok ? [own.error] : [],
    table: own?.ok ? { columns: own.columns ?? [], rows: own.rows } : null,
  };
}

/** Runs a lesson's snippet in a server-side language, with no checks: for "Open in editor" then Run. */
export async function runSnippet(input: unknown): Promise<ExecResult> {
  const { language } = z.object({ language: z.enum([...NATIVE_LANGUAGES, "mysql"]) }).parse(input);
  const { files } = readWork(input);
  if (language === "mysql") {
    const [own] = await runMysql(files, [{ kind: "sql", label: "Your query", rows: [] }]);
    return {
      results: [],
      printed: [],
      problems: own && !own.ok ? [own.error] : [],
      table: own?.ok ? { columns: own.columns ?? [], rows: own.rows } : null,
    };
  }
  const done = await runNative(files, [], language);
  return { results: [], printed: done.printed, problems: done.problems, table: null };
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

/** How many failed submissions open the walkthrough before a task is solved. */
export const WALKTHROUGH_AFTER = 2;

export type Walkthrough = {
  /** The way to think it through, step by step, in words. */
  steps: string[];
  /** Mistakes students often make here. */
  mistakes: string[];
  /** The reference answer, to compare with. */
  solution: Files;
  /** Opened before solving: it counted as taking every hint. */
  early: boolean;
};

/**
 * The step-by-step solution: open once a task is solved, or after a few honest tries. Opening it
 * before solving counts as taking every hint, so the points stay fair.
 */
export async function openWalkthrough(
  db: Db,
  userId: string,
  taskId: string,
): Promise<Walkthrough> {
  const task = await openTask(db, userId, taskId);
  const secret = getTaskPrivate(taskId) ?? getPracticePrivate(taskId) ?? getSimPrivate(taskId);
  if (!secret) throw notFound("That task doesn't exist.");
  const progress = await db
    .selectFrom("task_progress")
    .select(["failed_submissions", "solved_at"])
    .where("user_id", "=", userId)
    .where("task_id", "=", taskId)
    .executeTakeFirst();
  const solved = Boolean(progress?.solved_at);
  if (!solved && (progress?.failed_submissions ?? 0) < WALKTHROUGH_AFTER) {
    throw forbidden(
      "walkthrough_locked",
      `Submit ${WALKTHROUGH_AFTER} honest tries first. The walkthrough opens after that, or once you solve it.`,
    );
  }
  if (!solved) {
    await db
      .updateTable("task_progress")
      .set({ hints_used: task.hints.length })
      .where("user_id", "=", userId)
      .where("task_id", "=", taskId)
      .execute();
  }
  return {
    steps: task.hints,
    mistakes: secret.commonMistakes,
    solution: secret.solution,
    early: !solved,
  };
}

/**
 * A simulation hands over a repo, and the student writes some of its files. The others are graded
 * as they were given, whatever the browser sent, so changing the practice model or the data can't
 * pass a test.
 */
export function withGivenFiles(taskId: string, starter: Files, files: Files): Files {
  const round = getSimRound(taskId);
  if (!round) return files;
  const given = Object.entries(starter).filter(
    ([path]) => !round.write.includes(path) && path !== "main.py",
  );
  return { ...files, ...Object.fromEntries(given) };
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
  const secret = getTaskPrivate(taskId) ?? getPracticePrivate(taskId) ?? getSimPrivate(taskId);
  if (!secret) throw new Error(`No private data for ${taskId}`);
  const { files, flowchart } = readWork(input);

  const ready = readyToRun(task, withGivenFiles(taskId, task.starter, files), secret);
  const graded = await grader.grade(ready.files, [...ready.shown, ...ready.hidden], ready.language);
  const visible = graded.slice(0, ready.shown.length);
  // A simulation's report names what each hidden test tried, so there's something to learn from.
  const named = getSimRound(taskId) !== undefined;
  const hidden = graded
    .slice(ready.shown.length)
    .map((result) => ({ ...hideDetails(result), ...(named ? { label: result.label } : {}) }));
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
      .select(["hints_used", "failed_submissions", "best_points", "solved_at", "seconds_spent"])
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
    const seconds = nextSeconds(progress.seconds_spent, readSeconds(input));
    await trx
      .updateTable("task_progress")
      .set({
        best_points: bestPoints,
        solved_at: progress.solved_at ?? (passed ? now : null),
        // Failures count until the task is solved; practising after that is free.
        failed_submissions: progress.failed_submissions + (passed || progress.solved_at ? 0 : 1),
        draft: { files, flowchart },
        seconds_spent: seconds,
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

    const events = await trx
      .selectFrom("integrity_events")
      .select("kind")
      .where("user_id", "=", userId)
      .where("ref_id", "=", taskId)
      .where("test_session_id", "is", null)
      .execute();
    return {
      passed,
      results,
      score,
      flowchartProblems: problems,
      solved,
      bestPoints,
      runId,
      seconds,
      integrity: summariseIntegrity(events.map((event) => event.kind)),
    };
  });
}

const integrityBody = z.object({
  refId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  kind: z.enum(INTEGRITY_KINDS),
});

/**
 * Notes a paste that was refused, the tab or window being left, and the like, during a task or a
 * test question. Recorded for the student's own review and their college's reports; in practice
 * tasks it never costs points. During a test it's attached to that test.
 */
export async function recordIntegrity(db: Db, userId: string, input: unknown, now: Date) {
  const body = integrityBody.parse(input);
  const running = await db
    .selectFrom("test_sessions")
    .select("id")
    .where("user_id", "=", userId)
    .where("submitted_at", "is", null)
    .where(sql<boolean>`${body.refId} = any(task_ids)`)
    .executeTakeFirst();
  if (!running) moduleTaskFor(body.refId);
  await db
    .insertInto("integrity_events")
    .values({
      id: newId(),
      user_id: userId,
      ref_id: body.refId,
      kind: body.kind,
      test_session_id: running?.id ?? null,
      created_at: now,
    })
    .execute();
}
