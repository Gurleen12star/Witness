import type { Difficulty, JsonValue } from "@witness/shared";
import {
  cmp,
  digits,
  family,
  gcd,
  ints,
  made,
  problem,
  sum,
  whole,
  words,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const by = (a: number, b: number) => a - b;
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/* ------------------------------------------------------------------------ Questions of place */

type Ask = {
  id: string;
  name: string;
  text: string;
  run: (l: number[], x: number) => number;
  hint: string;
  twins: boolean;
};
const PLACES: Ask[] = [
  {
    id: "find",
    name: "Find X",
    text: "Return an index at which `x` stands, or -1. No number stands there twice.",
    run: (l, x) => l.indexOf(x),
    hint: "Too small: go on in the half with larger numbers. Too large: in the other one.",
    twins: false,
  },
  {
    id: "first",
    name: "First Place of X",
    text: "Return the first index at which `x` stands, or -1.",
    run: (l, x) => l.indexOf(x),
    hint: "When you find x, note the index and go on searching to the left.",
    twins: true,
  },
  {
    id: "last",
    name: "Last Place of X",
    text: "Return the last index at which `x` stands, or -1.",
    run: (l, x) => l.lastIndexOf(x),
    hint: "When you find x, note the index and go on searching to the right.",
    twins: true,
  },
  {
    id: "count",
    name: "How Often Is X There?",
    text: "Return how often `x` stands in the list.",
    run: (l, x) => l.filter((v) => v === x).length,
    hint: "Two searches: the first place that's at least x, and the first that's more than x.",
    twins: true,
  },
  {
    id: "less",
    name: "How Many Are Smaller?",
    text: "Return how many numbers are less than `x`.",
    run: (l, x) => l.filter((v) => v < x).length,
    hint: "In a sorted list that's the place of the first number that's at least x.",
    twins: true,
  },
  {
    id: "more",
    name: "How Many Are Larger?",
    text: "Return how many numbers are greater than `x`.",
    run: (l, x) => l.filter((v) => v > x).length,
    hint: "Find the first number greater than x and count from there.",
    twins: true,
  },
  {
    id: "floor",
    name: "Largest Not Above X",
    text: "Return the largest number that isn't greater than `x`, or -1000 if there is none.",
    run: (l, x) => Math.max(-1000, ...l.filter((v) => v <= x)),
    hint: "Every number up to x is a candidate: note it, and look for a larger one.",
    twins: true,
  },
  {
    id: "ceil",
    name: "Smallest Not Below X",
    text: "Return the smallest number that isn't less than `x`, or 1000 if there is none.",
    run: (l, x) => Math.min(1000, ...l.filter((v) => v >= x)),
    hint: "Every number from x on is a candidate: note it, and look for a smaller one.",
    twins: true,
  },
  {
    id: "near",
    name: "The Number Nearest to X",
    text: "Return the number with the smallest difference to `x`; if two are equally near, the smaller one.",
    run: (l, x) => [...l].sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || a - b)[0] ?? 0,
    hint: "Find the first number that isn't smaller than x. The answer is that one or the one before it.",
    twins: true,
  },
];
const SHAPES: {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  bend: (l: number[], cut: number) => number[];
  hint: string;
}[] = [
  {
    id: "up",
    name: "",
    text: "`nums` is sorted in ascending order.",
    level: "easy",
    bend: (l) => l,
    hint: "Look at the middle and throw one half away.",
  },
  {
    id: "down",
    name: " Going Down",
    text: "`nums` is sorted in **descending** order.",
    level: "easy",
    bend: (l) => [...l].reverse(),
    hint: "Everything is turned round: small numbers stand on the right.",
  },
  {
    id: "turned",
    name: " in a Rotated List",
    text: "`nums` was sorted in ascending order with no number twice. Then some numbers from its start were moved to its end.",
    level: "medium",
    bend: (l, c) => {
      const u = [...new Set(l)];
      const k = c % u.length;
      return [...u.slice(k), ...u.slice(0, k)];
    },
    hint: "At least one half around the middle is still sorted. Is x inside that one?",
  },
  {
    id: "peak",
    name: " on a Mountain",
    text: "`nums` rises strictly up to a top and falls strictly after it. No number stands in it twice.",
    level: "medium",
    bend: (l, c) => {
      const u = [...new Set(l)];
      const left = u.filter((_, i) => (i * 7 + c) % 3 !== 0 || i === u.length - 1);
      return [...left, ...u.filter((v) => !left.includes(v)).reverse()];
    },
    hint: "Find the top first. Then you have one rising and one falling list.",
  },
];
const placeOf = (): Problem[] =>
  SHAPES.flatMap((shape) =>
    PLACES.filter(
      (ask) =>
        shape.id === "up" || shape.id === "down" || !["last", "count", "first"].includes(ask.id),
    ).map((ask) => {
      const plain = ints(-20, 40, {
        small: [6, 10],
        sorted: true,
        distinct: !ask.twins || shape.id !== "up",
        most: 900,
      });
      const small = ints(-20, 40, { small: [7, 10], sorted: true, most: 60 });
      const bent: Gen<number[]> = {
        say: `1 to 900 whole numbers from -5,000 to 5,000`,
        small: (r) =>
          shape.bend(
            ask.twins && shape.id === "down"
              ? r.many(r.int(6, 9), () => r.int(0, 9)).sort(by)
              : [...new Set(small.small(r))],
            r.int(1, 5),
          ),
        big: (r) =>
          shape.bend([...new Set(r.many(900, () => r.int(-5000, 5000)))].sort(by), r.int(50, 700)),
        edges: [[4], [2, 5].map((v) => v)],
      };
      const twins: Gen<number[]> = {
        ...plain,
        small: (r) => r.many(r.int(6, 10), () => r.int(0, 9)).sort(by),
        big: (r) => r.many(900, () => r.int(0, 60)).sort(by),
        say: "1 to 900 whole numbers from 0 to 60, in ascending order",
      };
      return problem<[number[], number]>({
        slug: `bin-${shape.id}-${ask.id}`,
        title: ask.name + shape.name,
        level: shape.level,
        module: shape.id === "up" || shape.id === "down" ? 1 : 2,
        tags: ["binary search"],
        text: `${shape.text} ${ask.text}`,
        name: "search",
        params: [
          ["nums", "int[]", shape.id === "up" ? (ask.twins ? twins : plain) : bent],
          ["x", "int", whole(-2, 12, 40)],
        ],
        returns: "int",
        fit: ([l, x]) => [
          shape.id === "peak" || shape.id === "turned" ? [...new Set(l)] : l,
          x % 3 === 0 ? (l[Math.abs(x) % l.length] ?? x) : x,
        ],
        solve: (l, x) => ask.run(l, x),
        hints: [
          shape.hint,
          ask.hint,
          "Say what stays true about `left` and `right` in every round. Then the borders come out right.",
        ],
        mistake:
          "A loop that never ends, because `left = middle` doesn't move when two numbers are left.",
        aim: "O(log n)",
      });
    }),
  );

/* -------------------------------------------------------------------------- Bends, tops and gaps */

const special = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => JsonValue,
    returns: "int" | "bool",
    hint: string,
    gen: Gen<number[]>,
  ) =>
    problem<[number[]]>({
      slug: `bin-odd-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["binary search"],
      text,
      name: "search",
      params: [["nums", "int[]", gen]],
      returns,
      solve: run,
      hints: [
        "What does the number in the middle tell you about where the answer is?",
        hint,
        "One half always goes.",
      ],
      mistake: "Reading past an end of the list.",
      aim: "O(log n)",
    });
  const turned: Gen<number[]> = {
    say: "1 to 900 different whole numbers: a sorted list, rotated",
    small: (r) => {
      const l = [...new Set(r.many(r.int(6, 9), () => r.int(-9, 40)))].sort(by);
      const k = r.int(0, l.length - 1);
      return [...l.slice(k), ...l.slice(0, k)];
    },
    big: (r) => {
      const l = [...new Set(r.many(900, () => r.int(-5000, 5000)))].sort(by);
      const k = r.int(0, 800);
      return [...l.slice(k), ...l.slice(0, k)];
    },
    edges: [[3], [5, 2]],
  };
  const hill: Gen<number[]> = {
    say: "3 to 900 numbers that rise strictly and then fall strictly",
    small: (r) => {
      const l = [...new Set(r.many(r.int(6, 9), () => r.int(0, 40)))].sort(by);
      const a = l.filter((_, i) => i % 2 === 0 || i === l.length - 1);
      return [...a, ...l.filter((v) => !a.includes(v)).reverse()];
    },
    big: (r) => {
      const l = [...new Set(r.many(900, () => r.int(0, 9999)))].sort(by);
      const a = l.filter((_, i) => i % 3 === 0 || i === l.length - 1);
      return [...a, ...l.filter((v) => !a.includes(v)).reverse()];
    },
    edges: [[1, 5, 2]],
  };
  const pairsGen: Gen<number[]> = {
    say: "a sorted list in which every number stands twice, except one",
    small: (r) => {
      const u = [...new Set(r.many(r.int(3, 5), () => r.int(0, 30)))].sort(by);
      const x = r.pick(u);
      return u.flatMap((v) => (v === x ? [v] : [v, v]));
    },
    big: (r) => {
      const u = [...new Set(r.many(400, () => r.int(0, 9999)))].sort(by);
      const x = r.pick(u);
      return u.flatMap((v) => (v === x ? [v] : [v, v]));
    },
    edges: [[4], [1, 1, 2]],
  };
  const missing: Gen<number[]> = {
    say: "1 to 900 different numbers above 0, in ascending order",
    small: (r) => [...new Set(r.many(r.int(5, 8), () => r.int(1, 14)))].sort(by),
    big: (r) => [...new Set(r.many(800, () => r.int(1, 1500)))].sort(by),
    edges: [[1], [2]],
  };
  const ones: Gen<number[]> = {
    say: "1 to 900 numbers: some 0, then some 1",
    small: (r) => {
      const n = r.int(5, 9),
        k = r.int(0, n);
      return span(1, n).map((i) => (i > k ? 1 : 0));
    },
    big: (r) => {
      const k = r.int(0, 900);
      return span(1, 900).map((i) => (i > k ? 1 : 0));
    },
    edges: [[0], [1]],
  };
  const fixedGen: Gen<number[]> = {
    say: "1 to 900 different numbers in ascending order",
    small: (r) => [...new Set(r.many(r.int(5, 8), () => r.int(-4, 9)))].sort(by),
    big: (r) => {
      const o = r.int(5, 200);
      return span(0, 899).map((i) => (i < 300 ? i - o : i));
    },
    edges: [[0], [5]],
  };
  return [
    one(
      "bend",
      "How Far Was It Rotated?",
      "medium",
      "`nums` was sorted in ascending order with no number twice. Then its first k numbers were moved to its end. Return the index of the smallest number.",
      (l) => l.indexOf(Math.min(...l)),
      "int",
      "Compare the middle with the last number: if it's larger, the smallest lies to the right.",
      turned,
    ),
    one(
      "smallest",
      "The Smallest in a Rotated List",
      "medium",
      "`nums` was sorted in ascending order with no number twice. Then some numbers were moved from its start to its end. Return the smallest number.",
      (l) => Math.min(...l),
      "int",
      "Compare the middle with the last number.",
      turned,
    ),
    one(
      "largest",
      "The Largest in a Rotated List",
      "medium",
      "`nums` was sorted in ascending order with no number twice. Then some numbers were moved from its start to its end. Return the largest number.",
      (l) => Math.max(...l),
      "int",
      "It stands right before the smallest.",
      turned,
    ),
    one(
      "top",
      "The Top of the Mountain",
      "easy",
      "`nums` rises strictly and then falls strictly. Return the index of its largest number.",
      (l) => l.indexOf(Math.max(...l)),
      "int",
      "If the next number is larger, you're still climbing: the top is to the right.",
      hill,
    ),
    one(
      "climb",
      "Longer Up or Down?",
      "easy",
      "`nums` rises strictly and then falls strictly. Return the number of steps up minus the number of steps down.",
      (l) => 2 * l.indexOf(Math.max(...l)) - (l.length - 1),
      "int",
      "Everything follows from the place of the top.",
      hill,
    ),
    one(
      "single",
      "The One Without a Twin",
      "medium",
      "`nums` is sorted. Every number stands in it twice, except one. Return that one.",
      (l) => l.find((v) => l.indexOf(v) === l.lastIndexOf(v)) ?? 0,
      "int",
      "Before the single one, pairs begin at even indexes; behind it, at odd ones.",
      pairsGen,
    ),
    one(
      "ones",
      "Count the Ones",
      "easy",
      "`nums` holds some 0 followed by some 1. Return how many 1 there are.",
      (l) => sum(l),
      "int",
      "Find the first 1.",
      ones,
    ),
    one(
      "fixed",
      "A Number at Its Own Index",
      "easy",
      "`nums` is sorted, with no number twice. Return the smallest index i with `nums[i] == i`, or -1.",
      (l) => l.findIndex((v, i) => v === i),
      "int",
      "`nums[i] - i` never falls. You look for the first 0.",
      fixedGen,
    ),
    one(
      "first-gap",
      "The First Missing Number",
      "easy",
      "`nums` is sorted, holds different numbers above 0, and could begin 1, 2, 3 and so on. Return the smallest number from 1 on that's missing.",
      (l) => {
        let v = 1;
        while (l.includes(v)) v += 1;
        return v;
      },
      "int",
      "Nothing is missing up to index i exactly when `nums[i] == i + 1`.",
      missing,
    ),
    one(
      "odd-start",
      "More Than Half?",
      "medium",
      "`nums` is sorted. Return true if its middle number fills more than half of it.",
      (l) => {
        const m = l[Math.floor(l.length / 2)];
        return l.filter((v) => v === m).length * 2 > l.length;
      },
      "bool",
      "Only the number in the middle can. Find its first place and look half a length further.",
      {
        say: "1 to 900 whole numbers from 0 to 60, in ascending order",
        small: (r) => r.many(r.int(5, 9), () => (r.int(0, 1) ? 5 : r.int(1, 8))).sort(by),
        big: (r) => r.many(900, () => (r.int(0, 1) ? 30 : r.int(0, 60))).sort(by),
        edges: [[1], [1, 1, 2, 2]],
      },
    ),
    ...[1, 2, 3, 5].map((k) =>
      problem<[number[], number]>({
        slug: `bin-odd-missing-${k}`,
        title: k === 1 ? "The K-th Missing Number" : `The K-th Missing Multiple of ${k}`,
        level: "medium",
        module: 2,
        tags: ["binary search"],
        text: `\`nums\` is sorted and holds different multiples of ${k}, all above 0. Count the multiples of ${k} from ${k} on that are **missing**, and return the \`k\`-th one.`,
        name: "missing",
        params: [
          [
            "nums",
            "int[]",
            { ...missing, say: `1 to 900 different multiples of ${k}, in ascending order` },
          ],
          ["k", "int", whole(1, 6, 900)],
        ],
        returns: "int",
        fit: ([l, q]) => [l.map((v) => v * k), q],
        solve: (l, q) => {
          const s = new Set(l);
          let v = 0;
          for (let f = 0; f < q;) {
            v += k;
            if (!s.has(v)) f += 1;
          }
          return v;
        },
        hints: [
          "How many are missing before `nums[i]`? You can tell without a loop.",
          k === 1
            ? "`nums[i] - (i + 1)` numbers are missing before it."
            : `\`nums[i] / ${k} - (i + 1)\` are missing before it.`,
          "Find the first index where at least k are missing.",
        ],
        mistake: "Forgetting that the answer may lie behind the last number.",
        aim: "O(log n)",
      }),
    ),
  ];
};

/* ---------------------------------------------------------------------------- Searching for the answer */

type Guess = {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  least: boolean;
  from: number;
  to: (l: number[], k: number) => number;
  ok: (l: number[], k: number, x: number) => boolean;
  none?: number;
  gen?: Gen<number[]>;
  k?: [number, number, number];
  hint: string;
};
const parts = (l: number[], most: number) => {
  let n = 1,
    s = 0;
  for (const v of l) {
    if (s + v > most) {
      n += 1;
      s = 0;
    }
    s += v;
  }
  return n;
};
const GUESSES: Guess[] = [
  {
    id: "ship",
    name: "Ships in K Days",
    text: "Parcels with the weights `nums` go on a belt in this order. Each day one ship leaves with the next parcels. Return the smallest load a ship must be able to carry so that all are gone within `k` days.",
    level: "medium",
    least: true,
    from: 1,
    to: sum,
    ok: (l, k, x) => x >= Math.max(...l) && parts(l, x) <= k,
    hint: "With a given load, fill each day greedily and count the days.",
  },
  {
    id: "pages",
    name: "Pages for K Readers",
    text: "Books with `nums[i]` pages stand in a row. `k` readers each take some books that stand side by side; every book is read, and a reader may get none. Return the smallest possible number of pages for the reader who has the most.",
    level: "medium",
    least: true,
    from: 1,
    to: sum,
    ok: (l, k, x) => x >= Math.max(...l) && parts(l, x) <= k,
    hint: "With a given limit, how many readers do you need?",
  },
  {
    id: "speed",
    name: "How Fast Must She Read?",
    text: "There are piles of `nums[i]` letters. In an hour she reads x letters of one pile; if fewer are left there, the rest of the hour is lost. Return the smallest x with which she's done in `k` + n hours, where n is the number of piles.",
    level: "medium",
    least: true,
    from: 1,
    to: (l) => Math.max(...l),
    ok: (l, k, x) => sum(l.map((v) => Math.ceil(v / x))) <= k + l.length,
    hint: "A pile takes v / x hours, rounded up.",
  },
  {
    id: "divisor",
    name: "The Smallest Divisor",
    text: "Divide every number of `nums` by x, round each result up, and add them. Return the smallest x for which the sum is at most n + `k`, where n is the number of numbers.",
    level: "medium",
    least: true,
    from: 1,
    to: (l) => Math.max(...l),
    ok: (l, k, x) => sum(l.map((v) => Math.ceil(v / x))) <= l.length + k,
    hint: "A larger divisor never makes the sum larger.",
  },
  {
    id: "rope",
    name: "K Equal Pieces of Rope",
    text: "You have ropes of the lengths `nums`. Cut them so that you get at least `k` pieces of the same whole length. Return the largest length you can reach, or 0.",
    level: "medium",
    least: false,
    from: 1,
    to: (l) => Math.max(...l),
    none: 0,
    ok: (l, k, x) => sum(l.map((v) => Math.floor(v / x))) >= k,
    hint: "A rope gives v / x pieces, rounded down.",
  },
  {
    id: "saw",
    name: "Set the Saw",
    text: "Trees have the heights `nums`. A saw at height x cuts off all that's above it. Return the largest x with which you get at least `k` metres of wood together. (There's always enough wood.)",
    level: "medium",
    least: false,
    from: 0,
    to: (l) => Math.max(...l),
    none: 0,
    ok: (l, k, x) => sum(l.map((v) => Math.max(0, v - x))) >= Math.min(k, sum(l)),
    hint: "The lower the saw, the more wood.",
  },
  {
    id: "apart",
    name: "As Far Apart as Possible",
    text: "There are seats at the places `nums` on a line. Put `k` people on different seats so that the smallest distance between two of them is as large as possible, and return that distance.",
    level: "medium",
    least: false,
    from: 0,
    to: (l) => Math.max(...l),
    none: 0,
    k: [2, 4, 40],
    gen: ints(1, 60, { least: 4, small: [5, 8], distinct: true, most: 60 }),
    ok: (l, k, x) => {
      let n = 0,
        last = -Infinity;
      for (const v of [...l].sort(by))
        if (v - last >= x) {
          n += 1;
          last = v;
        }
      return n >= k;
    },
    hint: "Sort. With a given distance, take the first seat, then always the next one that's far enough.",
  },
  {
    id: "machines",
    name: "K Toys, Several Machines",
    text: "Machine i makes one toy every `nums[i]` minutes, and all run at once. Return after how many minutes at least `k` toys are finished.",
    level: "medium",
    least: true,
    from: 1,
    to: (l, k) => Math.min(...l) * k,
    ok: (l, k, x) => sum(l.map((v) => Math.floor(x / v))) >= k,
    hint: "In x minutes machine i makes x / nums[i] toys, rounded down.",
  },
  {
    id: "largest-sum",
    name: "Split Into K Parts",
    text: "Cut `nums` into at most `k` stretches of neighbours. Return the smallest value that the largest sum of a stretch can have.",
    level: "hard",
    least: true,
    from: 1,
    to: sum,
    ok: (l, k, x) => x >= Math.max(...l) && parts(l, x) <= k,
    hint: "With a given limit, begin a new stretch only when you must.",
  },
  {
    id: "chocolate",
    name: "Sharing Chocolate Fairly",
    text: "A bar has pieces with the sweetness `nums`. Break it into `k` stretches (`k` is at most the number of pieces); you get the least sweet one. Return the largest sweetness you can get.",
    level: "hard",
    least: false,
    from: 0,
    to: sum,
    none: 0,
    k: [2, 3, 30],
    gen: ints(1, 20, { least: 4, small: [5, 8], most: 300 }),
    ok: (l, k, x) => {
      let n = 0,
        s = 0;
      for (const v of l)
        if ((s += v) >= x) {
          n += 1;
          s = 0;
        }
      return n >= k;
    },
    hint: "With a given least sweetness, close a stretch as soon as it's reached. Are there enough?",
  },
  {
    id: "bouquet",
    name: "Bouquets in Bloom",
    text: "Flower i blooms on day `nums[i]`. A bouquet needs two neighbours in bloom, and each flower is used once. Return the first day on which `k` bouquets can be made, or -1.",
    level: "medium",
    least: true,
    from: 1,
    to: (l) => Math.max(...l),
    none: -1,
    k: [1, 3, 100],
    ok: (l, k, x) => {
      let n = 0,
        run = 0;
      for (const v of l) {
        run = v <= x ? run + 1 : 0;
        if (run === 2) {
          n += 1;
          run = 0;
        }
      }
      return n >= k;
    },
    hint: "On a given day, walk along and count pairs of neighbours in bloom.",
  },
  {
    id: "raise",
    name: "Raise the Lowest",
    text: "With each of `k` steps you may add 1 to one number of `nums`. Return the largest value the smallest number can reach.",
    level: "medium",
    least: false,
    from: 1,
    to: (l, k) => Math.min(...l) + k,
    ok: (l, k, x) => sum(l.map((v) => Math.max(0, x - v))) <= k,
    hint: "To bring all up to x costs the sum of x - v over all numbers below x.",
  },
  {
    id: "lower",
    name: "Lower the Highest",
    text: "With each of `k` steps you may take 1 away from one number of `nums`. Return the smallest value the largest number can reach.",
    level: "medium",
    least: true,
    from: -3000,
    to: (l) => Math.max(...l),
    ok: (l, k, x) => sum(l.map((v) => Math.max(0, v - x))) <= k,
    hint: "To bring all down to x costs the sum of v - x over all numbers above x.",
  },
  {
    id: "bags",
    name: "Fewer Balls in a Bag",
    text: "`nums[i]` balls are in bag i. With each of `k` steps you may split one bag into two. Return the smallest size the fullest bag can have at the end.",
    level: "medium",
    least: true,
    from: 1,
    to: (l) => Math.max(...l),
    ok: (l, k, x) => sum(l.map((v) => Math.ceil(v / x) - 1)) <= k,
    hint: "A bag of v needs v / x, rounded up, minus 1 splits.",
  },
  {
    id: "teams",
    name: "K Teams of Different People",
    text: "`nums[i]` people know language i. A team has three people who all know different languages, and everybody is in at most one team. Is x teams possible? Return the largest number of teams, at most `k`.",
    level: "hard",
    least: false,
    from: 1,
    to: (_, k) => k,
    none: 0,
    ok: (l, _, x) => sum(l.map((v) => Math.min(v, x))) >= 3 * x,
    hint: "For x teams, a language can give at most x people.",
  },
];
const guessing = (): Problem[] =>
  GUESSES.map((g) =>
    problem<[number[], number]>({
      slug: `bin-answer-${g.id}`,
      title: g.name,
      level: g.level,
      module: 3,
      tags: ["binary search", "search the answer"],
      text: g.text,
      name: "solve",
      params: [
        ["nums", "int[]", g.gen ?? ints(1, 30, { least: 2, small: [4, 7], most: 300 })],
        ["k", "int", whole(...(g.k ?? [2, 5, 60]))],
      ],
      returns: "int",
      fit: ([l, k]) => [l, g.id === "apart" || g.id === "chocolate" ? Math.min(k, l.length) : k],
      solve: (l, k) => {
        let best = g.none ?? 0;
        for (let x = g.from; x <= g.to(l, k); x += 1)
          if (g.ok(l, k, x)) {
            best = x;
            if (g.least) return x;
          }
        return best;
      },
      hints: [
        "Turn the question round: if somebody gives you the answer x, can you check whether it's possible?",
        g.hint,
        g.least
          ? "If x works, so does everything larger. Search for the first x that works."
          : "If x works, so does everything smaller. Search for the last x that works.",
      ],
      mistake:
        "Starting the search below a value that must be possible, such as the largest single number.",
      aim: "O(n log(range))",
    }),
  );
const roots = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (n: number) => JsonValue,
    returns: "int" | "bool",
    hint: string,
    gen = whole(1, 400, 999999),
  ) =>
    problem<[number]>({
      slug: `bin-root-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["binary search", "maths"],
      text,
      name: "solve",
      params: [["n", "int", gen]],
      returns,
      solve: run,
      hints: [
        "The answer lies between 0 and n. Is it below or above the middle?",
        hint,
        "Take care that the middle times itself still fits into the number type.",
      ],
      mistake: "Overflowing when the middle is squared.",
      aim: "O(log n)",
    });
  const fl = (n: number, k: number) => {
    let r = 0;
    while ((r + 1) ** k <= n) r += 1;
    return r;
  };
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (a: number, b: number, n: number) => number,
    hint: string,
  ) =>
    problem<[number, number, number]>({
      slug: `bin-root-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["binary search", "maths"],
      text,
      name: "solve",
      params: [
        ["a", "int", whole(2, 9, 90)],
        ["b", "int", whole(2, 9, 90)],
        ["n", "int", whole(1, 20, 900)],
      ],
      returns: "int",
      solve: run,
      hints: [
        "How many such numbers are there up to x? You can count without a loop.",
        hint,
        "Then find the smallest x with at least n of them.",
      ],
      mistake: "Counting common multiples twice.",
      aim: "O(log n)",
    });
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  const nth = (ok: (v: number) => boolean, n: number) => {
    let v = 0;
    for (let k = 0; k < n;) if (ok((v += 1))) k += 1;
    return v;
  };
  return [
    one(
      "floor",
      "Square Root, Rounded Down",
      "easy",
      "Return the largest whole number whose square is at most `n`. Use no root function.",
      (n) => fl(n, 2),
      "int",
      "Compare the middle's square with n.",
    ),
    one(
      "ceil",
      "Square Root, Rounded Up",
      "easy",
      "Return the smallest whole number whose square is at least `n`. Use no root function.",
      (n) => (fl(n, 2) ** 2 === n ? fl(n, 2) : fl(n, 2) + 1),
      "int",
      "You look for the first number that's large enough.",
    ),
    one(
      "nearest",
      "The Nearest Square",
      "easy",
      "Return the perfect square nearest to `n`; if two are equally near, the smaller one.",
      (n) => {
        const r = fl(n, 2);
        return n - r * r <= (r + 1) ** 2 - n ? r * r : (r + 1) ** 2;
      },
      "int",
      "It's the square of the root rounded down, or the next one.",
    ),
    one(
      "perfect",
      "A Perfect Square?",
      "easy",
      "Return true if `n` is the square of a whole number. Use no root function.",
      (n) => fl(n, 2) ** 2 === n,
      "bool",
      "Search for a number whose square is exactly n.",
      made(
        "a whole number from 1 to 9,99,999",
        (r) => (r.int(0, 1) ? r.int(1, 999) ** 2 : r.int(2, 999999)),
        [1, 2],
      ),
    ),
    one(
      "cube",
      "Cube Root, Rounded Down",
      "easy",
      "Return the largest whole number whose cube is at most `n`.",
      (n) => fl(n, 3),
      "int",
      "Compare the middle's cube with n.",
    ),
    one(
      "fourth",
      "Fourth Root, Rounded Down",
      "medium",
      "Return the largest whole number whose fourth power is at most `n`.",
      (n) => fl(n, 4),
      "int",
      "Compare the fourth power, or take the square root twice.",
    ),
    one(
      "coins",
      "A Staircase of Coins",
      "easy",
      "Row 1 of a staircase has 1 coin, row 2 has 2, and so on. Return how many full rows `n` coins make.",
      (n) => {
        let r = 0;
        while (((r + 1) * (r + 2)) / 2 <= n) r += 1;
        return r;
      },
      "int",
      "x rows need x(x + 1) / 2 coins.",
    ),
    one(
      "rounds",
      "Days Until the Page Is Full",
      "easy",
      "On day d you read d² pages. Return on which day the total first reaches `n` pages.",
      (n) => {
        let d = 0,
          s = 0;
        while (s < n) s += ++d * d;
        return d;
      },
      "int",
      "1² + … + x² is x(x + 1)(2x + 1) / 6.",
      whole(1, 900, 999999),
    ),
    two(
      "magic",
      "The N-th Multiple of A or B",
      "hard",
      "Write down all whole numbers above 0 that `a` or `b` (or both) divide, in ascending order. Return number `n`.",
      (a, b, n) => nth((v) => v % a === 0 || v % b === 0, n),
      "x / a + x / b, minus the multiples of both.",
    ),
    two(
      "not",
      "The N-th Number That Neither Divides",
      "hard",
      "Write down all whole numbers above 0 that neither `a` nor `b` divides, in ascending order. Return number `n`.",
      (a, b, n) => nth((v) => v % a !== 0 && v % b !== 0, n),
      "x minus the multiples of a, minus those of b, plus those of both.",
    ),
    two(
      "one",
      "The N-th Multiple of Exactly One",
      "hard",
      "Write down all whole numbers above 0 that exactly one of `a` and `b` divides, in ascending order. Return number `n`. The two are never equal.",
      (a, b, n) => nth((v) => (v % a === 0) !== (v % b === 0), n),
      "Common multiples are taken away twice.",
    ),
    two(
      "both",
      "The N-th Common Multiple",
      "easy",
      "Return the `n`-th whole number above 0 that both `a` and `b` divide.",
      (a, b, n) => lcm(a, b) * n,
      "They're the multiples of one number.",
    ),
  ].map((p): Problem =>
    p.slug === "bin-root-one"
      ? { ...p, fit: ([a, b, n]) => [a ?? 2, a === b ? (b as number) + 1 : (b ?? 3), n ?? 1] }
      : (p as Problem),
  );
};

/* -------------------------------------------------------------------------------- Sorted grids */

const grids = (): Problem[] => {
  const g: Gen<number[][]> = {
    say: "1 to 15 rows and columns; every row and every column is in ascending order",
    small: (r) => rise(r.int(3, 4), r.int(3, 4), () => r.int(0, 4)),
    big: (r) => rise(15, 15, () => r.int(0, 5)),
    edges: [[[4]], [[1, 3]]],
  };
  const rise = (rows: number, cols: number, step: () => number) => {
    const out: number[][] = [];
    for (let i = 0; i < rows; i += 1) {
      const row: number[] = [];
      for (let j = 0; j < cols; j += 1)
        row.push(Math.max(out[i - 1]?.[j] ?? 0, row[j - 1] ?? 0) + step());
      out.push(row);
    }
    return out;
  };
  const list: [
    string,
    string,
    Difficulty,
    string,
    "int" | "bool",
    (g: number[][], x: number) => JsonValue,
    string,
  ][] = [
    [
      "has",
      "Search a Sorted Grid",
      "medium",
      "Return true if `x` stands in `grid`.",
      "bool",
      (m, x) => m.flat().includes(x),
      "Begin at the upper right corner: too large means left, too small means down.",
    ],
    [
      "count",
      "Count X in a Sorted Grid",
      "medium",
      "Return how often `x` stands in `grid`.",
      "int",
      (m, x) => m.flat().filter((v) => v === x).length,
      "Count the numbers up to x, minus those below x.",
    ],
    [
      "less",
      "Smaller Ones in a Sorted Grid",
      "medium",
      "Return how many cells of `grid` hold a number less than `x`.",
      "int",
      (m, x) => m.flat().filter((v) => v < x).length,
      "Walk from the lower left corner: when a cell is smaller, so is all above it.",
    ],
    [
      "kth",
      "The X-th Smallest in a Sorted Grid",
      "hard",
      "Return the `x`-th smallest number of `grid`, copies counted; if `grid` has fewer cells, the largest number.",
      "int",
      (m, x) => {
        const l = m.flat().sort(by);
        return l[Math.min(l.length, Math.max(1, x)) - 1] ?? 0;
      },
      "Guess the answer: how many cells hold at most that value?",
    ],
    [
      "nearest",
      "Nearest Number in a Sorted Grid",
      "medium",
      "Return the number of `grid` that's nearest to `x`; if two are equally near, the smaller one.",
      "int",
      (m, x) => m.flat().sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || a - b)[0] ?? 0,
      "On the walk from the upper right corner you pass right by it.",
    ],
    [
      "rows",
      "Which Rows Hold X?",
      "easy",
      "Return how many rows of `grid` hold `x`.",
      "int",
      (m, x) => m.filter((r) => r.includes(x)).length,
      "One binary search for each row.",
    ],
  ];
  return [
    ...list.map(([id, name, level, text, returns, run, hint]) =>
      problem<[number[][], number]>({
        slug: `bin-grid-${id}`,
        title: name,
        level,
        module: 2,
        tags: ["binary search", "matrix"],
        text: `Every row and every column of \`grid\` is in ascending order. ${text}`,
        name: "solve",
        params: [
          ["grid", "int[][]", g],
          ["x", "int", whole(1, 12, 60)],
        ],
        returns,
        solve: run,
        hints: [
          "Two sorted directions: from a good corner each step rules out a whole row or column.",
          hint,
          "At most rows + columns steps.",
        ],
        mistake: "Searching from the upper left corner, where both ways lead to larger numbers.",
        aim: "O(rows + columns)",
      }),
    ),
    problem<[number[][]]>({
      slug: "bin-grid-ones",
      title: "The Row With the Most Ones",
      level: "medium",
      module: 2,
      tags: ["binary search", "matrix"],
      text: "Each row of `grid` holds some 0 and then some 1. Return the index of the row with the most 1; of several, the first.",
      name: "solve",
      params: [
        [
          "grid",
          "int[][]",
          {
            say: "1 to 20 rows and columns of 0 and 1, each row in ascending order",
            small: (r) => {
              const c = r.int(3, 5);
              return r.many(r.int(3, 4), () => r.many(c, () => r.int(0, 1)).sort(by));
            },
            big: (r) =>
              r.many(20, () => {
                const k = r.int(0, 20);
                return span(1, 20).map((i) => (i > k ? 1 : 0));
              }),
            edges: [[[0]], [[1], [1]]],
          },
        ],
      ],
      returns: "int",
      solve: (m) => {
        const c = m.map(sum);
        return c.indexOf(Math.max(...c));
      },
      hints: [
        "Find the first 1 of each row by binary search.",
        "Better: begin at the upper right corner and walk left along ones, down along zeros.",
        "Remember the last row in which you moved left.",
      ],
      mistake: "Returning the count in place of the row.",
      aim: "O(rows + columns)",
    }),
    problem<[number[][]]>({
      slug: "bin-grid-peak",
      title: "A Top in a Grid",
      level: "medium",
      module: 2,
      tags: ["binary search", "matrix"],
      text: "All numbers of `grid` are different. Return the value of the cell that's the largest in its row **and** the largest in its column; if there are several, the largest of them.",
      name: "solve",
      params: [
        [
          "grid",
          "int[][]",
          {
            say: "1 to 15 rows and columns, all numbers different",
            small: (r) => {
              const n = r.int(2, 4),
                m = r.int(3, 4);
              const l = r.shuffle(span(1, 40));
              return r.many(n, (i) => l.slice(i * m, (i + 1) * m));
            },
            big: (r) => {
              const l = r.shuffle(span(1, 900));
              return r.many(15, (i) => l.slice(i * 15, (i + 1) * 15));
            },
            edges: [[[3]]],
          },
        ],
      ],
      returns: "int",
      solve: (m) => Math.max(...m.flat()),
      hints: [
        "Must such a cell exist? Think of the largest number of all.",
        "The largest number of the grid is always one.",
        "And no other can be larger.",
      ],
      mistake: "Making it harder than it is.",
      aim: "O(rows × columns)",
    }),
  ];
};

/* ---------------------------------------------------------------------------- Sorting by your own rule */

const KEYS: { id: string; name: string; text: string; of: (v: number) => number }[] = [
  { id: "abs", name: "Size Without Sign", text: "its absolute value", of: Math.abs },
  { id: "digit-sum", name: "Digit Sum", text: "the sum of its digits", of: (v) => sum(digits(v)) },
  { id: "last-digit", name: "Last Digit", text: "its last digit", of: (v) => Math.abs(v) % 10 },
  {
    id: "bits",
    name: "Number of 1 Bits",
    text: "how many 1s its absolute value has in binary",
    of: (v) => [...Math.abs(v).toString(2)].filter((b) => b === "1").length,
  },
  {
    id: "distance",
    name: "Distance From 10",
    text: "its distance from 10",
    of: (v) => Math.abs(v - 10),
  },
  {
    id: "parity",
    name: "Even or Odd",
    text: "0 if it's even and 1 if it's odd",
    of: (v) => Math.abs(v) % 2,
  },
  {
    id: "divisors",
    name: "Number of Divisors",
    text: "how many whole numbers divide its absolute value (for 0 that's 0)",
    of: (v) => span(1, Math.abs(v)).filter((d) => v % d === 0).length,
  },
  {
    id: "rest",
    name: "Remainder by 4",
    text: "the remainder of its absolute value when divided by 4",
    of: (v) => Math.abs(v) % 4,
  },
  {
    id: "largest-digit",
    name: "Largest Digit",
    text: "its largest digit",
    of: (v) => Math.max(...digits(v)),
  },
  { id: "first-digit", name: "First Digit", text: "its first digit", of: (v) => digits(v)[0] ?? 0 },
  {
    id: "digit-product",
    name: "Digit Product",
    text: "the product of its digits",
    of: (v) => digits(v).reduce((a, b) => a * b, 1),
  },
  {
    id: "mirror",
    name: "Mirror Number",
    text: "its digits read backwards, as a number (the sign doesn't count)",
    of: (v) => Number([...String(Math.abs(v))].reverse().join("")),
  },
  {
    id: "square",
    name: "Distance to a Square",
    text: "its distance to the nearest square number (0, 1, 4, 9 and so on)",
    of: (v) => Math.min(...span(0, 9).map((k) => Math.abs(v - k * k))),
  },
  {
    id: "tens",
    name: "Tens",
    text: "its absolute value divided by 10, rounded down",
    of: (v) => Math.floor(Math.abs(v) / 10),
  },
];
const TIES = [
  {
    id: "up",
    name: "",
    text: "Numbers with the same key stand in ascending order.",
    run: (a: number, b: number) => a - b,
  },
  {
    id: "down",
    name: ", Ties Downwards",
    text: "Numbers with the same key stand in descending order.",
    run: (a: number, b: number) => b - a,
  },
  {
    id: "keep",
    name: ", Ties as They Were",
    text: "Numbers with the same key keep the order they had.",
    run: () => 0,
  },
] as const;
const keySorts = (): Problem[] =>
  KEYS.flatMap((key) =>
    ([false, true] as const).flatMap((down) =>
      TIES.map((tie) =>
        problem<[number[]]>({
          slug: `sort-${key.id}-${down ? "down" : "up"}-${tie.id}`,
          title: `Sort by ${key.name}${down ? ", Largest First" : ""}${tie.name}`,
          level: tie.id === "up" && !down ? "easy" : "medium",
          module: 2,
          tags: ["sorting", "keys"],
          text: `Sort \`nums\` by a key. The key of a number is ${key.text}. The ${down ? "largest" : "smallest"} key comes first. ${tie.text}`,
          name: "sort_by_key",
          params: [["nums", "int[]", ints(-40, 60, { small: [6, 9] })]],
          returns: "int[]",
          solve: (l) =>
            [...l].sort(
              (a, b) => (down ? key.of(b) - key.of(a) : key.of(a) - key.of(b)) || tie.run(a, b),
            ),
          hints: [
            "Write a function for the key of one number and test it alone.",
            "Compare the keys first. Only when they're equal does the second rule decide.",
            tie.id === "keep"
              ? "A stable sort keeps the old order by itself. Python, Java (for objects) and JavaScript have one."
              : "In Python a pair `(key, number)` does it; elsewhere write a comparison.",
          ],
          mistake: "Working out the key again in every comparison, or forgetting the sign.",
          aim: "O(n log n)",
        }),
      ),
    ),
  );
const wordSorts = (): Problem[] => {
  const v = (w: string) => [...w].filter((c) => "aeiou".includes(c)).length;
  const keys: [string, string, string, (w: string) => number | string][] = [
    ["length", "Length", "its length", (w) => w.length],
    ["last", "Last Letter", "its last letter", (w) => w.at(-1) ?? ""],
    ["vowels", "Number of Vowels", "how many vowels it has", v],
    ["distinct", "Different Letters", "how many different letters it has", (w) => new Set(w).size],
    ["backwards", "Reading Backwards", "the word read backwards", (w) => [...w].reverse().join("")],
    [
      "largest",
      "Latest Letter",
      "its letter that comes last in the alphabet",
      (w) => [...w].sort().at(-1) ?? "",
    ],
  ];
  return keys.flatMap(([id, name, text, of]) =>
    ([false, true] as const).map((down) =>
      problem<[string[]]>({
        slug: `sort-word-${id}-${down ? "down" : "up"}`,
        title: `Words by ${name}${down ? ", From the Back" : ""}`,
        level: "easy",
        module: 2,
        tags: ["sorting", "strings"],
        text: `Sort \`words\` by a key. The key of a word is ${text}. The ${down ? "largest" : "smallest"} key comes first${typeof of("a") === "string" ? " (a letter further on in the alphabet is larger)" : ""}. Words with the same key stand in alphabetical order.`,
        name: "sort_words",
        params: [["words", "string[]", words()]],
        returns: "string[]",
        solve: (l) =>
          [...l].sort((a, b) => (down ? cmp(of(b), of(a)) : cmp(of(a), of(b))) || cmp(a, b)),
        hints: [
          "Write a function for the key of one word.",
          "Equal keys: compare the words themselves.",
          down
            ? "Only the key is turned round, not the second rule."
            : "A pair of key and word sorts by itself.",
        ],
        mistake: "Turning the whole result round, which turns the ties round too.",
        aim: "O(n log n)",
      }),
    ),
  );
};

/* ----------------------------------------------------------------------------- Counting out-of-order */

const order = (): Problem[] => {
  const pairsWhere = (l: number[], ok: (a: number, b: number, d: number) => boolean) =>
    sum(l.map((a, i) => l.slice(i + 1).filter((b, d) => ok(a, b, d + 1)).length));
  const g = ints(-20, 40, { small: [6, 9], most: 500 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "bool",
    run: (l: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]> = g,
  ) =>
    problem<[number[]]>({
      slug: `sort-order-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["sorting"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns,
      solve: run,
      hints: [
        "What becomes simple once the list is sorted, or half sorted?",
        hint,
        "Check with a list that's already in order and with one that's turned round.",
      ],
      mistake: "Comparing every pair when sorting answers the question.",
      aim: "O(n log n)",
    });
  const dup = ints(1, 9, { small: [6, 10], most: 500 });
  const swaps = (l: number[]) => {
    const s = l
      .map((v, i) => [v, i] as const)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .map((p) => p[1]);
    const seen = new Set<number>();
    let n = 0;
    s.forEach((_, i) => {
      let at = i,
        len = 0;
      while (!seen.has(at)) {
        seen.add(at);
        at = s[at] ?? 0;
        len += 1;
      }
      if (len) n += len - 1;
    });
    return n;
  };
  return [
    one(
      "inversions",
      "Pairs in the Wrong Order",
      "medium",
      "Return how many pairs i < j have `nums[i] > nums[j]`.",
      "int",
      (l) => pairsWhere(l, (a, b) => a > b),
      "While merging two sorted halves: a number from the right that comes first passes all that are left on the left.",
    ),
    one(
      "double-inversions",
      "More Than Twice as Large",
      "hard",
      "Return how many pairs i < j have `nums[i] > 2 * nums[j]`.",
      "int",
      (l) => pairsWhere(l, (a, b) => a > 2 * b),
      "Count in a separate walk before you merge.",
    ),
    one(
      "ordered",
      "Pairs in the Right Order",
      "medium",
      "Return how many pairs i < j have `nums[i] < nums[j]`.",
      "int",
      (l) => pairsWhere(l, (a, b) => a < b),
      "The same merge, with the comparison turned round. Equal numbers don't count.",
    ),
    one(
      "after-smaller",
      "Smaller Ones After Me",
      "hard",
      "Return for each number how many numbers after it are smaller.",
      "int[]",
      (l) => l.map((a, i) => l.slice(i + 1).filter((b) => b < a).length),
      "Merge sort on indexes, or a tree of counts filled from the right.",
    ),
    one(
      "before-larger",
      "Larger Ones Before Me",
      "hard",
      "Return for each number how many numbers before it are larger.",
      "int[]",
      (l) => l.map((a, i) => l.slice(0, i).filter((b) => b > a).length),
      "A sorted list of what came before, and a binary search in it.",
    ),
    one(
      "bubble",
      "How Many Swaps Does Bubble Sort Make?",
      "medium",
      "Bubble sort swaps two neighbours whenever the left one is larger. Return how many swaps it makes until `nums` is sorted.",
      "int",
      (l) => pairsWhere(l, (a, b) => a > b),
      "Each swap puts exactly one pair right.",
    ),
    one(
      "passes",
      "How Many Rounds Does Bubble Sort Need?",
      "medium",
      "In a round, bubble sort walks from left to right and swaps two neighbours whenever the left one is larger. Return in how many rounds at least one swap happens.",
      "int",
      (l) => Math.max(0, ...l.map((a, i) => l.slice(0, i).filter((b) => b > a).length)),
      "In each round a number moves at most one place to the left.",
    ),
    one(
      "swaps",
      "The Fewest Swaps",
      "medium",
      "All numbers are different. In one step you may swap any two. Return the fewest steps that sort `nums`.",
      "int",
      swaps,
      "Where does each number belong? Follow the chains: a circle of k needs k - 1 swaps.",
      ints(-20, 60, { small: [5, 8], distinct: true, most: 80 }),
    ),
    one(
      "shortest",
      "The Shortest Piece to Sort",
      "medium",
      "Sorting one stretch of neighbours shall sort the whole list. Return the length of the shortest one, or 0 if it's sorted already.",
      "int",
      (l) => {
        const s = [...l].sort(by);
        const a = l.findIndex((v, i) => v !== s[i]),
          b = l.findLastIndex((v, i) => v !== s[i]);
        return a < 0 ? 0 : b - a + 1;
      },
      "Compare with the sorted list: the first and the last difference.",
    ),
    one(
      "chunks",
      "Sort in Pieces",
      "medium",
      "Cut `nums` into as many stretches as possible, so that sorting each of them alone sorts the whole list. Return how many.",
      "int",
      (l) => {
        const s = [...l].sort(by);
        let n = 0,
          a = 0,
          b = 0;
        l.forEach((v, i) => {
          a += v;
          b += s[i] ?? 0;
          if (a === b && [...l.slice(0, i + 1)].sort(by).every((x, j) => x === s[j])) n += 1;
        });
        return n;
      },
      "A cut is possible where everything on the left is at most as large as everything on the right.",
    ),
    one(
      "largest-number",
      "The Largest Number They Can Form",
      "medium",
      "Write the numbers behind each other, in any order. Return the digits of the largest number you can form, as a list.",
      "int[]",
      (l) => {
        const s = l
          .map(String)
          .sort((a, b) => cmp(b + a, a + b))
          .join("");
        return [...(/^0+$/.test(s) ? "0" : s)].map(Number);
      },
      "Compare two texts by which order gives more: `ab` or `ba`.",
      ints(0, 99, { small: [3, 6], most: 100 }),
    ),
    one(
      "h-index",
      "The H-Index",
      "medium",
      "`nums[i]` is how often paper i was quoted. Return the largest h for which at least h papers were quoted at least h times.",
      "int",
      (l) => Math.max(0, ...span(1, l.length).filter((h) => l.filter((v) => v >= h).length >= h)),
      "Sort from large to small: paper number h must have at least h.",
      ints(0, 12, { small: [5, 8], most: 500 }),
    ),
    one(
      "wiggle",
      "Up, Down, Up",
      "medium",
      "Return an order in which `nums[0] <= nums[1] >= nums[2] <= …` holds. Build it so: walk from left to right, and swap a number with the next one whenever the two break the rule at that place.",
      "int[]",
      (l) => {
        const c = [...l];
        for (let i = 0; i + 1 < c.length; i += 1)
          if (i % 2 === 0 ? (c[i] ?? 0) > (c[i + 1] ?? 0) : (c[i] ?? 0) < (c[i + 1] ?? 0))
            [c[i], c[i + 1]] = [c[i + 1] ?? 0, c[i] ?? 0];
        return c;
      },
      "Whether the index is even tells you which way the step must go.",
    ),
    one(
      "equal-pairs",
      "The Smallest Difference",
      "easy",
      "Return the smallest difference between two numbers at different places. With one number, return -1.",
      "int",
      (l) => {
        const s = [...l].sort(by);
        return l.length < 2 ? -1 : Math.min(...s.slice(1).map((v, i) => v - (s[i] ?? 0)));
      },
      "After sorting, the nearest two stand side by side.",
    ),
    one(
      "largest-gap",
      "The Largest Gap",
      "medium",
      "Put the numbers in ascending order. Return the largest difference between two neighbours, or 0 with fewer than two numbers.",
      "int",
      (l) => {
        const s = [...l].sort(by);
        return Math.max(0, ...s.slice(1).map((v, i) => v - (s[i] ?? 0)));
      },
      "Sorting does it. Without sorting: put them into equal buckets and look only between buckets.",
    ),
    one(
      "progression",
      "Equal Steps?",
      "easy",
      "Return true if the numbers can be put in an order in which the step from each to the next is always the same.",
      "bool",
      (l) => {
        const s = [...l].sort(by);
        return s.every((v, i) => i < 2 || v - (s[i - 1] ?? 0) === (s[1] ?? 0) - (s[0] ?? 0));
      },
      "Sort, then compare the steps.",
      made(
        "1 to 500 whole numbers from -100 to 5,000",
        (r, large) => {
          const n = large ? 300 : r.int(4, 7),
            d = r.int(1, 6),
            a = r.int(-9, 20);
          const l = span(0, n - 1).map((i) => a + i * d);
          if (r.int(0, 1)) l[r.int(0, n - 1)] = a + 1;
          return r.shuffle(l);
        },
        [[1], [3, 1]],
      ),
    ),
    one(
      "relative",
      "Sorted Except Two?",
      "medium",
      "Return true if swapping at most one pair of numbers sorts `nums`.",
      "bool",
      (l) => {
        const s = [...l].sort(by);
        return l.filter((v, i) => v !== s[i]).length <= 2;
      },
      "Compare with the sorted list: at how many places do they differ?",
      made(
        "1 to 500 whole numbers from 0 to 900",
        (r, large) => {
          const l = r.many(large ? 300 : r.int(5, 7), () => r.int(0, 60)).sort(by);
          for (let i = r.int(0, 2); i > 0; i -= 1) {
            const a = r.int(0, l.length - 1),
              b = r.int(0, l.length - 1);
            [l[a], l[b]] = [l[b] ?? 0, l[a] ?? 0];
          }
          return l;
        },
        [[1], [2, 1]],
      ),
    ),
    one(
      "common-first",
      "Most Common First",
      "medium",
      "Sort the numbers by how often they appear, the most common first; equally common values in ascending order.",
      "int[]",
      (l) => {
        const n = (v: number) => l.filter((x) => x === v).length;
        return [...l].sort((a, b) => n(b) - n(a) || a - b);
      },
      "Count once and use the counts as keys.",
      dup,
    ),
    one(
      "k-sum",
      "The Longest Way Round a Triangle",
      "easy",
      "Choose three numbers as sides of a triangle: each two together must be longer than the third. Return the largest possible sum of the sides, or 0.",
      "int",
      (l) => {
        const s = [...l].sort((a, b) => b - a);
        for (let i = 0; i + 2 < s.length; i += 1)
          if ((s[i + 1] ?? 0) + (s[i + 2] ?? 0) > (s[i] ?? 0)) return sum(s.slice(i, i + 3));
        return 0;
      },
      "Sort from large to small. Three neighbours are the best chance for each longest side.",
      ints(1, 40, { small: [4, 7], most: 500 }),
    ),
  ];
};

/* ----------------------------------------------------------------------------------------- Intervals */

type Iv = [number, number];
const ivs: Gen<number[][]> = {
  say: "1 to 200 pairs `[start, end]` with 0 ≤ start < end ≤ 1,000",
  small: (r) =>
    r.many(r.int(4, 6), () => {
      const a = r.int(0, 18);
      return [a, a + r.int(1, 6)];
    }),
  big: (r) =>
    r.many(200, () => {
      const a = r.int(0, 900);
      return [a, a + r.int(1, 40)];
    }),
  edges: [
    [[1, 3]],
    [
      [1, 3],
      [3, 5],
    ],
  ],
};
const merged = (l: number[][]): Iv[] => {
  const out: Iv[] = [];
  for (const [a = 0, b = 0] of [...l].sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0))) {
    const t = out.at(-1);
    if (t && a <= t[1]) t[1] = Math.max(t[1], b);
    else out.push([a, b]);
  }
  return out;
};
/** Times around one hour, so that most of them share a moment. */
const close: Gen<number[][]> = {
  ...ivs,
  small: (r) =>
    r
      .many(r.int(2, 4), () => [r.int(0, 9), r.int(8, 20)].sort(by))
      .map(([a = 0, b = 0]) => [a, b === a ? b + 1 : b]),
  big: (r) => r.many(200, () => [r.int(0, 480), r.int(500, 1000)]),
};
const intervals = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[][]" | "bool" | "int[]",
    run: (l: Iv[]) => JsonValue,
    hint: string,
    gen = ivs,
  ) =>
    problem<[number[][]]>({
      slug: `iv-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["intervals", "sorting"],
      text: `Each pair \`[start, end]\` in \`times\` is a stretch of time. ${text}`,
      name: "solve",
      params: [["times", "int[][]", gen]],
      returns,
      solve: (l) => run(l as Iv[]),
      hints: [
        "Draw them as lines under each other.",
        hint,
        "Decide what happens when one ends exactly where another begins.",
      ],
      mistake:
        "Comparing only with the interval right before, though an earlier one may last longer.",
      aim: "O(n log n)",
    });
  const at = (l: Iv[], t: number) => l.filter(([a, b]) => a <= t && t < b).length;
  const points = (l: Iv[]) => [...new Set(l.flat())].sort(by);
  const most = (l: Iv[]) => Math.max(...points(l).map((t) => at(l, t)));
  const keep = (l: Iv[]) => {
    let end = -Infinity,
      n = 0;
    for (const [a, b] of [...l].sort((x, y) => x[1] - y[1]))
      if (a >= end) {
        n += 1;
        end = b;
      }
    return n;
  };
  const len = (l: Iv[]) => sum(l.map(([a, b]) => b - a));
  return [
    one(
      "merge",
      "Merge What Overlaps",
      "medium",
      "Join all that overlap or touch, and return the result sorted by start.",
      "int[][]",
      merged,
      "Sort by start. A new one either extends the last one or begins after it.",
    ),
    one(
      "count-merged",
      "How Many Blocks Are Left?",
      "medium",
      "Join all that overlap or touch. Return how many separate blocks are left.",
      "int",
      (l) => merged(l).length,
      "Count only when a start lies behind the largest end so far.",
    ),
    one(
      "covered",
      "Busy Time",
      "medium",
      "Return for how long at least one of them runs.",
      "int",
      (l) => len(merged(l)),
      "Join first, then add the lengths.",
    ),
    one(
      "free",
      "Free Time in Between",
      "medium",
      "Return for how long none of them runs, between the first start and the last end.",
      "int",
      (l) => {
        const m = merged(l);
        return (m.at(-1)?.[1] ?? 0) - (m[0]?.[0] ?? 0) - len(m);
      },
      "The whole time minus the busy time.",
    ),
    one(
      "longest-free",
      "The Longest Break",
      "medium",
      "Return the longest time without any of them, between the first start and the last end; 0 if there is none.",
      "int",
      (l) => {
        const m = merged(l);
        return Math.max(0, ...m.slice(1).map((v, i) => v[0] - (m[i]?.[1] ?? 0)));
      },
      "The gaps between the joined blocks.",
    ),
    one(
      "gaps",
      "All Breaks",
      "medium",
      "Return all times without any of them, between the first start and the last end, as pairs sorted by start.",
      "int[][]",
      (l) => {
        const m = merged(l);
        return m.slice(1).map((v, i) => [m[i]?.[1] ?? 0, v[0]]);
      },
      "From the end of one joined block to the start of the next.",
    ),
    one(
      "longest-block",
      "The Longest Block",
      "medium",
      "Join all that overlap or touch. Return the length of the longest block.",
      "int",
      (l) => Math.max(...merged(l).map(([a, b]) => b - a)),
      "Compare whenever a block is finished, and once at the end.",
    ),
    one(
      "rooms",
      "How Many Rooms?",
      "medium",
      "They are meetings. Two may share a room when one ends no later than the other begins. Return the fewest rooms.",
      "int",
      most,
      "The most meetings at one moment. Sort starts and ends apart from each other.",
    ),
    one(
      "peak",
      "When Is It Fullest?",
      "medium",
      "Return the earliest moment at which most of them run at once. At its end an interval no longer runs.",
      "int",
      (l) => points(l).find((t) => at(l, t) === most(l)) ?? 0,
      "Walk over the starts and ends in order: +1 and -1.",
    ),
    one(
      "attend",
      "Can You Attend All?",
      "easy",
      "Return true if no two overlap. Touching is fine.",
      "bool",
      (l) => most(l) < 2,
      "After sorting by start, compare neighbours only.",
    ),
    one(
      "choose",
      "The Most You Can Attend",
      "medium",
      "Return the largest number of them that don't overlap. Touching is fine.",
      "int",
      keep,
      "Always take the one that ends first.",
    ),
    one(
      "remove",
      "How Many Must Go?",
      "medium",
      "Return the fewest you must remove so that the others don't overlap. Touching is fine.",
      "int",
      (l) => l.length - keep(l),
      "All minus the most you can keep.",
    ),
    one(
      "arrows",
      "One Arrow for Many",
      "medium",
      "They are balloons on a line. An arrow shot at a place bursts every balloon whose start and end hold it, both included. Return the fewest arrows for all.",
      "int",
      (l) => {
        let n = 0,
          x = -Infinity;
        for (const [a, b] of [...l].sort((p, q) => p[1] - q[1]))
          if (a > x) {
            n += 1;
            x = b;
          }
        return n;
      },
      "Shoot at the first end. Skip everything that arrow hits.",
    ),
    one(
      "inside",
      "Covered by Another",
      "medium",
      "Return how many of them lie completely inside another one. (Of two equal ones, only one counts as covered.)",
      "int",
      (l) => {
        let n = 0,
          end = -Infinity;
        for (const [, b] of [...l].sort((x, y) => x[0] - y[0] || y[1] - x[1])) {
          if (b <= end) n += 1;
          else end = b;
        }
        return n;
      },
      "Sort by start, longer ones first. Then compare with the largest end so far.",
    ),
    one(
      "pairs",
      "Pairs That Overlap",
      "medium",
      "Return how many pairs of them overlap. Touching doesn't count.",
      "int",
      (l) => sum(l.map(([a, b], i) => l.slice(i + 1).filter(([c, d]) => a < d && c < b).length)),
      "Two overlap when each begins before the other ends.",
    ),
    one(
      "shared",
      "Time They All Share",
      "easy",
      "Return for how long all of them run at once.",
      "int",
      (l) => Math.max(0, Math.min(...l.map((v) => v[1])) - Math.max(...l.map((v) => v[0]))),
      "The latest start and the earliest end.",
      close,
    ),
    one(
      "twice",
      "Double Booked",
      "medium",
      "Return for how long at least two of them run at once.",
      "int",
      (l) => {
        const p = points(l);
        return sum(p.slice(1).map((t, i) => (at(l, p[i] ?? 0) > 1 ? t - (p[i] ?? 0) : 0)));
      },
      "Between two neighbouring times nothing changes. Add the pieces where at least two run.",
    ),
    one(
      "next",
      "Who Comes After Me?",
      "medium",
      "Return for each one the index of the interval with the smallest start that isn't before its end, or -1. Of several with the same start, take the smallest index.",
      "int[]",
      (l) =>
        l.map(([, b]) => {
          const c = l
            .map(([a], i) => [a, i] as const)
            .filter(([a]) => a >= b)
            .sort((x, y) => x[0] - y[0] || x[1] - y[1]);
          return c[0]?.[1] ?? -1;
        }),
      "Sort the starts with their indexes, then search for each end.",
    ),
    problem<[number[][], number[]]>({
      slug: "iv-insert",
      title: "Insert One More",
      level: "medium",
      module: 3,
      tags: ["intervals"],
      text: "`times` holds stretches of time that don't overlap, sorted by start. Add `extra`, join what overlaps or touches, and return the result sorted by start.",
      name: "insert",
      params: [
        [
          "times",
          "int[][]",
          {
            say: "0 to 200 pairs, sorted, none overlapping or touching",
            small: (r) => {
              let t = 0;
              return r.many(r.int(3, 5), () => {
                const a = (t += r.int(1, 4));
                t += r.int(1, 4);
                return [a, t];
              });
            },
            big: (r) => {
              let t = 0;
              return r.many(200, () => {
                const a = (t += r.int(1, 4));
                t += r.int(1, 4);
                return [a, t];
              });
            },
            edges: [[]],
          },
        ],
        [
          "extra",
          "int[]",
          made(
            "one pair `[start, end]`",
            (r) => {
              const a = r.int(0, 15);
              return [a, a + r.int(1, 9)];
            },
            [[2, 5]],
          ),
        ],
      ],
      returns: "int[][]",
      solve: (l, x) => merged([...l, x]),
      hints: [
        "Three parts: those before the new one, those it touches, those after it.",
        "While they overlap, the new one grows: the smaller start and the larger end.",
        "Then the rest follows unchanged.",
      ],
      mistake: "Forgetting to add the new one when it comes last.",
      aim: "O(n)",
    }),
    problem<[number[][], number[][]]>({
      slug: "iv-two",
      title: "When Are Both Free?",
      level: "medium",
      module: 3,
      tags: ["intervals", "two pointers"],
      text: "`a` and `b` are the free times of two people: each list is sorted and holds nothing that overlaps. Return all times when both are free, as pairs. A single moment doesn't count.",
      name: "both_free",
      params: [
        [
          "a",
          "int[][]",
          {
            say: "1 to 200 sorted pairs that don't overlap",
            small: (r) => {
              let t = 0;
              return r.many(r.int(2, 4), () => {
                const a = (t += r.int(1, 4));
                t += r.int(2, 6);
                return [a, t];
              });
            },
            big: (r) => {
              let t = 0;
              return r.many(200, () => {
                const a = (t += r.int(1, 4));
                t += r.int(2, 6);
                return [a, t];
              });
            },
            edges: [[[1, 2]]],
          },
        ],
        [
          "b",
          "int[][]",
          {
            say: "1 to 200 sorted pairs that don't overlap",
            small: (r) => {
              let t = 0;
              return r.many(r.int(2, 4), () => {
                const a = (t += r.int(1, 5));
                t += r.int(2, 5);
                return [a, t];
              });
            },
            big: (r) => {
              let t = 0;
              return r.many(200, () => {
                const a = (t += r.int(1, 5));
                t += r.int(2, 5);
                return [a, t];
              });
            },
            edges: [[[2, 3]]],
          },
        ],
      ],
      returns: "int[][]",
      solve: (a, b) =>
        a.flatMap(([s = 0, e = 0]) =>
          b.flatMap(([t = 0, f = 0]) =>
            Math.max(s, t) < Math.min(e, f) ? [[Math.max(s, t), Math.min(e, f)]] : [],
          ),
        ),
      hints: [
        "Compare the first of each list.",
        "They share the time from the later start to the earlier end.",
        "Then drop the one that ends first.",
      ],
      mistake: "Moving both lists on at once.",
      aim: "O(n + m)",
    }),
  ];
};

export const SEARCH: Family[] = [
  family("dsa_search", "Where does it stand?", placeOf),
  family("dsa_search", "Roots and counts", roots),
  family("dsa_search", "Bends, tops and gaps", special),
  family("dsa_search", "Sorted grids", grids),
  family("dsa_search", "Sort by a key", keySorts),
  family("dsa_search", "Sort words", wordSorts),
  family("dsa_search", "Order and disorder", order),
  family("dsa_search", "Search the answer", guessing),
  family("dsa_search", "Intervals", intervals),
];
