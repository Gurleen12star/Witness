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
    expect((await client(h).get("/learn/ai")).statusCode).toBe(401);
    expect((await client(h).put("/learn/ai/answers", answers)).statusCode).toBe(401);
    expect((await client(h).post("/learn/ai/complete", answers)).statusCode).toBe(401);
  });

  it("saves a draft, finishes it into a plan, and starts over", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "ml@college.edu" });
    const empty = (await c.get("/learn/ai")).json();
    expect(empty).toMatchObject({ available: true, answers: {}, completedAt: null, plan: null });

    const draft = await c.put("/learn/ai/answers", { track: "ai_ml", knows: ["python"] });
    expect(draft.statusCode).toBe(200);
    expect((await c.get("/learn/ai")).json().answers).toEqual({
      track: "ai_ml",
      knows: ["python"],
    });

    const done = await c.post("/learn/ai/complete", answers);
    expect(done.statusCode).toBe(200);
    const state = done.json();
    expect(state.completedAt).not.toBeNull();
    expect(state.plan.role).toBe("ml_engineer");
    expect(state.plan.courses[0]).toMatchObject({ id: "python_ml", pace: "check" });

    expect((await c.delete("/learn/ai")).json()).toMatchObject({ plan: null, answers: {} });
  });

  it("refuses bad answers and an unfinished questionnaire", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "bad@college.edu" });
    expect((await c.put("/learn/ai/answers", { role: "astronaut" })).statusCode).toBe(400);
    expect((await c.put("/learn/ai/answers", [])).statusCode).toBe(400);
    const missing = await c.post("/learn/ai/complete", { ...answers, hours: undefined });
    expect(missing.statusCode).toBe(400);
    expect(missing.json().error.fields).toHaveProperty("hours");
  });

  it("opens AI lessons and tasks once the AI plan exists, without the full stack questionnaire", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "learner@college.edu" });
    expect((await c.get("/learn/tasks/ai-py-1-easy")).statusCode).toBe(409);
    await c.post("/learn/ai/complete", answers);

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

    const state = (await c.get("/learn/ai")).json();
    expect(state.progress.lessons).toContain("ai-py-1-l1");
    expect(state.progress.tasks["ai-py-1-easy"]).toMatchObject({ solved: true });
  }, 60_000);

  it("keeps each student's answers to themselves", async () => {
    const a = client(h);
    await signUpAndVerify(h, a, { email: "a@college.edu" });
    await a.post("/learn/ai/complete", answers);
    const b = client(h);
    await signUpAndVerify(h, b, { email: "b@college.edu" });
    expect((await b.get("/learn/ai")).json().plan).toBeNull();
  });
});
