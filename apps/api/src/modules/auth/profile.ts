import {
  ADULT_AGE,
  ADULT_ROLES,
  LEGAL_VERSIONS,
  ONBOARDING_VERSION,
  readProfile,
  TRACK_PATHS,
  type Profile,
  type TrackId,
} from "@witness/shared";
import type { Selectable } from "kysely";
import type { Db } from "../../db/db.js";
import type { UserProfilesTable } from "../../db/schema.js";
import { AppError, conflict, forbidden } from "../../lib/errors.js";

type ProfileRow = Pick<
  Selectable<UserProfilesTable>,
  "role" | "school_class" | "degree" | "track" | "job_role"
>;

/** A profile as database columns: exactly the answers its role has, the rest null. */
export function profileRow(profile: Profile): ProfileRow {
  const empty = { school_class: null, degree: null, track: null, job_role: null };
  switch (profile.role) {
    case "school_student":
      return { ...empty, role: "school_student", school_class: profile.schoolClass };
    case "college_student":
      return { ...empty, role: "college_student", degree: profile.degree };
    case "professional":
      return { ...empty, role: "professional", track: profile.track, job_role: profile.jobRole };
  }
}

/**
 * The stored columns as a Profile, checked against today's lists. A value no longer offered
 * reads as no profile rather than a wrong one.
 */
export function readProfileRow(row: ProfileRow): Profile | null {
  const result = readProfile({
    role: row.role,
    schoolClass: row.school_class ?? undefined,
    degree: row.degree ?? undefined,
    track: row.track ?? undefined,
    jobRole: row.job_role ?? undefined,
  });
  return result.ok ? result.profile : null;
}

export async function loadProfile(db: Db, userId: string): Promise<Profile | null> {
  const row = await db
    .selectFrom("user_profiles")
    .select(["role", "school_class", "degree", "track", "job_role"])
    .where("user_id", "=", userId)
    .executeTakeFirst();
  return row ? readProfileRow(row) : null;
}

/** Whether a student has finished the questionnaire that sets up their learning. */
export async function isOnboarded(db: Db, userId: string): Promise<boolean> {
  const row = await db
    .selectFrom("onboarding")
    .select(["completed_at", "version"])
    .where("user_id", "=", userId)
    .executeTakeFirst();
  // Finished answers to an older version of the questions send the student back to answer anew.
  return row?.completed_at != null && row.version === ONBOARDING_VERSION;
}

/** The note the website keeps of the dashboard opened last. */
const LAST_TRACK_NOTE = "ai-view";

/**
 * Where a signed-in student belongs: the dashboard they had open last, or else the one they planned
 * last. Only a track whose questions are done counts, so logging in never asks them again. With no
 * plan at all, it's the questionnaire a sign-up starts with.
 */
export async function homeOf(db: Db, userId: string): Promise<string> {
  const [web, desks, note] = await Promise.all([
    db
      .selectFrom("onboarding")
      .select(["updated_at"])
      .where("user_id", "=", userId)
      .where("completed_at", "is not", null)
      .where("version", "=", ONBOARDING_VERSION)
      .executeTakeFirst(),
    db
      .selectFrom("desk_plans")
      .select(["track", "updated_at"])
      .where("user_id", "=", userId)
      .where("completed_at", "is not", null)
      .execute(),
    db
      .selectFrom("notebook_notes")
      .select("value")
      .where("user_id", "=", userId)
      .where("key", "=", LAST_TRACK_NOTE)
      .executeTakeFirst(),
  ]);
  const planned: { track: TrackId; updated_at: Date }[] = [
    ...(web ? [{ track: "full_stack" as const, ...web }] : []),
    ...desks,
  ].sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime());
  const home = planned.find(({ track }) => track === note?.value) ?? planned[0];
  return home ? TRACK_PATHS[home.track] : "/start/";
}

/**
 * The page the student accepted must be the current one: if the Terms or the Privacy Notice
 * changed while they had the form open, they must reload and read the new version.
 */
export function assertCurrentLegal(input: { termsVersion: string; privacyVersion: string }) {
  if (
    input.termsVersion !== LEGAL_VERSIONS.terms ||
    input.privacyVersion !== LEGAL_VERSIONS.privacy
  ) {
    throw conflict(
      "legal_outdated",
      "Our Terms or Privacy Notice changed while you had this page open. Reload it to read the new version.",
    );
  }
}

/**
 * Who may sign up at this age:
 * - below the minimum age, nobody;
 * - professionals must be adults (anyone younger signs up as a school or college student);
 * - a student under 18 needs a parent's consent first, and nothing about them is kept until then.
 */
export function assertAgeAllowed(age: number, profile: Profile, minAge: number) {
  if (age < minAge) {
    throw forbidden("too_young", `Witness accounts are for students aged ${minAge} and over.`);
  }
  if (age < ADULT_AGE && ADULT_ROLES.includes(profile.role)) {
    const message =
      "Professionals and faculty must be 18 or over. If you're still studying, choose Student.";
    throw new AppError(400, "role_needs_adult", message, { role: message });
  }
  if (age < ADULT_AGE) {
    throw forbidden(
      "parental_consent_required",
      "Students under 18 need a parent's permission to create an account.",
    );
  }
}
