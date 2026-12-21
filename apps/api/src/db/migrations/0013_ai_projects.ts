import { sql, type Kysely } from "kysely";

/** The best score each student has reached on each AI project, for progress and leaderboards. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table ai_project_scores (
      user_id uuid not null references users (id) on delete cascade,
      project_id text not null,
      best double precision not null,
      last double precision not null,
      attempts integer not null default 1,
      updated_at timestamptz not null default now(),
      primary key (user_id, project_id)
    )
  `.execute(db);
  await sql`create index ai_project_scores_board on ai_project_scores (project_id, best)`.execute(
    db,
  );
  await sql`
    create trigger ai_project_scores_updated_at before update on ai_project_scores
    for each row execute function set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists ai_project_scores`.execute(db);
}
