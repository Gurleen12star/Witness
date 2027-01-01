import type { Block, DeskTrackId, IntegrityKind } from "@witness/shared";
import type {
  CheckResult,
  Files,
  Flowchart,
  OnboardingDraft,
  Profile,
  Role,
  Track,
} from "@witness/shared";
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

export interface LessonProgressTable {
  user_id: string;
  lesson_id: string;
  completed_at: Defaulted<Date>;
}

export interface GitHubLinksTable {
  user_id: string;
  login: string;
  token: Buffer;
  repo_full_name: string | null;
  repo_url: string | null;
  repo_branch: string | null;
  connected_at: Defaulted<Date>;
}

export interface GitHubPushesTable {
  test_session_id: string;
  user_id: string;
  repo_full_name: string;
  commit_sha: string;
  commit_url: string;
  pushed_at: Defaulted<Date>;
}

export interface PlacementsTable {
  user_id: string;
  course_id: string;
  declined: Defaulted<boolean>;
  tested_out: Defaulted<boolean>;
  skipped_modules: Defaulted<string[]>;
  points: number | null;
  max_points: number | null;
  test_session_id: string | null;
  updated_at: Defaulted<Date>;
}

export interface TaskProgressTable {
  user_id: string;
  task_id: string;
  hints_used: Defaulted<number>;
  failed_submissions: Defaulted<number>;
  best_points: Defaulted<number>;
  solved_at: Date | null;
  /** Seconds the student has spent on the task while the page was open and in use. */
  seconds_spent: Defaulted<number>;
  /** The editor's files and flowchart, saved as the student types. */
  draft: TaskDraft | null;
  /** The student's own note, for the practice list. */
  note: Defaulted<string>;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export type TaskDraft = { files: Files; flowchart: Flowchart | null };

/** A test's results per question, kept so the student can replay them after the test. */
export type TestResults = Record<string, { points: number; max: number; results: CheckResult[] }>;

export interface TestSessionsTable {
  id: string;
  user_id: string;
  test_id: string;
  set_index: number;
  task_ids: string[];
  answers: Defaulted<Record<string, TaskDraft>>;
  started_at: Date;
  deadline_at: Date;
  submitted_at: Date | null;
  tab_leaves: Defaulted<number>;
  auto_submitted: Defaulted<boolean>;
  points: number | null;
  max_points: number | null;
  passed: boolean | null;
  results: TestResults | null;
}

export type RunMode = "lesson" | "task" | "test";

export interface RunsTable {
  id: string;
  user_id: string;
  ref_id: string;
  mode: RunMode;
  kind: "run" | "submit";
  test_session_id: string | null;
  files: Files;
  flowchart: Flowchart | null;
  results: CheckResult[] | null;
  passed: boolean | null;
  points: number | null;
  created_at: Defaulted<Date>;
}

export type { IntegrityKind } from "@witness/shared";

export interface IntegrityEventsTable {
  id: string;
  user_id: string;
  ref_id: string;
  kind: IntegrityKind;
  test_session_id: string | null;
  created_at: Defaulted<Date>;
}

export interface CoachMessagesTable {
  id: string;
  user_id: string;
  ref_id: string;
  role: "student" | "witty";
  text: string;
  created_at: Defaulted<Date>;
}

export interface CoachMemoryTable {
  user_id: string;
  notes: Defaulted<string[]>;
  updated_at: UpdatedAt;
}

export interface RateLimitsTable {
  key: string;
  hits: number;
  reset_at: Date;
}

export interface CourseEnrolmentsTable {
  user_id: string;
  course_id: string;
  enrolled_at: Defaulted<Date>;
}

export interface ProfileDetailsTable {
  user_id: string;
  college: string | null;
  city: string | null;
  about: string | null;
  github: string | null;
  updated_at: UpdatedAt;
}

export interface CustomRoadmapsTable {
  user_id: string;
  /** "web" for full stack, else a track of the shared desk. */
  track: Generated<"web" | DeskTrackId>;
  /** The roadmap as `readCustomRoadmap` returns it. */
  roadmap: ColumnType<unknown, string, string>;
  updated_at: UpdatedAt;
}

export interface DeskPlansTable {
  user_id: string;
  track: DeskTrackId;
  version: number;
  /** The draft as `readDeskDraft` returns it. */
  answers: ColumnType<unknown, string | undefined, string>;
  completed_at: Date | null;
  updated_at: UpdatedAt;
}

export interface NotebookNotesTable {
  user_id: string;
  key: string;
  value: string;
  /** A bigint, which the driver gives as text. */
  rev: ColumnType<string, string | undefined, string>;
  updated_at: UpdatedAt;
}

export interface DeskProjectScoresTable {
  user_id: string;
  project_id: string;
  best: number;
  last: number;
  attempts: number;
  updated_at: UpdatedAt;
}

export interface HindiLessonsTable {
  lesson_id: string;
  source: string;
  blocks: Block[];
  created_at: Defaulted<Date>;
}

export interface HindiSpeechTable {
  module_id: string;
  source: string;
  audio: Buffer;
  created_at: Defaulted<Date>;
}

export interface CampusBatchesTable {
  id: string;
  owner_id: string;
  name: string;
  college: string;
  code: string;
  open: Defaulted<boolean>;
  created_at: Defaulted<Date>;
}

export interface CampusMembersTable {
  id: string;
  batch_id: string;
  user_id: string;
  roll: string;
  joined_at: Defaulted<Date>;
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
  lesson_progress: LessonProgressTable;
  task_progress: TaskProgressTable;
  test_sessions: TestSessionsTable;
  runs: RunsTable;
  integrity_events: IntegrityEventsTable;
  coach_messages: CoachMessagesTable;
  coach_memory: CoachMemoryTable;
  placements: PlacementsTable;
  github_links: GitHubLinksTable;
  github_pushes: GitHubPushesTable;
  course_enrolments: CourseEnrolmentsTable;
  profile_details: ProfileDetailsTable;
  custom_roadmaps: CustomRoadmapsTable;
  desk_plans: DeskPlansTable;
  notebook_notes: NotebookNotesTable;
  campus_batches: CampusBatchesTable;
  hindi_lessons: HindiLessonsTable;
  hindi_speech: HindiSpeechTable;
  campus_members: CampusMembersTable;
  ai_project_scores: DeskProjectScoresTable;
}

export type User = Selectable<UsersTable>;
export type NewUser = Insertable<UsersTable>;
export type UserUpdate = Updateable<UsersTable>;
export type Session = Selectable<SessionsTable>;
