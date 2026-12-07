import type { FastifyReply, FastifyRequest } from "fastify";
import type { Config } from "../../config.js";
import type { Db } from "../../db/db.js";
import type { User } from "../../db/schema.js";
import { addSeconds } from "../../lib/clock.js";
import { hashToken, newToken, TOKEN_PATTERN } from "../../lib/crypto.js";
import { newId } from "../../lib/ids.js";
import type { RequestInfo } from "../../lib/request-info.js";

/**
 * Sessions are opaque random tokens in an HttpOnly cookie; the database keeps only their hash.
 * Unlike signed tokens (JWTs) they can be revoked at once: logging out, changing a password or
 * removing a device ends the session everywhere immediately.
 */
export const SESSION_LIFETIME = {
  /** However active, a session ends after this and the student logs in again. */
  absoluteSeconds: 30 * 24 * 60 * 60,
  /** A session unused for this long ends. */
  idleSeconds: 7 * 24 * 60 * 60,
  /** Last activity is written at most this often, not on every request. */
  touchSeconds: 60 * 60,
};

export type ActiveSession = { id: string; user: User };

export const cookieName = (config: Config) =>
  // __Host- cookies must be Secure, Path=/ and host-only, which browsers enforce: no other
  // subdomain or http page can set or overwrite them.
  config.API_ORIGIN.startsWith("https://") ? "__Host-witness_session" : "witness_session";

export async function createSession(
  db: Db,
  userId: string,
  info: RequestInfo,
  now: Date,
): Promise<{ id: string; token: string; expiresAt: Date }> {
  const token = newToken();
  const id = newId();
  const expiresAt = addSeconds(now, SESSION_LIFETIME.absoluteSeconds);
  await db
    .insertInto("sessions")
    .values({
      id,
      token_hash: hashToken(token),
      user_id: userId,
      expires_at: expiresAt,
      last_active_at: now,
      ip: info.ip,
      user_agent: info.userAgent,
    })
    .execute();
  return { id, token, expiresAt };
}

/** The session a token belongs to, if it's still valid, sliding its idle timeout forward. */
export async function readSession(db: Db, token: string, now: Date): Promise<ActiveSession | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const row = await db
    .selectFrom("sessions")
    .innerJoin("users", "users.id", "sessions.user_id")
    .select([
      "sessions.id as session_id",
      "sessions.expires_at",
      "sessions.last_active_at",
      "users.id",
      "users.email",
      "users.email_verified_at",
      "users.display_name",
      "users.date_of_birth",
      "users.status",
      "users.created_at",
      "users.updated_at",
    ])
    .where("sessions.token_hash", "=", hashToken(token))
    .executeTakeFirst();
  if (!row) return null;

  const idleEnd = addSeconds(row.last_active_at, SESSION_LIFETIME.idleSeconds);
  if (row.expires_at <= now || idleEnd <= now || row.status === "suspended") {
    await db.deleteFrom("sessions").where("id", "=", row.session_id).execute();
    return null;
  }
  if (now.getTime() - row.last_active_at.getTime() > SESSION_LIFETIME.touchSeconds * 1000) {
    await db
      .updateTable("sessions")
      .set({ last_active_at: now })
      .where("id", "=", row.session_id)
      .execute();
  }
  return {
    id: row.session_id,
    user: {
      id: row.id,
      email: row.email,
      email_verified_at: row.email_verified_at,
      display_name: row.display_name,
      date_of_birth: row.date_of_birth,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    },
  };
}

export async function revokeSession(db: Db, sessionId: string) {
  await db.deleteFrom("sessions").where("id", "=", sessionId).execute();
}

/** Ends every session of a user, optionally keeping one (the device making the change). */
export async function revokeAllSessions(db: Db, userId: string, keepSessionId?: string) {
  let query = db.deleteFrom("sessions").where("user_id", "=", userId);
  if (keepSessionId) query = query.where("id", "<>", keepSessionId);
  const result = await query.executeTakeFirst();
  return Number(result.numDeletedRows);
}

export function setSessionCookie(
  reply: FastifyReply,
  config: Config,
  token: string,
  expiresAt: Date,
) {
  void reply.setCookie(cookieName(config), token, {
    httpOnly: true,
    secure: config.API_ORIGIN.startsWith("https://"),
    // Lax: sent when the student follows a link to Witness, never on another site's form posts.
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(reply: FastifyReply, config: Config) {
  void reply.clearCookie(cookieName(config), {
    httpOnly: true,
    secure: config.API_ORIGIN.startsWith("https://"),
    sameSite: "lax",
    path: "/",
  });
}

export const sessionToken = (request: FastifyRequest, config: Config): string | undefined =>
  request.cookies[cookieName(config)];
