import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { newId } from "../../lib/ids.js";
import { adult, client, linkToken, sessionCookie, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  // Each test starts clean: no accounts, sign-ups, limits or emails.
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("pending_signups").execute();
  await h.db.deleteFrom("rate_limits").execute();
  h.mailer.sent.length = 0;
  h.clock.reset();
});

describe("sign-up", () => {
  it("creates nothing until the email is confirmed, then signs the student in", async () => {
    const c = client(h);
    const started = await c.post("/auth/signup", adult);
    expect(started.statusCode).toBe(202);
    expect(started.json()).toEqual({ status: "verify_email" });
    expect(await h.db.selectFrom("users").selectAll().execute()).toEqual([]);
    expect(h.mailer.lastTo(adult.email)?.subject).toBe("Confirm your email for Witness");

    const verified = await c.post("/auth/signup/verify", { token: linkToken(h, adult.email) });
    expect(verified.statusCode).toBe(201);
    expect(verified.json().user).toMatchObject({
      email: adult.email,
      name: adult.name,
      status: "active",
      emailVerified: true,
    });
    // The date of birth is never sent back.
    expect(verified.body).not.toContain(adult.dateOfBirth);

    const session = await c.get("/auth/session");
    expect(session.json().user.email).toBe(adult.email);
    expect(await h.db.selectFrom("pending_signups").selectAll().execute()).toEqual([]);
  });

  it("sets a hardened session cookie", async () => {
    const c = client(h);
    await c.post("/auth/signup", adult);
    const verified = await c.post("/auth/signup/verify", { token: linkToken(h, adult.email) });
    const cookie = sessionCookie(verified);
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax", path: "/" });
    expect(cookie?.domain).toBeUndefined();
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // Only the hash is stored.
    const stored = await h.db.selectFrom("sessions").select("token_hash").executeTakeFirstOrThrow();
    expect(stored.token_hash.toString("base64url")).not.toBe(cookie?.value);
  });

  it("records consent to the notice version the student accepted", async () => {
    const user = await signUpAndVerify(h, client(h));
    const consent = await h.db
      .selectFrom("consents")
      .selectAll()
      .where("user_id", "=", user.id)
      .executeTakeFirstOrThrow();
    expect(consent).toMatchObject({
      purpose: "account",
      notice_version: "2026-12-01",
      given_by: "self",
      withdrawn_at: null,
    });
  });

  it("uses each link once, and not after a day", async () => {
    const c = client(h);
    await c.post("/auth/signup", adult);
    const token = linkToken(h, adult.email);
    expect((await c.post("/auth/signup/verify", { token })).statusCode).toBe(201);
    const again = await c.post("/auth/signup/verify", { token });
    expect(again.statusCode).toBe(400);
    expect(again.json().error.code).toBe("invalid_link");

    await h.db.deleteFrom("users").execute();
    await c.post("/auth/signup", { ...adult, email: "late@college.edu" });
    h.clock.advance(24 * 60 * 60 + 1);
    const late = await c.post("/auth/signup/verify", { token: linkToken(h, "late@college.edu") });
    expect(late.statusCode).toBe(400);
  });

  it("answers the same for an email that already has an account, and tells its owner", async () => {
    await signUpAndVerify(h, client(h));
    h.mailer.sent.length = 0;
    const again = await client(h).post("/auth/signup", { ...adult, password: "another-2026" });
    expect(again.statusCode).toBe(202);
    expect(again.json()).toEqual({ status: "verify_email" });
    expect(h.mailer.lastTo(adult.email)?.subject).toBe("You already have a Witness account");
    expect(await h.db.selectFrom("pending_signups").selectAll().execute()).toEqual([]);
  });

  it("can't be pre-hijacked: someone else's sign-up with your email never sets your password", async () => {
    const attacker = client(h);
    await attacker.post("/auth/signup", { ...adult, password: "attacker-2026" });
    const attackersLink = linkToken(h, adult.email);

    const owner = client(h);
    await owner.post("/auth/signup", adult);
    expect(
      (await owner.post("/auth/signup/verify", { token: linkToken(h, adult.email) })).statusCode,
    ).toBe(201);

    // The owner's own password works; the attacker's doesn't, and the attacker's link is void.
    expect(
      (await client(h).post("/auth/login", { email: adult.email, password: adult.password }))
        .statusCode,
    ).toBe(200);
    expect(
      (await client(h).post("/auth/login", { email: adult.email, password: "attacker-2026" }))
        .statusCode,
    ).toBe(401);
    expect((await attacker.post("/auth/signup/verify", { token: attackersLink })).statusCode).toBe(
      400,
    );
  });

  it("clears every pending sign-up for an email once one link is opened, even if it's refused", async () => {
    const c = client(h);
    await c.post("/auth/signup", adult);
    const first = linkToken(h, adult.email);
    await c.post("/auth/signup", adult);
    const second = linkToken(h, adult.email);
    expect((await c.post("/auth/signup/verify", { token: second })).statusCode).toBe(201);
    expect(await h.db.selectFrom("pending_signups").selectAll().execute()).toEqual([]);
    expect((await c.post("/auth/signup/verify", { token: first })).statusCode).toBe(400);
  });

  it("refuses a link whose email got an account another way meanwhile, and still clears it", async () => {
    const c = client(h);
    await c.post("/auth/signup", adult);
    const token = linkToken(h, adult.email);
    // Meanwhile the student signed up with Google using the same email.
    await h.db
      .insertInto("users")
      .values({ id: newId(), email: adult.email, display_name: "Priya", status: "active" })
      .execute();
    const response = await c.post("/auth/signup/verify", { token });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("account_exists");
    expect(await h.db.selectFrom("pending_signups").selectAll().execute()).toEqual([]);
  });

  it("explains each problem with the details", async () => {
    const response = await client(h).post("/auth/signup", {
      name: "  ",
      email: "not-an-email",
      password: "short",
      dateOfBirth: "2004-02-30",
      noticeVersion: "2026-12-01",
    });
    expect(response.statusCode).toBe(400);
    expect(Object.keys(response.json().error.fields).sort()).toEqual([
      "dateOfBirth",
      "email",
      "name",
      "password",
    ]);
  });

  it("normalises the email and the name", async () => {
    await client(h).post("/auth/signup", {
      ...adult,
      email: "  Priya@College.EDU ",
      name: "  Priya​   Sharma ",
    });
    const pending = await h.db.selectFrom("pending_signups").selectAll().executeTakeFirstOrThrow();
    expect(pending.email).toBe("priya@college.edu");
    expect(pending.display_name).toBe("Priya Sharma");
  });

  it("asks for a reload when the privacy notice has changed", async () => {
    const response = await client(h).post("/auth/signup", {
      ...adult,
      noticeVersion: "2025-01-01",
    });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("notice_outdated");
  });

  it("stores nothing about a student under 18 before a parent consents", async () => {
    // 7 December 2026 in the test clock: born 8 December 2008 is 17.
    const minor = await client(h).post("/auth/signup", { ...adult, dateOfBirth: "2008-12-08" });
    expect(minor.statusCode).toBe(403);
    expect(minor.json().error.code).toBe("parental_consent_required");
    expect(await h.db.selectFrom("pending_signups").selectAll().execute()).toEqual([]);
    expect(h.mailer.sent).toEqual([]);

    const child = await client(h).post("/auth/signup", { ...adult, dateOfBirth: "2016-01-01" });
    expect(child.json().error.code).toBe("too_young");

    const eighteenToday = await client(h).post("/auth/signup", {
      ...adult,
      dateOfBirth: "2008-12-07",
    });
    expect(eighteenToday.statusCode).toBe(202);
  });

  it("escapes names in emails, so they can't inject links or markup", async () => {
    await client(h).post("/auth/signup", {
      ...adult,
      name: '<a href="https://evil.example">Click</a>',
    });
    const email = h.mailer.lastTo(adult.email);
    expect(email?.html).not.toContain('<a href="https://evil.example">');
    expect(email?.html).toContain("&#60;a href=&#34;https://evil.example&#34;&#62;");
  });

  it("limits sign-ups per email", async () => {
    const c = client(h);
    for (let i = 0; i < 5; i += 1)
      expect((await c.post("/auth/signup", adult)).statusCode).toBe(202);
    const blocked = await c.post("/auth/signup", adult);
    expect(blocked.statusCode).toBe(429);
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
    h.clock.advance(60 * 60 + 1);
    expect((await c.post("/auth/signup", adult)).statusCode).toBe(202);
  });

  it("marks account responses as never to be cached", async () => {
    const response = await client(h).post("/auth/signup", adult);
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("breached passwords", () => {
  it("are refused, with the reason on the password field", async () => {
    const strict = await createHarness({ breachCheck: () => Promise.resolve(true) });
    try {
      const response = await client(strict).post("/auth/signup", adult);
      expect(response.statusCode).toBe(400);
      expect(response.json().error).toMatchObject({
        code: "breached_password",
        fields: { password: expect.any(String) },
      });
    } finally {
      await strict.close();
    }
  });
});
