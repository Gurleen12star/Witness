import { describe, expect, it } from "vitest";
import { exposeFunctions, instrument } from "./instrument";

type Step = { file: string; line: number; vars: Record<string, unknown> };

/** Runs instrumented code with a small stand-in for the runner's runtime. */
function run(source: string, limit = 10_000, expose: string[] = []) {
  const result = instrument(source, "script.js");
  if (!result.ok) throw new Error(result.message);
  const steps: Step[] = [];
  const logs: string[] = [];
  let count = 0;
  let exposed: Record<string, unknown> = {};
  const __w = {
    s(file: string, line: number, vars: (() => Record<string, () => unknown>) | null) {
      if (++count > limit) throw new Error("Too many steps");
      const values: Record<string, unknown> = {};
      for (const [name, read] of Object.entries(vars?.() ?? {})) {
        try {
          values[name] = read();
        } catch {
          // Not yet declared.
        }
      }
      steps.push({ file, line, vars: values });
    },
    g() {
      if (++count > limit) throw new Error("Too many steps");
    },
    expose(fns: Record<string, unknown>) {
      exposed = fns;
    },
  };
  // The instrumented code, run as a function so __w and console are the stand-ins above.
  const body = new Function("__w", "console", result.code + exposeFunctions(expose)) as (
    w: typeof __w,
    c: { log: (...a: unknown[]) => void },
  ) => void;
  body(__w, { log: (...a: unknown[]) => logs.push(a.join(" ")) });
  return { steps, logs, code: result.code, exposed };
}

describe("instrumenting a script", () => {
  it("records each statement on its own line, with the variables in scope", () => {
    const { steps, logs } = run("const a = 2;\nlet b = a * 5;\nconsole.log(a, b);");
    expect(steps.map((step) => step.line)).toEqual([1, 2, 3]);
    expect(steps[2]?.vars).toEqual({ a: 2, b: 10 });
    expect(logs).toEqual(["2 10"]);
  });

  it("keeps line numbers, so errors point at the student's line", () => {
    const source = "const x = 0;\n\nif (x) y();\nelse x;\nfor (;;) break;\nwhile (false);";
    const { code } = run(source);
    expect(code.split("\n")).toHaveLength(source.split("\n").length);
  });

  it("keeps single-statement branches working", () => {
    const { logs, steps } = run(
      'let n = 3;\nif (n > 2) console.log("big");\nelse console.log("small");\nif(n)n++;n++;console.log(n);',
    );
    expect(logs).toEqual(["big", "5"]);
    expect(steps.some((step) => step.line === 2)).toBe(true);
  });

  it("stops a loop that never ends, even an empty one", () => {
    expect(() => run("while (true) {}", 500)).toThrow("Too many steps");
    expect(() => run("for (;;);", 500)).toThrow("Too many steps");
    expect(() => run("let i = 0;\ndo { i = i } while (i < 1);", 500)).toThrow("Too many steps");
  });

  it("watches parameters and locals inside functions, and stops runaway recursion", () => {
    const { steps } = run(
      "function grade(marks) {\n  const pass = marks >= 50;\n  return pass;\n}\ngrade(72);",
    );
    const inside = steps.find((step) => step.line === 3);
    expect(inside?.vars).toMatchObject({ marks: 72, pass: true });
    expect(() => run("function f() { return f(); }\nf();", 1000)).toThrow();
  });

  it("lets checks call functions declared any way", () => {
    const { exposed } = run(
      "function a() { return 1; }\nconst b = () => 2;\nlet c = function () { return 3; };",
      10_000,
      ["a", "b", "c", "missing", "bad name"],
    );
    expect(Object.keys(exposed)).toEqual(["a", "b", "c", "missing"]);
    expect((exposed.b as () => number)()).toBe(2);
    expect(exposed.missing).toBeUndefined();
  });

  it("reports a syntax error with its line", () => {
    expect(instrument("let a = 1;\nlet = ;", "script.js")).toMatchObject({ ok: false, line: 2 });
    expect(instrument("x(", "index.html", 10)).toMatchObject({ ok: false, line: 11 });
  });

  it("handles switch, try, labels, classes and destructuring", () => {
    const { logs } = run(
      [
        "const { a, b: [c] } = { a: 1, b: [2] };",
        "outer: for (const i of [1, 2]) { for (const j of [1]) { if (i === 2) continue outer; console.log(i + j); } }",
        "switch (a) { case 1: console.log('one'); break; default: console.log('other'); }",
        "try { throw new Error('x'); } catch ({ message }) { console.log(message); } finally { console.log('done'); }",
        "class P { constructor(n) { this.n = n; } get twice() { return this.n * 2; } }",
        "console.log(new P(c).twice);",
      ].join("\n"),
    );
    expect(logs).toEqual(["2", "one", "x", "done", "4"]);
  });
});
