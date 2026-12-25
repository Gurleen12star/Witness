import { DESK_TRACK_IDS } from "./desk/tracks.js";
import { describe, expect, it } from "vitest";
import {
  BACKENDS,
  buildPlan,
  COLLEGE_INTENTS,
  DAILY_TARGETS,
  DATABASES,
  DEADLINES,
  decideStack,
  EXPERIENCE,
  FRONTENDS,
  GOALS,
  LEARNING_TRACKS,
  levelFor,
  readAnswers,
  readDraft,
  STACK_MODES,
  STYLES,
  TARGETS,
  WEB_LEVELS,
  type OnboardingAnswers,
} from "./index.js";

const complete: OnboardingAnswers = {
  intent: "learn",
  track: "full_stack",
  experience: "none",
  webLevel: "new",
  goals: ["foundations", "placement"],
  target: "product",
  style: "code",
  daily: "min_30",
  deadline: "months_6",
  stackMode: "decide",
};

describe("questionnaire options", () => {
  const lists = [
    COLLEGE_INTENTS,
    LEARNING_TRACKS,
    EXPERIENCE,
    WEB_LEVELS,
    GOALS,
    TARGETS,
    STYLES,
    DAILY_TARGETS,
    DEADLINES,
    STACK_MODES,
    FRONTENDS,
    BACKENDS,
    DATABASES,
  ];

  it("never repeat an id and use ids safe to store", () => {
    for (const list of lists) {
      const ids = list.map((option) => option.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9_]{1,31}$/);
    }
  });

  it("has a line under every option", () => {
    for (const option of lists.flat()) expect(option.description.length).toBeGreaterThan(5);
  });

  it("opens Start learning, and every track: full stack here, the others on their own pages", () => {
    expect(COLLEGE_INTENTS.filter((i) => !("soon" in i && i.soon)).map((i) => i.id)).toEqual([
      "learn",
    ]);
    expect(LEARNING_TRACKS.flatMap((t) => ("desk" in t ? [t.desk] : []))).toEqual(
      expect.arrayContaining([...DESK_TRACK_IDS]),
    );
    expect(LEARNING_TRACKS.filter((t) => !("desk" in t)).map((t) => t.id)).toEqual(["full_stack"]);
    expect(readDraft({ intent: "learn", track: "dsa" }).ok).toBe(false);
  });
});

describe("readDraft", () => {
  it("accepts partial answers and keeps only known fields", () => {
    expect(readDraft({ intent: "learn", experience: "basics", extra: "ignored" })).toEqual({
      ok: true,
      draft: { intent: "learn", experience: "basics" },
    });
    expect(readDraft({})).toEqual({ ok: true, draft: {} });
  });

  it("refuses made-up answers and options that aren't open yet", () => {
    expect(readDraft({ experience: "wizard" })).toMatchObject({ ok: false, field: "experience" });
    expect(readDraft({ intent: "exams" })).toMatchObject({ ok: false, field: "intent" });
    expect(readDraft({ track: "hft" })).toMatchObject({ ok: false, field: "track" });
    expect(readDraft(null)).toMatchObject({ ok: false });
    expect(readDraft([])).toMatchObject({ ok: false });
  });

  it("allows up to two different goals", () => {
    expect(readDraft({ goals: ["placement", "freelance"] })).toMatchObject({ ok: true });
    expect(readDraft({ goals: ["placement", "freelance", "internship"] })).toMatchObject({
      ok: false,
      field: "goals",
    });
    expect(readDraft({ goals: ["placement", "placement"] })).toMatchObject({
      ok: false,
      field: "goals",
    });
    expect(readDraft({ goals: "placement" })).toMatchObject({ ok: false, field: "goals" });
  });

  it("checks each part of a chosen stack", () => {
    expect(readDraft({ stack: { frontend: "react" } })).toEqual({
      ok: true,
      draft: { stack: { frontend: "react" } },
    });
    expect(readDraft({ stack: { backend: "rails" } })).toMatchObject({
      ok: false,
      field: "backend",
    });
    expect(readDraft({ stack: "react" })).toMatchObject({ ok: false, field: "stack" });
  });
});

describe("readAnswers", () => {
  it("accepts a complete questionnaire", () => {
    expect(readAnswers(complete)).toEqual({ ok: true, answers: complete });
  });

  it("names the first unanswered question, in the order they're asked", () => {
    const { deadline: _deadline, stackMode: _mode, ...rest } = complete;
    expect(readAnswers(rest)).toMatchObject({ ok: false, field: "deadline" });
    expect(readAnswers({ ...complete, goals: [] })).toMatchObject({ ok: false, field: "goals" });
  });

  it("needs all three parts when the student chooses the stack, and ignores them otherwise", () => {
    expect(
      readAnswers({ ...complete, stackMode: "choose", stack: { frontend: "vue" } }),
    ).toMatchObject({
      ok: false,
      field: "backend",
    });
    const chosen = {
      ...complete,
      stackMode: "choose",
      stack: { frontend: "vue", backend: "django", database: "mysql" },
    };
    expect(readAnswers(chosen)).toEqual({ ok: true, answers: chosen });
    expect(readAnswers({ ...complete, stack: { frontend: "vue" } })).toEqual({
      ok: true,
      answers: complete,
    });
  });
});

describe("the plan", () => {
  it("decides the stack from the target companies", () => {
    expect(decideStack({ target: "service", goals: ["placement"] })).toEqual({
      frontend: "angular",
      backend: "spring_boot",
      database: "mysql",
    });
    expect(decideStack({ target: "product", goals: ["placement"] })).toEqual({
      frontend: "react",
      backend: "node_express",
      database: "postgresql",
    });
    expect(decideStack({ target: "startups", goals: ["internship"] })).toEqual({
      frontend: "nextjs",
      backend: "node_express",
      database: "postgresql",
    });
    expect(decideStack({ target: "not_sure", goals: ["foundations"] })).toEqual({
      frontend: "react",
      backend: "node_express",
      database: "mongodb",
    });
  });

  it("lets goals adjust the pick, except for service companies", () => {
    expect(decideStack({ target: "not_sure", goals: ["freelance"] })).toEqual({
      frontend: "nextjs",
      backend: "node_express",
      database: "postgresql",
    });
    expect(decideStack({ target: "product", goals: ["own_project"] })).toEqual({
      frontend: "nextjs",
      backend: "node_express",
      database: "postgresql",
    });
    expect(decideStack({ target: "service", goals: ["freelance", "own_project"] })).toMatchObject({
      frontend: "angular",
    });
  });

  it("starts beginners from the first line, and moves experienced students ahead", () => {
    expect(levelFor({ experience: "none", webLevel: "new" })).toBe("foundation");
    expect(levelFor({ experience: "copied", webLevel: "new" })).toBe("foundation");
    expect(levelFor({ experience: "basics", webLevel: "new" })).toBe("fast_track");
    expect(levelFor({ experience: "none", webLevel: "html_css" })).toBe("fast_track");
    expect(levelFor({ experience: "built", webLevel: "javascript" })).toBe("advanced");
  });

  it("gives a beginner every module in full, starting with HTML lecture 1", () => {
    const plan = buildPlan(complete);
    expect(plan.level).toBe("foundation");
    expect(plan.modules.map((m) => m.label)).toEqual([
      "HTML",
      "CSS",
      "JavaScript",
      "React",
      "Node.js and Express",
      "PostgreSQL",
      "Git and deployment",
    ]);
    expect(plan.modules.every((m) => m.pace === "full")).toBe(true);
    expect(plan.startModule).toBe("html");
    expect(plan.firstLesson).toBe("HTML, lecture 1: your first web page");
    expect(plan.decided).toBe(true);
  });

  it("turns what an advanced student knows into short checks, and starts at the new part", () => {
    const plan = buildPlan({ ...complete, experience: "built", webLevel: "frameworks" });
    expect(plan.modules.filter((m) => m.pace === "check").map((m) => m.id)).toEqual([
      "html",
      "css",
      "javascript",
    ]);
    expect(plan.startModule).toBe("frontend");
    expect(plan.totalHours).toBeLessThan(buildPlan(complete).totalHours);
  });

  it("uses the student's own stack when they chose it", () => {
    const plan = buildPlan({
      ...complete,
      stackMode: "choose",
      stack: { frontend: "angular", backend: "django", database: "mysql" },
    });
    expect(plan.decided).toBe(false);
    expect(plan.modules.slice(3, 6).map((m) => m.label)).toEqual([
      "Angular",
      "Python and Django",
      "MySQL",
    ]);
  });

  it("says whether the daily target meets the deadline, and what would", () => {
    expect(buildPlan({ ...complete, deadline: "none" }).pace).toEqual({ status: "no_deadline" });
    expect(buildPlan({ ...complete, daily: "min_120", deadline: "months_6" }).pace).toEqual({
      status: "on_track",
    });
    const tight = buildPlan({ ...complete, daily: "min_15", deadline: "weeks_6" });
    expect(tight.pace.status).toBe("tight");
    if (tight.pace.status === "tight") {
      expect(tight.pace.minutesNeeded % 5).toBe(0);
      // The suggestion really is enough.
      expect(tight.pace.minutesNeeded * 6 * 6).toBeGreaterThanOrEqual(tight.totalHours * 60);
    }
  });

  it("is the same plan for the same answers", () => {
    expect(buildPlan(complete)).toEqual(buildPlan({ ...complete }));
  });
});
