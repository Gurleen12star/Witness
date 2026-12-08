import { getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import type { Check, JsonValue } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";

const call = (fn: string, args: JsonValue[], expected: JsonValue): Check => ({
  kind: "call",
  fn,
  args,
  expected,
  label: fn,
});

describe("grading on the server", () => {
  it("passes every reference answer against all its checks", async () => {
    for (const [id, secret] of Object.entries(TASKS_PRIVATE)) {
      const task = getTask(id);
      if (!task) throw new Error(id);
      const results = await quickjsGrader.grade(secret.solution, [
        ...task.visibleChecks,
        ...secret.hiddenChecks,
      ]);
      expect(
        results.filter((result) => !result.passed),
        id,
      ).toEqual([]);
    }
  }, 60_000);

  it("calls functions however they were declared, and compares values sensibly", async () => {
    const files = {
      "script.js":
        "const add = (a, b) => a + b;\nfunction pair(a) { return [a, { a }]; }\nlet nothing = () => {};",
    };
    const results = await quickjsGrader.grade(files, [
      call("add", [0.1, 0.2], 0.3),
      call("pair", [1], [1, { a: 1 }]),
      call("nothing", [], null),
      call("missing", [], 1),
    ]);
    expect(results.map((result) => result.passed)).toEqual([true, true, false, false]);
    expect(results[2]?.got).toBe("undefined");
    expect(results[3]?.got).toMatch(/missing is not a function/);
  });

  it("stops code that never ends, and runaway recursion", async () => {
    const started = Date.now();
    const loop = await quickjsGrader.grade({ "script.js": "while (true) {}" }, [call("x", [], 1)]);
    expect(loop[0]?.got).toMatch(/too long/);
    expect(Date.now() - started).toBeLessThan(5_000);
    const later = await quickjsGrader.grade({ "script.js": "function f() { while (true) {} }" }, [
      call("f", [], 1),
    ]);
    expect(later[0]?.got).toMatch(/too long/);
    const stack = await quickjsGrader.grade({ "script.js": "function f() { return f(); }" }, [
      call("f", [], 1),
    ]);
    expect(stack[0]?.passed).toBe(false);
  }, 30_000);

  it("has nothing of the server to reach", async () => {
    const results = await quickjsGrader.grade(
      {
        "script.js":
          "function probe() { return [typeof require, typeof process, typeof fetch, typeof setTimeout, typeof globalThis.Deno].join(); }",
      },
      [call("probe", [], "undefined,undefined,undefined,undefined,undefined")],
    );
    expect(results[0]?.passed).toBe(true);
  });

  it("checks what's printed, and reports a crash as the output", async () => {
    const check: Check = { kind: "output", label: "prints", expected: ["1", "two"] };
    expect(
      (
        await quickjsGrader.grade({ "script.js": 'console.log(1);\nconsole.log("two");' }, [check])
      )[0]?.passed,
    ).toBe(true);
    const crashed = await quickjsGrader.grade({ "script.js": "console.log(1);\nnope();" }, [check]);
    expect(crashed[0]?.got).toMatch(/nope/);
  });

  it("reads pages with scripts off", async () => {
    const results = await quickjsGrader.grade(
      {
        "index.html":
          "<!DOCTYPE html><h1>Hi</h1><script>document.body.innerHTML = '<h2>changed</h2>'</script>",
      },
      [
        { kind: "doctype", label: "doctype" },
        { kind: "exists", selector: "h1", label: "h1" },
        { kind: "count", selector: "h2", label: "no h2", max: 0 },
      ],
    );
    expect(results.map((result) => result.passed)).toEqual([true, true, true]);
  });
});
