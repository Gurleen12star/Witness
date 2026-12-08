import type { OnboardingDraft, Profile, Role, Track } from "@witness/shared";
import type { ColumnType, Generated, Insertable, Selectable, Updateable } from "kysely";

/** Set by the database on insert and never written by the API. */
type CreatedAt = ColumnType<Date, never, never>;
/** Set by a trigger; the API never writes it. */
type UpdatedAt = ColumnType<Date, never, never>;
/** Has a default; may be given on insert. */
type Defaulted<T> = ColumnType<T, T | undefined, T>;

export type UserStatus = "pending_profile" | "pending_parental_consent" | "active" | "suspended";
export type OAuthProvider = "google" | "microsoft" | "github";
export type TokenPurpose = "verify_email" | "reset_password";

export interface UsersTable {
  id: string;
  email: string;
  email_verified_at: Date | null;
  display_name: string;
  /** Postgres date, read as a YYYY-MM-DD string (see db.ts). */
  date_of_birth: string | null;
  status: UserStatus;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface PasswordCredentialsTable {
  user_id: string;
  hash: string;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface OAuthIdentitiesTable {
  id: string;
  user_id: string;
  provider: OAuthProvider;
  subject: string;
  email: string | null;
  email_verified: Defaulted<boolean>;
  created_at: CreatedAt;
  last_used_at: Defaulted<Date>;
}

export interface SessionsTable {
  id: string;
  token_hash: Buffer;
  user_id: string;
  created_at: CreatedAt;
  last_active_at: Defaulted<Date>;
  expires_at: Date;
  ip: string | null;
  user_agent: string | null;
}

export interface OneTimeTokensTable {
  token_hash: Buffer;
  user_id: string;
  purpose: TokenPurpose;
  email: string;
  created_at: CreatedAt;
  expires_at: Date;
  consumed_at: Date | null;
}

export interface ConsentsTable {
  id: string;
  user_id: string;
  purpose: "privacy_notice" | "terms";
  version: string;
  given_by: "self" | "parent";
  granted_at: Defaulted<Date>;
  withdrawn_at: Date | null;
}

export interface AuditEventsTable {
  id: Generated<string>;
  user_id: string | null;
  event: string;
  ip: string | null;
  user_agent: string | null;
  metadata: Defaulted<Record<string, unknown>>;
  created_at: CreatedAt;
}

export interface PendingSignupsTable {
  id: string;
  token_hash: Buffer;
  email: string;
  display_name: string;
  date_of_birth: string;
  password_hash: string;
  /** The validated answers to "I am a…", as the shared Profile type. */
  profile: ColumnType<Profile, Profile, Profile>;
  privacy_version: string;
  terms_version: string;
  created_at: CreatedAt;
  expires_at: Date;
}

export interface UserProfilesTable {
  user_id: string;
  role: Role;
  school_class: string | null;
  degree: string | null;
  track: Track | null;
  job_role: string | null;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface PendingOAuthSignupsTable {
  id: string;
  token_hash: Buffer;
  provider: OAuthProvider;
  subject: string;
  email: string;
  display_name: string;
  created_at: CreatedAt;
  expires_at: Date;
}

export interface OnboardingTable {
  user_id: string;
  version: number;
  /** Checked against the shared definitions of `version` before it's written. */
  answers: ColumnType<OnboardingDraft, OnboardingDraft | undefined, OnboardingDraft>;
  completed_at: Date | null;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface RateLimitsTable {
  key: string;
  hits: number;
  reset_at: Date;
}

export interface Database {
  users: UsersTable;
  password_credentials: PasswordCredentialsTable;
  oauth_identities: OAuthIdentitiesTable;
  sessions: SessionsTable;
  one_time_tokens: OneTimeTokensTable;
  consents: ConsentsTable;
  audit_events: AuditEventsTable;
  pending_signups: PendingSignupsTable;
  pending_oauth_signups: PendingOAuthSignupsTable;
  user_profiles: UserProfilesTable;
  onboarding: OnboardingTable;
  rate_limits: RateLimitsTable;
}

export type User = Selectable<UsersTable>;
export type NewUser = Insertable<UsersTable>;
export type UserUpdate = Updateable<UsersTable>;
export type Session = Selectable<SessionsTable>;
