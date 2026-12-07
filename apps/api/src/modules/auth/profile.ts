import { ADULT_AGE, ADULT_ROLES, LEGAL_VERSIONS, type Profile } from "@witness/shared";
import type { Selectable } from "kysely";
import type { Db } from "../../db/db.js";
import type { UserProfilesTable } from "../../db/schema.js";
import { AppError, conflict, forbidden } from "../../lib/errors.js";

type ProfileRow = Pick<
  Selectable<UserProfilesTable>,
  "role" | "degree" | "track" | "job_role" | "department"
>;

/** A profile as database columns: exactly the answers its role has, the rest null. */
export function profileRow(profile: Profile): ProfileRow {
  const empty = { degree: null, track: null, job_role: null, department: null };
  switch (profile.role) {
    case "student":
      return { ...empty, role: "student", degree: profile.degree };
    case "professional":
      return { ...empty, role: "professional", track: profile.track, job_role: profile.jobRole };
    case "faculty":
      return { ...empty, role: "faculty", department: profile.department };
  }
}

/** The stored columns as a Profile. The database's constraint guarantees they fit together. */
export function readProfileRow(row: ProfileRow): Profile {
  switch (row.role) {
    case "student":
      return { role: "student", degree: row.degree as never };
    case "professional":
      return row.track === "tech"
        ? { role: "professional", track: "tech", jobRole: row.job_role as never }
        : { role: "professional", track: "non_tech", jobRole: row.job_role as never };
    case "faculty":
      return { role: "faculty", department: row.department as never };
  }
}

export async function loadProfile(db: Db, userId: string): Promise<Profile | null> {
  const row = await db
    .selectFrom("user_profiles")
    .select(["role", "degree", "track", "job_role", "department"])
    .where("user_id", "=", userId)
    .executeTakeFirst();
  return row ? readProfileRow(row) : null;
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
 * - professionals and faculty must be adults (anyone younger is a student);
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
