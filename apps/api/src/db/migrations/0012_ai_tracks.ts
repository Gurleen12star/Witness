import { sql, type Kysely } from "kysely";

/**
 * The data science and AI/ML tracks' questionnaire: one row per student, the answers kept whole
 * as JSON (checked by `readAiDraft`), and when they finished it. Progress on lessons and tasks
 * uses the same tables as the full stack track; only the plan differs.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table ai_onboarding (
      user_id uuid primary key references users (id) on delete cascade,
      version integer not null,
      answers jsonb not null default '{}'::jsonb,
      completed_at timestamptz,
      updated_at timestamptz not null default now(),
      constraint ai_onboarding_size check (pg_column_size(answers) <= 16384)
    )
  `.execute(db);
  await sql`
    create trigger ai_onboarding_updated_at before update on ai_onboarding
    for each row execute function set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists ai_onboarding`.execute(db);
}
