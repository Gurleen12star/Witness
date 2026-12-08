import { sql, type Kysely } from "kysely";

/**
 * Sign-up now asks for school student, college student or working professional (faculty get a
 * portal of their own later), and college students answer a questionnaire that sets up their
 * learning plan.
 *
 * Existing profiles move across: students become college students (a "school" course becomes
 * "other"), and faculty profiles are removed, leaving those accounts to answer again.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`alter table user_profiles drop constraint user_profiles_role`.execute(db);
  await sql`alter table user_profiles drop constraint user_profiles_answers_match_role`.execute(db);
  await sql`alter table user_profiles drop constraint user_profiles_ids`.execute(db);

  await sql`delete from user_profiles where role = 'faculty'`.execute(db);
  await sql`
    update user_profiles
    set role = 'college_student', degree = case when degree = 'school' then 'other' else degree end
    where role = 'student'
  `.execute(db);
  await sql`alter table user_profiles drop column department`.execute(db);
  await sql`alter table user_profiles add column school_class text`.execute(db);

  await sql`
    alter table user_profiles add constraint user_profiles_role
    check (role in ('school_student', 'college_student', 'professional'))
  `.execute(db);
  await sql`
    alter table user_profiles add constraint user_profiles_ids check (
      coalesce(char_length(school_class), 0) <= 32
      and coalesce(char_length(degree), 0) <= 32
      and coalesce(char_length(job_role), 0) <= 32
    )
  `.execute(db);
  await sql`
    alter table user_profiles add constraint user_profiles_answers_match_role check (
      (role = 'school_student' and school_class is not null and degree is null and track is null and job_role is null)
      or (role = 'college_student' and degree is not null and school_class is null and track is null and job_role is null)
      or (role = 'professional' and track is not null and job_role is not null and school_class is null and degree is null)
    )
  `.execute(db);

  // One questionnaire per account: answers as given (checked by the API against the shared
  // definitions of that version), saved as the student goes, and when it was completed.
  await sql`
    create table onboarding (
      user_id uuid primary key references users (id) on delete cascade,
      version integer not null,
      answers jsonb not null default '{}'::jsonb,
      completed_at timestamptz,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      constraint onboarding_answers_object check (jsonb_typeof(answers) = 'object'),
      constraint onboarding_answers_size check (pg_column_size(answers) <= 4096)
    )
  `.execute(db);
  await sql`
    create trigger onboarding_updated_at before update on onboarding
    for each row execute function set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists onboarding`.execute(db);
  await sql`alter table user_profiles drop constraint user_profiles_role`.execute(db);
  await sql`alter table user_profiles drop constraint user_profiles_answers_match_role`.execute(db);
  await sql`alter table user_profiles drop constraint user_profiles_ids`.execute(db);
  await sql`delete from user_profiles where role = 'school_student'`.execute(db);
  await sql`update user_profiles set role = 'student' where role = 'college_student'`.execute(db);
  await sql`alter table user_profiles drop column school_class`.execute(db);
  await sql`alter table user_profiles add column department text`.execute(db);
  await sql`
    alter table user_profiles add constraint user_profiles_role
    check (role in ('student', 'professional', 'faculty'))
  `.execute(db);
  await sql`
    alter table user_profiles add constraint user_profiles_ids check (
      coalesce(char_length(degree), 0) <= 32
      and coalesce(char_length(job_role), 0) <= 32
      and coalesce(char_length(department), 0) <= 32
    )
  `.execute(db);
  await sql`
    alter table user_profiles add constraint user_profiles_answers_match_role check (
      (role = 'student' and degree is not null and track is null and job_role is null and department is null)
      or (role = 'professional' and track is not null and job_role is not null and degree is null and department is null)
      or (role = 'faculty' and department is not null and degree is null and track is null and job_role is null)
    )
  `.execute(db);
}
