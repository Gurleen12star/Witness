import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPasswordHasher } from "../../lib/passwords.js";
import { APP_ORIGIN, createHarness, type Harness } from "../../test/harness.js";
import { adult, client, COOKIE, linkToken, signUpAndVerify } from "../../test/client.js";
import { LIMITS } from "./service.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
  await h.db.deleteFrom("audit_events").execute();
  h.mailer.sent.length = 0;
  h.clock.reset();
  await signUpAndVerify(h, client(h));
});

const logIn = (c = client(h), password = adult.password, email = adult.email) =>
  c.post("/auth/login", { email, password });

describe("log in", () => {
  it("signs in with the right password and records it", async () => {
    const response = await logIn();
    expect(response.statusCode).toBe(200);
    expect(response.json().user.email).toBe(adult.email);
    const events = await h.db.selectFrom("audit_events").select("event").execute();
    expect(events.map((e) => e.event)).toContain("login_succeeded");
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const wrong = await logIn(client(h), "wrong-password-1");
    const unknown = await logIn(client(h), adult.password, "nobody@college.edu");
    expect(wrong.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(wrong.json()).toEqual(unknown.json());
  });

  it("accepts the email in any case", async () => {
    expect((await logIn(client(h), adult.password, "PRIYA@College.edu")).statusCode).toBe(200);
  });

  it("refuses suspended accounts", async () => {
    await h.db.updateTable("users").set({ status: "suspended" }).execute();
    const response = await logIn();
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("account_suspended");
  });

  it("slows down guessing on one account, and resets after a success", async () => {
    for (let i = 0; i < LIMITS.loginPerEmail.max - 1; i += 1)
      await logIn(client(h), "wrong-password-1");
    expect((await logIn()).statusCode).toBe(200);
    for (let i = 0; i < LIMITS.loginPerEmail.max; i += 1)
      await logIn(client(h), "wrong-password-1");
    const blocked = await logIn();
    expect(blocked.statusCode).toBe(429);
    expect(blocked.headers["retry-after"]).toBeDefined();
  });

  it("upgrades a password hashed with older settings on the next log-in", async () => {
    const old = await createPasswordHasher({ memoryCost: 512, timeCost: 1, parallelism: 1 }).hash(
      adult.password,
    );
    await h.db.updateTable("password_credentials").set({ hash: old }).execute();
    expect((await logIn()).statusCode).toBe(200);
    const { hash } = await h.db
      .selectFrom("password_credentials")
      .select("hash")
      .executeTakeFirstOrThrow();
    expect(hash).not.toBe(old);
    expect(hash).toMatch(/m=1024,t=1,p=1/);
  });

  it("refuses a log-in posted from another website", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { origin: "https://evil.example" },
      payload: { email: adult.email, password: adult.password },
    });
    expect(response.statusCode).toBe(403);
  });
});

describe("sessions", () => {
  it("knows who is signed in, and nobody without a valid cookie", async () => {
    const c = client(h);
    await logIn(c);
    expect((await c.get("/auth/session")).statusCode).toBe(200);
    expect((await client(h).get("/auth/session")).statusCode).toBe(401);

    const forged = client(h);
    forged.cookie = "A".repeat(43);
    const response = await forged.get("/auth/session");
    expect(response.statusCode).toBe(401);
    // A dead cookie is cleared, so the browser stops sending it.
    expect(response.cookies.find((cookie) => cookie.name === COOKIE)?.value).toBe("");
  });

  it("ends after a week unused, or after 30 days however active", async () => {
    const idle = client(h);
    await logIn(idle);
    h.clock.advance(7 * 24 * 60 * 60 + 1);
    expect((await idle.get("/auth/session")).statusCode).toBe(401);

    const active = client(h);
    await logIn(active);
    // Used every 6 days: still signed in on day 29, out at the end of day 30.
    for (const days of [6, 6, 6, 6, 5]) {
      h.clock.advance(days * 24 * 60 * 60);
      expect((await active.get("/auth/session")).statusCode).toBe(200);
    }
    h.clock.advance(24 * 60 * 60 + 1);
    expect((await active.get("/auth/session")).statusCode).toBe(401);
  });

  it("logs out this device, and the cookie stops working", async () => {
    const c = client(h);
    await logIn(c);
    const token = c.cookie;
    expect((await c.post("/auth/logout")).statusCode).toBe(204);
    const replay = client(h);
    replay.cookie = token;
    expect((await replay.get("/auth/session")).statusCode).toBe(401);
  });

  it("logs out every device at once", async () => {
    const phone = client(h);
    const laptop = client(h);
    await logIn(phone);
    await logIn(laptop);
    expect((await laptop.post("/auth/logout/all")).statusCode).toBe(204);
    expect((await phone.get("/auth/session")).statusCode).toBe(401);
  });

  it("lists devices and removes one, but never another student's", async () => {
    const phone = client(h);
    const laptop = client(h);
    await logIn(phone);
    await logIn(laptop);
    const { sessions } = (await laptop.get("/auth/sessions")).json();
    expect(sessions.filter((s: { current: boolean }) => s.current)).toHaveLength(1);
    const other = sessions.find((s: { current: boolean }) => !s.current);

    const stranger = client(h);
    await signUpAndVerify(h, stranger, { email: "ravi@college.edu" });
    expect((await stranger.delete(`/auth/sessions/${other.id}`)).statusCode).toBe(404);
    expect((await stranger.delete("/auth/sessions/not-a-uuid")).statusCode).toBe(404);

    expect((await laptop.delete(`/auth/sessions/${other.id}`)).statusCode).toBe(204);
    // Several sessions were created while signing up; the phone's is one of them.
    expect((await laptop.get("/auth/session")).statusCode).toBe(200);
  });
});

describe("forgotten password", () => {
  it("answers the same whether or not the email has an account", async () => {
    const known = await client(h).post("/auth/password/forgot", { email: adult.email });
    const unknown = await client(h).post("/auth/password/forgot", { email: "nobody@college.edu" });
    expect(known.statusCode).toBe(202);
    expect(unknown.json()).toEqual(known.json());
    expect(h.mailer.lastTo("nobody@college.edu")).toBeUndefined();
    expect(h.mailer.lastTo(adult.email)?.subject).toBe("Reset your Witness password");
  });

  it("sets a new password, logs out every other device, and warns the owner", async () => {
    const elsewhere = client(h);
    await logIn(elsewhere);
    await client(h).post("/auth/password/forgot", { email: adult.email });

    const c = client(h);
    const reset = await c.post("/auth/password/reset", {
      token: linkToken(h, adult.email),
      password: "fresh-start-2027",
    });
    expect(reset.statusCode).toBe(200);
    expect((await c.get("/auth/session")).statusCode).toBe(200);
    expect((await elsewhere.get("/auth/session")).statusCode).toBe(401);
    expect((await logIn(client(h))).statusCode).toBe(401);
    expect((await logIn(client(h), "fresh-start-2027")).statusCode).toBe(200);
    expect(h.mailer.lastTo(adult.email)?.subject).toBe("Your Witness password was changed");
  });

  it("uses each link once, within an hour, and only the latest", async () => {
    await client(h).post("/auth/password/forgot", { email: adult.email });
    const first = linkToken(h, adult.email);
    await client(h).post("/auth/password/forgot", { email: adult.email });
    const second = linkToken(h, adult.email);
    expect(
      (await client(h).post("/auth/password/reset", { token: first, password: "fresh-start-2027" }))
        .statusCode,
    ).toBe(400);
    expect(
      (
        await client(h).post("/auth/password/reset", {
          token: second,
          password: "fresh-start-2027",
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (await client(h).post("/auth/password/reset", { token: second, password: "again-2027-x" }))
        .statusCode,
    ).toBe(400);

    await client(h)
      .post("/auth/password/forgot", { email: adult.email })
      .catch(() => undefined);
    await h.db.deleteFrom("rate_limits").execute();
    await client(h).post("/auth/password/forgot", { email: adult.email });
    h.clock.advance(60 * 60 + 1);
    const late = await client(h).post("/auth/password/reset", {
      token: linkToken(h, adult.email),
      password: "fresh-start-2028",
    });
    expect(late.statusCode).toBe(400);
  });

  it("keeps the link usable when the new password is rejected", async () => {
    await client(h).post("/auth/password/forgot", { email: adult.email });
    const token = linkToken(h, adult.email);
    expect(
      (await client(h).post("/auth/password/reset", { token, password: "short" })).statusCode,
    ).toBe(400);
    expect(
      (await client(h).post("/auth/password/reset", { token, password: "fresh-start-2027" }))
        .statusCode,
    ).toBe(200);
  });
});

describe("changing the password", () => {
  it("needs the current password and logs out other devices only", async () => {
    const phone = client(h);
    const laptop = client(h);
    await logIn(phone);
    await logIn(laptop);

    const wrong = await laptop.post("/auth/password/change", {
      currentPassword: "nope-2026",
      newPassword: "fresh-start-2027",
    });
    expect(wrong.statusCode).toBe(401);
    expect(wrong.json().error.fields.currentPassword).toBeDefined();

    const changed = await laptop.post("/auth/password/change", {
      currentPassword: adult.password,
      newPassword: "fresh-start-2027",
    });
    expect(changed.statusCode).toBe(204);
    expect((await laptop.get("/auth/session")).statusCode).toBe(200);
    expect((await phone.get("/auth/session")).statusCode).toBe(401);
  });

  it("needs a session", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/auth/password/change",
      headers: { origin: APP_ORIGIN },
      payload: { currentPassword: "x", newPassword: "fresh-start-2027" },
    });
    expect(response.statusCode).toBe(401);
  });
});
