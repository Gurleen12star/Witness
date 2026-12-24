import { sql, type Kysely } from "kysely";

/** A student can keep one roadmap of their own on each track: full stack, and data and AI. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    alter table custom_roadmaps
      add column track text not null default 'web' check (track in ('web', 'ai')),
      drop constraint custom_roadmaps_pkey,
      add primary key (user_id, track)
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`delete from custom_roadmaps where track <> 'web'`.execute(db);
  await sql`
    alter table custom_roadmaps
      drop constraint custom_roadmaps_pkey,
      add primary key (user_id),
      drop column track
  `.execute(db);
}
