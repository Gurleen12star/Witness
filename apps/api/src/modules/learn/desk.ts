import { DESK_COURSES, getCourse, isLabModuleId, type DeskState } from "@witness/content";
import {
  DESK_ONBOARDING_VERSION,
  buildDeskPlan,
  readDeskAnswers,
  readDeskDraft,
  type DeskDraft,
  type DeskPlan,
  type DeskTrackId,
} from "@witness/shared";
import type { Db } from "../../db/db.js";
import { badRequest, forbidden } from "../../lib/errors.js";
import { loadProfile } from "../auth/profile.js";

/**
 * The tracks of the shared desk for one student: their questionnaire (saved as they go, so
 * they can finish on another device), the plan it gives, and their progress on the tracks'
 * lessons and tasks. Progress lives in the same tables as the full stack track's.
 */
export type { DeskState };

/** Every lesson and task id of the AI courses, to keep progress to this track's own. */
const DESK_LESSON_IDS = new Set(
  DESK_COURSES.flatMap((course) =>
    course.levels.flatMap((l) => l.modules.flatMap((m) => m.lessonIds)),
  ),
);
const DESK_TASK_IDS = new Set(
  DESK_COURSES.flatMap((course) =>
    course.levels.flatMap((l) => l.modules.flatMap((m) => m.taskIds)),
  ),
);
/** Work of these tracks that belongs to no module: projects, simulations and the problem bank. */
const isDeskPractice = (id: string) => /^(aip|sim|pb|dsa)-/.test(id);

const SOON = "The questionnaire for your role is coming soon.";

async function assertAvailable(db: Db, userId: string) {
  const profile = await loadProfile(db, userId);
  if (profile?.role !== "college_student") throw forbidden("onboarding_unavailable", SOON);
}

export async function readDesk(db: Db, userId: string, track: DeskTrackId): Promise<DeskState> {
  const [profile, row, lessonRows, taskRows] = await Promise.all([
    loadProfile(db, userId),
    db
      .selectFrom("desk_plans")
      .select(["version", "answers", "completed_at"])
      .where("user_id", "=", userId)
      .where("track", "=", track)
      .executeTakeFirst(),
    db.selectFrom("lesson_progress").select("lesson_id").where("user_id", "=", userId).execute(),
    db
      .selectFrom("task_progress")
      .select([
        "task_id",
        "best_points",
        "solved_at",
        "failed_submissions",
        "seconds_spent",
        "note",
      ])
      .where("user_id", "=", userId)
      .execute(),
  ]);
  const current = row?.version === DESK_ONBOARDING_VERSION ? row : undefined;
  const draft = current ? readDeskDraft(current.answers) : null;
  const answers = draft?.ok ? draft.draft : {};
  const complete = current?.completed_at ? readDeskAnswers(answers) : null;
  const tasks: DeskState["progress"]["tasks"] = {};
  for (const task of taskRows) {
    if (!DESK_TASK_IDS.has(task.task_id) && !isDeskPractice(task.task_id)) continue;
    tasks[task.task_id] = {
      points: task.best_points,
      solved: task.solved_at !== null,
      solvedAt: task.solved_at?.toISOString() ?? null,
      tries: task.failed_submissions + (task.solved_at ? 1 : 0),
      seconds: task.seconds_spent,
      note: task.note,
    };
  }
  return {
    available: profile?.role === "college_student",
    answers,
    completedAt: complete?.ok && current?.completed_at ? current.completed_at.toISOString() : null,
    plan: complete?.ok ? buildDeskPlan(complete.answers) : null,
    progress: {
      lessons: lessonRows
        .map((r) => r.lesson_id)
        .filter((id) => DESK_LESSON_IDS.has(id))
        .sort(),
      labs: lessonRows
        .map((r) => r.lesson_id)
        .filter(isLabModuleId)
        .sort(),
      tasks,
    },
  };
}

/** Saves the answers so far. Every answer given must be real; missing ones are fine. */
export async function saveDeskDraft(
  db: Db,
  userId: string,
  track: DeskTrackId,
  input: unknown,
): Promise<DeskDraft> {
  await assertAvailable(db, userId);
  const read = readDeskDraft(input);
  if (!read.ok) throw badRequest("invalid_answers", read.message, { [read.field]: read.message });
  const draft = { ...read.draft, track };
  const json = JSON.stringify(draft);
  await db
    .insertInto("desk_plans")
    .values({ user_id: userId, track, version: DESK_ONBOARDING_VERSION, answers: json })
    .onConflict((oc) =>
      oc
        .columns(["user_id", "track"])
        .doUpdateSet({ version: DESK_ONBOARDING_VERSION, answers: json }),
    )
    .execute();
  return draft;
}

/** Finishes the questionnaire: every question answered. Returns the plan. */
export async function completeDesk(
  db: Db,
  userId: string,
  track: DeskTrackId,
  input: unknown,
  now: Date,
): Promise<DeskPlan> {
  await assertAvailable(db, userId);
  const read = readDeskAnswers(input);
  if (!read.ok) throw badRequest("invalid_answers", read.message, { [read.field]: read.message });
  const answers = { ...read.answers, track };
  const json = JSON.stringify(answers);
  await db
    .insertInto("desk_plans")
    .values({
      user_id: userId,
      track,
      version: DESK_ONBOARDING_VERSION,
      answers: json,
      completed_at: now,
    })
    .onConflict((oc) =>
      oc
        .columns(["user_id", "track"])
        .doUpdateSet({ version: DESK_ONBOARDING_VERSION, answers: json, completed_at: now }),
    )
    .execute();
  return buildDeskPlan(answers);
}

/** Starts the questionnaire again; progress on lessons and tasks is kept. */
export async function resetDesk(db: Db, userId: string, track: DeskTrackId): Promise<void> {
  await db
    .deleteFrom("desk_plans")
    .where("user_id", "=", userId)
    .where("track", "=", track)
    .execute();
}

/** Whether the student has a plan on any track of the desk. */
export async function hasDeskPlan(db: Db, userId: string): Promise<boolean> {
  return (await finishedPlans(db, userId)).length > 0;
}

const finishedPlans = (db: Db, userId: string) =>
  db
    .selectFrom("desk_plans")
    .select(["answers"])
    .where("user_id", "=", userId)
    .where("version", "=", DESK_ONBOARDING_VERSION)
    .where("completed_at", "is not", null)
    .orderBy("updated_at", "desc")
    .execute();

/** The courses of a student's plans, newest first, for the workspace of someone with no web plan. */
export async function deskPlanCourses(db: Db, userId: string) {
  const plans = await finishedPlans(db, userId);
  if (!plans.length) return null;
  const ids = plans.flatMap(({ answers }) => {
    const read = readDeskAnswers(answers);
    return read.ok ? buildDeskPlan(read.answers).courses.map((course) => course.id) : [];
  });
  return [...new Set(ids)].flatMap((id) => getCourse(id) ?? []);
}
