import { sql, type Kysely } from "kysely";

/**
 * What the language services made, kept so that each text is translated and read aloud once for
 * every student. `source` is a hash of the text it was made from: a changed lesson is made anew.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table hindi_lessons (
      lesson_id text primary key,
      source text not null,
      blocks jsonb not null,
      created_at timestamptz not null default now()
    )
  `.execute(db);
  await sql`
    create table hindi_speech (
      module_id text primary key,
      source text not null,
      audio bytea not null check (octet_length(audio) between 1 and 2000000),
      created_at timestamptz not null default now()
    )
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table hindi_speech`.execute(db);
  await sql`drop table hindi_lessons`.execute(db);
}
