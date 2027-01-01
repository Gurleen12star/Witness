import { describe, expect, it } from "vitest";
import { ALL_COURSES } from "../all-courses.js";
import { AI_HINDI } from "./ai.js";
import { AI_MORE_HINDI } from "./ai-more.js";
import { CORE_HINDI } from "./core.js";
import { hindiFor } from "./index.js";
import { WEB_HINDI } from "./web.js";

const modules = ALL_COURSES.flatMap((course) =>
  course.levels.flatMap((level) =>
    level.modules.map((module) => ({ course: course.id, id: module.id })),
  ),
);

describe("the modules in Hindi", () => {
  it("has every module, and nothing for a module that doesn't exist", async () => {
    const missing: string[] = [];
    for (const { course, id } of modules) if (!(await hindiFor(course, id))) missing.push(id);
    expect(missing).toEqual([]);
    const known = new Set(modules.map((module) => module.id));
    const written = [WEB_HINDI, AI_HINDI, AI_MORE_HINDI, CORE_HINDI].flatMap(Object.keys);
    expect(written.filter((id) => !known.has(id))).toEqual([]);
    expect(written).toHaveLength(known.size);
  });
  it("is Hindi, a few sentences long, with no gaps left to fill", async () => {
    for (const { course, id } of modules) {
      const text = (await hindiFor(course, id)) ?? "";
      expect(text.length, id).toBeGreaterThan(110);
      expect(text.length, id).toBeLessThan(420);
      expect((text.match(/[\u0900-\u097F]/g) ?? []).length / text.length, id).toBeGreaterThan(0.3);
      expect(text, id).not.toMatch(/\{\w+\}|  /);
      expect(text, id).toMatch(/[।?)]$/);
    }
  });
});
