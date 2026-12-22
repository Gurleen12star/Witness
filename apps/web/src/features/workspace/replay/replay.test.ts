import { describe, expect, it } from "vitest";
import type { RunResult } from "../run/runner";
import { classify, codeFlow, nodeAt } from "./code-flow";
import { errorLine, explainError } from "./explain-error";
import { buildReplay, compareOutput, expectedPath, mainFile, visits } from "./frames";

const run = (over: Partial<RunResult>): RunResult => ({
  id: 1,
  files: {},
  logs: [],
  steps: [],
  problems: [],
  timedOut: false,
  results: [],
  startedAt: 0,
  ...over,
});

const JS = `// Add up the cart
const prices = [199, 499, 99];
let total = 0;
for (const price of prices) {
  total += price;
}
console.log("Total: " + total);`;

describe("codeFlow", () => {
  it("turns statement lines into steps and skips comments and brackets", () => {
    const flow = codeFlow(JS);
    expect(flow.map((n) => [n.line, n.kind])).toEqual([
      [2, "data"],
      [3, "data"],
      [4, "loop"],
      [5, "data"],
      [7, "output"],
    ]);
    expect(flow[3]?.depth).toBe(1);
    expect(flow[0]?.label).toBe("const prices = [199, 499, 99]");
  });

  it.each([
    ["#include <stdio.h>", "setup"],
    ["import java.util.*;", "setup"],
    ["def add(a, b):", "define"],
    ["public static void main(String[] args) {", "define"],
    ["const add = (a, b) => a + b;", "define"],
    ["} else if (x > 3) {", "decision"],
    ["elif n == 0:", "decision"],
    ["while (i < n) {", "loop"],
    ["nums.forEach((n) => sum += n);", "loop"],
    ['print(f"Total {t}")', "output"],
    ["std::cout << sum << std::endl;", "output"],
    ['System.out.println("hi");', "output"],
    ["n = int(input())", "input"],
    ["return total;", "return"],
    ["int count = 0;", "data"],
    ["SELECT name FROM students;", "data"],
    ["doSomething();", "action"],
  ])("classifies %s as %s", (line, kind) => {
    expect(classify(line)).toBe(kind);
  });

  it("skips Python docstrings and C block comments", () => {
    const flow = codeFlow(
      `def f():\n    """\n    Notes\n    """\n    return 1\n/* a\n b */\nx = 2`,
    );
    expect(flow.map((n) => n.line)).toEqual([1, 5, 8]);
  });

  it("finds the node for a line, or the one above it", () => {
    const flow = codeFlow(JS);
    expect(nodeAt(flow, 5)?.line).toBe(5);
    expect(nodeAt(flow, 6)?.line).toBe(5);
    expect(nodeAt(flow, 1)).toBeNull();
    expect(nodeAt(flow, null)).toBeNull();
  });
});

describe("explainError", () => {
  it.each([
    ["TypeError: Cannot read properties of undefined (reading 'length')", /length/],
    ["ReferenceError: totl is not defined", /totl/],
    ["TypeError: nums.lenght is not a function", /can't be called/],
    ["NameError: name 'cnt' is not defined", /cnt/],
    ["IndexError: list index out of range", /past the end/],
    ["Exception in thread main java.lang.NullPointerException", /null/],
    ["Segmentation fault (core dumped)", /memory/],
    ["error: ';' expected", /semicolon/],
    ["ZeroDivisionError: division by zero", /zero/],
  ])("explains %s", (text, title) => {
    expect(explainError(text)?.title).toMatch(title);
  });
  it("says nothing for an unknown message", () => {
    expect(explainError("something odd")).toBeNull();
  });
  it("finds the line an error names", () => {
    expect(errorLine('File "main.py", line 7, in <module>')).toBe(7);
    expect(errorLine("Main.java:12: error: cannot find symbol")).toBe(12);
    expect(errorLine("at script.js:4:9")).toBe(4);
    expect(errorLine("no line here")).toBeNull();
  });
});

describe("buildReplay", () => {
  it("makes a true trace from a JavaScript run, with what each step did", () => {
    const result = run({
      files: { "script.js": JS },
      steps: [
        { f: "script.js", l: 2, v: {}, o: 0 },
        { f: "script.js", l: 3, v: { prices: "[199,499,99]" }, o: 0 },
        { f: "script.js", l: 5, v: { prices: "[199,499,99]", total: "0" }, o: 0 },
        { f: "script.js", l: 5, v: { prices: "[199,499,99]", total: "199" }, o: 0 },
        { f: "script.js", l: 7, v: { prices: "[199,499,99]", total: "797" }, o: 0 },
      ],
      logs: [{ level: "log", text: "Total: 797", at: { f: "script.js", l: 7 } }],
    });
    const replay = buildReplay(result);
    expect(replay.traced).toBe(true);
    expect(replay.frames).toHaveLength(5);
    expect(replay.frames[3]?.event).toBe("Line 5: total becomes “199”");
    expect(replay.frames[4]?.event).toBe("Line 7 printed “Total: 797”");
    expect(replay.frames[3]?.printed).toEqual([]);
    expect(replay.frames[4]?.printed).toEqual(["Total: 797"]);
    expect(visits(replay, 4).get("n5")).toBe(2);
  });

  it("puts an uncaught error on its line", () => {
    const replay = buildReplay(
      run({
        files: { "script.js": "let a;\nconsole.log(a.length);" },
        steps: [
          { f: "script.js", l: 1, v: {}, o: 0 },
          { f: "script.js", l: 2, v: { a: "undefined" }, o: 0 },
        ],
        logs: [
          {
            level: "error",
            uncaught: true,
            text: "TypeError: Cannot read properties of undefined (reading 'length')",
            at: { f: "script.js", l: 2 },
          },
        ],
      }),
    );
    expect(replay.crash?.line).toBe(2);
    expect(replay.crash?.help?.title).toMatch(/length/);
    expect(replay.frames[1]?.error).toMatch(/TypeError/);
  });

  it("walks the lines in order for a server run, and says it isn't a trace", () => {
    const replay = buildReplay(
      run({
        files: { "main.py": "n = 3\nfor i in range(n):\n    print(i)\n" },
        logs: [
          { level: "log", text: "0", at: null },
          { level: "log", text: "1", at: null },
        ],
      }),
    );
    expect(replay.traced).toBe(false);
    expect(replay.file).toBe("main.py");
    expect(replay.frames.map((f) => f.line)).toEqual([1, 2, 3]);
    expect(replay.frames.at(-1)?.printed).toEqual(["0", "1"]);
  });

  it("stops a walk at the line an error names", () => {
    const replay = buildReplay(
      run({
        files: { "main.py": "a = 1\nb = 0\nc = a / b\nprint(c)" },
        logs: [
          {
            level: "error",
            uncaught: true,
            text: 'File "main.py", line 3\nZeroDivisionError: division by zero',
            at: null,
          },
        ],
      }),
    );
    expect(replay.frames.map((f) => f.line)).toEqual([1, 2, 3]);
    expect(replay.frames.at(-1)?.error).toMatch(/ZeroDivision/);
  });

  it("always has a frame, even for an empty file", () => {
    expect(buildReplay(run({ files: { "script.js": "" } })).frames).toHaveLength(1);
  });

  it("shows the busiest file", () => {
    expect(
      mainFile(
        run({
          files: { "index.html": "<p>", "script.js": "x" },
          steps: [{ f: "script.js", l: 1, v: {}, o: 0 }],
        }),
      ),
    ).toBe("script.js");
  });
});

describe("expected against yours", () => {
  it("compares line by line, with missing and extra lines", () => {
    expect(compareOutput(["a", "b ", "x"], ["a", "b"])).toEqual([
      { index: 0, yours: "a", expected: "a", same: true },
      { index: 1, yours: "b", expected: "b", same: true },
      { index: 2, yours: "x", expected: null, same: false },
    ]);
    expect(compareOutput([], ["a"])[0]).toEqual({
      index: 0,
      yours: null,
      expected: "a",
      same: false,
    });
  });

  it("builds what should happen from the output a task expects", () => {
    const path = expectedPath(
      [{ kind: "output", label: "Prints", expected: ["Total: 797", "Done"] }],
      null,
      ["Total: 698"],
    );
    expect(path.map((p) => p.state)).toEqual(["plain", "wrong", "missing", "plain"]);
  });

  it("follows a task's flowchart from start, yes before no", () => {
    const path = expectedPath(
      [],
      {
        nodes: [
          { id: "s", kind: "start", label: "Start", x: 0, y: 0 },
          { id: "d", kind: "decision", label: "n > 0?", x: 0, y: 0 },
          { id: "y", kind: "io", label: "Print positive", x: 0, y: 0 },
          { id: "n", kind: "io", label: "Print not", x: 0, y: 0 },
        ],
        edges: [
          { id: "1", from: "s", to: "d" },
          { id: "2", from: "d", to: "n", label: "no" },
          { id: "3", from: "d", to: "y", label: "yes" },
        ],
      },
      [],
    );
    expect(path.map((p) => p.label)).toEqual(["Start", "n > 0?", "Print positive", "Print not"]);
  });
});

describe("syntax errors and printed lines", () => {
  it("treats a syntax problem as the crash, on its line, and says so", () => {
    const replay = buildReplay(
      run({
        files: { "script.js": "let a = 1;\nconsole.log(a);\n}" },
        problems: [{ file: "script.js", line: 3, message: "Unexpected token" }],
        logs: [{ level: "error", text: "script.js, line 3: Unexpected token", at: null }],
      }),
    );
    expect(replay.kind).toBe("syntax");
    expect(replay.crash?.line).toBe(3);
    expect(replay.crash?.help?.title).toMatch(/can't be read/);
    expect(replay.frames.at(-1)?.printed).toEqual([]);
  });
  it("names a server run as one", () => {
    expect(buildReplay(run({ files: { "Main.java": "int x = 1;" } })).kind).toBe("server");
  });
});
