import { describe, expect, it } from "vitest";
import { customizeRoadmap, stepHours, weeksUntil } from "./roadmap-custom.js";
import { readCustomRoadmap, readPrefs, type CustomRoadmap, type RoadmapPrefs } from "./syllabus.js";

const roadmap: CustomRoadmap = {
  version: 1,
  source: "syllabus",
  title: "Web Technologies",
  steps: [
    { title: "Unit 1: HTML", moduleIds: ["html-1", "html-2"], covered: ["forms"], missing: [] },
    { title: "Unit 2: CSS", moduleIds: ["css-1", "css-2"], covered: ["grid"], missing: ["SASS"] },
    { title: "Unit 3: XML", moduleIds: [], covered: [], missing: ["DTD", "XSLT"] },
  ],
};

const prefs = (over: Partial<RoadmapPrefs> = {}): RoadmapPrefs => ({
  examDate: null,
  hoursPerWeek: 5,
  goal: "top",
  focus: [],
  done: [],
  notes: "",
  ...over,
});

const now = new Date("2026-12-22T10:00:00Z");

describe("customizeRoadmap", () => {
  it("gives every step weeks, hours and a tip, in order", () => {
    const out = customizeRoadmap(roadmap, prefs(), now);
    const plans = out.steps.map((s) => s.plan!);
    expect(plans.map((p) => p.hours)).toEqual([5, 6, 2]);
    expect(plans.map((p) => [p.fromWeek, p.toWeek])).toEqual([
      [1, 1],
      [2, 3],
      [3, 3],
    ]);
    expect(out.summary?.totalHours).toBe(13);
    expect(out.summary?.weeks).toBe(3);
    expect(plans[2]?.tip).toMatch(/college notes/);
    expect(plans[1]?.tip).toMatch(/SASS/);
  });

  it("gives hard units more time and finished units a short revision", () => {
    const out = customizeRoadmap(roadmap, prefs({ focus: [0], done: [1] }), now);
    expect(out.steps[0]?.plan?.hours).toBe(7.5);
    expect(out.steps[0]?.plan?.focus).toBe(true);
    expect(out.steps[1]?.plan?.hours).toBe(1.8);
    expect(out.steps[1]?.plan?.done).toBe(true);
    expect(out.steps[1]?.plan?.tip).toMatch(/revise/);
    expect(out.summary?.text).toMatch(/1 unit you find hard has extra time/);
  });

  it("scales by goal", () => {
    const pass = customizeRoadmap(roadmap, prefs({ goal: "pass" }), now).summary!.totalHours;
    const top = customizeRoadmap(roadmap, prefs({ goal: "top" }), now).summary!.totalHours;
    const placement = customizeRoadmap(roadmap, prefs({ goal: "placement" }), now);
    expect(pass).toBeLessThan(top);
    expect(placement.summary!.totalHours).toBeGreaterThan(top);
    expect(placement.steps[0]?.plan?.tip).toMatch(/interview-style/);
  });

  it("says how many hours a week the exam needs when time is short", () => {
    // 13 hours at 1 hour a week is 13 weeks; the exam is 4 weeks away (3 usable).
    const out = customizeRoadmap(roadmap, prefs({ hoursPerWeek: 1, examDate: "2027-01-19" }), now);
    expect(out.summary?.weeksLeft).toBe(4);
    expect(out.summary?.hoursNeeded).toBe(5);
    expect(out.summary?.text).toMatch(/give it 5 hours a week/);
  });

  it("counts spare weeks when there's time", () => {
    const out = customizeRoadmap(roadmap, prefs({ examDate: "2027-03-02" }), now);
    expect(out.summary?.hoursNeeded).toBeNull();
    expect(out.summary?.text).toMatch(/to spare, and the last one is for revision/);
  });

  it("keeps a customised roadmap valid for the API's checker", () => {
    const out = customizeRoadmap(roadmap, prefs({ focus: [2], examDate: "2027-02-01" }), now);
    const read = readCustomRoadmap(JSON.parse(JSON.stringify(out)));
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.roadmap).toEqual(out);
  });

  it("is deterministic", () => {
    expect(customizeRoadmap(roadmap, prefs(), now)).toEqual(
      customizeRoadmap(roadmap, prefs(), now),
    );
  });
});

describe("weeksUntil and stepHours", () => {
  it("never goes below zero", () => {
    expect(weeksUntil("2026-01-01", now)).toBe(0);
    expect(weeksUntil(null, now)).toBeNull();
  });
  it("has a floor of half an hour", () => {
    const tiny = { title: "x", moduleIds: [], covered: [], missing: ["a"] };
    expect(stepHours(tiny, 0, prefs({ goal: "pass", done: [0] }))).toBe(0.5);
  });
});

describe("readPrefs", () => {
  it("accepts good answers and drops duplicate indexes", () => {
    expect(readPrefs({ ...prefs(), focus: [1, 1, 0] }, 3)?.focus).toEqual([0, 1]);
  });
  it.each([
    { hoursPerWeek: 0 },
    { hoursPerWeek: 61 },
    { hoursPerWeek: 2.5 },
    { goal: "win" },
    { focus: [3] },
    { done: [-1] },
    { examDate: "2027-13-45" },
    { examDate: "next week" },
    { notes: "x".repeat(301) },
  ])("rejects %o", (bad) => {
    expect(readPrefs({ ...prefs(), ...bad }, 3)).toBeNull();
  });
  it("rejects a roadmap whose step plan is broken", () => {
    const out = customizeRoadmap(roadmap, prefs(), now);
    const broken = JSON.parse(JSON.stringify(out));
    broken.steps[0].plan.toWeek = 0;
    broken.steps[0].plan.fromWeek = 2;
    expect(readCustomRoadmap(broken).ok).toBe(false);
  });
});
