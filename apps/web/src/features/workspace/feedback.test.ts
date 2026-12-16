import type { SubmitResult } from "@witness/content";
import { describe, expect, it } from "vitest";
import { fixSteps } from "./feedback";

const base = {
  score: { points: 0, max: 100, parts: [] },
  flowchartProblems: [],
  solved: false,
  bestPoints: 0,
  runId: "r",
  seconds: 0,
  integrity: {},
} as unknown as SubmitResult;

describe("step-by-step feedback", () => {
  it("says nothing when it passed", () => {
    expect(fixSteps({ ...base, passed: true, results: [] })).toEqual([]);
  });

  it("starts with the first failing test and its values, then the rest", () => {
    const steps = fixSteps({
      ...base,
      passed: false,
      results: [
        { label: "A", passed: true },
        { label: "B", passed: false, expected: "4", got: "5" },
        { label: "C", passed: false },
        { label: "D", passed: false },
        { label: "E", passed: false },
        { label: "H", passed: false, hidden: true },
      ],
    });
    expect(steps[0]).toBe(
      'Make "B" pass. It expected 4 but got 5. Find the line that makes that value.',
    );
    expect(steps[1]).toContain('"C" and "D", and 1 more');
    expect(steps[2]).toContain("1 hidden test also fails");
    expect(steps.at(-1)).toContain("one thing at a time");
  });

  it("points at edge cases when only hidden tests fail, after the flowchart", () => {
    const steps = fixSteps({
      ...base,
      passed: false,
      flowchartProblems: ["It needs one Start"],
      results: [
        { label: "A", passed: true },
        { label: "H1", passed: false, hidden: true },
        { label: "H2", passed: false, hidden: true },
      ],
    });
    expect(steps[0]).toContain("flowchart");
    expect(steps[1]).toContain("2 hidden tests fail");
    expect(steps[1]).toContain("empty input");
  });
});
