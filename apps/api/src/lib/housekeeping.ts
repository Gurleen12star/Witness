import type { Db } from "../db/db.js";

/** Tables whose rows stop mattering at a time, and the column that holds it. */
const EXPIRING = [
  ["rate_limits", "reset_at"],
  ["sessions", "expires_at"],
  ["one_time_tokens", "expires_at"],
  ["pending_signups", "expires_at"],
  ["pending_oauth_signups", "expires_at"],
] as const;

/**
 * Deletes rows that have expired, so the tables behind every request stay small at 50,000
 * students. Each delete uses the table's index on its expiry column, and it's safe for several
 * API instances to run it at once. Returns how many rows each table lost.
 */
export async function sweepExpired(db: Db, now: Date): Promise<Record<string, number>> {
  const removed: Record<string, number> = {};
  for (const [table, column] of EXPIRING) {
    const result = await db.deleteFrom(table).where(column, "<", now).executeTakeFirst();
    removed[table] = Number(result.numDeletedRows);
  }
  return removed;
}

/**
 * Runs the sweep every `everyMs` (ten minutes by default), at a random offset so instances don't
 * all sweep together. The timer never keeps the process alive; the returned function stops it.
 */
export function scheduleSweep(
  db: Db,
  now: () => Date,
  onError: (error: unknown) => void,
  everyMs = 10 * 60 * 1000,
): () => void {
  let timer: NodeJS.Timeout | null = null;
  const run = () => {
    sweepExpired(db, now()).catch(onError);
    timer = setTimeout(run, everyMs);
    timer.unref();
  };
  timer = setTimeout(run, Math.round(Math.random() * everyMs));
  timer.unref();
  return () => {
    if (timer) clearTimeout(timer);
  };
}
