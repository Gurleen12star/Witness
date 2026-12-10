import { describe, expect, it } from "vitest";
import { COURSES, ROADMAPS, roadmapCourses } from "./index.js";

describe("roadmaps", () => {
  it("each has a unique id and its own words", () => {
    const ids = ROADMAPS.map((roadmap) => roadmap.id);
    expect(new Set(ids).size).toBe(ids.length);
    const summaries = ROADMAPS.map((roadmap) => roadmap.summary);
    expect(new Set(summaries).size).toBe(summaries.length);
    const taglines = ROADMAPS.map((roadmap) => roadmap.tagline);
    expect(new Set(taglines).size).toBe(taglines.length);
  });

  it("only uses courses that exist, and every level has steps", () => {
    const known = new Set(COURSES.map((course) => course.id));
    for (const roadmap of ROADMAPS) {
      for (const id of roadmapCourses(roadmap))
        expect(known.has(id), `${roadmap.id}: ${id}`).toBe(true);
      for (const level of roadmap.levels) expect(level.steps.length, roadmap.id).toBeGreaterThan(0);
      expect(roadmap.outcomes.length).toBeGreaterThanOrEqual(3);
    }
  });
});
