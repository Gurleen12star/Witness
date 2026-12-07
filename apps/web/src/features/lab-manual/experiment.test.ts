import { describe, expect, it } from "vitest";
import {
  algorithm,
  checkAim,
  checkCondition,
  checkStep,
  programs,
  RESULTS,
  run,
  shapeQuestions,
  SHUFFLED,
} from "./experiment";

describe("lab manual experiment", () => {
  it("accepts only the aim that matches the problem, and points back to it otherwise", () => {
    expect(checkAim("largest")).toEqual({ ok: true });
    expect(checkAim(null)).toEqual({ ok: false });
    expect(checkAim("smallest").nudge).toMatch(/Read the problem/);
  });

  it("has every algorithm step once in the shuffle, and a nudge for each wrong pick", () => {
    expect([...SHUFFLED].sort()).toEqual(algorithm.map((_, index) => index));
    expect(SHUFFLED[0]).not.toBe(0);
    expect(checkStep(0, 0)).toEqual({ ok: true });
    expect(checkStep(1, 6).nudge).toMatch(/compare numbers you don't have/);
  });

  it("asks for the three shapes a practical file must get right", () => {
    expect(shapeQuestions.map((question) => question.shape)).toEqual([
      "io",
      "decision",
      "terminal",
    ]);
  });

  it("explains why the wrong conditions are wrong", () => {
    expect(checkCondition("b > c")).toEqual({ ok: true });
    expect(checkCondition("b < c").nudge).toMatch(/smaller/);
    expect(checkCondition("a > c").nudge).toMatch(/ruled out/);
  });

  it("has one blank in each program, on the line from step 4", () => {
    for (const lines of Object.values(programs)) {
      const blanks = lines.filter((line) => line.blank);
      expect(blanks).toHaveLength(1);
      expect(blanks[0]?.step).toBe(4);
    }
  });

  it("prints what the student's program would, ties included", () => {
    expect(run(12, 45, 7)).toBe("Largest is 45");
    expect(run(90, 2, 3)).toBe("Largest is 90");
    expect(run(1, 2, 3)).toBe("Largest is 3");
    expect(run(5, 5, 5)).toBe("Largest is 5");
  });

  it("has exactly one right result", () => {
    expect(RESULTS.filter((result) => result.ok)).toHaveLength(1);
  });
});
