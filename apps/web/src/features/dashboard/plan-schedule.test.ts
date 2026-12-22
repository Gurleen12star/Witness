import { describe, expect, it } from "vitest";
import type { Plan } from "@witness/shared";
import { schedule, weekSpan } from "./plan-schedule";

const plan = (dailyMinutes: number, hours: number[]): Plan =>
  ({
    version: 1,
    level: "foundation",
    stack: { frontend: "react", backend: "node_express", database: "postgresql" },
    decided: true,
    modules: hours.map((h, i) => ({ id: `m${i}`, label: `Module ${i}`, pace: "full", hours: h })),
    startModule: "m0",
    firstLesson: "x",
    dailyMinutes,
    totalHours: hours.reduce((a, b) => a + b, 0),
    weeks: 1,
    deadlineWeeks: null,
    pace: { status: "no_deadline" },
  }) as Plan;

describe("schedule", () => {
  it("lays modules one after another at six days a week", () => {
    // 60 minutes a day is 6 hours a week.
    const steps = schedule(plan(60, [6, 12, 3, 3]));
    expect(steps.map((s) => [s.fromWeek, s.toWeek])).toEqual([
      [1, 1],
      [2, 3],
      [4, 4],
      [4, 4],
    ]);
    expect(steps[0]?.start).toBe(true);
    expect(steps[1]?.start).toBe(false);
  });

  it("never gives a module an empty span", () => {
    const steps = schedule(plan(120, [1, 1, 1]));
    for (const step of steps) expect(step.toWeek).toBeGreaterThanOrEqual(step.fromWeek);
  });

  it("survives a zero daily target", () => {
    const steps = schedule(plan(0, [2]));
    expect(steps[0]?.toWeek).toBeGreaterThan(0);
  });

  it("writes week spans", () => {
    expect(weekSpan({ fromWeek: 2, toWeek: 2 })).toBe("Week 2");
    expect(weekSpan({ fromWeek: 2, toWeek: 5 })).toBe("Weeks 2–5");
  });
});
