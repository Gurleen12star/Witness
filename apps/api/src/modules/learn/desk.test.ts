import { getSimPrivate, getSimTask } from "@witness/content/sims/private";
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
});

const answers = {
  track: "ai_ml",
  goals: ["placement"],
  role: "ml_engineer",
  companies: ["google"],
  knows: ["python"],
  start: "known",
  hours: "h10",
  deadline: "m6",
  style: "logic_first",
  compute: "colab",
};

const solution = `
def mean(values):
    if not values:
        return None
    return sum(values) / len(values)
`;

describe("the AI tracks", () => {
  it("needs a signed-in student", async () => {
    expect((await client(h).get("/learn/desk/ai_ml")).statusCode).toBe(401);
    expect((await client(h).put("/learn/desk/ai_ml/answers", answers)).statusCode).toBe(401);
    expect((await client(h).post("/learn/desk/ai_ml/complete", answers)).statusCode).toBe(401);
  });

  it("saves a draft, finishes it into a plan, and starts over", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "ml@college.edu" });
    const empty = (await c.get("/learn/desk/ai_ml")).json();
    expect(empty).toMatchObject({ available: true, answers: {}, completedAt: null, plan: null });

    const draft = await c.put("/learn/desk/ai_ml/answers", { track: "ai_ml", knows: ["python"] });
    expect(draft.statusCode).toBe(200);
    expect((await c.get("/learn/desk/ai_ml")).json().answers).toEqual({
      track: "ai_ml",
      knows: ["python"],
    });

    const done = await c.post("/learn/desk/ai_ml/complete", answers);
    expect(done.statusCode).toBe(200);
    const state = done.json();
    expect(state.completedAt).not.toBeNull();
    expect(state.plan.role).toBe("ml_engineer");
    expect(state.plan.courses[0]).toMatchObject({ id: "python_ml", pace: "check" });

    expect((await c.delete("/learn/desk/ai_ml")).json()).toMatchObject({ plan: null, answers: {} });
  });

  it("refuses bad answers and an unfinished questionnaire", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "bad@college.edu" });
    expect((await c.put("/learn/desk/ai_ml/answers", { role: "astronaut" })).statusCode).toBe(400);
    expect((await c.put("/learn/desk/ai_ml/answers", [])).statusCode).toBe(400);
    const missing = await c.post("/learn/desk/ai_ml/complete", { ...answers, hours: undefined });
    expect(missing.statusCode).toBe(400);
    expect(missing.json().error.fields).toHaveProperty("hours");
  });

  it("opens AI lessons and tasks once the AI plan exists, without the full stack questionnaire", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "learner@college.edu" });
    expect((await c.get("/learn/tasks/ai-py-1-easy")).statusCode).toBe(409);
    await c.post("/learn/desk/ai_ml/complete", answers);

    const lesson = await c.post("/learn/lessons/ai-py-1-l1/complete");
    expect(lesson.statusCode).toBe(200);
    const task = await c.get("/learn/tasks/ai-py-1-easy");
    expect(task.statusCode).toBe(200);
    expect(task.json().task.language).toBe("python");
    expect(JSON.stringify(task.json())).not.toContain("return sum(values) / len(values)");

    const submitted = await c.post("/learn/tasks/ai-py-1-easy/submit", {
      files: { "main.py": solution },
      flowchart: null,
      seconds: 60,
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().submission.passed).toBe(true);

    const state = (await c.get("/learn/desk/ai_ml")).json();
    expect(state.progress.lessons).toContain("ai-py-1-l1");
    expect(state.progress.tasks["ai-py-1-easy"]).toMatchObject({ solved: true });
  }, 60_000);

  it("keeps each student's answers to themselves", async () => {
    const a = client(h);
    await signUpAndVerify(h, a, { email: "a@college.edu" });
    await a.post("/learn/desk/ai_ml/complete", answers);
    const b = client(h);
    await signUpAndVerify(h, b, { email: "b@college.edu" });
    expect((await b.get("/learn/desk/ai_ml")).json().plan).toBeNull();
  });

  it("opens the workspace for a student whose only plan is an AI one", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "only-ai@college.edu" });
    expect((await c.get("/learn/workspace")).statusCode).toBe(409);
    await c.post("/learn/desk/ai_ml/complete", answers);
    const workspace = await c.get("/learn/workspace");
    expect(workspace.statusCode).toBe(200);
    expect(workspace.json().workspace.courses.map((course: { id: string }) => course.id)).toContain(
      "ml",
    );
  });

  it("keeps finished Lab modules, and refuses ones that don't exist", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "lab@college.edu" });
    await c.post("/learn/desk/ai_ml/complete", answers);
    expect((await c.post("/learn/lessons/lab-tokenizer/complete")).statusCode).toBe(200);
    expect((await c.post("/learn/lessons/lab-nothing/complete")).statusCode).toBe(404);
    const { progress } = (await c.get("/learn/desk/ai_ml")).json();
    expect(progress.labs).toEqual(["lab-tokenizer"]);
    expect(progress.lessons).toEqual([]);
  });

  it("keeps a note on a problem, with its tries, time and the day it was solved", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "note@college.edu" });
    await c.post("/learn/desk/ai_ml/complete", answers);
    const id = "pb-running-total";
    const saved = await c.put(`/learn/tasks/${id}/note`, { note: "  Keep the sum  " });
    expect(saved.statusCode).toBe(204);
    const task = async () => (await c.get("/learn/desk/ai_ml")).json().progress.tasks[id];
    expect(await task()).toMatchObject({ note: "Keep the sum", solved: false, tries: 0 });

    const secret = getSimPrivate(id);
    const starter = getSimTask(id)?.starter;
    if (!secret || !starter) throw new Error("the sample problem is missing");
    await c.post(`/learn/tasks/${id}/submit`, { files: starter, flowchart: null });
    await c.post(`/learn/tasks/${id}/submit`, { files: secret.solution, flowchart: null });
    const done = await task();
    expect(done).toMatchObject({ note: "Keep the sum", solved: true, tries: 2 });
    expect(Date.parse(done.solvedAt)).not.toBeNaN();

    expect((await c.put(`/learn/tasks/${id}/note`, { note: "x".repeat(501) })).statusCode).toBe(
      400,
    );
    expect((await c.put("/learn/tasks/pb-nothing/note", { note: "x" })).statusCode).toBe(404);
  });

  it("grades a simulation on the server, with the given files as they were given", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "sim@college.edu" });
    await c.post("/learn/desk/ai_ml/complete", answers);
    const id = "sim-refund-agent";
    const secret = getSimPrivate(id);
    const starter = getSimTask(id)?.starter;
    if (!secret || !starter) throw new Error("the sample round is missing");
    const opened = await c.get(`/learn/tasks/${id}`);
    expect(opened.statusCode).toBe(200);
    expect(opened.body).not.toContain("handed over: refund of");

    const good = await c.post(`/learn/tasks/${id}/submit`, {
      files: { ...starter, ...secret.solution },
      flowchart: null,
    });
    expect(good.json().submission).toMatchObject({ passed: true });
    expect(good.json().submission.results.length).toBeGreaterThan(8);

    // A practice model rewritten to please the tests changes nothing.
    const cheat = await c.post(`/learn/tasks/${id}/submit`, {
      files: { ...starter, "llm.py": "raise SystemExit" },
      flowchart: null,
    });
    expect(cheat.json().submission.passed).toBe(false);
    expect(cheat.json().submission.results[0].got ?? "").not.toContain("SystemExit");
    expect((await c.get("/learn/desk/ai_ml")).json().progress.tasks[id]).toMatchObject({
      solved: true,
    });
  });

  it("opens and grades a problem of the bank, and hides its tests", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "bank@college.edu" });
    await c.post("/learn/desk/ai_ml/complete", answers);
    const id = "pb-running-total";
    const secret = getSimPrivate(id);
    const starter = getSimTask(id)?.starter;
    if (!secret || !starter) throw new Error("the sample problem is missing");
    const opened = await c.get(`/learn/tasks/${id}`);
    expect(opened.statusCode).toBe(200);
    expect(opened.body).not.toContain("Nothing in, nothing out");
    const wrong = await c.post(`/learn/tasks/${id}/submit`, { files: starter, flowchart: null });
    expect(wrong.json().submission.passed).toBe(false);
    const good = await c.post(`/learn/tasks/${id}/submit`, {
      files: secret.solution,
      flowchart: null,
    });
    expect(good.json().submission).toMatchObject({ passed: true });
    expect((await c.get("/learn/desk/ai_ml")).json().progress.tasks[id]).toMatchObject({
      solved: true,
    });
    expect((await c.get("/learn/tasks/pb-nothing")).statusCode).toBe(404);
  });
});
