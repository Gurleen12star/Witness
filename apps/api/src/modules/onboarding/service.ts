import {
  buildPlan,
  ONBOARDING_VERSION,
  readAnswers,
  readDraft,
  type OnboardingDraft,
  type Plan,
} from "@witness/shared";
import type { Db } from "../../db/db.js";
import { audit } from "../../lib/audit.js";
import { badRequest, conflict, forbidden } from "../../lib/errors.js";
import type { RequestInfo } from "../../lib/request-info.js";
import { loadProfile } from "../auth/profile.js";

export type OnboardingState = {
  /** Whether this student's role has a questionnaire yet (college students, for now). */
  available: boolean;
  answers: OnboardingDraft;
  completedAt: string | null;
  /** The plan the answers give, once complete. Built fresh, so it follows today's rules. */
  plan: Plan | null;
};

const SOON = "The questionnaire for your role is coming soon.";

async function assertAvailable(db: Db, userId: string) {
  const profile = await loadProfile(db, userId);
  if (profile?.role !== "college_student") throw forbidden("onboarding_unavailable", SOON);
}

/** Reads the questionnaire's saved state for a student. */
export async function readOnboarding(db: Db, userId: string): Promise<OnboardingState> {
  const [profile, row] = await Promise.all([
    loadProfile(db, userId),
    db
      .selectFrom("onboarding")
      .select(["version", "answers", "completed_at"])
      .where("user_id", "=", userId)
      .executeTakeFirst(),
  ]);
  // Answers from an older version are set aside: the student answers the current questions.
  const current = row?.version === ONBOARDING_VERSION ? row : undefined;
  const draft = current ? readDraft(current.answers) : null;
  const answers = draft?.ok ? draft.draft : {};
  const complete = current?.completed_at ? readAnswers(answers) : null;
  return {
    available: profile?.role === "college_student",
    answers,
    completedAt: complete?.ok && current?.completed_at ? current.completed_at.toISOString() : null,
    plan: complete?.ok ? buildPlan(complete.answers) : null,
  };
}

const fieldsFor = (field: string, message: string) =>
  badRequest("invalid_answers", message, { [field]: message });

/**
 * Saves the answers so far, so the student can leave and pick up on any device. Every answer
 * given must be a real option; missing ones are fine.
 *
 * Once finished, the answers behind the plan change only by finishing again: a half-changed
 * draft must never replace a working plan (or leave a student "onboarded" with no plan).
 */
export async function saveDraft(db: Db, userId: string, input: unknown): Promise<OnboardingDraft> {
  await assertAvailable(db, userId);
  const read = readDraft(input);
  if (!read.ok) throw fieldsFor(read.field, read.message);
  const saved = await db
    .insertInto("onboarding")
    .values({ user_id: userId, version: ONBOARDING_VERSION, answers: read.draft })
    .onConflict((oc) =>
      oc
        .column("user_id")
        .doUpdateSet({ version: ONBOARDING_VERSION, answers: read.draft, completed_at: null })
        // A finished set-up from an older version of the questions starts over as a draft.
        .where((eb) =>
          eb.or([
            eb("onboarding.completed_at", "is", null),
            eb("onboarding.version", "<>", ONBOARDING_VERSION),
          ]),
        ),
    )
    .returning("user_id")
    .executeTakeFirst();
  if (!saved) {
    throw conflict(
      "onboarding_completed",
      "Your plan is already set. Finish your changes to update it.",
    );
  }
  return read.draft;
}

/** Saves complete answers, marks the questionnaire done and returns the plan they give. */
export async function completeOnboarding(
  db: Db,
  userId: string,
  input: unknown,
  info: RequestInfo,
  now: Date,
): Promise<Plan> {
  await assertAvailable(db, userId);
  const read = readAnswers(input);
  if (!read.ok) throw fieldsFor(read.field, read.message);
  const answers: OnboardingDraft = read.answers;
  await db
    .insertInto("onboarding")
    .values({ user_id: userId, version: ONBOARDING_VERSION, answers, completed_at: now })
    .onConflict((oc) =>
      oc.column("user_id").doUpdateSet({ version: ONBOARDING_VERSION, answers, completed_at: now }),
    )
    .execute();
  const plan = buildPlan(read.answers);
  await audit(db, "onboarding_completed", info, userId, {
    level: plan.level,
    track: read.answers.track,
  });
  return plan;
}
