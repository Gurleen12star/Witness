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

const roadmap = {
  source: "syllabus",
  title: "FSD lab",
  steps: [
    { title: "Unit 1", moduleIds: ["html-1", "css-5"], covered: ["HTML", "flexbox"], missing: [] },
    { title: "Unit 6", moduleIds: [], covered: [], missing: ["Kubernetes"] },
  ],
};

describe("my roadmap", () => {
  it("needs a signed-in student", async () => {
    expect((await client(h).get("/learn/my-roadmap")).statusCode).toBe(401);
    expect((await client(h).put("/learn/my-roadmap", roadmap)).statusCode).toBe(401);
  });

  it("saves, replaces, reads and deletes the student's roadmap", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "mine@college.edu" });
    expect((await c.get("/learn/my-roadmap")).json()).toEqual({ roadmap: null });

    const saved = await c.put("/learn/my-roadmap", roadmap);
    expect(saved.statusCode).toBe(200);
    expect(saved.json().roadmap.steps).toHaveLength(2);

    const manual = {
      source: "manual",
      title: "Mine",
      steps: [{ title: "A", moduleIds: ["node-1"] }],
    };
    expect((await c.put("/learn/my-roadmap", manual)).statusCode).toBe(200);
    const read = (await c.get("/learn/my-roadmap")).json().roadmap;
    expect(read).toMatchObject({ source: "manual", title: "Mine" });
    expect(read.steps[0]).toEqual({ title: "A", moduleIds: ["node-1"], covered: [], missing: [] });

    expect((await c.delete("/learn/my-roadmap")).statusCode).toBe(200);
    expect((await c.get("/learn/my-roadmap")).json()).toEqual({ roadmap: null });
  });

  it("refuses unknown modules and malformed roadmaps", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "bad@college.edu" });
    const bad = { ...roadmap, steps: [{ title: "x", moduleIds: ["html-99"] }] };
    expect((await c.put("/learn/my-roadmap", bad)).statusCode).toBe(400);
    expect((await c.put("/learn/my-roadmap", { source: "manual" })).statusCode).toBe(400);
    expect((await c.put("/learn/my-roadmap", [])).statusCode).toBe(400);
  });

  it("keeps each student's roadmap to themselves", async () => {
    const a = client(h);
    await signUpAndVerify(h, a, { email: "a@college.edu" });
    await a.put("/learn/my-roadmap", roadmap);
    const b = client(h);
    await signUpAndVerify(h, b, { email: "b@college.edu" });
    expect((await b.get("/learn/my-roadmap")).json()).toEqual({ roadmap: null });
  });
});
