import type { OnboardingAnswers } from "@witness/shared";
import { TASKS_PRIVATE } from "@witness/content/private";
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
async function student(onboarded = true, changes: Partial<OnboardingAnswers> = {}) {
  const c = client(h);
  students += 1;
  await signUpAndVerify(h, c, { email: `student${students}@college.edu` });
  if (onboarded)
    expect(
      (await c.post("/me/onboarding/complete", { answers: { ...answers, ...changes } })).statusCode,
    ).toBe(200);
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
      "git",
      "css",
      "javascript",
      "react",
      "node_express",
      "postgresql",
    ]);
    // The module's chapter comes first.
    expect(workspace.next).toEqual({ kind: "lesson", id: "html-1-book" });
    expect(workspace.progress).toEqual({ lessons: [], tasks: {}, skipped: [] });
    // New to the web: nothing to test out of.
    expect(workspace.placements).toEqual([]);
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
    for (const id of ["html-1-2", "html-1-book", "html-1-solved"])
      await c.post(`/learn/lessons/${id}/complete`);
    const { workspace } = (await c.get("/learn/workspace")).json();
    expect([...workspace.progress.lessons].sort()).toEqual([
      "html-1-1",
      "html-1-2",
      "html-1-book",
      "html-1-solved",
    ]);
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
      seconds: 0,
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
      (await c.put("/learn/tasks/js-1-easy/draft", { files: { "run.exe": "x" } })).statusCode,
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

  it("opens tasks before the module's lessons are done", async () => {
    const c = await student();
    const response = await c.post("/learn/tasks/js-2-hard/submit", {
      files: { "script.js": good },
    });
    expect(response.statusCode).toBe(200);
    expect((await c.post("/learn/tasks/js-2-hard/hints")).statusCode).toBe(200);
  });

  it("opens the step-by-step walkthrough only after honest tries, at the cost of every hint", async () => {
    const c = await open();
    const wrong = 'function grade(marks) {\n  return "A";\n}';
    const locked = await c.post("/learn/tasks/js-2-hard/walkthrough");
    expect(locked.statusCode).toBe(403);
    expect(locked.json().error.code).toBe("walkthrough_locked");
    let opened = locked;
    let tries = 0;
    while (opened.statusCode !== 200 && tries < 6) {
      await c.post("/learn/tasks/js-2-hard/submit", {
        files: { "script.js": wrong },
        flowchart: chart,
      });
      tries += 1;
      opened = await c.post("/learn/tasks/js-2-hard/walkthrough");
    }
    expect(tries).toBeGreaterThanOrEqual(2);
    const walkthrough = opened.json();
    expect(walkthrough.early).toBe(true);
    expect(walkthrough.steps).toHaveLength(3);
    expect(walkthrough.solution["script.js"]).toContain("function grade");
    const { task } = (await c.get("/learn/tasks/js-2-hard")).json();
    expect(task.hintsLeft).toBe(0);
    // Tests never open one.
    expect((await c.post("/learn/tasks/js-ft-1/walkthrough")).statusCode).toBe(404);
  });

  it("opens the walkthrough straight away once solved, at no cost", async () => {
    const c = await open();
    await c.post("/learn/tasks/js-2-hard/submit", {
      files: { "script.js": good },
      flowchart: chart,
    });
    const walkthrough = (await c.post("/learn/tasks/js-2-hard/walkthrough")).json();
    expect(walkthrough.early).toBe(false);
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

  it("keeps the time spent on a task, never faster than it could have passed", async () => {
    const c = await open();
    const draft = { "script.js": good };
    await c.put("/learn/tasks/js-2-hard/draft", { files: draft, seconds: 90 });
    // One report can't add more than ten minutes, and the total never goes down.
    await c.put("/learn/tasks/js-2-hard/draft", { files: draft, seconds: 99_999 });
    await c.put("/learn/tasks/js-2-hard/draft", { files: draft, seconds: 5 });
    const seconds = async () =>
      (await c.get("/learn/tasks/js-2-hard")).json().progress.seconds as number;
    expect(await seconds()).toBe(690);
    const submission = (
      await c.post("/learn/tasks/js-2-hard/submit", { files: draft, seconds: 720 })
    ).json().submission;
    expect(submission.seconds).toBe(720);
    expect(await seconds()).toBe(720);
  });

  it("counts every kind of signal in the submission and keeps the rest out", async () => {
    const c = await open();
    for (const kind of ["tab_hidden", "window_blur", "window_blur", "burst", "paste_blocked"])
      await c.post("/learn/integrity", { refId: "js-2-hard", kind });
    const submission = (
      await c.post("/learn/tasks/js-2-hard/submit", { files: { "script.js": good } })
    ).json().submission;
    expect(submission.integrity).toMatchObject({
      tab_hidden: 1,
      window_blur: 2,
      burst: 1,
      paste_blocked: 1,
      devtools: 0,
    });
  });
});

describe("tests: timed, one set at a time, results after", () => {
  const html = (c: Awaited<ReturnType<typeof student>>) =>
    Promise.all(
      [
        "html-1-1",
        "html-1-2",
        "html-2-1",
        "html-2-2",
        "html-3-1",
        "html-3-2",
        "html-4-1",
        "html-4-2",
        "html-5-1",
        "html-5-2",
      ].map((id) => c.post(`/learn/lessons/${id}/complete`)),
    );
  const good =
    '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Code Club</title></head><body><h1>Code Club</h1><p>We build things.</p><ul><li>Monday</li><li>Wednesday</li><li>Friday</li></ul><a href="join.html">Join the club</a></body></html>';

  it("runs a company's online assessment from practice problems, graded on submit", async () => {
    const c = await student();
    expect((await c.get("/learn/tests/oa-microsoft-sde")).json().test.status).toBe("ready");
    const session = (await c.post("/learn/tests/oa-microsoft-sde/start")).json().session;
    expect(session.questions.map((question: { id: string }) => question.id)).toEqual([
      "p-js-two-sum",
      "p-js-longest-unique-substring",
      "p-js-merge-intervals",
    ]);
    expect(JSON.stringify(session)).not.toMatch(/hiddenChecks|solution/);
    expect(new Date(session.deadlineAt).getTime() - new Date(session.startedAt).getTime()).toBe(
      90 * 60 * 1000,
    );
    const result = (await c.post(`/learn/test-sessions/${session.id}/submit`)).json().result;
    expect(result.passed).toBe(false);
    expect(result.questions).toHaveLength(3);
  });

  it("opens at once, runs to a deadline, and shows results only once submitted", async () => {
    const c = await student();
    await html(c);
    expect((await c.get("/learn/tests/html-test-foundation")).json().test.status).toBe("ready");

    const session = (await c.post("/learn/tests/html-test-foundation/start")).json().session;
    expect(session.questions.map((question: { id: string }) => question.id)).toEqual([
      "html-ft-1",
      "html-ft-2",
    ]);
    expect(JSON.stringify(session)).not.toMatch(/hint|hiddenChecks|solution/);
    expect(new Date(session.deadlineAt).getTime() - new Date(session.startedAt).getTime()).toBe(
      45 * 60 * 1000,
    );
    // Starting again resumes the same test.
    expect((await c.post("/learn/tests/html-test-foundation/start")).json().session.id).toBe(
      session.id,
    );
    // Witty is off while it runs.
    expect(
      (
        await c.post("/coach/messages", {
          refId: "html-1-1",
          question: "help",
          files: {},
          activeFile: "index.html",
          cursorLine: 1,
          run: null,
        })
      ).statusCode,
    ).toBe(403);
    expect((await c.get(`/learn/test-sessions/${session.id}/result`)).statusCode).toBe(403);

    expect(
      (
        await c.put(`/learn/test-sessions/${session.id}/answers`, {
          taskId: "html-ft-1",
          files: { "index.html": good },
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await c.put(`/learn/test-sessions/${session.id}/answers`, {
          taskId: "html-1-easy",
          files: {},
        })
      ).statusCode,
    ).toBe(404);
    const result = (await c.post(`/learn/test-sessions/${session.id}/submit`)).json().result;
    expect(result.questions[0]).toMatchObject({ taskId: "html-ft-1", points: 200, max: 200 });
    expect(result.questions[1].points).toBeLessThan(200);
    expect(result).toMatchObject({ max: 400, passMark: 60, autoSubmitted: false });
    expect(result.passed).toBe(result.points >= 240);

    // Each answer replays now, and not before.
    const run = await c.get(`/learn/runs/${result.questions[0].runId}`);
    expect(run.statusCode).toBe(200);
    expect(run.json().run.files["index.html"]).toBe(good);
    expect(
      (
        await c.put(`/learn/test-sessions/${session.id}/answers`, {
          taskId: "html-ft-1",
          files: {},
        })
      ).statusCode,
    ).toBe(409);
    // Witty goes through the answers afterwards.
    const review = await c.post("/coach/messages", {
      refId: "html-ft-2",
      question: "what went wrong?",
      files: {},
      activeFile: "index.html",
      cursorLine: 1,
      run: null,
    });
    expect(review.statusCode).toBe(200);
  });

  it("waits a day for a retake, which gets the other set", async () => {
    const c = await student();
    await html(c);
    const first = (await c.post("/learn/tests/html-test-foundation/start")).json().session;
    await c.post(`/learn/test-sessions/${first.id}/submit`);
    const waiting = (await c.get("/learn/tests/html-test-foundation")).json().test;
    expect(waiting.status).toBe("waiting");
    expect((await c.post("/learn/tests/html-test-foundation/start")).statusCode).toBe(409);
    h.clock.advance(24 * 60 * 60 + 1);
    const second = (await c.post("/learn/tests/html-test-foundation/start")).json().session;
    expect(second.questions.map((question: { id: string }) => question.id)).toEqual([
      "html-ft-3",
      "html-ft-4",
    ]);
  });

  it("submits itself when the tab is left twice, or when time runs out", async () => {
    const c = await student();
    await html(c);
    const session = (await c.post("/learn/tests/html-test-foundation/start")).json().session;
    const once = (
      await c.post(`/learn/test-sessions/${session.id}/leave`, { kind: "tab_hidden" })
    ).json().leave;
    expect(once).toMatchObject({ leaves: 1, submitted: false });
    expect(
      (await c.post(`/learn/test-sessions/${session.id}/leave`, { kind: "fullscreen_exit" })).json()
        .leave.submitted,
    ).toBe(false);
    const twice = (
      await c.post(`/learn/test-sessions/${session.id}/leave`, { kind: "tab_hidden" })
    ).json().leave;
    expect(twice).toMatchObject({ leaves: 2, submitted: true, result: { autoSubmitted: true } });

    h.clock.advance(24 * 60 * 60 + 1);
    const next = (await c.post("/learn/tests/html-test-foundation/start")).json().session;
    h.clock.advance(46 * 60);
    const state = (await c.get("/learn/tests/html-test-foundation")).json().test;
    expect(state.status).toBe("waiting");
    expect(state.attempts[0]).toMatchObject({ id: next.id, autoSubmitted: true });
  });

  it("keeps tests to their owner", async () => {
    const c = await student();
    await html(c);
    const session = (await c.post("/learn/tests/html-test-foundation/start")).json().session;
    const other = await student();
    expect((await other.post(`/learn/test-sessions/${session.id}/submit`)).statusCode).toBe(404);
    expect((await other.get("/learn/tests/nope-test")).statusCode).toBe(404);
  });
});

describe("placement: skipping what a student already knows", () => {
  type Placement = {
    courseId: string;
    status: string;
    skippedModules: string[];
    testedOut: boolean;
  };
  const placements = async (c: Awaited<ReturnType<typeof student>>) =>
    (await c.get("/learn/workspace")).json().workspace as {
      placements: Placement[];
      progress: { skipped: string[] };
      next: { kind: string; id: string } | null;
    };

  /** Takes a placement, answering the questions named with the reference answer. */
  async function take(c: Awaited<ReturnType<typeof student>>, testId: string, right: number) {
    const session = (await c.post(`/learn/tests/${testId}/start`)).json().session;
    const ids: string[] = session.questions.map((question: { id: string }) => question.id);
    for (const id of ids.slice(0, right)) {
      const answer = await c.put(`/learn/test-sessions/${session.id}/answers`, {
        taskId: id,
        files: TASKS_PRIVATE[id]?.solution,
      });
      expect(answer.statusCode).toBe(204);
    }
    return {
      ids,
      result: (await c.post(`/learn/test-sessions/${session.id}/submit`)).json().result,
    };
  }

  it("offers HTML and CSS to those who know them, and JavaScript too to those who know it", async () => {
    const some = await placements(await student(true, { webLevel: "html_css" }));
    expect(some.placements.map((test) => [test.courseId, test.status])).toEqual([
      ["html", "offered"],
      ["css", "offered"],
    ]);
    const more = await placements(await student(true, { webLevel: "javascript" }));
    expect(more.placements.map((test) => test.courseId)).toEqual(["html", "css", "javascript"]);
    // Nobody else can take one.
    const fresh = await student();
    expect((await fresh.get("/learn/tests/html-placement")).json().test.status).toBe("locked");
    expect((await fresh.post("/learn/tests/html-placement/start")).statusCode).toBe(403);
    expect((await fresh.post("/learn/placements/html/decline")).statusCode).toBe(404);
  });

  it("tests a student out of a course, opening its tasks and its test", async () => {
    const c = await student(true, { webLevel: "html_css" });
    const { ids, result } = await take(c, "html-placement", 5);
    expect(ids).toEqual([
      "html-1-medium",
      "html-2-medium",
      "html-3-medium",
      "html-4-medium",
      "html-5-medium",
    ]);
    expect(result).toMatchObject({ passed: true, passMark: 80, points: result.max });
    expect(result.placement).toEqual({
      testedOut: true,
      skippedModules: ["html-1", "html-2", "html-3", "html-4", "html-5"],
    });
    const workspace = await placements(c);
    expect(workspace.progress.skipped).toEqual(["html-1", "html-2", "html-3", "html-4", "html-5"]);
    expect(workspace.placements[0]).toMatchObject({ status: "done", testedOut: true });
    // Straight on to the next level of HTML (this student works fast, so its first task is offered); the
    // foundation's lessons stay open to read, and its tasks and test are open.
    expect(workspace.next).toEqual({ kind: "task", id: "html-6-medium" });
    expect((await c.get("/learn/lessons/html-1-1")).statusCode).toBe(200);
    expect((await c.post("/learn/tasks/html-3-easy/hints")).statusCode).toBe(200);
    expect((await c.get("/learn/tests/html-test-foundation")).json().test.status).toBe("ready");
  });

  it("starts at the first module not known, and a worse retake changes nothing", async () => {
    const c = await student(true, { webLevel: "html_css" });
    const first = await take(c, "html-placement", 2);
    expect(first.result.placement).toEqual({
      testedOut: false,
      skippedModules: ["html-1", "html-2"],
    });
    // This student knows some HTML, so a fast track: each module starts with its medium task.
    expect((await placements(c)).next).toEqual({ kind: "task", id: "html-3-medium" });

    expect((await c.post("/learn/tests/html-placement/start")).statusCode).toBe(409);
    h.clock.advance(24 * 60 * 60 + 1);
    const retake = await take(c, "html-placement", 0);
    expect(retake.ids[0]).toBe("html-1-hard");
    expect(retake.result.placement.skippedModules).toEqual([]);
    expect((await placements(c)).progress.skipped).toEqual(["html-1", "html-2"]);
  });

  it("puts the offer away for a student who starts from the beginning", async () => {
    const c = await student(true, { webLevel: "html_css" });
    expect((await c.post("/learn/placements/css/decline")).statusCode).toBe(204);
    expect((await c.post("/learn/placements/javascript/decline")).statusCode).toBe(404);
    expect((await c.post("/learn/placements/NOPE/decline")).statusCode).toBe(400);
    const workspace = await placements(c);
    expect(workspace.placements.map((test) => test.status)).toEqual(["offered", "declined"]);
    expect(workspace.next).toEqual({ kind: "task", id: "html-1-medium" });
    // Changed their mind: the test is still there.
    expect((await c.get("/learn/tests/css-placement")).json().test.status).toBe("ready");
  });
});
