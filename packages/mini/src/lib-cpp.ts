import type { TypeNode } from "./ast.js";
import { fixed, format, general } from "./format.js";
import { Cls, RAW, type Arg, type Library, type Machine } from "./machine.js";
import {
  Cell,
  ch,
  Ch,
  CharRef,
  Dict,
  ElementRef,
  Fn,
  Iter,
  long,
  Long,
  lowerBound,
  MiniRuntimeError,
  nodesOf,
  num,
  Obj,
  Pointer,
  real,
  Real,
  Seq,
  Stream,
  Text,
  textOf,
  type Entry,
  type Ref,
  type Value,
} from "./values.js";

/** The part of C++'s standard library that courses and coding rounds use. */
export function cppLibrary(m: Machine): Library {
  const size = (n: number) => long(n, true);
  const fail = (text: string, type = ""): never => {
    throw new MiniRuntimeError(text, m.line, type);
  };
  const call = (fn: Value, ...args: Value[]) =>
    m.callValue(
      fn,
      args.map((v) => ({ v, r: new Cell(v) })),
    );
  const yes = (fn: Value, ...args: Value[]) => m.truthy(call(fn, ...args));
  const text = (v: Value): string =>
    textOf(v) ??
    (v instanceof Ch
      ? String.fromCharCode(v.code)
      : v instanceof Seq
        ? chars(v)
        : fail("A text is needed here."));
  /** A char array as text, up to its \0. */
  const chars = (s: Seq): string => {
    let out = "";
    for (const c of s.a) {
      const code = c === undefined ? 0 : num(c);
      if (code === 0) break;
      out += String.fromCharCode(code);
    }
    return out;
  };

  /* ---------------------------------------------------------------- Places in containers */

  const entriesOf = (it: Iter): Entry[] =>
    it.order ?? (it.of instanceof Dict ? m.entries(it.of) : []);
  const lengthOf = (of: Iter["of"], order: Entry[] | null) =>
    of instanceof Dict
      ? (order ?? m.entries(of)).length
      : of instanceof Text
        ? of.s.length
        : of.a.length;
  const begin = (v: Value): Value => {
    if (v instanceof Pointer) return v;
    if (v instanceof Seq && v.kind === "array") return new Iter(v, 0);
    if (v instanceof Seq || v instanceof Text) return new Iter(v, 0);
    if (v instanceof Dict) return new Iter(v, 0, false, v.sorted ? null : m.entries(v));
    return fail("This value has no begin().");
  };
  const end = (v: Value): Value => {
    if (v instanceof Dict) return new Iter(v, m.sizeOf(v), false, v.sorted ? null : m.entries(v));
    if (v instanceof Seq) return new Iter(v, v.a.length);
    if (v instanceof Text) return new Iter(v, v.s.length);
    return fail("This value has no end().");
  };
  const at = (it: Iter): Ref => {
    const n = lengthOf(it.of, it.order);
    const i = it.back ? n - 1 - it.i : it.i;
    if (i < 0 || i >= n)
      return fail("This iterator is at end(): there is no element there to read.");
    if (it.of instanceof Seq) return new ElementRef(it.of, i);
    if (it.of instanceof Text) return new CharRef(it.of, i);
    const e = entriesOf(it)[i] as Entry;
    return new Cell(it.of.isSet ? e.k : m.entry(e, it.of));
  };
  /** A range between two iterators or pointers, as a slice that can be written back. */
  type Range = {
    items: Value[];
    put: (items: Value[]) => void;
    from: number;
    of: Value;
    make: (i: number) => Value;
  };
  const range = (a: Value, b: Value): Range => {
    if (a instanceof Seq && b instanceof Pointer) a = new Pointer(null, a, 0);
    if (a instanceof Pointer && b instanceof Pointer && a.seq) {
      const { seq, i } = a;
      const p = a;
      return {
        items: seq.a.slice(i, b.i),
        put: (items) => void seq.a.splice(i, b.i - i, ...items),
        from: i,
        of: seq,
        make: (n) => new Pointer(null, seq, n, p.seen),
      };
    }
    if (a instanceof Iter && b instanceof Iter) {
      const { of, order, back } = a;
      if (of instanceof Text)
        return {
          items: (back ? [...of.s].reverse() : [...of.s])
            .slice(a.i, b.i)
            .map((c) => ch(c.charCodeAt(0))),
          put: (items) => {
            const s = items.map((c) => String.fromCharCode(num(c))).join("");
            if (back) of.s = [...of.s].reverse().join("").slice(0, a.i) + s;
            else of.s = of.s.slice(0, a.i) + s + of.s.slice(b.i);
          },
          from: a.i,
          of,
          make: (n) => new Iter(of, n, back),
        };
      if (of instanceof Seq) {
        const list = back ? [...of.a].reverse() : of.a;
        return {
          items: list.slice(a.i, b.i),
          put: (items) => {
            if (back) {
              const whole = [...of.a].reverse();
              whole.splice(a.i, b.i - a.i, ...items);
              of.a = whole.reverse();
            } else if (items.length === of.a.length) of.a = items;
            else for (let k = 0; k < items.length; k++) of.a[a.i + k] = items[k];
          },
          from: a.i,
          of,
          make: (n) => new Iter(of, n, back),
        };
      }
      const list = order ?? m.entries(of);
      return {
        items: (back ? [...list].reverse() : list)
          .slice(a.i, b.i)
          .map((e) => (of.isSet ? e.k : m.entry(e, of))),
        put: () => fail("The keys of a map or a set can't be reordered."),
        from: a.i,
        of,
        make: (n) => new Iter(of, n, back, order),
      };
    }
    if (a instanceof Iter && a.of instanceof Seq && b instanceof Pointer)
      return range(new Pointer(null, a.of, a.i), b);
    return fail("Two places in the same container are needed here: begin() and end().");
  };
  const span = (args: Arg[]) => range(args[0]?.v, args[1]?.v);
  const natural = (fn: Value | undefined) =>
    fn === undefined ? (a: Value, b: Value) => m.compare(a, b) : m.byLess(fn);
  const write = (out: Value, items: Value[]) => {
    if (out instanceof Obj && out.f.has("$into")) {
      const into = out.f.get("$into")?.v as Seq | Dict;
      for (const v of items)
        into instanceof Dict
          ? m.add(into, m.copy(v), true)
          : out.f.has("$front")
            ? into.a.unshift(m.copy(v))
            : into.a.push(into.as ? into.as(m.copy(v)) : m.copy(v));
      return out;
    }
    if (out instanceof Obj && out.f.has("$stream")) {
      const to = out.f.get("$stream")?.v as Stream;
      const between = textOf(out.f.get("$between")?.v) ?? "";
      for (const v of items) put(to, print(v, to) + between);
      return out;
    }
    if (out instanceof Iter && out.of instanceof Seq) {
      const { of, i } = out;
      items.forEach((v, k) => {
        if (i + k >= of.a.length)
          fail(
            "There isn't enough room to write into: use back_inserter, or give the vector its size first.",
          );
        of.a[i + k] = of.as ? of.as(m.copy(v)) : m.copy(v);
      });
      return new Iter(of, i + items.length);
    }
    if (out instanceof Pointer && out.seq) {
      const { seq, i } = out;
      items.forEach((v, k) => (seq.a[i + k] = m.copy(v)));
      return new Pointer(null, seq, i + items.length);
    }
    return fail("There is no place to write to here.");
  };

  /* ----------------------------------------------------------------------------- Heaps */

  const sift = (a: Value[], before: (x: Value, y: Value) => boolean, i: number) => {
    const v = a[i];
    for (;;) {
      let k = 2 * i + 1;
      if (k >= a.length) break;
      if (k + 1 < a.length && before(a[k + 1], a[k])) k += 1;
      if (!before(a[k], v)) break;
      a[i] = a[k];
      i = k;
    }
    a[i] = v;
  };
  const rise = (a: Value[], before: (x: Value, y: Value) => boolean, i: number) => {
    const v = a[i];
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!before(v, a[p])) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = v;
  };
  const beforeOf = (s: Seq) => (s.before ??= (a, b) => m.compare(a, b) > 0);
  const heapPop = (s: Seq) => {
    const last = s.a.pop();
    if (s.a.length > 0) {
      s.a[0] = last;
      sift(s.a, beforeOf(s), 0);
    }
  };

  /* -------------------------------------------------------------------------- Printing */

  const put = (to: Stream, s: string) => {
    if (to.width > s.length)
      s = to.left ? s.padEnd(to.width, to.fill) : s.padStart(to.width, to.fill);
    to.width = 0;
    m.print(s, to);
  };
  const print = (v: Value, to: Stream): string => {
    if (typeof v === "string") return v;
    if (v instanceof Text) return v.s;
    if (typeof v === "number") return to.base === 10 ? String(v) : (v >>> 0).toString(to.base);
    if (v instanceof Long)
      return v.bits === 8
        ? String.fromCharCode(num(v))
        : to.base === 10
          ? String(v.v)
          : BigInt.asUintN(v.bits, BigInt(v.v)).toString(to.base);
    if (v instanceof Real) {
      if (to.fixed) return fixed(v.v, to.precision ?? 6);
      return general(v.v, to.precision ?? 6);
    }
    if (typeof v === "boolean") return to.boolalpha ? String(v) : v ? "1" : "0";
    if (v instanceof Ch) return String.fromCharCode(v.code);
    if (v === undefined) return "0";
    if (v === null) return "0";
    if (v instanceof Pointer) {
      if (v.seq && v.seq.a[0] instanceof Ch) return chars(new Seq(v.seq.a.slice(v.i), "array"));
      const id = v.seq
        ? v.seq.id * 256 + v.i * 4
        : v.to?.v instanceof Obj
          ? v.to.v.id * 32
          : address(v.to as Ref);
      return `0x55d0c8${(0xe01000 + id).toString(16)}`;
    }
    if (v instanceof Seq && v.kind === "array" && v.a[0] instanceof Ch) return chars(v);
    if (v instanceof Seq && v.kind === "bitset")
      return [...v.a]
        .reverse()
        .map((b) => (b ? "1" : "0"))
        .join("");
    if (v instanceof Seq && v.kind === "array")
      return `0x55d0c8${(0xe01000 + v.id * 256).toString(16)}`;
    if (v instanceof Seq || v instanceof Dict)
      return fail("cout can't print a whole container: print its elements in a loop.");
    if (v instanceof Obj && v.f.has("$at")) {
      if (v.cls instanceof Cls && v.cls["scopedEnum"])
        return fail("An enum class has no number to print: cast it to int.");
      return String(num(v.f.get("$at")?.v));
    }
    if (v instanceof Fn) return "1";
    return fail("cout can't print this value.");
  };
  const addresses = new Map<Ref, number>();
  const address = (ref: Ref) => {
    if (!addresses.has(ref)) addresses.set(ref, addresses.size * 4 + 0x100000);
    return addresses.get(ref) as number;
  };
  const manipulator = (name: string, change: (to: Stream) => void) =>
    new Fn(name, ([to]) => {
      change(to as Stream);
      return to;
    });
  const MANIPULATORS: Record<string, Fn> = {
    endl: manipulator("endl", (to) => m.print("\n", to)),
    flush: manipulator("flush", () => undefined),
    ends: manipulator("ends", () => undefined),
    ws: manipulator("ws", () => undefined),
    fixed: manipulator("fixed", (to) => {
      to.fixed = true;
    }),
    defaultfloat: manipulator("defaultfloat", (to) => {
      to.fixed = false;
    }),
    boolalpha: manipulator("boolalpha", (to) => {
      to.boolalpha = true;
    }),
    noboolalpha: manipulator("noboolalpha", (to) => {
      to.boolalpha = false;
    }),
    left: manipulator("left", (to) => {
      to.left = true;
    }),
    right: manipulator("right", (to) => {
      to.left = false;
    }),
    hex: manipulator("hex", (to) => {
      to.base = 16;
    }),
    oct: manipulator("oct", (to) => {
      to.base = 8;
    }),
    dec: manipulator("dec", (to) => {
      to.base = 10;
    }),
  };
  const manipulators = new Set<Value>(Object.values(MANIPULATORS));

  /* --------------------------------------------------------------------------- Reading */

  const word = (from: Stream): string | null => {
    const found = /^\s*(\S+)/.exec(from.text.slice(from.at, from.at + 100_000));
    if (!found) {
      from.failed = true;
      from.at = from.text.length;
      return null;
    }
    from.at += found[0].length;
    return found[1] as string;
  };
  const read = (from: Stream, into: Ref) => {
    if (from.failed) return;
    const old = into.v;
    if (old instanceof Ch || (old === undefined && into.as && into.as(65) instanceof Ch)) {
      while (/\s/.test(from.text[from.at] ?? "")) from.at += 1;
      if (from.at >= from.text.length) from.failed = true;
      else into.v = ch(from.text.charCodeAt(from.at++));
      return;
    }
    if (old instanceof Text || typeof old === "string") {
      const w = word(from);
      if (w !== null) into.v = new Text(w);
      return;
    }
    const real_ =
      old instanceof Real || (old === undefined && into.as && into.as(1) instanceof Real);
    const pattern = real_ ? /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/ : /^\s*([+-]?\d+)/;
    const found = pattern.exec(from.text.slice(from.at, from.at + 400));
    if (!found) {
      from.failed = true;
      into.v = into.as ? into.as(0) : 0;
      return;
    }
    from.at += found[0].length;
    const n = found[1] as string;
    const v: Value = real_
      ? real(Number(n))
      : Number.isSafeInteger(Number(n))
        ? long(Number(n))
        : long(BigInt(n));
    into.v = into.as ? into.as(v) : m.like(old === undefined ? 0 : old, v);
  };
  const getline = (from: Stream, into: Ref, stop = "\n") => {
    if (from.at >= from.text.length) {
      from.failed = true;
      return;
    }
    let to = from.text.indexOf(stop, from.at);
    if (to < 0) to = from.text.length;
    into.v = new Text(from.text.slice(from.at, to));
    from.at = to + 1;
  };
  const scanf = (from: Stream, args: Arg[]): Value => {
    const format = text(args[0]?.v);
    const kinds = [...format.matchAll(/%(\*)?\d*(?:ll|l|h)?([a-zA-Z])/g)];
    let done = 0;
    let read_ = 0;
    for (const [i, kind] of kinds.entries()) {
      // What stands between: a space skips any white space, another sign must be typed as it is.
      for (const sign of format.slice(read_, kind.index)) {
        if (/\s/.test(sign)) while (/\s/.test(from.text[from.at] ?? "")) from.at += 1;
        else if (from.text[from.at] === sign) from.at += 1;
        else return done;
      }
      read_ = kind.index + kind[0].length;
      const target = args[i + 1]?.v;
      const ref = target instanceof Pointer ? target.ref : null;
      if (kind[2] === "s" && target instanceof Seq) {
        const w = word(from);
        if (w === null) return done || -1;
        target.a = [...w, "\0"].map((c) => ch(c.charCodeAt(0)));
      } else if (ref) {
        if (kind[2] === "c") ref.v = ch(from.text.charCodeAt(from.at++));
        else read(from, ref);
        if (from.failed) return done || -1;
      } else fail("scanf needs & before each variable: it writes to an address.");
      done += 1;
    }
    return done;
  };

  /* ------------------------------------------------------------------------- Functions */

  const math =
    (f: (x: number) => number) =>
    ([a]: Arg[]) =>
      real(f(num(a?.v)), a?.v instanceof Real && a.v.single);
  const number = (s: string, v: number | bigint, name: string) => {
    if (!/^\s*[+-]?\d/.test(s)) fail(name, "invalid_argument");
    return v;
  };
  const pow = (a: Value, b: Value) => real(Math.pow(num(a), num(b)));
  const gcd = (a: bigint, b: bigint): bigint => {
    while (b) [a, b] = [b, a % b];
    return a < 0n ? -a : a;
  };
  const whole = (v: Value) => (v instanceof Long ? BigInt(v.v) : BigInt(num(v)));
  const same = (like: Value[], v: bigint): Value =>
    like.some((x) => x instanceof Long) ? long(v) : Number(BigInt.asIntN(32, v));
  const bounds = (args: Arg[], after: boolean) => {
    const r = span(args);
    const compare = natural(args[3]?.v);
    const v = args[2]?.v;
    return r.make(
      r.from + lowerBound(r.items, (x) => (after ? compare(x, v) <= 0 : compare(x, v) < 0)),
    );
  };
  const permute = (r: Range, compare: (a: Value, b: Value) => number, up: boolean): boolean => {
    const a = r.items;
    const less = (x: Value, y: Value) => (up ? compare(x, y) < 0 : compare(x, y) > 0);
    let i = a.length - 2;
    while (i >= 0 && !less(a[i], a[i + 1])) i -= 1;
    if (i >= 0) {
      let j = a.length - 1;
      while (!less(a[i], a[j])) j -= 1;
      [a[i], a[j]] = [a[j], a[i]];
    }
    r.put([...a.slice(0, i + 1), ...a.slice(i + 1).reverse()]);
    return i >= 0;
  };
  const best = (args: Arg[], sign: number): Value => {
    const r = span(args);
    const compare = natural(args[2]?.v);
    if (r.items.length === 0) return r.make(r.from);
    let k = 0;
    r.items.forEach((v, i) => {
      if (compare(v, r.items[k]) * sign > 0) k = i;
    });
    return r.make(r.from + k);
  };
  const swapRefs = (a: Ref, b: Ref) => {
    if (a.v instanceof Obj && b.v instanceof Obj && a.v.cls instanceof Cls && a.v !== b.v) {
      const held = [...a.v.f.values()].map((x) => x.v);
      const other = [...b.v.f.values()];
      [...a.v.f.values()].forEach((x, i) => {
        const o = other[i] as Ref;
        x.v = o.v;
        o.v = held[i];
      });
      return;
    }
    const v = a.v;
    a.v = b.v;
    b.v = v;
  };
  const shared = (v: Value, unique: boolean, seen: string | null) => {
    m.destroys = true;
    return new Pointer(new Cell(v), v instanceof Seq && unique ? v : null, 0, seen, {
      n: 1,
      weak: 0,
      unique,
    });
  };
  const made = (args: Arg[], targs: TypeNode[]): Value => {
    const type = targs[0];
    if (!type) return fail("The type is missing: make_unique<Type>(…).");
    const cls = m.classes.get(type.name);
    if (cls) return m.construct(cls, args);
    if (args.length === 0) return m.maker(type)();
    const plain = m.convert(type);
    return args.length === 1 && !/^(vector|string)$/.test(type.name)
      ? plain(args[0]?.v)
      : library.make(type, args, false);
  };
  /** Bytes from malloc: they get a type when they're given to a pointer. */
  const raw = (bytes: number, first: Value) => {
    const s = new Seq(
      Array.from({ length: Math.max(1, Math.ceil(bytes / 4)) }, () => first),
      "array",
    );
    RAW.set(s, bytes);
    return new Pointer(null, s, 0);
  };
  let seed = 1;
  const random = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed;
  };
  const logic = (f: (items: Value[], fn: Value) => Value) => (args: Arg[]) =>
    f(span(args).items, args[2]?.v);
  const joined = (keep: (inA: boolean, inB: boolean) => boolean) => (args: Arg[]) => {
    const a = range(args[0]?.v, args[1]?.v).items;
    const b = range(args[2]?.v, args[3]?.v).items;
    const out: Value[] = [];
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      const c = i >= a.length ? 1 : j >= b.length ? -1 : m.compare(a[i], b[j]);
      if (keep(c <= 0, c >= 0)) out.push(c <= 0 ? a[i] : b[j]);
      if (c <= 0) i += 1;
      if (c >= 0) j += 1;
    }
    return write(args[4]?.v, out);
  };
  const letter =
    (test: RegExp) =>
    ([c]: Arg[]) =>
      test.test(String.fromCharCode(num(c?.v))) ? 1 : 0;

  const FUNCTIONS: Record<string, (args: Arg[], targs: TypeNode[]) => Value> = {
    swap: ([a, b]) => {
      if (!a?.r || !b?.r) return fail("swap needs two variables.");
      swapRefs(a.r, b.r);
      return undefined;
    },
    iter_swap: ([a, b]) => {
      swapRefs(at(a?.v as Iter), at(b?.v as Iter));
      return undefined;
    },
    sort: (args) => {
      const r = span(args);
      const compare = natural(args[2]?.v);
      r.put([...r.items].sort(compare));
      return undefined;
    },
    stable_sort: (args) => FUNCTIONS["sort"]?.(args, []),
    partial_sort: ([a, , b, c]) =>
      FUNCTIONS["sort"]?.(
        [a, b, c].filter((x): x is Arg => Boolean(x)),
        [],
      ),
    nth_element: ([a, , b, c]) =>
      FUNCTIONS["sort"]?.(
        [a, b, c].filter((x): x is Arg => Boolean(x)),
        [],
      ),
    is_sorted: (args) => {
      const { items } = span(args);
      const compare = natural(args[2]?.v);
      return items.every((v, i) => i === 0 || compare(items[i - 1], v) <= 0);
    },
    reverse: (args) => {
      const r = span(args);
      r.put([...r.items].reverse());
      return undefined;
    },
    rotate: ([a, mid, b]) => {
      const r = range(a?.v, b?.v);
      const k = (mid?.v as Iter).i - r.from;
      r.put([...r.items.slice(k), ...r.items.slice(0, k)]);
      return undefined;
    },
    shuffle: (args) => {
      const r = span(args);
      const items = [...r.items];
      for (let i = items.length - 1; i > 0; i--) {
        const j = random() % (i + 1);
        [items[i], items[j]] = [items[j], items[i]];
      }
      r.put(items);
      return undefined;
    },
    max: ([a, b, fn]) => {
      if (a?.v instanceof Seq && !b) return a.v.a.reduce((x, y) => (m.compare(y, x) > 0 ? y : x));
      if (a?.v instanceof Seq && b?.v instanceof Fn)
        return a.v.a.reduce((x, y) => (yes(b.v, x, y) ? y : x));
      return (fn ? yes(fn.v, a?.v, b?.v) : m.compare(a?.v, b?.v) < 0) ? b?.v : a?.v;
    },
    min: ([a, b, fn]) => {
      if (a?.v instanceof Seq && !b) return a.v.a.reduce((x, y) => (m.compare(y, x) < 0 ? y : x));
      return (fn ? yes(fn.v, b?.v, a?.v) : m.compare(b?.v, a?.v) < 0) ? b?.v : a?.v;
    },
    minmax: ([a, b]) => (m.compare(b?.v, a?.v) < 0 ? m.pair(b?.v, a?.v) : m.pair(a?.v, b?.v)),
    clamp: ([v, a, b]) =>
      m.compare(v?.v, a?.v) < 0 ? a?.v : m.compare(v?.v, b?.v) > 0 ? b?.v : v?.v,
    max_element: (args) => best(args, 1),
    minmax_element: (args) => m.pair(best(args, -1), best(args, 1)),
    min_element: (args) => best(args, -1),
    accumulate: (args) => {
      const fn = args[3]?.v;
      const as = args[2]?.v;
      return span(args).items.reduce(
        (sum, v) => (fn ? call(fn, sum, v) : m.like(as, m.binary("+", sum, v))),
        as,
      );
    },
    reduce: (args) => span(args).items.reduce((sum, v) => m.binary("+", sum, v), args[2]?.v ?? 0),
    partial_sum: (args) => {
      let sum: Value;
      return write(
        args[2]?.v,
        span(args).items.map((v, i) => (sum = i === 0 ? v : m.binary("+", sum, v))),
      );
    },
    inner_product: ([a, b, c, first]) => {
      const x = range(a?.v, b?.v).items;
      const from = c?.v as Iter;
      return x.reduce<Value>(
        (sum, v, i) => m.binary("+", sum, m.binary("*", v, (from.of as Seq).a[from.i + i])),
        first?.v,
      );
    },
    iota: (args) => {
      const r = span(args);
      let v = args[2]?.v;
      r.put(
        r.items.map(() => {
          const now = v;
          v = m.binary("+", v, 1);
          return now;
        }),
      );
      return undefined;
    },
    fill: (args) => {
      const r = span(args);
      const v = args[2]?.v;
      const as = r.of instanceof Seq ? r.of.as : null;
      r.put(r.items.map(() => (as ? as(m.copy(v)) : m.copy(v))));
      return undefined;
    },
    count: (args) => long(span(args).items.filter((v) => m.equal(v, args[2]?.v)).length),
    count_if: (args) => long(span(args).items.filter((v) => yes(args[2]?.v, v)).length),
    find: (args) => {
      const r = span(args);
      const k = r.items.findIndex((v) => m.equal(v, args[2]?.v));
      return r.make(r.from + (k < 0 ? r.items.length : k));
    },
    find_if: (args) => {
      const r = span(args);
      const k = r.items.findIndex((v) => yes(args[2]?.v, v));
      return r.make(r.from + (k < 0 ? r.items.length : k));
    },
    all_of: logic((items, fn) => items.every((v) => yes(fn, v))),
    any_of: logic((items, fn) => items.some((v) => yes(fn, v))),
    none_of: logic((items, fn) => !items.some((v) => yes(fn, v))),
    for_each: (args) => {
      const r = span(args);
      const cells = r.items.map((v) => new Cell(v));
      for (const c of cells) m.callValue(args[2]?.v, [{ v: c.v, r: c }]);
      if (r.of instanceof Seq) r.put(cells.map((c) => c.v));
      return args[2]?.v;
    },
    transform: (args) => {
      const x = span(args).items;
      if (args.length === 5) {
        const from = args[2]?.v as Iter;
        return write(
          args[3]?.v,
          x.map((v, i) =>
            call(
              args[4]?.v,
              v,
              from.of instanceof Text
                ? ch(from.of.s.charCodeAt(from.i + i))
                : (from.of as Seq).a[from.i + i],
            ),
          ),
        );
      }
      const out = args[2]?.v;
      const done = x.map((v) => call(args[3]?.v, v));
      if (out instanceof Iter && out.of instanceof Text) {
        out.of.s =
          out.of.s.slice(0, out.i) +
          done.map((c) => String.fromCharCode(num(c))).join("") +
          out.of.s.slice(out.i + done.length);
        return new Iter(out.of, out.i + done.length);
      }
      return write(out, done);
    },
    copy: (args) => write(args[2]?.v, span(args).items),
    copy_if: (args) =>
      write(
        args[2]?.v,
        span(args).items.filter((v) => yes(args[3]?.v, v)),
      ),
    remove: (args) => {
      const r = span(args);
      const kept = r.items.filter((v) => !m.equal(v, args[2]?.v));
      r.put([...kept, ...r.items.slice(kept.length)]);
      return r.make(r.from + kept.length);
    },
    remove_if: (args) => {
      const r = span(args);
      const kept = r.items.filter((v) => !yes(args[2]?.v, v));
      r.put([...kept, ...r.items.slice(kept.length)]);
      return r.make(r.from + kept.length);
    },
    erase_if: ([c, fn]) => {
      const of = c?.v;
      if (of instanceof Seq) of.a = of.a.filter((v) => !yes(fn?.v, v));
      else if (of instanceof Dict)
        for (const e of [...m.entries(of)])
          if (yes(fn?.v, of.isSet ? e.k : m.entry(e, of))) m.remove(of, e.k);
      return undefined;
    },
    unique: (args) => {
      const r = span(args);
      const kept = r.items.filter((v, i) => i === 0 || !m.equal(r.items[i - 1], v));
      r.put([...kept, ...r.items.slice(kept.length)]);
      return r.make(r.from + kept.length);
    },
    partition: (args) => {
      const r = span(args);
      const first = r.items.filter((v) => yes(args[2]?.v, v));
      r.put([...first, ...r.items.filter((v) => !first.includes(v))]);
      return r.make(r.from + first.length);
    },
    lower_bound: (args) => bounds(args, false),
    upper_bound: (args) => bounds(args, true),
    equal_range: (args) => m.pair(bounds(args, false), bounds(args, true)),
    binary_search: (args) => {
      const { items } = span(args);
      const compare = natural(args[3]?.v);
      const k = lowerBound(items, (x) => compare(x, args[2]?.v) < 0);
      return k < items.length && compare(items[k], args[2]?.v) === 0;
    },
    equal: ([a, b, c]) => {
      const x = range(a?.v, b?.v).items;
      const from = c?.v as Iter;
      const y =
        from.of instanceof Text
          ? [...from.of.s].map((s) => ch(s.charCodeAt(0)))
          : (from.of as Seq).a;
      const list = from.back ? [...y].reverse() : y;
      return x.every((v, i) => m.equal(v, list[from.i + i]));
    },
    next_permutation: (args) => permute(span(args), natural(args[2]?.v), true),
    prev_permutation: (args) => permute(span(args), natural(args[2]?.v), false),
    merge: (args) =>
      write(
        args[4]?.v,
        [...range(args[0]?.v, args[1]?.v).items, ...range(args[2]?.v, args[3]?.v).items].sort(
          (a, b) => m.compare(a, b),
        ),
      ),
    set_union: joined((a, b) => a || b),
    set_intersection: joined((a, b) => a && b),
    set_difference: joined((a, b) => a && !b),
    make_heap: (args) => {
      const r = span(args);
      const compare = natural(args[2]?.v);
      const items = [...r.items];
      for (let i = (items.length >> 1) - 1; i >= 0; i--)
        sift(items, (a, b) => compare(a, b) > 0, i);
      r.put(items);
      return undefined;
    },
    push_heap: (args) => {
      const r = span(args);
      const compare = natural(args[2]?.v);
      const items = [...r.items];
      rise(items, (a, b) => compare(a, b) > 0, items.length - 1);
      r.put(items);
      return undefined;
    },
    pop_heap: (args) => {
      const r = span(args);
      const compare = natural(args[2]?.v);
      const items = [...r.items];
      const top = items[0];
      const last = items.pop();
      if (items.length > 0) {
        items[0] = last;
        sift(items, (a, b) => compare(a, b) > 0, 0);
      }
      r.put([...items, top]);
      return undefined;
    },
    distance: ([a, b]) =>
      long(
        a?.v instanceof Iter && b?.v instanceof Iter
          ? b.v.i - a.v.i
          : (b?.v as Pointer).i - (a?.v as Pointer).i,
      ),
    advance: ([a, n]) => {
      if (a?.r) a.r.v = m.binary("+", a.v, n?.v);
      return undefined;
    },
    next: ([a, n]) => m.binary("+", a?.v, n?.v ?? 1),
    prev: ([a, n]) => m.binary("-", a?.v, n?.v ?? 1),
    begin: ([a]) => begin(a?.v),
    end: ([a]) =>
      a?.v instanceof Pointer ? fail("A pointer doesn't know where its array ends.") : end(a?.v),
    cbegin: ([a]) => begin(a?.v),
    cend: ([a]) => end(a?.v),
    size: ([a]) =>
      size(
        a?.v instanceof Seq
          ? a.v.a.length
          : a?.v instanceof Text
            ? a.v.s.length
            : m.sizeOf(a?.v as Dict),
      ),
    back_inserter: ([a]) => {
      const o = new Obj({ name: "inserter" });
      o.f.set("$into", new Cell(a?.v));
      return o;
    },
    front_inserter: ([a]) => {
      const o = new Obj({ name: "inserter" });
      o.f.set("$into", new Cell(a?.v));
      o.f.set("$front", new Cell(true));
      return o;
    },
    inserter: ([a]) => {
      const o = new Obj({ name: "inserter" });
      o.f.set("$into", new Cell(a?.v));
      return o;
    },

    abs: ([a]) =>
      a?.v instanceof Real
        ? real(Math.abs(a.v.v), a.v.single)
        : a?.v instanceof Long
          ? long(num(a.v) < 0 ? -BigInt(a.v.v) : a.v.v)
          : Math.abs(num(a?.v)),
    sqrt: math(Math.sqrt),
    cbrt: math(Math.cbrt),
    fabs: math(Math.abs),
    floor: math(Math.floor),
    ceil: math(Math.ceil),
    trunc: math(Math.trunc),
    round: math((x) => Math.sign(x) * Math.round(Math.abs(x))),
    lround: ([a]) => long(Math.sign(num(a?.v)) * Math.round(Math.abs(num(a?.v)))),
    llround: ([a]) => long(Math.sign(num(a?.v)) * Math.round(Math.abs(num(a?.v)))),
    exp: math(Math.exp),
    log: math(Math.log),
    log2: math(Math.log2),
    log10: math(Math.log10),
    log1p: math(Math.log1p),
    sin: math(Math.sin),
    cos: math(Math.cos),
    tan: math(Math.tan),
    asin: math(Math.asin),
    acos: math(Math.acos),
    atan: math(Math.atan),
    erf: math(erf),
    erfc: math((x) => 1 - erf(x)),
    tanh: math(Math.tanh),
    atan2: ([a, b]) => real(Math.atan2(num(a?.v), num(b?.v))),
    hypot: ([a, b]) => real(Math.hypot(num(a?.v), num(b?.v))),
    pow: ([a, b]) => pow(a?.v, b?.v),
    fmod: ([a, b]) => real(num(a?.v) % num(b?.v)),
    fmax: ([a, b]) => real(Math.max(num(a?.v), num(b?.v))),
    fmin: ([a, b]) => real(Math.min(num(a?.v), num(b?.v))),
    isnan: ([a]) => Number.isNaN(num(a?.v)),
    isinf: ([a]) => Math.abs(num(a?.v)) === Infinity,
    gcd: ([a, b]) => same([a?.v, b?.v], gcd(whole(a?.v), whole(b?.v))),
    __gcd: ([a, b]) => same([a?.v, b?.v], gcd(whole(a?.v), whole(b?.v))),
    lcm: ([a, b]) => {
      const x = whole(a?.v);
      const y = whole(b?.v);
      return same([a?.v, b?.v], x === 0n || y === 0n ? 0n : (x / gcd(x, y)) * y);
    },
    __builtin_popcount: ([a]) => bits(num(a?.v) >>> 0),
    __builtin_popcountll: ([a]) =>
      BigInt.asUintN(64, whole(a?.v)).toString(2).replace(/0/g, "").length,
    popcount: ([a]) => BigInt.asUintN(64, whole(a?.v)).toString(2).replace(/0/g, "").length,
    __builtin_clz: ([a]) => Math.clz32(num(a?.v)),
    __builtin_ctz: ([a]) => 31 - Math.clz32(num(a?.v) & -num(a?.v)),
    __builtin_clzll: ([a]) => 64 - BigInt.asUintN(64, whole(a?.v)).toString(2).length,
    __builtin_ctzll: ([a]) => {
      let x = whole(a?.v);
      let n = 0;
      while (x && !(x & 1n)) {
        x >>= 1n;
        n += 1;
      }
      return n;
    },
    rand: () => random(),
    srand: ([a]) => {
      seed = num(a?.v) || 1;
      return undefined;
    },
    time: () => long(1_800_000_000),
    clock: () => long(0),

    to_string: ([a]) =>
      new Text(
        a?.v instanceof Real
          ? a.v.v.toFixed(6)
          : a?.v instanceof Long
            ? String(a.v.v)
            : String(num(a?.v)),
      ),
    stoi: ([a, , base]) => {
      const s = text(a?.v);
      const v = parseInt(s, base ? num(base.v) : 10);
      number(s, v, "stoi");
      if (Math.abs(v) > 2147483648) fail("stoi", "out_of_range");
      return v | 0;
    },
    atoi: ([a]) => parseInt(text(a?.v), 10) || 0,
    stol: ([a]) => {
      const s = text(a?.v);
      return long(BigInt(/[+-]?\d+/.exec(s)?.[0] ?? number(s, 0n, "stol")));
    },
    stoll: ([a]) => {
      const s = text(a?.v);
      return long(BigInt(/[+-]?\d+/.exec(s)?.[0] ?? number(s, 0n, "stoll")));
    },
    stoull: ([a]) => {
      const s = text(a?.v);
      return long(BigInt(/\d+/.exec(s)?.[0] ?? number(s, 0n, "stoull")), true);
    },
    stod: ([a]) => {
      const s = text(a?.v);
      const v = parseFloat(s);
      if (Number.isNaN(v)) fail("stod", "invalid_argument");
      return real(v);
    },
    stof: ([a]) => real(parseFloat(text(a?.v)), true),
    atof: ([a]) => real(parseFloat(text(a?.v)) || 0),
    isdigit: letter(/[0-9]/),
    isalpha: letter(/[A-Za-z]/),
    isalnum: letter(/[A-Za-z0-9]/),
    isspace: letter(/\s/),
    isupper: letter(/[A-Z]/),
    islower: letter(/[a-z]/),
    ispunct: letter(/[!-/:-@[-`{-~]/),
    tolower: ([a]) => {
      const c = num(a?.v);
      return c >= 65 && c <= 90 ? c + 32 : c;
    },
    toupper: ([a]) => {
      const c = num(a?.v);
      return c >= 97 && c <= 122 ? c - 32 : c;
    },
    strlen: ([a]) => size(text(cText(a?.v)).length),
    strcmp: ([a, b]) => {
      const x = text(cText(a?.v));
      const y = text(cText(b?.v));
      return x < y ? -1 : x > y ? 1 : 0;
    },
    strcpy: ([a, b]) => {
      store(a?.v, text(cText(b?.v)));
      return a?.v;
    },
    strncpy: ([a, b, n]) => {
      store(a?.v, text(cText(b?.v)).slice(0, num(n?.v)));
      return a?.v;
    },
    strchr: ([a, c]) => {
      const p = a?.v;
      const seq = p instanceof Seq ? p : p instanceof Pointer ? p.seq : null;
      const from = p instanceof Pointer ? p.i : 0;
      const at = text(cText(p)).indexOf(String.fromCharCode(num(c?.v)));
      return at < 0 || !seq ? null : new Pointer(null, seq, from + at);
    },
    strcat: ([a, b]) => {
      store(a?.v, text(cText(a?.v)) + text(cText(b?.v)));
      return a?.v;
    },
    memset: ([a, v, n]) => {
      const p = a?.v;
      const s = p instanceof Seq ? p : p instanceof Pointer ? p.seq : null;
      const zero = num(v?.v);
      const clean = (x: Seq) => {
        x.a = x.a.map((e) =>
          e instanceof Seq
            ? (clean(e), e)
            : x.as
              ? x.as(zero === -1 ? -1 : zero)
              : m.like(e ?? 0, zero),
        );
      };
      if (s) clean(s);
      void n;
      return p;
    },
    memcpy: ([a, b, n]) => {
      const to = a?.v instanceof Pointer ? a.v : new Pointer(null, a?.v as Seq);
      const from = b?.v instanceof Pointer ? b.v : new Pointer(null, b?.v as Seq);
      if (!to.seq || !from.seq) return fail("memcpy needs two arrays.");
      const one =
        from.seq.a[0] instanceof Ch
          ? 1
          : from.seq.a[0] instanceof Real || from.seq.a[0] instanceof Long
            ? 8
            : 4;
      const count = num(n?.v) / one;
      for (let i = 0; i < count; i++) to.seq.a[to.i + i] = m.copy(from.seq.a[from.i + i]);
      return to;
    },
    malloc: ([n]) => raw(num(n?.v), undefined),
    calloc: ([n, each]) => raw(num(n?.v) * num(each?.v), 0),
    realloc: ([p, n]) => {
      const old = p?.v instanceof Pointer ? p.v.seq : null;
      if (!old) return raw(num(n?.v), undefined);
      const one =
        old.a[0] instanceof Real || old.a[0] instanceof Long ? 8 : old.a[0] instanceof Ch ? 1 : 4;
      const count = Math.floor(num(n?.v) / one);
      const made = new Seq(
        Array.from({ length: count }, (_, i) => old.a[i]),
        "array",
      );
      made.as = old.as;
      return new Pointer(null, made, 0);
    },
    free: () => undefined,
    printf: (args) => {
      const s = format(
        text(args[0]?.v),
        args.slice(1).map((a) => (a.v instanceof Seq || a.v instanceof Pointer ? cText(a.v) : a.v)),
        (v) => print(v, m.out),
        false,
      );
      m.print(s);
      return s.length;
    },
    fprintf: (args) => {
      const s = format(
        text(args[1]?.v),
        args.slice(2).map((a) => a.v),
        (v) => print(v, m.out),
        false,
      );
      m.print(s, args[0]?.v as Stream);
      return s.length;
    },
    sprintf: (args) => {
      const s = format(
        text(args[1]?.v),
        args.slice(2).map((a) => a.v),
        (v) => print(v, m.out),
        false,
      );
      store(args[0]?.v, s);
      return s.length;
    },
    snprintf: (args) => {
      const s = format(
        text(args[2]?.v),
        args.slice(3).map((a) => a.v),
        (v) => print(v, m.out),
        false,
      );
      store(args[0]?.v, s.slice(0, num(args[1]?.v) - 1));
      return s.length;
    },
    puts: ([a]) => {
      m.print(`${text(cText(a?.v))}\n`);
      return 1;
    },
    putchar: ([a]) => {
      m.print(String.fromCharCode(num(a?.v)));
      return a?.v;
    },
    getchar: () => (m.in.at < m.in.text.length ? m.in.text.charCodeAt(m.in.at++) : -1),
    scanf: (args) => scanf(m.in, args),
    getline: ([from, into, stop]) => {
      getline(from?.v as Stream, into?.r as Ref, stop ? text(stop.v) : "\n");
      return from?.v;
    },
    perror: ([a]) => {
      m.print(`${text(a?.v)}: error\n`, m.err);
      return undefined;
    },
    exit: () => {
      throw new MiniRuntimeError("", m.line, "exit");
    },
    abort: () => fail("The program called abort()."),
    assert: ([a]) =>
      m.truthy(a?.v) ? undefined : fail("An assert failed: what it says isn't true here."),

    make_pair: ([a, b]) => m.pair(own(a), own(b)),
    make_tuple: (args) => new Seq(args.map(own), "tuple"),
    tie: (args) => {
      const o = new Seq([], "tuple");
      o.a = args.map((a) => a.v);
      (o as Seq & { refs?: (Ref | null)[] }).refs = args.map((a) => a.r);
      return o;
    },
    forward_as_tuple: (args) =>
      new Seq(
        args.map((a) => a.v),
        "tuple",
      ),
    get: ([a], targs) => {
      const i = targs[0]?.dims ?? 0;
      const v = a?.v;
      return v instanceof Seq ? v.a[i] : [...(v as Obj).f.values()][i]?.v;
    },
    make_unique: (args, targs) => {
      if (targs[0] && args.length === 1 && /\[\]/.test("")) return null;
      return shared(made(args, targs), true, targs[0]?.name ?? null);
    },
    make_shared: (args, targs) => shared(made(args, targs), false, targs[0]?.name ?? null),
    make_optional: ([a]) => own(a),
    forward: ([a]) => a?.v,
    ref: ([a]) => a?.v,
    cref: ([a]) => a?.v,
    exchange: ([a, b]) => {
      const old = a?.v;
      if (a?.r) a.r.v = a.r.as ? a.r.as(b?.v) : m.like(old, b?.v);
      return old;
    },
    typeid: ([a]) => {
      const o = new Obj({ name: "type_info" });
      o.f.set("$of", new Cell(a?.v));
      return o;
    },
    setw: ([n]) =>
      manipulator("setw", (to) => {
        to.width = num(n?.v);
      }),
    setprecision: ([n]) =>
      manipulator("setprecision", (to) => {
        to.precision = num(n?.v);
      }),
    setfill: ([c]) =>
      manipulator("setfill", (to) => {
        to.fill = String.fromCharCode(num(c?.v));
      }),
    hash: () =>
      new Fn("hash", ([v]) =>
        long(BigInt.asUintN(64, BigInt(m.hash(v instanceof Text ? v.s : v))), true),
      ),
    sleep_for: () => undefined,
    get_id: () => 1,
    bind: ([fn]) => fn?.v,
    async: ([a, ...rest]) => {
      const o = new Obj({ name: "future" });
      const isPolicy = a?.v === "async";
      const [fn, args] = isPolicy ? [rest[0], rest.slice(1)] : [a, rest];
      o.f.set("$value", new Cell(m.callValue(fn?.v, args)));
      return o;
    },
    addressof: ([a]) => new Pointer(a?.r ?? null),
    has_single_bit: ([a]) => {
      const x = whole(a?.v);
      return x > 0n && (x & (x - 1n)) === 0n;
    },
    midpoint: ([a, b]) => Math.trunc((num(a?.v) + num(b?.v)) / 2),
  };
  for (const [name, fn] of Object.entries(MANIPULATORS)) (void name, void fn);
  const own = (a: Arg | undefined): Value => {
    const v = a?.r ? m.copy(a.v) : a?.v;
    return typeof v === "string" ? v : v;
  };
  const cText = (v: Value): Value =>
    v instanceof Pointer && v.seq ? chars(new Seq(v.seq.a.slice(v.i), "array")) : v;
  const store = (to: Value, s: string) => {
    const p = to instanceof Pointer ? to : new Pointer(null, to as Seq);
    if (!p.seq) return fail("There is no array to write into here.");
    const { seq, i } = p;
    [...s, "\0"].forEach((c, k) => (seq.a[i + k] = ch(c.charCodeAt(0))));
    return undefined;
  };

  /* ------------------------------------------------------------------------- Methods */

  const pushTo = (s: Seq, a: Arg | undefined) => {
    const v = a?.r ? own(a) : m.settle(a?.v);
    return s.as ? s.as(v) : v;
  };
  const position = (v: Value): number =>
    v instanceof Iter ? v.i : v instanceof Pointer ? v.i : num(v);
  const need = (s: Seq, name: string) => {
    if (s.a.length === 0)
      fail(
        `${name}() on an empty ${s.kind === "heap" ? "priority_queue" : s.kind}: there is nothing in it.`,
      );
  };
  const build = (s: Seq, args: Arg[]): Value => {
    const type = (s as Seq & { type?: TypeNode }).type;
    if (args.length === 1 && !(type && type.args[0] && m.classes.has(type.args[0].name)))
      return pushTo(s, args[0]);
    const inner = type?.args[0];
    if (inner) {
      const cls = m.classes.get(inner.name);
      if (cls && inner.ptr === 0)
        return args.length === 1 && args[0]?.v instanceof Obj && args[0].v.cls === cls
          ? pushTo(s, args[0])
          : m.construct(cls, args);
      if (inner.name === "tuple") return new Seq(args.map(own), "tuple");
      if (inner.name !== "pair") return library.make(inner, args, false);
    }
    const sample = s.empty?.();
    if (sample instanceof Obj) {
      if (sample.cls instanceof Cls) return m.construct(sample.cls, args);
      const refs = [...sample.f.values()];
      refs.forEach((r, i) => {
        const v = own(args[i]);
        r.v = r.as ? r.as(v) : v;
      });
      return sample;
    }
    if (sample instanceof Seq && sample.kind === "tuple") return new Seq(args.map(own), "tuple");
    return m.pair(own(args[0]), own(args[1]));
  };
  const seqMethod = (s: Seq, name: string, args: Arg[], target: Arg): Value | Ref => {
    const [a, b] = args;
    switch (name) {
      case "push_back":
      case "push":
        if (s.kind === "heap") {
          s.a.push(pushTo(s, a));
          rise(s.a, beforeOf(s), s.a.length - 1);
        } else s.a.push(pushTo(s, a));
        return undefined;
      case "emplace_back":
      case "emplace":
        if (name === "emplace" && a?.v instanceof Iter) {
          s.a.splice(a.v.i, 0, build(s, args.slice(1)));
          return new Iter(s, a.v.i);
        }
        s.a.push(build(s, args));
        if (s.kind === "heap") rise(s.a, beforeOf(s), s.a.length - 1);
        return s.kind === "heap" ? undefined : new ElementRef(s, s.a.length - 1);
      case "push_front":
        s.a.unshift(pushTo(s, a));
        return undefined;
      case "emplace_front":
        s.a.unshift(build(s, args));
        return undefined;
      case "pop_back":
        need(s, name);
        if (m.destroys) m.destroy(s.a.at(-1));
        s.a.pop();
        return undefined;
      case "pop_front":
        need(s, name);
        s.a.shift();
        return undefined;
      case "pop":
        need(s, name);
        if (s.kind === "heap") heapPop(s);
        else if (s.kind === "queue") s.a.shift();
        else s.a.pop();
        return undefined;
      case "top":
        need(s, name);
        return new ElementRef(s, s.kind === "heap" ? 0 : s.a.length - 1);
      case "front":
        need(s, name);
        return new ElementRef(s, 0);
      case "back":
        need(s, name);
        return new ElementRef(s, s.a.length - 1);
      case "at": {
        const i = num(a?.v);
        if (i < 0 || i >= s.a.length)
          return fail(
            `vector::_M_range_check: __n (which is ${String(i)}) >= this->size() (which is ${String(s.a.length)})`,
            "out_of_range",
          );
        return new ElementRef(s, i);
      }
      case "size":
      case "max_size":
        return size(s.a.length);
      case "capacity": {
        const seen = s as Seq & { room?: number };
        let room = seen.room ?? 0;
        if (s.a.length > room) room = room === 0 ? s.a.length : Math.max(room * 2, s.a.length);
        // Grown one push at a time, it doubles: 1, 2, 4, 8…
        if (seen.room === undefined && s.a.length > 0)
          room =
            (s as Seq & { sized?: number }).sized === s.a.length
              ? s.a.length
              : 2 ** Math.ceil(Math.log2(s.a.length));
        seen.room = room;
        return size(room);
      }
      case "empty":
        return s.a.length === 0;
      case "clear":
        if (m.destroys) m.destroy(new Seq(s.a, s.kind));
        s.a = [];
        return undefined;
      case "begin":
      case "cbegin":
        return new Iter(s, 0);
      case "end":
      case "cend":
        return new Iter(s, s.a.length);
      case "rbegin":
        return new Iter(s, 0, true);
      case "rend":
        return new Iter(s, s.a.length, true);
      case "data":
        return new Pointer(null, s, 0);
      case "resize": {
        const n = num(a?.v);
        while (s.a.length > n) s.a.pop();
        while (s.a.length < n) s.a.push(b ? pushTo(s, b) : s.empty ? s.empty() : 0);
        return undefined;
      }
      case "reserve":
        (s as Seq & { room?: number }).room = Math.max(
          (s as Seq & { room?: number }).room ?? 0,
          num(a?.v),
        );
        return undefined;
      case "shrink_to_fit":
        (s as Seq & { room?: number }).room = s.a.length;
        return undefined;
      case "assign":
        if (a?.v instanceof Iter || a?.v instanceof Pointer)
          s.a = range(a.v, b?.v).items.map((v) => m.copy(v));
        else s.a = Array.from({ length: num(a?.v) }, () => pushTo(s, b));
        return undefined;
      case "insert": {
        const i = position(a?.v);
        if (args.length === 3 && (args[1]?.v instanceof Iter || args[1]?.v instanceof Pointer))
          s.a.splice(i, 0, ...range(args[1].v, args[2]?.v).items.map((v) => m.copy(v)));
        else if (args.length === 3)
          s.a.splice(i, 0, ...Array.from({ length: num(b?.v) }, () => pushTo(s, args[2])));
        else if (b?.v instanceof Seq && b.v.kind === "vector" && !b.r && !(s.a[0] instanceof Seq))
          s.a.splice(i, 0, ...b.v.a);
        else s.a.splice(i, 0, pushTo(s, b));
        return new Iter(s, i);
      }
      case "erase": {
        const i = position(a?.v);
        const j = b ? position(b.v) : i + 1;
        if (i >= s.a.length && !b) return fail("erase() at end(): there is no element there.");
        s.a.splice(i, j - i);
        return new Iter(s, i);
      }
      case "remove":
        s.a = s.a.filter((v) => !m.equal(v, a?.v));
        return undefined;
      case "remove_if":
        s.a = s.a.filter((v) => !yes(a?.v, v));
        return undefined;
      case "reverse":
        s.a.reverse();
        return undefined;
      case "sort":
        s.a.sort(natural(a?.v));
        return undefined;
      case "unique":
        s.a = s.a.filter((v, i) => i === 0 || !m.equal(s.a[i - 1], v));
        return undefined;
      case "merge": {
        const other = a?.v as Seq;
        s.a = [...s.a, ...other.a].sort((x, y) => m.compare(x, y));
        other.a = [];
        return undefined;
      }
      case "splice": {
        const other = b?.v as Seq;
        const from = args[2] ? position(args[2].v) : 0;
        const many = !args[2] ? other.a.length : args[3] ? position(args[3].v) - from : 1;
        const nodes = nodesOf(other).slice(from, from + many);
        // Before itself: nothing moves.
        const at = a?.v instanceof Iter ? a.v.i : 0;
        if (other === s && at >= from && at < from + many) return undefined;
        const taken = other.a.splice(from, many);
        const to = other === s && at > from ? at - many : at;
        s.a.splice(to, 0, ...taken);
        nodesOf(s).splice(to, many, ...nodes);
        return undefined;
      }
      case "swap": {
        const other = a?.v as Seq;
        [s.a, other.a] = [other.a, s.a];
        return undefined;
      }
      case "fill":
        s.a = s.a.map(() => pushTo(s, a));
        return undefined;
      case "set":
        if (a) s.a[num(a.v)] = b ? m.truthy(b.v) : true;
        else s.a.fill(true);
        return target.v;
      case "reset":
        if (a) s.a[num(a.v)] = false;
        else s.a.fill(false);
        return target.v;
      case "flip":
        if (a) s.a[num(a.v)] = !s.a[num(a.v)];
        else s.a = s.a.map((v) => !v);
        return target.v;
      case "test":
        return Boolean(s.a[num(a?.v)]);
      case "count":
        return size(s.a.filter(Boolean).length);
      case "any":
        return s.a.some(Boolean);
      case "none":
        return !s.a.some(Boolean);
      case "all":
        return s.a.every(Boolean);
      case "to_string":
        return new Text(
          [...s.a]
            .reverse()
            .map((v) => (v ? "1" : "0"))
            .join(""),
        );
      case "to_ulong":
      case "to_ullong":
        return long(
          s.a.reduce<bigint>((n, v, i) => (v ? n + (1n << BigInt(i)) : n), 0n),
          true,
        );
      default:
        return fail(`A ${s.kind === "heap" ? "priority_queue" : s.kind} has no “${name}”.`);
    }
  };
  const dictMethod = (d: Dict, name: string, args: Arg[]): Value | Ref => {
    const [a, b] = args;
    const order = () => (d.sorted ? null : m.entries(d));
    const iter = (e: Entry | null) => {
      const list = order();
      const all = list ?? d.list;
      return new Iter(d, e ? all.indexOf(e) : all.length, false, list);
    };
    switch (name) {
      case "size":
        return size(m.sizeOf(d));
      case "empty":
        return m.sizeOf(d) === 0;
      case "clear":
        m.clear(d);
        return undefined;
      case "count":
        return size(d.sorted ? m.place(d, a?.v, true) - m.place(d, a?.v) : m.find(d, a?.v) ? 1 : 0);
      case "contains":
        return m.find(d, a?.v) !== null;
      case "find":
        return iter(m.find(d, a?.v));
      case "at": {
        const e = m.find(d, a?.v);
        if (!e) return fail("map::at", "out_of_range");
        return entryRef(e, d);
      }
      case "begin":
      case "cbegin":
        return new Iter(d, 0, false, order());
      case "end":
      case "cend":
        return iter(null);
      case "rbegin":
        return new Iter(d, 0, true);
      case "rend":
        return new Iter(d, m.sizeOf(d), true);
      case "insert":
      case "emplace":
      case "try_emplace":
      case "insert_or_assign":
      case "emplace_hint": {
        if (a?.v instanceof Iter && b?.v instanceof Iter && name === "insert") {
          for (const v of range(a.v, b.v).items) insertOne(d, v);
          return undefined;
        }
        if (
          a?.v instanceof Seq &&
          !a.r &&
          a.v.kind === "vector" &&
          name === "insert" &&
          !(d.isSet && d.keyAs && d.empty instanceof Seq)
        ) {
          const { v } = a;
          if (d.isSet && d.wide)
            return v.a[0] instanceof Seq && v.a[0].raw
              ? (v.a.forEach((x) => m.add(d, x, true)), undefined)
              : added(m.add(d, v, true));
          if (!d.isSet && v.a.length === 2 && !(v.a[0] instanceof Seq) && !(v.a[0] instanceof Obj))
            return added(m.add(d, v.a[0], v.a[1]));
          if (
            d.isSet &&
            v.a.length &&
            !(sampleKey(d) instanceof Seq) &&
            !(sampleKey(d) instanceof Obj)
          ) {
            for (const x of v.a) insertOne(d, x);
            return undefined;
          }
          if (d.isSet) return added(m.add(d, reshape(d, v), true));
          for (const x of v.a) insertOne(d, x);
          return undefined;
        }
        if (b) {
          if (d.isSet)
            return added(
              m.add(
                d,
                sampleKey(d) instanceof Seq
                  ? new Seq(args.map(own), "tuple")
                  : m.pair(own(a), own(b)),
                true,
              ),
            );
          return added(m.add(d, own(a), own(b), name === "insert_or_assign"));
        }
        return added(insertOne(d, own(a)));
      }
      case "erase": {
        if (a?.v instanceof Iter) {
          const list = a.v.order ?? [...m.entries(d)];
          const from = a.v.i;
          const to = b?.v instanceof Iter ? b.v.i : from + 1;
          if (from >= list.length && !b)
            return fail("erase() at end(): there is no element there.");
          for (const e of list.slice(from, to)) {
            if (d.sorted) d.list.splice(d.list.indexOf(e), 1);
            else d.keys.delete(m.key(e.k));
          }
          return new Iter(
            d,
            from,
            false,
            d.sorted ? null : list.filter((_, i) => i < from || i >= to),
          );
        }
        const gone = m.remove(d, a?.v);
        if (m.destroys) for (const e of gone) m.destroy(e.v);
        return size(gone.length);
      }
      case "lower_bound":
        return new Iter(d, m.place(d, a?.v));
      case "upper_bound":
        return new Iter(d, m.place(d, a?.v, true));
      case "equal_range":
        return m.pair(new Iter(d, m.place(d, a?.v)), new Iter(d, m.place(d, a?.v, true)));
      case "swap": {
        const other = a?.v as Dict;
        [d.list, other.list] = [other.list, d.list];
        const mine = [...d.keys];
        d.keys.clear();
        for (const [k, e] of other.keys) d.keys.set(k, e);
        other.keys.clear();
        for (const [k, e] of mine) other.keys.set(k, e);
        return undefined;
      }
      case "reserve":
      case "rehash":
      case "max_load_factor":
        return undefined;
      case "bucket_count":
        return size(Math.max(1, m.sizeOf(d) * 2 + 1));
      case "load_factor":
        return real(0.5, true);
      default:
        return fail(`A ${d.kind} has no “${name}”.`);
    }
    function added({ e, made }: { e: Entry; made: boolean }): Value {
      return d.kind.startsWith("multi") ? iter(e) : m.pair(iter(e), made);
    }
  };
  const sampleKey = (d: Dict): Value => m.entries(d)[0]?.k;
  const reshape = (d: Dict, v: Seq): Value => {
    const k = sampleKey(d);
    return k instanceof Obj ? m.pair(v.a[0], v.a[1]) : v;
  };
  const insertOne = (d: Dict, v: Value) => {
    if (d.isSet && d.wide) return m.add(d, v, true);
    if (d.isSet)
      return m.add(
        d,
        v instanceof Seq && v.kind === "vector" && sampleKey(d) instanceof Obj ? reshape(d, v) : v,
        true,
      );
    const [k, value] =
      v instanceof Seq ? v.a : v instanceof Obj ? [...v.f.values()].map((r) => r.v) : [];
    return m.add(d, m.copy(k), m.copy(value));
  };
  const entryRef = (e: Entry, d: Dict): Ref => ({
    get v() {
      return e.v;
    },
    set v(value: Value) {
      e.v = value;
    },
    as: d.as,
  });
  const NPOS = long(2n ** 64n - 1n, true);
  const textMethod = (t: Text, name: string, args: Arg[]): Value | Ref => {
    const [a, b] = args;
    const found = (i: number) => (i < 0 ? NPOS : size(i));
    const from = (v: Arg | undefined, or: number) =>
      v ? (v.v === NPOS || num(v.v) > 1e15 ? t.s.length : num(v.v)) : or;
    switch (name) {
      case "size":
      case "length":
        return size(t.s.length);
      case "empty":
        return t.s === "";
      case "clear":
        t.s = "";
        return undefined;
      case "push_back":
        t.s += String.fromCharCode(num(a?.v));
        return undefined;
      case "pop_back":
        if (!t.s) fail("pop_back() on an empty string.");
        t.s = t.s.slice(0, -1);
        return undefined;
      case "append":
        t.s += b
          ? typeof a?.v === "number"
            ? String.fromCharCode(num(b.v)).repeat(num(a.v))
            : text(a?.v).slice(0, num(b.v))
          : text(a?.v);
        return t;
      case "substr": {
        const i = from(a, 0);
        if (i > t.s.length)
          return fail(
            `basic_string::substr: __pos (which is ${String(i)}) > this->size() (which is ${String(t.s.length)})`,
            "out_of_range",
          );
        return new Text(t.s.slice(i, b ? i + from(b, 0) : undefined));
      }
      case "find":
        return found(t.s.indexOf(text(a?.v), from(b, 0)));
      case "rfind":
        return found(b ? t.s.lastIndexOf(text(a?.v), from(b, 0)) : t.s.lastIndexOf(text(a?.v)));
      case "find_first_of":
        return found([...t.s].findIndex((c, i) => i >= from(b, 0) && text(a?.v).includes(c)));
      case "find_first_not_of":
        return found([...t.s].findIndex((c, i) => i >= from(b, 0) && !text(a?.v).includes(c)));
      case "find_last_of":
        return found([...t.s].findLastIndex((c) => text(a?.v).includes(c)));
      case "find_last_not_of":
        return found([...t.s].findLastIndex((c) => !text(a?.v).includes(c)));
      case "at": {
        const i = num(a?.v);
        if (i < 0 || i >= t.s.length)
          return fail(
            `basic_string::at: __n (which is ${String(i)}) >= this->size() (which is ${String(t.s.length)})`,
            "out_of_range",
          );
        return new CharRef(t, i);
      }
      case "front":
        return new CharRef(t, 0);
      case "back":
        return new CharRef(t, t.s.length - 1);
      case "begin":
      case "cbegin":
        return new Iter(t, 0);
      case "end":
      case "cend":
        return new Iter(t, t.s.length);
      case "rbegin":
        return new Iter(t, 0, true);
      case "rend":
        return new Iter(t, t.s.length, true);
      case "insert": {
        const i = position(a?.v);
        const s =
          args.length === 3 ? String.fromCharCode(num(args[2]?.v)).repeat(num(b?.v)) : text(b?.v);
        t.s = t.s.slice(0, i) + s + t.s.slice(i);
        return a?.v instanceof Iter ? new Iter(t, i) : t;
      }
      case "erase": {
        const i = a ? position(a.v) : 0;
        const j = b
          ? b.v instanceof Iter
            ? b.v.i
            : i + from(b, 0)
          : a?.v instanceof Iter
            ? i + 1
            : t.s.length;
        t.s = t.s.slice(0, i) + t.s.slice(j);
        return a?.v instanceof Iter ? new Iter(t, i) : t;
      }
      case "replace": {
        const i = num(a?.v);
        t.s = t.s.slice(0, i) + text(args[2]?.v) + t.s.slice(i + num(b?.v));
        return t;
      }
      case "resize": {
        const n = num(a?.v);
        t.s =
          t.s.length > n
            ? t.s.slice(0, n)
            : t.s.padEnd(n, b ? String.fromCharCode(num(b.v)) : "\0");
        return undefined;
      }
      case "compare": {
        const s = text(a?.v);
        return t.s < s ? -1 : t.s > s ? 1 : 0;
      }
      case "c_str":
      case "data":
        return t.s;
      case "starts_with":
        return t.s.startsWith(text(a?.v));
      case "ends_with":
        return t.s.endsWith(text(a?.v));
      case "contains":
        return t.s.includes(text(a?.v));
      case "assign":
        t.s =
          b && typeof a?.v === "number" ? String.fromCharCode(num(b.v)).repeat(a.v) : text(a?.v);
        return t;
      case "swap": {
        const other = a?.v as Text;
        [t.s, other.s] = [other.s, t.s];
        return undefined;
      }
      case "reserve":
      case "shrink_to_fit":
        return undefined;
      case "capacity":
        return size(Math.max(15, t.s.length));
      default:
        return fail(`A string has no “${name}”.`);
    }
  };
  const streamMethod = (s: Stream, name: string, args: Arg[]): Value => {
    const [a] = args;
    switch (name) {
      case "<<":
        if (a?.v instanceof Fn && manipulators.has(a.v)) call(a.v, s);
        else if (a?.v instanceof Fn && /^set(w|precision|fill)$/.test(a.v.name)) call(a.v, s);
        else put(s, print(a?.v, s));
        return s;
      case ">>":
        if (a?.v instanceof Fn) return s;
        if (a?.r) read(s, a.r);
        return s;
      case "str":
        if (a) {
          s.text = text(a.v);
          s.at = 0;
          s.failed = false;
          return undefined;
        }
        return new Text(s.text);
      case "ignore": {
        const stop = args[1] ? String.fromCharCode(num(args[1].v)) : null;
        const to = stop ? s.text.indexOf(stop, s.at) : s.at;
        s.at = to < 0 ? s.text.length : to + 1;
        return s;
      }
      case "get":
        return s.at < s.text.length ? ch(s.text.charCodeAt(s.at++)) : ((s.failed = true), -1);
      case "peek":
        return s.at < s.text.length ? s.text.charCodeAt(s.at) : -1;
      case "fail":
      case "bad":
        return s.failed;
      case "eof":
        return s.at >= s.text.length;
      case "good":
        return !s.failed;
      case "clear":
        s.failed = false;
        return undefined;
      case "precision":
        s.precision = num(a?.v);
        return undefined;
      case "write":
      case "put":
        m.print(text(a?.v), s);
        return s;
      case "flush":
      case "tie":
      case "sync_with_stdio":
      case "close":
        return undefined;
      case "is_open":
        return true;
      default:
        return fail(`A stream has no “${name}”.`);
    }
  };

  /** What a smart pointer, an optional, a mutex or a thread answers. */
  const method = (target: Arg, name: string, args: Arg[]): Value => {
    const { v } = target;
    const [a] = args;
    if (v instanceof Stream) return streamMethod(v, name, args);
    if (v instanceof Seq) return seqMethod(v, name, args, target) as Value;
    if (v instanceof Text) return textMethod(v, name, args) as Value;
    if (v instanceof Dict) return dictMethod(v, name, args) as Value;
    if (typeof v === "string") return textMethod(new Text(v), name, args) as Value;
    if (
      v instanceof Pointer ||
      (v === null && /^(reset|get|use_count|has_value|lock|expired)$/.test(name))
    ) {
      const p = v instanceof Pointer ? v : null;
      switch (name) {
        case "get":
          return p ? new Pointer(p.to, p.seq, p.i, p.seen) : null;
        case "use_count":
          return long(p?.owners?.n ?? 0);
        case "unique":
          return p?.owners?.n === 1;
        case "reset":
          if (target.r) {
            target.r.v =
              a?.v instanceof Pointer
                ? new Pointer(a.v.to, a.v.seq, a.v.i, a.v.seen, {
                    n: 1,
                    weak: 0,
                    unique: p?.owners?.unique ?? true,
                  })
                : null;
            if (p) m.destroy(p);
          }
          return undefined;
        case "release":
          if (target.r) target.r.v = null;
          return p ? new Pointer(p.to, p.seq, p.i, p.seen) : null;
        case "lock":
          if (!p?.owners || p.owners.n === 0) return null;
          p.owners.n += 1;
          return new Pointer(p.to, p.seq, p.i, p.seen, p.owners);
        case "expired":
          return !p?.owners || p.owners.n === 0;
        case "swap": {
          const other = a?.r;
          if (other && target.r) swapRefs(target.r, other);
          return undefined;
        }
        default:
      }
    }
    if (v instanceof Iter)
      return fail(`An iterator has no “${name}”: write -> to reach the element.`);
    if (v instanceof Obj) {
      const { cls } = v;
      if (cls.name === "type_info") {
        const of = v.f.get("$of")?.v;
        if (name === "name")
          return of instanceof Obj
            ? `${String(of.cls.name.length)}${of.cls.name}`
            : of instanceof Real
              ? of.single
                ? "f"
                : "d"
              : of instanceof Long
                ? of.unsigned
                  ? "m"
                  : "l"
                : of instanceof Ch
                  ? "c"
                  : typeof of === "boolean"
                    ? "b"
                    : "i";
      }
      if (cls.name === "future") return name === "get" ? v.f.get("$value")?.v : undefined;
      if (cls.name === "thread") {
        if (name === "join" || name === "detach") {
          v.f.set("$open", new Cell(false));
          return undefined;
        }
        if (name === "joinable") return v.f.get("$open")?.v !== false;
        return 1;
      }
      if (cls.name === "duration" || cls.name === "time") return long(0);
      if (/^(mutex|lock|condition)$/.test(cls.name))
        return name === "try_lock" || name === "owns_lock"
          ? true
          : name === "wait"
            ? undefined
            : undefined;
      if (name === "count") return long(0);
    }
    // atomic<int> is kept as a plain number.
    if (m.numeric(v) || v === undefined) {
      const r = target.r;
      const set = (next: Value) => {
        if (r) r.v = r.as ? r.as(next) : m.like(v ?? 0, next);
        return v;
      };
      switch (name) {
        case "load":
          return v;
        case "store":
          set(a?.v);
          return undefined;
        case "exchange":
          return set(a?.v);
        case "fetch_add":
          return set(m.binary("+", v ?? 0, a?.v));
        case "fetch_sub":
          return set(m.binary("-", v ?? 0, a?.v));
        case "compare_exchange_strong":
        case "compare_exchange_weak":
          if (m.equal(v, a?.v)) {
            set(args[1]?.v);
            return true;
          }
          if (a?.r) a.r.v = v;
          return false;
        case "is_lock_free":
          return true;
        case "value":
          return v;
        case "has_value":
          return true;
        case "value_or":
          return v;
        case "count":
          return v;
        default:
      }
    }
    if (name === "has_value") return v !== null;
    if (name === "value")
      return v === null
        ? fail("bad optional access", "bad_optional_access")
        : ((target.r as unknown as Value) ?? v);
    if (name === "value_or") return v ?? a?.v;
    if (name === "reset" && target.r) {
      target.r.v = null;
      return undefined;
    }
    return fail(`This value has no “${name}”.`);
  };

  /* -------------------------------------------------------------------------- Making */

  const make = (type: TypeNode, args: Arg[], braces: boolean): Value => {
    const { name } = type;
    const [a, b] = args;
    switch (name) {
      case "string":
        if (!a) return new Text("");
        if (b && typeof a.v !== "string" && !(a.v instanceof Text) && m.numeric(a.v))
          return new Text(String.fromCharCode(num(b.v)).repeat(num(a.v)));
        if (a.v instanceof Iter || (a.v instanceof Pointer && b?.v instanceof Pointer))
          return new Text(
            range(a.v, b?.v)
              .items.map((c) => String.fromCharCode(num(c)))
              .join(""),
          );
        if (b && args[2]) return new Text(text(a.v).slice(num(b.v), num(b.v) + num(args[2].v)));
        if (a.v instanceof Seq && a.v.kind === "vector")
          return new Text(a.v.a.map((c) => String.fromCharCode(num(c))).join(""));
        return new Text(text(a.v));
      case "vector":
      case "deque":
      case "list":
      case "stack":
      case "queue":
      case "forward_list": {
        const out = m.maker(type)() as Seq;
        (out as Seq & { type?: TypeNode }).type = type;
        if (a?.v instanceof Iter || (a?.v instanceof Pointer && b))
          out.a = range(a.v, b?.v).items.map((v) => m.copy(v));
        else if (a?.v instanceof Seq) out.a = a.r ? (m.copy(a.v) as Seq).a : a.v.a;
        else if (a) {
          const count = num(a.v);
          if (count > 20_000_000) return fail("This vector is too large for the memory here.");
          out.a = Array.from({ length: count }, () =>
            b ? pushTo(out, { v: b.v, r: b.r ?? new Cell(b.v) }) : out.empty ? out.empty() : 0,
          );
          (out as Seq & { sized?: number }).sized = count;
        }
        return out;
      }
      case "priority_queue": {
        const out = m.maker(type)() as Seq;
        (out as Seq & { type?: TypeNode }).type = type;
        if (a?.v instanceof Fn || (a?.v instanceof Obj && !out.before)) {
          const judge = a.v;
          out.before = (x, y) => yes(judge, y, x);
        } else if (a?.v instanceof Iter)
          for (const v of range(a.v, b?.v).items)
            seqMethod(out, "push", [{ v, r: null }], { v: out, r: null });
        else if (a?.v instanceof Seq)
          for (const v of a.v.a) seqMethod(out, "push", [{ v, r: null }], { v: out, r: null });
        return out;
      }
      case "map":
      case "multimap":
      case "unordered_map":
      case "set":
      case "multiset":
      case "unordered_set": {
        const out = m.maker(type)() as Dict;
        if (a?.v instanceof Fn) out.compare = m.byLess(a.v);
        else if (a?.v instanceof Dict) return a.r ? m.copy(a.v) : a.v;
        else if (a?.v instanceof Iter || a?.v instanceof Pointer)
          for (const v of range(a.v, b?.v).items) insertOne(out, m.copy(v));
        return out;
      }
      case "pair": {
        const out = m.maker(type)() as Obj;
        const refs = [...out.f.values()];
        args.forEach((x, i) => {
          const r = refs[i];
          if (r) r.v = r.as ? r.as(own(x)) : own(x);
        });
        return out;
      }
      case "tuple":
        return new Seq(
          args.map((x, i) => (type.args[i] ? m.convert(type.args[i])(own(x)) : own(x))),
          "tuple",
        );
      case "bitset": {
        const out = m.maker(type)() as Seq;
        if (a) {
          const s = textOf(a.v);
          let x = s === null ? whole(a.v) : BigInt(`0b${s || "0"}`);
          for (let i = 0; i < out.a.length; i++) {
            out.a[i] = Boolean(x & 1n);
            x >>= 1n;
          }
        }
        return out;
      }
      case "unique_ptr":
      case "shared_ptr": {
        m.destroys = true;
        if (!(a?.v instanceof Pointer)) return null;
        if (a.v.owners) return a.r ? m.copy(a.v) : a.v;
        return new Pointer(a.v.to, a.v.seq, a.v.i, type.args[0]?.name ?? a.v.seen, {
          n: 1,
          weak: 0,
          unique: name === "unique_ptr",
        });
      }
      case "weak_ptr":
        return a?.v ?? null;
      case "optional":
        return a ? own(a) : null;
      case "function":
        return a?.v ?? null;
      case "stringstream":
      case "istringstream":
      case "ostringstream": {
        const s = new Stream("string");
        if (a) s.text = text(a.v);
        return s;
      }
      case "ostream_iterator": {
        const o = new Obj({ name: "inserter" });
        o.f.set("$stream", new Cell(a?.v));
        o.f.set("$between", new Cell(b?.v));
        return o;
      }
      case "thread": {
        const o = new Obj({ name: "thread" });
        if (a) {
          m.callValue(
            a.v,
            args.slice(1).map((x) => ({ v: x.v, r: x.r })),
          );
          o.f.set("$open", new Cell(true));
        }
        return o;
      }
      case "mutex":
      case "recursive_mutex":
      case "shared_mutex":
        return new Obj({ name: "mutex" });
      case "lock_guard":
      case "unique_lock":
      case "scoped_lock":
      case "shared_lock":
        return new Obj({ name: "lock" });
      case "condition_variable":
        return new Obj({ name: "condition" });
      case "atomic":
      case "atomic_int":
        return a ? m.convert(type.args[0] ?? { ...type, name: "int" })(a.v) : 0;
      case "greater":
        return new Fn("greater", ([x, y]) => m.compare(x, y) > 0);
      case "less":
        return new Fn("less", ([x, y]) => m.compare(x, y) < 0);
      case "hash":
        return FUNCTIONS["hash"]?.([], []);
      case "milliseconds":
      case "seconds":
      case "microseconds":
        return new Obj({ name: "duration" });
      case "random_device":
      case "mt19937":
        return new Fn("random", () => long(random(), true));
      case "uniform_int_distribution": {
        const low = num(a?.v);
        const high = num(b?.v);
        return new Fn("pick", () => low + (random() % (high - low + 1)));
      }
      default:
        if (args.length === 1) return m.convert(type)(a?.v);
        if (args.length === 0 && !braces) return new Obj({ name });
        return fail(`“${name}” isn't known to this engine.`);
    }
  };

  /* ------------------------------------------------------------------------ Constants */

  const CONSTANTS: Record<string, Value> = {
    cout: m.out,
    cerr: m.err,
    clog: m.err,
    cin: m.in,
    stdin: m.in,
    stdout: m.out,
    stderr: m.err,
    ...MANIPULATORS,
    INT_MAX: 2147483647,
    INT_MIN: -2147483648,
    INT32_MAX: 2147483647,
    INT32_MIN: -2147483648,
    UINT_MAX: long(4294967295, true, 32),
    LLONG_MAX: long(2n ** 63n - 1n),
    LLONG_MIN: long(-(2n ** 63n)),
    LONG_MAX: long(2n ** 63n - 1n),
    LONG_MIN: long(-(2n ** 63n)),
    INT64_MAX: long(2n ** 63n - 1n),
    INT64_MIN: long(-(2n ** 63n)),
    ULLONG_MAX: NPOS,
    SIZE_MAX: NPOS,
    CHAR_BIT: 8,
    CHAR_MAX: 127,
    DBL_MAX: real(Number.MAX_VALUE),
    DBL_MIN: real(2.2250738585072014e-308),
    DBL_EPSILON: real(Number.EPSILON),
    FLT_MAX: real(3.4028234663852886e38, true),
    M_PI: real(Math.PI),
    M_E: real(Math.E),
    INFINITY: real(Infinity, true),
    NAN: real(NaN, true),
    EOF: -1,
    RAND_MAX: 2147483647,
    EXIT_SUCCESS: 0,
    EXIT_FAILURE: 1,
    nullopt: null,
    memory_order_relaxed: 0,
    memory_order_acquire: 2,
    memory_order_release: 3,
    memory_order_acq_rel: 4,
    memory_order_seq_cst: 5,
  };
  const limit = (type: string, which: string): Value | undefined => {
    const real_ = type === "double" || type === "float";
    const single = type === "float";
    if (which === "infinity") return real(Infinity, single);
    if (which === "epsilon") return real(single ? 1.1920929e-7 : Number.EPSILON, single);
    if (which === "quiet_NaN") return real(NaN, single);
    if (real_)
      return which === "max"
        ? real(single ? 3.4028234663852886e38 : Number.MAX_VALUE, single)
        : which === "lowest"
          ? real(-(single ? 3.4028234663852886e38 : Number.MAX_VALUE), single)
          : real(single ? 1.17549435e-38 : 2.2250738585072014e-308, single);
    if (which !== "max" && which !== "min" && which !== "lowest") return undefined;
    const max = which === "max";
    switch (type) {
      case "int64_t":
        return long(max ? 2n ** 63n - 1n : -(2n ** 63n));
      case "uint64_t":
      case "size_t":
        return max ? NPOS : long(0, true);
      case "uint32_t":
        return long(max ? 4294967295 : 0, true, 32);
      case "int16_t":
        return max ? 32767 : -32768;
      case "char":
        return ch(max ? 127 : 128);
      default:
        return max ? 2147483647 : -2147483648;
    }
  };

  const library: Library = {
    constant: (name) => CONSTANTS[name],
    fn: (name) => (Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : undefined),
    scoped: (path, name) => {
      if (path.name === "numeric_limits") return () => limit(path.args[0]?.name ?? "int", name);
      if (path.name === "string" && name === "npos") return NPOS;
      if (path.name === "ios" || path.name === "ios_base")
        return name === "sync_with_stdio" ? () => undefined : (MANIPULATORS[name] ?? 0);
      if (path.name === "launch") return "async";
      if (/_clock$/.test(path.name) && name === "now") return () => new Obj({ name: "time" });
      return undefined;
    },
    method,
    field: (on, name) => {
      if (on instanceof Iter) {
        const ref = at(on);
        if (name === "*") return ref;
        const { v } = ref;
        return v instanceof Obj
          ? v.f.get(name)
          : v instanceof Pointer
            ? library.field(v.ref.v, name)
            : undefined;
      }
      if (on instanceof Obj) return on.f.get(name);
      return undefined;
    },
    make,
    prelude: PRELUDE,
  };
  return library;
}

const bits = (v: number): number => {
  let n = 0;
  while (v) {
    v &= v - 1;
    n += 1;
  }
  return n;
};
/** The error function, exact to about 15 digits: a series near 0, a continued fraction far from it. */
export function erf(x: number): number {
  const a = Math.abs(x);
  if (a > 6) return Math.sign(x);
  if (a < 2.5) {
    let sum = a;
    let term = a;
    for (let n = 1; n < 120; n++) {
      term *= (-a * a) / n;
      const part = term / (2 * n + 1);
      sum += part;
      if (Math.abs(part) < 1e-17) break;
    }
    return Math.sign(x) * (2 / Math.sqrt(Math.PI)) * sum;
  }
  let f = 0;
  for (let k = 80; k > 0; k--) f = k / 2 / (a + f);
  return Math.sign(x) * (1 - Math.exp(-a * a) / Math.sqrt(Math.PI) / (a + f));
}

/** std::exception and the errors below it, written in C++ itself. */
const PRELUDE = `
class exception { protected: string text; public: exception() : text("std::exception") {} exception(string t) : text(t) {} virtual ~exception() {} virtual const char* what() const { return text.c_str(); } };
class logic_error : public exception { public: logic_error(string t) : exception(t) {} };
class runtime_error : public exception { public: runtime_error(string t) : exception(t) {} };
class invalid_argument : public logic_error { public: invalid_argument(string t) : logic_error(t) {} };
class out_of_range : public logic_error { public: out_of_range(string t) : logic_error(t) {} };
class domain_error : public logic_error { public: domain_error(string t) : logic_error(t) {} };
class length_error : public logic_error { public: length_error(string t) : logic_error(t) {} };
class overflow_error : public runtime_error { public: overflow_error(string t) : runtime_error(t) {} };
class underflow_error : public runtime_error { public: underflow_error(string t) : runtime_error(t) {} };
class range_error : public runtime_error { public: range_error(string t) : runtime_error(t) {} };
class bad_alloc : public exception { public: bad_alloc() : exception("std::bad_alloc") {} };
class bad_cast : public exception { public: bad_cast() : exception("std::bad_cast") {} bad_cast(string t) : exception(t) {} };
class bad_optional_access : public exception { public: bad_optional_access(string t) : exception(t) {} };
`;
