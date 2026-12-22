import {
  findTest,
  getTask,
  placementOutcome,
  summariseTest,
  toTestQuestion,
  type Draft,
  type TestResult,
  type TestSession,
  type TestState,
} from "@witness/content";
import { getTaskPrivate } from "@witness/content/private";
import { getPracticeTask } from "@witness/content/practice";
import { getPracticePrivate } from "@witness/content/practice/private";
import {
  hideDetails,
  summariseIntegrity,
  readFiles,
  readFlowchart,
  TASK_POINTS,
  type CheckResult,
} from "@witness/shared";
import type { Selectable } from "kysely";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import type { TestSessionsTable } from "../../db/schema.js";
import { addSeconds } from "../../lib/clock.js";
import { conflict, forbidden, notFound } from "../../lib/errors.js";
import { isUuid, newId } from "../../lib/ids.js";
import type { Grader } from "../grading/grader.js";
import { jsonb, requireLearner } from "./service.js";
import { pushOf } from "../github/service.js";
import { placementOffered, recordPlacement } from "./placement.js";
import { flowchartCounts } from "./tasks.js";

/** A retake opens this long after the last attempt, with the next set of questions. */
export const RETAKE_SECONDS = 24 * 60 * 60;
/** Leaving the tab this many times submits the test. */
export const LEAVES_ALLOWED = 2;
/** Answers saved this long after the deadline still count (a slow network at the last second). */
const GRACE_SECONDS = 30;

type Row = Selectable<TestSessionsTable>;

/** A test's question: a course task, or a practice problem (a company assessment uses those). */
const questionTask = (id: string) => getTask(id) ?? getPracticeTask(id);
const questionSecret = (id: string) => getTaskPrivate(id) ?? getPracticePrivate(id);

const testFor = (testId: string) => {
  const found = findTest(testId);
  if (!found || found.test.sets.length === 0) throw notFound("That test doesn't exist.");
  return found;
};

/**
 * A level's test is open to every student: the lessons are suggested, never required. A placement
 * test is open only to the students it's offered to.
 */
async function opens(db: Db, userId: string, testId: string): Promise<boolean> {
  const { placement } = testFor(testId);
  return placement ? placementOffered(db, userId, testId) : true;
}

function sessionView(
  row: Pick<
    Row,
    "id" | "test_id" | "started_at" | "deadline_at" | "tab_leaves" | "task_ids" | "answers"
  >,
): TestSession {
  return {
    id: row.id,
    testId: row.test_id,
    startedAt: row.started_at.toISOString(),
    deadlineAt: row.deadline_at.toISOString(),
    tabLeaves: row.tab_leaves,
    questions: row.task_ids.flatMap((id) => {
      const task = questionTask(id);
      return task ? [toTestQuestion(task)] : [];
    }),
    answers: row.answers,
  };
}

const attemptsOf = (db: Db, userId: string, testId: string) =>
  db
    .selectFrom("test_sessions")
    .select(["id", "passed", "points", "max_points", "submitted_at", "auto_submitted"])
    .where("user_id", "=", userId)
    .where("test_id", "=", testId)
    .where("submitted_at", "is not", null)
    .orderBy("submitted_at", "desc")
    .execute();

/** Where a student stands with a test. A session past its deadline is finished here first. */
export async function readTest(
  db: Db,
  grader: Grader,
  userId: string,
  testId: string,
  now: Date,
): Promise<TestState> {
  const { test } = testFor(testId);
  await requireLearner(db, userId);
  await finishExpired(db, grader, userId, now);
  const [open, attempts, running] = await Promise.all([
    opens(db, userId, testId),
    attemptsOf(db, userId, testId),
    db
      .selectFrom("test_sessions")
      .selectAll()
      .where("user_id", "=", userId)
      .where("test_id", "=", testId)
      .where("submitted_at", "is", null)
      .executeTakeFirst(),
  ]);
  const last = attempts[0]?.submitted_at;
  const retakeAt = last ? addSeconds(last, RETAKE_SECONDS) : null;
  const status: TestState["status"] = running
    ? "running"
    : !open
      ? "locked"
      : retakeAt && retakeAt > now
        ? "waiting"
        : "ready";
  return {
    test: summariseTest(test),
    status,
    retakeAt: status === "waiting" && retakeAt ? retakeAt.toISOString() : null,
    attempts: attempts.map((attempt) => ({
      id: attempt.id,
      passed: attempt.passed ?? false,
      points: attempt.points ?? 0,
      max: attempt.max_points ?? 0,
      submittedAt: (attempt.submitted_at ?? now).toISOString(),
      autoSubmitted: attempt.auto_submitted,
    })),
    session: running ? sessionView(running) : null,
  };
}

/**
 * Starts a test: its questions are fixed now, from the next set in turn, so a retake gets
 * different ones. Only one test runs at a time, and a retake waits a day.
 */
export async function startTest(
  db: Db,
  grader: Grader,
  userId: string,
  testId: string,
  now: Date,
): Promise<TestSession> {
  const state = await readTest(db, grader, userId, testId, now);
  if (state.session) return state.session;
  if (state.status === "locked")
    throw forbidden("test_locked", "Finish the lessons before this test.");
  if (state.status === "waiting")
    throw conflict("retake_later", `You can retake this test after ${state.retakeAt ?? "a day"}.`);
  const { test } = testFor(testId);
  const other = await db
    .selectFrom("test_sessions")
    .select("test_id")
    .where("user_id", "=", userId)
    .where("submitted_at", "is", null)
    .executeTakeFirst();
  if (other) throw conflict("test_running", "Another test is under way. Finish it first.");
  const setIndex = state.attempts.length % test.sets.length;
  const taskIds = test.sets[setIndex] ?? [];
  try {
    const row = await db
      .insertInto("test_sessions")
      .values({
        id: newId(),
        user_id: userId,
        test_id: testId,
        set_index: setIndex,
        task_ids: taskIds,
        answers: jsonb(
          Object.fromEntries(
            taskIds.map((id) => [id, { files: questionTask(id)?.starter ?? {}, flowchart: null }]),
          ),
        ),
        started_at: now,
        deadline_at: addSeconds(now, test.minutes * 60),
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return sessionView(row);
  } catch (error) {
    // Two starts at once: the unique index lets one through; the other resumes it.
    if (error instanceof Error && /test_sessions_one_open/.test(error.message)) {
      const running = await readTest(db, grader, userId, testId, now);
      if (running.session) return running.session;
    }
    throw error;
  }
}

async function ownSession(db: Db, userId: string, sessionId: string) {
  if (!isUuid(sessionId)) throw notFound("That test doesn't exist.");
  const row = await db
    .selectFrom("test_sessions")
    .selectAll()
    .where("id", "=", sessionId)
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!row) throw notFound("That test doesn't exist.");
  return row;
}

const answerSchema = z.object({
  taskId: z.string().max(64),
  files: z.unknown(),
  flowchart: z.unknown().optional(),
});

/** Saves one answer while the test runs (every few seconds as the student types). */
export async function saveAnswer(
  db: Db,
  userId: string,
  sessionId: string,
  input: unknown,
  now: Date,
) {
  const row = await ownSession(db, userId, sessionId);
  if (row.submitted_at) throw conflict("test_over", "This test has been submitted.");
  if (now > addSeconds(row.deadline_at, GRACE_SECONDS))
    throw conflict("test_over", "Time is up for this test.");
  const body = answerSchema.parse(input);
  if (!row.task_ids.includes(body.taskId)) throw notFound("That question isn't in this test.");
  const files = readFiles(body.files);
  if (!files) throw forbidden("invalid_files", "Those files can't be saved.");
  const flowchart = body.flowchart ? readFlowchart(body.flowchart) : null;
  const answer: Draft = { files, flowchart };
  // One atomic update of one key, so answers saved at once never overwrite each other.
  await db
    .updateTable("test_sessions")
    .set((eb) => ({
      answers: eb.fn("jsonb_set", [eb.ref("answers"), eb.val(`{${body.taskId}}`), jsonb(answer)]),
    }))
    .where("id", "=", sessionId)
    .where("submitted_at", "is", null)
    .execute();
}

/** Grades every answer, scores the test, and keeps each answer as a run to replay afterwards. */
async function finish(
  db: Db,
  grader: Grader,
  row: Row,
  now: Date,
  auto: boolean,
): Promise<TestResult> {
  const { test, placement } = testFor(row.test_id);
  const questions: TestResult["questions"] = [];
  for (const taskId of row.task_ids) {
    const task = questionTask(taskId);
    const secret = questionSecret(taskId);
    if (!task || !secret) continue;
    const answer = row.answers[taskId] ?? { files: task.starter, flowchart: null };
    const graded = await grader.grade(
      answer.files,
      [...task.visibleChecks, ...secret.hiddenChecks],
      task.language,
    );
    const results: CheckResult[] = [
      ...graded.slice(0, task.visibleChecks.length),
      ...graded.slice(task.visibleChecks.length).map(hideDetails),
    ];
    const max = TASK_POINTS[task.difficulty];
    const share = graded.length
      ? graded.filter((result) => result.passed).length / graded.length
      : 0;
    // Partial credit in tests: each check is worth the same; the flowchart, where needed, a fifth.
    // A placement asks what the student can already do, so only the code counts there.
    const points =
      task.flowchartRequired && !placement
        ? Math.round(max * 0.8 * share + (flowchartCounts(answer.flowchart) ? max * 0.2 : 0))
        : Math.round(max * share);
    questions.push({ taskId, title: task.title, points, max, results, runId: newId() });
  }
  const points = questions.reduce((sum, question) => sum + question.points, 0);
  const max = questions.reduce((sum, question) => sum + question.max, 0);
  const passed = max > 0 && (points / max) * 100 >= test.passMark;

  return db.transaction().execute(async (trx) => {
    const updated = await trx
      .updateTable("test_sessions")
      .set({
        submitted_at: now,
        auto_submitted: auto,
        points,
        max_points: max,
        passed,
        results: Object.fromEntries(
          questions.map((question) => [
            question.taskId,
            { points: question.points, max: question.max, results: question.results },
          ]),
        ),
      })
      .where("id", "=", row.id)
      .where("submitted_at", "is", null)
      .returning("id")
      .executeTakeFirst();
    // Submitted twice at once: the first one counted; this one reads its result.
    if (!updated) return (await resultOf(trx, row.user_id, row.id)) as TestResult;
    const outcome = placement
      ? await recordPlacement(trx, row.user_id, placement, row.id, questions, now)
      : null;
    for (const question of questions) {
      const answer = row.answers[question.taskId];
      await trx
        .insertInto("runs")
        .values({
          id: question.runId ?? newId(),
          user_id: row.user_id,
          ref_id: question.taskId,
          mode: "test",
          kind: "submit",
          test_session_id: row.id,
          files: answer?.files ?? {},
          flowchart: answer?.flowchart ?? null,
          results: jsonb(question.results),
          passed: question.points === question.max,
          points: question.points,
          created_at: now,
        })
        .execute();
    }
    return {
      sessionId: row.id,
      testId: row.test_id,
      passed,
      points,
      max,
      passMark: test.passMark,
      autoSubmitted: auto,
      submittedAt: now.toISOString(),
      seconds: secondsBetween(row.started_at, now),
      integrity: await integrityOf(trx, row.id),
      placement: outcome
        ? { testedOut: outcome.testedOut, skippedModules: outcome.skippedModules }
        : null,
      questions,
    };
  });
}

/** Sessions whose time ran out while the student was away are submitted as they were. */
async function finishExpired(db: Db, grader: Grader, userId: string, now: Date) {
  const expired = await db
    .selectFrom("test_sessions")
    .selectAll()
    .where("user_id", "=", userId)
    .where("submitted_at", "is", null)
    .where("deadline_at", "<", addSeconds(now, -GRACE_SECONDS))
    .execute();
  for (const row of expired) await finish(db, grader, row, now, true);
}

export async function submitTest(
  db: Db,
  grader: Grader,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<TestResult> {
  const row = await ownSession(db, userId, sessionId);
  if (row.submitted_at) return (await resultOf(db, userId, sessionId)) as TestResult;
  return finish(db, grader, row, now, now > addSeconds(row.deadline_at, GRACE_SECONDS));
}

const leaveSchema = z.object({ kind: z.enum(["tab_hidden", "fullscreen_exit"]) });

/**
 * The student left the test's tab, or full screen. Leaving the tab a second time submits the test
 * as it is; leaving full screen is noted and they're asked to go back.
 */
export async function leftTest(
  db: Db,
  grader: Grader,
  userId: string,
  sessionId: string,
  input: unknown,
  now: Date,
) {
  const { kind } = leaveSchema.parse(input);
  const row = await ownSession(db, userId, sessionId);
  if (row.submitted_at)
    return {
      leaves: row.tab_leaves,
      submitted: true as const,
      result: await resultOf(db, userId, sessionId),
    };
  await db
    .insertInto("integrity_events")
    .values({
      id: newId(),
      user_id: userId,
      ref_id: row.test_id,
      kind,
      test_session_id: row.id,
      created_at: now,
    })
    .execute();
  if (kind !== "tab_hidden")
    return { leaves: row.tab_leaves, submitted: false as const, result: null };
  const updated = await db
    .updateTable("test_sessions")
    .set((eb) => ({ tab_leaves: eb("tab_leaves", "+", 1) }))
    .where("id", "=", sessionId)
    .where("submitted_at", "is", null)
    .returningAll()
    .executeTakeFirst();
  if (!updated)
    return {
      leaves: row.tab_leaves,
      submitted: true as const,
      result: await resultOf(db, userId, sessionId),
    };
  if (updated.tab_leaves >= LEAVES_ALLOWED) {
    return {
      leaves: updated.tab_leaves,
      submitted: true as const,
      result: await finish(db, grader, updated, now, true),
    };
  }
  return { leaves: updated.tab_leaves, submitted: false as const, result: null };
}

const secondsBetween = (from: Date, to: Date) =>
  Math.max(0, Math.round((to.getTime() - from.getTime()) / 1000));

/** What the browser noted during a test: each signal, counted. */
async function integrityOf(db: Db, sessionId: string) {
  const events = await db
    .selectFrom("integrity_events")
    .select("kind")
    .where("test_session_id", "=", sessionId)
    .execute();
  return summariseIntegrity(events.map((event) => event.kind));
}

/** A submitted test's result, per question. Nothing is shown while the test runs. */
export async function resultOf(
  db: Db,
  userId: string,
  sessionId: string,
): Promise<TestResult | null> {
  const row = await ownSession(db, userId, sessionId);
  if (!row.submitted_at || !row.results) return null;
  const { test, placement } = testFor(row.test_id);
  const runs = await db
    .selectFrom("runs")
    .select(["id", "ref_id"])
    .where("test_session_id", "=", sessionId)
    .execute();
  const questions = row.task_ids.map((taskId) => {
    const entry = (row.results ?? {})[taskId];
    return {
      taskId,
      title: questionTask(taskId)?.title ?? taskId,
      points: entry?.points ?? 0,
      max: entry?.max ?? 0,
      results: entry?.results ?? [],
      runId: runs.find((run) => run.ref_id === taskId)?.id ?? null,
    };
  });
  const outcome = placement ? placementOutcome(placement, questions) : null;
  const github = await pushOf(db, sessionId);
  return {
    github,
    seconds: secondsBetween(row.started_at, row.submitted_at),
    integrity: await integrityOf(db, row.id),
    sessionId: row.id,
    testId: row.test_id,
    passed: row.passed ?? false,
    points: row.points ?? 0,
    max: row.max_points ?? 0,
    passMark: test.passMark,
    autoSubmitted: row.auto_submitted,
    submittedAt: row.submitted_at.toISOString(),
    placement: outcome
      ? { testedOut: outcome.testedOut, skippedModules: outcome.skippedModules }
      : null,
    questions,
  };
}
