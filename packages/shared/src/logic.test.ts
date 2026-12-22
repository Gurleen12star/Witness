import { describe, expect, it } from "vitest";
import { flowchartProblems } from "./flowchart.js";
import { classifyStep, planToFlowchart, reviewLogic, splitSteps } from "./logic.js";

const TASK = "Given a list of marks, return the total of all the marks.";

describe("splitSteps", () => {
  it("splits spoken plans on 'then' and sentences", () => {
    expect(
      splitSteps(
        "first read the list then set total to zero. Go through each mark and add it to total, finally return total",
      ),
    ).toEqual([
      "read the list",
      "set total to zero",
      "Go through each mark and add it to total",
      "return total",
    ]);
  });
  it("splits numbered and bulleted lines", () => {
    expect(splitSteps("1. read n\n2. print n\n- stop")).toEqual(["read n", "print n", "stop"]);
  });
  it("gives nothing for nothing", () => expect(splitSteps("   ")).toEqual([]));
});

describe("classifyStep", () => {
  it.each([
    ["Read the list of marks", "input"],
    ["For each mark in the list", "loop"],
    ["If the mark is bigger than best", "decision"],
    ["Return the total", "output"],
    ["Add the mark to total", "process"],
  ] as const)("%s is %s", (text, kind) => expect(classifyStep(text)).toBe(kind));
});

describe("reviewLogic", () => {
  it("asks where to start when the plan is empty", () => {
    const review = reviewLogic("", TASK);
    expect(review.verdict).toBe("start");
    expect(review.questions.length).toBeGreaterThan(0);
  });
  it("praises a complete plan and asks nothing important", () => {
    const review = reviewLogic(
      "Read the list of marks. Set total to zero. For each mark, add it to the total. If the list is empty the total stays zero. Return the total.",
      TASK,
    );
    expect(review.verdict).toBe("ready");
    expect(review.score).toBeGreaterThanOrEqual(80);
    expect(review.strengths).toContain("You keep a running total.");
  });
  it("asks about the loop and the total when they're missing", () => {
    const review = reviewLogic("Read the marks. Return the answer.", TASK);
    expect(review.verdict).not.toBe("ready");
    expect(review.questions.join(" ")).toMatch(/visit each one/);
    expect(review.questions.join(" ")).toMatch(/total/);
  });
  it("never writes code", () => {
    const review = reviewLogic("do it", TASK);
    for (const line of [...review.questions, ...review.strengths])
      expect(line).not.toMatch(/[{};=]/);
  });
});

describe("planToFlowchart", () => {
  it("draws a flowchart that follows every rule", () => {
    const review = reviewLogic(
      "Read the list. Set total to zero. For each mark: if it is negative skip it. Add it to total. Return the total.",
      TASK,
    );
    const chart = planToFlowchart(review.steps);
    expect(flowchartProblems(chart)).toEqual([]);
    expect(chart.nodes.some((node) => node.kind === "decision")).toBe(true);
  });
  it.each([
    ["Read n. Print n."],
    ["If x is big print yes"],
    ["Loop forever"],
    ["Read a. For each item add it. For each item print it. Return a."],
    ["Check if empty. Return zero."],
  ])("stays valid for %s", (plan) => {
    expect(flowchartProblems(planToFlowchart(reviewLogic(plan, TASK).steps))).toEqual([]);
  });
});
