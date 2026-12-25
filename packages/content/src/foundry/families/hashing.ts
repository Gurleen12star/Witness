import type { Difficulty, JsonValue } from "@witness/shared";
import {
  cmp,
  digits,
  family,
  gcd,
  ints,
  mod,
  problem,
  sum,
  whole,
  words,
  type Family,
  type Problem,
} from "../kit.js";

const small = ints(-9, 20, { small: [6, 9] });

/* --------------------------------------------------------------------------------- Pairs */

type Bond = {
  id: string;
  name: string;
  text: string;
  ok: (a: number, b: number, k: number) => boolean;
  k: boolean;
  key: string;
  gen?: ReturnType<typeof ints>;
  max?: number;
};
const BONDS: Bond[] = [
  {
    id: "sum",
    name: "Sum to K",
    text: "a + b equals `k`",
    ok: (a, b, k) => a + b === k,
    k: true,
    key: "The partner of v is k - v.",
  },
  {
    id: "diff",
    name: "Are K Apart",
    text: "their difference, without its sign, is `k`",
    ok: (a, b, k) => Math.abs(a - b) === k,
    k: true,
    key: "The partners of v are v - k and v + k.",
  },
  {
    id: "divisible",
    name: "Sum to a Multiple of K",
    text: "a + b can be divided by `k`",
    ok: (a, b, k) => (a + b) % k === 0,
    k: true,
    key: "Only the remainders by k matter. Take care with negative ones.",
  },
  {
    id: "same-rest",
    name: "Leave the Same Remainder",
    text: "both leave the same remainder when divided by `k` (so their difference is a multiple of `k`)",
    ok: (a, b, k) => (a - b) % k === 0,
    k: true,
    key: "Group the numbers by their remainder.",
  },
  {
    id: "xor",
    name: "XOR to K",
    text: "a XOR b equals `k`",
    ok: (a, b, k) => (a ^ b) === k,
    k: true,
    key: "The partner of v is v XOR k.",
    gen: ints(0, 15, { small: [6, 9] }),
  },
  {
    id: "equal",
    name: "Are Equal",
    text: "a equals b",
    ok: (a, b) => a === b,
    k: false,
    key: "Count how often each value has come so far.",
    gen: ints(1, 6, { small: [6, 9] }),
  },
  {
    id: "digit-sum",
    name: "Share a Digit Sum",
    text: "the digits of a and the digits of b add up to the same",
    ok: (a, b) => sum(digits(a)) === sum(digits(b)),
    k: false,
    key: "Use the digit sum as the key.",
    gen: ints(10, 99, { small: [6, 9] }),
  },
  {
    id: "double",
    name: "Are a Number and Its Double",
    text: "one of them is twice the other",
    ok: (a, b) => a === 2 * b || b === 2 * a,
    k: false,
    key: "Look for 2v, and for v / 2 when v is even. Zero is its own double.",
    gen: ints(1, 16, { small: [6, 9] }),
  },
  {
    id: "opposite",
    name: "Cancel Out",
    text: "a + b is 0",
    ok: (a, b) => a + b === 0,
    k: false,
    key: "The partner of v is -v.",
    gen: ints(-6, 6, { small: [6, 9] }),
  },
];
type PairAsk = {
  id: string;
  title: (b: string) => string;
  text: string;
  returns: "int" | "bool" | "int[]";
  level: Difficulty;
  how: string;
  run: (pairs: [number, number][], l: number[]) => JsonValue;
};
const PAIR_ASKS: PairAsk[] = [
  {
    id: "count",
    title: (b) => `Count Pairs That ${b}`,
    text: "Return how many pairs there are.",
    returns: "int",
    level: "medium",
    how: "At each number, add how many partners came before it. Then store the number itself.",
    run: (p) => p.length,
  },
  {
    id: "any",
    title: (b) => `Any Pair That ${b}?`,
    text: "Return true if there is at least one such pair.",
    returns: "bool",
    level: "easy",
    how: "A set of what you've seen is enough. Stop at the first match.",
    run: (p) => p.length > 0,
  },
  {
    id: "near",
    title: (b) => `Closest Pair That ${b}`,
    text: "Return the smallest distance `j - i` of such a pair, or -1 if there is none.",
    returns: "int",
    level: "medium",
    how: "For each value keep the **last** index at which it stood.",
    run: (p) => (p.length ? Math.min(...p.map(([i, j]) => j - i)) : -1),
  },
  {
    id: "far",
    title: (b) => `Farthest Pair That ${b}`,
    text: "Return the largest distance `j - i` of such a pair, or -1 if there is none.",
    returns: "int",
    level: "medium",
    how: "For each value keep the **first** index at which it stood, and never overwrite it.",
    run: (p) => (p.length ? Math.max(...p.map(([i, j]) => j - i)) : -1),
  },
  {
    id: "first",
    title: (b) => `First Pair That ${b}`,
    text: "Return `[i, j]` of the pair with the smallest j; among those, the one with the smallest i. If there is none, return an empty list.",
    returns: "int[]",
    level: "easy",
    how: "Walk j from the left. The first j with a partner before it ends the search.",
    run: (p) => {
      const s = [...p].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      return s[0] ? [...s[0]] : [];
    },
  },
  {
    id: "used",
    title: (b) => `Numbers in Some Pair That ${b}`,
    text: "Return how many indexes belong to at least one such pair.",
    returns: "int",
    level: "medium",
    how: "Count all values first. Then ask for each index whether a partner exists besides itself.",
    run: (p) => new Set(p.flat()).size,
  },
];
const pairs = (): Problem[] =>
  BONDS.flatMap((bond) =>
    PAIR_ASKS.map((ask) => {
      const gen = bond.gen ?? small;
      const text = `A pair is two indexes i < j. We want the pairs in which ${bond.text}, where a is \`nums[i]\` and b is \`nums[j]\`. ${ask.text}`;
      const all = (l: number[], k: number) =>
        l.flatMap((a, i) =>
          l
            .slice(i + 1)
            .flatMap((b, d): [number, number][] => (bond.ok(a, b, k) ? [[i, i + 1 + d]] : [])),
        );
      const common = {
        slug: `hash-pair-${bond.id}-${ask.id}`,
        title: ask.title(bond.name),
        level: ask.level,
        module: 2 as const,
        tags: ["hash map", "pairs"],
        text,
        name: "solve",
        returns: ask.returns,
        hints: [
          "Two loops find every pair, in n² steps. What would you like to know at once about the numbers before j?",
          bond.key,
          ask.how,
        ] as [string, string, string],
        mistake:
          "Storing the number before looking for its partner: then it can be paired with itself.",
        aim: "O(n)",
      };
      const shorter = {
        ...gen,
        big: (r: Parameters<typeof gen.big>[0]) => r.many(400, () => r.pick(gen.big(r))),
      };
      return bond.k
        ? problem<[number[], number]>({
            ...common,
            params: [
              ["nums", "int[]", shorter],
              ["k", "int", whole(2, 9, 60)],
            ],
            solve: (l, k) => ask.run(all(l, k), l),
          })
        : problem<[number[]]>({
            ...common,
            params: [["nums", "int[]", shorter]],
            solve: (l) => ask.run(all(l, 0), l),
          });
    }),
  );

/* --------------------------------------------------------------------------------- Counting */

const tally = <K>(list: readonly K[]) => {
  const by = new Map<K, number>();
  for (const v of list) by.set(v, (by.get(v) ?? 0) + 1);
  return by;
};
const OFTEN: {
  id: string;
  name: string;
  text: string;
  ok: (c: number, all: number[]) => boolean;
}[] = [
  { id: "once", name: "Appear Once", text: "appear exactly once", ok: (c) => c === 1 },
  { id: "twice", name: "Appear Twice", text: "appear exactly twice", ok: (c) => c === 2 },
  { id: "again", name: "Come Back", text: "appear more than once", ok: (c) => c > 1 },
  {
    id: "odd-times",
    name: "Appear an Odd Number of Times",
    text: "appear an odd number of times",
    ok: (c) => c % 2 === 1,
  },
  {
    id: "most",
    name: "Appear Most Often",
    text: "appear most often (there may be several)",
    ok: (c, all) => c === Math.max(...all),
  },
  {
    id: "least",
    name: "Appear Least Often",
    text: "appear least often (there may be several)",
    ok: (c, all) => c === Math.min(...all),
  },
  {
    id: "three",
    name: "Appear Three Times or More",
    text: "appear at least three times",
    ok: (c) => c > 2,
  },
  {
    id: "even-times",
    name: "Appear an Even Number of Times",
    text: "appear an even number of times",
    ok: (c) => c % 2 === 0,
  },
  {
    id: "average",
    name: "Appear More Than Usual",
    text: "appear more often than the average of all different values",
    ok: (c, all) => c * all.length > sum(all),
  },
  {
    id: "unique-count",
    name: "Have a Count of Their Own",
    text: "appear a number of times that no other value shares",
    ok: (c, all) => all.filter((v) => v === c).length === 1,
  },
];
const TELL: {
  id: string;
  name: string;
  text: string;
  returns: "int" | "int[]";
  run: (vals: number[], l: number[]) => JsonValue;
}[] = [
  {
    id: "list",
    name: "Values That",
    text: "Return these values in ascending order.",
    returns: "int[]",
    run: (v) => [...v].sort((a, b) => a - b),
  },
  {
    id: "count",
    name: "How Many Values",
    text: "Return how many such values there are.",
    returns: "int",
    run: (v) => v.length,
  },
  {
    id: "sum",
    name: "Add Up Values That",
    text: "Return the sum of these values, each counted once.",
    returns: "int",
    run: (v) => sum(v),
  },
  {
    id: "first",
    name: "First to",
    text: "Return the one of these values that stands first in `nums`, or -1 if there is none.",
    returns: "int",
    run: (v, l) => l.find((x) => v.includes(x)) ?? -1,
  },
  {
    id: "largest",
    name: "Largest of Those That",
    text: "Return the largest of these values, or -1 if there is none.",
    returns: "int",
    run: (v) => Math.max(-1, ...v),
  },
  {
    id: "keep",
    name: "Keep Only Those That",
    text: "Return `nums` with all other values removed. The order stays.",
    returns: "int[]",
    run: (v, l) => l.filter((x) => v.includes(x)),
  },
];
const counting = (): Problem[] =>
  OFTEN.flatMap((often) =>
    TELL.map((tell) =>
      problem<[number[]]>({
        slug: `hash-often-${often.id}-${tell.id}`,
        title: `${tell.name} ${often.name}`,
        level: often.id === "unique-count" ? "medium" : "easy",
        module: 1,
        tags: ["hash map", "counting"],
        text: `Look at the different values in \`nums\` that ${often.text}. ${tell.text}`,
        name: "solve",
        params: [["nums", "int[]", ints(1, 9, { small: [7, 11] })]],
        returns: tell.returns,
        solve: (l) => {
          const by = tally(l);
          const all = [...by.values()];
          return tell.run(
            [...by].filter(([, c]) => often.ok(c, all)).map(([v]) => v),
            l,
          );
        },
        hints: [
          "Count first, ask afterwards: two walks.",
          "A map from value to count takes one walk.",
          often.id === "unique-count"
            ? "Then count the counts."
            : "Then walk over the map, or over the list once more when order matters.",
        ],
        mistake: "Counting each value again with an inner loop.",
        aim: "O(n)",
      }),
    ),
  );

/* --------------------------------------------------------------------------------- Groups */

const KEYS: { id: string; name: string; text: string; of: (v: number) => number }[] = [
  { id: "digit-sum", name: "Digit Sum", text: "the sum of its digits", of: (v) => sum(digits(v)) },
  { id: "last", name: "Last Digit", text: "its last digit", of: (v) => v % 10 },
  { id: "first", name: "First Digit", text: "its first digit", of: (v) => digits(v)[0] ?? 0 },
  {
    id: "length",
    name: "Number of Digits",
    text: "how many digits it has",
    of: (v) => digits(v).length,
  },
  { id: "mod3", name: "Remainder by 3", text: "its remainder when divided by 3", of: (v) => v % 3 },
  {
    id: "bits",
    name: "Number of 1 Bits",
    text: "how many 1s it has in binary",
    of: (v) => [...v.toString(2)].filter((b) => b === "1").length,
  },
  {
    id: "largest-digit",
    name: "Largest Digit",
    text: "its largest digit",
    of: (v) => Math.max(...digits(v)),
  },
  {
    id: "product",
    name: "Digit Product",
    text: "the product of its digits",
    of: (v) => digits(v).reduce((a, b) => a * b, 1),
  },
  { id: "mod7", name: "Remainder by 7", text: "its remainder when divided by 7", of: (v) => v % 7 },
  {
    id: "spread",
    name: "Digit Spread",
    text: "its largest digit minus its smallest one",
    of: (v) => Math.max(...digits(v)) - Math.min(...digits(v)),
  },
  {
    id: "square-floor",
    name: "Whole Square Root",
    text: "its square root, rounded down",
    of: (v) => Math.floor(Math.sqrt(v)),
  },
  {
    id: "tens",
    name: "Decade",
    text: "its decade: 0 to 9, 10 to 19, 20 to 29 and so on",
    of: (v) => Math.floor(v / 10),
  },
];
const GROUP_ASKS: {
  id: string;
  name: string;
  text: string;
  returns: "int" | "int[]";
  run: (g: Map<number, number[]>) => JsonValue;
  hint: string;
}[] = [
  {
    id: "groups",
    name: "How Many Groups by",
    text: "Return how many groups there are.",
    returns: "int",
    run: (g) => g.size,
    hint: "A set of keys is enough.",
  },
  {
    id: "largest",
    name: "Largest Group by",
    text: "Return the size of the largest group.",
    returns: "int",
    run: (g) => Math.max(...[...g.values()].map((l) => l.length)),
    hint: "A map from key to count.",
  },
  {
    id: "richest",
    name: "Richest Group by",
    text: "Return the largest sum a group has.",
    returns: "int",
    run: (g) => Math.max(...[...g.values()].map(sum)),
    hint: "A map from key to sum.",
  },
  {
    id: "best-two",
    name: "Best Two From a Group by",
    text: "Choose two numbers from the same group and return their largest sum, or -1 if no group has two.",
    returns: "int",
    run: (g) =>
      Math.max(
        -1,
        ...[...g.values()]
          .filter((l) => l.length > 1)
          .map((l) => {
            const s = [...l].sort((a, b) => b - a);
            return (s[0] ?? 0) + (s[1] ?? 0);
          }),
      ),
    hint: "For each key, keep only the largest number so far.",
  },
  {
    id: "alone",
    name: "Alone in Their Group by",
    text: "Return the numbers that are the only one in their group, in ascending order.",
    returns: "int[]",
    run: (g) =>
      [...g.values()]
        .filter((l) => l.length === 1)
        .flat()
        .sort((a, b) => a - b),
    hint: "Count the keys, then walk again.",
  },
  {
    id: "champions",
    name: "Champions by",
    text: "Return the largest number of each group, ordered by the group's key from small to large.",
    returns: "int[]",
    run: (g) => [...g].sort((a, b) => a[0] - b[0]).map(([, l]) => Math.max(...l)),
    hint: "A map from key to the largest so far. Sort the keys at the end.",
  },
  {
    id: "spread",
    name: "Widest Spread in a Group by",
    text: "Return the largest difference between two numbers of the same group. A group of one has the difference 0.",
    returns: "int",
    run: (g) => Math.max(...[...g.values()].map((l) => Math.max(...l) - Math.min(...l))),
    hint: "For each key keep the smallest and the largest number.",
  },
];
const grouping = (): Problem[] =>
  KEYS.flatMap((key) =>
    GROUP_ASKS.map((ask) =>
      problem<[number[]]>({
        slug: `hash-group-${key.id}-${ask.id}`,
        title: `${ask.name} ${key.name}`,
        level: ask.id === "groups" || ask.id === "largest" ? "easy" : "medium",
        module: 1,
        tags: ["hash map", "grouping"],
        text: `Put the numbers of \`nums\` into groups. A number's group is decided by ${key.text}. ${ask.text}`,
        name: "solve",
        params: [["nums", "int[]", ints(1, key.id === "length" ? 1200 : 99, { small: [6, 10] })]],
        returns: ask.returns,
        solve: (l) => {
          const g = new Map<number, number[]>();
          for (const v of l) g.set(key.of(v), [...(g.get(key.of(v)) ?? []), v]);
          return ask.run(g);
        },
        hints: [
          "Write a small function that gives a number's key.",
          ask.hint,
          "Fill the map in one walk, then read the answer from it.",
        ],
        mistake: "Comparing every number with every other one.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------- Stretches by prefix */

const pieces = (l: number[]) =>
  l.flatMap((_, i) => l.slice(i).map((_, d) => l.slice(i, i + d + 1)));
const CONDS: {
  id: string;
  name: string;
  text: string;
  ok: (s: number[], k: number) => boolean;
  k: boolean;
  key: string;
  gen: ReturnType<typeof ints>;
}[] = [
  {
    id: "sum",
    name: "That Sum to K",
    text: "whose sum is `k`",
    ok: (s, k) => sum(s) === k,
    k: true,
    key: "A stretch has the sum k when two running sums differ by k.",
    gen: ints(-4, 6, { small: [6, 9], most: 120 }),
  },
  {
    id: "multiple",
    name: "That Sum to a Multiple of K",
    text: "whose sum can be divided by `k`",
    ok: (s, k) => mod(sum(s), k) === 0,
    k: true,
    key: "Two running sums with the same remainder by k. Make negative remainders positive.",
    gen: ints(-9, 9, { small: [6, 9], most: 120 }),
  },
  {
    id: "zero",
    name: "That Cancel Out",
    text: "whose sum is 0",
    ok: (s) => sum(s) === 0,
    k: false,
    key: "The same running sum twice means that everything between them adds up to 0.",
    gen: ints(-4, 4, { small: [6, 9], most: 120 }),
  },
  {
    id: "balance",
    name: "With as Many Odd as Even",
    text: "that hold as many odd numbers as even ones",
    ok: (s) => s.filter((v) => v % 2).length * 2 === s.length,
    k: false,
    key: "Count +1 for odd and -1 for even: now you look for the sum 0.",
    gen: ints(0, 9, { small: [6, 9], most: 120 }),
  },
  {
    id: "k-odd",
    name: "With Exactly K Odd Numbers",
    text: "that hold exactly `k` odd numbers",
    ok: (s, k) => s.filter((v) => v % 2).length === k,
    k: true,
    key: "Turn odd into 1 and even into 0: now you look for the sum k.",
    gen: ints(0, 9, { small: [6, 9], most: 120 }),
  },
  {
    id: "xor",
    name: "That XOR to K",
    text: "whose XOR is `k`",
    ok: (s, k) => s.reduce((a, b) => a ^ b, 0) === k,
    k: true,
    key: "Two running XORs, combined with XOR, give the stretch between them.",
    gen: ints(0, 7, { small: [6, 9], most: 120 }),
  },
  {
    id: "average",
    name: "With the Average K",
    text: "whose average is exactly `k`",
    ok: (s, k) => sum(s) === k * s.length,
    k: true,
    key: "Take k away from every number: now you look for the sum 0.",
    gen: ints(0, 9, { small: [6, 9], most: 120 }),
  },
  {
    id: "length",
    name: "That Sum to Their Length",
    text: "whose sum equals their length",
    ok: (s) => sum(s) === s.length,
    k: false,
    key: "Take 1 away from every number: now you look for the sum 0.",
    gen: ints(-1, 3, { small: [6, 9], most: 120 }),
  },
];
const PIECE_ASKS: {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  how: string;
  run: (p: number[][]) => JsonValue;
  returns: "int" | "bool";
}[] = [
  {
    id: "count",
    name: "Count Stretches",
    text: "Return how many there are.",
    level: "medium",
    how: "Keep how often each running value has come. Don't forget the empty beginning: it came once.",
    run: (p) => p.length,
    returns: "int",
  },
  {
    id: "longest",
    name: "Longest Stretch",
    text: "Return the length of the longest one, or 0 if there is none.",
    level: "medium",
    how: "Keep the **first** index at which each running value stood.",
    run: (p) => Math.max(0, ...p.map((s) => s.length)),
    returns: "int",
  },
  {
    id: "shortest",
    name: "Shortest Stretch",
    text: "Return the length of the shortest one, or 0 if there is none.",
    level: "medium",
    how: "Keep the **last** index at which each running value stood.",
    run: (p) => (p.length ? Math.min(...p.map((s) => s.length)) : 0),
    returns: "int",
  },
  {
    id: "any",
    name: "Any Stretch",
    text: "Return true if there is one.",
    level: "easy",
    how: "Stop as soon as a running value fits an earlier one.",
    run: (p) => p.length > 0,
    returns: "bool",
  },
];
const prefixes = (): Problem[] =>
  CONDS.flatMap((cond) =>
    PIECE_ASKS.map((ask) => {
      const base = {
        slug: `hash-piece-${cond.id}-${ask.id}`,
        title: `${ask.name} ${cond.name}`,
        level: ask.level,
        module: 3 as const,
        tags: ["hash map", "prefix sums"],
        text: `A stretch is one or more neighbours in \`nums\`. We want the stretches ${cond.text}. ${ask.text}`,
        name: "solve",
        returns: ask.returns,
        hints: [
          "Write the running value for each place, beginning with the one before the first number.",
          cond.key,
          ask.how,
        ] as [string, string, string],
        mistake: "Forgetting that a stretch may begin at index 0.",
        aim: "O(n)",
      };
      return cond.k
        ? problem<[number[], number]>({
            ...base,
            params: [
              ["nums", "int[]", cond.gen],
              ["k", "int", whole(cond.id === "multiple" ? 2 : 1, 6)],
            ],
            solve: (l, k) => ask.run(pieces(l).filter((s) => cond.ok(s, k))),
          })
        : problem<[number[]]>({
            ...base,
            params: [["nums", "int[]", cond.gen]],
            solve: (l) => ask.run(pieces(l).filter((s) => cond.ok(s, 0))),
          });
    }),
  );

/* ------------------------------------------------------------------------------------ Two lists */

const UNION: {
  id: string;
  name: string;
  text: string;
  run: (a: number[], b: number[]) => number[];
}[] = [
  {
    id: "both",
    name: "In Both Lists",
    text: "all different values that stand in both lists",
    run: (a, b) => [...new Set(a)].filter((v) => b.includes(v)),
  },
  {
    id: "either",
    name: "In Either List",
    text: "all different values that stand in at least one list",
    run: (a, b) => [...new Set([...a, ...b])],
  },
  {
    id: "only-first",
    name: "Only in the First List",
    text: "all different values that stand in `a` and not in `b`",
    run: (a, b) => [...new Set(a)].filter((v) => !b.includes(v)),
  },
  {
    id: "one-side",
    name: "In Exactly One List",
    text: "all different values that stand in one list and not in the other",
    run: (a, b) => [...new Set([...a, ...b])].filter((v) => a.includes(v) !== b.includes(v)),
  },
  {
    id: "shared-copies",
    name: "Shared, Copies Included",
    text: "the values both lists share, each as often as it stands in the list that has fewer of it",
    run: (a, b) =>
      [...new Set(a)].flatMap((v) =>
        Array<number>(
          Math.min(a.filter((x) => x === v).length, b.filter((x) => x === v).length),
        ).fill(v),
      ),
  },
  {
    id: "left-over",
    name: "Left Over",
    text: "what's left of `a` after each number of `b` has taken away one copy of itself, where there is one",
    run: (a, b) => {
      const l = [...a];
      for (const v of b) {
        const i = l.indexOf(v);
        if (i >= 0) l.splice(i, 1);
      }
      return l;
    },
  },
];
const LIST_ASKS = [
  {
    id: "list",
    name: "",
    text: "in ascending order",
    returns: "int[]",
    run: (l: number[]) => [...l].sort((a, b) => a - b),
  },
  { id: "count", name: "Count: ", text: "", returns: "int", run: (l: number[]) => l.length },
  { id: "sum", name: "Sum: ", text: "", returns: "int", run: (l: number[]) => sum(l) },
  {
    id: "max",
    name: "Largest: ",
    text: "",
    returns: "int",
    run: (l: number[]) => Math.max(-1, ...l),
  },
] as const;
const twoLists = (): Problem[] =>
  UNION.flatMap((set) =>
    LIST_ASKS.map((ask) =>
      problem<[number[], number[]]>({
        slug: `hash-two-${set.id}-${ask.id}`,
        title: `${ask.name}${set.name}`,
        level: "easy",
        module: 1,
        tags: ["sets", "two lists"],
        text: `Two lists of numbers, \`a\` and \`b\`. Take ${set.text}. ${ask.id === "list" ? "Return them in ascending order." : ask.id === "count" ? "Return how many numbers that is." : ask.id === "sum" ? "Return their sum." : "Return the largest, or -1 if there is none."}`,
        name: "solve",
        params: [
          ["a", "int[]", ints(1, 12, { small: [5, 8], most: 400 })],
          ["b", "int[]", ints(1, 12, { small: [4, 7], most: 400 })],
        ],
        returns: ask.returns,
        solve: (a, b) => ask.run(set.run(a, b)) as JsonValue,
        hints: [
          "Asking a set whether it holds a value takes one step, however large it is.",
          set.id === "shared-copies" || set.id === "left-over"
            ? "Copies matter here, so you need counts and not a set."
            : "Turn one list, or both, into a set.",
          "Test a value that stands twice in one of the lists.",
        ],
        mistake: "Searching the whole second list for each number of the first.",
        aim: "O(n + m)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------- Words and logs */

const key = (w: string) => [...w].sort().join("");
const wordWork = (): Problem[] => {
  const pool =
    "eat tea ate tan nat bat tab arc car dog god good level noon seed dees listen silent stone notes tones ab ba abc cab zoo moon mono tool loot".split(
      " ",
    );
  const gen = words({ from: pool, small: [6, 9] });
  const vowels = (w: string) => [...w].filter((c) => "aeiou".includes(c)).join("");
  const kinds: {
    id: string;
    name: string;
    text: string;
    of: (w: string) => string;
    hint: string;
  }[] = [
    {
      id: "anagram",
      name: "Anagrams",
      text: "they're written with the same letters, each equally often",
      of: key,
      hint: "Sorted letters are the same for all of them.",
    },
    {
      id: "letters",
      name: "Words With the Same Letters",
      text: "they use the same set of letters, however often",
      of: (w) => [...new Set(w)].sort().join(""),
      hint: "The sorted set of letters is a key.",
    },
    {
      id: "vowels",
      name: "Words With the Same Vowels",
      text: "their vowels, read from left to right, are the same",
      of: vowels,
      hint: "Take out everything but the vowels.",
    },
    {
      id: "ends",
      name: "Words With the Same Ends",
      text: "they share the first and the last letter",
      of: (w) => `${w[0]}${w.at(-1)}`,
      hint: "Two letters make the key.",
    },
    {
      id: "shape",
      name: "Words of the Same Shape",
      text: "one becomes the other when each letter is swapped for another one, the same way all through, as with `noon` and `deed`",
      of: (w) => [...w].map((c) => w.indexOf(c)).join(","),
      hint: "Replace each letter by the index where it stood first.",
    },
    {
      id: "length",
      name: "Words of the Same Length",
      text: "they have the same number of letters",
      of: (w) => String(w.length),
      hint: "The length is the key.",
    },
  ];
  const asks: {
    id: string;
    name: string;
    text: string;
    returns: "int" | "string[]";
    run: (g: string[][]) => JsonValue;
  }[] = [
    {
      id: "groups",
      name: "How Many Groups of",
      text: "Return how many groups there are.",
      returns: "int",
      run: (g) => g.length,
    },
    {
      id: "largest",
      name: "Largest Group of",
      text: "Return the size of the largest group.",
      returns: "int",
      run: (g) => Math.max(...g.map((l) => l.length)),
    },
    {
      id: "pairs",
      name: "Pairs of",
      text: "Return how many pairs of words stand in the same group.",
      returns: "int",
      run: (g) => sum(g.map((l) => (l.length * (l.length - 1)) / 2)),
    },
    {
      id: "first",
      name: "One of Each:",
      text: "Return the first word of each group, in the order of `words`.",
      returns: "string[]",
      run: (g) => g.map((l) => l[0] ?? ""),
    },
  ];
  const grouped = kinds.flatMap((kind) =>
    asks.map((ask) =>
      problem<[string[]]>({
        slug: `hash-words-${kind.id}-${ask.id}`,
        title: `${ask.name} ${kind.name}`,
        level:
          kind.id === "shape"
            ? "medium"
            : ask.id === "groups" || kind.id === "length"
              ? "easy"
              : "medium",
        module: 1,
        tags: ["hash map", "strings"],
        text: `Two words belong to the same group when ${kind.text}. ${ask.text}`,
        name: "solve",
        params: [["words", "string[]", gen]],
        returns: ask.returns,
        solve: (l) => {
          const g = new Map<string, string[]>();
          for (const w of l) g.set(kind.of(w), [...(g.get(kind.of(w)) ?? []), w]);
          return ask.run([...g.values()]);
        },
        hints: [
          "Find something that's the same for all words of a group and different for others.",
          kind.hint,
          "Use it as the key of a map.",
        ],
        mistake: "Comparing every word with every other one.",
        aim: "O(total letters)",
      }),
    ),
  );
  const plain = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "string[]" | "string" | "bool",
    run: (l: string[]) => JsonValue,
    hint: string,
  ) =>
    problem<[string[]]>({
      slug: `hash-log-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["hash map", "strings"],
      text,
      name: "solve",
      params: [
        [
          "words",
          "string[]",
          words({
            small: [6, 10],
            from: "tea rice lamp tea rice tea pen soap milk pen oil".split(" "),
          }),
        ],
      ],
      returns,
      solve: run,
      hints: [
        "Decide first what the map's key is, and what it keeps for each key.",
        hint,
        "One walk fills it, another reads it.",
      ],
      mistake: "Forgetting how ties are broken.",
      aim: "O(n log n)",
    });
  const order = (l: string[]) => [...tally(l)].sort((a, b) => b[1] - a[1] || cmp(a[0], b[0]));
  return [
    ...grouped,
    plain(
      "ranking",
      "Best Sellers",
      "medium",
      "Each word is one sale. Return the different words, the one sold most often first. Words sold equally often stand in alphabetical order.",
      "string[]",
      (l) => order(l).map(([w]) => w),
      "Sort by the count downwards, then by the word.",
    ),
    plain(
      "top",
      "The Best Seller",
      "easy",
      "Each word is one sale. Return the word sold most often; if several are, the one that comes first in the alphabet.",
      "string",
      (l) => order(l)[0]?.[0] ?? "",
      "Count, then keep the best pair of count and word.",
    ),
    plain(
      "once",
      "Sold Only Once",
      "easy",
      "Return the words that stand exactly once in `words`, in their old order.",
      "string[]",
      (l) => l.filter((w) => l.filter((x) => x === w).length === 1),
      "Count first, then walk again.",
    ),
    plain(
      "first-again",
      "The First to Come Back",
      "easy",
      "Return the word that's the first to appear a second time when you read from the left, or an empty text.",
      "string",
      (l) => l.find((w, i) => l.indexOf(w) < i) ?? "",
      "A set of what you've seen.",
    ),
    plain(
      "same-counts",
      "Is Everything Sold Equally Often?",
      "easy",
      "Return true if all different words appear the same number of times.",
      "bool",
      (l) => new Set(tally(l).values()).size === 1,
      "Count the words, then look at the set of counts.",
    ),
    plain(
      "last-place",
      "Longest Time Between Two Sales",
      "medium",
      "Return the largest distance between two **neighbouring** appearances of the same word, or 0 if no word comes twice.",
      "int",
      (l) =>
        Math.max(
          0,
          ...l.map((w, i) => {
            const j = l.lastIndexOf(w, i - 1);
            return i && j >= 0 ? i - j : 0;
          }),
        ),
      "Remember for each word where it stood last.",
    ),
    plain(
      "receipt",
      "Running Numbers",
      "medium",
      "Files with the same name get a number: the second `tea` becomes `tea(1)`, the third `tea(2)`. Return all names in order.",
      "string[]",
      (l) =>
        l.map((w, i) => {
          const c = l.slice(0, i).filter((x) => x === w).length;
          return c ? `${w}(${c})` : w;
        }),
      "The map says how often the name has come so far.",
    ),
    plain(
      "cover",
      "Shortest Stretch With Everything",
      "hard",
      "Return the length of the shortest stretch of neighbours in `words` that holds every different word at least once.",
      "int",
      (l) => {
        const all = new Set(l).size;
        let best = l.length;
        for (let i = 0; i < l.length; i += 1)
          for (let j = i + all; j <= l.length; j += 1)
            if (new Set(l.slice(i, j)).size === all) {
              best = Math.min(best, j - i);
              break;
            }
        return best;
      },
      "A window that grows on the right and shrinks on the left, with a map of counts.",
    ),
  ];
};

/* ---------------------------------------------------------------------- Chains and other classics */

const classics = (): Problem[] => {
  const steps = [1, 2, 3, 5];
  const chain = (l: number[], d: number) => {
    const s = new Set(l);
    let best = 0;
    for (const v of s)
      if (!s.has(v - d)) {
        let n = 1;
        while (s.has(v + n * d)) n += 1;
        best = Math.max(best, n);
      }
    return best;
  };
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => JsonValue,
    returns: "int" | "int[]" | "bool",
    hint: string,
    gen = ints(1, 25, { small: [6, 10], most: 300 }),
  ) =>
    problem<[number[]]>({
      slug: `hash-idea-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["hash map"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns,
      solve: run,
      hints: [
        "What would you like to look up in one step?",
        hint,
        "Build that map or set first, or while you walk.",
      ],
      mistake: "Sorting when a set answers the question faster.",
      aim: "O(n)",
    });
  return [
    ...steps.map((d) =>
      one(
        `chain-${d}`,
        d === 1 ? "The Longest Chain of Numbers" : `The Longest Chain in Steps of ${d}`,
        "medium",
        `A chain is a set of numbers v, v + ${d}, v + ${2 * d} and so on, all of them in \`nums\` at any place. Return the length of the longest chain.`,
        (l) => chain(l, d),
        "int",
        `Begin to count only at a number v for which v - ${d} isn't there.`,
      ),
    ),
    one(
      "double-chain",
      "The Longest Doubling Chain",
      "medium",
      "A chain is v, 2v, 4v and so on, all of them in `nums` at any place. Return the length of the longest chain.",
      (l) => {
        const s = new Set(l);
        return Math.max(
          ...[...s].map((v) => {
            let n = 1;
            for (let w = 2 * v; s.has(w); w *= 2) n += 1;
            return n;
          }),
        );
      },
      "int",
      "Begin only at numbers whose half isn't there.",
    ),
    one(
      "rank",
      "Everyone's Rank",
      "easy",
      "Replace each number by its rank: 1 for the smallest value, 2 for the next larger one. Equal numbers share a rank.",
      (l) => {
        const s = [...new Set(l)].sort((a, b) => a - b);
        return l.map((v) => s.indexOf(v) + 1);
      },
      "int[]",
      "Sort the different values once and put their ranks into a map.",
    ),
    one(
      "fewer",
      "How Many Are Smaller Than Each?",
      "easy",
      "Return, for each number, how many numbers in `nums` are smaller than it.",
      (l) => l.map((v) => l.filter((x) => x < v).length),
      "int[]",
      "In the sorted list, the first index of a value is the answer.",
    ),
    one(
      "degree",
      "As Common in Less Space",
      "medium",
      "Some value appears most often in `nums`. Return the length of the shortest stretch of neighbours in which some value appears just as often.",
      (l) => {
        const top = Math.max(...tally(l).values());
        return Math.min(
          ...[...tally(l)]
            .filter(([, c]) => c === top)
            .map(([v]) => l.lastIndexOf(v) - l.indexOf(v) + 1),
        );
      },
      "int",
      "Keep for each value: how often, where first, where last.",
      ints(1, 6, { small: [7, 11], most: 300 }),
    ),
    one(
      "remove-half",
      "Half Is Enough",
      "medium",
      "Choose some values and remove every copy of them. Return the smallest number of values you must choose so that at least half of the list is gone.",
      (l) => {
        const c = [...tally(l).values()].sort((a, b) => b - a);
        let gone = 0,
          k = 0;
        while (gone * 2 < l.length) gone += c[k++] ?? 0;
        return k;
      },
      "int",
      "The most common values go first.",
      ints(1, 6, { small: [7, 11], most: 300 }),
    ),
    one(
      "split-pairs",
      "Can They Pair Up?",
      "easy",
      "Return true if the numbers can be split into pairs of equal numbers with nothing left.",
      (l) => [...tally(l).values()].every((c) => c % 2 === 0),
      "bool",
      "Every count must be even.",
      {
        ...ints(1, 4, { small: [6, 8], most: 300 }),
        small: (r) => {
          const half = r.many(r.int(2, 4), () => r.int(1, 6));
          return r.shuffle([...half, ...half, ...(r.int(0, 1) ? [r.int(1, 6)] : [])]);
        },
      },
    ),
    one(
      "steps-three",
      "Rounds of Two or Three",
      "medium",
      "In one round you may remove two or three equal numbers. Return the fewest rounds that empty the list, or -1 if it can't be done.",
      (l) => {
        const c = [...tally(l).values()];
        return c.includes(1) ? -1 : sum(c.map((v) => Math.ceil(v / 3)));
      },
      "int",
      "For a count of c you need c / 3 rounds, rounded up. Only 1 is impossible.",
      ints(1, 4, { small: [8, 12], most: 300 }),
    ),
    one(
      "triples",
      "Triples That Add Up",
      "medium",
      "Count the triples of indexes i < j < k with `nums[i] + nums[j] == nums[k]`.",
      (l) => {
        let n = 0;
        l.forEach((a, i) =>
          l.forEach((b, j) =>
            l.forEach((c, k) => {
              if (i < j && j < k && a + b === c) n += 1;
            }),
          ),
        );
        return n;
      },
      "int",
      "Fix i and j, and count the matching values after j. Or fix k and look among the pairs before it.",
      ints(1, 12, { small: [6, 9], most: 60 }),
    ),
    one(
      "next-same",
      "Where's My Twin?",
      "easy",
      "For each index return the next index with the same value, or -1.",
      (l) => l.map((v, i) => l.indexOf(v, i + 1)),
      "int[]",
      "Walk from the right and remember where each value stood last.",
      ints(1, 6, { small: [6, 9] }),
    ),
    one(
      "fraction",
      "Pairs With the Same Shape",
      "medium",
      "Take `nums` as rectangles: the first two numbers are the sides of one, the next two of another, and so on (a last number alone is ignored). Return how many pairs of rectangles have the same ratio of first to second side.",
      (l) => {
        const k = Array.from({ length: Math.floor(l.length / 2) }, (_, i) => {
          const a = l[2 * i] ?? 1,
            b = l[2 * i + 1] ?? 1,
            g = gcd(a, b);
          return `${a / g}/${b / g}`;
        });
        return sum([...tally(k).values()].map((c) => (c * (c - 1)) / 2));
      },
      "int",
      "Divide both sides by their largest common divisor: that pair is a safe key. A division isn't.",
      ints(1, 6, { small: [8, 12], most: 300 }),
    ),
  ];
};

export const HASHING: Family[] = [
  family("dsa_hashing", "Counting values", counting),
  family("dsa_hashing", "Groups by a key", grouping),
  family("dsa_hashing", "Two lists", twoLists),
  family("dsa_hashing", "Groups of words", wordWork),
  family("dsa_hashing", "Pairs", pairs),
  family("dsa_hashing", "Stretches and running values", prefixes),
  family("dsa_hashing", "Chains and other ideas", classics),
];
