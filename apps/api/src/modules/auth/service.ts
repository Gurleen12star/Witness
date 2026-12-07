import type { FastifyBaseLogger } from "fastify";
import type { z } from "zod";
import type { Deps } from "../../app.js";
import { readProfile, type Profile } from "@witness/shared";
import type { Transaction } from "kysely";
import type { Database, User } from "../../db/schema.js";
import { audit } from "../../lib/audit.js";
import { addSeconds, ageOn, todayInIndia } from "../../lib/clock.js";
import { hashToken, newToken, TOKEN_PATTERN } from "../../lib/crypto.js";
import { AppError, badRequest, conflict, forbidden } from "../../lib/errors.js";
import { newId } from "../../lib/ids.js";
import { limit, resetLimit, type Limit } from "../../lib/rate-limit.js";
import { emailKey, ipBucket, type RequestInfo } from "../../lib/request-info.js";
import type { Email } from "../../mail/mailer.js";
import {
  accountExistsEmail,
  passwordChangedEmail,
  resetPasswordEmail,
  verifySignupEmail,
} from "../../mail/templates.js";
import { consumeToken, issueToken } from "./one-time-tokens.js";
import { assertAgeAllowed, assertCurrentLegal, profileRow } from "./profile.js";
import type { logInBody, signUpBody } from "./schemas.js";
import { createSession, revokeAllSessions, type ActiveSession } from "./sessions.js";

export type AuthContext = { deps: Deps; info: RequestInfo; log: FastifyBaseLogger };

/** How often each action may be tried. Per address and per email, so neither can be flooded. */
export const LIMITS = {
  signupPerIp: { max: 10, windowSeconds: 60 * 60 },
  signupPerEmail: { max: 5, windowSeconds: 60 * 60 },
  verifyPerIp: { max: 30, windowSeconds: 15 * 60 },
  loginPerIp: { max: 50, windowSeconds: 15 * 60 },
  loginPerEmail: { max: 10, windowSeconds: 15 * 60 },
  forgotPerIp: { max: 10, windowSeconds: 60 * 60 },
  forgotPerEmail: { max: 3, windowSeconds: 60 * 60 },
  changePerUser: { max: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, Limit>;

const PENDING_SIGNUP_SECONDS = 24 * 60 * 60;

const BREACHED = "This password has appeared in a data breach elsewhere. Choose a different one.";

/** Where links in emails lead on the website. Tokens go in the fragment, never sent to servers. */
export const links = (deps: Deps) => ({
  verify: (token: string) => `${deps.config.APP_ORIGIN}/auth/continue/?step=verify#token=${token}`,
  reset: (token: string) => `${deps.config.APP_ORIGIN}/auth/continue/?step=reset#token=${token}`,
  login: `${deps.config.APP_ORIGIN}/auth/?mode=login`,
  forgot: `${deps.config.APP_ORIGIN}/auth/continue/?step=forgot`,
});

/**
 * Sends an email without making the request wait for it. Besides speed, this keeps response times
 * the same whether or not an account exists, so timing can't reveal who has signed up.
 */
export function deliver(ctx: AuthContext, email: Email) {
  ctx.deps.mailer.send(email).catch((error: unknown) => {
    ctx.log.error({ err: error, subject: email.subject }, "email could not be sent");
  });
}

const limitIp = (ctx: AuthContext, action: string, rule: Limit) =>
  limit(ctx.deps.db, `${action}:ip:${ipBucket(ctx.info.ip)}`, rule, ctx.deps.clock.now());
const limitEmail = (ctx: AuthContext, action: string, email: string, rule: Limit) =>
  limit(ctx.deps.db, `${action}:email:${emailKey(email)}`, rule, ctx.deps.clock.now());

async function assertNotBreached(ctx: AuthContext, password: string, field: string) {
  if (ctx.deps.config.BREACH_CHECK && (await ctx.deps.breachCheck(password))) {
    throw badRequest("breached_password", BREACHED, { [field]: BREACHED });
  }
}

/* ------------------------------------------------------------------------------------ Sign-up */

/**
 * Starts a sign-up. Always answers the same way, so it can't be used to learn whether an email
 * has an account: a new email gets a confirmation link, an existing one gets a note to log in.
 */
export async function startSignUp(
  ctx: AuthContext,
  input: z.infer<typeof signUpBody>,
): Promise<void> {
  const { db, clock, config, passwords } = ctx.deps;
  await limitIp(ctx, "signup", LIMITS.signupPerIp);
  await limitEmail(ctx, "signup", input.email, LIMITS.signupPerEmail);

  assertCurrentLegal(input);
  const now = clock.now();
  // Checked before anything is stored: nothing about an under-18 student is kept before a
  // parent consents (DPDP Act, section 9).
  assertAgeAllowed(ageOn(input.dateOfBirth, todayInIndia(now)), input.profile, config.MIN_AGE);
  await assertNotBreached(ctx, input.password, "password");

  // Hash before checking the email, so both answers take the same time.
  const passwordHash = await passwords.hash(input.password);
  const existing = await db
    .selectFrom("users")
    .select("id")
    .where("email", "=", input.email)
    .executeTakeFirst();
  if (existing) {
    deliver(ctx, accountExistsEmail(input.email, links(ctx.deps).login, links(ctx.deps).forgot));
    return;
  }

  const token = newToken();
  await db
    .insertInto("pending_signups")
    .values({
      id: newId(),
      token_hash: hashToken(token),
      email: input.email,
      display_name: input.name,
      date_of_birth: input.dateOfBirth,
      password_hash: passwordHash,
      profile: input.profile,
      privacy_version: input.privacyVersion,
      terms_version: input.termsVersion,
      expires_at: addSeconds(now, PENDING_SIGNUP_SECONDS),
    })
    .execute();
  await audit(db, "signup_started", ctx.info, null, { email: emailKey(input.email) });
  deliver(ctx, verifySignupEmail(input.email, input.name, links(ctx.deps).verify(token)));
}

/** A profile read back from a pending sign-up, checked again in case the lists changed since. */
function readStoredProfile(stored: Profile): Profile {
  const result = readProfile(stored);
  if (!result.ok) throw new Error(`A pending sign-up holds an invalid profile (${result.field})`);
  return result.profile;
}

/** Saves who the student is and their acceptance of the Terms and the Privacy Notice. */
export async function saveProfileAndConsents(
  trx: Transaction<Database>,
  userId: string,
  profile: Profile,
  legal: { termsVersion: string; privacyVersion: string; at: Date },
) {
  await trx
    .insertInto("user_profiles")
    .values({ user_id: userId, ...profileRow(profile) })
    .execute();
  await trx
    .insertInto("consents")
    .values([
      {
        id: newId(),
        user_id: userId,
        purpose: "privacy_notice",
        version: legal.privacyVersion,
        given_by: "self",
        granted_at: legal.at,
      },
      {
        id: newId(),
        user_id: userId,
        purpose: "terms",
        version: legal.termsVersion,
        given_by: "self",
        granted_at: legal.at,
      },
    ])
    .execute();
}

const INVALID_LINK = "This link has expired or was already used. Sign up again to get a new one.";

/** Creates the account from a confirmed sign-up and signs the student in. */
export async function completeSignUp(ctx: AuthContext, token: string) {
  const { db, clock } = ctx.deps;
  await limitIp(ctx, "verify", LIMITS.verifyPerIp);
  if (!TOKEN_PATTERN.test(token)) throw badRequest("invalid_link", INVALID_LINK);
  const now = clock.now();

  // Deleting the row is what uses the link up: a second click finds nothing. It's committed on
  // its own, so a refusal below can't roll it back.
  const pending = await db
    .deleteFrom("pending_signups")
    .where("token_hash", "=", hashToken(token))
    .where("expires_at", ">", now)
    .returningAll()
    .executeTakeFirst();
  if (!pending) throw badRequest("invalid_link", INVALID_LINK);
  // Any other sign-ups for this email (repeats, or someone else's attempt) are void now.
  await db.deleteFrom("pending_signups").where("email", "=", pending.email).execute();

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
        display_name: pending.display_name,
        date_of_birth: pending.date_of_birth,
        status: "active",
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    await trx
      .insertInto("password_credentials")
      .values({ user_id: created.id, hash: pending.password_hash })
      .execute();
    await saveProfileAndConsents(trx, created.id, readStoredProfile(pending.profile), {
      termsVersion: pending.terms_version,
      privacyVersion: pending.privacy_version,
      at: pending.created_at,
    });
    return created;
  });

  const session = await createSession(db, user.id, ctx.info, now);
  await audit(db, "signup_completed", ctx.info, user.id);
  return { user, session };
}

/* ------------------------------------------------------------------------------------- Log in */

const WRONG_DETAILS = "That email and password don't match. Check them and try again.";

export async function logIn(ctx: AuthContext, input: z.infer<typeof logInBody>) {
  const { db, clock, passwords } = ctx.deps;
  await limitIp(ctx, "login", LIMITS.loginPerIp);
  await limitEmail(ctx, "login", input.email, LIMITS.loginPerEmail);

  const row = await db
    .selectFrom("users")
    .leftJoin("password_credentials", "password_credentials.user_id", "users.id")
    .selectAll("users")
    .select("password_credentials.hash")
    .where("users.email", "=", input.email)
    .executeTakeFirst();

  if (!row?.hash) {
    // Spend the same time as checking a real password, so timing can't reveal who has an account.
    await passwords.burn(input.password);
    await audit(db, "login_failed", ctx.info, row?.id ?? null, { email: emailKey(input.email) });
    throw new AppError(401, "invalid_credentials", WRONG_DETAILS, { password: WRONG_DETAILS });
  }
  if (!(await passwords.verify(row.hash, input.password))) {
    await audit(db, "login_failed", ctx.info, row.id);
    throw new AppError(401, "invalid_credentials", WRONG_DETAILS, { password: WRONG_DETAILS });
  }

  const { hash, ...user } = row;
  assertCanSignIn(user);
  if (passwords.needsRehash(hash)) {
    await db
      .updateTable("password_credentials")
      .set({ hash: await passwords.hash(input.password) })
      .where("user_id", "=", user.id)
      .execute();
  }
  await resetLimit(db, `login:email:${emailKey(input.email)}`);
  const session = await createSession(db, user.id, ctx.info, clock.now());
  await audit(db, "login_succeeded", ctx.info, user.id, { method: "password" });
  return { user, session };
}

/** Accounts that exist but may not be used yet, or any more. */
export function assertCanSignIn(user: User) {
  if (user.status === "suspended") {
    throw forbidden(
      "account_suspended",
      "This account is suspended. Write to us if you think that's a mistake.",
    );
  }
  if (user.status === "pending_parental_consent") {
    throw forbidden(
      "parental_consent_pending",
      "This account is waiting for a parent's permission.",
    );
  }
}

/* --------------------------------------------------------------------------------- Passwords */

/** Sends a reset link if the email has an account. Answers the same either way. */
export async function requestPasswordReset(ctx: AuthContext, email: string) {
  const { db, clock } = ctx.deps;
  await limitIp(ctx, "forgot", LIMITS.forgotPerIp);
  await limitEmail(ctx, "forgot", email, LIMITS.forgotPerEmail);

  const user = await db
    .selectFrom("users")
    .select(["id", "status"])
    .where("email", "=", email)
    .executeTakeFirst();
  if (!user || user.status === "suspended") return;
  const token = await issueToken(db, {
    userId: user.id,
    purpose: "reset_password",
    email,
    now: clock.now(),
  });
  await audit(db, "password_reset_requested", ctx.info, user.id);
  deliver(ctx, resetPasswordEmail(email, links(ctx.deps).reset(token)));
}

const INVALID_RESET = "This link has expired or was already used. Ask for a new one.";

/**
 * Sets a new password from a reset link, ends every existing session (whoever had the old
 * password is logged out), and signs this device in. Also works for accounts that only used
 * Google, Microsoft or GitHub, to add a password.
 */
export async function resetPassword(ctx: AuthContext, token: string, password: string) {
  const { db, clock, passwords } = ctx.deps;
  await limitIp(ctx, "verify", LIMITS.verifyPerIp);
  // Check the password before using the link up, so a rejected password doesn't waste it.
  await assertNotBreached(ctx, password, "password");
  const now = clock.now();
  const used = await consumeToken(db, token, "reset_password", now);
  if (!used) throw badRequest("invalid_link", INVALID_RESET);

  const user = await db
    .selectFrom("users")
    .selectAll()
    .where("id", "=", used.userId)
    .executeTakeFirst();
  // The link was sent to an address the account no longer has: don't honour it.
  if (user?.email !== used.email) throw badRequest("invalid_link", INVALID_RESET);
  assertCanSignIn(user);

  const hash = await passwords.hash(password);
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto("password_credentials")
      .values({ user_id: user.id, hash })
      .onConflict((oc) => oc.column("user_id").doUpdateSet({ hash }))
      .execute();
    // Opening the link proved the student controls this inbox.
    if (!user.email_verified_at) {
      await trx
        .updateTable("users")
        .set({ email_verified_at: now })
        .where("id", "=", user.id)
        .execute();
    }
  });
  await revokeAllSessions(db, user.id);
  const session = await createSession(db, user.id, ctx.info, now);
  await audit(db, "password_reset", ctx.info, user.id);
  deliver(ctx, passwordChangedEmail(user.email, links(ctx.deps).forgot));
  return { user: { ...user, email_verified_at: user.email_verified_at ?? now }, session };
}

/** Changes the password of a signed-in student, logging out every other device. */
export async function changePassword(
  ctx: AuthContext,
  current: ActiveSession,
  input: { currentPassword: string; newPassword: string },
) {
  const { db, passwords } = ctx.deps;
  await limit(db, `change:user:${current.user.id}`, LIMITS.changePerUser, ctx.deps.clock.now());
  const credential = await db
    .selectFrom("password_credentials")
    .select("hash")
    .where("user_id", "=", current.user.id)
    .executeTakeFirst();
  if (!credential) {
    throw badRequest(
      "no_password",
      "This account has no password yet. Use “Forgot password” to set one.",
    );
  }
  if (!(await passwords.verify(credential.hash, input.currentPassword))) {
    const message = "That isn't your current password.";
    throw new AppError(401, "invalid_credentials", message, { currentPassword: message });
  }
  await assertNotBreached(ctx, input.newPassword, "newPassword");
  await db
    .updateTable("password_credentials")
    .set({ hash: await passwords.hash(input.newPassword) })
    .where("user_id", "=", current.user.id)
    .execute();
  const others = await revokeAllSessions(db, current.user.id, current.id);
  await audit(db, "password_changed", ctx.info, current.user.id, { sessionsEnded: others });
  deliver(ctx, passwordChangedEmail(current.user.email, links(ctx.deps).forgot));
}
