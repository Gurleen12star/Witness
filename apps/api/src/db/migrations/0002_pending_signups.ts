import { sql, type Kysely } from "kysely";

/**
 * Sign-ups waiting for their email to be verified. The account is only created from one of these
 * when its link is opened, using that sign-up's own password. Holding each attempt separately
 * defeats account pre-hijacking: someone who starts a sign-up with another person's email never
 * gets an account, and the owner's own sign-up keeps the owner's password.
 *
 * Rows expire after a day and are deleted by the clean-up job; no account data lives here longer.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table pending_signups (
      id uuid primary key,
      token_hash bytea not null,
      email text not null,
      display_name text not null,
      date_of_birth date not null,
      password_hash text not null,
      notice_version text not null,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      constraint pending_signups_token_hash_unique unique (token_hash),
      constraint pending_signups_token_hash_length check (octet_length(token_hash) = 32),
      constraint pending_signups_email_normalised check (email = lower(btrim(email))),
      constraint pending_signups_password_argon2id check (password_hash like '$argon2id$%')
    )
  `.execute(db);
  await sql`create index pending_signups_email on pending_signups (email)`.execute(db);
  await sql`create index pending_signups_expires_at on pending_signups (expires_at)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table if exists pending_signups`.execute(db);
}
