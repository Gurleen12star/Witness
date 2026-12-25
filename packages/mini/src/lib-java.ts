import type { TypeNode } from "./ast.js";
import { format } from "./format.js";
import { Cls, type Arg, type Library, type Machine } from "./machine.js";
import {
  Cell,
  ch,
  Ch,
  ClassRef,
  Dict,
  Fn,
  Iter,
  long,
  Long,
  lowerBound,
  MiniRuntimeError,
  num,
  Obj,
  real,
  Real,
  Seq,
  Stream,
  Text,
  type DictKind,
  type SeqKind,
  type Value,
} from "./values.js";

const PACKAGES: Record<string, string> = {
  NoSuchElementException: "java.util",
  EmptyStackException: "java.util",
  InputMismatchException: "java.util",
  ConcurrentModificationException: "java.util",
  MissingFormatArgumentException: "java.util",
  IllegalFormatConversionException: "java.util",
  IOException: "java.io",
  FileNotFoundException: "java.io",
};

/** How Java writes a double: 2.0, 0.001, 1.0E10. */
export function javaReal(v: number, single = false): string {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "Infinity" : "-Infinity";
  if (v === 0) return Object.is(v, -0) ? "-0.0" : "0.0";
  let text = String(v);
  if (single)
    for (let p = 1; p <= 9; p++)
      if (Math.fround(Number(v.toPrecision(p))) === v) {
        text = String(Number(v.toPrecision(p)));
        break;
      }
  const size = Math.abs(v);
  if (size >= 1e-3 && size < 1e7) return text.includes(".") ? text : `${text}.0`;
  const [head = "", power = "0"] = Number(text).toExponential().split("e");
  return `${head.includes(".") ? head : `${head}.0`}E${String(Number(power))}`;
}

/** The part of Java's library that courses and coding rounds use. */
export function javaLibrary(m: Machine): Library {
  const fail = (text: string, type = "RuntimeException"): never => {
    throw new MiniRuntimeError(text, m.line, type);
  };
  const call = (fn: Value, ...args: Value[]) =>
    m.callValue(
      fn,
      args.map((v) => ({ v, r: null })),
    );
  const yes = (fn: Value, ...args: Value[]) => m.truthy(call(fn, ...args));
  const text = (v: Value): string =>
    typeof v === "string"
      ? v
      : v instanceof Text
        ? v.s
        : v instanceof Ch
          ? String.fromCharCode(v.code)
          : fail("A String is needed here.", "ClassCastException");

  /* ---------------------------------------------------------------------- Values as text */

  const str = (v: Value): string => {
    if (typeof v === "string") return v;
    if (typeof v === "number") return String(v);
    if (v === null || v === undefined) return "null";
    if (typeof v === "boolean") return String(v);
    if (v instanceof Real) return javaReal(v.v, v.single);
    if (v instanceof Long) return String(v.v);
    if (v instanceof Ch) return String.fromCharCode(v.code);
    if (v instanceof Text) return v.s;
    if (v instanceof Seq) {
      if (v.kind === "array") return `${typeCode(v)}@${(0x1b6d3586 + v.id * 4096).toString(16)}`;
      return `[${v.a.map(str).join(", ")}]`;
    }
    if (v instanceof Dict) {
      const list = m.entries(v);
      return v.isSet
        ? `[${list.map((e) => str(e.k)).join(", ")}]`
        : `{${list.map((e) => `${str(e.k)}=${str(e.v)}`).join(", ")}}`;
    }
    if (v instanceof Obj) {
      if (!(v.cls instanceof Cls)) {
        if (v.cls.name === "Entry") return `${str(v.f.get("key")?.v)}=${str(v.f.get("value")?.v)}`;
        if (v.cls.name === "Optional") {
          const x = v.f.get("value")?.v;
          return x === null ? "Optional.empty" : `Optional[${str(x)}]`;
        }
        return v.cls.name;
      }
      if (v.cls.hasMethod("toString")) return str(m.callMethod(v, "toString", []));
      if (v.cls.kind === "enum") return String(v.f.get("$name")?.v);
      if (v.cls.kind === "record")
        return `${v.cls.name}[${v.cls.decl.record.map((p) => `${p.name}=${str(v.f.get(p.name)?.v)}`).join(", ")}]`;
      return `${v.cls.name || "Main$1"}@${(m.hash(v) >>> 0).toString(16)}`;
    }
    if (v instanceof Fn) return "Main$$Lambda@1b6d3586";
    if (v instanceof ClassRef) return `class ${v.name}`;
    return "?";
  };
  m.str = str;
  const typeCode = (s: Seq): string => {
    const x = s.a.find((e) => e !== null && e !== undefined) ?? s.empty?.();
    return x instanceof Seq
      ? `[${typeCode(x)}`
      : typeof x === "number"
        ? "[I"
        : x instanceof Real
          ? "[D"
          : x instanceof Long
            ? "[J"
            : x instanceof Ch
              ? "[C"
              : typeof x === "boolean"
                ? "[Z"
                : typeof x === "string"
                  ? "[Ljava.lang.String;"
                  : "[Ljava.lang.Object;";
  };
  const deep = (v: Value): string =>
    v instanceof Seq && v.kind === "array" ? `[${v.a.map(deep).join(", ")}]` : str(v);

  /* ----------------------------------------------------------------------------- Order */

  const natural = (fn: Value | undefined) =>
    fn === undefined || fn === null
      ? (a: Value, b: Value) => m.compare(a, b)
      : (a: Value, b: Value) => num(call(fn, a, b));
  const comparator = (compare: (a: Value, b: Value) => number) =>
    new Fn("compare", ([a, b]) => Math.sign(compare(a, b)), 2);
  const by = (key: Value, inner?: Value) => {
    const compare = natural(inner);
    return comparator((a, b) => compare(call(key, a), call(key, b)));
  };

  /* ------------------------------------------------------------------------------ Lists */

  const list = (items: Value[], kind: SeqKind = "ArrayList") => new Seq(items, kind);
  const fixedList = (items: Value[]) => {
    const made = new Seq(items, "List");
    (made as Seq & { frozen?: boolean }).frozen = true;
    return made;
  };
  const items = (v: Value): Value[] => {
    if (v instanceof Seq) return v.a;
    if (v instanceof Dict) return m.entries(v).map((e) => (v.isSet ? e.k : m.entry(e, v)));
    return m.each(v).map((r) => r.v);
  };
  const outside = (i: number, n: number) =>
    fail(`Index ${String(i)} out of bounds for length ${String(n)}`, "IndexOutOfBoundsException");
  const optional = (v: Value) => {
    const o = new Obj({ name: "Optional" });
    o.f.set("value", new Cell(v ?? null));
    return o;
  };

  // Java's own heap moves: the array inside a PriorityQueue looks as it does there.
  const up = (s: Seq, compare: (a: Value, b: Value) => number, k: number) => {
    const { a } = s;
    const x = a[k];
    while (k > 0) {
      const p = (k - 1) >>> 1;
      if (compare(x, a[p]) >= 0) break;
      a[k] = a[p];
      k = p;
    }
    a[k] = x;
  };
  const down = (s: Seq, compare: (a: Value, b: Value) => number, k: number) => {
    const { a } = s;
    const x = a[k];
    const half = a.length >>> 1;
    while (k < half) {
      let c = 2 * k + 1;
      if (c + 1 < a.length && compare(a[c], a[c + 1]) > 0) c += 1;
      if (compare(x, a[c]) <= 0) break;
      a[k] = a[c];
      k = c;
    }
    a[k] = x;
  };
  type Heap = Seq & { compare?: (a: Value, b: Value) => number };
  const heapOrder = (s: Heap) => (s.compare ??= (a, b) => m.compare(a, b));
  const offer = (s: Heap, v: Value) => {
    if (v === null) fail("null can't be put in a PriorityQueue.", "NullPointerException");
    s.a.push(v);
    up(s, heapOrder(s), s.a.length - 1);
  };
  const poll = (s: Heap): Value => {
    if (s.a.length === 0) return null;
    const first = s.a[0];
    const last = s.a.pop();
    if (s.a.length > 0) {
      s.a[0] = last;
      down(s, heapOrder(s), 0);
    }
    return first;
  };

  const seqMethod = (s: Seq, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    const b = args[1]?.v;
    const heap = s.kind === "PriorityQueue";
    const changes =
      /^(add|set|remove|clear|push|pop|offer|poll|put|sort|addAll|removeIf|replaceAll|addFirst|addLast)$/.test(
        name,
      );
    if (
      changes &&
      (s as Seq & { frozen?: boolean }).frozen &&
      !(name === "set" && (s as Seq & { backed?: boolean }).backed) &&
      !(name === "sort" && (s as Seq & { backed?: boolean }).backed)
    )
      return fail("This list can't be changed.", "UnsupportedOperationException");
    switch (name) {
      case "size":
        return s.a.length;
      case "isEmpty":
      case "empty":
        return s.a.length === 0;
      case "get":
      case "elementAt": {
        const i = num(a);
        if (i < 0 || i >= s.a.length) return outside(i, s.a.length);
        return s.a[i];
      }
      case "set": {
        const i = num(a);
        if (i < 0 || i >= s.a.length) return outside(i, s.a.length);
        const old = s.a[i];
        s.a[i] = b;
        return old;
      }
      case "add":
        if (heap) {
          offer(s, a);
          return true;
        }
        if (args.length === 2) {
          const i = num(a);
          if (i < 0 || i > s.a.length) return outside(i, s.a.length);
          s.a.splice(i, 0, b);
          return undefined;
        }
        s.a.push(a);
        return true;
      case "addLast":
      case "offerLast":
      case "addElement":
        s.a.push(a);
        return true;
      case "offer":
        if (heap) offer(s, a);
        else s.a.push(a);
        return true;
      case "push":
        // A Stack grows at its end; a Deque used as a stack grows at its front.
        if (s.kind === "Stack") s.a.push(a);
        else s.a.unshift(a);
        return a;
      case "addFirst":
      case "offerFirst":
        s.a.unshift(a);
        return true;
      case "pop":
        if (s.a.length === 0)
          return s.kind === "Stack"
            ? fail("null", "EmptyStackException")
            : fail("null", "NoSuchElementException");
        return s.kind === "Stack" ? s.a.pop() : s.a.shift();
      case "peek":
        if (s.kind === "Stack")
          return s.a.length === 0 ? fail("null", "EmptyStackException") : s.a.at(-1);
        return s.a.length === 0 ? null : s.a[0];
      case "peekFirst":
        return s.a.length === 0 ? null : s.a[0];
      case "peekLast":
        return s.a.length === 0 ? null : s.a.at(-1);
      case "poll":
        return heap ? poll(s) : s.a.length === 0 ? null : s.a.shift();
      case "pollFirst":
        return s.a.length === 0 ? null : s.a.shift();
      case "pollLast":
        return s.a.length === 0 ? null : s.a.pop();
      case "element":
      case "getFirst":
      case "firstElement":
        return s.a.length === 0 ? fail("null", "NoSuchElementException") : s.a[0];
      case "getLast":
      case "lastElement":
        return s.a.length === 0 ? fail("null", "NoSuchElementException") : s.a.at(-1);
      case "removeFirst":
        return s.a.length === 0 ? fail("null", "NoSuchElementException") : s.a.shift();
      case "removeLast":
        return s.a.length === 0 ? fail("null", "NoSuchElementException") : s.a.pop();
      case "remove": {
        if (args.length === 0) {
          if (s.a.length === 0) return fail("null", "NoSuchElementException");
          return heap ? poll(s) : s.a.shift();
        }
        // remove(int) takes a place, remove(Object) a value: Integer.valueOf marks the second.
        if (
          typeof a === "number" &&
          !boxed.has(args[0] as Arg) &&
          /^(ArrayList|LinkedList|Stack|List)$/.test(s.kind)
        ) {
          if (a < 0 || a >= s.a.length) return outside(a, s.a.length);
          return s.a.splice(a, 1)[0];
        }
        const i = s.a.findIndex((v) => m.equal(v, a));
        if (i < 0) return false;
        s.a.splice(i, 1);
        if (heap) rebuild(s);
        return true;
      }
      case "contains":
        return s.a.some((v) => m.equal(v, a));
      case "containsAll":
        return items(a).every((x) => s.a.some((v) => m.equal(v, x)));
      case "indexOf":
        return s.a.findIndex((v) => m.equal(v, a));
      case "lastIndexOf":
        return s.a.findLastIndex((v) => m.equal(v, a));
      case "search": {
        const i = s.a.findLastIndex((v) => m.equal(v, a));
        return i < 0 ? -1 : s.a.length - i;
      }
      case "clear":
        s.a = [];
        return undefined;
      case "addAll": {
        const more = [...items(args.length === 2 ? b : a)];
        if (heap) for (const v of more) offer(s, v);
        else if (args.length === 2) s.a.splice(num(a), 0, ...more);
        else s.a.push(...more);
        return more.length > 0;
      }
      case "removeAll": {
        const gone = items(a);
        const n = s.a.length;
        s.a = s.a.filter((v) => !gone.some((x) => m.equal(x, v)));
        return s.a.length !== n;
      }
      case "retainAll": {
        const kept = items(a);
        const n = s.a.length;
        s.a = s.a.filter((v) => kept.some((x) => m.equal(x, v)));
        return s.a.length !== n;
      }
      case "removeIf": {
        const n = s.a.length;
        s.a = s.a.filter((v) => !yes(a, v));
        return s.a.length !== n;
      }
      case "replaceAll":
        s.a = s.a.map((v) => call(a, v));
        return undefined;
      case "forEach":
        for (const v of [...s.a]) call(a, v);
        return undefined;
      case "sort":
        s.a.sort(natural(a));
        return undefined;
      case "subList": {
        const i = num(a);
        const j = num(b);
        if (i < 0 || j > s.a.length) return outside(i < 0 ? i : j, s.a.length);
        return list(s.a.slice(i, j));
      }
      case "toArray":
        return new Seq([...s.a], "array");
      case "iterator":
      case "listIterator":
        return new Iter(s, 0);
      case "descendingIterator":
        return new Iter(list([...s.a].reverse()), 0);
      case "reversed":
        return list([...s.a].reverse());
      case "stream":
      case "parallelStream":
        return new Seq([...s.a], "stream");
      case "clone":
        return new Seq([...s.a], s.kind);
      case "equals":
        return a instanceof Seq && (s.kind === "array" ? a === s : m.equal(s, a));
      case "hashCode":
        return s.kind === "array" ? s.id * 7919 : m.hash(s);
      case "toString":
        return str(s);
      case "ensureCapacity":
      case "trimToSize":
        return undefined;
      case "getClass":
        return new ClassRef(s.kind);
      default:
        return fail(`${s.kind} has no method “${name}”.`);
    }
  };
  const rebuild = (s: Heap) => {
    const compare = heapOrder(s);
    for (let i = (s.a.length >>> 1) - 1; i >= 0; i--) down(s, compare, i);
  };
  const boxed = new WeakSet<Arg>();

  /* --------------------------------------------------------------------------- Streams */

  const collect = (values: Value[], how: Value): Value => call(how, new Seq(values, "ArrayList"));
  const streamMethod = (s: Seq, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    const b = args[1]?.v;
    const next = (values: Value[]) => new Seq(values, "stream");
    const sum = (): Value =>
      s.a.reduce(
        (x, y) => m.binary("+", x, y),
        s.a[0] instanceof Real ? real(0) : s.a[0] instanceof Long ? long(0) : 0,
      );
    switch (name) {
      case "map":
      case "mapToObj":
        return next(s.a.map((v) => call(a, v)));
      case "mapToInt":
        return next(s.a.map((v) => num(call(a, v)) | 0));
      case "mapToLong":
      case "asLongStream":
        return next(s.a.map((v) => long(num(a === undefined ? v : call(a, v)))));
      case "mapToDouble":
      case "asDoubleStream":
        return next(s.a.map((v) => real(num(a === undefined ? v : call(a, v)))));
      case "boxed":
      case "parallel":
      case "sequential":
      case "chars":
        return s;
      case "filter":
        return next(s.a.filter((v) => yes(a, v)));
      case "flatMap":
        return next(s.a.flatMap((v) => (call(a, v) as Seq).a));
      case "distinct": {
        const seen = new Set<string | number>();
        return next(
          s.a.filter((v) => {
            const k = m.key(v);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          }),
        );
      }
      case "sorted":
        return next([...s.a].sort(natural(a)));
      case "limit":
        return next(s.a.slice(0, num(a)));
      case "skip":
        return next(s.a.slice(num(a)));
      case "takeWhile": {
        const i = s.a.findIndex((v) => !yes(a, v));
        return next(i < 0 ? s.a : s.a.slice(0, i));
      }
      case "dropWhile": {
        const i = s.a.findIndex((v) => !yes(a, v));
        return next(i < 0 ? [] : s.a.slice(i));
      }
      case "peek":
        for (const v of s.a) call(a, v);
        return s;
      case "forEach":
      case "forEachOrdered":
        for (const v of s.a) call(a, v);
        return undefined;
      case "collect":
        return collect(s.a, a);
      case "toList":
        return fixedList([...s.a]);
      case "toArray":
        return new Seq([...s.a], "array");
      case "count":
        return long(s.a.length);
      case "sum":
        return sum();
      case "average": {
        const o = optional(s.a.length ? real(num(sum()) / s.a.length) : null);
        return o;
      }
      case "max":
        return optional(s.a.length ? s.a.reduce((x, y) => (natural(a)(y, x) > 0 ? y : x)) : null);
      case "min":
        return optional(s.a.length ? s.a.reduce((x, y) => (natural(a)(y, x) < 0 ? y : x)) : null);
      case "reduce":
        if (args.length === 1)
          return optional(s.a.length ? s.a.reduce((x, y) => call(a, x, y)) : null);
        return s.a.reduce((x, y) => call(b, x, y), a);
      case "anyMatch":
        return s.a.some((v) => yes(a, v));
      case "allMatch":
        return s.a.every((v) => yes(a, v));
      case "noneMatch":
        return !s.a.some((v) => yes(a, v));
      case "findFirst":
      case "findAny":
        return optional(s.a[0] ?? null);
      case "iterator":
        return new Iter(s, 0);
      default:
        return fail(`A stream has no method “${name}”.`);
    }
  };
  const mapOf = (kind: DictKind) => new Dict(kind);
  const grouping = (args: Arg[]) => {
    const [key, second, third] = args.map((x) => x.v);
    const down_ =
      args.length === 1 ? COLLECTORS["toList"]?.([]) : args.length === 2 ? second : third;
    return new Fn("groupingBy", ([all]) => {
      const out = args.length === 3 ? (call(second) as Dict) : mapOf("HashMap");
      for (const v of (all as Seq).a) (m.add(out, call(key, v), list([])).e.v as Seq).a.push(v);
      for (const e of m.entries(out)) e.v = collect((e.v as Seq).a, down_);
      return out;
    });
  };
  const COLLECTORS: Record<string, (args: Arg[]) => Value> = {
    toList: () => new Fn("toList", ([all]) => list([...(all as Seq).a])),
    toUnmodifiableList: () => new Fn("toList", ([all]) => fixedList([...(all as Seq).a])),
    toSet: () =>
      new Fn("toSet", ([all]) => {
        const d = mapOf("HashSet");
        for (const v of (all as Seq).a) m.add(d, v, true);
        return d;
      }),
    toCollection: ([make_]) =>
      new Fn("toCollection", ([all]) => {
        const c = call(make_?.v);
        for (const v of (all as Seq).a) library.method({ v: c, r: null }, "add", [{ v, r: null }]);
        return c;
      }),
    joining: ([a, b, c]) =>
      new Fn(
        "joining",
        ([all]) =>
          (b ? text(b.v) : "") +
          (all as Seq).a.map(str).join(a ? text(a.v) : "") +
          (c ? text(c.v) : ""),
      ),
    counting: () => new Fn("counting", ([all]) => long((all as Seq).a.length)),
    summingInt: ([f]) =>
      new Fn("summing", ([all]) =>
        (all as Seq).a.reduce<number>((n, v) => n + num(call(f?.v, v)), 0),
      ),
    summingLong: ([f]) =>
      new Fn("summing", ([all]) =>
        long((all as Seq).a.reduce<number>((n, v) => n + num(call(f?.v, v)), 0)),
      ),
    summingDouble: ([f]) =>
      new Fn("summing", ([all]) =>
        real((all as Seq).a.reduce<number>((n, v) => n + num(call(f?.v, v)), 0)),
      ),
    averagingInt: ([f]) =>
      new Fn("averaging", ([all]) => {
        const { a } = all as Seq;
        return real(
          a.length ? a.reduce<number>((n, v) => n + num(call(f?.v, v)), 0) / a.length : 0,
        );
      }),
    mapping: ([f, g]) =>
      new Fn("mapping", ([all]) =>
        collect(
          (all as Seq).a.map((v) => call(f?.v, v)),
          g?.v,
        ),
      ),
    groupingBy: grouping,
    partitioningBy: ([f, g]) =>
      new Fn("partitioningBy", ([all]) => {
        const d = mapOf("LinkedHashMap");
        const { a } = all as Seq;
        for (const side of [false, true]) {
          const part = a.filter((v) => yes(f?.v, v) === side);
          m.add(d, side, g ? collect(part, g.v) : list(part));
        }
        return d;
      }),
    toMap: ([k, v, merge, make_]) =>
      new Fn("toMap", ([all]) => {
        const d = make_ ? (call(make_.v) as Dict) : mapOf("HashMap");
        for (const x of (all as Seq).a) {
          const key = call(k?.v, x);
          const old = m.find(d, key);
          if (old && !merge) fail(`Duplicate key ${str(key)}`, "IllegalStateException");
          if (old) old.v = call(merge?.v, old.v, call(v?.v, x));
          else m.add(d, key, call(v?.v, x));
        }
        return d;
      }),
  };
  COLLECTORS["averagingDouble"] = COLLECTORS["averagingInt"] as (args: Arg[]) => Value;

  /* ------------------------------------------------------------------------------ Maps */

  let ranks = 0;
  /** Puts a value as merge and compute do: a new key goes first in its bucket. */
  const first = (d: Dict, k: Value, v: Value) => {
    const { e, made } = m.add(d, k, v, true);
    if (made) e.rank = --ranks;
  };
  const dictMethod = (d: Dict, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    const b = args[1]?.v;
    const entries = () => m.entries(d);
    const at = (i: number) => d.list[i];
    const pick = (i: number) => {
      const e = at(i);
      return !e ? null : /Entry$/.test(name) ? m.entry(e, d) : e.k;
    };
    if (
      (d as Dict & { frozen?: boolean }).frozen &&
      /^(put|add|remove|clear|merge|compute|addAll|putAll)/.test(name)
    )
      return fail("This map or set can't be changed.", "UnsupportedOperationException");
    if (d.sorted && a === null && /^(put|add|get|containsKey|contains)$/.test(name))
      return fail("A TreeMap has no place for null.", "NullPointerException");
    switch (name) {
      case "size":
        return m.sizeOf(d);
      case "isEmpty":
        return m.sizeOf(d) === 0;
      case "clear":
        m.clear(d);
        return undefined;
      case "put": {
        const old = m.find(d, a);
        const was = old ? old.v : null;
        m.add(d, a, b, true);
        return was;
      }
      case "add":
        return m.add(d, a, true).made;
      case "get":
        return m.find(d, a)?.v ?? null;
      case "getOrDefault": {
        const e = m.find(d, a);
        return e ? e.v : b;
      }
      case "containsKey":
      case "contains":
        return m.find(d, a) !== null;
      case "containsValue":
        return entries().some((e) => m.equal(e.v, a));
      case "containsAll":
        return items(a).every((v) => m.find(d, v) !== null);
      case "remove": {
        const gone = m.remove(d, a);
        return d.isSet ? gone.length > 0 : (gone[0]?.v ?? null);
      }
      case "putIfAbsent": {
        const e = m.find(d, a);
        if (e && e.v !== null) return e.v;
        m.add(d, a, b, true);
        return null;
      }
      case "computeIfAbsent": {
        const e = m.find(d, a);
        if (e && e.v !== null) return e.v;
        const v = call(b, a);
        if (v !== null) first(d, a, v);
        return v;
      }
      case "computeIfPresent": {
        const e = m.find(d, a);
        if (!e) return null;
        const v = call(b, a, e.v);
        if (v === null) m.remove(d, a);
        else e.v = v;
        return v;
      }
      case "compute": {
        const v = call(b, a, m.find(d, a)?.v ?? null);
        if (v === null) m.remove(d, a);
        else first(d, a, v);
        return v;
      }
      case "merge": {
        const e = m.find(d, a);
        const v = e ? call(args[2]?.v, e.v, b) : b;
        if (v === null) m.remove(d, a);
        else first(d, a, v);
        return v;
      }
      case "putAll":
        for (const e of m.entries(a as Dict)) m.add(d, e.k, e.v, true);
        return undefined;
      case "addAll": {
        let changed = false;
        for (const v of items(a)) changed = m.add(d, v, true).made || changed;
        return changed;
      }
      case "removeAll":
        for (const v of items(a)) m.remove(d, v);
        return true;
      case "retainAll": {
        const kept = items(a);
        for (const e of [...entries()]) if (!kept.some((v) => m.equal(v, e.k))) m.remove(d, e.k);
        return true;
      }
      case "removeIf": {
        let gone = false;
        for (const e of [...entries()])
          if (yes(a, e.k)) {
            m.remove(d, e.k);
            gone = true;
          }
        return gone;
      }
      case "keySet":
      case "navigableKeySet": {
        const keys = new Dict(d.sorted ? "TreeSet" : "LinkedHashSet");
        if (d.sorted) {
          keys.list = d.list;
          keys.compare = d.compare;
        } else for (const e of entries()) keys.keys.set(m.key(e.k), e);
        return keys;
      }
      case "values":
        return list(entries().map((e) => e.v));
      case "entrySet":
        return list(entries().map((e) => m.entry(e, d)));
      case "forEach":
        for (const e of [...entries()]) d.isSet ? call(a, e.k) : call(a, e.k, e.v);
        return undefined;
      case "replaceAll":
        for (const e of entries()) e.v = call(a, e.k, e.v);
        return undefined;
      case "iterator":
        return new Iter(d, 0, false, d.sorted ? null : [...entries()]);
      case "stream":
        return new Seq(
          entries().map((e) => e.k),
          "stream",
        );
      case "toArray":
        return new Seq(
          entries().map((e) => e.k),
          "array",
        );
      case "first":
      case "firstKey":
        return m.sizeOf(d) === 0 ? fail("null", "NoSuchElementException") : pick(0);
      case "last":
      case "lastKey":
        return m.sizeOf(d) === 0 ? fail("null", "NoSuchElementException") : pick(d.list.length - 1);
      case "firstEntry":
        return pick(0);
      case "lastEntry":
        return pick(d.list.length - 1);
      case "floor":
      case "floorKey":
      case "floorEntry":
        return pick(m.place(d, a, true) - 1);
      case "lower":
      case "lowerKey":
      case "lowerEntry":
        return pick(m.place(d, a) - 1);
      case "ceiling":
      case "ceilingKey":
      case "ceilingEntry":
        return pick(m.place(d, a));
      case "higher":
      case "higherKey":
      case "higherEntry":
        return pick(m.place(d, a, true));
      case "pollFirst":
      case "pollFirstEntry": {
        const e = d.list.shift();
        return e ? (d.isSet ? e.k : m.entry(e, d)) : null;
      }
      case "pollLast":
      case "pollLastEntry": {
        const e = d.list.pop();
        return e ? (d.isSet ? e.k : m.entry(e, d)) : null;
      }
      case "headMap":
      case "headSet":
      case "tailMap":
      case "tailSet":
      case "subMap":
      case "subSet": {
        const out = new Dict(d.kind);
        out.compare = d.compare;
        const inside = (v: Value) => (v === undefined ? null : m.truthy(v));
        if (name.startsWith("head")) out.list = d.list.slice(0, m.place(d, a, inside(b) ?? false));
        else if (name.startsWith("tail"))
          out.list = d.list.slice(m.place(d, a, !(inside(b) ?? true)));
        else if (args.length === 4)
          out.list = d.list.slice(
            m.place(d, a, !m.truthy(b)),
            m.place(d, args[2]?.v, m.truthy(args[3]?.v)),
          );
        else out.list = d.list.slice(m.place(d, a), m.place(d, b));
        return out;
      }
      case "descendingMap":
      case "descendingSet":
      case "descendingKeySet": {
        const out = new Dict(name === "descendingMap" ? "LinkedHashMap" : "LinkedHashSet");
        for (const e of [...d.list].reverse()) out.keys.set(m.key(e.k), e);
        return out;
      }
      case "descendingIterator":
        return new Iter(list([...d.list].reverse().map((e) => e.k)), 0);
      case "equals":
        return a instanceof Dict && m.equal(d, a);
      case "hashCode":
        return m.hash(d);
      case "toString":
        return str(d);
      case "getClass":
        return new ClassRef(d.kind);
      default:
        return fail(`${d.kind} has no method “${name}”.`);
    }
  };

  /* --------------------------------------------------------------------------- Strings */

  const javaPattern = (s: string) => new RegExp(s.replace(/\\\\/g, "\\"), "g");
  const stringMethod = (s: string, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    const b = args[1]?.v;
    const bounds = (i: number, j: number) => {
      if (i < 0 || j > s.length || i > j)
        fail(
          `begin ${String(i)}, end ${String(j)}, length ${String(s.length)}`,
          "StringIndexOutOfBoundsException",
        );
    };
    const code = (v: Value) => (typeof v === "string" ? v : String.fromCharCode(num(v)));
    switch (name) {
      case "length":
        return s.length;
      case "charAt": {
        const i = num(a);
        if (i < 0 || i >= s.length)
          return fail(
            `Index ${String(i)} out of bounds for length ${String(s.length)}`,
            "StringIndexOutOfBoundsException",
          );
        return ch(s.charCodeAt(i));
      }
      case "codePointAt":
        return s.charCodeAt(num(a));
      case "isEmpty":
        return s === "";
      case "isBlank":
        return s.trim() === "";
      case "substring":
      case "subSequence": {
        const i = num(a);
        const j = b === undefined ? s.length : num(b);
        bounds(i, j);
        return s.slice(i, j);
      }
      case "indexOf":
        return s.indexOf(code(a), b === undefined ? 0 : num(b));
      case "lastIndexOf":
        return b === undefined ? s.lastIndexOf(code(a)) : s.lastIndexOf(code(a), num(b));
      case "contains":
        return s.includes(text(a));
      case "startsWith":
        return s.startsWith(text(a), b === undefined ? 0 : num(b));
      case "endsWith":
        return s.endsWith(text(a));
      case "equals":
        return s === a;
      case "contentEquals":
        return s === text(a);
      case "equalsIgnoreCase":
        return typeof a === "string" && s.toLowerCase() === a.toLowerCase();
      case "compareTo":
      case "compareToIgnoreCase": {
        const [x, y] =
          name === "compareTo" ? [s, text(a)] : [s.toLowerCase(), text(a).toLowerCase()];
        for (let i = 0; i < Math.min(x.length, y.length); i++)
          if (x.charCodeAt(i) !== y.charCodeAt(i)) return x.charCodeAt(i) - y.charCodeAt(i);
        return x.length - y.length;
      }
      case "toUpperCase":
        return s.toUpperCase();
      case "toLowerCase":
        return s.toLowerCase();
      case "trim":
      case "strip":
        return s.trim();
      case "stripLeading":
        return s.trimStart();
      case "stripTrailing":
        return s.trimEnd();
      case "concat":
        return s + text(a);
      case "repeat":
        return s.repeat(num(a));
      case "replace":
        return s.split(code(a)).join(code(b));
      case "replaceAll":
        return s.replace(javaPattern(text(a)), text(b));
      case "replaceFirst":
        return s.replace(new RegExp(text(a)), text(b));
      case "matches":
        return new RegExp(`^(?:${text(a)})$`).test(s);
      case "split": {
        const pattern = text(a);
        const count = b === undefined ? 0 : num(b);
        if (s === "") return new Seq([""], "array");
        let parts = s.split(new RegExp(pattern));
        if (pattern !== "" && parts[0] === "" && new RegExp(pattern).exec(s)?.[0] === "")
          parts = parts.slice(1);
        if (count > 0 && parts.length > count) {
          const kept: string[] = [];
          let rest = s;
          const one = new RegExp(pattern);
          while (kept.length < count - 1) {
            const found = one.exec(rest);
            if (!found) break;
            kept.push(rest.slice(0, found.index));
            rest = rest.slice(found.index + found[0].length);
          }
          parts = [...kept, rest];
        } else if (count === 0) while (parts.length > 1 && parts.at(-1) === "") parts.pop();
        return new Seq(parts, "array");
      }
      case "toCharArray": {
        const out = new Seq(
          [...s].map((c) => ch(c.charCodeAt(0))),
          "array",
        );
        out.as = m.convert({
          name: "char",
          args: [],
          ptr: 0,
          ref: false,
          move: false,
          constant: false,
          dims: 0,
        });
        return out;
      }
      case "chars":
        return new Seq(
          [...s].map((c) => c.charCodeAt(0)),
          "stream",
        );
      case "lines":
        return new Seq(s.split("\n"), "stream");
      case "hashCode":
        return m.hash(s);
      case "toString":
      case "intern":
        return s;
      case "formatted":
        return format(
          s,
          args.map((x) => x.v),
          str,
          true,
        );
      case "getClass":
        return new ClassRef("String");
      default:
        return fail(`String has no method “${name}”.`);
    }
  };
  const builderMethod = (t: Text, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    const b = args[1]?.v;
    switch (name) {
      case "append":
        t.s += a instanceof Seq && a.a[0] instanceof Ch ? a.a.map(str).join("") : str(a);
        return t;
      case "insert":
        t.s = t.s.slice(0, num(a)) + str(b) + t.s.slice(num(a));
        return t;
      case "reverse":
        t.s = [...t.s].reverse().join("");
        return t;
      case "deleteCharAt": {
        const i = num(a);
        if (i < 0 || i >= t.s.length)
          return fail(
            `index ${String(i)},length ${String(t.s.length)}`,
            "StringIndexOutOfBoundsException",
          );
        t.s = t.s.slice(0, i) + t.s.slice(i + 1);
        return t;
      }
      case "delete":
        t.s = t.s.slice(0, num(a)) + t.s.slice(num(b));
        return t;
      case "replace":
        t.s = t.s.slice(0, num(a)) + text(args[2]?.v) + t.s.slice(num(b));
        return t;
      case "setCharAt":
        t.s = t.s.slice(0, num(a)) + str(b) + t.s.slice(num(a) + 1);
        return undefined;
      case "setLength":
        t.s = t.s.length > num(a) ? t.s.slice(0, num(a)) : t.s.padEnd(num(a), "\0");
        return undefined;
      case "capacity":
        return Math.max(16, t.s.length);
      case "equals":
        return t === a;
      case "toString":
        return t.s;
      default:
        return stringMethod(t.s, name, args);
    }
  };

  /* ------------------------------------------------------------------------ Everything */

  /** A locale may come first; numbers are written the same way in every one here. */
  const formatted = (given: Arg[]) => {
    const args = given[0]?.v === LOCALE ? given.slice(1) : given;
    return format(text(args[0]?.v), spread(args.slice(1)), str, true);
  };
  const print = (to: Stream, name: string, args: Arg[]): Value => {
    if (name === "printf" || name === "format") m.print(formatted(args), to);
    else {
      const v = args[0]?.v;
      const shown =
        args.length === 0
          ? ""
          : v instanceof Seq &&
              v.kind === "array" &&
              v.a.length > 0 &&
              v.a.every((c) => c instanceof Ch)
            ? v.a.map(str).join("")
            : str(v);
      m.print(
        name === "println"
          ? `${shown}\n`
          : name === "write"
            ? String.fromCharCode(num(v))
            : name === "flush"
              ? ""
              : shown,
        to,
      );
    }
    return undefined;
  };
  const spread = (args: Arg[]): Value[] => {
    const only = args[0]?.v;
    return args.length === 1 && only instanceof Seq && only.kind === "array"
      ? only.a
      : args.map((x) => x.v);
  };
  const scan = (s: Stream, name: string): Value => {
    const word = () => {
      const found = /^\s*(\S+)/.exec(s.text.slice(s.at));
      if (!found) return fail("null", "NoSuchElementException") as unknown as string;
      s.at += found[0].length;
      return found[1] as string;
    };
    switch (name) {
      case "nextInt": {
        const from = s.at;
        const w = word();
        if (!/^[+-]?\d+$/.test(w)) {
          s.at = from;
          return fail(`For input string: "${w}"`, "InputMismatchException");
        }
        return Number(w) | 0;
      }
      case "nextLong":
        return long(BigInt(word()));
      case "nextDouble":
      case "nextFloat":
        return real(Number(word()));
      case "nextBoolean":
        return word().toLowerCase() === "true";
      case "next":
        return word();
      case "readAllBytes": {
        const rest = s.text.slice(s.at);
        s.at = s.text.length;
        return rest;
      }
      case "nextLine":
      case "readLine": {
        if (s.at >= s.text.length)
          return name === "readLine" ? null : fail("No line found", "NoSuchElementException");
        const to = s.text.indexOf("\n", s.at);
        const line = s.text.slice(s.at, to < 0 ? undefined : to);
        s.at = to < 0 ? s.text.length : to + 1;
        return line;
      }
      case "hasNext":
        return /\S/.test(s.text.slice(s.at));
      case "hasNextInt":
        return /^\s*[+-]?\d+(\s|$)/.test(s.text.slice(s.at));
      case "hasNextLine":
      case "ready":
        return s.at < s.text.length;
      default:
        return undefined;
    }
  };
  const iterator = (it: Iter, name: string): Value => {
    const of = it.of as Seq | Dict;
    const all = it.order ?? (of instanceof Dict ? m.entries(of) : null);
    const n = all ? all.length : (of as Seq).a.length;
    if (name === "hasNext") return it.i < n;
    if (name === "next") {
      if (it.i >= n) return fail("null", "NoSuchElementException");
      const i = it.i++;
      if (!all) return (of as Seq).a[i];
      return (all[i] as { k: Value }).k;
    }
    if (name === "remove") {
      it.i -= 1;
      if (of instanceof Seq) of.a.splice(it.i, 1);
      else {
        const e = all?.[it.i];
        if (e) m.remove(of, e.k);
        if (it.order) it.order.splice(it.i, 1);
      }
      return undefined;
    }
    return fail(`An Iterator has no method “${name}”.`);
  };
  const fnMethod = (fn: Fn, name: string, args: Arg[]): Value => {
    switch (name) {
      case "reversed":
        return comparator((a, b) => -num(call(fn, a, b)));
      case "thenComparing":
      case "thenComparingInt":
      case "thenComparingDouble":
      case "thenComparingLong": {
        const given = args[0]?.v;
        const second =
          given instanceof Fn && given.arity === 2 && name === "thenComparing"
            ? natural(given)
            : natural(by(given, args[1]?.v));
        return comparator((a, b) => num(call(fn, a, b)) || second(a, b));
      }
      case "andThen":
        return new Fn("andThen", (xs) => {
          const v = fn.call(xs);
          return v === undefined ? call(args[0]?.v, ...xs) : call(args[0]?.v, v);
        });
      case "compose":
        return new Fn("compose", (xs) => call(fn, call(args[0]?.v, ...xs)));
      case "negate":
        return new Fn("negate", (xs) => !m.truthy(fn.call(xs)));
      case "and":
        return new Fn("and", (xs) => m.truthy(fn.call(xs)) && yes(args[0]?.v, ...xs));
      case "or":
        return new Fn("or", (xs) => m.truthy(fn.call(xs)) || yes(args[0]?.v, ...xs));
      default:
        // compare, apply, test, accept, get, run, call, or the one method of the student's interface.
        return m.callValue(fn, args);
    }
  };
  const boxMethod = (v: Value, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    switch (name) {
      case "equals":
        return (
          a !== null &&
          a !== undefined &&
          typeof a === typeof v &&
          (typeof v !== "object" || (a as object).constructor === (v as object).constructor) &&
          m.equal(v, a)
        );
      case "compareTo":
      case "compare":
        return Math.sign(m.compare(v, a));
      case "hashCode":
        return m.hash(v);
      case "toString":
        return str(v);
      case "intValue":
        return v instanceof Real ? Math.trunc(v.v) | 0 : num(v) | 0;
      case "longValue":
        return long(v instanceof Long ? v.v : Math.trunc(num(v)));
      case "doubleValue":
        return real(num(v));
      case "charValue":
      case "booleanValue":
        return v;
      case "isNaN":
        return Number.isNaN(num(v));
      case "getClass":
        return new ClassRef(
          typeof v === "number"
            ? "Integer"
            : v instanceof Real
              ? "Double"
              : v instanceof Long
                ? "Long"
                : v instanceof Ch
                  ? "Character"
                  : "Boolean",
        );
      default:
        return fail(`This value has no method “${name}”.`);
    }
  };
  const objMethod = (o: Obj, name: string, args: Arg[]): Value => {
    const a = args[0]?.v;
    if (!(o.cls instanceof Cls)) {
      if (o.cls.name === "Entry") {
        if (name === "getKey") return o.f.get("key")?.v;
        if (name === "getValue") return o.f.get("value")?.v;
        if (name === "setValue") {
          const r = o.f.get("value");
          const old = r?.v;
          if (r) r.v = a;
          return old;
        }
      }
      if (o.cls.name === "Optional") {
        const v = o.f.get("value")?.v;
        switch (name) {
          case "isPresent":
            return v !== null;
          case "isEmpty":
            return v === null;
          case "get":
          case "getAsInt":
          case "getAsDouble":
          case "getAsLong":
          case "orElseThrow":
            if (v === null && a) {
              const e = call(a);
              throw Object.assign(
                new MiniRuntimeError(str(e), m.line, e instanceof Obj ? e.cls.name : ""),
                {},
              );
            }
            return v === null ? fail("No value present", "NoSuchElementException") : v;
          case "orElse":
            return v ?? a;
          case "orElseGet":
            return v ?? call(a);
          case "ifPresent":
            if (v !== null) call(a, v);
            return undefined;
          case "ifPresentOrElse":
            return v !== null ? call(a, v) : call(args[1]?.v);
          case "map":
            return optional(v === null ? null : call(a, v));
          case "flatMap":
            return v === null ? o : call(a, v);
          case "filter":
            return v !== null && yes(a, v) ? o : optional(null);
          default:
        }
      }
      if (o.cls.name === "Random") return random(o, name, args);
      if (/^Atomic|LongAdder$/.test(o.cls.name)) return atomic(o, name, args);
      if (/^(ReentrantLock|Lock|Semaphore|CountDownLatch|ReadWriteLock)$/.test(o.cls.name))
        return name === "readLock" || name === "writeLock"
          ? o
          : name === "tryLock" || name === "tryAcquire"
            ? true
            : name === "newCondition"
              ? o
              : undefined;
      if (o.cls.name === "Executor") return executor(o, name, args);
      if (o.cls.name === "Future") return name === "isDone" ? true : o.f.get("value")?.v;
    }
    const cls = o.cls as Cls;
    if (cls.kind === "enum") {
      if (name === "name" || name === "toString") return o.f.get("$name")?.v;
      if (name === "ordinal") return o.f.get("$at")?.v;
      if (name === "compareTo") return num(o.f.get("$at")?.v) - num((a as Obj).f.get("$at")?.v);
      if (name === "getDeclaringClass") return new ClassRef(cls.name);
    }
    if (cls.kind === "record" && args.length === 0 && o.f.has(name)) return o.f.get(name)?.v;
    switch (name) {
      case "equals":
        return cls.kind === "record" ? m.equal(o, a) : o === a;
      case "hashCode":
        return m.hash(o);
      case "toString":
        return str(o);
      case "getClass":
        return new ClassRef(cls.name);
      case "wait":
      case "notify":
      case "notifyAll":
        return undefined;
      case "reversed":
      case "thenComparing":
        return fnMethod(
          comparator((x, y) =>
            num(
              m.callMethod(o, "compare", [
                { v: x, r: null },
                { v: y, r: null },
              ]),
            ),
          ),
          name,
          args,
        );
      case "forEach":
        for (const r of m.each(o)) call(a, r.v);
        return undefined;
      default:
        return fail(`${cls.name || "This object"} has no method “${name}”.`);
    }
  };

  /** java.util.Random, number for number. */
  const random = (o: Obj, name: string, args: Arg[]): Value => {
    const seed = o.f.get("$seed") as Cell & { big?: bigint };
    const next = (n: number): number => {
      const s = ((seed.big ?? 0n) * 0x5deece66dn + 0xbn) & ((1n << 48n) - 1n);
      seed.big = s;
      return Number(BigInt.asIntN(32, s >> BigInt(48 - n)));
    };
    const int = (bound: number): number => {
      if (bound <= 0)
        return fail("bound must be positive", "IllegalArgumentException") as unknown as number;
      if ((bound & -bound) === bound) return Number((BigInt(bound) * BigInt(next(31))) >> 31n);
      for (;;) {
        const b = next(31);
        const v = b % bound;
        if (b - v + (bound - 1) <= 2147483647) return v;
      }
    };
    switch (name) {
      case "nextInt":
        if (args.length === 0) return next(32);
        if (args.length === 2) return num(args[0]?.v) + int(num(args[1]?.v) - num(args[0]?.v));
        return int(num(args[0]?.v));
      case "nextDouble":
        return real((next(26) * 2 ** 27 + next(27)) / 2 ** 53);
      case "nextBoolean":
        return next(1) !== 0;
      case "nextLong":
        return long((BigInt(next(32)) << 32n) + BigInt(next(32)));
      default:
        return fail(`Random has no method “${name}”.`);
    }
  };
  const newRandom = (seed: Value) => {
    const o = new Obj({ name: "Random" });
    const cell = new Cell(null) as Cell & { big?: bigint };
    cell.big =
      ((seed === undefined ? 42n : BigInt(seed instanceof Long ? seed.v : num(seed))) ^
        0x5deece66dn) &
      ((1n << 48n) - 1n);
    o.f.set("$seed", cell);
    return o;
  };
  const atomic = (o: Obj, name: string, args: Arg[]): Value => {
    const r = o.f.get("value") as Cell;
    const old = r.v;
    const a = args[0]?.v;
    const put = (v: Value) => {
      r.v = m.like(old, v);
      return r.v;
    };
    switch (name) {
      case "get":
      case "intValue":
      case "longValue":
      case "sum":
        return old;
      case "set":
        put(a);
        return undefined;
      case "incrementAndGet":
        return put(m.binary("+", old, 1));
      case "decrementAndGet":
        return put(m.binary("-", old, 1));
      case "getAndIncrement":
        put(m.binary("+", old, 1));
        return old;
      case "getAndDecrement":
        put(m.binary("-", old, 1));
        return old;
      case "increment":
        put(m.binary("+", old, 1));
        return undefined;
      case "add":
      case "addAndGet":
        return put(m.binary("+", old, a));
      case "getAndAdd":
        put(m.binary("+", old, a));
        return old;
      case "getAndSet":
        put(a);
        return old;
      case "compareAndSet":
        if (!m.equal(old, a)) return false;
        put(args[1]?.v);
        return true;
      case "updateAndGet":
        return put(call(a, old));
      case "getAndUpdate":
        put(call(a, old));
        return old;
      case "toString":
        return str(old);
      default:
        return fail(`${o.cls.name} has no method “${name}”.`);
    }
  };
  const executor = (_: Obj, name: string, args: Arg[]): Value => {
    const task = (fn: Value) => {
      const o = new Obj({ name: "Future" });
      o.f.set("value", new Cell(m.callValue(fn, []) ?? null));
      return o;
    };
    if (name === "submit" || name === "execute") return task(args[0]?.v);
    if (name === "invokeAll") return list(items(args[0]?.v).map(task));
    if (name === "awaitTermination" || name === "isShutdown") return true;
    return undefined;
  };

  const method = (target: Arg, name: string, args: Arg[]): Value => {
    const { v } = target;
    if (typeof v === "string") return stringMethod(v, name, args);
    if (v instanceof Text) return builderMethod(v, name, args);
    if (v instanceof Seq)
      return v.kind === "stream" ? streamMethod(v, name, args) : seqMethod(v, name, args);
    if (v instanceof Dict) return dictMethod(v, name, args);
    if (v instanceof Stream)
      return v.kind === "in" || v.kind === "string" ? scan(v, name) : print(v, name, args);
    if (v instanceof Iter) return iterator(v, name);
    if (v instanceof Fn) return fnMethod(v, name, args);
    if (v instanceof Obj) return objMethod(v, name, args);
    if (v instanceof ClassRef) {
      if (name === "getSimpleName") return v.name;
      if (name === "getName")
        return /^(String|Integer|Double|Long|Character|Boolean|Object)$/.test(v.name)
          ? `java.lang.${v.name}`
          : m.classes.get(v.name)?.given || !m.classes.has(v.name)
            ? `${PACKAGES[v.name] ?? "java.lang"}.${v.name}`
            : v.name;
      if (name === "equals") return args[0]?.v instanceof ClassRef && args[0].v.name === v.name;
      if (name === "toString") return `class ${v.name}`;
    }
    return boxMethod(v, name, args);
  };

  /* ------------------------------------------------------------------- Static methods */

  const math =
    (f: (x: number) => number) =>
    ([a]: Arg[]) =>
      real(f(num(a?.v)));
  const wide = (a: Value, b: Value, f: (x: number, y: number) => number): Value => {
    if (a instanceof Real || b instanceof Real) return real(f(num(a), num(b)));
    if (a instanceof Long || b instanceof Long) {
      const x = a instanceof Long ? BigInt(a.v) : BigInt(num(a));
      const y = b instanceof Long ? BigInt(b.v) : BigInt(num(b));
      return long(f(0, 1) === 1 ? (x > y ? x : y) : x < y ? x : y);
    }
    return f(num(a), num(b));
  };
  const exact =
    (op: string) =>
    ([a, b]: Arg[]) => {
      const x = BigInt(a?.v instanceof Long ? a.v.v : num(a?.v));
      const y = BigInt(b?.v instanceof Long ? b.v.v : num(b?.v));
      const v = op === "+" ? x + y : op === "-" ? x - y : x * y;
      const big = a?.v instanceof Long || b?.v instanceof Long;
      if (BigInt.asIntN(big ? 64 : 32, v) !== v)
        return fail(big ? "long overflow" : "integer overflow", "ArithmeticException");
      return big ? long(v) : Number(v);
    };
  const parse =
    (kind: string) =>
    ([a, base]: (Arg | undefined)[]): Value => {
      const s = a?.v;
      if (s === null) return fail("Cannot parse null string: null", "NumberFormatException");
      const t = text(s);
      const radix = base ? num(base.v) : 10;
      if (kind === "double") {
        const v = Number(t.trim());
        if (t.trim() === "" || Number.isNaN(v))
          return fail(`For input string: "${t}"`, "NumberFormatException");
        return real(v);
      }
      const digits =
        radix === 10 ? /^[+-]?\d+$/ : radix === 2 ? /^[+-]?[01]+$/ : /^[+-]?[0-9a-zA-Z]+$/;
      if (!digits.test(t))
        return fail(
          `For input string: "${t}"${radix === 10 ? "" : ` under radix ${String(radix)}`}`,
          "NumberFormatException",
        );
      if (kind === "long") return long(BigInt(t));
      const v = parseInt(t, radix);
      if (v > 2147483647 || v < -2147483648)
        return fail(`For input string: "${t}"`, "NumberFormatException");
      return v;
    };
  const arrayPart = (args: Arg[]): { s: Seq; from: number; to: number; rest: Arg[] } => {
    const s = args[0]?.v;
    if (!(s instanceof Seq)) return fail("The array is null.", "NullPointerException");
    const ranged = args.length >= 3 && m.numeric(args[1]?.v) && m.numeric(args[2]?.v);
    return ranged
      ? { s, from: num(args[1]?.v), to: num(args[2]?.v), rest: args.slice(3) }
      : { s, from: 0, to: s.a.length, rest: args.slice(1) };
  };
  const STATIC: Record<string, Record<string, (args: Arg[]) => Value>> = {
    Math: {
      max: ([a, b]) => wide(a?.v, b?.v, Math.max),
      min: ([a, b]) => wide(a?.v, b?.v, Math.min),
      abs: ([a]) =>
        a?.v instanceof Real
          ? real(Math.abs(a.v.v), a.v.single)
          : a?.v instanceof Long
            ? long(num(a.v) < 0 ? -BigInt(a.v.v) : a.v.v)
            : Math.abs(num(a?.v)) | 0,
      pow: ([a, b]) => real(Math.pow(num(a?.v), num(b?.v))),
      sqrt: math(Math.sqrt),
      cbrt: math(Math.cbrt),
      floor: math(Math.floor),
      ceil: math(Math.ceil),
      rint: math((x) => {
        const r = Math.round(x);
        return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
      }),
      round: ([a]) =>
        a?.v instanceof Real && a.v.single
          ? Math.floor(a.v.v + 0.5) | 0
          : long(Math.floor(num(a?.v) + 0.5)),
      exp: math(Math.exp),
      log: math(Math.log),
      log10: math(Math.log10),
      sin: math(Math.sin),
      cos: math(Math.cos),
      tan: math(Math.tan),
      atan: math(Math.atan),
      asin: math(Math.asin),
      acos: math(Math.acos),
      tanh: math(Math.tanh),
      signum: math(Math.sign),
      toRadians: math((x) => (x / 180) * Math.PI),
      toDegrees: math((x) => (x * 180) / Math.PI),
      atan2: ([a, b]) => real(Math.atan2(num(a?.v), num(b?.v))),
      hypot: ([a, b]) => real(Math.hypot(num(a?.v), num(b?.v))),
      random: () => random(shared, "nextDouble", []),
      floorMod: ([a, b]) => {
        const y = num(b?.v);
        if (y === 0) return fail("/ by zero", "ArithmeticException");
        const r = ((num(a?.v) % y) + y) % y;
        return a?.v instanceof Long || b?.v instanceof Long ? long(r) : r;
      },
      floorDiv: ([a, b]) => {
        const y = num(b?.v);
        if (y === 0) return fail("/ by zero", "ArithmeticException");
        const r = Math.floor(num(a?.v) / y);
        return a?.v instanceof Long || b?.v instanceof Long ? long(r) : r;
      },
      ceilDiv: ([a, b]) => Math.ceil(num(a?.v) / num(b?.v)),
      addExact: exact("+"),
      subtractExact: exact("-"),
      multiplyExact: exact("*"),
      toIntExact: ([a]) => {
        const v = num(a?.v);
        return v > 2147483647 || v < -2147483648
          ? fail("integer overflow", "ArithmeticException")
          : v;
      },
      clamp: ([v, a, b]) => wide(wide(v?.v, a?.v, Math.max), b?.v, Math.min),
    },
    Integer: {
      parseInt: parse("int"),
      valueOf: ([a, b]: Arg[]) => {
        const v = typeof a?.v === "string" ? parse("int")(b ? [a, b] : [a]) : num(a?.v);
        return v;
      },
      toString: ([a, b]: Arg[]) => (b ? num(a?.v).toString(num(b.v)) : str(a?.v)),
      toBinaryString: ([a]) => (num(a?.v) >>> 0).toString(2),
      toHexString: ([a]) => (num(a?.v) >>> 0).toString(16),
      toOctalString: ([a]) => (num(a?.v) >>> 0).toString(8),
      compare: ([a, b]) => Math.sign(num(a?.v) - num(b?.v)),
      max: ([a, b]) => Math.max(num(a?.v), num(b?.v)),
      min: ([a, b]) => Math.min(num(a?.v), num(b?.v)),
      sum: ([a, b]) => (num(a?.v) + num(b?.v)) | 0,
      signum: ([a]) => Math.sign(num(a?.v)),
      bitCount: ([a]) => (num(a?.v) >>> 0).toString(2).replace(/0/g, "").length,
      numberOfLeadingZeros: ([a]) => Math.clz32(num(a?.v)),
      numberOfTrailingZeros: ([a]) => {
        const x = num(a?.v);
        return x === 0 ? 32 : 31 - Math.clz32(x & -x);
      },
      highestOneBit: ([a]) => {
        const x = num(a?.v);
        return x === 0 ? 0 : (1 << (31 - Math.clz32(x))) | 0;
      },
      reverse: ([a]) =>
        parseInt((num(a?.v) >>> 0).toString(2).padStart(32, "0").split("").reverse().join(""), 2) |
        0,
      hashCode: ([a]) => num(a?.v),
    },
    Long: {
      parseLong: parse("long"),
      valueOf: ([a]: Arg[]) => (typeof a?.v === "string" ? parse("long")([a]) : long(num(a?.v))),
      compare: ([a, b]) => Math.sign(m.compare(a?.v, b?.v)),
      max: ([a, b]) => wide(a?.v, b?.v, Math.max),
      min: ([a, b]) => wide(a?.v, b?.v, Math.min),
      sum: ([a, b]) => m.binary("+", long(num(a?.v)), b?.v),
      toString: ([a]: Arg[]) => str(a?.v),
      toBinaryString: ([a]) => BigInt.asUintN(64, BigInt((a?.v as Long).v)).toString(2),
      bitCount: ([a]) =>
        BigInt.asUintN(64, a?.v instanceof Long ? BigInt(a.v.v) : BigInt(num(a?.v)))
          .toString(2)
          .replace(/0/g, "").length,
      hashCode: ([a]) => m.hash(a?.v),
    },
    Double: {
      parseDouble: parse("double"),
      valueOf: ([a]: Arg[]) => (typeof a?.v === "string" ? parse("double")([a]) : real(num(a?.v))),
      compare: ([a, b]) => Math.sign(num(a?.v) - num(b?.v)),
      toString: ([a]: Arg[]) => str(real(num(a?.v))),
      isNaN: ([a]) => Number.isNaN(num(a?.v)),
      sum: ([a, b]) => real(num(a?.v) + num(b?.v)),
      max: ([a, b]) => real(Math.max(num(a?.v), num(b?.v))),
      min: ([a, b]) => real(Math.min(num(a?.v), num(b?.v))),
      hashCode: ([a]) => m.hash(a?.v),
      doubleToLongBits: ([a]) => {
        const d = new DataView(new ArrayBuffer(8));
        d.setFloat64(0, num(a?.v));
        return long(d.getBigInt64(0));
      },
    },
    Boolean: {
      parseBoolean: ([a]) => String(a?.v).toLowerCase() === "true",
      valueOf: ([a]: Arg[]) => a?.v === true || String(a?.v).toLowerCase() === "true",
      toString: ([a]: Arg[]) => str(a?.v),
      compare: ([a, b]) => num(a?.v) - num(b?.v),
    },
    Character: {
      isDigit: ([a]) => /^[0-9]$/.test(str(m.like(ch(0), a?.v))),
      isLetter: ([a]) => /^\p{L}$/u.test(str(m.like(ch(0), a?.v))),
      isAlphabetic: ([a]) => /^\p{L}$/u.test(str(m.like(ch(0), a?.v))),
      isLetterOrDigit: ([a]) => /^[\p{L}0-9]$/u.test(str(m.like(ch(0), a?.v))),
      isWhitespace: ([a]) => /^\s$/.test(str(m.like(ch(0), a?.v))),
      isUpperCase: ([a]) => /^\p{Lu}$/u.test(str(m.like(ch(0), a?.v))),
      isLowerCase: ([a]) => /^\p{Ll}$/u.test(str(m.like(ch(0), a?.v))),
      toUpperCase: ([a]) => {
        const c = str(m.like(ch(0), a?.v))
          .toUpperCase()
          .charCodeAt(0);
        return typeof a?.v === "number" ? c : ch(c);
      },
      toLowerCase: ([a]) => {
        const c = str(m.like(ch(0), a?.v))
          .toLowerCase()
          .charCodeAt(0);
        return typeof a?.v === "number" ? c : ch(c);
      },
      getNumericValue: ([a]) => {
        const v = parseInt(str(m.like(ch(0), a?.v)), 36);
        return Number.isNaN(v) ? -1 : v;
      },
      valueOf: ([a]: Arg[]) => a?.v,
      toString: ([a]: Arg[]) => str(m.like(ch(0), a?.v)),
      compare: ([a, b]) => num(a?.v) - num(b?.v),
      toChars: ([a]) => new Seq([ch(num(a?.v))], "array"),
    },
    String: {
      valueOf: ([a]: Arg[]) =>
        a?.v instanceof Seq && a.v.kind === "array" ? a.v.a.map(str).join("") : str(a?.v),
      copyValueOf: ([a]) => (a?.v as Seq).a.map(str).join(""),
      format: (args) => formatted(args),
      join: (args) =>
        (args.length === 2 && !(typeof args[1]?.v === "string")
          ? items(args[1]?.v)
          : args.slice(1).map((x) => x.v)
        )
          .map(str)
          .join(text(args[0]?.v)),
    },
    Arrays: {
      toString: ([a]: Arg[]) =>
        a?.v === null ? "null" : `[${(a?.v as Seq).a.map(str).join(", ")}]`,
      deepToString: ([a]) => deep(a?.v),
      sort: (args) => {
        const { s, from, to, rest } = arrayPart(args);
        const part = s.a.slice(from, to).sort(natural(rest[0]?.v));
        for (let i = from; i < to; i++) s.a[i] = part[i - from];
        return undefined;
      },
      fill: (args) => {
        const { s, from, to, rest } =
          args.length === 4
            ? {
                s: args[0]?.v as Seq,
                from: num(args[1]?.v),
                to: num(args[2]?.v),
                rest: [args[3] as Arg],
              }
            : {
                s: args[0]?.v as Seq,
                from: 0,
                to: (args[0]?.v as Seq).a.length,
                rest: [args[1] as Arg],
              };
        const v = rest[0]?.v;
        for (let i = from; i < to; i++) s.a[i] = s.as ? s.as(v) : v;
        return undefined;
      },
      asList: (args) => {
        const only = args[0]?.v;
        const made =
          args.length === 1 && only instanceof Seq && only.kind === "array"
            ? new Seq(only.a, "List")
            : new Seq(
                args.map((x) => x.v),
                "List",
              );
        Object.assign(made, { frozen: true, backed: true });
        return made;
      },
      copyOf: ([a, n]) => {
        const s = a?.v as Seq;
        const out = new Seq(
          Array.from({ length: num(n?.v) }, (_, i) =>
            i < s.a.length ? s.a[i] : s.empty ? s.empty() : null,
          ),
          "array",
        );
        out.as = s.as;
        out.empty = s.empty;
        return out;
      },
      copyOfRange: ([a, i, j]) => {
        const s = a?.v as Seq;
        const from = num(i?.v);
        const out = new Seq(
          Array.from({ length: num(j?.v) - from }, (_, k) =>
            from + k < s.a.length ? s.a[from + k] : s.empty ? s.empty() : null,
          ),
          "array",
        );
        out.as = s.as;
        out.empty = s.empty;
        return out;
      },
      equals: ([a, b]) =>
        a?.v === b?.v ||
        (a?.v instanceof Seq &&
          b?.v instanceof Seq &&
          a.v.a.length === b.v.a.length &&
          a.v.a.every((x, i) =>
            x instanceof Seq ? x === (b.v as Seq).a[i] : m.equal(x, (b.v as Seq).a[i]),
          )),
      deepEquals: ([a, b]) => m.equal(a?.v, b?.v),
      compare: ([a, b]) => Math.sign(m.compare(a?.v, b?.v)),
      hashCode: ([a]) => m.hash(a?.v),
      binarySearch: ([a, v]) => {
        const s = a?.v as Seq;
        const i = lowerBound(s.a, (x) => m.compare(x, v?.v) < 0);
        return i < s.a.length && m.compare(s.a[i], v?.v) === 0 ? i : -i - 1;
      },
      stream: (args) => {
        const { s, from, to } = arrayPart(args);
        return new Seq(s.a.slice(from, to), "stream");
      },
      setAll: ([a, f]) => {
        const s = a?.v as Seq;
        s.a = s.a.map((_, i) => call(f?.v, i));
        return undefined;
      },
    },
    Collections: {
      sort: ([a, f]) => {
        (a?.v as Seq).a.sort(natural(f?.v));
        return undefined;
      },
      reverse: ([a]) => {
        (a?.v as Seq).a.reverse();
        return undefined;
      },
      shuffle: ([a, r]) => {
        const { a: x } = a?.v as Seq;
        const from = (r?.v as Obj | undefined) ?? shared;
        for (let i = x.length; i > 1; i--) {
          const j = num(random(from, "nextInt", [{ v: i, r: null }]));
          [x[i - 1], x[j]] = [x[j], x[i - 1]];
        }
        return undefined;
      },
      swap: ([a, i, j]) => {
        const { a: x } = a?.v as Seq;
        const p = num(i?.v);
        const q = num(j?.v);
        [x[p], x[q]] = [x[q], x[p]];
        return undefined;
      },
      max: ([a, f]) => items(a?.v).reduce((x, y) => (natural(f?.v)(y, x) > 0 ? y : x)),
      min: ([a, f]) => items(a?.v).reduce((x, y) => (natural(f?.v)(y, x) < 0 ? y : x)),
      reverseOrder: ([f]) => comparator((a, b) => -natural(f?.v)(a, b)),
      frequency: ([a, v]) => items(a?.v).filter((x) => m.equal(x, v?.v)).length,
      emptyList: () => fixedList([]),
      emptyMap: () => mapOf("HashMap"),
      emptySet: () => mapOf("HashSet"),
      singletonList: ([a]) => fixedList([a?.v]),
      singleton: ([a]) => {
        const d = mapOf("HashSet");
        m.add(d, a?.v, true);
        return d;
      },
      nCopies: ([n, v]) => fixedList(Array.from({ length: num(n?.v) }, () => v?.v)),
      unmodifiableList: ([a]) => {
        const made = new Seq((a?.v as Seq).a, "List");
        Object.assign(made, { frozen: true });
        return made;
      },
      unmodifiableMap: ([a]) => {
        const d = new Dict((a?.v as Dict).kind);
        Object.assign(d, { frozen: true });
        for (const e of m.entries(a?.v as Dict)) m.add(d, e.k, e.v);
        return d;
      },
      unmodifiableSet: ([a]) => {
        const d = new Dict((a?.v as Dict).kind);
        Object.assign(d, { frozen: true });
        for (const e of m.entries(a?.v as Dict)) m.add(d, e.k, true);
        return d;
      },
      synchronizedList: ([a]) => a?.v,
      synchronizedMap: ([a]) => a?.v,
      addAll: ([a, ...more]) => {
        for (const x of more) method({ v: a?.v, r: null }, "add", [x]);
        return true;
      },
      binarySearch: ([a, v]) => STATIC["Arrays"]?.["binarySearch"]?.([a as Arg, v as Arg]),
      fill: ([a, v]) => {
        const s = a?.v as Seq;
        s.a = s.a.map(() => v?.v);
        return undefined;
      },
    },
    List: {
      of: (args) =>
        fixedList(
          args.length === 1 && args[0]?.v instanceof Seq && args[0].v.kind === "array"
            ? [...args[0].v.a]
            : args.map((x) => x.v),
        ),
      copyOf: ([a]) => fixedList([...items(a?.v)]),
    },
    Set: {
      of: (args) => {
        const d = mapOf("HashSet");
        for (const x of args) m.add(d, x.v, true);
        Object.assign(d, { frozen: true });
        return d;
      },
      copyOf: ([a]) => {
        const d = mapOf("HashSet");
        for (const x of items(a?.v)) m.add(d, x, true);
        return d;
      },
    },
    Map: {
      of: (args) => {
        const d = mapOf("HashMap");
        for (let i = 0; i + 1 < args.length; i += 2) m.add(d, args[i]?.v, args[i + 1]?.v);
        Object.assign(d, { frozen: true });
        return d;
      },
      entry: ([k, v]) => m.entry({ k: k?.v, v: v?.v }, mapOf("HashMap")),
      ofEntries: (args) => {
        const d = mapOf("HashMap");
        for (const x of args)
          m.add(d, (x.v as Obj).f.get("key")?.v, (x.v as Obj).f.get("value")?.v);
        return d;
      },
    },
    Entry: {
      comparingByKey: ([f]) =>
        comparator((a, b) => natural(f?.v)((a as Obj).f.get("key")?.v, (b as Obj).f.get("key")?.v)),
      comparingByValue: ([f]) =>
        comparator((a, b) =>
          natural(f?.v)((a as Obj).f.get("value")?.v, (b as Obj).f.get("value")?.v),
        ),
    },
    Comparator: {
      comparing: ([f, g]) => by(f?.v, g?.v),
      comparingInt: ([f]) => by(f?.v),
      comparingLong: ([f]) => by(f?.v),
      comparingDouble: ([f]) => by(f?.v),
      naturalOrder: () => comparator((a, b) => m.compare(a, b)),
      reverseOrder: () => comparator((a, b) => m.compare(b, a)),
    },
    Objects: {
      equals: ([a, b]) =>
        a?.v === b?.v ||
        (a?.v !== null &&
          b?.v !== null &&
          (a?.v instanceof Obj && a.v.cls instanceof Cls
            ? m.truthy(
                a.v.cls.hasMethod("equals")
                  ? m.callMethod(a.v, "equals", [b as Arg])
                  : m.equal(a.v, b?.v),
              )
            : m.equal(a?.v, b?.v))),
      hash: (args) =>
        m.hash(
          new Seq(
            args.map((x) => x.v),
            "tuple",
          ),
        ),
      hashCode: ([a]) => m.hash(a?.v),
      toString: ([a]: Arg[]) => str(a?.v),
      isNull: ([a]) => a?.v === null,
      nonNull: ([a]) => a?.v !== null,
      requireNonNull: ([a, b]) =>
        a?.v === null ? fail(b ? str(b.v) : "null", "NullPointerException") : a?.v,
      requireNonNullElse: ([a, b]) => a?.v ?? b?.v,
    },
    Optional: {
      of: ([a]) => optional(a?.v),
      ofNullable: ([a]) => optional(a?.v),
      empty: () => optional(null),
    },
    System: {
      currentTimeMillis: () => long(1_800_000_000_000),
      nanoTime: () => long(BigInt(Math.trunc(performanceNow() * 1e6))),
      arraycopy: ([a, i, b, j, n]) => {
        const from = a?.v as Seq;
        const to = b?.v as Seq;
        const p = num(i?.v);
        const q = num(j?.v);
        const count = num(n?.v);
        if (p + count > from.a.length || q + count > to.a.length || p < 0 || q < 0)
          return fail(
            "arraycopy: last source index is outside the array",
            "ArrayIndexOutOfBoundsException",
          );
        const part = from.a.slice(p, p + count);
        part.forEach((v, k) => (to.a[q + k] = v));
        return undefined;
      },
      identityHashCode: ([a]) => (a?.v instanceof Obj ? a.v.id * 7919 : 0),
      exit: () => {
        throw new MiniRuntimeError("", m.line, "exit");
      },
      lineSeparator: () => "\n",
      gc: () => undefined,
      getProperty: () => null,
    },
    Thread: { sleep: () => undefined, currentThread: () => current, yield: () => undefined },
    Executors: {
      newFixedThreadPool: () => new Obj({ name: "Executor" }),
      newCachedThreadPool: () => new Obj({ name: "Executor" }),
      newSingleThreadExecutor: () => new Obj({ name: "Executor" }),
    },
    IntStream: {
      range: ([a, b]) =>
        new Seq(
          Array.from({ length: Math.max(0, num(b?.v) - num(a?.v)) }, (_, i) => num(a?.v) + i),
          "stream",
        ),
      rangeClosed: ([a, b]) =>
        new Seq(
          Array.from({ length: Math.max(0, num(b?.v) - num(a?.v) + 1) }, (_, i) => num(a?.v) + i),
          "stream",
        ),
      of: (args) => new Seq(spread(args), "stream"),
    },
    Stream: {
      of: (args) => new Seq(spread(args), "stream"),
      empty: () => new Seq([], "stream"),
      iterate: (args) => {
        const [a, f, g] = args;
        const out: Value[] = [];
        let v = a?.v;
        const max = g ? 100000 : 1000;
        while (out.length < max && (!g || yes(f?.v, v))) {
          out.push(v);
          v = call((g ?? f)?.v, v);
        }
        return new Seq(out, "stream");
      },
      generate: ([f]) =>
        new Seq(
          Array.from({ length: 1000 }, () => call(f?.v)),
          "stream",
        ),
      concat: ([a, b]) => new Seq([...(a?.v as Seq).a, ...(b?.v as Seq).a], "stream"),
    },
    Function: { identity: () => new Fn("identity", ([v]) => v) },
    UnaryOperator: { identity: () => new Fn("identity", ([v]) => v) },
    Collectors: COLLECTORS,
  };
  const shared = newRandom(undefined);
  const current = new Obj({ name: "main" });
  const FIELDS: Record<string, Record<string, Value>> = {
    Math: { PI: real(Math.PI), E: real(Math.E) },
    Integer: { MAX_VALUE: 2147483647, MIN_VALUE: -2147483648, SIZE: 32 },
    Long: { MAX_VALUE: long(2n ** 63n - 1n), MIN_VALUE: long(-(2n ** 63n)) },
    Double: {
      MAX_VALUE: real(Number.MAX_VALUE),
      MIN_VALUE: real(5e-324),
      POSITIVE_INFINITY: real(Infinity),
      NEGATIVE_INFINITY: real(-Infinity),
      NaN: real(NaN),
    },
    Character: { MAX_VALUE: ch(65535), MIN_VALUE: ch(0) },
    Byte: { MAX_VALUE: 127, MIN_VALUE: -128 },
    StandardCharsets: { UTF_8: "UTF-8", US_ASCII: "US-ASCII" },
    Short: { MAX_VALUE: 32767, MIN_VALUE: -32768 },
    Float: { MAX_VALUE: real(3.4028234663852886e38, true), MIN_VALUE: real(1.4e-45, true) },
    System: { out: m.out, err: m.err, in: m.in },
    String: {
      CASE_INSENSITIVE_ORDER: new Fn(
        "compare",
        ([a, b]) =>
          Math.sign(
            text(a).toLowerCase() < text(b).toLowerCase()
              ? -1
              : text(a).toLowerCase() > text(b).toLowerCase()
                ? 1
                : 0,
          ),
        2,
      ),
    },
    TimeUnit: { SECONDS: 1, MILLISECONDS: 1, MINUTES: 1 },
    Locale: { ROOT: LOCALE, US: LOCALE, ENGLISH: LOCALE },
    Boolean: { TRUE: true, FALSE: false },
  };

  /* --------------------------------------------------------------------------- Making */

  const make = (type: TypeNode, args: Arg[]): Value => {
    const { name } = type;
    const a = args[0]?.v;
    switch (name) {
      case "ArrayList":
      case "LinkedList":
      case "Stack":
      case "Vector":
      case "ArrayDeque":
      case "CopyOnWriteArrayList":
      case "ConcurrentLinkedQueue":
      case "LinkedBlockingQueue":
      case "ArrayBlockingQueue": {
        const kind: SeqKind =
          name === "Vector" || name === "CopyOnWriteArrayList"
            ? "ArrayList"
            : /Queue$/.test(name)
              ? "LinkedList"
              : (name as SeqKind);
        if (typeof a === "number" && a < 0)
          return fail(`Illegal Capacity: ${String(a)}`, "IllegalArgumentException");
        return new Seq(
          a instanceof Seq || a instanceof Dict || a instanceof Obj ? [...items(a)] : [],
          kind,
        );
      }
      case "PriorityQueue":
      case "PriorityBlockingQueue": {
        const s = new Seq([], "PriorityQueue") as Heap;
        const given = args.find(
          (x) =>
            x.v instanceof Fn ||
            (x.v instanceof Obj && x.v.cls instanceof Cls && !x.v.cls.hasMethod("iterator")),
        );
        if (given) s.compare = natural(given.v);
        if (a instanceof Seq || a instanceof Dict) {
          s.a = [...items(a)];
          rebuild(s);
        }
        return s;
      }
      case "HashMap":
      case "LinkedHashMap":
      case "TreeMap":
      case "HashSet":
      case "LinkedHashSet":
      case "TreeSet":
      case "ConcurrentHashMap":
      case "Hashtable":
      case "EnumMap": {
        const kind = (
          name === "ConcurrentHashMap" || name === "Hashtable"
            ? "HashMap"
            : name === "EnumMap"
              ? "TreeMap"
              : name
        ) as DictKind;
        const d = new Dict(kind);
        if (a instanceof Fn || (a instanceof Obj && d.sorted)) d.compare = natural(a);
        else if (a instanceof Dict && !d.isSet) for (const e of m.entries(a)) m.add(d, e.k, e.v);
        else if (a instanceof Seq || a instanceof Dict) for (const v of items(a)) m.add(d, v, true);
        return d;
      }
      case "StringBuilder":
      case "StringBuffer":
        return new Text(typeof a === "string" ? a : a instanceof Text ? a.s : "");
      case "String":
        if (a instanceof Seq)
          return (args[1] ? a.a.slice(num(args[1].v), num(args[1].v) + num(args[2]?.v)) : a.a)
            .map(str)
            .join("");
        return a === undefined ? "" : str(a);
      case "Scanner":
      case "BufferedReader":
        if (typeof a === "string") {
          const s = new Stream("string");
          s.text = a;
          return s;
        }
        return m.in;
      case "InputStreamReader":
        return m.in;
      case "PrintWriter":
      case "BufferedWriter":
      case "OutputStreamWriter":
        return m.out;
      case "Random":
        return newRandom(a);
      case "Object": {
        const cls = m.classes.get("Object");
        return cls ? m.construct(cls, []) : new Obj({ name: "Object" });
      }
      case "Integer":
      case "Long":
      case "Double":
        return a;
      case "AtomicInteger":
      case "AtomicLong":
      case "AtomicBoolean":
      case "AtomicReference":
      case "LongAdder": {
        const o = new Obj({ name });
        o.f.set(
          "value",
          new Cell(
            name === "AtomicLong" || name === "LongAdder"
              ? long(num(a ?? 0))
              : name === "AtomicInteger"
                ? num(a ?? 0)
                : name === "AtomicBoolean"
                  ? a === true
                  : (a ?? null),
          ),
        );
        return o;
      }
      case "ReentrantLock":
      case "Semaphore":
      case "CountDownLatch":
      case "ReentrantReadWriteLock":
        return new Obj({ name: name === "ReentrantReadWriteLock" ? "ReadWriteLock" : name });
      case "SimpleEntry":
        return m.entry({ k: a, v: args[1]?.v }, mapOf("HashMap"));
      case "int":
        return 0;
      default:
        return fail(`“${name}” isn't known to this engine.`);
    }
  };

  const library: Library = {
    constant: () => undefined,
    fn: () => undefined,
    scoped: (path, name) => {
      const fn = STATIC[path.name]?.[name];
      if (fn) {
        if (name === "valueOf" && path.name === "Integer") return (args) => fn(args);
        return fn;
      }
      const field = FIELDS[path.name]?.[name];
      if (field !== undefined) return field;
      if (STATIC[path.name] || FIELDS[path.name]) return undefined;
      return undefined;
    },
    method,
    field: (on, name) => {
      if (on instanceof Seq && name === "length") return new Cell(on.a.length);
      return undefined;
    },
    make: (type, args) => make(type, args),
    prelude: PRELUDE,
  };
  return library;
}
const performanceNow = () =>
  (globalThis as { performance?: { now(): number } }).performance?.now() ?? 0;

const error = (name: string, base: string) =>
  `class ${name} extends ${base} { ${name}() { super(); } ${name}(String m) { super(m); } ${name}(String m, Throwable c) { super(m, c); } ${name}(Throwable c) { super(c); } }`;
/** Java's errors and Thread, written in Java itself. */
const LOCALE = "\0locale";

const PRELUDE = `
class Object {}
class StringJoiner { StringBuilder $b = new StringBuilder(); String $by, $from, $to, $none; int $n;
  StringJoiner(CharSequence by) { this(by, "", ""); } StringJoiner(CharSequence by, CharSequence from, CharSequence to) { $by = by.toString(); $from = from.toString(); $to = to.toString(); }
  public StringJoiner add(CharSequence s) { if ($n++ > 0) $b.append($by); $b.append(s); return this; }
  public StringJoiner setEmptyValue(CharSequence s) { $none = s.toString(); return this; }
  public int length() { return toString().length(); }
  public String toString() { return $n == 0 && $none != null ? $none : $from + $b + $to; } }
class Throwable { String $message; Throwable $cause; List<Throwable> $held = new ArrayList<>();
  Throwable() {} Throwable(String m) { this.$message = m; } Throwable(String m, Throwable c) { this.$message = m; this.$cause = c; } Throwable(Throwable c) { this.$cause = c; if (c != null) this.$message = c.toString(); }
  public String getMessage() { return $message; } public String getLocalizedMessage() { return $message; } public Throwable getCause() { return $cause; } public Throwable initCause(Throwable c) { $cause = c; return this; }
  public void addSuppressed(Throwable t) { $held.add(t); } public Throwable[] getSuppressed() { return $held.toArray(new Throwable[0]); }
  public String toString() { String n = getClass().getName(); return $message == null ? n : n + ": " + $message; }
  public void printStackTrace() { System.err.println(this); } public Object[] getStackTrace() { return new Object[0]; } }
class Exception extends Throwable { Exception() { super(); } Exception(String m) { super(m); } Exception(String m, Throwable c) { super(m, c); } Exception(Throwable c) { super(c); } }
${error("Error", "Throwable")}
${error("RuntimeException", "Exception")}
${error("IllegalArgumentException", "RuntimeException")}
${error("NumberFormatException", "IllegalArgumentException")}
${error("MissingFormatArgumentException", "IllegalArgumentException")}
${error("IllegalFormatConversionException", "IllegalArgumentException")}
${error("IllegalStateException", "RuntimeException")}
${error("ArithmeticException", "RuntimeException")}
${error("NullPointerException", "RuntimeException")}
${error("ClassCastException", "RuntimeException")}
${error("NegativeArraySizeException", "RuntimeException")}
${error("UnsupportedOperationException", "RuntimeException")}
${error("ConcurrentModificationException", "RuntimeException")}
${error("IndexOutOfBoundsException", "RuntimeException")}
${error("ArrayIndexOutOfBoundsException", "IndexOutOfBoundsException")}
${error("StringIndexOutOfBoundsException", "IndexOutOfBoundsException")}
${error("NoSuchElementException", "RuntimeException")}
${error("InputMismatchException", "NoSuchElementException")}
${error("EmptyStackException", "RuntimeException")}
${error("CloneNotSupportedException", "Exception")}
${error("InterruptedException", "Exception")}
${error("TimeoutException", "Exception")}
${error("IOException", "Exception")}
${error("FileNotFoundException", "IOException")}
${error("ClassNotFoundException", "Exception")}
${error("StackOverflowError", "Error")}
${error("OutOfMemoryError", "Error")}
${error("AssertionError", "Error")}
class Thread { Runnable $task; String $name = "Thread-0"; boolean $open; Thread() {} Thread(Runnable r) { $task = r; } Thread(Runnable r, String n) { $task = r; $name = n; } Thread(String n) { $name = n; }
  public void run() { if ($task != null) $task.run(); } public void start() { $open = true; run(); $open = false; } public void join() {} public void join(long ms) {} public void interrupt() {} public boolean isAlive() { return $open; } public boolean isInterrupted() { return false; }
  public String getName() { return $name; } public void setName(String n) { $name = n; } public void setDaemon(boolean b) {} public void setPriority(int p) {} public int getPriority() { return 5; } }
`;
