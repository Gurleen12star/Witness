import { sql } from "kysely";
import type { Db } from "../db/db.js";
import { addSeconds } from "./clock.js";
import { tooManyRequests } from "./errors.js";

export type Limit = { max: number; windowSeconds: number };

/**
 * Counts one attempt against `key` and throws 429 once more than `max` happen in the window. The
 * counter lives in Postgres, so every API instance shares it, and the upsert is a single atomic
 * statement, so concurrent requests can't slip past the limit.
 */
export async function limit(db: Db, key: string, { max, windowSeconds }: Limit, now: Date) {
  const resetAt = addSeconds(now, windowSeconds);
  const { rows } = await sql<{ hits: number; reset_at: Date }>`
    insert into rate_limits (key, hits, reset_at) values (${key}, 1, ${resetAt})
    on conflict (key) do update set
      hits = case when rate_limits.reset_at <= ${now} then 1 else rate_limits.hits + 1 end,
      reset_at = case when rate_limits.reset_at <= ${now} then excluded.reset_at else rate_limits.reset_at end
    returning hits, reset_at
  `.execute(db);
  const row = rows[0];
  if (row && row.hits > max) {
    throw tooManyRequests(Math.max(1, Math.ceil((row.reset_at.getTime() - now.getTime()) / 1000)));
  }
}

/** Forgets a key's count, for example after a successful log-in. */
export async function resetLimit(db: Db, key: string) {
  await db.deleteFrom("rate_limits").where("key", "=", key).execute();
}
