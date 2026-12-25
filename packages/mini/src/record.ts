import {
  Ch,
  ClassRef,
  Dict,
  Fn,
  Iter,
  Long,
  Obj,
  Pointer,
  Real,
  Seq,
  Stream,
  Text,
  num,
  type Value,
} from "./values.js";

/**
 * A value as the simulation shows it. Plain JSON, so a trace can be stored with a lesson, and the
 * same for every language: Python's recorder writes this shape too.
 */
export type Shown =
  | number
  | string
  | boolean
  | null
  /** A single character. */
  | { c: string }
  /** Anything kept in order. `k` says how it's used: array, stack, queue, heap, set, tuple… */
  | { k: string; v: Shown[]; id?: number; more?: number }
  | { k: "map"; e: [Shown, Shown][]; id?: number; more?: number }
  /** An object with its members. */
  | { k: "obj"; c: string; f: [string, Shown][]; id: number }
  /** Points to an object that's drawn once. */
  | { k: "ref"; id: number }
  /** A place in an array. */
  | { k: "at"; of?: number; i: number }
  /** Rows and columns with names: a DataFrame. */
  | { k: "table"; cols: string[]; rows: Shown[][]; more?: number }
  | { k: "word"; w: string };

export type Step = {
  /** The line that ran, from 1. */
  l: number;
  /** The variables after it, in the order they were made. */
  v: [string, Shown][];
  /** How much of the output had been printed: its length in characters. */
  o: number;
  /** What it did, in a sentence. */
  n: string;
  /** The functions that are open, from the outside in: `fib(3)`. */
  s: string[];
  /** Whether a test on this line was true. */
  t?: boolean;
};

const MANY = 40;

/** Copies a value for showing. Objects appear in full once per step and as a reference after. */
export function show(value: Value, seen: Set<number>, depth = 0): Shown {
  if (value === undefined) return { k: "word", w: "?" };
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") return value.length > 120 ? `${value.slice(0, 119)}…` : value;
  if (value instanceof Text) return value.s.length > 120 ? `${value.s.slice(0, 119)}…` : value.s;
  if (value instanceof Real)
    return Number.isFinite(value.v) ? tidy(value.v) : { k: "word", w: String(value.v) };
  if (value instanceof Long)
    return typeof value.v === "number" ? value.v : { k: "word", w: String(value.v) };
  if (value instanceof Ch) return { c: value.code === 0 ? "\\0" : String.fromCharCode(value.code) };
  if (value instanceof Seq) {
    if (seen.has(value.id) || depth > 6) return { k: "ref", id: value.id };
    seen.add(value.id);
    const items = value.a.slice(0, MANY).map((item) => show(item, seen, depth + 1));
    return {
      k: SEQ[value.kind] ?? "array",
      v: items,
      id: value.id,
      ...(value.a.length > MANY ? { more: value.a.length - MANY } : {}),
    };
  }
  if (value instanceof Dict) {
    if (seen.has(value.id) || depth > 6) return { k: "ref", id: value.id };
    seen.add(value.id);
    const entries = value.sorted ? value.list : [...value.keys.values()];
    const more = entries.length > MANY ? { more: entries.length - MANY } : {};
    if (value.isSet)
      return {
        k: "set",
        v: entries.slice(0, MANY).map((e) => show(e.k, seen, depth + 1)),
        id: value.id,
        ...more,
      };
    return {
      k: "map",
      e: entries
        .slice(0, MANY)
        .map((e): [Shown, Shown] => [show(e.k, seen, depth + 1), show(e.v, seen, depth + 1)]),
      id: value.id,
      ...more,
    };
  }
  if (value instanceof Obj) {
    if (value.cls.name === "pair" || value.cls.name === "Entry")
      return { k: "tuple", v: [...value.f.values()].map((ref) => show(ref.v, seen, depth + 1)) };
    if (value.gone) return { k: "word", w: "deleted" };
    if (value.cls["kind"] === "enum") {
      const name = value.f.get("$name")?.v;
      return { k: "word", w: String(name) };
    }
    if (seen.has(value.id) || seen.size > 60) return { k: "ref", id: value.id };
    seen.add(value.id);
    return {
      k: "obj",
      c: value.cls.name || "object",
      f: [...value.f]
        .filter(([name]) => !name.startsWith("$"))
        .map(([name, ref]): [string, Shown] => [name, show(ref.v, seen, depth + 1)]),
      id: value.id,
    };
  }
  if (value instanceof Pointer) {
    if (value.seq) {
      if (value.i === 0 && !seen.has(value.seq.id)) return show(value.seq, seen, depth + 1);
      return { k: "at", of: value.seq.id, i: value.i };
    }
    const to = value.to?.v;
    if (value.to === null) return null;
    if (to instanceof Obj) return show(to, seen, depth);
    return { k: "tuple", v: [show(to, seen, depth + 1)] };
  }
  if (value instanceof Iter) {
    if (value.of instanceof Seq) return { k: "at", of: value.of.id, i: value.i };
    return { k: "word", w: `at ${String(value.i)}` };
  }
  if (value instanceof Fn) return { k: "word", w: `${value.name || "function"}()` };
  if (value instanceof ClassRef) return { k: "word", w: value.name };
  if (value instanceof Stream) return { k: "word", w: "stream" };
  return { k: "word", w: "?" };
}
const SEQ: Record<string, string> = {
  array: "array",
  vector: "array",
  ArrayList: "array",
  List: "array",
  bitset: "array",
  stream: "array",
  list: "list",
  LinkedList: "queue",
  deque: "queue",
  queue: "queue",
  ArrayDeque: "queue",
  stack: "stack",
  Stack: "stack",
  heap: "heap",
  PriorityQueue: "heap",
  tuple: "tuple",
};
const tidy = (v: number) => Number(v.toPrecision(10));

/** A shown value in one short line, for the sentences and small boxes. */
export function brief(value: Shown, limit = 48): string {
  const text = say(value);
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}
function say(value: Shown): string {
  if (value === null) return "null";
  if (typeof value === "string") return `"${value}"`;
  if (typeof value !== "object") return String(value);
  if ("c" in value && !("k" in value)) return `'${value.c}'`;
  switch (value.k) {
    case "map":
      return `{${(value as { e: [Shown, Shown][] }).e.map(([k, v]) => `${say(k)}: ${say(v)}`).join(", ")}}`;
    case "obj": {
      const { c, f } = value as { c: string; f: [string, Shown][] };
      return `${c}(${f.map(([k, v]) => (v !== null && typeof v === "object" && "k" in v ? `${k}: …` : `${k}: ${say(v)}`)).join(", ")})`;
    }
    case "ref":
      return "same object";
    case "at":
      return `index ${String((value as { i: number }).i)}`;
    case "table": {
      const { cols, rows, more } = value as { cols: string[]; rows: Shown[][]; more?: number };
      return `a table of ${String(rows.length + (more ?? 0))} rows: ${cols.join(", ")}`;
    }
    case "word":
      return (value as { w: string }).w;
    default: {
      const { v, more } = value as { v: Shown[]; more?: number };
      const inside = v.map(say).join(", ") + (more ? `, … ${String(more)} more` : "");
      return value.k === "tuple"
        ? `(${inside})`
        : value.k === "set"
          ? `{${inside}}`
          : `[${inside}]`;
    }
  }
}

/** The plain number in a value that has one, for index marks. */
export const indexOf = (value: Value): number | null =>
  typeof value === "number" || value instanceof Long ? num(value) : null;
