import { describe, expect, it } from "vitest";
import {
  AI_COURSE_IDS,
  AI_COURSES_INFO,
  AI_ROLES,
  buildAiPlan,
  orderCourses,
  prerequisitesOf,
  readAiAnswers,
  readAiDraft,
  ROLE_COURSES,
  type AiAnswers,
} from "./ai.js";

const base: AiAnswers = {
  track: "ai_ml",
  goals: ["placement"],
  role: "ai_engineer",
  companies: [],
  knows: [],
  start: "beginning",
  hours: "h10",
  deadline: "m6",
  style: "logic_first",
  compute: "colab",
};

describe("the AI course map", () => {
  it("has no course that needs itself, directly or through others", () => {
    for (const id of AI_COURSE_IDS) expect(prerequisitesOf(id)).not.toContain(id);
  });

  it("only points at courses that exist", () => {
    for (const id of AI_COURSE_IDS)
      for (const need of AI_COURSES_INFO[id].needs) expect(AI_COURSE_IDS).toContain(need);
  });

  it("lists prerequisites deepest first", () => {
    const needs = prerequisitesOf("agents");
    expect(needs.indexOf("python_ml")).toBeLessThan(needs.indexOf("ml"));
    expect(needs.indexOf("dl")).toBeLessThan(needs.indexOf("nlp"));
    expect(needs.at(-1)).toBe("genai");
  });

  it("orders any set so each course follows what it needs", () => {
    const order = orderCourses([
      "agents",
      "python_ml",
      "genai",
      "nlp",
      "dl",
      "ml",
      "maths_ml",
      "stats_ml",
      "data_analysis",
    ]);
    for (const id of order)
      for (const need of AI_COURSES_INFO[id].needs)
        if (order.includes(need)) expect(order.indexOf(need)).toBeLessThan(order.indexOf(id));
  });

  it("gives every role a path that names only real courses", () => {
    for (const role of AI_ROLES)
      for (const id of ROLE_COURSES[role.id]) expect(AI_COURSE_IDS).toContain(id);
  });
});

describe("reading answers", () => {
  it("accepts a partial draft and keeps what was given", () => {
    expect(readAiDraft({ track: "data_science", knows: ["python"] })).toEqual({
      ok: true,
      draft: { track: "data_science", knows: ["python"] },
    });
  });

  it.each([
    [{ track: "full_stack" }, "track"],
    [{ role: "astronaut" }, "role"],
    [{ goals: ["placement", "placement"] }, "goals"],
    [{ goals: ["placement", "internship", "gate", "projects"] }, "goals"],
    [{ companies: ["Bad Id!"] }, "companies"],
    [{ companies: ["a1", "b2", "c3", "d4", "e5", "f6"] }, "companies"],
    [{ startCourse: "cooking" }, "startCourse"],
    [{ custom: ["ml", "ml"] }, "custom"],
    [[], "track"],
  ])("refuses %j at %s", (input, field) => {
    expect(readAiDraft(input)).toMatchObject({ ok: false, field });
  });

  it("asks for the course when starting from one", () => {
    expect(readAiAnswers({ ...base, start: "course" })).toMatchObject({
      ok: false,
      field: "startCourse",
    });
  });

  it("asks for courses when building a custom track", () => {
    expect(readAiAnswers({ ...base, start: "custom", custom: [] })).toMatchObject({
      ok: false,
      field: "custom",
    });
  });

  it("drops a start course that doesn't apply", () => {
    const read = readAiAnswers({ ...base, startCourse: "nlp" });
    expect(read.ok).toBe(true);
    expect(read.ok ? read.answers.startCourse : "unread").toBeUndefined();
  });
});

describe("the plan", () => {
  it("follows the role's path, in order, from the beginning", () => {
    const plan = buildAiPlan(base);
    expect(plan.courses.map((course) => course.id)).toEqual(ROLE_COURSES.ai_engineer);
    expect(plan.courses.every((course) => course.pace === "full")).toBe(true);
    expect(plan.startCourse).toBe("python_ml");
  });

  it("turns what the student knows into short checks, and starts after them", () => {
    const plan = buildAiPlan({ ...base, start: "known", knows: ["python", "maths"] });
    expect(plan.courses.find((c) => c.id === "python_ml")?.pace).toBe("check");
    expect(plan.courses.find((c) => c.id === "maths_ml")?.hours).toBe(1);
    expect(plan.startCourse).toBe("stats_ml");
  });

  it("ignores what they know when they asked to start from the beginning", () => {
    const plan = buildAiPlan({ ...base, knows: ["python"] });
    expect(plan.courses[0]?.pace).toBe("full");
  });

  it("starts straight at a course, with refreshers for what it needs", () => {
    const plan = buildAiPlan({
      ...base,
      start: "course",
      startCourse: "nlp",
      knows: ["python", "ml"],
    });
    const ids = plan.courses.map((c) => c.id);
    expect(ids.indexOf("dl")).toBeLessThan(ids.indexOf("nlp"));
    expect(plan.courses.find((c) => c.id === "dl")?.pace).toBe("refresher");
    expect(plan.courses.find((c) => c.id === "python_ml")?.pace).toBe("check");
    expect(plan.courses.find((c) => c.id === "nlp")?.pace).toBe("full");
    expect(plan.startCourse).not.toBe("python_ml");
  });

  it("orders a custom track and adds what's missing, saying why", () => {
    const plan = buildAiPlan({ ...base, start: "custom", custom: ["agents", "python_ml"] });
    const ids = plan.courses.map((c) => c.id);
    expect(ids[0]).toBe("python_ml");
    expect(ids.at(-1)).toBe("agents");
    expect(plan.courses.find((c) => c.id === "genai")?.reason).toMatch(/Needed for/);
  });

  it("adds GATE's subjects for a GATE goal", () => {
    const plan = buildAiPlan({
      ...base,
      role: "data_analyst",
      track: "data_science",
      goals: ["gate"],
    });
    for (const id of ["maths_ml", "stats_ml", "ml", "dl"])
      expect(plan.courses.map((c) => c.id)).toContain(id);
  });

  it("says when the deadline is tight, and what would make it", () => {
    const plan = buildAiPlan({ ...base, hours: "h3", deadline: "m1" });
    expect(plan.pace).toEqual({ status: "tight", hoursNeeded: Math.ceil(plan.totalHours / 4) });
    expect(buildAiPlan({ ...base, deadline: "none" }).pace).toEqual({ status: "no_deadline" });
  });

  it("keeps GPU tasks out of a laptop-only plan", () => {
    expect(buildAiPlan({ ...base, compute: "laptop" }).gpuTasks).toBe(false);
    expect(buildAiPlan(base).gpuTasks).toBe(true);
  });

  it("is pure: the same answers give the same plan", () => {
    expect(buildAiPlan(base)).toEqual(buildAiPlan({ ...base }));
  });
});

describe("Let Witness choose", () => {
  const base = {
    track: "ai_ml" as const,
    goals: ["company" as const],
    role: "ml_engineer" as const,
    companies: ["flipkart", "nvidia"],
    knows: ["python" as const],
    start: "witness" as const,
    hours: "h10" as const,
    deadline: "m6" as const,
    style: "logic_first" as const,
    compute: "colab" as const,
  };

  it("adds what the target companies lean on, and says why", () => {
    const plan = buildAiPlan(base);
    const ids = plan.courses.map((c) => c.id);
    expect(ids).toContain("recsys");
    expect(ids).toContain("cv");
    expect(plan.courses.find((c) => c.id === "recsys")?.reason).toBe(
      "Your target companies use it",
    );
  });

  it("turns what's known into checks and groundwork into refreshers for confident students", () => {
    const plan = buildAiPlan({ ...base, level: "strong" });
    expect(plan.courses.find((c) => c.id === "python_ml")?.pace).toBe("check");
    expect(plan.courses.find((c) => c.id === "maths_ml")?.pace).toBe("refresher");
    expect(
      buildAiPlan({ ...base, level: "new" }).courses.find((c) => c.id === "maths_ml")?.pace,
    ).toBe("full");
  });

  it("notes the framework on deep learning courses", () => {
    const plan = buildAiPlan({ ...base, framework: "pytorch" });
    expect(plan.courses.find((c) => c.id === "dl")?.reason).toMatch(/PyTorch/);
  });

  it("keeps level and framework through the draft reader", () => {
    const read = readAiAnswers({ ...base, level: "some", framework: "tensorflow" });
    expect(read.ok && read.answers.level).toBe("some");
    expect(readAiDraft({ level: "expert" }).ok).toBe(false);
  });
});
