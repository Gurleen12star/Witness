import {
  readyToRun,
  SOLVE_FILE,
  SOLVE_IN,
  solveStarter,
  type JsonValue,
  type SolveFn,
  type SolveIn,
  type SolveType,
} from "@witness/shared";
import { describe, expect, it } from "vitest";
import { quickjsGrader as grader } from "../grader.js";

/** A value of every type there and back again, in every language a problem may be solved in. */
const VALUES: Record<SolveType, JsonValue[]> = {
  int: [7, -3, 0],
  long: [9_000_000_000, -1],
  double: [2.5, -0.25, 3],
  bool: [true, false],
  string: ["two words", "", 'a "quoted" \\ text'],
  "int[]": [[3, 1, 2], []],
  "string[]": [["one", "", "two words"], []],
  "int[][]": [[[1, 2], [], [3]], []],
  list: [[4, 5, 6], []],
  tree: [[1, 2, 3, null, 4, null, 5], []],
};
const BODY: Record<SolveIn, [from: string, to: string]> = {
  python: ["return None", "return value"],
  javascript: ["return null", "return value"],
  java: ["", "return value"],
  cpp: ["", "return value"],
};
const filled = (fn: SolveFn, language: SolveIn, returns: string) => {
  const files = solveStarter(fn, language);
  const file = SOLVE_FILE[language];
  const [from] = BODY[language];
  const text = files[file] ?? "";
  return {
    [file]: from ? text.replace(from, returns) : text.replace(/return [^;]*;/, `${returns};`),
  };
};
const run = async (fn: SolveFn, language: SolveIn, returns: string, values: JsonValue[][]) => {
  const task = {
    language: "python" as const,
    visibleChecks: [],
    solve: {
      fn,
      cases: values.map(([arg, expected]) => ({ args: [arg ?? null], expected: expected ?? null })),
    },
  };
  const ready = readyToRun(task, filled(fn, language, returns));
  return grader.grade(ready.files, ready.shown, ready.language);
};

describe.each([...SOLVE_IN])("a problem solved in %s", (language) => {
  it.each(Object.keys(VALUES) as SolveType[])(
    "hands over and reads back %s",
    async (type) => {
      const fn: SolveFn = { name: "give_back", params: [["value", type]], returns: type };
      const results = await run(
        fn,
        language,
        "return value",
        VALUES[type].map((v) => [v, v]),
      );
      expect(results.filter((result) => !result.passed)).toEqual([]);
      expect(results).toHaveLength(VALUES[type].length);
    },
    120_000,
  );

  it("doesn't mind the order when the problem says so", async () => {
    const fn: SolveFn = {
      name: "rows",
      params: [["value", "int[][]"]],
      returns: "int[][]",
      any: "sets",
    };
    const results = await run(fn, language, "return value", [
      [
        [
          [2, 1],
          [0, 5],
          [0, 3],
        ],
        [
          [0, 3],
          [0, 5],
          [1, 2],
        ],
      ],
    ]);
    expect(results).toMatchObject([{ passed: true }]);
  }, 120_000);

  it("fails the starting code, and says what came back", async () => {
    const fn: SolveFn = { name: "twice", params: [["value", "int"]], returns: "int" };
    const task = {
      language: "python" as const,
      visibleChecks: [],
      solve: { fn, cases: [{ args: [4], expected: 8 }] },
    };
    const ready = readyToRun(task, solveStarter(fn, language));
    const [result] = await grader.grade(ready.files, ready.shown, ready.language);
    expect(result?.passed).toBe(false);
  }, 120_000);
});
