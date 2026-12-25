import { BANK_CARDS } from "@witness/content/bank";
import {
  DESK_COURSES,
  DESK_TASKS,
  COMPANY_SHEETS,
  INTERVIEW_TOPICS,
  topicById,
} from "@witness/content";
import { DESK_COURSE_IDS, buildDeskPlan } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { nextStep, nextUp, placeOf, routeFromSearch, searchFor, tasksById } from "./model";
import { ROADMAPS, planOf } from "./roadmaps";

describe("AI routes", () => {
  it("round-trips every part of the address", () => {
    const route = {
      tab: "hiring" as const,
      company: "flipkart",
      topic: "ml_basics" as const,
      setup: true,
    };
    expect(routeFromSearch(searchFor(route))).toEqual({
      ...route,
      course: undefined,
      lesson: undefined,
      task: undefined,
      roadmap: undefined,
      project: undefined,
    });
  });

  it("ignores what it doesn't know", () => {
    const route = routeFromSearch("?tab=nope&course=astrology&lesson=<script>");
    expect(route.tab).toBe("home");
    expect(route.course).toBeUndefined();
    expect(route.lesson).toBeUndefined();
  });

  it("goes home with a clean address", () => {
    expect(searchFor({ tab: "home" })).toBe("./");
  });
});

describe("course steps", () => {
  const first = DESK_COURSES.flatMap((c) => c.levels.flatMap((l) => l.modules)).find(
    (m) => m.ready,
  );

  it("finds where a lesson lives and what comes after it", () => {
    expect(first).toBeDefined();
    if (!first) return;
    const lesson = first.lessonIds[0] ?? "";
    expect(placeOf(lesson)?.kind).toBe("lesson");
    expect(nextStep(lesson)?.id).toBe(first.lessonIds[1] ?? first.taskIds[0]);
    const lastLesson = first.lessonIds[first.lessonIds.length - 1] ?? "";
    expect(nextStep(lastLesson)).toEqual({ kind: "task", id: first.taskIds[0] });
  });

  it("knows every task a ready module lists", () => {
    for (const course of DESK_COURSES)
      for (const level of course.levels)
        for (const module of level.modules)
          if (module.ready) for (const id of module.taskIds) expect(tasksById.has(id)).toBe(true);
    // The foundry's problems among them are the ones the modules use.
    const own = [...tasksById.keys()].filter((id) => !id.startsWith("pf-"));
    expect(own.length).toBe(DESK_TASKS.length + BANK_CARDS.length);
  });

  it("suggests the first unfinished step of the plan, skipping checks first", () => {
    const plan = buildDeskPlan({
      track: "ai_ml",
      goals: ["placement"],
      role: "ml_engineer",
      companies: [],
      knows: ["python"],
      start: "known",
      hours: "h10",
      deadline: "none",
      style: "logic_first",
      compute: "colab",
    });
    const state = {
      available: true,
      answers: {},
      completedAt: "2026-12-01T00:00:00Z",
      plan,
      progress: { lessons: [], labs: [], tasks: {} },
    };
    const next = nextUp(state);
    expect(next).not.toBeNull();
    // Python is a check for this student, so the next step is in the first full course.
    const firstFull = plan.courses.find((c) => c.pace !== "check");
    expect(next?.course).toBe(DESK_COURSES.find((c) => c.id === firstFull?.id)?.title);
  });
});

describe("roadmaps", () => {
  it("each makes a plan of courses in a valid order", () => {
    for (const roadmap of ROADMAPS) {
      const plan = planOf(roadmap);
      expect(plan.courses.length).toBeGreaterThan(0);
      for (const course of plan.courses) expect(DESK_COURSE_IDS).toContain(course.id);
      for (const topic of roadmap.topics) expect(topicById(topic)).toBeDefined();
    }
  });

  it("have unique ids", () => {
    expect(new Set(ROADMAPS.map((r) => r.id)).size).toBe(ROADMAPS.length);
  });
});

describe("interview sheets", () => {
  it("cover at least forty companies, each with real topics", () => {
    expect(COMPANY_SHEETS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(COMPANY_SHEETS.map((c) => c.id)).size).toBe(COMPANY_SHEETS.length);
    for (const sheet of COMPANY_SHEETS) {
      expect(sheet.id).toMatch(/^[a-z0-9_-]+$/);
      expect(sheet.topics.length).toBeGreaterThan(0);
      for (const topic of sheet.topics) expect(topicById(topic)).toBeDefined();
    }
  });

  it("only point topics at courses that exist", () => {
    for (const topic of INTERVIEW_TOPICS) {
      expect(topic.questions.length).toBeGreaterThanOrEqual(3);
      for (const course of topic.courses) expect(DESK_COURSE_IDS).toContain(course);
      for (const question of topic.questions) expect(question.points.length).toBeGreaterThan(0);
    }
  });
});
