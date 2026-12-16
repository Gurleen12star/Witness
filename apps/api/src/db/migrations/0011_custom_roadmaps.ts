import { sql, type Kysely } from "kysely";

/**
 * A roadmap a student made for themselves, from their college syllabus or by hand. One per
 * student; it's small (checked by `readCustomRoadmap`), so it's kept whole as JSON.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table custom_roadmaps (
      user_id uuid primary key references users (id) on delete cascade,
      roadmap jsonb not null,
      updated_at timestamptz not null default now(),
      constraint custom_roadmaps_size check (pg_column_size(roadmap) <= 65536)
    )
  `.execute(db);
  await sql`
    create trigger custom_roadmaps_updated_at before update on custom_roadmaps
    for each row execute function set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists custom_roadmaps`.execute(db);
}
