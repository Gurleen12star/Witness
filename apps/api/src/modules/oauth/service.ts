import type { z } from "zod";
import type { User } from "../../db/schema.js";
import { audit } from "../../lib/audit.js";
import { addSeconds, ageOn, todayInIndia } from "../../lib/clock.js";
import { hashToken, newToken, TOKEN_PATTERN } from "../../lib/crypto.js";
import { AppError, conflict, forbidden } from "../../lib/errors.js";
import { newId } from "../../lib/ids.js";
import { providerLinkedEmail } from "../../mail/templates.js";
import { assertCanSignIn, deliver, links, type AuthContext } from "../auth/service.js";
import { displayName } from "../auth/schemas.js";
import { createSession } from "../auth/sessions.js";
import type { Identity } from "./identity.js";
import type { finishBody } from "./schemas.js";

export const PENDING_OAUTH_SECONDS = 30 * 60;

export type SignInOutcome =
  | { kind: "signed_in"; user: User; session: Awaited<ReturnType<typeof createSession>> }
  | { kind: "finish"; token: string }
  | { kind: "error"; code: string };

/** A provider's name for someone, cleaned like any name typed into a form. */
function cleanName(identity: Identity): string {
  const fromProvider = displayName.safeParse(identity.name ?? "");
  if (fromProvider.success) return fromProvider.data;
  return identity.email?.split("@")[0]?.slice(0, 100) || "Student";
}

/**
 * What happens after a provider says who signed in:
 * 1. Someone who has used this provider before is signed in to the same account.
 * 2. Otherwise the provider must vouch for the email; an unverified one is refused.
 * 3. An existing account with that email gets this provider added, and its owner is told.
 * 4. A new email starts a sign-up, finished on the website with a date of birth and consent.
 */
export async function signInWithIdentity(
  ctx: AuthContext,
  identity: Identity,
): Promise<SignInOutcome> {
  const { db, clock } = ctx.deps;
  const now = clock.now();

  const known = await db
    .selectFrom("oauth_identities")
    .innerJoin("users", "users.id", "oauth_identities.user_id")
    .selectAll("users")
    .select("oauth_identities.id as identity_id")
    .where("oauth_identities.provider", "=", identity.provider)
    .where("oauth_identities.subject", "=", identity.subject)
    .executeTakeFirst();
  if (known) {
    const { identity_id, ...user } = known;
    const blocked = signInBlock(user);
    if (blocked) return blocked;
    await db
      .updateTable("oauth_identities")
      .set({ last_used_at: now })
      .where("id", "=", identity_id)
      .execute();
    const session = await createSession(db, user.id, ctx.info, now);
    await audit(db, "login_succeeded", ctx.info, user.id, { method: identity.provider });
    return { kind: "signed_in", user, session };
  }

  if (!identity.email || !identity.emailVerified)
    return { kind: "error", code: "email_unverified" };
  const email = identity.email;

  const existing = await db
    .selectFrom("users")
    .selectAll()
    .where("email", "=", email)
    .executeTakeFirst();
  if (existing) {
    const blocked = signInBlock(existing);
    if (blocked) return blocked;
    const linked = await db
      .insertInto("oauth_identities")
      .values({
        id: newId(),
        user_id: existing.id,
        provider: identity.provider,
        subject: identity.subject,
        email,
        email_verified: true,
        last_used_at: now,
      })
      // The account already has a different account with this provider: don't replace it.
      .onConflict((oc) => oc.doNothing())
      .returning("id")
      .executeTakeFirst();
    if (!linked) return { kind: "error", code: "account_conflict" };
    // The provider vouched for this email, which proves it as well as our own link would.
    if (!existing.email_verified_at) {
      await db
        .updateTable("users")
        .set({ email_verified_at: now })
        .where("id", "=", existing.id)
        .execute();
    }
    await audit(db, "oauth_linked", ctx.info, existing.id, { provider: identity.provider });
    deliver(ctx, providerLinkedEmail(email, identity.provider, links(ctx.deps).forgot));
    const session = await createSession(db, existing.id, ctx.info, now);
    await audit(db, "login_succeeded", ctx.info, existing.id, { method: identity.provider });
    return { kind: "signed_in", user: existing, session };
  }

  const token = newToken();
  await db
    .insertInto("pending_oauth_signups")
    .values({
      id: newId(),
      token_hash: hashToken(token),
      provider: identity.provider,
      subject: identity.subject,
      email,
      display_name: cleanName(identity),
      expires_at: addSeconds(now, PENDING_OAUTH_SECONDS),
    })
    .execute();
  return { kind: "finish", token };
}

function signInBlock(user: User): SignInOutcome | null {
  try {
    assertCanSignIn(user);
    return null;
  } catch (error) {
    if (error instanceof AppError) return { kind: "error", code: error.code };
    throw error;
  }
}

const EXPIRED = "This sign-in has expired. Sign in again with your provider to continue.";

/** The details shown on the website's "finish creating your account" page. */
export async function readPendingSignUp(ctx: AuthContext, token: string) {
  if (!TOKEN_PATTERN.test(token)) return null;
  return ctx.deps.db
    .selectFrom("pending_oauth_signups")
    .select(["provider", "email", "display_name"])
    .where("token_hash", "=", hashToken(token))
    .where("expires_at", ">", ctx.deps.clock.now())
    .executeTakeFirst();
}

/** Creates the account for a first sign-in with a provider, once the student has finished it. */
export async function finishSignUp(
  ctx: AuthContext,
  token: string,
  input: z.infer<typeof finishBody>,
) {
  const { db, clock, config } = ctx.deps;
  if (!TOKEN_PATTERN.test(token)) throw new AppError(400, "invalid_link", EXPIRED);
  if (input.noticeVersion !== config.NOTICE_VERSION) {
    throw conflict(
      "notice_outdated",
      "Our privacy notice has changed. Reload the page to read the new one.",
    );
  }
  const now = clock.now();
  const age = ageOn(input.dateOfBirth, todayInIndia(now));

  // Taking the pending sign-up is its own committed step, so it's gone whatever happens next:
  // a refusal below must not roll it back and leave a minor's details stored.
  const pending = await db
    .deleteFrom("pending_oauth_signups")
    .where("token_hash", "=", hashToken(token))
    .where("expires_at", ">", now)
    .returningAll()
    .executeTakeFirst();
  if (!pending) throw new AppError(400, "invalid_link", EXPIRED);
  if (age < config.MIN_AGE) {
    throw forbidden(
      "too_young",
      `Witness accounts are for students aged ${config.MIN_AGE} and over.`,
    );
  }
  if (age < 18) {
    throw forbidden(
      "parental_consent_required",
      "Students under 18 need a parent's permission to create an account.",
    );
  }

  const user = await db.transaction().execute(async (trx) => {
    const taken = await trx
      .selectFrom("users")
      .select("id")
      .where("email", "=", pending.email)
      .executeTakeFirst();
    if (taken)
      throw conflict("account_exists", "This email already has an account. Log in instead.");

    const created = await trx
      .insertInto("users")
      .values({
        id: newId(),
        email: pending.email,
        email_verified_at: now,
        display_name: input.name ?? pending.display_name,
        date_of_birth: input.dateOfBirth,
        status: "active",
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    await trx
      .insertInto("oauth_identities")
      .values({
        id: newId(),
        user_id: created.id,
        provider: pending.provider,
        subject: pending.subject,
        email: pending.email,
        email_verified: true,
        last_used_at: now,
      })
      .execute();
    await trx
      .insertInto("consents")
      .values({
        id: newId(),
        user_id: created.id,
        purpose: "account",
        notice_version: input.noticeVersion,
        given_by: "self",
        granted_at: now,
      })
      .execute();
    return { user: created, provider: pending.provider };
  });

  const session = await createSession(db, user.user.id, ctx.info, now);
  await audit(db, "signup_completed", ctx.info, user.user.id, { method: user.provider });
  return { user: user.user, session };
}
