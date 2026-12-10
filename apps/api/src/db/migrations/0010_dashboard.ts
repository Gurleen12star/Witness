import { sql, type Kysely } from "kysely";

/**
 * The dashboard: courses a student added beyond their plan's path (from the Learn tab), and the
 * profile details they can fill in themselves. Attendance and progress are read from what's
 * already kept (runs, finished lessons, submitted tests), so nothing new is written while learning.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table course_enrolments (
      user_id uuid not null references users (id) on delete cascade,
      course_id text not null,
      enrolled_at timestamptz not null default now(),
      primary key (user_id, course_id),
      constraint course_enrolments_id check (course_id ~ '^[a-z][a-z_]{1,31}$')
    )
  `.execute(db);

  await sql`
    create table profile_details (
      user_id uuid primary key references users (id) on delete cascade,
      college text,
      city text,
      about text,
      github text,
      updated_at timestamptz not null default now(),
      constraint profile_details_college check (char_length(college) <= 120),
      constraint profile_details_city check (char_length(city) <= 60),
      constraint profile_details_about check (char_length(about) <= 280),
      constraint profile_details_github check (github ~ '^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$')
    )
  `.execute(db);
  await sql`
    create trigger profile_details_updated_at before update on profile_details
    for each row execute function set_updated_at()
  `.execute(db);

  // Attendance reads every run by when it happened; the existing index leads with the content id.
  await sql`create index runs_by_time on runs (user_id, created_at)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop index if exists runs_by_time`.execute(db);
  await sql`drop table if exists profile_details`.execute(db);
  await sql`drop table if exists course_enrolments`.execute(db);
}
