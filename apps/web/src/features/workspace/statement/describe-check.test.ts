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

describe("checks that aren't function calls", () => {
  it("shows a request as a request, never by its inner name", () => {
    const test = describeCheck({
      kind: "call",
      fn: "__req",
      args: ["POST", "/todos", { text: "Tea" }],
      expected: { status: 201, body: { id: 1 } },
      label: "Adds one",
    });
    expect(test.input).toBe('POST /todos\n{"text":"Tea"}');
    expect(test.expected).toBe('201 {"id":1}');
    expect(JSON.stringify(test)).not.toContain("__");
  });
  it("tells a scenario as steps and what the page shows", () => {
    const test = describeCheck({
      kind: "scenario",
      label: "Adds",
      steps: [{ type: "#name", text: "Asha" }, { click: "#add" }, { respond: true }],
      expect: [
        { selector: "li", count: 2 },
        { selector: "#error", exists: false },
      ],
    });
    expect(test.input).toBe('Type "Asha" in #name\nClick #add\nThe server answers');
    expect(test.expected).toBe("2 of li\nno #error");
  });

  it("draws a list that's an input, never an index or part of a program", () => {
    expect(listIn("first([3, 1, 4])")).toEqual([3, 1, 4]);
    expect(listIn("run(h[-1])")).toBeNull();
    expect(listIn("run(lambda x: [1, 2], 3)")).toBeNull();
  });
});
