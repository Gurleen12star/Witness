import { sql, type Kysely } from "kysely";

/**
 * What a student keeps beside their graded work: questions answered, timed tests, designs,
 * drawings, hiring scores. Each is a note under a key, whose text only the website reads. `rev`
 * grows with every save, so a browser can ask for what's new and never saves over what it hasn't
 * seen.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`create sequence notebook_rev`.execute(db);
  await sql`
    create table notebook_notes (
      user_id uuid not null references users (id) on delete cascade,
      key text not null check (key ~ '^[a-z0-9_-]{1,96}$'),
      value text not null check (char_length(value) <= 300000),
      rev bigint not null default nextval('notebook_rev'),
      updated_at timestamptz not null default now(),
      primary key (user_id, key)
    )
  `.execute(db);
  await sql`create index notebook_notes_rev on notebook_notes (user_id, rev)`.execute(db);
  await sql`
    create trigger notebook_notes_updated_at before update on notebook_notes
    for each row execute function set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table notebook_notes`.execute(db);
  await sql`drop sequence notebook_rev`.execute(db);
}
