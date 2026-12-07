import { describeProfile, type Profile } from "@witness/shared";
import type { User } from "../../db/schema.js";

/** What the website sees of an account. Never the date of birth, hashes or internal fields. */
export type PublicUser = {
  id: string;
  email: string;
  name: string;
  status: User["status"];
  emailVerified: boolean;
  createdAt: string;
  /** Null only for an account made before profiles existed. */
  profile: (Profile & { description: string }) | null;
};

export const publicUser = (user: User, profile: Profile | null): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.display_name,
  status: user.status,
  emailVerified: user.email_verified_at !== null,
  createdAt: user.created_at.toISOString(),
  profile: profile ? { ...profile, description: describeProfile(profile) } : null,
});
