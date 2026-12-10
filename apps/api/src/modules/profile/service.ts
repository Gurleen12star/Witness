import { GITHUB_NAME, PROFILE_LIMITS, type ProfileDetails } from "@witness/content";
import { describeProfile } from "@witness/shared";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { notFound } from "../../lib/errors.js";
import { loadProfile } from "../auth/profile.js";
import { readOnboarding } from "../onboarding/service.js";

/** The profile page: who the student is, what they've told us, and the plan they're on. */
export type ProfileView = {
  name: string;
  email: string;
  joinedAt: string;
  /** "B.Tech student" and the like, from the role chosen at sign-up. */
  role: string | null;
  details: ProfileDetails;
  plan: {
    stack: { frontend: string; backend: string; database: string };
    /** True when Witness chose the stack; false when the student picked it. */
    decided: boolean;
  } | null;
};

const EMPTY: ProfileDetails = { college: null, city: null, about: null, github: null };

export async function readProfile(db: Db, userId: string): Promise<ProfileView> {
  const [user, profile, details, onboarding] = await Promise.all([
    db
      .selectFrom("users")
      .select(["display_name", "email", "created_at"])
      .where("id", "=", userId)
      .executeTakeFirst(),
    loadProfile(db, userId),
    db
      .selectFrom("profile_details")
      .select(["college", "city", "about", "github"])
      .where("user_id", "=", userId)
      .executeTakeFirst(),
    readOnboarding(db, userId),
  ]);
  if (!user) throw notFound("That account doesn't exist.");
  return {
    name: user.display_name,
    email: user.email,
    joinedAt: user.created_at.toISOString(),
    role: profile ? describeProfile(profile) : null,
    details: details ?? EMPTY,
    plan: onboarding.plan
      ? { stack: onboarding.plan.stack, decided: onboarding.answers.stackMode === "decide" }
      : null,
  };
}

/** Text that may be left empty: trimmed, and empty becomes "not given". */
const optional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be at most ${max} characters.`)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();

const changes = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter your name.")
      .max(PROFILE_LIMITS.name, `Your name can be at most ${PROFILE_LIMITS.name} characters.`)
      .optional(),
    college: optional(PROFILE_LIMITS.college, "College"),
    city: optional(PROFILE_LIMITS.city, "City"),
    about: optional(PROFILE_LIMITS.about, "About you"),
    github: z
      .string()
      .trim()
      .transform((value) => value.replace(/^@/, ""))
      .refine((value) => value === "" || GITHUB_NAME.test(value), "That isn't a GitHub username.")
      .transform((value) => (value === "" ? null : value))
      .nullable()
      .optional(),
  })
  .strict();

/** Saves what the student changed on their profile; anything left out stays as it was. */
export async function updateProfile(db: Db, userId: string, input: unknown): Promise<ProfileView> {
  const body = changes.parse(input);
  await db.transaction().execute(async (trx) => {
    if (body.name !== undefined) {
      await trx
        .updateTable("users")
        .set({ display_name: body.name })
        .where("id", "=", userId)
        .execute();
    }
    const detail: Partial<ProfileDetails> = {};
    for (const key of ["college", "city", "about", "github"] as const) {
      if (body[key] !== undefined) detail[key] = body[key];
    }
    if (Object.keys(detail).length > 0) {
      await trx
        .insertInto("profile_details")
        .values({ user_id: userId, ...EMPTY, ...detail })
        .onConflict((oc) => oc.column("user_id").doUpdateSet(detail))
        .execute();
    }
  });
  return readProfile(db, userId);
}
