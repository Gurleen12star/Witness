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

let students = 0;
async function student(onboarded = true) {
  const c = client(h);
  students += 1;
  await signUpAndVerify(h, c, { email: `student${students}@college.edu` });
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

describe("drafts and runs", () => {
  const chart = {
    nodes: [
      { id: "s", kind: "start", label: "Start", x: 240, y: 40 },
      { id: "e", kind: "end", label: "Stop", x: 240, y: 150 },
    ],
    edges: [{ id: "s-e", from: "s", to: "e" }],
  };

  it("keeps a task's draft for the next visit, and refuses anything that isn't code", async () => {
    const c = await student();
    const saved = await c.put("/learn/tasks/js-1-easy/draft", {
      files: { "script.js": "console.log(1);" },
      flowchart: chart,
    });
    expect(saved.statusCode).toBe(204);
    const { progress } = (await c.get("/learn/tasks/js-1-easy")).json();
    expect(progress.draft).toEqual({ files: { "script.js": "console.log(1);" }, flowchart: chart });

    expect(
      (await c.put("/learn/tasks/js-1-easy/draft", { files: { "run.sh": "x" } })).statusCode,
    ).toBe(400);
    expect(
      (await c.put("/learn/tasks/js-1-easy/draft", { files: {}, flowchart: { nodes: "no" } }))
        .statusCode,
    ).toBe(400);
    expect((await c.put("/learn/tasks/html-ft-1/draft", { files: {} })).statusCode).toBe(404);
  });

  it("refuses a body bigger than three full files", async () => {
    const c = await student();
    const huge = { files: { "index.html": "x".repeat(300 * 1024) } };
    expect((await c.put("/learn/tasks/js-1-easy/draft", huge)).statusCode).toBe(413);
  });

  it("records each run for replay, newest first, and only its owner can open it", async () => {
    const c = await student();
    const first = await c.post("/learn/runs", {
      refId: "html-1-1",
      mode: "lesson",
      files: { "index.html": "<h1>Hi</h1>" },
      results: [],
    });
    expect(first.statusCode).toBe(200);
    h.clock.advance(5);
    const second = await c.post("/learn/runs", {
      refId: "html-1-1",
      mode: "lesson",
      files: { "index.html": "<h1>Hello</h1>" },
      results: [{ label: "A heading", passed: true }],
    });
    const runs = (await c.get("/learn/runs?ref=html-1-1")).json().runs;
    expect(runs.map((run: { id: string }) => run.id)).toEqual([
      second.json().run.id,
      first.json().run.id,
    ]);
    expect(runs[0]).toMatchObject({ kind: "run", passed: true });

    const run = (await c.get(`/learn/runs/${second.json().run.id}`)).json().run;
    expect(run).toMatchObject({
      refId: "html-1-1",
      files: { "index.html": "<h1>Hello</h1>" },
      results: [{ label: "A heading", passed: true }],
    });

    const other = await student();
    expect((await other.get(`/learn/runs/${second.json().run.id}`)).statusCode).toBe(404);
    expect((await other.get("/learn/runs/not-a-uuid")).statusCode).toBe(404);
  });

  it("keeps the latest runs only", async () => {
    const c = await student();
    const { RUNS_KEPT } = await import("./service.js");
    const { user } = (await c.get("/auth/session")).json();
    const rows = Array.from({ length: RUNS_KEPT + 3 }, (_, index) => ({
      id: `0190a0a0-0000-7000-8000-${String(index).padStart(12, "0")}`,
      user_id: user.id,
      ref_id: "html-1-1",
      mode: "lesson" as const,
      kind: "run" as const,
      files: { "index.html": `${index}` },
      created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, index)),
    }));
    await h.db.insertInto("runs").values(rows).execute();
    await c.post("/learn/runs", {
      refId: "html-1-1",
      mode: "lesson",
      files: { "index.html": "new" },
    });
    const count = await h.db
      .selectFrom("runs")
      .select((eb) => eb.fn.countAll<string>().as("n"))
      .where("user_id", "=", user.id)
      .executeTakeFirstOrThrow();
    expect(Number(count.n)).toBe(RUNS_KEPT);
  });
});
