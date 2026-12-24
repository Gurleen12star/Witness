import { AI_COURSES, getCourse, isLabModuleId, type AiTrackState } from "@witness/content";
import {
  AI_ONBOARDING_VERSION,
  buildAiPlan,
  readAiAnswers,
  readAiDraft,
  type AiDraft,
  type AiPlan,
} from "@witness/shared";
import type { Db } from "../../db/db.js";
import { badRequest, forbidden } from "../../lib/errors.js";
import { loadProfile } from "../auth/profile.js";

/**
 * The data science and AI/ML tracks for one student: their questionnaire (saved as they go, so
 * they can finish on another device), the plan it gives, and their progress on the tracks'
 * lessons and tasks. Progress lives in the same tables as the full stack track's.
 */
export type { AiTrackState };

/** Every lesson and task id of the AI courses, to keep progress to this track's own. */
const AI_LESSON_IDS = new Set(
  AI_COURSES.flatMap((course) =>
    course.levels.flatMap((l) => l.modules.flatMap((m) => m.lessonIds)),
  ),
);
const AI_TASK_IDS = new Set(
  AI_COURSES.flatMap((course) => course.levels.flatMap((l) => l.modules.flatMap((m) => m.taskIds))),
);
/** Work of the AI tracks that belongs to no module: projects, simulations and the problem bank. */
const isAiPractice = (id: string) => /^(aip|sim|pb)-/.test(id);

const SOON = "The questionnaire for your role is coming soon.";

async function assertAvailable(db: Db, userId: string) {
  const profile = await loadProfile(db, userId);
  if (profile?.role !== "college_student") throw forbidden("onboarding_unavailable", SOON);
}

export async function readAiTrack(db: Db, userId: string): Promise<AiTrackState> {
  const [profile, row, lessonRows, taskRows] = await Promise.all([
    loadProfile(db, userId),
    db
      .selectFrom("ai_onboarding")
      .select(["version", "answers", "completed_at"])
      .where("user_id", "=", userId)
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
  const current = row?.version === AI_ONBOARDING_VERSION ? row : undefined;
  const draft = current ? readAiDraft(current.answers) : null;
  const answers = draft?.ok ? draft.draft : {};
  const complete = current?.completed_at ? readAiAnswers(answers) : null;
  const tasks: AiTrackState["progress"]["tasks"] = {};
  for (const task of taskRows) {
    if (!AI_TASK_IDS.has(task.task_id) && !isAiPractice(task.task_id)) continue;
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
    plan: complete?.ok ? buildAiPlan(complete.answers) : null,
    progress: {
      lessons: lessonRows
        .map((r) => r.lesson_id)
        .filter((id) => AI_LESSON_IDS.has(id))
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
export async function saveAiDraft(db: Db, userId: string, input: unknown): Promise<AiDraft> {
  await assertAvailable(db, userId);
  const read = readAiDraft(input);
  if (!read.ok) throw badRequest("invalid_answers", read.message, { [read.field]: read.message });
  const json = JSON.stringify(read.draft);
  await db
    .insertInto("ai_onboarding")
    .values({ user_id: userId, version: AI_ONBOARDING_VERSION, answers: json })
    .onConflict((oc) =>
      oc.column("user_id").doUpdateSet({ version: AI_ONBOARDING_VERSION, answers: json }),
    )
    .execute();
  return read.draft;
}

/** Finishes the questionnaire: every question answered. Returns the plan. */
export async function completeAiTrack(
  db: Db,
  userId: string,
  input: unknown,
  now: Date,
): Promise<AiPlan> {
  await assertAvailable(db, userId);
  const read = readAiAnswers(input);
  if (!read.ok) throw badRequest("invalid_answers", read.message, { [read.field]: read.message });
  const json = JSON.stringify(read.answers);
  await db
    .insertInto("ai_onboarding")
    .values({ user_id: userId, version: AI_ONBOARDING_VERSION, answers: json, completed_at: now })
    .onConflict((oc) =>
      oc
        .column("user_id")
        .doUpdateSet({ version: AI_ONBOARDING_VERSION, answers: json, completed_at: now }),
    )
    .execute();
  return buildAiPlan(read.answers);
}

/** Starts the questionnaire again; progress on lessons and tasks is kept. */
export async function resetAiTrack(db: Db, userId: string): Promise<void> {
  await db.deleteFrom("ai_onboarding").where("user_id", "=", userId).execute();
}

/** Whether the student finished the AI questionnaire (an AI plan exists). */
export async function hasAiPlan(db: Db, userId: string): Promise<boolean> {
  const row = await db
    .selectFrom("ai_onboarding")
    .select(["version", "completed_at"])
    .where("user_id", "=", userId)
    .executeTakeFirst();
  return row?.version === AI_ONBOARDING_VERSION && row.completed_at !== null;
}

/** The courses of a student's AI plan, for the workspace of someone who has only that plan. */
export async function aiPlanCourses(db: Db, userId: string) {
  const row = await db
    .selectFrom("ai_onboarding")
    .select(["version", "answers", "completed_at"])
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (row?.version !== AI_ONBOARDING_VERSION || row.completed_at === null) return null;
  const answers = readAiAnswers(row.answers);
  if (!answers.ok) return null;
  return buildAiPlan(answers.answers).courses.flatMap((planned) => {
    const course = getCourse(planned.id);
    return course ? [course] : [];
  });
}
