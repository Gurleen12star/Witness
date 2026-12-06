import { describe, expect, it } from "vitest";
import {
  currentCode,
  FIXED_CONDITION,
  firstRun,
  fixedRun,
  fixes,
  linesRunBy,
  prediction,
  questions,
  viva,
} from "./scenario";

describe("loop scenario", () => {
  it("records a first run that skips the discount line and a fixed run that does not", () => {
    expect(firstRun.skipped).toEqual([5]);
    expect(firstRun.moments.map((m) => m.line)).not.toContain(5);
    expect(fixedRun.skipped).toEqual([]);
    expect(fixedRun.moments.map((m) => m.line)).toContain(5);
  });

  it("knows which lines have run by each moment", () => {
    expect([...linesRunBy(firstRun, 0)]).toEqual([8]);
    expect(linesRunBy(firstRun, firstRun.moments.length - 1).has(6)).toBe(true);
  });

  it("swaps in the student's fix on line 4 only", () => {
    const fixed = currentCode(true);
    expect(fixed.find((line) => line.number === 4)?.code).toBe(FIXED_CONDITION);
    expect(currentCode(false).find((line) => line.number === 4)?.code).toContain(
      'code == "STUDENT10"',
    );
  });

  it("has exactly one right answer for each choice", () => {
    for (const set of [prediction.choices, fixes.choices, viva.choices]) {
      expect(set.filter((choice) => choice.correct)).toHaveLength(1);
    }
  });

  it("cites moments that exist in the run", () => {
    for (const question of questions) {
      for (const citation of question.citations) {
        expect(firstRun.moments[citation.moment]).toBeDefined();
      }
    }
    expect(questions.some((question) => question.key)).toBe(true);
  });
});
