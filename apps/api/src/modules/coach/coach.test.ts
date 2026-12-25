import type { OnboardingAnswers } from "@witness/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";
import type { ChatMessage, CoachAi } from "./azure.js";
import { changedLines } from "@witness/content";
import { guardTaskReply } from "./service.js";

let h: Harness;
let model: { calls: ChatMessage[][]; answer: string } = { calls: [], answer: "{}" };
const ai: CoachAi = {
  chat: (messages) => {
    model.calls.push(messages);
    return Promise.resolve(model.answer);
  },
  realtime: (session) =>
    Promise.resolve({
      secret: `ek_test_${session.tools.length}`,
      expiresAt: "2026-12-07T06:10:00.000Z",
      callsUrl: "https://ai.example/openai/v1/realtime/calls?webrtcfilter=on",
    }),
};

beforeAll(async () => {
  h = await createHarness({ ai });
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
  h.clock.reset();
  model = { calls: [], answer: "{}" };
});

const answers: OnboardingAnswers = {
  intent: "learn",
  track: "full_stack",
  experience: "copied",
  webLevel: "new",
  goals: ["placement"],
  target: "product",
  style: "code",
  daily: "min_60",
  deadline: "months_6",
  stackMode: "decide",
};

let students = 0;
async function student() {
  const c = client(h);
  students += 1;
  await signUpAndVerify(h, c, { email: `coach${students}@college.edu` });
  await c.post("/me/onboarding/complete", { answers });
  return c;
}

const ask = (
  refId: string,
  question: string,
  files: Record<string, string>,
  extra: Record<string, unknown> = {},
) => ({
  refId,
  question,
  files,
  activeFile: Object.keys(files)[0],
  cursorLine: 1,
  run: null,
  ...extra,
});

describe("Witty", () => {
  it("writes code with the student in lessons, and keeps what it learns", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      text: "Here's a heading.",
      edit: { file: "index.html", content: "<h1>Hi</h1>\n<p>x</p>", summary: "Added a heading" },
      note: "Likes to see examples first.",
    });
    const response = await c.post(
      "/coach/messages",
      ask("html-1-1", "add a heading", { "index.html": "<p>x</p>" }),
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().reply).toMatchObject({
      text: "Here's a heading.",
      edit: { file: "index.html", lines: [1] },
    });
    // The model saw the code, numbered, and the rules for a lesson.
    const system = model.calls[0]?.[0]?.content ?? "";
    expect(system).toContain("1 | <p>x</p>");
    expect(system).toContain("This is a lesson");
    expect((await c.get("/coach/memory")).json().notes).toEqual(["Likes to see examples first."]);
    const messages = (await c.get("/coach/messages?ref=html-1-1")).json().messages;
    expect(messages.map((message: { role: string }) => message.role)).toEqual(["student", "witty"]);

    expect((await c.delete("/coach/memory")).statusCode).toBe(204);
    expect((await c.get("/coach/memory")).json().notes).toEqual([]);
  });

  it("gives hints only in a task until it's submitted, even if the model tries to write", async () => {
    const c = await student();
    for (const id of ["js-1-1", "js-1-2"]) await c.post(`/learn/lessons/${id}/complete`);
    model.answer = JSON.stringify({
      text: "Just write this:\n```js\nfunction area(width, height) {\n  return width * height;\n}\n```",
      edit: {
        file: "script.js",
        content: "function area(width, height) {\n  return width * height;\n}\n",
      },
    });
    const before = (
      await c.post("/coach/messages", ask("js-1-medium", "do it for me", { "script.js": "" }))
    ).json().reply;
    expect(before.edit).toBeNull();
    expect(before.text).not.toContain("width * height");
    expect(model.calls[0]?.[0]?.content).toContain("NOT submitted");

    await c.post("/learn/tasks/js-1-medium/submit", {
      files: { "script.js": "function area() {}" },
    });
    const after = (
      await c.post(
        "/coach/messages",
        ask("js-1-medium", "fix it with me", { "script.js": "function area() {}" }),
      )
    ).json().reply;
    expect(after.edit?.file).toBe("script.js");
  });

  it("answers with its built-in brain when the model fails", async () => {
    const c = await student();
    model.answer = "not json";
    const reply = (
      await c.post("/coach/messages", ask("html-1-1", "what is href?", { "index.html": "" }))
    ).json().reply;
    expect(reply.text).toMatch(/`href`/);
  });

  it("is off during a test", async () => {
    const c = await student();
    const { user } = (await c.get("/auth/session")).json();
    await h.db
      .insertInto("test_sessions")
      .values({
        id: "0190a0a0-0000-7000-8000-000000000001",
        user_id: user.id,
        test_id: "html-test-foundation",
        set_index: 0,
        task_ids: ["html-ft-1"],
        started_at: h.clock.now(),
        deadline_at: new Date(h.clock.now().getTime() + 3_600_000),
      })
      .execute();
    const response = await c.post("/coach/messages", ask("html-1-1", "help", { "index.html": "" }));
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("coach_off");
    expect((await c.post("/coach/voice", { refId: "html-1-1" })).statusCode).toBe(403);
  });

  it("starts voice with a secret whose rules the browser can't change", async () => {
    const c = await student();
    const lesson = (await c.post("/coach/voice", { refId: "html-1-1" })).json().voice;
    expect(lesson).toMatchObject({ available: true, secret: "ek_test_1", mayWrite: true });
    for (const id of ["js-1-1", "js-1-2"]) await c.post(`/learn/lessons/${id}/complete`);
    const task = (await c.post("/coach/voice", { refId: "js-1-medium" })).json().voice;
    expect(task).toMatchObject({ available: true, secret: "ek_test_0", mayWrite: false });
  });

  it("goes on with its built-in brain when a student has used the day's share", async () => {
    const c = await student();
    const { config } = h.app.deps;
    const before = { calls: config.AI_DAILY_CALLS, voice: config.AI_DAILY_VOICE };
    Object.assign(config, { AI_DAILY_CALLS: 1, AI_DAILY_VOICE: 1 });
    try {
      model.answer = '{"text":"From the model."}';
      const question = ask("html-1-1", "What is a tag?", { "index.html": "" });
      const first = (await c.post("/coach/messages", question)).json().reply;
      const second = await c.post("/coach/messages", question);
      expect(first.text).toContain("From the model.");
      expect(second.statusCode).toBe(200);
      expect(second.json().reply.text).not.toContain("From the model.");
      expect(model.calls).toHaveLength(1);

      const voice = async () => (await c.post("/coach/voice", { refId: "html-1-1" })).json().voice;
      expect(await voice()).toMatchObject({ available: true });
      expect(await voice()).toEqual({ available: false });

      h.clock.advance(24 * 60 * 60 + 1);
      const tomorrow = await c.post("/coach/messages", question);
      expect(tomorrow.json().reply.text).toContain("From the model.");
    } finally {
      Object.assign(config, { AI_DAILY_CALLS: before.calls, AI_DAILY_VOICE: before.voice });
    }
  });

  it("refuses unknown places and bad input", async () => {
    const c = await student();
    expect(
      (await c.post("/coach/messages", ask("nope-1", "hi", { "index.html": "" }))).statusCode,
    ).toBe(404);
    expect(
      (await c.post("/coach/messages", ask("html-1-1", "hi", { "x.exe": "" }))).statusCode,
    ).toBe(400);
    expect(
      (await c.post("/coach/messages", ask("html-1-1", "", { "index.html": "" }))).statusCode,
    ).toBe(400);
  });
});

describe("Witty's guard and edits", () => {
  it("removes code blocks and anything quoting the answer from task replies", () => {
    const solution = { "script.js": "function isEven(n) {\n  return n % 2 === 0;\n}\n" };
    expect(guardTaskReply("Try this: ```js\nreturn n % 2 === 0;\n``` and see.", solution)).toBe(
      "Try this:  and see.",
    );
    expect(guardTaskReply("Just type return n % 2 === 0; and you're done", solution)).toMatch(
      /can't show you the answer/,
    );
    expect(guardTaskReply("What does % give you?", solution)).toBe("What does % give you?");
  });

  it("finds the lines an edit changed", () => {
    expect(changedLines("a\nb\nc", "a\nB\nc")).toEqual([2]);
    expect(changedLines("a\nc", "a\nb1\nb2\nc")).toEqual([2, 3]);
    expect(changedLines("a\nb", "a\nb")).toEqual([]);
  });
});

describe("Witty in a repo round", () => {
  const files = { "README.md": "# ShopKart", "services/pricing.js": "module.exports = {};" };

  it("drafts a change in Agent mode, under the round's rules", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      text: "Added discountFor. Check the rounding.",
      edit: {
        file: "services/pricing.js",
        content: "module.exports = { discountFor };",
        summary: "Coupons",
      },
      note: null,
    });
    const response = await c.post(
      "/coach/messages",
      ask("r-shopkart-coupons", "Draft the coupon rule", files, { assist: "agent" }),
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().reply.edit).toMatchObject({ file: "services/pricing.js", lines: [1] });
    const system = model.calls[0]?.[0]?.content ?? "";
    expect(system).toContain("AGENT mode");
    expect(system).toContain("ShopKart");
  });

  it("never edits in Ask or Plan mode, even if the model tries", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      text: "Here's the plan.",
      edit: { file: "services/pricing.js", content: "x", summary: "x" },
      note: null,
    });
    const response = await c.post(
      "/coach/messages",
      ask("r-shopkart-coupons", "Plan it", files, { assist: "plan" }),
    );
    expect(response.json().reply.edit).toBeNull();
    expect(model.calls[0]?.[0]?.content).toContain("PLAN mode");
  });

  it("plans step by step without AI", async () => {
    const offline = await createHarness();
    try {
      const c = client(offline);
      await signUpAndVerify(offline, c, { email: "repo-offline@college.edu" });
      await c.post("/me/onboarding/complete", { answers });
      const first = await c.post(
        "/coach/messages",
        ask("r-libraryhub-fines", "Plan it", files, { assist: "plan" }),
      );
      expect(first.json().reply.text).toMatch(/^Step 1 of 5: Reproduce each bug/);
      const second = await c.post(
        "/coach/messages",
        ask("r-libraryhub-fines", "Next", files, { assist: "plan" }),
      );
      expect(second.json().reply.text).toMatch(/^Step 2 of 5/);
      const agent = await c.post(
        "/coach/messages",
        ask("r-libraryhub-fines", "Do it", files, { assist: "agent" }),
      );
      expect(agent.json().reply).toMatchObject({ edit: null });
      expect(agent.json().reply.text).toContain("isn't connected");
    } finally {
      await offline.close();
    }
  });

  it("refuses an unknown mode", async () => {
    const c = await student();
    const response = await c.post(
      "/coach/messages",
      ask("r-shopkart-coupons", "Hi", files, { assist: "autopilot" }),
    );
    expect(response.statusCode).toBe(400);
  });
});

describe("Witty watching the code", () => {
  const watchBody = (code: string, extra: Record<string, unknown> = {}) => ({
    refId: "js-2-medium",
    files: { "script.js": code },
    activeFile: "script.js",
    cursorLine: 2,
    run: null,
    signal: "idle",
    idleSeconds: 60,
    ...extra,
  });

  it("judges a single line with the model, and never hands over code before submitting", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      speak: true,
      verdict: "on-track",
      line: 2,
      text: "Line 2 is right: best starts as a. Next, compare b with best.",
    });
    const res = await c.post(
      "/coach/watch",
      watchBody("function largest(a, b, c) {\n  let best = a;\n}"),
    );
    expect(res.statusCode).toBe(200);
    expect(res.json().watch).toMatchObject({ speak: true, verdict: "on-track", line: 2 });
    // The model saw the code, with line numbers, and the built-in checker's finding.
    const prompt = JSON.stringify(model.calls[0]);
    expect(prompt).toContain("2 |   let best = a;");
    expect(prompt).toContain("built-in checker");

    // A reply that quotes code is cut back to a hint.
    model.answer = JSON.stringify({
      speak: true,
      verdict: "mistake",
      line: 2,
      text: "```js\nreturn Math.max(a, b, c);\n```",
    });
    const guarded = (
      await c.post("/coach/watch", watchBody("function largest(a, b, c) {\n  x\n}"))
    ).json().watch;
    expect(guarded.text).not.toContain("Math.max");
  });

  it("falls back to the built-in checker when the model fails", async () => {
    const c = await student();
    model.answer = "not json";
    const res = await c.post(
      "/coach/watch",
      watchBody("function biggest(a, b, c) {\n  return a;\n}", { signal: "check" }),
    );
    expect(res.json().watch).toMatchObject({ speak: true, verdict: "mistake" });
    expect(res.json().watch.text).toContain("largest");
  });

  it("is off during a test", async () => {
    const c = await student();
    await c.post("/learn/tests/oa-microsoft-sde/start");
    const res = await c.post("/coach/watch", watchBody("x"));
    expect(res.statusCode).toBe(403);
  });
});

describe("Witty interviewing", () => {
  const turn = (extra: Record<string, unknown> = {}) => ({
    kind: "technical",
    round: "Microsoft: Coding interview 1",
    question: "How would you find two numbers that add up to a target?",
    answer: "Sort the array and use two pointers, which is O(n log n).",
    followUp: false,
    history: [],
    ...extra,
  });

  it("judges the answer and adapts its follow-up to what was said", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      verdict: "partly",
      why: "Two pointers work, but sorting loses the original positions the question asks for.",
      followUp: "You sorted the array. How do you return the original indices?",
      coach: "Check the output format before choosing an approach.",
    });
    const res = await c.post("/coach/interview/turn", turn({ code: "function twoSum(n, t) {}" }));
    expect(res.json().turn).toMatchObject({
      verdict: "partly",
      followUp: expect.stringMatching(/original indices/),
    });
    expect(JSON.stringify(model.calls[0])).toContain("function twoSum");
  });

  it("asks no further follow-up after a follow-up, and works without a model's help", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      verdict: "right",
      why: "Yes.",
      followUp: "And then?",
      coach: "Good.",
    });
    expect(
      (await c.post("/coach/interview/turn", turn({ followUp: true }))).json().turn.followUp,
    ).toBeNull();
    model.answer = "{}";
    const fallback = (await c.post("/coach/interview/turn", turn({ answer: "loop" }))).json().turn;
    expect(fallback).toMatchObject({ verdict: null, followUp: expect.stringMatching(/say more/) });
  });

  it("writes the report on the fixed rubric, with the model's scores and evidence", async () => {
    const c = await student();
    model.answer = JSON.stringify({
      rubric: [
        { name: "Problem solving", score: 4, evidence: "use a hash map", tip: "Name edge cases." },
        { name: "Communication", score: 3, evidence: null, tip: "Lead with the point." },
        { name: "Depth", score: 4, evidence: "O(n)", tip: "Mention memory." },
        { name: "Judgment", score: 2, evidence: null, tip: "Say what each choice costs." },
      ],
      summary: "Strong start; weigh trade-offs next.",
    });
    const report = (
      await c.post("/coach/interview/report", {
        kind: "technical",
        round: "Microsoft: Coding interview 1",
        turns: [
          { question: "q", answer: "I'd use a hash map for O(n).", verdict: "right" },
          { question: "q2", answer: "Then check empty input.", verdict: "partly" },
        ],
      })
    ).json().report;
    expect(report.rubric.map((line: { score: number }) => line.score)).toEqual([4, 3, 4, 2]);
    expect(report.summary).toMatch(/trade-offs/);
    expect(report.correctness).toEqual({ right: 1, partly: 1, wrong: 0 });
    expect(report.overall).toBe(Math.round(((13 - 4) / 16) * 100));
  });

  it("needs a signed-in student", async () => {
    const res = await client(h).post("/coach/interview/turn", turn());
    expect(res.statusCode).toBe(401);
  });
});
