import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { findSecret } from "@witness/content/find/private";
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
async function student(email: string) {
  const c = client(h);
  await signUpAndVerify(h, c, { email });
  await c.post("/learn/desk/ai_ml/complete", answers);
  return c;
}

const ID = "pf-dsa-basics-bas-count-even";
const SOLVED = {
  python: { "main.py": "def solve(n):\n    return n // 2\n" },
  java: {
    "Main.java": "class Solution {\n    int solve(int n) {\n        return n / 2;\n    }\n}\n",
  },
  cpp: { "main.cpp": "class Solution {\npublic:\n    int solve(int n) { return n / 2; }\n};\n" },
  javascript: { "script.js": "function solve(n) {\n  return Math.floor(n / 2);\n}\n" },
};

describe("problems of the foundry", () => {
  it("opens one without its hidden tests, and nothing that doesn't exist", async () => {
    const c = await student("foundry@college.edu");
    const opened = await c.get(`/learn/tasks/${ID}`);
    expect(opened.statusCode).toBe(200);
    expect(opened.json().task.solve.cases).toHaveLength(3);
    const hidden = findSecret(ID)?.hiddenCases ?? [];
    expect(hidden.length).toBeGreaterThan(3);
    expect(opened.body).not.toContain("hiddenCases");
    expect((await c.get("/learn/tasks/pf-dsa-basics-nothing")).statusCode).toBe(404);
    expect((await c.get("/learn/tasks/pf-nowhere-bas-count-even")).statusCode).toBe(404);
  });

  it("counts one that's solved in the progress of its track", async () => {
    const c = await student("counted@college.edu");
    await c.post(`/learn/tasks/${ID}/submit`, { files: SOLVED.python, flowchart: null });
    const { tasks } = (await c.get("/learn/desk/dsa")).json().progress;
    expect(tasks[ID]).toMatchObject({ solved: true, points: 100, tries: 1 });
  });

  it.each(Object.entries(SOLVED))(
    "accepts a right answer in %s",
    async (language, files) => {
      const c = await student(`${language}@college.edu`);
      const { submission } = (
        await c.post(`/learn/tasks/${ID}/submit`, { files, flowchart: null })
      ).json();
      expect(submission.results.filter((r: { passed: boolean }) => !r.passed)).toEqual([]);
      expect(submission.passed).toBe(true);
    },
    60_000,
  );

  it("turns down a wrong one, and names the kind of test without its input", async () => {
    const c = await student("wrong@college.edu");
    const { submission } = (
      await c.post(`/learn/tasks/${ID}/submit`, {
        files: { "main.py": "def solve(n):\n    return 1\n" },
        flowchart: null,
      })
    ).json();
    expect(submission.passed).toBe(false);
    const hidden = submission.results.filter((r: { hidden?: boolean }) => r.hidden);
    expect(new Set(hidden.map((r: { label: string }) => r.label))).toContain("A long input");
    expect(JSON.stringify(hidden)).not.toContain("expected");
  });
});

describe("tests drawn from practice", () => {
  it("puts a set on the clock, grades it, and draws another at once", async () => {
    const c = await student("clock@college.edu");
    const url = "/learn/tests/set-dsa-basics";
    expect((await c.get(url)).json().test).toMatchObject({ status: "ready" });
    const { session } = (await c.post(`${url}/start`)).json();
    expect(session.questions).toHaveLength(3);
    expect(JSON.stringify(session)).not.toMatch(/hiddenC|hints/);
    const [first] = session.questions;
    const saved = await c.put(`/learn/test-sessions/${session.id}/answers`, {
      taskId: first.id,
      files: { "script.js": "function solve() {\n  return 0;\n}\n" },
    });
    expect(saved.statusCode).toBe(204);
    const { result } = (await c.post(`/learn/test-sessions/${session.id}/submit`)).json();
    expect(result).toMatchObject({ passed: false, passMark: 60 });
    expect(result.questions).toHaveLength(3);
    // Practice doesn't wait a day, and the next test asks something else.
    expect((await c.get(url)).json().test).toMatchObject({ status: "ready", retakeAt: null });
    const next = (await c.post(`${url}/start`)).json().session;
    expect(next.questions.map((q: { id: string }) => q.id)).not.toContain(first.id);
  }, 60_000);

  it("has a company's assessment, and none for a company that isn't there", async () => {
    const c = await student("oa@college.edu");
    expect((await c.get("/learn/tests/oa-dsa-google")).json().test.test).toMatchObject({
      title: "Google: Online Assessment",
      questions: 3,
    });
    expect((await c.get("/learn/tests/oa-dsa-nobody")).statusCode).toBe(404);
  });
});
