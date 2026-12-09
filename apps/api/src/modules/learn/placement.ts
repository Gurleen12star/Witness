import {
  getPlacement,
  placementOutcome,
  placementsFor,
  type PlacementTest,
  type PlacementView,
} from "@witness/content";
import type { WebLevel } from "@witness/shared";
import { sql } from "kysely";
import type { Db } from "../../db/db.js";
import { addSeconds } from "../../lib/clock.js";
import { notFound } from "../../lib/errors.js";
import { readOnboarding } from "../onboarding/service.js";
import { jsonb } from "./service.js";

/** A retake opens this long after an attempt (the same wait as every test). */
const RETAKE_SECONDS = 24 * 60 * 60;

/** What the student said they know about the web, from the questionnaire. */
export async function webLevelOf(db: Db, userId: string): Promise<WebLevel | null> {
  const onboarding = await readOnboarding(db, userId);
  return onboarding.answers.webLevel ?? null;
}

/** Every module a placement showed the student knows. */
export async function skippedModules(db: Db, userId: string): Promise<Set<string>> {
  const rows = await db
    .selectFrom("placements")
    .select("skipped_modules")
    .where("user_id", "=", userId)
    .execute();
  return new Set(rows.flatMap((row) => row.skipped_modules));
}

/** Whether this placement test is offered to the student. */
export async function placementOffered(db: Db, userId: string, testId: string) {
  const offers = placementsFor(await webLevelOf(db, userId));
  return offers.some((test) => test.id === testId);
}

/** The placement tests offered to a student, each with where they stand. */
export async function readPlacements(
  db: Db,
  userId: string,
  webLevel: WebLevel | null,
  now: Date,
): Promise<PlacementView[]> {
  const offers = placementsFor(webLevel);
  if (offers.length === 0) return [];
  const ids = offers.map((test) => test.id);
  const [rows, sessions] = await Promise.all([
    db.selectFrom("placements").selectAll().where("user_id", "=", userId).execute(),
    db
      .selectFrom("test_sessions")
      .select(["test_id", "submitted_at"])
      .where("user_id", "=", userId)
      .where("test_id", "in", ids)
      .orderBy("started_at", "desc")
      .execute(),
  ]);
  return offers.map((test): PlacementView => {
    const row = rows.find((entry) => entry.course_id === test.courseId);
    const mine = sessions.filter((session) => session.test_id === test.id);
    const running = mine.some((session) => session.submitted_at === null);
    const last = mine.find((session) => session.submitted_at !== null)?.submitted_at ?? null;
    const retake = last ? addSeconds(last, RETAKE_SECONDS) : null;
    const score =
      row && row.points !== null && row.max_points !== null
        ? { points: row.points, max: row.max_points }
        : null;
    return {
      testId: test.id,
      courseId: test.courseId,
      title: test.title,
      minutes: test.minutes,
      passMark: test.passMark,
      questions: test.sets[0]?.length ?? 0,
      status: running ? "running" : score ? "done" : row?.declined ? "declined" : "offered",
      testedOut: row?.tested_out ?? false,
      skippedModules: row?.skipped_modules ?? [],
      score,
      retakeAt: retake && retake > now ? retake.toISOString() : null,
    };
  });
}

/** "Start me from the beginning": the offer is put away. The test stays open to take later. */
export async function declinePlacement(db: Db, userId: string, courseId: string) {
  const offers = placementsFor(await webLevelOf(db, userId));
  if (!offers.some((test) => test.courseId === courseId))
    throw notFound("There's no placement test for that course.");
  await db
    .insertInto("placements")
    .values({ user_id: userId, course_id: courseId, declined: true })
    .onConflict((conflict) =>
      conflict.columns(["user_id", "course_id"]).doUpdateSet({ declined: true }),
    )
    .execute();
}

/**
 * Keeps a placement's outcome. A retake replaces the result only when it skips at least as much,
 * so one bad day never sends a student back over modules they've shown they know.
 */
export async function recordPlacement(
  db: Db,
  userId: string,
  test: PlacementTest,
  sessionId: string,
  questions: { taskId: string; points: number; max: number }[],
  now: Date,
) {
  const outcome = placementOutcome(test, questions);
  await db
    .insertInto("placements")
    .values({
      user_id: userId,
      course_id: test.courseId,
      declined: false,
      tested_out: outcome.testedOut,
      skipped_modules: jsonb(outcome.skippedModules),
      points: outcome.points,
      max_points: outcome.max,
      test_session_id: sessionId,
      updated_at: now,
    })
    .onConflict((conflict) =>
      conflict
        .columns(["user_id", "course_id"])
        .doUpdateSet((eb) => ({
          declined: false,
          tested_out: eb.ref("excluded.tested_out"),
          skipped_modules: eb.ref("excluded.skipped_modules"),
          points: eb.ref("excluded.points"),
          max_points: eb.ref("excluded.max_points"),
          test_session_id: eb.ref("excluded.test_session_id"),
          updated_at: eb.ref("excluded.updated_at"),
        }))
        .where(
          sql<boolean>`jsonb_array_length(placements.skipped_modules) <= jsonb_array_length(excluded.skipped_modules)`,
        ),
    )
    .execute();
  return outcome;
}

export { getPlacement };
