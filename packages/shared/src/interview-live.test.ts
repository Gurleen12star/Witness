import { describe, expect, it } from "vitest";
import {
  aiFluency,
  codeQuestions,
  hasNestedLoop,
  recursiveName,
  sectionScores,
  workQuestion,
  type WorkSeen,
} from "./interview-live.js";

const ids = (code: string) => codeQuestions(code).map((entry) => entry.id);

describe("codeQuestions", () => {
  it("sees a loop in a loop, but not two loops one after the other", () => {
    expect(hasNestedLoop("for i in a:\n    for j in a:\n        pass")).toBe(true);
    expect(hasNestedLoop("for i in a:\n    x += i\nfor j in a:\n    y += j")).toBe(false);
    expect(hasNestedLoop("for (;;) {\n  while (x) {\n  }\n}")).toBe(true);
    expect(hasNestedLoop("# for i\nfor i in a:\n    # while\n    x = 1")).toBe(false);
  });
  it("asks about what the code does", () => {
    expect(ids("def f(a):\n    a = sorted(a)\n    if not a: return 0\n    return a[0]")).toContain(
      "sort",
    );
    expect(
      ids("def f(a):\n    seen = {}\n    for x in a:\n        if x in seen: return x"),
    ).toContain("hash");
    expect(recursiveName("def fib(n):\n    return fib(n-1) + fib(n-2)")).toBe("fib");
    expect(ids("def fib(n):\n    return fib(n-1) + fib(n-2)")[0]).toBe("recursion");
    expect(ids("def f(a):\n    return sum(a)")).toContain("edges");
    expect(codeQuestions("").length).toBeGreaterThan(1);
  });
});

describe("workQuestion", () => {
  const seen: WorkSeen = {
    seconds: 10,
    quiet: 0,
    edited: false,
    planned: false,
    prompts: 0,
    kept: 0,
    rejected: 0,
    untested: false,
    runs: 0,
    tests: null,
  };
  it("waits while there's nothing to ask, and never repeats itself", () => {
    expect(workQuestion(seen, new Set())).toBeNull();
    const failing = { ...seen, tests: { passed: 1, failed: 2 } };
    expect(workQuestion(failing, new Set())?.text).toMatch(/^2 tests fail/);
    expect(workQuestion(failing, new Set(["failing"]))).toBeNull();
    expect(workQuestion({ ...seen, kept: 1 }, new Set())?.id).toBe("kept");
    expect(workQuestion({ ...seen, edited: true }, new Set())?.id).toBe("plan");
  });
});

describe("the report", () => {
  it("marks how the assistant was used, and stays silent when it wasn't", () => {
    expect(
      aiFluency({ prompts: [], plannedFirst: false, decisions: [], testedAfterKeeping: false }),
    ).toBeNull();
    const fooled = aiFluency({
      prompts: ["fix it"],
      plannedFirst: false,
      decisions: [{ kept: true, flawed: true }],
      testedAfterKeeping: false,
    });
    expect(fooled?.map((line) => line.score)).toEqual([1, 1, 2]);
  });
  it("gives each part its own score", () => {
    expect(
      sectionScores([
        { question: "a", answer: "x", part: "Skills", score: 8 },
        { question: "b", answer: "x", part: "Skills", score: 4 },
        { question: "c", answer: "x", part: "Repository", verdict: "partly" },
        { question: "d", answer: "x", part: "Closing" },
      ]),
    ).toEqual([
      { title: "Skills", score: 60, answers: 2 },
      { title: "Repository", score: 60, answers: 1 },
      { title: "Closing", score: null, answers: 1 },
    ]);
  });
});
