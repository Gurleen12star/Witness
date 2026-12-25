import { sql, type Kysely } from "kysely";

/**
 * A plan for each track, not one for data and AI together: a student may prepare DSA and
 * fundamentals at once. The one plan each student had moves to the track it was for. Their own
 * roadmaps follow, where "ai" now says which track.
 */
const TRACKS = sql.raw("'ai_ml', 'data_science', 'fundamentals', 'dsa', 'hft'");

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table desk_plans (
      user_id uuid not null references users (id) on delete cascade,
      track text not null check (track in (${TRACKS})),
      version integer not null,
      answers jsonb not null default '{}'::jsonb,
      completed_at timestamptz,
      updated_at timestamptz not null default now(),
      primary key (user_id, track),
      constraint desk_plans_size check (pg_column_size(answers) <= 16384)
    )
  `.execute(db);
  await sql`
    create trigger desk_plans_updated_at before update on desk_plans
    for each row execute function set_updated_at()
  `.execute(db);
  await sql`
    insert into desk_plans (user_id, track, version, answers, completed_at, updated_at)
    select user_id,
           case when answers->>'track' = 'data_science' then 'data_science' else 'ai_ml' end,
           version, answers, completed_at, updated_at
    from ai_onboarding
  `.execute(db);
  await sql`drop table ai_onboarding`.execute(db);

  await sql`alter table custom_roadmaps drop constraint custom_roadmaps_track_check`.execute(db);
  await sql`update custom_roadmaps set track = 'ai_ml' where track = 'ai'`.execute(db);
  await sql`
    alter table custom_roadmaps add constraint custom_roadmaps_track_check
      check (track in ('web', ${TRACKS}))
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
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
  // Only one plan fits again: the newest of the two tracks that had one.
  await sql`
    insert into ai_onboarding (user_id, version, answers, completed_at, updated_at)
    select distinct on (user_id) user_id, version, answers, completed_at, updated_at
    from desk_plans where track in ('ai_ml', 'data_science')
    order by user_id, updated_at desc
  `.execute(db);
  await sql`drop table desk_plans`.execute(db);

  await sql`alter table custom_roadmaps drop constraint custom_roadmaps_track_check`.execute(db);
  await sql`delete from custom_roadmaps where track not in ('web', 'ai_ml')`.execute(db);
  await sql`update custom_roadmaps set track = 'ai' where track = 'ai_ml'`.execute(db);
  await sql`
    alter table custom_roadmaps add constraint custom_roadmaps_track_check
      check (track in ('web', 'ai'))
  `.execute(db);
}
