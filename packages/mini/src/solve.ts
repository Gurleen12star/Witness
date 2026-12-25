import { plainType, type MiniLanguage, type TypeNode } from "./ast.js";
import { load, toError, type MiniError, type MiniOptions } from "./index.js";
import type { Cls, Machine } from "./machine.js";
import type { Step } from "./record.js";
import {
  Cell,
  long,
  num,
  Obj,
  Pointer,
  real,
  Real,
  Seq,
  Text,
  textOf,
  type Value,
} from "./values.js";

/** The kinds of values a problem's function takes and gives. */
export type SolveKind =
  | "int"
  | "long"
  | "double"
  | "bool"
  | "string"
  | "int[]"
  | "string[]"
  | "int[][]"
  | "list"
  | "tree";
export type SolveArg = number | string | boolean | null | SolveArg[];
export type SolveRun = {
  value: SolveArg | undefined;
  out: string;
  error: MiniError | null;
  steps: Step[];
  cut: boolean;
};

const NODES: Record<"cpp" | "java", string> = {
  cpp: `struct ListNode { int val; ListNode* next; ListNode() : val(0), next(nullptr) {} ListNode(int v) : val(v), next(nullptr) {} ListNode(int v, ListNode* n) : val(v), next(n) {} };
struct TreeNode { int val; TreeNode *left, *right; TreeNode() : val(0), left(nullptr), right(nullptr) {} TreeNode(int v) : val(v), left(nullptr), right(nullptr) {} TreeNode(int v, TreeNode* l, TreeNode* r) : val(v), left(l), right(r) {} };`,
  java: `class ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }
class TreeNode { int val; TreeNode left, right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }`,
};

/**
 * Runs one test of a problem: makes a Solution, hands its method the input, and reads the answer
 * back as plain data.
 */
export function runSolve(
  code: string,
  language: Extract<MiniLanguage, "cpp" | "java">,
  fn: { name: string; params: readonly SolveKind[]; returns: SolveKind },
  args: readonly SolveArg[],
  options: MiniOptions = {},
): SolveRun {
  let m: Machine | null = null;
  try {
    const own = /\b(?:struct|class)\s+(?:ListNode|TreeNode)\b\s*[{]/.test(
      code.replace(/\/\/.*$/gm, ""),
    );
    const loaded = load(own ? code : [NODES[language], code], language, options);
    m = loaded.m;
    const machine = m;
    const frame = m.frame(null);
    m.stack.push(frame);
    m.quiet += 1;
    for (const s of loaded.starts) s.run(frame);
    m.quiet -= 1;
    for (const name of ["ListNode", "TreeNode"]) {
      const cls = m.classes.get(name);
      if (cls && !own) cls.given = true;
    }
    const cls = m.classes.get("Solution");
    if (!cls)
      return {
        value: undefined,
        out: "",
        error: {
          kind: "syntax",
          message: "The class Solution is missing: your method belongs inside it.",
          line: 1,
        },
        steps: [],
        cut: false,
      };
    if (!cls.hasMethod(fn.name))
      return {
        value: undefined,
        out: "",
        error: {
          kind: "syntax",
          message: `Solution has no method “${fn.name}”: keep the name it had at the start.`,
          line: cls.decl.line,
        },
        steps: [],
        cut: false,
      };
    const given = args.map((v, i) => ({ v: toValue(machine, v, fn.params[i] ?? "int"), r: null }));
    m.quiet += 1;
    const self = m.construct(cls, []);
    m.quiet -= 1;
    m.recording = options.record ?? false;
    const refs = given.map((a) => ({ v: a.v, r: new Cell(a.v) }));
    const got = m.unref(m.callMethod(self, fn.name, refs));
    return {
      value: fromValue(machine, got, fn.returns),
      out: m.out.text,
      error: null,
      steps: m.steps,
      cut: m.full,
    };
  } catch (error) {
    return {
      value: undefined,
      out: m?.out.text ?? "",
      error: toError(error, m) ?? {
        kind: "runtime",
        message: "The program called exit.",
        line: m?.line ?? 0,
      },
      steps: m?.steps ?? [],
      cut: m?.full ?? false,
    };
  }
}

const vector = (inner: TypeNode): TypeNode => plainType("vector", [inner]);
function toValue(m: Machine, v: SolveArg, kind: SolveKind): Value {
  const java = m.java;
  const seq = (items: Value[], type: TypeNode): Seq => {
    if (java) {
      const s = new Seq(items, "array");
      s.as = m.convert(type);
      s.empty = m.maker(type);
      return s;
    }
    const s = m.maker(vector(type))() as Seq;
    s.a = items;
    return s;
  };
  const text = plainType(java ? "String" : "string");
  switch (kind) {
    case "int":
      return Number(v) | 0;
    case "long":
      return long(BigInt(Math.trunc(Number(v))));
    case "double":
      return real(Number(v));
    case "bool":
      return Boolean(v);
    case "string":
      return java ? String(v) : new Text(String(v));
    case "int[]":
      return seq(
        (v as number[]).map((x) => x | 0),
        plainType("int"),
      );
    case "string[]":
      return seq(
        (v as string[]).map((x) => (java ? x : new Text(x))),
        text,
      );
    case "int[][]":
      return seq(
        (v as number[][]).map((row) => toValue(m, row, "int[]")),
        java ? { ...plainType("int"), dims: 1 } : vector(plainType("int")),
      );
    case "list":
      return chain(m, v as number[]);
    case "tree":
      return tree(m, v as (number | null)[]);
  }
}
const node = (m: Machine, name: string, value: number): Value => {
  const made = m.construct(m.classes.get(name) as Cls, [{ v: value, r: null }]);
  return m.java ? made : new Pointer(new Cell(made), null, 0, name);
};
const inside = (v: Value): Obj => (v instanceof Pointer ? (v.ref.v as Obj) : (v as Obj));
const member = (v: Value, name: string) => inside(v).f.get(name) as Cell;
function chain(m: Machine, values: number[]): Value {
  let head: Value = null;
  for (const value of [...values].reverse()) {
    const made = node(m, "ListNode", value);
    member(made, "next").v = head;
    head = made;
  }
  return head;
}
function tree(m: Machine, values: (number | null)[]): Value {
  if (!values.length || values[0] === null) return null;
  const root = node(m, "TreeNode", values[0] as number);
  const row = [root];
  for (let i = 1; row.length > 0 && i < values.length;) {
    const at = row.shift() as Value;
    for (const side of ["left", "right"]) {
      const value = values[i++];
      if (value === null || value === undefined) continue;
      const child = node(m, "TreeNode", value);
      member(at, side).v = child;
      row.push(child);
    }
  }
  return root;
}

function fromValue(m: Machine, v: Value, kind: SolveKind): SolveArg {
  if (kind === "list") {
    const out: SolveArg[] = [];
    for (let at = v; at !== null && at !== undefined; at = member(at, "next").v) {
      out.push(num(member(at, "val").v));
      if (out.length > 20000) throw new Error("This list never ends: a next points back.");
    }
    return out;
  }
  if (kind === "tree") {
    const out: SolveArg[] = [];
    let row: Value[] = [v];
    while (row.some((x) => x !== null && x !== undefined)) {
      const after: Value[] = [];
      for (const x of row) {
        if (x === null || x === undefined) out.push(null);
        else {
          out.push(num(member(x, "val").v));
          after.push(member(x, "left").v, member(x, "right").v);
        }
      }
      row = after;
    }
    while (out.length > 0 && out.at(-1) === null) out.pop();
    return out;
  }
  if (v === null || v === undefined) return null;
  if (v instanceof Seq)
    return v.a.map((x) =>
      fromValue(m, x, kind === "int[][]" ? "int[]" : kind === "string[]" ? "string" : "int"),
    );
  const s = textOf(v);
  if (s !== null) return s;
  if (typeof v === "boolean") return v;
  if (v instanceof Real) return Number(v.v.toFixed(5));
  return num(v);
}
