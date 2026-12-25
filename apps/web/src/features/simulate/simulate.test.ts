import { narrate, run, type Step } from "@witness/mini";
import { describe, expect, it } from "vitest";
import { questionsFor } from "./ask";
import { instrumentForSteps } from "./js-instrument";
import { stepRuntime } from "./js-runtime";
import { sceneOf, usesOf, waiting, type Drawing } from "./scene";

/** A program's scenes: what the simulation draws at each step. */
function scenes(steps: Step[], code: string) {
  const uses = usesOf(code);
  return steps.map((step, i) => sceneOf(step, steps[i - 1] ?? null, uses, waiting(steps, i)));
}
const cpp = (body: string, before = "") => {
  const code = `#include <bits/stdc++.h>\nusing namespace std;\n${before}\nint main() {\n${body}\n}`;
  const got = run(code, "cpp", { record: true });
  expect(got.error).toBeNull();
  const steps = narrate(got.steps, code);
  return { steps, scenes: scenes(steps, code), code };
};
const js = (code: string) => {
  const ready = instrumentForSteps(code);
  if (!ready.ok) throw new Error(ready.message);
  const keep = { ...console };
  try {
    const runtime = stepRuntime(1500);
    // The test's own program, run the way the sandboxed frame runs it.
     
    new Function("__t", ready.code)(runtime);
    const { steps, out } = runtime.answer();
    const told = narrate(steps, code);
    return { steps: told, out, scenes: scenes(told, code) };
  } finally {
    Object.assign(console, keep);
  }
};
const last = <T extends Drawing["type"]>(list: { drawings: Drawing[] }[], type: T) =>
  list
    .flatMap((s) => s.drawings)
    .filter((d): d is Extract<Drawing, { type: T }> => d.type === type)
    .at(-1);

describe("what the simulation draws", () => {
  it("marks the places of an array that its index variables point to", () => {
    const { scenes: all } = cpp(
      "vector<int> a = {3, 8, 11};\nint low = 0, high = 2;\nint mid = 1;\nif (a[mid] < 9) low = mid + 1;\ncout << low;",
    );
    const cells = last(all, "cells");
    expect(cells?.cells.map((c) => c.text)).toEqual(["3", "8", "11"]);
    expect(cells?.marks).toEqual([
      { name: "low", i: 2 },
      { name: "high", i: 2 },
      { name: "mid", i: 1 },
    ]);
    expect(cells?.range).toEqual([2, 2]);
  });

  it("draws stacks, queues, maps and grids in their own shapes", () => {
    const { scenes: all } = cpp(
      'stack<int> s; s.push(4); s.push(5);\nqueue<string> q; q.push("a");\nmap<string,int> m; m["x"] = 1;\nvector<vector<int>> g = {{1,2},{3,4}};\nint i = 1, j = 0;\ncout << g[i][j];',
    );
    expect(last(all, "stack")?.cells.map((c) => c.text)).toEqual(["4", "5"]);
    expect(last(all, "queue")?.cells.map((c) => c.text)).toEqual(["a"]);
    expect(last(all, "map")?.entries[0]).toMatchObject({ key: '"x"', value: "1" });
    expect(last(all, "grid")).toMatchObject({
      row: [{ name: "i", i: 1 }],
      column: [{ name: "j", i: 0 }],
    });
  });

  it("draws nodes that point to each other as a list, with the names that point in", () => {
    const { scenes: all } = cpp(
      "Node* head = new Node{1, new Node{2, nullptr}};\nNode* tail = head->next;\ncout << tail->val;",
      "struct Node { int val; Node* next; };",
    );
    expect(last(all, "chain")?.nodes.map((n) => [n.text, n.names])).toEqual([
      ["1", ["head"]],
      ["2", ["tail"]],
    ]);
  });

  it("keeps the whole tree in view while a function works deep inside it", () => {
    const { scenes: all, out } = js(
      "class T { constructor(v) { this.val = v; this.left = null; this.right = null; } }\nfunction add(t, v) {\n  if (t === null) return new T(v);\n  if (v < t.val) t.left = add(t.left, v);\n  else t.right = add(t.right, v);\n  return t;\n}\nlet root = null;\nfor (const v of [5, 2, 8]) root = add(root, v);\nconsole.log(root.right.val);",
    );
    expect(out).toBe("8\n");
    expect(last(all, "tree")?.nodes.map((n) => n.text)).toEqual(["2", "5", "8"]);
    const deep = all.find((s) => s.calls.length === 3 && s.calls.at(-1)?.startsWith("add(null, 8"));
    expect(deep?.drawings.find((d) => d.type === "tree")).toBeDefined();
  });

  it("draws a graph, and which nodes were visited", () => {
    const { scenes: all } = js(
      'const graph = { A: ["B"], B: ["A", "C"], C: [] };\nconst visited = new Set(["A", "B"]);\nlet node = "C";\nconsole.log(node);',
    );
    const graph = last(all, "graph");
    expect(graph?.nodes).toEqual([
      { key: "A", state: "seen" },
      { key: "B", state: "seen" },
      { key: "C", state: "now" },
    ]);
    expect(graph?.edges).toEqual([
      { from: 0, to: 1, label: "", both: true },
      { from: 1, to: 2, label: "", both: false },
    ]);
  });
});

describe("JavaScript's steps", () => {
  it("prints what the program prints, and changes nothing about how it runs", () => {
    const { out, steps } = js(
      'const seen = [];\nfor (let i = 0; i < 3; i++) {\n  if (i === 1) continue;\n  seen.push(i);\n}\nconst f = (a, b = 2) => a * b;\nfunction g(n) {\n  switch (n) {\n    case 1: return "one";\n    default: return "many";\n  }\n}\ntry { null.x; } catch (e) { console.log(e.name); }\nlet k = 0;\ndo k++; while (k < 2);\nconsole.log(seen, f(3), g(1), g(5), k);',
    );
    expect(out).toBe("TypeError\n[ 0, 2 ] 6 one many 2\n");
    expect(steps.some((s) => s.n === 'g returns "one".')).toBe(true);
  });

  it("names the line of a syntax error", () => {
    expect(instrumentForSteps("let a = 1;\nlet = ;")).toMatchObject({ ok: false, line: 2 });
  });
});

describe("questions along the way", () => {
  it("asks about real values, with the right answer once among the choices", () => {
    const { steps, code } = cpp(
      "int sum = 0;\nfor (int i = 1; i <= 8; i++) {\n  sum += i * i;\n}\ncout << sum;",
    );
    const asks = questionsFor(steps, code);
    expect(asks.length).toBeGreaterThan(1);
    for (const ask of asks) {
      expect(new Set(ask.options).size).toBe(ask.options.length);
      const value = steps[ask.at]?.v.find(([name]) => ask.question.includes(`\`${name}\``))?.[1];
      if (value !== undefined) expect(ask.options[ask.right]).toBe(String(value));
      else expect(ask.options).toEqual(["Yes", "No"]);
    }
  });
});
