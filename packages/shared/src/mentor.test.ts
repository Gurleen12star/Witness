import { describe, expect, it } from "vitest";
import { ownLines, watchCode, type WatchInput } from "./mentor.js";

const starter = "function largest(a, b, c) {\n  // your code here\n}\n";
const base = (code: string, extra: Partial<WatchInput> = {}): WatchInput => ({
  signal: "idle",
  mode: "task",
  files: { "script.js": code },
  activeFile: "script.js",
  starter: { "script.js": starter },
  idleSeconds: 0,
  run: null,
  ...extra,
});

describe("ownLines", () => {
  it("keeps only the student's lines", () => {
    expect(ownLines("function largest(a, b, c) {\n  let best = a;\n}\n", starter)).toEqual([
      { line: 2, text: "let best = a;" },
    ]);
  });
});

describe("watchCode", () => {
  it("stays quiet while the student is typing", () => {
    expect(watchCode(base("function largest(a, b, c) {\n  let best = a;\n}")).speak).toBe(false);
  });
  it("speaks up when one line is written and the student has stopped", () => {
    const reply = watchCode(
      base("function largest(a, b, c) {\n  let best = a;\n}", { idleSeconds: 60 }),
    );
    expect(reply.speak).toBe(true);
    expect(reply.verdict).toBe("stuck");
    expect(reply.line).toBe(2);
    expect(reply.text).toMatch(/looks fine/);
  });
  it("answers 'is this line right?' on request", () => {
    const reply = watchCode(
      base("function largest(a, b, c) {\n  let best = a;\n}", { signal: "check" }),
    );
    expect(reply).toMatchObject({ speak: true, verdict: "on-track" });
  });
  it("catches a renamed function before any run", () => {
    expect(
      watchCode(base("function biggest(a, b, c) {\n  return a;\n}", { signal: "check" })).text,
    ).toMatch(/largest/);
  });
  it("catches a bracket closed that was never opened", () => {
    const reply = watchCode(
      base("function largest(a, b, c) {\n  if (a > b)) {}\n}", { signal: "check" }),
    );
    expect(reply).toMatchObject({ verdict: "mistake", line: 2 });
  });
  it("points at the run's error, then at the first failing test", () => {
    expect(
      watchCode(
        base("function largest(a,b,c){\n x(\n}", {
          signal: "run",
          run: { passed: 0, total: 2, errors: [{ text: "SyntaxError", line: 2 }], failing: [] },
        }),
      ).line,
    ).toBe(2);
    expect(
      watchCode(
        base("function largest(a,b,c){\n return a;\n}", {
          signal: "run",
          run: {
            passed: 1,
            total: 2,
            errors: [],
            failing: [{ label: "largest(1, 9, 3)", expected: "9", got: "1" }],
          },
        }),
      ).text,
    ).toMatch(/wanted 9/);
  });
  it("is quiet when everything passes, unless asked", () => {
    const run = { passed: 2, total: 2, errors: [], failing: [] };
    expect(
      watchCode(base("function largest(a,b,c){ return Math.max(a,b,c); }", { signal: "run", run }))
        .speak,
    ).toBe(false);
    expect(
      watchCode(
        base("function largest(a,b,c){ return Math.max(a,b,c); }", { signal: "check", run }),
      ).verdict,
    ).toBe("done");
  });
  it("never writes code", () => {
    for (const input of [
      base("", { idleSeconds: 200 }),
      base("function largest(a,b,c){\n let x = 1;\n}", { signal: "check" }),
    ]) {
      expect(watchCode(input).text).not.toMatch(/[{};=]/);
    }
  });
});
