import { z } from "zod";
import type { OAuthProvider } from "../../db/schema.js";

/** Who a provider says signed in. `emailVerified` is only true when it's safe to rely on. */
export type Identity = {
  provider: OAuthProvider;
  /** The provider's stable, unique id for this person; never their email, which can change. */
  subject: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
};

export class IdentityError extends Error {
  override name = "IdentityError";
}

const lower = (email: string | undefined | null) => (email ? email.trim().toLowerCase() : null);

/* ------------------------------------------------------------------------------------- Google */

const googleClaims = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1).max(255),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
});

/**
 * Reads Google's ID token claims. The token comes straight from Google's token endpoint over TLS
 * with our client secret, which OpenID Connect accepts in place of checking its signature; the
 * issuer, audience and expiry are still checked.
 */
export function googleIdentity(claims: unknown, clientId: string, now: Date): Identity {
  const parsed = googleClaims.safeParse(claims);
  if (!parsed.success)
    throw new IdentityError("Google returned an ID token without the expected claims");
  const c = parsed.data;
  if (c.aud !== clientId) throw new IdentityError("Google ID token is for another client");
  if (c.exp * 1000 <= now.getTime()) throw new IdentityError("Google ID token has expired");
  return {
    provider: "google",
    subject: c.sub,
    email: lower(c.email),
    emailVerified: c.email_verified === true,
    name: c.name ?? null,
  };
}

/* ---------------------------------------------------------------------------------- Microsoft */

/** The tenant of personal Microsoft accounts (Outlook, Hotmail, Xbox), whose emails are verified. */
export const MICROSOFT_CONSUMER_TENANT = "9188040d-6c67-4c5b-b112-36a304b66dad";

const microsoftClaims = z.object({
  iss: z.string().regex(/^https:\/\/login\.microsoftonline\.com\/[0-9a-f-]{36}\/v2\.0$/),
  aud: z.string(),
  exp: z.number(),
  tid: z.string().regex(/^[0-9a-f-]{36}$/),
  sub: z.string().min(1).max(255),
  email: z.string().optional(),
  xms_edov: z.union([z.boolean(), z.literal("1"), z.literal("true")]).optional(),
  name: z.string().optional(),
});

/**
 * Reads Microsoft's ID token claims. Work and school accounts can carry an `email` their
 * organisation never verified, and trusting it has let attackers take over accounts elsewhere
 * ("nOAuth"). So the email counts as verified only for personal Microsoft accounts, or when
 * Microsoft says the domain's owner verified it (the optional `xms_edov` claim).
 */
export function microsoftIdentity(claims: unknown, clientId: string, now: Date): Identity {
  const parsed = microsoftClaims.safeParse(claims);
  if (!parsed.success)
    throw new IdentityError("Microsoft returned an ID token without the expected claims");
  const c = parsed.data;
  if (c.aud !== clientId) throw new IdentityError("Microsoft ID token is for another client");
  if (c.exp * 1000 <= now.getTime()) throw new IdentityError("Microsoft ID token has expired");
  if (!c.iss.includes(c.tid))
    throw new IdentityError("Microsoft ID token issuer doesn't match its tenant");
  const domainVerified = c.xms_edov === true || c.xms_edov === "1" || c.xms_edov === "true";
  return {
    provider: "microsoft",
    // sub is unique per person and per app; the tenant keeps ids from different tenants apart.
    subject: `${c.tid}:${c.sub}`,
    email: lower(c.email),
    emailVerified: Boolean(c.email) && (c.tid === MICROSOFT_CONSUMER_TENANT || domainVerified),
    name: c.name ?? null,
  };
}

/* ------------------------------------------------------------------------------------- GitHub */

const githubUser = z.object({
  id: z.number().int().positive(),
  login: z.string(),
  name: z.string().nullable().optional(),
});
const githubEmails = z.array(
  z.object({ email: z.string(), primary: z.boolean(), verified: z.boolean() }),
);

/** Reads GitHub's user and email list. Only the primary email, and only if GitHub verified it. */
export function githubIdentity(user: unknown, emails: unknown): Identity {
  const u = githubUser.safeParse(user);
  const e = githubEmails.safeParse(emails);
  if (!u.success || !e.success) throw new IdentityError("GitHub returned an unexpected profile");
  const primary = e.data.find((entry) => entry.primary && entry.verified);
  return {
    provider: "github",
    subject: String(u.data.id),
    email: lower(primary?.email),
    emailVerified: primary !== undefined,
    name: u.data.name || u.data.login,
  };
}
