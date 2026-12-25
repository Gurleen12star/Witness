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

  it("keeps the AI roadmap apart from the full stack one", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "both@college.edu" });
    await c.put("/learn/my-roadmap", roadmap);
    const made = await c.post("/learn/my-roadmap/customize?track=ai_ml", {
      text: "Machine Learning Lab\nUnit 1: Linear regression, decision trees\nUnit 2: K-means clustering",
      prefs: { examDate: null, hoursPerWeek: 6, goal: "top", focus: [1], done: [], notes: "" },
    });
    expect(made.statusCode).toBe(200);
    expect(made.json().roadmap.steps[0].moduleIds).toContain("ai-ml-2");
    expect((await c.get("/learn/my-roadmap")).json().roadmap.title).toBe("FSD lab");
    expect((await c.get("/learn/my-roadmap?track=ai_ml")).json().roadmap.title).toBe(
      "Machine Learning Lab",
    );
    // Each track accepts only its own modules, and only the two tracks exist.
    expect((await c.put("/learn/my-roadmap?track=ai_ml", roadmap)).statusCode).toBe(400);
    expect((await c.get("/learn/my-roadmap?track=maths")).statusCode).toBe(400);
    await c.delete("/learn/my-roadmap?track=ai_ml");
    expect((await c.get("/learn/my-roadmap?track=ai_ml")).json()).toEqual({ roadmap: null });
    expect((await c.get("/learn/my-roadmap")).json().roadmap.title).toBe("FSD lab");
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

const SYLLABUS = `Web Technologies
Unit 1: HTML basics - headings, lists, forms, tables
Unit 2: CSS - selectors, box model, flexbox, grid
Unit 3: JavaScript - variables, functions, events, DOM
Unit 4: XML - DTD, XSLT`;

const prefs = {
  examDate: "2027-03-01",
  hoursPerWeek: 6,
  goal: "top",
  focus: [2],
  done: [0],
  notes: "I am weak at JavaScript",
};

describe("customising my roadmap", () => {
  it("needs a signed-in student", async () => {
    const res = await client(h).post("/learn/my-roadmap/customize", { text: SYLLABUS, prefs });
    expect(res.statusCode).toBe(401);
  });

  it("reads the syllabus on the server, plans every unit and saves it", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "plan@college.edu" });
    const res = await c.post("/learn/my-roadmap/customize", { text: SYLLABUS, prefs });
    expect(res.statusCode).toBe(200);
    const { roadmap, polished } = res.json();
    expect(polished).toBe(false);
    expect(roadmap.steps.length).toBeGreaterThanOrEqual(4);
    for (const step of roadmap.steps) {
      expect(step.plan.toWeek).toBeGreaterThanOrEqual(step.plan.fromWeek);
      expect(step.plan.tip.length).toBeGreaterThan(5);
    }
    expect(roadmap.steps[0].plan.done).toBe(true);
    expect(roadmap.steps[2].plan.focus).toBe(true);
    expect(roadmap.prefs).toMatchObject({ hoursPerWeek: 6, goal: "top" });
    expect(roadmap.summary.text).toMatch(/hours a week/);
    // It's the saved roadmap now.
    expect((await c.get("/learn/my-roadmap")).json().roadmap).toEqual(roadmap);
  });

  it("refuses text with no topics, bad answers and oversized bodies", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "bad-plan@college.edu" });
    expect((await c.post("/learn/my-roadmap/customize", { text: "hello", prefs })).statusCode).toBe(
      400,
    );
    expect(
      (
        await c.post("/learn/my-roadmap/customize", {
          text: SYLLABUS,
          prefs: { ...prefs, hoursPerWeek: 0 },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await c.post("/learn/my-roadmap/customize", {
          text: SYLLABUS,
          prefs: { ...prefs, focus: [99] },
        })
      ).statusCode,
    ).toBe(400);
    expect((await c.post("/learn/my-roadmap/customize", { prefs })).statusCode).toBe(400);
  });
});

describe("customising with the language model", () => {
  let hai: Harness;
  let replies: string[] = [];
  beforeAll(async () => {
    hai = await createHarness({ ai: { chat: () => Promise.resolve(replies.shift() ?? "{}") } });
  });
  afterAll(() => hai.close());

  it("takes the model's tips but never its numbers, and falls back on a bad reply", async () => {
    const c = client(hai);
    await signUpAndVerify(hai, c, { email: "ai-plan@college.edu" });
    const first = (await c.post("/learn/my-roadmap/customize", { text: SYLLABUS, prefs })).json()
      .roadmap;
    const count = first.steps.length;
    replies = [
      JSON.stringify({
        summary: "A calm plan that leaves the last week for revision before your exam.",
        tips: Array.from({ length: count }, (_, i) => `Witty tip number ${i + 1} for you.`),
      }),
    ];
    const res = (await c.post("/learn/my-roadmap/customize", { text: SYLLABUS, prefs })).json();
    expect(res.polished).toBe(true);
    expect(res.roadmap.summary.text).toMatch(/calm plan/);
    expect(res.roadmap.steps[1].plan.tip).toBe("Witty tip number 2 for you.");
    expect(res.roadmap.steps.map((s: { plan: unknown }) => s.plan)).toHaveLength(count);
    expect(res.roadmap.steps[1].plan.hours).toBe(first.steps[1].plan.hours);

    replies = [JSON.stringify({ summary: "too few tips here", tips: ["one"] })];
    const fallback = (
      await c.post("/learn/my-roadmap/customize", { text: SYLLABUS, prefs })
    ).json();
    expect(fallback.polished).toBe(false);
    expect(fallback.roadmap.steps[1].plan.tip).toBe(first.steps[1].plan.tip);
  });
});
