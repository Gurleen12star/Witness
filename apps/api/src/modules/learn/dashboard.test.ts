import type { OnboardingAnswers } from "@witness/shared";
import { getPracticeTask } from "@witness/content/practice";
import { PRACTICE_PRIVATE } from "@witness/content/practice/private";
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
  await signUpAndVerify(h, c, { email: `dash${students}@college.edu` });
  if (onboarded)
    expect((await c.post("/me/onboarding/complete", { answers })).statusCode).toBe(200);
  return c;
}

const DAY = 24 * 60 * 60;
const run = (c: ReturnType<typeof client>) =>
  c.post("/learn/runs", {
    refId: "html-1-1",
    mode: "lesson",
    files: { "index.html": "<p>hi</p>" },
    flowchart: null,
    results: [],
  });

describe("attendance", () => {
  it("needs a signed-in student", async () => {
    expect((await client(h).get("/learn/attendance")).statusCode).toBe(401);
  });

  it("starts empty", async () => {
    const c = await student();
    const response = await c.get("/learn/attendance");
    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.json().attendance).toMatchObject({
      days: [],
      current: 0,
      longest: 0,
      present: 0,
      today: "2026-12-07",
    });
  });

  it("marks each day the student ran code or finished a lesson, by India's calendar", async () => {
    const c = await student();
    // 06:00 UTC on 7 December is 11:30 in India.
    expect((await run(c)).statusCode).toBe(200);
    expect((await run(c)).statusCode).toBe(200);
    h.clock.advance(DAY);
    expect((await c.post("/learn/lessons/html-1-1/complete")).statusCode).toBe(200);
    h.clock.advance(DAY);
    // 8 December 20:00 UTC would be 9 December 01:30 in India: that's the 9th.
    const { attendance } = (await c.get("/learn/attendance")).json();
    expect(attendance.days).toEqual([
      { date: "2026-12-07", count: 2 },
      { date: "2026-12-08", count: 1 },
    ]);
    expect(attendance.today).toBe("2026-12-09");
    // Nothing yet today, so the streak still counts up to yesterday.
    expect(attendance.current).toBe(2);
    expect(attendance.longest).toBe(2);
    h.clock.advance(DAY);
    expect((await c.get("/learn/attendance")).json().attendance.current).toBe(0);
  });

  it("counts a late-night run on the next Indian day", async () => {
    const c = await student();
    h.clock.advance(14 * 60 * 60); // 20:00 UTC, 01:30 the next day in India
    await run(c);
    const { attendance } = (await c.get("/learn/attendance")).json();
    expect(attendance.days).toEqual([{ date: "2026-12-08", count: 1 }]);
  });

  it("never shows another student's days", async () => {
    const a = await student();
    await run(a);
    const b = await student();
    expect((await b.get("/learn/attendance")).json().attendance.days).toEqual([]);
  });
});

describe("the catalog and enrolments", () => {
  it("lists every course of the track, the student's path and the paths through it", async () => {
    const c = await student();
    const { catalog } = (await c.get("/learn/catalog")).json();
    expect(catalog.courses.map((course: { id: string }) => course.id)).toContain("spring_boot");
    expect(catalog.path).toEqual([
      "html",
      "git",
      "css",
      "javascript",
      "react",
      "node_express",
      "postgresql",
    ]);
    expect(catalog.enrolled).toEqual([]);
    expect(catalog.bundles.map((bundle: { id: string }) => bundle.id)).toEqual([
      "fullstack",
      "frontend",
      "backend",
    ]);
    // Outlines only: test questions never leave the server.
    expect(JSON.stringify(catalog)).not.toContain("html-ft-1");
  });

  it("adds courses to the workspace, in order, once each, and skips ones in the plan", async () => {
    const c = await student();
    const first = await c.post("/learn/enrolments", { courses: ["mongodb", "react", "vue"] });
    expect(first.statusCode).toBe(200);
    expect(first.json().enrolled).toEqual(["mongodb", "vue"]);
    expect((await c.post("/learn/enrolments", { courses: ["vue"] })).json().enrolled).toEqual([
      "mongodb",
      "vue",
    ]);
    const { workspace } = (await c.get("/learn/workspace")).json();
    expect(workspace.courses.map((course: { id: string }) => course.id)).toEqual([
      "html",
      "git",
      "css",
      "javascript",
      "react",
      "node_express",
      "postgresql",
      "mongodb",
      "vue",
    ]);
  });

  it("refuses unknown courses and bad bodies", async () => {
    const c = await student();
    expect((await c.post("/learn/enrolments", { courses: ["cobol"] })).statusCode).toBe(404);
    expect((await c.post("/learn/enrolments", { courses: [] })).statusCode).toBe(400);
    expect((await c.post("/learn/enrolments", { courses: ["DROP TABLE"] })).statusCode).toBe(400);
    expect((await c.post("/learn/enrolments", {})).statusCode).toBe(400);
  });

  it("needs a finished plan", async () => {
    const c = await student(false);
    expect((await c.get("/learn/catalog")).statusCode).toBe(409);
    expect((await c.post("/learn/enrolments", { courses: ["vue"] })).statusCode).toBe(409);
  });
});

describe("practice", () => {
  const id = "p-js-two-sum";
  const task = getPracticeTask(id);
  const secret = PRACTICE_PRIVATE[id];
  if (!task || !secret) throw new Error(`${id} is missing`);

  it("lists every problem, and the student's status on the ones tried", async () => {
    const c = await student();
    const before = (await c.get("/learn/practice")).json();
    expect(before.problems.length).toBe(Object.keys(PRACTICE_PRIVATE).length);
    expect(before.problems[0]).toMatchObject({ number: 1, courseId: "html" });
    expect(before.status).toEqual({});
    expect(JSON.stringify(before)).not.toContain("seen.has(need)");
  });

  it("opens a problem like a task, without its answer, and grades it on the server", async () => {
    const c = await student();
    const opened = await c.get(`/learn/tasks/${id}`);
    expect(opened.statusCode).toBe(200);
    expect(opened.json().task).toMatchObject({ id, title: "Two sum", flowchartRequired: false });
    expect(JSON.stringify(opened.json())).not.toContain("seen.has(need)");

    const wrong = await c.post(`/learn/tasks/${id}/submit`, {
      files: task.starter,
      flowchart: null,
    });
    expect(wrong.statusCode).toBe(200);
    expect(wrong.json().submission.passed).toBe(false);

    const right = await c.post(`/learn/tasks/${id}/submit`, {
      files: secret.solution,
      flowchart: null,
    });
    expect(right.json().submission).toMatchObject({ passed: true, solved: true });
    const { status } = (await c.get("/learn/practice")).json();
    expect(status[id]).toMatchObject({ solved: true });
    expect(status[id].points).toBeGreaterThan(0);

    // A practice submission is a day of learning, too.
    expect((await c.get("/learn/attendance")).json().attendance.present).toBe(1);
  });

  it("gives hints, saves drafts and keeps runs for practice problems", async () => {
    const c = await student();
    expect((await c.post(`/learn/tasks/${id}/hints`)).json().hint.number).toBe(1);
    expect(
      (
        await c.put(`/learn/tasks/${id}/draft`, {
          files: { "script.js": "// mine" },
          flowchart: null,
        })
      ).statusCode,
    ).toBe(204);
    expect((await c.get(`/learn/tasks/${id}`)).json().progress.draft.files["script.js"]).toBe(
      "// mine",
    );
    expect(
      (
        await c.post("/learn/runs", {
          refId: id,
          mode: "task",
          files: { "script.js": "1" },
          flowchart: null,
          results: [],
        })
      ).statusCode,
    ).toBe(200);
  });

  it("doesn't know problems that don't exist", async () => {
    const c = await student();
    expect((await c.get("/learn/tasks/p-js-nope")).statusCode).toBe(404);
  });
});

describe("the profile", () => {
  it("shows the account, role and plan", async () => {
    const c = await student();
    const response = await c.get("/me/profile");
    expect(response.statusCode).toBe(200);
    const { profile } = response.json();
    expect(profile).toMatchObject({
      email: expect.stringMatching(/@college\.edu$/),
      details: { college: null, city: null, about: null, github: null },
      plan: {
        stack: { frontend: "react", backend: "node_express", database: "postgresql" },
        decided: true,
        modules: expect.arrayContaining([expect.objectContaining({ id: expect.any(String) })]),
        startModule: expect.any(String),
        dailyMinutes: expect.any(Number),
        pace: { status: expect.any(String) },
      },
    });
    expect(new Date(profile.joinedAt).toString()).not.toBe("Invalid Date");
  });

  it("saves only what changed, trims it, and clears empty fields", async () => {
    const c = await student();
    const saved = await c.patch("/me/profile", {
      name: "  Asha Rao ",
      college: "COEP Technological University",
      city: "Pune",
      github: "@asha-rao",
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json().profile).toMatchObject({
      name: "Asha Rao",
      details: {
        college: "COEP Technological University",
        city: "Pune",
        about: null,
        github: "asha-rao",
      },
    });
    const next = await c.patch("/me/profile", { city: "", about: "Learning React." });
    expect(next.json().profile.details).toEqual({
      college: "COEP Technological University",
      city: null,
      about: "Learning React.",
      github: "asha-rao",
    });
    expect((await c.get("/auth/session")).json().user.name).toBe("Asha Rao");
  });

  it("refuses what isn't allowed", async () => {
    const c = await student();
    expect((await c.patch("/me/profile", { name: "  " })).statusCode).toBe(400);
    expect((await c.patch("/me/profile", { about: "x".repeat(281) })).statusCode).toBe(400);
    expect((await c.patch("/me/profile", { github: "not a name!" })).statusCode).toBe(400);
    expect((await c.patch("/me/profile", { email: "x@y.z" })).statusCode).toBe(400);
    expect((await client(h).get("/me/profile")).statusCode).toBe(401);
  });
});
