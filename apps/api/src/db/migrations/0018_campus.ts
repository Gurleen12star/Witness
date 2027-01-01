import { sql, type Kysely } from "kysely";

/**
 * Placement batches: a college's placement cell makes one and hands out its code. A student joins
 * by themselves, after reading what they share, and leaves the same way. Deleting an account takes
 * its batches and memberships along.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table campus_batches (
      id uuid primary key,
      owner_id uuid not null references users (id) on delete cascade,
      name text not null check (char_length(name) between 1 and 60),
      college text not null check (char_length(college) between 1 and 120),
      code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
      open boolean not null default true,
      created_at timestamptz not null default now()
    )
  `.execute(db);
  await sql`create index campus_batches_owner on campus_batches (owner_id)`.execute(db);
  await sql`
    create table campus_members (
      id uuid primary key,
      batch_id uuid not null references campus_batches (id) on delete cascade,
      user_id uuid not null references users (id) on delete cascade,
      roll text not null check (char_length(roll) between 1 and 30),
      joined_at timestamptz not null default now(),
      unique (batch_id, user_id)
    )
  `.execute(db);
  await sql`create index campus_members_user on campus_members (user_id)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table campus_members`.execute(db);
  await sql`drop table campus_batches`.execute(db);
}
