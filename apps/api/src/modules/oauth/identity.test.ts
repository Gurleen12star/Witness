import { describe, expect, it } from "vitest";
import {
  githubIdentity,
  googleIdentity,
  MICROSOFT_CONSUMER_TENANT,
  microsoftIdentity,
} from "./identity.js";

const now = new Date("2026-12-07T06:00:00Z");
const later = Math.floor(now.getTime() / 1000) + 300;

describe("Google", () => {
  const claims = {
    iss: "https://accounts.google.com",
    aud: "google-client",
    exp: later,
    sub: "1029384756",
    email: "Priya@Gmail.com",
    email_verified: true,
    name: "Priya Sharma",
  };

  it("reads a verified identity and lower-cases the email", () => {
    expect(googleIdentity(claims, "google-client", now)).toEqual({
      provider: "google",
      subject: "1029384756",
      email: "priya@gmail.com",
      emailVerified: true,
      name: "Priya Sharma",
    });
  });

  it("refuses tokens for another app, expired tokens and other issuers", () => {
    expect(() => googleIdentity(claims, "other-client", now)).toThrow(/another client/);
    expect(() => googleIdentity({ ...claims, exp: later - 600 }, "google-client", now)).toThrow(
      /expired/,
    );
    expect(() =>
      googleIdentity({ ...claims, iss: "https://evil.example" }, "google-client", now),
    ).toThrow();
  });

  it("doesn't trust an email Google hasn't verified", () => {
    expect(
      googleIdentity({ ...claims, email_verified: false }, "google-client", now).emailVerified,
    ).toBe(false);
  });
});

describe("Microsoft", () => {
  const work = "72f988bf-86f1-41af-91ab-2d7cd011db47";
  const claims = (tid: string, extra: Record<string, unknown> = {}) => ({
    iss: `https://login.microsoftonline.com/${tid}/v2.0`,
    aud: "ms-client",
    exp: later,
    tid,
    sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
    email: "ravi@college.edu",
    name: "Ravi",
    ...extra,
  });

  it("trusts the email of a personal Microsoft account", () => {
    const identity = microsoftIdentity(claims(MICROSOFT_CONSUMER_TENANT), "ms-client", now);
    expect(identity.emailVerified).toBe(true);
    expect(identity.subject).toBe(
      `${MICROSOFT_CONSUMER_TENANT}:AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ`,
    );
  });

  it("doesn't trust a work or school email unless the domain owner verified it (nOAuth)", () => {
    expect(microsoftIdentity(claims(work), "ms-client", now).emailVerified).toBe(false);
    expect(
      microsoftIdentity(claims(work, { xms_edov: true }), "ms-client", now).emailVerified,
    ).toBe(true);
    expect(microsoftIdentity(claims(work, { xms_edov: "1" }), "ms-client", now).emailVerified).toBe(
      true,
    );
  });

  it("keeps the same person in different tenants apart", () => {
    const a = microsoftIdentity(claims(work), "ms-client", now);
    const b = microsoftIdentity(claims(MICROSOFT_CONSUMER_TENANT), "ms-client", now);
    expect(a.subject).not.toBe(b.subject);
  });

  it("refuses a token whose issuer names another tenant", () => {
    expect(() =>
      microsoftIdentity(
        {
          ...claims(work),
          iss: `https://login.microsoftonline.com/${MICROSOFT_CONSUMER_TENANT}/v2.0`,
        },
        "ms-client",
        now,
      ),
    ).toThrow(/tenant/);
    expect(() => microsoftIdentity(claims(work), "other", now)).toThrow(/another client/);
  });
});

describe("GitHub", () => {
  const user = { id: 583231, login: "octocat", name: null };

  it("uses the primary email only if GitHub verified it", () => {
    const verified = githubIdentity(user, [
      { email: "old@example.com", primary: false, verified: true },
      { email: "Octo@College.edu", primary: true, verified: true },
    ]);
    expect(verified).toEqual({
      provider: "github",
      subject: "583231",
      email: "octo@college.edu",
      emailVerified: true,
      name: "octocat",
    });
    const unverified = githubIdentity(user, [
      { email: "octo@college.edu", primary: true, verified: false },
    ]);
    expect(unverified).toMatchObject({ email: null, emailVerified: false });
  });

  it("refuses an unexpected profile", () => {
    expect(() => githubIdentity({ login: "x" }, [])).toThrow();
  });
});
