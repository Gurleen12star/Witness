import type { OnboardingAnswers } from "@witness/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
  h.clock.reset();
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

async function student(onboarded = true) {
  const c = client(h);
  await signUpAndVerify(h, c);
  if (onboarded)
    expect((await c.post("/me/onboarding/complete", { answers })).statusCode).toBe(200);
  return c;
}

describe("the workspace", () => {
  it("needs a signed-in student with a finished plan", async () => {
    expect((await client(h).get("/learn/workspace")).statusCode).toBe(401);
    const c = await student(false);
    const response = await c.get("/learn/workspace");
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("onboarding_required");
  });

  it("lays out the web basics, then the student's stack, and starts at the first lesson", async () => {
    const c = await student();
    const response = await c.get("/learn/workspace");
    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    const { workspace } = response.json();
    expect(workspace.stack).toEqual({
      frontend: "react",
      backend: "node_express",
      database: "postgresql",
    });
    expect(workspace.courses.map((course: { id: string }) => course.id)).toEqual([
      "html",
      "css",
      "javascript",
      "react",
      "node_express",
      "postgresql",
    ]);
    expect(workspace.next).toEqual({ kind: "lesson", id: "html-1-1" });
    expect(workspace.progress).toEqual({ lessons: [], tasks: {} });
    // Test questions are never listed, only how many there are.
    expect(JSON.stringify(workspace)).not.toContain("html-ft-1");
  });

  it("moves on as lessons are finished, and finishing twice keeps the first time", async () => {
    const c = await student();
    const first = await c.post("/learn/lessons/html-1-1/complete");
    expect(first.statusCode).toBe(200);
    h.clock.advance(60);
    const again = await c.post("/learn/lessons/html-1-1/complete");
    expect(again.json().completedAt).toBe(first.json().completedAt);
    await c.post("/learn/lessons/html-1-2/complete");
    const { workspace } = (await c.get("/learn/workspace")).json();
    expect(workspace.progress.lessons).toEqual(["html-1-1", "html-1-2"]);
    expect(workspace.next).toEqual({ kind: "task", id: "html-1-easy" });
  });
});

describe("lessons and tasks", () => {
  it("serves a ready lesson, and nothing for unknown or unwritten ones", async () => {
    const c = await student();
    const lesson = await c.get("/learn/lessons/js-2-1");
    expect(lesson.statusCode).toBe(200);
    expect(lesson.json().lesson.title).toBe("Decisions with if and else");
    expect((await c.get("/learn/lessons/html-9-9")).statusCode).toBe(404);
    expect((await c.get("/learn/lessons/..%2Fsecret")).statusCode).toBe(400);
    expect((await c.post("/learn/lessons/nope-1/complete")).statusCode).toBe(404);
  });

  it("serves a task without its hints, hidden checks or answer", async () => {
    const c = await student();
    const response = await c.get("/learn/tasks/js-2-medium");
    expect(response.statusCode).toBe(200);
    const { task, progress } = response.json();
    expect(task).toMatchObject({
      id: "js-2-medium",
      points: 200,
      hintsTaken: [],
      hintsLeft: 3,
      flowchartRequired: true,
    });
    expect(task.hints).toBeUndefined();
    const text = JSON.stringify(task);
    expect(text).not.toContain("hiddenChecks");
    expect(text).not.toContain("solution");
    expect(text).not.toContain("a >= b && a >= c");
    expect(progress).toEqual({ failedSubmissions: 0, bestPoints: 0, solved: false, draft: null });
  });

  it("keeps test questions out of practice", async () => {
    const c = await student();
    expect((await c.get("/learn/tasks/html-ft-1")).statusCode).toBe(404);
    expect((await c.get("/learn/tasks/html-final-1")).statusCode).toBe(404);
  });
});
