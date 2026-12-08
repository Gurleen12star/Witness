import type { Db } from "../db/db.js";
import type { RequestInfo } from "./request-info.js";

/** Security events kept for investigating misuse. Kept for a year, then deleted. */
export type AuditEvent =
  | "signup_started"
  | "signup_completed"
  | "login_succeeded"
  | "login_failed"
  | "logout"
  | "logout_all"
  | "session_revoked"
  | "password_reset_requested"
  | "password_reset"
  | "password_changed"
  | "oauth_linked"
  | "onboarding_completed";

export async function audit(
  db: Db,
  event: AuditEvent,
  info: RequestInfo,
  userId: string | null = null,
  metadata: Record<string, unknown> = {},
) {
  await db
    .insertInto("audit_events")
    .values({ event, user_id: userId, ip: info.ip, user_agent: info.userAgent, metadata })
    .execute();
}
