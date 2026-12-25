/**
 * The values a program works with. An `int` is a plain number, a Java String and a C text are plain
 * strings, and everything whose kind matters when it's added, printed or copied is a small class.
 */
export type Value =
  | number
  | string
  | boolean
  | null
  | undefined
  | Real
  | Long
  | Ch
  | Text
  | Obj
  | Seq
  | Dict
  | Pointer
  | Fn
  | ClassRef
  | Iter
  | Stream;

/** A `double` or a `float`. */
export class Real {
  constructor(
    readonly v: number,
    readonly single = false,
  ) {}
}
/** A 64-bit whole number, or an unsigned one. Exact: a bigint when a number can't hold it. */
export class Long {
  constructor(
    readonly v: number | bigint,
    readonly unsigned = false,
    readonly bits: 8 | 16 | 32 | 64 = 64,
  ) {}
}
export class Ch {
  constructor(readonly code: number) {}
}
const CHARS = Array.from({ length: 256 }, (_, code) => new Ch(code));
export const ch = (code: number): Ch => CHARS[code] ?? new Ch(code & 0xffff);
/** C++'s std::string, which can change in place. Also Java's StringBuilder. */
export class Text {
  constructor(public s: string) {}
}

export type Convert = (value: Value) => Value;
/** Somewhere a value is kept: a variable, a member, an element. `as` turns what's put in to its type. */
export type Ref = { v: Value; readonly as?: Convert | null };
export class Cell implements Ref {
  constructor(
    public v: Value,
    readonly as: Convert | null = null,
  ) {}
}
export class ElementRef implements Ref {
  constructor(
    private readonly of: Seq,
    private readonly i: number,
  ) {}
  get as(): Convert | null {
    return this.of.as;
  }
  get v(): Value {
    return this.of.a[this.i];
  }
  set v(value: Value) {
    this.of.a[this.i] = value;
  }
}
export class CharRef implements Ref {
  constructor(
    private readonly text: Text,
    private readonly i: number,
  ) {}
  get v(): Value {
    return ch(this.text.s.charCodeAt(this.i));
  }
  set v(value: Value) {
    const c = String.fromCharCode(value instanceof Ch ? value.code : Number(value));
    const { s } = this.text;
    this.text.s = s.slice(0, this.i) + c + s.slice(this.i + 1);
  }
}
let ids = 0;
export const resetIds = () => void (ids = 0);
const nextId = () => ++ids;

/** What the engine knows of a class. The runtime fills it; values only need its name. */
export type ClassInfo = { name: string; [more: string]: unknown };

/** An object of a class. `pair` and `Map.Entry` are objects too. */
export class Obj {
  readonly id = nextId();
  readonly f = new Map<string, Ref>();
  /** Java: the object an inner class belongs to. */
  outer: Obj | null = null;
  gone = false;
  constructor(readonly cls: ClassInfo) {}
}
export type SeqKind =
  | "array"
  | "vector"
  | "deque"
  | "list"
  | "stack"
  | "queue"
  | "heap"
  | "tuple"
  | "ArrayList"
  | "LinkedList"
  | "Stack"
  | "ArrayDeque"
  | "PriorityQueue"
  | "List"
  | "bitset"
  | "stream";
/** Everything kept in order: arrays, vectors, stacks, queues, heaps. */
export class Seq {
  readonly id = nextId();
  /** Heaps: true when `a` comes out before `b`. */
  before: ((a: Value, b: Value) => boolean) | null = null;
  /** Turns a value into the kind this keeps: `vector<double>` turns 1 into 1.0. */
  as: Convert | null = null;
  empty: (() => Value) | null = null;
  /** Written as `{1, 2}` where its type isn't known yet: the place it goes to decides. */
  raw = false;
  constructor(
    public a: Value[],
    readonly kind: SeqKind,
  ) {}
}
export type DictKind =
  | "map"
  | "set"
  | "multimap"
  | "multiset"
  | "unordered_map"
  | "unordered_set"
  | "HashMap"
  | "HashSet"
  | "LinkedHashMap"
  | "LinkedHashSet"
  | "TreeMap"
  | "TreeSet";
export type Entry = {
  k: Value;
  v: Value;
  /** Java's merge and compute put a new key first in its bucket: a lower rank. */
  rank?: number;
};
/** Maps and sets. A sorted one keeps `list` in order; the others find by `keys`. */
export class Dict {
  readonly id = nextId();
  readonly keys = new Map<string | number, Entry>();
  list: Entry[] = [];
  compare: ((a: Value, b: Value) => number) | null = null;
  as: Convert | null = null;
  keyAs: Convert | null = null;
  empty: (() => Value) | null = null;
  /** Its keys are pairs, tuples, lists or objects, so `{1, 2}` may be one key. */
  wide = false;
  constructor(readonly kind: DictKind) {}
  get isSet(): boolean {
    return /set$/i.test(this.kind);
  }
  get sorted(): boolean {
    return /^(map|set|multi|Tree)/.test(this.kind);
  }
}
/** C++ only: where a value is, or a place in an array. */
export class Pointer {
  constructor(
    readonly to: Ref | null,
    /** Set when it points into an array: moving it moves the index. */
    readonly seq: Seq | null = null,
    readonly i = 0,
    /** The class it's declared to point to, which decides calls that aren't virtual. */
    readonly seen: string | null = null,
    /** shared_ptr and unique_ptr: how many owners there are. */
    readonly owners: { n: number; weak: number; unique: boolean } | null = null,
  ) {}
  get ref(): Ref {
    return this.seq ? new ElementRef(this.seq, this.i) : (this.to as Ref);
  }
}
/** weak_ptr: looks at a shared object without owning it. */
export class WeakPointer extends Pointer {}
export class Fn {
  constructor(
    readonly name: string,
    readonly call: (args: Value[], refs?: (Ref | null)[]) => Value,
    readonly arity = -1,
  ) {}
}
/** A class used as a value: `Math` in `Math.max`, or an enum's name. */
export class ClassRef {
  constructor(readonly name: string) {}
}
/** A place in a container, as C++'s iterators and Java's Iterator. */
export class Iter {
  /** An iterator into a std::list stays with its element when others come and go. */
  private node = 0;
  private at: number;
  constructor(
    readonly of: Seq | Dict | Text,
    i: number,
    /** Counts backwards: rbegin(). */
    readonly back = false,
    /** Dicts that keep no order of their own: the order when it was made. */
    readonly order: Entry[] | null = null,
  ) {
    this.at = i;
    this.hold();
  }
  private hold() {
    if (this.of instanceof Seq && this.of.kind === "list" && !this.back)
      this.node = nodesOf(this.of)[this.at] ?? -1;
  }
  get i(): number {
    if (this.node === 0) return this.at;
    const nodes = nodesOf(this.of as Seq);
    if (this.node === -1) return nodes.length;
    if (nodes[this.at] !== this.node) this.at = nodes.indexOf(this.node);
    return this.at;
  }
  set i(value: number) {
    this.at = value;
    this.hold();
  }
}
/** A number for each element of a list; it moves with the element. Kept only once it's asked for. */
const NODES = new WeakMap<Value[], number[]>();
let lastNode = 0;
export function nodesOf(list: Seq): number[] {
  const { a } = list;
  const known = NODES.get(a);
  if (known && known.length === a.length) return known;
  const nodes = a.map(() => (lastNode += 1));
  NODES.set(a, nodes);
  const fresh = (items: unknown[]) => items.map(() => (lastNode += 1));
  const keep = (name: string, work: (...given: never[]) => unknown) =>
    Object.defineProperty(a, name, { value: work, configurable: true, writable: true });
  const plain = Array.prototype;
  keep("push", (...items: Value[]) => (nodes.push(...fresh(items)), plain.push.apply(a, items)));
  keep("unshift", (...items: Value[]) => {
    nodes.unshift(...fresh(items));
    return plain.unshift.apply(a, items);
  });
  keep("pop", () => (nodes.pop(), plain.pop.call(a)));
  keep("shift", () => (nodes.shift(), plain.shift.call(a)));
  keep("splice", (from: number, count?: number, ...items: Value[]) => {
    const many = count === undefined ? a.length - from : count;
    nodes.splice(from, many, ...fresh(items));
    return plain.splice.call(a, from, many, ...(items as never[]));
  });
  keep("reverse", () => (nodes.reverse(), plain.reverse.call(a)));
  return nodes;
}
/** cout, cin, stringstream, Scanner and System.out. */
export class Stream {
  text = "";
  at = 0;
  failed = false;
  fixed = false;
  precision: number | null = null;
  width = 0;
  fill = " ";
  left = false;
  boolalpha = false;
  base = 10;
  constructor(readonly kind: "out" | "err" | "in" | "string") {}
}

/** The program stopped with an error of its own making. */
export class MiniRuntimeError extends Error {
  constructor(
    message: string,
    public line = 0,
    readonly type = "",
  ) {
    super(message);
  }
}
/** A value a program threw, on its way to a catch. */
export class Thrown extends Error {
  line = 0;
  constructor(readonly value: Value) {
    super("thrown");
  }
}

/* ------------------------------------------------------------------------------ Numbers */

const SAFE = Number.MAX_SAFE_INTEGER;
const wrapBig = (v: bigint, unsigned: boolean, bits: number) =>
  unsigned ? BigInt.asUintN(bits, v) : BigInt.asIntN(bits, v);
/** A whole number of 64 bits (or fewer), wrapped as the processor would. */
export function long(v: number | bigint, unsigned = false, bits: 8 | 16 | 32 | 64 = 64): Long {
  if (typeof v === "number") {
    if (Number.isSafeInteger(v) && (bits === 64 ? !unsigned || v >= 0 : v >= 0 && v < 2 ** bits))
      return new Long(v, unsigned, bits);
    if (!Number.isFinite(v)) v = 0;
    v = BigInt(Math.trunc(v));
  }
  const wrapped = wrapBig(v, unsigned, bits);
  return new Long(
    wrapped <= BigInt(SAFE) && wrapped >= -BigInt(SAFE) ? Number(wrapped) : wrapped,
    unsigned,
    bits,
  );
}
export const real = (v: number, single = false): Real =>
  new Real(single ? Math.fround(v) : v, single);

/** The number inside any numeric value, for sizes, indexes and comparisons. */
export function num(value: Value): number {
  if (typeof value === "number") return value;
  if (value instanceof Real) return value.v;
  if (value instanceof Long) return Number(value.v);
  if (value instanceof Ch) return value.code;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value === null || value === undefined) return 0;
  if (value instanceof Obj && typeof value.cls["at"] === "function") return 0;
  throw new MiniRuntimeError("A number is needed here.");
}
export const isNumeric = (value: Value): boolean =>
  typeof value === "number" ||
  typeof value === "boolean" ||
  value instanceof Real ||
  value instanceof Long ||
  value instanceof Ch;
const big = (value: Value): bigint =>
  value instanceof Long && typeof value.v === "bigint" ? value.v : BigInt(Math.trunc(num(value)));

/** `a op b` for two numbers of any kind, with the kind the language gives the result. */
export function arith(op: string, a: Value, b: Value, java: boolean): Value {
  if (a instanceof Real || b instanceof Real) {
    const x = num(a);
    const y = num(b);
    const single = !((a instanceof Real && !a.single) || (b instanceof Real && !b.single));
    switch (op) {
      case "+":
        return real(x + y, single);
      case "-":
        return real(x - y, single);
      case "*":
        return real(x * y, single);
      case "/":
        return real(x / y, single);
      case "%":
        return real(x % y, single);
      default:
        throw new MiniRuntimeError(`“${op}” doesn't work on decimal numbers.`);
    }
  }
  const shift = op === "<<" || op === ">>" || op === ">>>";
  const wide = a instanceof Long || (!shift && b instanceof Long);
  if (!wide) {
    const x = num(a);
    const y = num(b);
    switch (op) {
      case "+":
        return (x + y) | 0;
      case "-":
        return (x - y) | 0;
      case "*":
        return Math.imul(x, y);
      case "/":
        if (y === 0) throw zero(java);
        return (x / y) | 0;
      case "%":
        if (y === 0) throw zero(java);
        return (x % y) | 0;
      case "&":
        return x & y;
      case "|":
        return x | y;
      case "^":
        return x ^ y;
      case "<<":
        return x << y;
      case ">>":
        return x >> y;
      case ">>>":
        return (x >>> y) | 0;
      default:
    }
  }
  const la = a instanceof Long ? a : null;
  const lb = !shift && b instanceof Long ? b : null;
  const bits = Math.max(la?.bits ?? 32, lb?.bits ?? 32) as 32 | 64;
  const unsigned =
    Boolean(la?.unsigned && la.bits === bits) || Boolean(lb?.unsigned && lb.bits === bits);
  const small = (typeof la?.v === "number" || !la) && (typeof lb?.v === "number" || !lb) && !shift;
  if (small) {
    const x = num(a);
    const y = num(b);
    let r = NaN;
    if (op === "+") r = x + y;
    else if (op === "-") r = x - y;
    else if (op === "*") r = x * y;
    else if (op === "/") {
      if (y === 0) throw zero(java);
      r = Math.trunc(x / y);
    } else if (op === "%") {
      if (y === 0) throw zero(java);
      r = x % y;
    }
    if (Number.isSafeInteger(r) && !(unsigned && (x < 0 || y < 0))) return long(r, unsigned, bits);
  }
  let x = big(a);
  let y = big(b);
  if (unsigned) {
    x = BigInt.asUintN(bits, x);
    y = BigInt.asUintN(bits, y);
  }
  const count = ((y % BigInt(bits)) + BigInt(bits)) % BigInt(bits);
  switch (op) {
    case "+":
      return long(x + y, unsigned, bits);
    case "-":
      return long(x - y, unsigned, bits);
    case "*":
      return long(x * y, unsigned, bits);
    case "/":
      if (y === 0n) throw zero(java);
      return long(x / y, unsigned, bits);
    case "%":
      if (y === 0n) throw zero(java);
      return long(x % y, unsigned, bits);
    case "&":
      return long(x & y, unsigned, bits);
    case "|":
      return long(x | y, unsigned, bits);
    case "^":
      return long(x ^ y, unsigned, bits);
    case "<<":
      return long(x << count, unsigned, bits);
    case ">>":
      return long(x >> count, unsigned, bits);
    case ">>>":
      return long(BigInt.asUintN(bits, x) >> count, unsigned, bits);
    default:
      throw new MiniRuntimeError(`“${op}” isn't known.`);
  }
}
const zero = (java: boolean) =>
  new MiniRuntimeError(
    java ? "/ by zero" : "The program divides by zero.",
    0,
    "ArithmeticException",
  );

/** -1, 0 or 1 for numbers and texts; compares unsigned numbers as C++ does. */
export function order(a: Value, b: Value): number {
  if (typeof a === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
  const s = textOf(a);
  const t = textOf(b);
  if (s !== null && t !== null) return s < t ? -1 : s > t ? 1 : 0;
  if (a instanceof Long && b instanceof Long && a.unsigned === b.unsigned)
    return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
  if ((a instanceof Long && a.unsigned) || (b instanceof Long && b.unsigned)) {
    if (!(a instanceof Real) && !(b instanceof Real)) {
      const bits = Math.max(a instanceof Long ? a.bits : 32, b instanceof Long ? b.bits : 32);
      const x = BigInt.asUintN(bits, big(a));
      const y = BigInt.asUintN(bits, big(b));
      return x < y ? -1 : x > y ? 1 : 0;
    }
  }
  if (
    (a instanceof Long && typeof a.v === "bigint") ||
    (b instanceof Long && typeof b.v === "bigint")
  ) {
    if (!(a instanceof Real) && !(b instanceof Real)) {
      const x = big(a);
      const y = big(b);
      return x < y ? -1 : x > y ? 1 : 0;
    }
  }
  const x = num(a);
  const y = num(b);
  return x < y ? -1 : x > y ? 1 : x === y ? 0 : NaN;
}

/** The text in a String, a std::string or a C text; null for anything else. */
export const textOf = (value: Value): string | null =>
  typeof value === "string" ? value : value instanceof Text ? value.s : null;

/** `list` is ordered by `before`: the leftmost place `value` fits. */
export function lowerBound<T>(list: readonly T[], isBefore: (item: T) => boolean): number {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (isBefore(list[mid] as T)) low = mid + 1;
    else high = mid;
  }
  return low;
}
