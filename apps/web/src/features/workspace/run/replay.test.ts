import { describe, expect, it } from "vitest";
import { changedAt, findDifference, pageAt, printedBy } from "./replay";
import type { RunResult } from "./runner";

const run = (overrides: Partial<RunResult>): RunResult => ({
  id: 1,
  files: {},
  logs: [],
  steps: [],
  problems: [],
  timedOut: false,
  results: [],
  startedAt: 0,
  ...overrides,
});

const steps = [
  { f: "script.js", l: 1, v: {}, o: 0, d: "<p>a</p>" },
  { f: "script.js", l: 2, v: { a: "1" }, o: 0 },
  { f: "script.js", l: 3, v: { a: "1" }, o: 1 },
  { f: "script.js", l: 4, v: { a: "2" }, o: 2, d: "<p>b</p>" },
];

describe("replaying a run", () => {
  it("shows what was printed after each step", () => {
    const result = run({
      steps,
      logs: [
        { level: "log", text: "one", at: null },
        { level: "log", text: "two", at: null },
      ],
    });
    expect(printedBy(result, 0).map((line) => line.text)).toEqual([]);
    expect(printedBy(result, 1).map((line) => line.text)).toEqual(["one"]);
    expect(printedBy(result, 3).map((line) => line.text)).toEqual(["one", "two"]);
  });

  it("shows the page as it was, and what changed", () => {
    expect(pageAt(steps, 2)).toBe("<p>a</p>");
    expect(pageAt(steps, 3)).toBe("<p>b</p>");
    expect([...changedAt(steps, 1)]).toEqual(["a"]);
    expect([...changedAt(steps, 2)]).toEqual([]);
    expect([...changedAt(steps, 3)]).toEqual(["a"]);
  });

  it("jumps to the line an error came from", () => {
    const result = run({
      steps,
      logs: [
        {
          level: "error",
          text: "ReferenceError: x is not defined",
          at: { f: "script.js", l: 3 },
          uncaught: true,
        },
      ],
    });
    expect(findDifference(result, [])).toEqual({
      step: 2,
      why: "ReferenceError: x is not defined",
    });
  });

  it("jumps to the step that printed the first wrong line", () => {
    const result = run({
      steps,
      logs: [
        { level: "log", text: "one", at: null },
        { level: "log", text: "too", at: null },
      ],
    });
    const check = { kind: "output", label: "prints", expected: ["one", "two"] } as const;
    expect(findDifference(result, [{ ...check, expected: [...check.expected] }])).toEqual({
      step: 2,
      why: 'Line 2 printed "too" where "two" was expected.',
    });
    expect(
      findDifference(run({ steps, logs: [{ level: "log", text: "one", at: null }] }), [
        { ...check, expected: [...check.expected] },
      ])?.why,
    ).toMatch(/nothing more was printed/);
  });

  it("finds nothing when the run matches", () => {
    const result = run({ steps, logs: [{ level: "log", text: "one", at: null }] });
    expect(findDifference(result, [{ kind: "output", label: "x", expected: ["one"] }])).toBeNull();
  });
});
