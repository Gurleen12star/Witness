import { sql, type Kysely } from "kysely";

/**
 * Placement: a student who knows some of the web basics takes a short test per course, and the
 * modules it shows they know are skipped. One row per student and course: their best result so
 * far, or that they chose to start from the beginning instead.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table placements (
      user_id uuid not null references users (id) on delete cascade,
      course_id text not null,
      declined boolean not null default false,
      tested_out boolean not null default false,
      skipped_modules jsonb not null default '[]'::jsonb,
      points integer,
      max_points integer,
      test_session_id uuid references test_sessions (id) on delete set null,
      updated_at timestamptz not null default now(),
      primary key (user_id, course_id),
      constraint placements_course_format check (course_id ~ '^[a-z][a-z_]{0,31}$'),
      constraint placements_skipped_array check (jsonb_typeof(skipped_modules) = 'array'),
      constraint placements_points check (
        (points is null and max_points is null) or (points between 0 and max_points)
      )
    )
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists placements`.execute(db);
}
