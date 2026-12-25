import type { DeskCourseId, Difficulty, JsonValue, SolveFn, SolveType } from "@witness/shared";

/**
 * The foundry's problems are made of families. A family is one idea, such as “the longest window that keeps a
 * rule”, written once with its reference answer; its problems are the ways the idea is asked. Every
 * test of every problem is made by running the reference, so an expected answer is never typed by
 * hand, and the unit tests check the clever references against slow, obvious ones.
 */

/* ------------------------------------------------------------------------ Repeatable chance */

/** Numbers that look random and are the same for everyone: the seed is the problem's name. */
export class Rng {
  private state: number;
  constructor(seed: string) {
    let hash = 2166136261;
    for (const letter of seed)
      hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 16777619) >>> 0;
    this.state = hash || 1;
  }
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(low: number, high: number): number {
    return low + Math.floor(this.next() * (high - low + 1));
  }
  pick<T>(from: readonly T[]): T {
    return from[this.int(0, from.length - 1)] as T;
  }
  many<T>(count: number, make: (i: number) => T): T[] {
    return Array.from({ length: count }, (_, i) => make(i));
  }
  shuffle<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = this.int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }
}

/* ------------------------------------------------------------------------------- Inputs */

/** How one parameter is made: small ones to read, larger ones to test, and corners. */
export type Gen<T> = {
  /** The limits as the statement says them, after the parameter's name. */
  say: string;
  small: (rng: Rng) => T;
  big: (rng: Rng) => T;
  edges: readonly T[];
};
const n = (value: number) => value.toLocaleString("en-IN");

export const whole = (low: number, high: number, top = high): Gen<number> => ({
  say: `a whole number from ${n(low)} to ${n(top)}`,
  small: (rng) => rng.int(low, high),
  big: (rng) => rng.int(low, top),
  edges: [low],
});
export type IntsShape = {
  /** At least this many numbers. */
  least?: number;
  small?: [number, number];
  most?: number;
  sorted?: boolean;
  distinct?: boolean;
};
export function ints(low: number, high: number, shape: IntsShape = {}): Gen<number[]> {
  const { least = 1, small = [5, 9], most = 1000, sorted, distinct } = shape;
  const make = (rng: Rng, size: number, spread = 1): number[] => {
    // Distinct numbers need room: a small range is widened only as far as the text promises.
    let list: number[];
    if (distinct) {
      const seen = new Set<number>();
      const count = Math.min(size, high - low + 1);
      while (seen.size < count) seen.add(rng.int(low, high));
      list = [...seen];
    } else {
      const top = Math.max(low, Math.round(low + (high - low) * spread));
      list = rng.many(size, () => rng.int(low, top));
    }
    return sorted ? list.sort((a, b) => a - b) : list;
  };
  return {
    say: `${n(least)} to ${n(most)} ${distinct ? "different " : ""}whole numbers from ${n(low)} to ${n(high)}${sorted ? ", in ascending order" : ""}`,
    small: (rng) => make(rng, rng.int(Math.max(small[0], least), small[1])),
    big: (rng) => make(rng, Math.min(most, 1000), 1),
    edges:
      least === 0
        ? [[], [low]]
        : least === 1
          ? [[high], distinct ? [low, high] : [high, high]]
          : distinct
            ? [Array.from({ length: least }, (_, i) => low + i)]
            : [Array.from({ length: least }, () => high)],
  };
}
export function word(
  letters: string,
  shape: { least?: number; small?: [number, number]; most?: number; say?: string } = {},
): Gen<string> {
  const { least = 1, small = [6, 11], most = 500, say = "letters" } = shape;
  const make = (rng: Rng, size: number) =>
    rng.many(size, () => letters[rng.int(0, letters.length - 1)] ?? "a").join("");
  return {
    say: `${n(least)} to ${n(most)} ${say}`,
    small: (rng) => make(rng, rng.int(Math.max(small[0], least), small[1])),
    big: (rng) => make(rng, Math.min(most, 500)),
    edges:
      least === 0
        ? ["", letters[0] ?? "a"]
        : [(letters[0] ?? "a").repeat(least), (letters[0] ?? "a").repeat(Math.max(3, least))],
  };
}
const WORDS =
  "rain tea lamp river stone kite book level radar noon train mango paper cloud pepper apple moon civic letter code banana sun ring eye tiger wall door madam seed green hill cotton".split(
    " ",
  );
export const words = (
  shape: { small?: [number, number]; most?: number; from?: string[] } = {},
): Gen<string[]> => {
  const { small = [4, 7], most = 200, from = WORDS } = shape;
  return {
    say: `1 to ${n(most)} words of 1 to 10 lowercase letters`,
    small: (rng) => rng.many(rng.int(...small), () => rng.pick(from)),
    big: (rng) => rng.many(Math.min(most, 120), () => rng.pick(from)),
    edges: [[from[0] ?? "a"]],
  };
};
export const text = (most = 60): Gen<string> => ({
  say: `1 to ${n(most)} lowercase words, one space between them`,
  small: (rng) => rng.many(rng.int(4, 7), () => rng.pick(WORDS)).join(" "),
  big: (rng) => rng.many(most, () => rng.pick(WORDS)).join(" "),
  edges: ["tea"],
});
export function grid(
  low: number,
  high: number,
  shape: { small?: [number, number]; most?: number; square?: boolean; chance?: number } = {},
): Gen<number[][]> {
  const { small = [3, 4], most = 20, square, chance } = shape;
  const cell = (rng: Rng) =>
    chance === undefined ? rng.int(low, high) : rng.next() < chance ? high : low;
  const make = (rng: Rng, rows: number, cols: number) =>
    rng.many(rows, () => rng.many(cols, () => cell(rng)));
  return {
    say: `${square ? "a square grid" : "a grid"} of 1 to ${most} rows${square ? "" : " and columns"}, each cell from ${low} to ${high}`,
    small: (rng) => {
      const rows = rng.int(...small);
      return make(rng, rows, square ? rows : rng.int(...small));
    },
    big: (rng) => make(rng, Math.min(most, 20), Math.min(most, 20)),
    edges: [[[low]], [[high]]],
  };
}
/** A tree as its rows, null for a missing child. */
export function tree(
  low: number,
  high: number,
  shape: { least?: number; most?: number; small?: [number, number]; search?: boolean } = {},
): Gen<(number | null)[]> {
  const { least = 1, most = 300, small = [6, 10], search } = shape;
  const make = (rng: Rng, size: number): (number | null)[] => {
    if (search) {
      const seen = new Set<number>();
      while (seen.size < Math.min(size, high - low + 1)) seen.add(rng.int(low, high));
      let root: T | null = null;
      for (const value of seen) root = insert(root, value);
      return fromTree(root);
    }
    type Slot = { node: T; side: "left" | "right" };
    const root: T = { val: rng.int(low, high), left: null, right: null };
    const open: Slot[] = [
      { node: root, side: "left" },
      { node: root, side: "right" },
    ];
    for (let made = 1; made < size; made += 1) {
      const at = rng.int(0, Math.min(open.length - 1, 3));
      const [slot] = open.splice(at, 1);
      if (!slot) break;
      const child: T = { val: rng.int(low, high), left: null, right: null };
      slot.node[slot.side] = child;
      open.push({ node: child, side: "left" }, { node: child, side: "right" });
    }
    return fromTree(root);
  };
  return {
    say: `a ${search ? "binary search tree" : "binary tree"} of ${least} to ${n(most)} nodes, ${search ? "all different, " : ""}values from ${n(low)} to ${n(high)}`,
    small: (rng) => make(rng, rng.int(...small)),
    big: (rng) => make(rng, Math.min(most, 200)),
    edges: least === 0 ? [[], [high]] : least > 1 ? [[low, null, high]] : [[high]],
  };
}
/** A value that depends on nothing but the dice: for shapes no other maker covers. */
export const made = <A>(
  say: string,
  make: (rng: Rng, big: boolean) => A,
  edges: readonly A[] = [],
): Gen<A> => ({
  say,
  small: (rng) => make(rng, false),
  big: (rng) => make(rng, true),
  edges,
});

/* ---------------------------------------------------------------- Lists and trees in memory */

export type T = { val: number; left: T | null; right: T | null };
export const node = (val: number, left: T | null = null, right: T | null = null): T => ({
  val,
  left,
  right,
});
const insert = (root: T | null, value: number): T => {
  if (!root) return node(value);
  if (value < root.val) root.left = insert(root.left, value);
  else root.right = insert(root.right, value);
  return root;
};
export function toTree(values: readonly (number | null)[]): T | null {
  const [first] = values;
  if (first === undefined || first === null) return null;
  const root = node(first);
  const row = [root];
  for (let at = 1; row.length && at < values.length;) {
    const parent = row.shift() as T;
    for (const side of ["left", "right"] as const) {
      const value = values[at];
      if (value !== null && value !== undefined) {
        const child = node(value);
        parent[side] = child;
        row.push(child);
      }
      at += 1;
    }
  }
  return root;
}
export function fromTree(root: T | null): (number | null)[] {
  const out: (number | null)[] = [];
  let row: (T | null)[] = [root];
  while (row.some(Boolean)) {
    const after: (T | null)[] = [];
    for (const item of row) {
      out.push(item ? item.val : null);
      if (item) after.push(item.left, item.right);
    }
    row = after;
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
export const nodesOf = (root: T | null): T[] =>
  root ? [root, ...nodesOf(root.left), ...nodesOf(root.right)] : [];

/* ------------------------------------------------------------------------------ Problems */

export type Param<V> = [name: string, type: SolveType, gen: Gen<V>];
export type Spec<A extends JsonValue[]> = {
  slug: string;
  title: string;
  level: Difficulty;
  /** The module of its course that teaches it. */
  module: 1 | 2 | 3;
  tags: string[];
  /** The statement: paragraphs, in Markdown. */
  text: string | string[];
  name: string;
  params: { [I in keyof A]: Param<A[I]> };
  returns: SolveType;
  any?: SolveFn["any"];
  solve: (...args: A) => JsonValue;
  /** A slow, obvious second answer, for the tests of the bank itself. */
  slow?: (...args: A) => JsonValue;
  /** Makes an input fit together: a k that isn't larger than the list, for example. */
  fit?: (args: A) => A;
  /** Examples written by hand, shown first. */
  first?: A[];
  hints: [string, string, string];
  mistake?: string;
  /** The running time to aim for, such as O(n). */
  aim?: string;
};
/** A problem with its types put away, so that lists can hold all kinds. */
export type Problem = Omit<Spec<JsonValue[]>, "text"> & { text: string[] };

export function problem<A extends JsonValue[]>(spec: Spec<A>): Problem {
  return {
    ...(spec as unknown as Spec<JsonValue[]>),
    text: typeof spec.text === "string" ? [spec.text] : spec.text,
  };
}

/** A family: a course's problems on one idea. Made only when somebody asks for them. */
export type Family = { course: DeskCourseId; pattern: string; make: () => Problem[] };
export const family = (course: DeskCourseId, pattern: string, make: () => Problem[]): Family => ({
  course,
  pattern,
  make,
});

/* ------------------------------------------------------------------------------- Shared rules */

export const digits = (value: number): number[] => [...String(Math.abs(value))].map(Number);
export const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
export const isPrime = (value: number): boolean => {
  if (value < 2) return false;
  for (let d = 2; d * d <= value; d += 1) if (value % d === 0) return false;
  return true;
};
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const mod = (a: number, b: number): number => ((a % b) + b) % b;
export const cmp = (a: number | string, b: number | string): number => (a < b ? -1 : a > b ? 1 : 0);
export const title = (text: string): string =>
  text
    .split(" ")
    .map((part, i) =>
      i > 0 && /^(a|an|the|of|in|on|to|by|or|and|at|with|from|for|as)$/.test(part)
        ? part
        : part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join(" ");

/** A yes-or-no rule about one number, with the words that fit into a sentence and a title. */
export type Rule = {
  id: string;
  /** “even” in “count the even numbers”. */
  adj: string;
  /** After a noun: “numbers that are even”. */
  that: string;
  test: (value: number) => boolean;
  level: Difficulty;
  tag: string;
  hint: string;
};
const rule = (
  id: string,
  adj: string,
  that: string,
  test: (v: number) => boolean,
  level: Difficulty,
  tag: string,
  hint: string,
): Rule => ({ id, adj, that, test, level, tag, hint });
const root = (v: number) => Math.round(Math.sqrt(v));
/** Rules on whole numbers, zero and negative ones included. */
export const RULES: readonly Rule[] = [
  rule(
    "even",
    "even",
    "are even",
    (v) => v % 2 === 0,
    "easy",
    "parity",
    "A number is even when the remainder by 2 is 0.",
  ),
  rule(
    "odd",
    "odd",
    "are odd",
    (v) => v % 2 !== 0,
    "easy",
    "parity",
    "Test for “remainder isn't 0”: in Java and C++ the remainder of a negative odd number is -1.",
  ),
  rule(
    "positive",
    "positive",
    "are greater than zero",
    (v) => v > 0,
    "easy",
    "comparison",
    "Zero is neither positive nor negative.",
  ),
  rule(
    "negative",
    "negative",
    "are less than zero",
    (v) => v < 0,
    "easy",
    "comparison",
    "Zero is neither positive nor negative.",
  ),
  rule(
    "three",
    "threefold",
    "can be divided by 3",
    (v) => v % 3 === 0,
    "easy",
    "divisibility",
    "Zero can be divided by 3 too.",
  ),
  rule(
    "two-digit",
    "two-digit",
    "have exactly two digits (the sign doesn't count)",
    (v) => Math.abs(v) >= 10 && Math.abs(v) <= 99,
    "easy",
    "digits",
    "Take the absolute value first, then compare with 10 and 99.",
  ),
  rule(
    "prime",
    "prime",
    "are prime",
    isPrime,
    "medium",
    "primes",
    "A prime is at least 2, and nothing up to its square root divides it.",
  ),
  rule(
    "square",
    "square",
    "are perfect squares, such as 0, 1, 4 and 9",
    (v) => v >= 0 && root(v) ** 2 === v,
    "medium",
    "maths",
    "Round the square root, square it again, and compare. A negative number never is one.",
  ),
  rule(
    "palindrome",
    "palindrome",
    "read the same backwards (a negative number never does)",
    (v) => v >= 0 && [...String(v)].reverse().join("") === String(v),
    "easy",
    "digits",
    "Turn the number into text, or build its reverse digit by digit.",
  ),
  rule(
    "ends-seven",
    "ends-in-7",
    "end with the digit 7",
    (v) => Math.abs(v) % 10 === 7,
    "easy",
    "digits",
    "The last digit is the remainder of the absolute value by 10.",
  ),
  rule(
    "digit-sum-even",
    "even-digit-sum",
    "have digits that add up to an even number",
    (v) => sum(digits(v)) % 2 === 0,
    "medium",
    "digits",
    "Add the digits of the absolute value, one remainder by 10 at a time.",
  ),
  rule(
    "rising-digits",
    "rising-digit",
    "have digits that strictly rise from left to right (one digit counts)",
    (v) => digits(v).every((d, i, all) => i === 0 || d > (all[i - 1] ?? 0)),
    "medium",
    "digits",
    "Compare each digit with the one before it.",
  ),
  rule(
    "same-digits",
    "one-digit-only",
    "are written with a single digit, such as 7, 44 or 333",
    (v) => new Set(digits(v)).size === 1,
    "medium",
    "digits",
    "Every digit must equal the last one.",
  ),
  rule(
    "power-two",
    "power-of-two",
    "are powers of two: 1, 2, 4, 8 and so on",
    (v) => v > 0 && Number.isInteger(Math.log2(v)),
    "medium",
    "bits",
    "Halve it while it's even. A power of two ends at 1.",
  ),
  rule(
    "semi",
    "two-prime",
    "are the product of exactly two primes, such as 4, 6 and 15",
    (v) => {
      let left = v,
        count = 0;
      for (let d = 2; d <= left; d += 1)
        while (left > 1 && left % d === 0) {
          left /= d;
          count += 1;
        }
      return v > 1 && count === 2;
    },
    "hard",
    "primes",
    "Divide out the smallest divisor again and again, and count how often you could.",
  ),
  rule(
    "harshad",
    "digit-sum-divisible",
    "can be divided by the sum of their own digits (only numbers above zero)",
    (v) => v > 0 && v % sum(digits(v)) === 0,
    "medium",
    "digits",
    "Work out the digit sum first. A number above zero never has the sum 0.",
  ),
];
/** Lists in which about half of the numbers follow the rule, so that rare ones turn up too. */
export function ruled(rule: Rule, low: number, high: number, shape: IntsShape = {}): Gen<number[]> {
  const plain = ints(low, high, shape);
  const fits: number[] = [];
  for (let v = low; v <= high; v += 1) if (rule.test(v)) fits.push(v);
  const swap = (rng: Rng, list: number[]) =>
    fits.length ? list.map((v) => (rng.next() < 0.45 ? rng.pick(fits) : v)) : list;
  return {
    ...plain,
    small: (rng) => swap(rng, plain.small(rng)),
    big: (rng) => swap(rng, plain.big(rng)),
    edges: fits.length ? [[fits[0] as number], [...(plain.edges[1] ?? [high])]] : plain.edges,
  };
}
export const ruleOf = (id: string): Rule => {
  const found = RULES.find((entry) => entry.id === id);
  if (!found) throw new Error(`No rule ${id}`);
  return found;
};
export const harder = (a: Difficulty, b: Difficulty): Difficulty => {
  const order: Difficulty[] = ["easy", "medium", "hard"];
  return order[Math.max(order.indexOf(a), order.indexOf(b))] ?? "medium";
};
