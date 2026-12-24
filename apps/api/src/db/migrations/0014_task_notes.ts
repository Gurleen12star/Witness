import { sql, type Kysely } from "kysely";

/** A student's own note on a task, shown beside it in the practice list. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    alter table task_progress
      add column note text not null default '',
      add constraint task_progress_note_length check (char_length(note) <= 500)
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`alter table task_progress drop column if exists note`.execute(db);
}
