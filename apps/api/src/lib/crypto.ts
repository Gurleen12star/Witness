import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * A new secret token: 32 random bytes (256 bits) as URL-safe base64. Used for sessions and email
 * links. Only its hash is stored, so a leaked database can't be used to sign in.
 */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 of a token, as stored in the database. A fast hash is right here: tokens are random. */
export function hashToken(token: string): Buffer {
  return createHash("sha256").update(token, "utf8").digest();
}

/** Tokens are 43 URL-safe base64 characters. Anything else is rejected before touching the DB. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** Compares two strings in constant time, for secrets such as OAuth state. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}
