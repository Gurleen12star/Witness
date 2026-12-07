import { sql, type Kysely } from "kysely";

/**
 * A first sign-in with Google, Microsoft or GitHub that still needs the student's date of birth
 * and consent to the privacy notice before an account can exist. Lives for 30 minutes, keyed by
 * the hash of a token held in the student's browser; deleted once the account is created.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table pending_oauth_signups (
      id uuid primary key,
      token_hash bytea not null,
      provider text not null,
      subject text not null,
      email text not null,
      display_name text not null,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      constraint pending_oauth_signups_token_hash_unique unique (token_hash),
      constraint pending_oauth_signups_token_hash_length check (octet_length(token_hash) = 32),
      constraint pending_oauth_signups_provider check (provider in ('google', 'microsoft', 'github')),
      constraint pending_oauth_signups_email_normalised check (email = lower(btrim(email)))
    )
  `.execute(db);
  await sql`create index pending_oauth_signups_expires_at on pending_oauth_signups (expires_at)`.execute(
    db,
  );
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists pending_oauth_signups`.execute(db);
}
