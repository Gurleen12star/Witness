import type { Db } from "../../db/db.js";
import type { TokenPurpose } from "../../db/schema.js";
import { addSeconds } from "../../lib/clock.js";
import { hashToken, newToken, TOKEN_PATTERN } from "../../lib/crypto.js";

export const TOKEN_LIFETIME_SECONDS: Record<TokenPurpose, number> = {
  verify_email: 24 * 60 * 60,
  reset_password: 60 * 60,
};

/** Issues a link token, replacing any earlier unused one for the same purpose. */
export async function issueToken(
  db: Db,
  {
    userId,
    purpose,
    email,
    now,
  }: { userId: string; purpose: TokenPurpose; email: string; now: Date },
): Promise<string> {
  const token = newToken();
  await db.transaction().execute(async (trx) => {
    await trx
      .deleteFrom("one_time_tokens")
      .where("user_id", "=", userId)
      .where("purpose", "=", purpose)
      .where("consumed_at", "is", null)
      .execute();
    await trx
      .insertInto("one_time_tokens")
      .values({
        token_hash: hashToken(token),
        user_id: userId,
        purpose,
        email,
        expires_at: addSeconds(now, TOKEN_LIFETIME_SECONDS[purpose]),
      })
      .execute();
  });
  return token;
}

/**
 * Uses a token once. A single conditional UPDATE marks it used, so two requests racing with the
 * same link can't both succeed.
 */
export async function consumeToken(
  db: Db,
  token: string,
  purpose: TokenPurpose,
  now: Date,
): Promise<{ userId: string; email: string } | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const row = await db
    .updateTable("one_time_tokens")
    .set({ consumed_at: now })
    .where("token_hash", "=", hashToken(token))
    .where("purpose", "=", purpose)
    .where("consumed_at", "is", null)
    .where("expires_at", ">", now)
    .returning(["user_id", "email"])
    .executeTakeFirst();
  return row ? { userId: row.user_id, email: row.email } : null;
}
