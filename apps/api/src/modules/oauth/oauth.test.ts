import type { LightMyRequestResponse } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { OAuthProvider } from "../../db/schema.js";
import { accepted, adult, client, signUpAndVerify } from "../../test/client.js";
import { APP_ORIGIN, createHarness, type Harness } from "../../test/harness.js";
import type { Identity } from "./identity.js";
import type { IdentityProvider } from "./providers.js";

/** A provider that hands back whichever identity a test assigned to a code. */
class FakeProvider implements IdentityProvider {
  readonly codes = new Map<string, Identity | Error>();
  constructor(readonly id: OAuthProvider) {}
  authorizationUrl(state: string) {
    return new URL(`https://${this.id}.example/authorize?state=${state}`);
  }
  identify(code: string) {
    const result = this.codes.get(code);
    if (!result) return Promise.reject(new Error("unknown code"));
    return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
  }
}

const google = new FakeProvider("google");
let h: Harness;
beforeAll(async () => {
  h = await createHarness({ providers: { google } });
});
afterAll(() => h.close());
beforeEach(async () => {
  for (const table of [
    "users",
    "pending_oauth_signups",
    "rate_limits",
    "pending_signups",
  ] as const) {
    await h.db.deleteFrom(table).execute();
  }
  h.mailer.sent.length = 0;
  h.clock.reset();
  google.codes.clear();
});

const identity = (overrides: Partial<Identity> = {}): Identity => ({
  provider: "google",
  subject: "google-123",
  email: "meera@gmail.com",
  emailVerified: true,
  name: "Meera Iyer",
  ...overrides,
});

/** A browser with a cookie jar, following the website's sign-in button through the provider. */
function browser() {
  const jar = new Map<string, string>();
  const keep = (response: LightMyRequestResponse) => {
    for (const cookie of response.cookies) {
      if (cookie.value === "" || cookie.maxAge === 0) jar.delete(cookie.name);
      else jar.set(cookie.name, cookie.value);
    }
    return response;
  };
  const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
  const request = async (method: "GET" | "POST", url: string, payload?: object) =>
    keep(
      await h.app.inject({
        method,
        url,
        headers: { origin: APP_ORIGIN, ...(jar.size ? { cookie: cookieHeader() } : {}) },
        ...(payload ? { payload } : {}),
      }),
    );
  return {
    jar,
    get: (url: string) => request("GET", url),
    post: (url: string, payload: object) => request("POST", url, payload),
    /** Clicks "Continue with Google" and comes back with `code`. Returns the final redirect. */
    async signIn(code: string, provider = "google") {
      const start = await request("GET", `/auth/oauth/${provider}?intent=signup`);
      const state = new URL(String(start.headers.location)).searchParams.get("state") ?? "";
      return request("GET", `/auth/oauth/${provider}/callback?code=${code}&state=${state}`);
    },
  };
}

const location = (response: LightMyRequestResponse) => new URL(String(response.headers.location));
const finishDetails = {
  dateOfBirth: "2005-03-02",
  role: "college_student",
  degree: "bca",
  ...accepted,
};

describe("starting sign-in", () => {
  it("sends the student to the provider with a fresh state, remembered in a short-lived cookie", async () => {
    const b = browser();
    const response = await b.get("/auth/oauth/google?intent=signup");
    expect(response.statusCode).toBe(303);
    expect(location(response).host).toBe("google.example");
    const cookie = response.cookies.find((c) => c.name === "__Host-witness_oauth");
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 600,
    });
  });

  it("explains a provider that isn't set up, and 404s an unknown one", async () => {
    const response = await browser().get("/auth/oauth/github");
    expect(location(response).toString()).toBe(`${APP_ORIGIN}/auth/?error=provider_unavailable`);
    expect((await browser().get("/auth/oauth/myspace")).statusCode).toBe(404);
  });
});

describe("coming back from the provider", () => {
  it("starts a new account, then finishes it with a date of birth and consent", async () => {
    google.codes.set("new", identity());
    const b = browser();
    const back = await b.signIn("new");
    expect(location(back).toString()).toBe(`${APP_ORIGIN}/auth/continue/?step=finish`);
    expect(await h.db.selectFrom("users").selectAll().execute()).toEqual([]);

    const pending = await b.get("/auth/oauth/pending");
    expect(pending.json()).toEqual({
      provider: "google",
      email: "meera@gmail.com",
      name: "Meera Iyer",
    });

    const finished = await b.post("/auth/oauth/finish", finishDetails);
    expect(finished.statusCode).toBe(201);
    expect(finished.json().user).toMatchObject({
      email: "meera@gmail.com",
      name: "Meera Iyer",
      emailVerified: true,
    });
    expect(b.jar.has("__Host-witness_session")).toBe(true);
    expect(b.jar.has("__Host-witness_pending")).toBe(false);
    const consents = await h.db.selectFrom("consents").selectAll().execute();
    expect(consents.map((c) => c.purpose).sort()).toEqual(["privacy_notice", "terms"]);
    expect(finished.json().user.profile).toMatchObject({ role: "college_student", degree: "bca" });
  });

  it("signs a returning student straight in", async () => {
    google.codes.set("first", identity());
    const first = browser();
    await first.signIn("first");
    await first.post("/auth/oauth/finish", finishDetails);

    google.codes.set("again", identity({ email: "changed@gmail.com" }));
    const b = browser();
    const back = await b.signIn("again");
    // Not onboarded yet, so the questionnaire comes first.
    expect(location(back).toString()).toBe(`${APP_ORIGIN}/start/`);
    const session = await b.get("/auth/session");
    // The same account, matched by the provider's id, not the email it now reports.
    expect(session.json().user.email).toBe("meera@gmail.com");
  });

  it("adds the provider to an existing account with the same verified email, and tells the owner", async () => {
    await signUpAndVerify(h, client(h), { email: "meera@gmail.com" });
    google.codes.set("link", identity());
    const b = browser();
    expect(location(await b.signIn("link")).pathname).toBe("/start/");
    expect(h.mailer.lastTo("meera@gmail.com")?.subject).toBe(
      "Google can now sign you in to Witness",
    );
    // The password still works too.
    expect(
      (await client(h).post("/auth/login", { email: "meera@gmail.com", password: adult.password }))
        .statusCode,
    ).toBe(200);
  });

  it("refuses an email the provider hasn't verified, and stores nothing", async () => {
    google.codes.set("unverified", identity({ emailVerified: false }));
    const back = await browser().signIn("unverified");
    expect(location(back).searchParams.get("error")).toBe("email_unverified");
    expect(await h.db.selectFrom("pending_oauth_signups").selectAll().execute()).toEqual([]);
  });

  it("won't let an unverified provider email take over an existing account", async () => {
    await signUpAndVerify(h, client(h), { email: "meera@gmail.com" });
    google.codes.set("takeover", identity({ subject: "attacker", emailVerified: false }));
    const back = await browser().signIn("takeover");
    expect(location(back).searchParams.get("error")).toBe("email_unverified");
    expect(await h.db.selectFrom("oauth_identities").selectAll().execute()).toEqual([]);
  });

  it("won't swap the provider account already connected to an account", async () => {
    google.codes.set("first", identity());
    const first = browser();
    await first.signIn("first");
    await first.post("/auth/oauth/finish", finishDetails);
    google.codes.set("second", identity({ subject: "google-999" }));
    expect(location(await browser().signIn("second")).searchParams.get("error")).toBe(
      "account_conflict",
    );
  });

  it("refuses suspended accounts", async () => {
    await signUpAndVerify(h, client(h), { email: "meera@gmail.com" });
    await h.db.updateTable("users").set({ status: "suspended" }).execute();
    google.codes.set("s", identity());
    expect(location(await browser().signIn("s")).searchParams.get("error")).toBe(
      "account_suspended",
    );
  });

  it("rejects a return without this browser's state, and each state works once", async () => {
    google.codes.set("code", identity());
    // An attacker's link to the callback, opened in a browser that never started sign-in.
    const victim = browser();
    const forged = await victim.get("/auth/oauth/google/callback?code=code&state=attacker-state");
    expect(location(forged).searchParams.get("error")).toBe("oauth_expired");

    const b = browser();
    const start = await b.get("/auth/oauth/google");
    const state = location(start).searchParams.get("state") ?? "";
    const wrong = await b.get(`/auth/oauth/google/callback?code=code&state=${state}x`);
    expect(location(wrong).searchParams.get("error")).toBe("oauth_expired");
    // The cookie was cleared by that attempt, so even the right state no longer works.
    const replay = await b.get(`/auth/oauth/google/callback?code=code&state=${state}`);
    expect(location(replay).searchParams.get("error")).toBe("oauth_expired");
  });

  it("explains a cancelled or failed sign-in", async () => {
    const b = browser();
    await b.get("/auth/oauth/google");
    const cancelled = await b.get("/auth/oauth/google/callback?error=access_denied");
    expect(location(cancelled).searchParams.get("error")).toBe("oauth_cancelled");

    google.codes.set("broken", new Error("token exchange failed"));
    expect(location(await browser().signIn("broken")).searchParams.get("error")).toBe(
      "oauth_failed",
    );
  });
});

describe("finishing a new account", () => {
  it("stores nothing for a student under 18 and ends the pending sign-up", async () => {
    google.codes.set("minor", identity());
    const b = browser();
    await b.signIn("minor");
    const response = await b.post("/auth/oauth/finish", {
      ...finishDetails,
      dateOfBirth: "2010-01-01",
    });
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("parental_consent_required");
    expect(await h.db.selectFrom("pending_oauth_signups").selectAll().execute()).toEqual([]);
    expect(await h.db.selectFrom("users").selectAll().execute()).toEqual([]);
  });

  it("expires after 30 minutes, and needs the pending cookie", async () => {
    google.codes.set("slow", identity());
    const b = browser();
    await b.signIn("slow");
    h.clock.advance(30 * 60 + 1);
    expect((await b.post("/auth/oauth/finish", finishDetails)).statusCode).toBe(400);
    expect((await browser().post("/auth/oauth/finish", finishDetails)).statusCode).toBe(400);
    expect((await browser().get("/auth/oauth/pending")).statusCode).toBe(404);
  });

  it("asks the same questions as the email sign-up", async () => {
    google.codes.set("q", identity());
    const b = browser();
    await b.signIn("q");
    const response = await b.post("/auth/oauth/finish", {
      dateOfBirth: "2005-03-02",
      termsVersion: accepted.termsVersion,
      privacyVersion: accepted.privacyVersion,
    });
    expect(response.statusCode).toBe(400);
    expect(Object.keys(response.json().error.fields).sort()).toEqual(["acceptTerms", "role"]);
  });

  it("lets the student correct their name", async () => {
    google.codes.set("rename", identity({ name: null, email: "m.iyer@gmail.com" }));
    const b = browser();
    await b.signIn("rename");
    expect((await b.get("/auth/oauth/pending")).json().name).toBe("m.iyer");
    const response = await b.post("/auth/oauth/finish", { ...finishDetails, name: "Meera" });
    expect(response.json().user.name).toBe("Meera");
  });
});
