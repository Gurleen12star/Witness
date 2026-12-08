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

  it("refuses unknown places and bad input", async () => {
    const c = await student();
    expect(
      (await c.post("/coach/messages", ask("nope-1", "hi", { "index.html": "" }))).statusCode,
    ).toBe(404);
    expect(
      (await c.post("/coach/messages", ask("html-1-1", "hi", { "x.sh": "" }))).statusCode,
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
