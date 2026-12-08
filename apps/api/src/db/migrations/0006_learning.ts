import { sql, type Kysely } from "kysely";

/**
 * Learning: lessons finished, task progress (hints taken, failed tries, best score), every run
 * and submission (so any of them can be replayed), integrity events (paste blocked, tab left),
 * timed tests, and the coach's conversation and memory.
 *
 * Course content itself is not stored here: it ships with the API (`@witness/content`) and is
 * referred to by id. Ids are checked against it before anything is written.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  const contentId = (column: string) =>
    sql.raw(`constraint ${column}_format check (${column} ~ '^[a-z0-9][a-z0-9-]{0,63}$')`);

  await sql`
    create table lesson_progress (
      user_id uuid not null references users (id) on delete cascade,
      lesson_id text not null,
      completed_at timestamptz not null default now(),
      primary key (user_id, lesson_id),
      ${contentId("lesson_id")}
    )
  `.execute(db);

  await sql`
    create table task_progress (
      user_id uuid not null references users (id) on delete cascade,
      task_id text not null,
      hints_used smallint not null default 0,
      failed_submissions integer not null default 0,
      best_points integer not null default 0,
      solved_at timestamptz,
      draft jsonb,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (user_id, task_id),
      ${contentId("task_id")},
      constraint task_progress_hints check (hints_used between 0 and 3),
      constraint task_progress_failed check (failed_submissions >= 0),
      constraint task_progress_points check (best_points between 0 and 300),
      constraint task_progress_draft_size check (pg_column_size(draft) <= 131072)
    )
  `.execute(db);
  await sql`
    create trigger task_progress_updated_at before update on task_progress
    for each row execute function set_updated_at()
  `.execute(db);

  // A timed test: its questions are fixed when it starts, and only one runs at a time.
  await sql`
    create table test_sessions (
      id uuid primary key,
      user_id uuid not null references users (id) on delete cascade,
      test_id text not null,
      set_index smallint not null,
      task_ids text[] not null,
      answers jsonb not null default '{}'::jsonb,
      started_at timestamptz not null,
      deadline_at timestamptz not null,
      submitted_at timestamptz,
      tab_leaves smallint not null default 0,
      auto_submitted boolean not null default false,
      points integer,
      max_points integer,
      passed boolean,
      results jsonb,
      ${contentId("test_id")},
      constraint test_sessions_deadline check (deadline_at > started_at),
      constraint test_sessions_answers_size check (pg_column_size(answers) <= 262144),
      constraint test_sessions_scored check (
        (submitted_at is null and points is null and passed is null)
        or (submitted_at is not null and points is not null and passed is not null)
      )
    )
  `.execute(db);
  await sql`
    create unique index test_sessions_one_open on test_sessions (user_id) where submitted_at is null
  `.execute(db);
  await sql`create index test_sessions_by_test on test_sessions (user_id, test_id, started_at desc)`.execute(
    db,
  );

  // Every Run and Submit, with the code as it was, so it can be replayed step by step later.
  await sql`
    create table runs (
      id uuid primary key,
      user_id uuid not null references users (id) on delete cascade,
      ref_id text not null,
      mode text not null,
      kind text not null,
      test_session_id uuid references test_sessions (id) on delete cascade,
      files jsonb not null,
      flowchart jsonb,
      results jsonb,
      passed boolean,
      points integer,
      created_at timestamptz not null default now(),
      ${contentId("ref_id")},
      constraint runs_mode check (mode in ('lesson', 'task', 'test')),
      constraint runs_kind check (kind in ('run', 'submit')),
      constraint runs_size check (pg_column_size(files) + coalesce(pg_column_size(flowchart), 0) <= 131072)
    )
  `.execute(db);
  await sql`create index runs_by_ref on runs (user_id, ref_id, created_at desc)`.execute(db);

  await sql`
    create table integrity_events (
      id uuid primary key,
      user_id uuid not null references users (id) on delete cascade,
      ref_id text not null,
      kind text not null,
      test_session_id uuid references test_sessions (id) on delete cascade,
      created_at timestamptz not null default now(),
      ${contentId("ref_id")},
      constraint integrity_events_kind check (
        kind in ('paste_blocked', 'tab_hidden', 'fullscreen_exit')
      )
    )
  `.execute(db);
  await sql`create index integrity_events_by_ref on integrity_events (user_id, ref_id, created_at)`.execute(
    db,
  );

  // The coach: what was said, and a few short notes it keeps about how this student learns.
  await sql`
    create table coach_messages (
      id uuid primary key,
      user_id uuid not null references users (id) on delete cascade,
      ref_id text not null,
      role text not null,
      text text not null,
      created_at timestamptz not null default now(),
      ${contentId("ref_id")},
      constraint coach_messages_role check (role in ('student', 'witty')),
      constraint coach_messages_text check (char_length(text) between 1 and 4000)
    )
  `.execute(db);
  await sql`create index coach_messages_by_ref on coach_messages (user_id, ref_id, created_at)`.execute(
    db,
  );
  await sql`
    create table coach_memory (
      user_id uuid primary key references users (id) on delete cascade,
      notes jsonb not null default '[]'::jsonb,
      updated_at timestamptz not null default now(),
      constraint coach_memory_notes check (
        jsonb_typeof(notes) = 'array' and pg_column_size(notes) <= 8192
      )
    )
  `.execute(db);
  await sql`
    create trigger coach_memory_updated_at before update on coach_memory
    for each row execute function set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of [
    "coach_memory",
    "coach_messages",
    "integrity_events",
    "runs",
    "test_sessions",
    "task_progress",
    "lesson_progress",
  ]) {
    await sql`drop table if exists ${sql.table(table)}`.execute(db);
  }
}
