import { describeProfile, type Profile } from "@witness/shared";
import type { Db } from "../../db/db.js";
import type { User } from "../../db/schema.js";
import { homeOf, isOnboarded, loadProfile } from "./profile.js";

/** What the website sees of an account. Never the date of birth, hashes or internal fields. */
export type PublicUser = {
  id: string;
  email: string;
  name: string;
  status: User["status"];
  emailVerified: boolean;
  createdAt: string;
  /** Null for an account made before profiles existed, or whose role is no longer offered. */
  profile: (Profile & { description: string }) | null;
  /** Whether the questionnaire that sets up their learning is done. */
  onboarded: boolean;
};

export const publicUser = (
  user: User,
  profile: Profile | null,
  onboarded: boolean,
): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.display_name,
  status: user.status,
  emailVerified: user.email_verified_at !== null,
  createdAt: user.created_at.toISOString(),
  profile: profile ? { ...profile, description: describeProfile(profile) } : null,
  onboarded,
});

/**
 * What a sign-in answers with: the account, and where the website should go next. Students who
 * haven't set up their learning go to the questionnaire first.
 */
export async function accountResponse(db: Db, user: User) {
  const [profile, onboarded, home] = await Promise.all([
    loadProfile(db, user.id),
    isOnboarded(db, user.id),
    homeOf(db, user.id),
  ]);
  return {
    user: publicUser(user, profile, onboarded),
    redirect: home,
  };
}
