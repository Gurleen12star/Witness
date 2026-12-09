import { sql, type Kysely } from "kysely";

/**
 * Time on each task, and more honest-work signals: switching windows, developer tools, large
 * blocks of code appearing at once, text dropped in or copied out.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    alter table task_progress
      add column seconds_spent integer not null default 0,
      add constraint task_progress_seconds check (seconds_spent between 0 and 14400)
  `.execute(db);
  await sql`alter table integrity_events drop constraint integrity_events_kind`.execute(db);
  await sql`
    alter table integrity_events add constraint integrity_events_kind check (
      kind in (
        'paste_blocked', 'drop_blocked', 'tab_hidden', 'window_blur',
        'fullscreen_exit', 'devtools', 'burst', 'copy_out'
      )
    )
  `.execute(db);
  await sql`
    create index integrity_events_by_session on integrity_events (test_session_id)
      where test_session_id is not null
  `.execute(db);
}
