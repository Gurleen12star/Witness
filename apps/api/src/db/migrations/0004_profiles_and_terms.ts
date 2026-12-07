import { sql, type Kysely } from "kysely";

/**
 * Who each account belongs to (student, professional or faculty, and the follow-up answer), and
 * acceptance of the Terms recorded alongside consent to the Privacy Notice.
 *
 * Option ids are checked by the API against the shared lists, so new options need no migration;
 * the database enforces that each role has exactly its own follow-up answers.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table user_profiles (
      user_id uuid primary key references users (id) on delete cascade,
      role text not null,
      degree text,
      track text,
      job_role text,
      department text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      constraint user_profiles_role check (role in ('student', 'professional', 'faculty')),
      constraint user_profiles_track check (track in ('tech', 'non_tech')),
      constraint user_profiles_ids check (
        coalesce(char_length(degree), 0) <= 32
        and coalesce(char_length(job_role), 0) <= 32
        and coalesce(char_length(department), 0) <= 32
      ),
      constraint user_profiles_answers_match_role check (
        (role = 'student' and degree is not null and track is null and job_role is null and department is null)
        or (role = 'professional' and track is not null and job_role is not null and degree is null and department is null)
        or (role = 'faculty' and department is not null and degree is null and track is null and job_role is null)
      )
    )
  `.execute(db);
  await sql`
    create trigger user_profiles_updated_at before update on user_profiles
    for each row execute function set_updated_at()
  `.execute(db);

  // Sign-ups waiting for their email carry the profile and the Terms version too. They expire
  // within a day, so any made before this change are simply dropped.
  await sql`delete from pending_signups`.execute(db);
  await sql`alter table pending_signups add column profile jsonb not null`.execute(db);
  await sql`alter table pending_signups add column terms_version text not null`.execute(db);
  await sql`alter table pending_signups rename column notice_version to privacy_version`.execute(
    db,
  );

  // "account" consent was consent to the Privacy Notice; name it so, and add the Terms.
  await sql`alter table consents drop constraint consents_purpose`.execute(db);
  await sql`update consents set purpose = 'privacy_notice' where purpose = 'account'`.execute(db);
  await sql`alter table consents rename column notice_version to version`.execute(db);
  await sql`
    alter table consents add constraint consents_purpose check (purpose in ('privacy_notice', 'terms'))
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`alter table consents drop constraint consents_purpose`.execute(db);
  await sql`delete from consents where purpose = 'terms'`.execute(db);
  await sql`update consents set purpose = 'account' where purpose = 'privacy_notice'`.execute(db);
  await sql`alter table consents rename column version to notice_version`.execute(db);
  await sql`alter table consents add constraint consents_purpose check (purpose in ('account'))`.execute(
    db,
  );
  await sql`delete from pending_signups`.execute(db);
  await sql`alter table pending_signups rename column privacy_version to notice_version`.execute(
    db,
  );
  await sql`alter table pending_signups drop column terms_version`.execute(db);
  await sql`alter table pending_signups drop column profile`.execute(db);
  await sql`drop table if exists user_profiles`.execute(db);
}
