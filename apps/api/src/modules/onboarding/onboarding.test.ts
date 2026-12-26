import { buildPlan, ONBOARDING_VERSION, type OnboardingAnswers } from "@witness/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHarness, type Harness } from "../../test/harness.js";
import { adult, client, signUpAndVerify } from "../../test/client.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
  h.mailer.sent.length = 0;
  h.clock.reset();
});

const complete: OnboardingAnswers = {
  intent: "learn",
  track: "full_stack",
  experience: "copied",
  webLevel: "new",
  goals: ["placement"],
  target: "service",
  style: "code",
  daily: "min_60",
  deadline: "months_6",
  stackMode: "decide",
};

async function collegeStudent() {
  const c = client(h);
  await signUpAndVerify(h, c);
  return c;
}

describe("the questionnaire", () => {
  it("starts empty and marks a new student as not onboarded", async () => {
    const c = await collegeStudent();
    const state = await c.get("/me/onboarding");
    expect(state.statusCode).toBe(200);
    expect(state.json().onboarding).toEqual({
      available: true,
      answers: {},
      completedAt: null,
      plan: null,
    });
    expect((await c.get("/auth/session")).json().user.onboarded).toBe(false);
  });

  it("saves answers as the student goes, so they can pick up anywhere", async () => {
    const c = await collegeStudent();
    const saved = await c.put("/me/onboarding", {
      answers: { intent: "learn", track: "full_stack", experience: "basics" },
    });
    expect(saved.statusCode).toBe(200);
    const elsewhere = await c.get("/me/onboarding");
    expect(elsewhere.json().onboarding.answers).toEqual({
      intent: "learn",
      track: "full_stack",
      experience: "basics",
    });
    const row = await h.db.selectFrom("onboarding").selectAll().executeTakeFirstOrThrow();
    expect(row.version).toBe(ONBOARDING_VERSION);
    expect(row.completed_at).toBeNull();
  });

  it("refuses answers that aren't options, and options not open yet", async () => {
    const c = await collegeStudent();
    const put = (answers: unknown) => c.put("/me/onboarding", { answers });
    const madeUp = await put({ experience: "wizard" });
    expect(madeUp.statusCode).toBe(400);
    expect(madeUp.json().error.fields).toEqual({ experience: expect.any(String) });
    expect((await put({ track: "hft" })).json().error.fields).toEqual({
      track: expect.any(String),
    });
    expect((await put({ goals: ["placement", "internship", "freelance"] })).statusCode).toBe(400);
    expect((await put("everything")).statusCode).toBe(400);
  });

  it("completes with every answer, returns the plan, and sends the student in from then on", async () => {
    const c = await collegeStudent();
    const incomplete = await c.post("/me/onboarding/complete", {
      answers: { ...complete, deadline: undefined },
    });
    expect(incomplete.statusCode).toBe(400);
    expect(incomplete.json().error.fields).toEqual({ deadline: "Choose when you want to finish." });

    const done = await c.post("/me/onboarding/complete", { answers: complete });
    expect(done.statusCode).toBe(200);
    expect(done.json().plan).toEqual(buildPlan(complete));
    expect(done.json().plan.stack).toEqual({
      frontend: "angular",
      backend: "spring_boot",
      database: "mysql",
    });

    const state = (await c.get("/me/onboarding")).json().onboarding;
    expect(state.completedAt).toEqual(expect.any(String));
    expect(state.plan.firstLesson).toBe("HTML, lecture 1: your first web page");

    // The next log-in goes straight in, not to the questionnaire.
    const login = await client(h).post("/auth/login", {
      email: adult.email,
      password: adult.password,
    });
    expect(login.json()).toMatchObject({ redirect: "/dashboard/", user: { onboarded: true } });
    const events = await h.db.selectFrom("audit_events").select("event").execute();
    expect(events.map((e) => e.event)).toContain("onboarding_completed");
  });

  it("keeps a finished plan until the student finishes again", async () => {
    const c = await collegeStudent();
    await c.post("/me/onboarding/complete", { answers: complete });

    // A half-changed draft can't replace the plan.
    const draft = await c.put("/me/onboarding", { answers: { intent: "learn" } });
    expect(draft.statusCode).toBe(409);
    expect(draft.json().error.code).toBe("onboarding_completed");
    expect((await c.get("/me/onboarding")).json().onboarding.plan).toEqual(buildPlan(complete));

    // Finishing again does.
    const faster = { ...complete, daily: "min_120" } as const;
    expect((await c.post("/me/onboarding/complete", { answers: faster })).statusCode).toBe(200);
    const state = (await c.get("/me/onboarding")).json().onboarding;
    expect(state.answers.daily).toBe("min_120");
    expect(state.plan).toEqual(buildPlan(faster));
  });

  it("sends a new student to the questionnaire after confirming their email and after log-in", async () => {
    const c = client(h);
    await c.post("/auth/signup", adult);
    const token = /#token=([\w-]{43})/.exec(h.mailer.lastTo(adult.email)?.text ?? "")?.[1];
    const verified = await c.post("/auth/signup/verify", { token });
    expect(verified.json().redirect).toBe("/start/");
    const login = await client(h).post("/auth/login", {
      email: adult.email,
      password: adult.password,
    });
    expect(login.json().redirect).toBe("/start/");
  });

  it("takes a student who planned another track back to that track", async () => {
    const c = client(h);
    await c.post("/auth/signup", adult);
    const token = /#token=([\w-]{43})/.exec(h.mailer.lastTo(adult.email)?.text ?? "")?.[1];
    await c.post("/auth/signup/verify", { token });
    const user = await h.db.selectFrom("users").select("id").executeTakeFirstOrThrow();
    const row = { user_id: user.id, answers: "{}", version: 1, completed_at: new Date() };
    await h.db
      .insertInto("desk_plans")
      .values({ ...row, track: "hft" })
      .execute();
    const login = await client(h).post("/auth/login", {
      email: adult.email,
      password: adult.password,
    });
    expect(login.json().redirect).toBe("/hft/");

    // Full stack too, planned later but opened last on HFT: the log-in goes where they left off.
    const c2 = client(h);
    await c2.post("/auth/login", { email: adult.email, password: adult.password });
    await c2.post("/me/onboarding/complete", { answers: complete });
    expect((await c2.get("/auth/home")).json()).toEqual({ redirect: "/dashboard/" });
    const keep = (track: string, base: number) =>
      c2.put("/learn/notebook/ai-view", { value: track, base });
    const saved = await keep("hft", 0);
    expect(saved.statusCode).toBe(200);
    expect((await c2.get("/auth/home")).json()).toEqual({ redirect: "/hft/" });

    // A track that was opened but never set up is no home.
    await keep("dsa", saved.json().rev);
    expect((await c2.get("/auth/home")).json()).toEqual({ redirect: "/dashboard/" });
    expect((await client(h).get("/auth/home")).json()).toEqual({ redirect: null });
  });

  it("is for college students for now; others are told it's coming", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, {
      role: "school_student",
      degree: undefined,
      schoolClass: "class_12",
    });
    expect((await c.get("/me/onboarding")).json().onboarding.available).toBe(false);
    const save = await c.post("/me/onboarding/complete", { answers: complete });
    expect(save.statusCode).toBe(403);
    expect(save.json().error.code).toBe("onboarding_unavailable");
  });

  it("needs a session, and a change must come from the website", async () => {
    expect((await client(h).get("/me/onboarding")).statusCode).toBe(401);
    const c = await collegeStudent();
    const forged = await h.app.inject({
      method: "PUT",
      url: "/me/onboarding",
      headers: { origin: "https://evil.example", cookie: `__Host-witness_session=${c.cookie}` },
      payload: { answers: {} },
    });
    expect(forged.statusCode).toBe(403);
  });

  it("sets aside answers from an older version of the questions", async () => {
    const c = await collegeStudent();
    await c.post("/me/onboarding/complete", { answers: complete });
    await h.db
      .updateTable("onboarding")
      .set({ version: ONBOARDING_VERSION - 1 })
      .execute();
    const state = (await c.get("/me/onboarding")).json().onboarding;
    expect(state).toMatchObject({ answers: {}, completedAt: null, plan: null });
    // They're sent back to answer the new questions, and can save a new draft.
    expect((await c.get("/auth/session")).json().user.onboarded).toBe(false);
    expect((await c.put("/me/onboarding", { answers: { intent: "learn" } })).statusCode).toBe(200);
    const row = await h.db.selectFrom("onboarding").selectAll().executeTakeFirstOrThrow();
    expect(row).toMatchObject({ version: ONBOARDING_VERSION, completed_at: null });
  });

  it("is deleted with the account", async () => {
    const c = await collegeStudent();
    await c.post("/me/onboarding/complete", { answers: complete });
    await h.db.deleteFrom("users").execute();
    expect(await h.db.selectFrom("onboarding").selectAll().execute()).toEqual([]);
  });
});
