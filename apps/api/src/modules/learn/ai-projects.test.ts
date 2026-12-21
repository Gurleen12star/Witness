import { PROJECTS, PUBLIC_PROJECT_SEED, generateProject, projectById } from "@witness/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";
import { projectFile, projectSeed } from "./ai-projects.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
});

/** Predictions for every test row, right or wrong on purpose. */
function predictions(id: string, right: boolean) {
  const project = projectById(id);
  if (!project) throw new Error(`no project ${id}`);
  const data = generateProject(project, projectSeed(h.app.deps.config.PROJECT_SEED, id));
  const lines = data.test.map(
    (row, i) =>
      `${i},${right ? row.label : project.metric === "rmse" ? row.label + 40 : 1 - row.label}`,
  );
  return `id,prediction\n${lines.join("\n")}\n`;
}

describe("AI projects", () => {
  it("need a session", async () => {
    expect((await client(h).get("/learn/ai/projects")).statusCode).toBe(401);
  });

  it("serve train and test files, the test file without labels", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "p1@college.edu" });
    const train = await c.get("/learn/ai/projects/churn/train.csv");
    expect(train.statusCode).toBe(200);
    expect(train.headers["content-type"]).toContain("text/csv");
    expect(train.body.split("\n")[0]).toContain("cancelled");
    const test = await c.get("/learn/ai/projects/churn/test.csv");
    expect(test.body.split("\n")[0]).not.toContain("cancelled");
    expect((await c.get("/learn/ai/projects/nope/train.csv")).statusCode).toBe(404);
  });

  it("hide the real labels from the public preview data", () => {
    const [project] = PROJECTS;
    if (!project) throw new Error("no projects");
    const preview = generateProject(project, PUBLIC_PROJECT_SEED).test.map((r) => r.label);
    const server = generateProject(
      project,
      projectSeed("a-long-secret-seed-value", project.id),
    ).test.map((r) => r.label);
    expect(server).not.toEqual(preview);
    expect(projectFile(project.id, "test", "x".repeat(20))).not.toContain(",1\n0,");
  });

  it("score uploads, keep the best, and rank on the leaderboard", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "p2@college.edu" });
    const bad = await c.post("/learn/ai/projects/churn/submit", {
      csv: predictions("churn", false),
    });
    expect(bad.statusCode).toBe(200);
    expect(bad.json().result).toMatchObject({ attempts: 1, done: false, rank: 1 });
    const good = (
      await c.post("/learn/ai/projects/churn/submit", { csv: predictions("churn", true) })
    ).json();
    expect(good.result).toMatchObject({ score: 1, best: 1, attempts: 2, done: true });
    const worse = (
      await c.post("/learn/ai/projects/churn/submit", { csv: predictions("churn", false) })
    ).json();
    expect(worse.result.best).toBe(1);
    const list = (await c.get("/learn/ai/projects")).json().projects;
    expect(list.find((p: { id: string }) => p.id === "churn")).toMatchObject({
      best: 1,
      attempts: 3,
      done: true,
    });
    const board = (await c.get("/learn/ai/projects/churn/leaderboard")).json().leaderboard;
    expect(board).toHaveLength(1);
    expect(board[0]).toMatchObject({ rank: 1, best: 1, me: true });
  });

  it("keep the lowest error for regression", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "p3@college.edu" });
    await c.post("/learn/ai/projects/flat-prices/submit", {
      csv: predictions("flat-prices", true),
    });
    const second = (
      await c.post("/learn/ai/projects/flat-prices/submit", {
        csv: predictions("flat-prices", false),
      })
    ).json();
    expect(second.result).toMatchObject({ score: 40, best: 0, done: true });
  });

  it("explain a malformed file", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "p4@college.edu" });
    const res = await c.post("/learn/ai/projects/churn/submit", { csv: "id,prediction\n0,1\n" });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain("Id 1");
    expect((await c.post("/learn/ai/projects/churn/submit", { nope: 1 })).statusCode).toBe(400);
  });
});
