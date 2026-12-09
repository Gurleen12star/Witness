import { sql, type Kysely } from "kysely";

/**
 * GitHub: a student's connected account (its token sealed with the server's key) and their
 * Witness repository, and each test answer committed to it.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table github_links (
      user_id uuid primary key references users (id) on delete cascade,
      login text not null,
      token bytea not null,
      repo_full_name text,
      repo_url text,
      repo_branch text,
      connected_at timestamptz not null default now(),
      constraint github_links_login check (login ~ '^[A-Za-z0-9-]{1,39}$')
    )
  `.execute(db);
  await sql`
    create table github_pushes (
      test_session_id uuid primary key references test_sessions (id) on delete cascade,
      user_id uuid not null references users (id) on delete cascade,
      repo_full_name text not null,
      commit_sha text not null,
      commit_url text not null,
      pushed_at timestamptz not null default now(),
      constraint github_pushes_sha check (commit_sha ~ '^[0-9a-f]{40}$')
    )
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists github_pushes`.execute(db);
  await sql`drop table if exists github_links`.execute(db);
}
