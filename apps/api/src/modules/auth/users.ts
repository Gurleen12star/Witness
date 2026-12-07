import type { User } from "../../db/schema.js";

/** What the website sees of an account. Never the date of birth, hashes or internal fields. */
export type PublicUser = {
  id: string;
  email: string;
  name: string;
  status: User["status"];
  emailVerified: boolean;
  createdAt: string;
};

export const publicUser = (user: User): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.display_name,
  status: user.status,
  emailVerified: user.email_verified_at !== null,
  createdAt: user.created_at.toISOString(),
});
