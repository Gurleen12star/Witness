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
    expect(progress).toEqual({
      failedSubmissions: 0,
      bestPoints: 0,
      solved: false,
      submitted: false,
      draft: null,
    });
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

describe("tasks: hints, submitting and scoring", () => {
  const open = async () => {
    const c = await student();
    for (const id of ["js-2-1", "js-2-2"]) await c.post(`/learn/lessons/${id}/complete`);
    return c;
  };
  const good =
    'function grade(marks) {\n  if (marks < 0 || marks > 100) return "Invalid";\n  if (marks >= 90) return "A";\n  if (marks >= 75) return "B";\n  if (marks >= 50) return "C";\n  return "F";\n}';
  const chart = {
    nodes: [
      { id: "s", kind: "start", label: "Start", x: 240, y: 40 },
      { id: "p", kind: "process", label: "Work out the grade", x: 240, y: 150 },
      { id: "e", kind: "end", label: "Stop", x: 240, y: 260 },
    ],
    edges: [
      { id: "s-p", from: "s", to: "p" },
      { id: "p-e", from: "p", to: "e" },
    ],
  };

  it("keeps tasks closed until the module's lessons are done", async () => {
    const c = await student();
    const response = await c.post("/learn/tasks/js-2-hard/submit", {
      files: { "script.js": good },
    });
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("tasks_locked");
    expect((await c.post("/learn/tasks/js-2-hard/hints")).statusCode).toBe(403);
  });

  it("gives hints one at a time, three at most, each costing more", async () => {
    const c = await open();
    const first = (await c.post("/learn/tasks/js-2-hard/hints")).json().hint;
    expect(first).toMatchObject({ number: 1, hintsLeft: 2, cost: 0.1 });
    await c.post("/learn/tasks/js-2-hard/hints");
    const third = (await c.post("/learn/tasks/js-2-hard/hints")).json().hint;
    expect(third).toMatchObject({ number: 3, hintsLeft: 0, cost: 0.3 });
    const none = await c.post("/learn/tasks/js-2-hard/hints");
    expect(none.statusCode).toBe(409);
    const { task } = (await c.get("/learn/tasks/js-2-hard")).json();
    expect(task.hintsTaken).toHaveLength(3);
  });

  it("grades on the server with hidden tests, and counts failures after two free ones", async () => {
    const c = await open();
    const wrong =
      'function grade(marks) {\n  if (marks >= 90) return "A";\n  if (marks >= 75) return "B";\n  if (marks >= 50) return "C";\n  return "F";\n}';
    const first = (
      await c.post("/learn/tasks/js-2-hard/submit", {
        files: { "script.js": wrong },
        flowchart: chart,
      })
    ).json().submission;
    expect(first.passed).toBe(false);
    expect(first.score.points).toBe(0);
    // The hidden tests say only whether they passed.
    const hidden = first.results.filter((result: { hidden?: boolean }) => result.hidden);
    expect(hidden.length).toBeGreaterThan(0);
    for (const result of hidden)
      expect(Object.keys(result).sort()).toEqual(["hidden", "label", "passed"]);
    expect(JSON.stringify(first)).not.toContain("grade(-1)");

    await c.post("/learn/tasks/js-2-hard/submit", {
      files: { "script.js": wrong },
      flowchart: chart,
    });
    await c.post("/learn/tasks/js-2-hard/submit", {
      files: { "script.js": wrong },
      flowchart: chart,
    });
    const solved = (
      await c.post("/learn/tasks/js-2-hard/submit", {
        files: { "script.js": good },
        flowchart: chart,
      })
    ).json().submission;
    expect(solved.passed).toBe(true);
    // 300 points, less 5% for the one failure after the two free ones.
    expect(solved.score.points).toBe(285);
    expect(solved).toMatchObject({ solved: true, bestPoints: 285 });

    // Practising after solving costs nothing and never lowers the best.
    const after = (
      await c.post("/learn/tasks/js-2-hard/submit", {
        files: { "script.js": wrong },
        flowchart: chart,
      })
    ).json().submission;
    expect(after).toMatchObject({ passed: false, solved: true, bestPoints: 285 });
    const { progress } = (await c.get("/learn/tasks/js-2-hard")).json();
    expect(progress).toMatchObject({
      failedSubmissions: 3,
      bestPoints: 285,
      solved: true,
      submitted: true,
    });
    const { workspace } = (await c.get("/learn/workspace")).json();
    expect(workspace.progress.tasks["js-2-hard"]).toEqual({ points: 285, solved: true });

    const runs = (await c.get("/learn/runs?ref=js-2-hard")).json().runs;
    expect(runs.filter((run: { kind: string }) => run.kind === "submit")).toHaveLength(5);
  });

  it("gives the flowchart's share only for a flowchart that follows the rules", async () => {
    const c = await open();
    const broken = { nodes: [{ id: "s", kind: "start", label: "Start", x: 0, y: 0 }], edges: [] };
    const result = (
      await c.post("/learn/tasks/js-2-hard/submit", {
        files: { "script.js": good },
        flowchart: broken,
      })
    ).json().submission;
    expect(result.passed).toBe(true);
    expect(result.score.points).toBe(240);
    expect(result.flowchartProblems.length).toBeGreaterThan(0);
  });

  it("notes pastes and tab leaving during tasks", async () => {
    const c = await open();
    expect(
      (await c.post("/learn/integrity", { refId: "js-2-hard", kind: "tab_hidden" })).statusCode,
    ).toBe(204);
    expect(
      (await c.post("/learn/integrity", { refId: "js-2-hard", kind: "nonsense" })).statusCode,
    ).toBe(400);
    const rows = await h.db.selectFrom("integrity_events").select(["kind", "ref_id"]).execute();
    expect(rows).toEqual([{ kind: "tab_hidden", ref_id: "js-2-hard" }]);
  });
});
