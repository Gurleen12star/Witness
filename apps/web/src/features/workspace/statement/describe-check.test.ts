import { describe, expect, it } from "vitest";
import { describeCheck, edgeOf, listIn } from "./describe-check";

describe("describeCheck", () => {
  it("writes a call check as input, expected and why", () => {
    expect(
      describeCheck({
        kind: "call",
        label: "largest",
        fn: "largest",
        args: [3, 9, 4],
        expected: 9,
      }),
    ).toEqual({
      label: "largest",
      input: "largest(3, 9, 4)",
      expected: "9",
      what: "Calls largest with these values and compares what it returns.",
    });
  });
  it("names the edge a test tries", () => {
    expect(
      describeCheck({ kind: "call", label: "x", fn: "sum", args: [[]], expected: 0 }).what,
    ).toMatch(/an empty list/);
    expect(edgeOf([-3])).toBe("a negative number");
    expect(edgeOf([[1, 1, 2]])).toBe("repeated values");
    expect(edgeOf(["hello"])).toBeNull();
  });
  it("writes an output check as the lines to print", () => {
    const test = describeCheck({ kind: "output", label: "Prints", expected: ["a", "b"] });
    expect(test.expected).toBe("a\nb");
    expect(test.input).toBeNull();
  });
});

describe("listIn", () => {
  it("finds the first list in code, quotes and all", () => {
    expect(listIn("largest([3, 9, 4])")).toEqual([3, 9, 4]);
    expect(listIn("names = ['a', 'b']")).toEqual(["a", "b"]);
  });
  it("skips nested, long, empty or missing lists", () => {
    expect(listIn("f([[1], [2]])")).toBeNull();
    expect(listIn(`[${Array.from({ length: 13 }, (_, i) => i).join(",")}]`)).toBeNull();
    expect(listIn("f([])")).toBeNull();
    expect(listIn("f(3)")).toBeNull();
  });
});
