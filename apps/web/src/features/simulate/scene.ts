import { brief, type Shown, type Step } from "@witness/mini";

/**
 * Turns one recorded step into what the simulation draws: small values as boxes; arrays as cells
 * with their index marks; stacks, queues, heaps, sets and maps in their own shapes; and objects
 * that point to each other as chains, trees and graphs. No React here, so it can be tested alone.
 */
export type Cell = { text: string; changed: boolean };
export type Mark = { name: string; i: number };
export type Box = { name: string; text: string; changed: boolean; was: string | null };
export type NodeBox = { id: number; text: string; changed: boolean; names: string[] };
export type Drawing =
  | {
      type: "cells";
      name: string;
      as: "array" | "string" | "tuple";
      cells: Cell[];
      marks: Mark[];
      /** The places this line reads, such as `j + 1` in `a[j + 1]`. */
      look: number[];
      /** The part being looked at, from a left mark to a right one. */
      range: [number, number] | null;
      more: number;
    }
  | { type: "grid"; name: string; rows: Cell[][]; row: Mark[]; column: Mark[]; more: number }
  | { type: "stack"; name: string; cells: Cell[]; more: number }
  | { type: "queue"; name: string; cells: Cell[]; more: number }
  | { type: "set"; name: string; cells: Cell[]; more: number }
  | { type: "heap"; name: string; cells: Cell[]; more: number }
  | {
      type: "map";
      name: string;
      entries: { key: string; value: string; changed: boolean }[];
      more: number;
    }
  | { type: "chain"; name: string; nodes: NodeBox[]; both: boolean; loop: number | null }
  | {
      type: "tree";
      name: string;
      nodes: (NodeBox & { x: number; y: number })[];
      edges: [number, number][];
      width: number;
      depth: number;
    }
  | {
      type: "graph";
      name: string;
      nodes: { key: string; state: "now" | "seen" | "waiting" | "plain" }[];
      edges: { from: number; to: number; label: string; both: boolean }[];
    }
  | { type: "object"; name: string; kind: string; boxes: Box[] }
  | { type: "table"; name: string; columns: string[]; rows: string[][]; more: number };
export type Scene = { boxes: Box[]; drawings: Drawing[]; calls: string[] };

type Obj = { k: "obj"; c: string; f: [string, Shown][]; id: number };
type Items = { k: string; v: Shown[]; id?: number; more?: number };
type Dict = { k: "map"; e: [Shown, Shown][]; id?: number; more?: number };
const isObj = (v: Shown | undefined): v is Obj =>
  v !== null && typeof v === "object" && "k" in v && v.k === "obj";
const isItems = (v: Shown | undefined): v is Items =>
  v !== null && typeof v === "object" && "v" in v;
const isMap = (v: Shown | undefined): v is Dict => v !== null && typeof v === "object" && "e" in v;
const isTable = (
  v: Shown | undefined,
): v is { k: "table"; cols: string[]; rows: Shown[][]; more?: number } =>
  v !== null && typeof v === "object" && "rows" in v;
const isRef = (v: Shown | undefined): v is { k: "ref"; id: number } =>
  v !== null && typeof v === "object" && "k" in v && v.k === "ref";
const isPlain = (v: Shown | undefined) =>
  !isObj(v) && !isItems(v) && !isMap(v) && !isTable(v) && !isRef(v);
const same = (a: Shown | undefined, b: Shown | undefined) =>
  JSON.stringify(a) === JSON.stringify(b);
/** A value in a cell: strings without their quotes, which the shape already shows. */
const inCell = (v: Shown): string =>
  typeof v === "string"
    ? v === ""
      ? "“”"
      : v.length > 14
        ? `${v.slice(0, 13)}…`
        : v
    : v !== null && typeof v === "object" && "c" in v && !("k" in v)
      ? v.c === " "
        ? "␣"
        : v.c
      : brief(v, 18);

const LEFT = /^(l|lo|low|left|start|begin|first)$/i;
const RIGHT = /^(r|hi|high|right|end|last)$/i;
const NEXT = /^(next|link|nxt|_next)$/i;
const BACK = /^(prev|previous|_prev)$/i;
const CHILD = /^(left|right|l|r|_left|_right)$/i;

/** How the code uses a name: as a stack, a queue, a heap, or by index. Worked out once a program. */
export type Uses = {
  lines: string[];
  kind: (name: string, was: string) => "array" | "stack" | "queue" | "heap" | "string";
  /** Names used between the brackets of `name[…]`, for the first and second pair. */
  index: (name: string, pair: 0 | 1) => Set<string>;
};
const escape = (name: string) => name.replace(/[$.]/g, "\\$&");
export function usesOf(code: string): Uses {
  const kinds = new Map<string, ReturnType<Uses["kind"]>>();
  const found = new Map<string, Set<string>>();
  const names = (text: string) => text.match(/[A-Za-z_$][\w$]*/g) ?? [];
  return {
    lines: code.split("\n"),
    kind(name, was) {
      if (was === "stack" || was === "queue" || was === "heap") return was;
      const key = name.replace(/^(self|this)\./, "");
      const old = kinds.get(key);
      if (old) return old;
      const n = escape(key);
      const at = (pattern: string) => new RegExp(pattern).test(code);
      const indexed = at(`\\b${n}\\s*\\[(?!\\s*(-1|0)\\s*\\]|\\s*\\])`);
      let kind: ReturnType<Uses["kind"]> = "array";
      if (at(`heap(push|pop|ify)\\(\\s*(self\\.)?${n}\\b`)) kind = "heap";
      else if (!indexed && at(`\\b${n}\\.(shift|popleft)\\(|\\b${n}\\.pop\\(0\\)`)) kind = "queue";
      else if (!indexed && at(`\\b${n}\\.pop\\(\\)`) && at(`\\b${n}\\.(push|append)\\(`))
        kind = "stack";
      kinds.set(key, kind);
      return kind;
    },
    index(name, pair) {
      const key = `${name}/${String(pair)}`;
      const old = found.get(key);
      if (old) return old;
      const out = new Set<string>();
      const n = escape(name.replace(/^(self|this)\./, ""));
      const one = new RegExp(
        pair === 0
          ? `\\b${n}\\s*(?:\\[([^\\]\\[]*)\\]|\\.(?:charAt|get|at|set|codePointAt)\\(([^(),]*)[,)])`
          : `\\b${n}\\s*\\[[^\\]\\[]*\\]\\s*\\[([^\\]\\[]*)\\]`,
        "g",
      );
      for (const match of code.matchAll(one))
        for (const word of names(match[1] ?? match[2] ?? "")) out.add(word);
      found.set(key, out);
      return out;
    },
  };
}

/**
 * Every object of a step by its number, with the names that point to it. `outer` are the last steps
 * of the functions that wait below: what they hold is still in memory, so it stays in the picture.
 */
function objectsOf(step: Step, outer: readonly Step[] = []) {
  const all = new Map<number, Obj>();
  const names = new Map<number, string[]>();
  const visit = (v: Shown) => {
    if (isObj(v)) {
      if (all.has(v.id)) return;
      all.set(v.id, v);
      for (const [, x] of v.f) visit(x);
    } else if (isItems(v)) v.v.forEach(visit);
    else if (isMap(v))
      for (const [k, x] of v.e) {
        visit(k);
        visit(x);
      }
  };
  for (const [name, value] of step.v) {
    visit(value);
    if (isObj(value) || isRef(value)) {
      const list = names.get(value.id) ?? [];
      list.push(name);
      names.set(value.id, list);
    }
  }
  for (const other of outer) for (const [, value] of other.v) visit(value);
  return { all, names };
}
const idIn = (v: Shown | undefined): number | null => (isObj(v) || isRef(v) ? v.id : null);
const field = (o: Obj, name: RegExp) => o.f.find(([key]) => name.test(key));
const isLink = (o: Obj) =>
  field(o, NEXT) !== undefined && !(field(o, /^(left|right)$/i) !== undefined);
const isBranch = (o: Obj) => o.f.filter(([key]) => CHILD.test(key)).length === 2;
const labelOf = (o: Obj) => {
  const own = o.f.filter(
    ([key, v]) =>
      isPlain(v) && !NEXT.test(key) && !BACK.test(key) && !CHILD.test(key) && v !== null,
  );
  const main = own.find(([key]) => /^(val|value|data|key|item|name)$/i.test(key));
  const rest = own.filter((x) => x !== main);
  if (main && rest.length === 0) return inCell(main[1]);
  return (main ? [main, ...rest] : own)
    .slice(0, 3)
    .map(([key, v], i) => (i === 0 && main ? inCell(v) : `${key} ${inCell(v)}`))
    .join(" · ");
};

/** The last step of each function that waits below the one that's running. */
export function waiting(steps: readonly Step[], at: number): Step[] {
  const out: Step[] = [];
  let depth = steps[at]?.s.length ?? 0;
  for (let i = at - 1; i >= 0 && depth > 1; i--) {
    const step = steps[i] as Step;
    if (step.s.length < depth) {
      out.push(step);
      depth = step.s.length;
    }
  }
  return out;
}

export function sceneOf(
  step: Step,
  before: Step | null,
  uses: Uses,
  outer: readonly Step[] = [],
): Scene {
  const now = objectsOf(step, outer);
  const old = before ? objectsOf(before, outer) : null;
  const same_ =
    before !== null && before.s.length === step.s.length && before.s.at(-1) === step.s.at(-1);
  const was = new Map(same_ ? before.v : []);
  const boxes: Box[] = [];
  const drawings: Drawing[] = [];
  const done = new Set<number>();
  const numbers = new Map(step.v.filter((x): x is [string, number] => typeof x[1] === "number"));
  const places = new Map(
    step.v.flatMap(([name, v]) =>
      v !== null && typeof v === "object" && "k" in v && v.k === "at" && "i" in v
        ? [[name, v as { of?: number; i: number }] as const]
        : [],
    ),
  );

  const marksFor = (name: string, id: number | undefined, length: number, pair: 0 | 1): Mark[] => {
    const used = uses.index(name, pair);
    const marks: Mark[] = [];
    for (const [key, i] of numbers) {
      const ends = used.size > 0 && pair === 0 && (LEFT.test(key) || RIGHT.test(key)) && length > 2;
      if ((used.has(key) || ends) && Number.isInteger(i) && i >= -1 && i <= length)
        marks.push({ name: key, i });
    }
    if (pair === 0)
      for (const [key, at] of places)
        if (at.of !== undefined && at.of === id) marks.push({ name: key, i: at.i });
    return marks;
  };
  const line = uses.lines[step.l - 1] ?? "";
  /** The places of `name` that the running line names: `j` and `j + 1` in `a[j] > a[j + 1]`. */
  const lookAt = (name: string, length: number): number[] => {
    const n = escape(name.replace(/^(self|this)\./, ""));
    const found = new Set<number>();
    const one = new RegExp(
      `\\b${n}\\s*(?:\\[|\\.(?:charAt|get|at)\\()\\s*([A-Za-z_$][\\w$]*|\\d+)\\s*(?:([+-])\\s*(\\d+))?\\s*[\\])]`,
      "g",
    );
    for (const match of line.matchAll(one)) {
      const base = /^\d/.test(match[1] ?? "") ? Number(match[1]) : numbers.get(match[1] ?? "");
      if (base === undefined) continue;
      const i = base + (match[2] === "-" ? -1 : 1) * Number(match[3] ?? 0);
      if (i >= 0 && i < length) found.add(i);
    }
    return [...found];
  };
  const rangeOf = (marks: Mark[], length: number): [number, number] | null => {
    const left = marks.find((m) => LEFT.test(m.name));
    const right = marks.find((m) => RIGHT.test(m.name));
    if (!left || !right) return null;
    return [Math.max(0, left.i), Math.min(length - 1, right.i)];
  };
  const cellsOf = (list: Shown[], prev: Shown[] | null): Cell[] =>
    list.map((v, i) => ({
      text:
        isRef(v) && now.all.has(v.id)
          ? labelOf(now.all.get(v.id) as Obj)
          : isObj(v)
            ? labelOf(v) || v.c
            : inCell(v),
      changed: prev !== null && !same(prev[i], v),
    }));

  const drawItems = (name: string, value: Items, prev: Shown | undefined) => {
    const more = value.more ?? 0;
    const olds = isItems(prev) ? prev.v : null;
    if (value.k === "set") {
      const had = new Set(olds?.map((v) => JSON.stringify(v)));
      drawings.push({
        type: "set",
        name,
        cells: value.v.map((v) => ({
          text: inCell(v),
          changed: olds !== null && !had.has(JSON.stringify(v)),
        })),
        more,
      });
      return;
    }
    // `g[i][j]` is a table even when it's called g.
    const graph =
      uses.index(name, 1).size > 0 && !/graph|adj/i.test(name) ? null : graphOf(name, value, step);
    if (graph) {
      drawings.push(graph);
      return;
    }
    const rows =
      value.v.length > 0 &&
      value.k !== "tuple" &&
      value.v.every((v) => isItems(v) && v.k !== "set");
    const kind = uses.kind(name, value.k);
    if (rows && kind === "array") {
      const inner = value.v as Items[];
      const wide = Math.max(...inner.map((row) => row.v.length));
      drawings.push({
        type: "grid",
        name,
        rows: inner.map((row, r) => {
          const p = olds?.[r];
          return cellsOf(row.v, olds === null ? null : isItems(p) ? p.v : []);
        }),
        row: marksFor(name, value.id, inner.length, 0),
        column: marksFor(name, value.id, wide, 1),
        more,
      });
      return;
    }
    const cells = cellsOf(value.v, olds);
    if (kind === "stack" || kind === "queue") {
      drawings.push({ type: kind, name, cells: moved(value.v, olds, cells, kind), more });
      return;
    }
    if (kind === "heap") {
      drawings.push({ type: "heap", name, cells, more });
      return;
    }
    const marks = value.k === "tuple" ? [] : marksFor(name, value.id, value.v.length, 0);
    drawings.push({
      type: "cells",
      name,
      as: value.k === "tuple" ? "tuple" : "array",
      cells,
      marks,
      look: lookAt(name, value.v.length),
      range: rangeOf(marks, value.v.length),
      more,
    });
  };

  const drawObject = (name: string, value: Obj, prev: Shown | undefined, depth: number) => {
    if (done.has(value.id)) return;
    if (isLink(value)) {
      drawChains(name);
      return;
    }
    if (isBranch(value)) {
      drawTree(name, value.id);
      return;
    }
    done.add(value.id);
    const olds = new Map(isObj(prev) ? prev.f : []);
    const own: Box[] = [];
    for (const [key, v] of value.f)
      if (isPlain(v) || depth > 1)
        own.push({
          name: key,
          text: brief(v, 26),
          changed: olds.size > 0 && !same(olds.get(key), v),
          was: olds.has(key) && !same(olds.get(key), v) ? brief(olds.get(key) as Shown, 18) : null,
        });
    // `this` of a class that only holds functions has nothing to show.
    if (own.length > 0 || (value.f.length === 0 && !/^(this|self)$/.test(name)))
      drawings.push({ type: "object", name, kind: value.c, boxes: own });
    if (depth <= 1)
      for (const [key, v] of value.f)
        if (!isPlain(v)) drawAny(`${name}.${key}`, v, olds.get(key), depth + 1);
  };

  const drawChains = (name: string) => {
    const links = [...now.all.values()].filter((o) => isLink(o) && !done.has(o.id));
    const to = new Map(links.map((o) => [o.id, idIn(field(o, NEXT)?.[1])]));
    const pointed = new Set([...to.values()].filter((x): x is number => x !== null));
    const heads = links.filter((o) => !pointed.has(o.id));
    let first = true;
    for (const head of heads.length > 0 ? heads : links.slice(0, 1)) {
      const nodes: NodeBox[] = [];
      const order = new Map<number, number>();
      let at: number | null = head.id;
      while (at !== null && !order.has(at) && nodes.length < 40) {
        const o = now.all.get(at);
        if (!o || done.has(at)) break;
        done.add(at);
        order.set(at, nodes.length);
        const earlier = old?.all.get(at);
        nodes.push({
          id: at,
          text: labelOf(o),
          changed:
            same_ &&
            (!earlier ||
              labelOf(earlier) !== labelOf(o) ||
              idIn(field(earlier, NEXT)?.[1]) !== idIn(field(o, NEXT)?.[1])),
          names: namesFor(at),
        });
        at = to.get(at) ?? null;
      }
      if (nodes.length > 0)
        drawings.push({
          type: "chain",
          name: first ? name : (nodes[0]?.names[0] ?? name),
          nodes,
          both: field(head, BACK) !== undefined,
          loop: at !== null ? (order.get(at) ?? null) : null,
        });
      first = false;
    }
  };
  /** The variables that point to an object, and the fields of other objects that do (`list.head`). */
  const namesFor = (id: number): string[] => {
    const own = now.names.get(id) ?? [];
    const inside = step.v.flatMap(([name, v]) =>
      isObj(v) && !isLink(v) && !isBranch(v)
        ? v.f
            .filter(([, x]) => idIn(x) === id)
            .map(([key]) => (/^(self|this)$/.test(name) ? key : `${name}.${key}`))
        : [],
    );
    return [...own, ...inside].slice(0, 4);
  };

  const drawTree = (name: string, id: number) => {
    // The whole tree when a parent is known; else from here down.
    let top = id;
    for (let i = 0; i < 40; i++) {
      const up = [...now.all.values()].find((o) =>
        o.f.some(([key, v]) => CHILD.test(key) && idIn(v) === top),
      );
      if (!up || up.id === top) break;
      top = up.id;
    }
    const nodes: (NodeBox & { x: number; y: number })[] = [];
    const edges: [number, number][] = [];
    let x = 0;
    let depth = 0;
    const walk = (at: number | null, y: number): number | null => {
      if (at === null || done.has(at) || nodes.length > 40) return null;
      const o = now.all.get(at);
      if (!o) return null;
      done.add(at);
      depth = Math.max(depth, y);
      const [left, right] = o.f.filter(([key]) => CHILD.test(key)).map(([, v]) => idIn(v));
      const l = walk(left ?? null, y + 1);
      const place = x++;
      const earlier = old?.all.get(at);
      const index = nodes.length;
      nodes.push({
        id: at,
        text: labelOf(o),
        changed: same_ && (!earlier || labelOf(earlier) !== labelOf(o)),
        names: namesFor(at),
        x: place,
        y,
      });
      const r = walk(right ?? null, y + 1);
      if (l !== null) edges.push([index, l]);
      if (r !== null) edges.push([index, r]);
      return index;
    };
    walk(top, 0);
    if (nodes.length > 0) drawings.push({ type: "tree", name, nodes, edges, width: x, depth });
  };

  const drawAny = (name: string, value: Shown, prev: Shown | undefined, depth: number) => {
    if (isItems(value)) {
      drawItems(name, value, prev);
      // Objects in a list that aren't drawn as nodes elsewhere stay in their cells.
      return;
    }
    if (isMap(value)) {
      const graph = graphOf(name, value, step);
      if (graph) {
        drawings.push(graph);
        return;
      }
      const olds = new Map(isMap(prev) ? prev.e.map(([k, v]) => [JSON.stringify(k), v]) : []);
      drawings.push({
        type: "map",
        name,
        entries: value.e.map(([k, v]) => ({
          key: brief(k, 20),
          value: isObj(v) ? labelOf(v) || v.c : brief(v, 26),
          changed: isMap(prev) && !same(olds.get(JSON.stringify(k)), v),
        })),
        more: value.more ?? 0,
      });
      return;
    }
    if (isTable(value)) {
      drawings.push({
        type: "table",
        name,
        columns: value.cols,
        rows: value.rows.map((row) => row.map((v) => inCell(v))),
        more: value.more ?? 0,
      });
      return;
    }
    if (isObj(value)) drawObject(name, value, prev, depth);
    else if (isRef(value)) {
      const target = now.all.get(value.id);
      if (target) drawObject(name, target, undefined, depth);
    }
  };

  for (const [name, value] of step.v) {
    const prev = was.get(name);
    if (/^(args|argv)$/.test(name) && isItems(value) && value.v.length === 0) continue;
    // Text that the code reads letter by letter is drawn as cells.
    if (
      typeof value === "string" &&
      value.length > 0 &&
      value.length <= 40 &&
      uses.index(name, 0).size > 0
    ) {
      const marks = marksFor(name, undefined, value.length, 0);
      drawings.push({
        type: "cells",
        name,
        as: "string",
        cells: cellsOf([...value], typeof prev === "string" ? [...prev] : null),
        marks,
        look: lookAt(name, value.length),
        range: rangeOf(marks, value.length),
        more: 0,
      });
      continue;
    }
    if (isPlain(value)) {
      const changed = same_ && !same(prev, value);
      const text =
        value !== null && typeof value === "object" && "w" in value && value.w === "?"
          ? "no value yet"
          : brief(value, 40);
      boxes.push({
        name,
        text,
        changed,
        was: changed && was.has(name) ? brief(prev as Shown, 18) : null,
      });
      continue;
    }
    drawAny(name, value, prev, 0);
  }
  // A list or tree that a waiting function holds stays in view while this one works on it.
  for (const other of outer)
    for (const [name, value] of other.v) {
      const id = idIn(value);
      const o = id === null ? undefined : now.all.get(id);
      if (o && !done.has(o.id) && (isLink(o) || isBranch(o))) drawObject(name, o, undefined, 0);
    }
  return { boxes, drawings: drawings.slice(0, 12), calls: step.s };
}

/** In a stack or queue only what came in is new, though every place may hold something else. */
function moved(now: Shown[], old: Shown[] | null, cells: Cell[], kind: "stack" | "queue"): Cell[] {
  if (old === null) return cells;
  if (now.length > old.length)
    return cells.map((cell, i) => ({ ...cell, changed: i >= old.length }));
  if (kind === "queue") return cells.map((cell) => ({ ...cell, changed: false }));
  return cells;
}

const GRAPH = /^(graph|adj|adjacency|adj_list|adjList|neighbou?rs|roads|network|g|links)$/i;
function graphOf(name: string, value: Items | Dict, step: Step): Drawing | null {
  if (!GRAPH.test(name.replace(/^.*\./, ""))) return null;
  const rows: [string, Shown][] = isMap(value)
    ? value.e.map(([k, v]) => [inCell(k), v])
    : value.v.map((v, i) => [String(i), v]);
  if (rows.length < 2 || rows.length > 14 || !rows.every(([, v]) => isItems(v) || isMap(v)))
    return null;
  const keys = rows.map(([k]) => k);
  const matrix =
    !isMap(value) &&
    rows.every(
      ([, v]) =>
        isItems(v) &&
        v.k !== "set" &&
        v.v.length === rows.length &&
        v.v.every((x) => typeof x === "number" && (x === 0 || x === 1)),
    ) &&
    rows.some(([, v]) => isItems(v) && v.v.length > 0);
  const raw: { from: number; to: number; label: string }[] = [];
  const add = (from: number, to: Shown, label = "") => {
    const key = inCell(to);
    let at = keys.indexOf(key);
    if (at < 0) {
      if (keys.length > 13) return;
      at = keys.push(key) - 1;
    }
    raw.push({ from, to: at, label });
  };
  rows.forEach(([, list], from) => {
    if (isMap(list)) for (const [to, weight] of list.e) add(from, to, brief(weight));
    else if (isItems(list))
      list.v.forEach((to, i) => {
        if (matrix) {
          if (to === 1) raw.push({ from, to: i, label: "" });
        } else if (isItems(to) && to.v.length === 2)
          add(from, to.v[0] as Shown, brief(to.v[1] as Shown));
        else if (isPlain(to)) add(from, to);
      });
  });
  const edges: { from: number; to: number; label: string; both: boolean }[] = [];
  for (const e of raw) {
    const back = edges.find((x) => x.from === e.to && x.to === e.from && x.label === e.label);
    if (back) back.both = true;
    else if (!edges.some((x) => x.from === e.from && x.to === e.to))
      edges.push({ ...e, both: false });
  }
  const held = (pattern: RegExp) => {
    const out = new Set<string>();
    for (const [key, v] of step.v)
      if (pattern.test(key)) {
        if (isItems(v)) {
          const flags = v.v.length === rows.length && v.v.every((x) => typeof x === "boolean");
          v.v.forEach((x, i) => {
            if (flags) {
              if (x === true) out.add(keys[i] ?? "");
            } else
              out.add(inCell(isItems(x) ? (x.v.find((y) => keys.includes(inCell(y))) ?? null) : x));
          });
        } else if (isMap(v)) for (const [k] of v.e) out.add(inCell(k));
      }
    return out;
  };
  const seen = held(/^(visited|seen|done|order|closed)$/i);
  const waiting = held(/^(queue|q|stack|frontier|heap|pq|to_?visit)$/i);
  const at = step.v.find(([key]) => /^(node|current|curr|cur|u|vertex)$/i.test(key))?.[1];
  const here = at === undefined ? null : inCell(at);
  return {
    type: "graph",
    name,
    nodes: keys.map((key) => ({
      key,
      state: key === here ? "now" : seen.has(key) ? "seen" : waiting.has(key) ? "waiting" : "plain",
    })),
    edges,
  };
}
