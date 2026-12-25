import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  harder,
  ints,
  made,
  problem,
  RULES,
  sum,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

/* ------------------------------------------------------------------------ Windows that grow and shrink */

const windowsOf = <V>(l: readonly V[]): V[][] =>
  l.flatMap((_, i) => l.slice(i).map((_, d) => l.slice(i, i + d + 1)));
type Keep = {
  id: string;
  name: string;
  text: string;
  ok: (w: number[], k: number) => boolean;
  hint: string;
  low: number;
  high: number;
  k: [number, number];
};
const count = (w: number[], v: number) => w.filter((x) => x === v).length;
const KEEPS: Keep[] = [
  {
    id: "distinct",
    name: "At Most K Different",
    text: "hold at most `k` different numbers",
    ok: (w, k) => new Set(w).size <= k,
    hint: "A map from number to how often it's in the window. A count of 0 leaves the map.",
    low: 1,
    high: 6,
    k: [1, 3],
  },
  {
    id: "sum",
    name: "Sum at Most K",
    text: "have a sum of at most `k`",
    ok: (w, k) => sum(w) <= k,
    hint: "All numbers are positive, so a longer window never has a smaller sum.",
    low: 1,
    high: 12,
    k: [10, 30],
  },
  {
    id: "product",
    name: "Product Below K",
    text: "have a product less than `k`",
    ok: (w, k) => w.reduce((a, b) => a * b, 1) < k,
    hint: "Multiply when a number comes in, divide when it leaves.",
    low: 1,
    high: 7,
    k: [10, 120],
  },
  {
    id: "zeros",
    name: "At Most K Zeros",
    text: "hold at most `k` zeros",
    ok: (w, k) => count(w, 0) <= k,
    hint: "Count only the zeros in the window.",
    low: 0,
    high: 3,
    k: [0, 2],
  },
  {
    id: "odd",
    name: "At Most K Odd Numbers",
    text: "hold at most `k` odd numbers",
    ok: (w, k) => w.filter((v) => v % 2).length <= k,
    hint: "Count only the odd numbers in the window.",
    low: 1,
    high: 20,
    k: [1, 3],
  },
  {
    id: "spread",
    name: "Spread at Most K",
    text: "have a difference of at most `k` between their largest and their smallest number",
    ok: (w, k) => Math.max(...w) - Math.min(...w) <= k,
    hint: "Two queues keep the largest and the smallest of the window; for a first answer, search them again.",
    low: 1,
    high: 20,
    k: [3, 9],
  },
  {
    id: "copies",
    name: "No Number More Than K Times",
    text: "hold no number more than `k` times",
    ok: (w, k) => w.every((v) => count(w, v) <= k),
    hint: "Only the number that just came in can break the rule.",
    low: 1,
    high: 4,
    k: [1, 2],
  },
  {
    id: "pairs",
    name: "At Most K Equal Neighbours",
    text: "have at most `k` places where two neighbours are equal",
    ok: (w, k) => w.filter((v, i) => i && v === w[i - 1]).length <= k,
    hint: "A place belongs to the window only when both of its numbers do.",
    low: 1,
    high: 3,
    k: [0, 2],
  },
  {
    id: "above",
    name: "At Most K Large Numbers",
    text: "hold at most `k` numbers greater than 10",
    ok: (w, k) => w.filter((v) => v > 10).length <= k,
    hint: "Count only the large numbers in the window.",
    low: 1,
    high: 20,
    k: [0, 2],
  },
];
const KEEP_ASKS: {
  id: string;
  name: string;
  text: string;
  run: (w: number[][]) => number;
  how: string;
  level: Difficulty;
}[] = [
  {
    id: "longest",
    name: "Longest Window:",
    text: "Return the length of the longest one, or 0 if there is none.",
    run: (w) => Math.max(0, ...w.map((x) => x.length)),
    how: "The right end always moves on. The left one moves only while the rule is broken.",
    level: "medium",
  },
  {
    id: "count",
    name: "Count Windows:",
    text: "Return how many there are.",
    run: (w) => w.length,
    how: "When the rule holds, every start from left to right works: add right - left + 1.",
    level: "medium",
  },
  {
    id: "richest",
    name: "Richest Window:",
    text: "Return the largest sum one of them has, or 0 if there is none.",
    run: (w) => Math.max(0, ...w.map(sum)),
    how: "Keep the window's sum as numbers come and go.",
    level: "medium",
  },
];
const growing = (): Problem[] =>
  KEEPS.flatMap((keep) => [
    ...KEEP_ASKS.map((ask) =>
      problem<[number[], number]>({
        slug: `win-most-${keep.id}-${ask.id}`,
        title: `${ask.name} ${keep.name}`,
        level: ask.level,
        module: 2,
        tags: ["sliding window"],
        text: `A window is one or more neighbours in \`nums\`. We want the windows that ${keep.text}. ${ask.text}`,
        name: "solve",
        params: [
          ["nums", "int[]", ints(keep.low, keep.high, { small: [6, 10], most: 110 })],
          ["k", "int", whole(...keep.k)],
        ],
        returns: "int",
        solve: (l, k) => ask.run(windowsOf(l).filter((w) => keep.ok(w, k))),
        hints: [
          "If a window keeps the rule, so does every smaller window inside it. That's what makes sliding work.",
          keep.hint,
          ask.how,
        ],
        mistake: "Moving the left end only once when it has to move further.",
        aim: "O(n)",
      }),
    ),
  ]);
const exact = (): Problem[] =>
  (
    [
      [
        "distinct",
        "Exactly K Different Numbers",
        "hold exactly `k` different numbers",
        (w: number[], k: number) => new Set(w).size === k,
        [1, 5],
        [1, 3],
      ],
      [
        "sum",
        "Sum Exactly K",
        "have the sum `k`",
        (w: number[], k: number) => sum(w) === k,
        [1, 9],
        [6, 16],
      ],
      [
        "zeros",
        "Exactly K Zeros",
        "hold exactly `k` zeros",
        (w: number[], k: number) => count(w, 0) === k,
        [0, 2],
        [1, 3],
      ],
      [
        "evens",
        "Exactly K Even Numbers",
        "hold exactly `k` even numbers",
        (w: number[], k: number) => w.filter((v) => v % 2 === 0).length === k,
        [1, 9],
        [1, 3],
      ],
      [
        "large",
        "Exactly K Large Numbers",
        "hold exactly `k` numbers greater than 5",
        (w: number[], k: number) => w.filter((v) => v > 5).length === k,
        [1, 9],
        [1, 3],
      ],
    ] as [
      string,
      string,
      string,
      (w: number[], k: number) => boolean,
      [number, number],
      [number, number],
    ][]
  ).flatMap(([id, name, textIs, ok, [low, high], k]) =>
    (
      [
        [
          "count",
          "Count Windows:",
          "Return how many there are.",
          (w: number[][]) => w.length,
          "Exactly k is “at most k” minus “at most k - 1”.",
        ],
        [
          "longest",
          "Longest Window:",
          "Return the length of the longest one, or 0.",
          (w: number[][]) => Math.max(0, ...w.map((x) => x.length)),
          "Grow until there are too many, then shrink. Compare only when it's exactly k.",
        ],
        [
          "shortest",
          "Shortest Window:",
          "Return the length of the shortest one, or 0.",
          (w: number[][]) => (w.length ? Math.min(...w.map((x) => x.length)) : 0),
          "Once you have k, shrink from the left as long as k stays.",
        ],
      ] as [string, string, string, (w: number[][]) => number, string][]
    ).map(([ask, title, say, run, how]) =>
      problem<[number[], number]>({
        slug: `win-exact-${id}-${ask}`,
        title: `${title} ${name}`,
        level: ask === "count" ? "hard" : "medium",
        module: 2,
        tags: ["sliding window"],
        text: `A window is one or more neighbours in \`nums\`. We want the windows that ${textIs}. ${say}`,
        name: "solve",
        params: [
          ["nums", "int[]", ints(low, high, { small: [6, 10], most: 110 })],
          ["k", "int", whole(...k)],
        ],
        returns: "int",
        solve: (l, n) => run(windowsOf(l).filter((w) => ok(w, n))),
        hints: [
          "“Exactly” doesn't slide by itself: a larger window may break the rule and a still larger one keeps it broken.",
          how,
          "Write the helper with “at most” first and test it alone.",
        ],
        mistake: "Counting only the shortest window for each end.",
        aim: "O(n)",
      }),
    ),
  );
const enough = (): Problem[] =>
  (
    [
      [
        "sum",
        "Sum at Least K",
        "have a sum of at least `k`",
        (w: number[], k: number) => sum(w) >= k,
        [1, 12],
        [12, 30],
      ],
      [
        "distinct",
        "At Least K Different",
        "hold at least `k` different numbers",
        (w: number[], k: number) => new Set(w).size >= k,
        [1, 5],
        [2, 4],
      ],
      [
        "copies",
        "Some Number K Times",
        "hold some number at least `k` times",
        (w: number[], k: number) => w.some((v) => count(w, v) >= k),
        [1, 4],
        [2, 3],
      ],
      [
        "odd",
        "At Least K Odd Numbers",
        "hold at least `k` odd numbers",
        (w: number[], k: number) => w.filter((v) => v % 2).length >= k,
        [1, 12],
        [1, 3],
      ],
      [
        "zeros",
        "At Least K Zeros",
        "hold at least `k` zeros",
        (w: number[], k: number) => count(w, 0) >= k,
        [0, 2],
        [1, 3],
      ],
    ] as [
      string,
      string,
      string,
      (w: number[], k: number) => boolean,
      [number, number],
      [number, number],
    ][]
  ).flatMap(([id, name, textIs, ok, [low, high], k]) =>
    (
      [
        [
          "shortest",
          "Shortest Window:",
          "Return the length of the shortest one, or 0 if there is none.",
          (w: number[][]) => (w.length ? Math.min(...w.map((x) => x.length)) : 0),
          "While the rule holds, note the length and shrink from the left.",
        ],
        [
          "count",
          "Count Windows:",
          "Return how many there are.",
          (w: number[][]) => w.length,
          "Once a window has enough, every earlier start works too: add the left index.",
        ],
        [
          "poorest",
          "Poorest Window:",
          "Return the smallest sum one of them has, or 0 if there is none.",
          (w: number[][]) => (w.length ? Math.min(...w.map(sum)) : 0),
          "Shrink as far as the rule allows, then compare the sum.",
        ],
      ] as [string, string, string, (w: number[][]) => number, string][]
    ).map(([ask, title, say, run, how]) =>
      problem<[number[], number]>({
        slug: `win-least-${id}-${ask}`,
        title: `${title} ${name}`,
        level: "medium",
        module: 2,
        tags: ["sliding window"],
        text: `A window is one or more neighbours in \`nums\`. We want the windows that ${textIs}. ${say}`,
        name: "solve",
        params: [
          ["nums", "int[]", ints(low, high, { small: [6, 10], most: 110 })],
          ["k", "int", whole(...k)],
        ],
        returns: "int",
        solve: (l, n) => run(windowsOf(l).filter((w) => ok(w, n))),
        hints: [
          "If a window has enough, every larger window around it has too.",
          "Move the right end until it's enough.",
          how,
        ],
        mistake: "Shrinking once in place of as long as it works.",
        aim: "O(n)",
      }),
    ),
  );

/* ---------------------------------------------------------------------------- Windows of fixed size */

const fixed = (): Problem[] => {
  const slide = (l: number[], k: number) =>
    k > l.length ? [] : l.slice(0, l.length - k + 1).map((_, i) => l.slice(i, i + k));
  const gen = ints(-20, 40, { small: [6, 10], most: 400 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "int" | "int[]" | "bool",
    run: (w: number[][]) => JsonValue,
    hint: string,
    nums: Gen<number[]> = gen,
  ) =>
    problem<[number[], number]>({
      slug: `win-size-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["sliding window", "fixed size"],
      text: `Look at every window of exactly \`k\` neighbours in \`nums\`. ${textIs}`,
      name: "solve",
      params: [
        ["nums", "int[]", nums],
        ["k", "int", whole(1, 4, 200)],
      ],
      returns,
      fit: ([l, k]) => [l, ((k - 1) % l.length) + 1],
      solve: (l, k) => run(slide(l, k)),
      hints: [
        "Two windows side by side share all but two numbers.",
        hint,
        "Build the first window, then slide: one comes in, one goes out.",
      ],
      mistake: "Adding all k numbers again for each window.",
      aim: "O(n)",
    });
  const middle = (w: number[]) => [...w].sort((a, b) => a - b)[Math.floor((w.length - 1) / 2)] ?? 0;
  return [
    one(
      "max-sum",
      "The Best K in a Row",
      "easy",
      "Return the largest sum of such a window.",
      "int",
      (w) => Math.max(...w.map(sum)),
      "New sum = old sum + the number that comes in - the one that leaves.",
    ),
    one(
      "min-sum",
      "The Weakest K in a Row",
      "easy",
      "Return the smallest sum of such a window.",
      "int",
      (w) => Math.min(...w.map(sum)),
      "New sum = old sum + the number that comes in - the one that leaves.",
    ),
    one(
      "sums",
      "Every Window's Sum",
      "easy",
      "Return the sums of all windows from left to right.",
      "int[]",
      (w) => w.map(sum),
      "New sum = old sum + the number that comes in - the one that leaves.",
    ),
    one(
      "best-start",
      "Where Does the Best Window Begin?",
      "easy",
      "Return the index at which the window with the largest sum begins; of several, the first.",
      "int",
      (w) => {
        const s = w.map(sum);
        return s.indexOf(Math.max(...s));
      },
      "Replace the best only when the new sum is larger.",
    ),
    one(
      "maxima",
      "Every Window's Largest",
      "hard",
      "Return the largest number of each window from left to right.",
      "int[]",
      (w) => w.map((x) => Math.max(...x)),
      "A queue of indexes whose numbers fall: a new number throws out all smaller ones at the back.",
    ),
    one(
      "minima",
      "Every Window's Smallest",
      "hard",
      "Return the smallest number of each window from left to right.",
      "int[]",
      (w) => w.map((x) => Math.min(...x)),
      "A queue of indexes whose numbers rise.",
    ),
    one(
      "spread",
      "The Calmest Window",
      "hard",
      "Return the smallest difference between the largest and the smallest number of a window.",
      "int",
      (w) => Math.min(...w.map((x) => Math.max(...x) - Math.min(...x))),
      "Two queues, one for each end.",
    ),
    one(
      "medians",
      "Every Window's Middle",
      "hard",
      "Return for each window the number that stands in its middle after sorting; with an even size, the left one of the two.",
      "int[]",
      (w) => w.map(middle),
      "Keep the window sorted: remove one number and insert another by binary search.",
    ),
    one(
      "first-negative",
      "First Negative in Each Window",
      "medium",
      "Return the first negative number of each window, or 0 where there is none.",
      "int[]",
      (w) => w.map((x) => x.find((v) => v < 0) ?? 0),
      "A queue of the indexes of negative numbers. Those that have left the window go.",
    ),
    one(
      "distinct",
      "How Many Different Ones?",
      "medium",
      "Return for each window how many different numbers it holds.",
      "int[]",
      (w) => w.map((x) => new Set(x).size),
      "A map of counts. A count that falls to 0 leaves it.",
      ints(1, 6, { small: [6, 10], most: 400 }),
    ),
    one(
      "all-different",
      "The Best Window Without a Repeat",
      "medium",
      "Return the largest sum of a window in which all numbers are different, or 0 if there is none.",
      "int",
      (w) => Math.max(0, ...w.filter((x) => new Set(x).size === x.length).map(sum)),
      "Compare only when the map holds k keys.",
      ints(1, 8, { small: [6, 10], most: 400 }),
    ),
    one(
      "rising",
      "Rising Windows",
      "medium",
      "Return how many windows rise strictly from each number to the next.",
      "int",
      (w) => w.filter((x) => x.every((v, i) => !i || v > (x[i - 1] ?? 0))).length,
      "The length of the rising run that ends here tells you at once.",
    ),
    one(
      "odd-sum",
      "Windows With an Odd Sum",
      "easy",
      "Return how many windows have an odd sum.",
      "int",
      (w) => w.filter((x) => sum(x) % 2 !== 0).length,
      "Slide the sum and look at its remainder.",
    ),
    one(
      "same",
      "The Same Window Twice",
      "medium",
      "Return true if two windows at different places hold the same numbers in the same order.",
      "bool",
      (w) => new Set(w.map((x) => x.join())).size < w.length,
      "Put each window into a set, as a text or as a hash.",
      ints(1, 3, { small: [6, 10], most: 60 }),
    ),
    ...RULES.filter(
      (r) =>
        !["three", "semi", "harshad", "rising-digits", "power-two", "digit-sum-even"].includes(
          r.id,
        ),
    ).flatMap((r) => [
      {
        ...one(
          `most-${r.id}`,
          `Most ${r.adj.replace(/^./, (c) => c.toUpperCase())} Numbers in a Window`,
          r.level,
          `Return the largest count of numbers in one window that ${r.that}.`,
          "int",
          (w) => Math.max(...w.map((x) => x.filter(r.test).length)),
          r.hint,
          ints(-30, 60, { small: [6, 10], most: 400 }),
        ),
        level: harder("easy", r.level),
      },
    ]),
  ];
};

/* ----------------------------------------------------------------------------------- Windows of letters */

const letters = (): Problem[] => {
  const low = (abc: string, most = 70) =>
    word(abc, { small: [6, 10], most, say: "lowercase letters" });
  const parts = (s: string) => windowsOf([...s]).map((w) => w.join(""));
  const longest = (l: string[]) => Math.max(0, ...l.map((x) => x.length));
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    run: (s: string) => JsonValue,
    hint: string,
    gen = low("abcd"),
    returns: "int" | "string" = "int",
  ) =>
    problem<[string]>({
      slug: `win-text-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["sliding window", "strings"],
      text: textIs,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Let the right end move over the text. When does the left one have to follow?",
        hint,
        "Each index moves at most n times, so that's O(n) together.",
      ],
      mistake: "Moving the left end backwards.",
      aim: "O(n)",
    });
  const withK = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    run: (s: string, k: number) => JsonValue,
    hint: string,
    k: [number, number],
    gen = low("abc"),
  ) =>
    problem<[string, number]>({
      slug: `win-text-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["sliding window", "strings"],
      text: textIs,
      name: "solve",
      params: [
        ["s", "string", gen],
        ["k", "int", whole(...k)],
      ],
      returns: "int",
      solve: run,
      hints: [
        "Let the right end move over the text. When does the left one have to follow?",
        hint,
        "Each index moves at most n times, so that's O(n) together.",
      ],
      mistake: "Counting letters outside the window.",
      aim: "O(n)",
    });
  const top = (s: string) => Math.max(...[...new Set(s)].map((c) => s.split(c).length - 1));
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "string" | "int" | "bool",
    run: (s: string, t: string) => JsonValue,
    hint: string,
  ) =>
    problem<[string, string]>({
      slug: `win-text-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["sliding window", "strings"],
      text: textIs,
      name: "solve",
      params: [
        ["s", "string", low("abcd", 60)],
        ["t", "string", word("abc", { small: [2, 3], most: 10, say: "lowercase letters" })],
      ],
      returns,
      solve: run,
      hints: [
        "Count the letters you still need.",
        hint,
        "Shrink from the left while nothing is missing.",
      ],
      mistake:
        "Comparing whole maps for each step, where one number that says what's missing is enough.",
      aim: "O(n + m)",
    });
  const covers = (w: string, t: string) =>
    [...new Set(t)].every((c) => w.split(c).length >= t.split(c).length);
  return [
    one(
      "no-repeat",
      "Longest Stretch Without a Repeat",
      "medium",
      "Return the length of the longest stretch of `s` in which no letter comes twice.",
      (s) => longest(parts(s).filter((p) => new Set(p).size === p.length)),
      "Remember where each letter stood last, and jump behind it.",
    ),
    one(
      "no-repeat-text",
      "Show the Stretch Without a Repeat",
      "medium",
      "Return the longest stretch of `s` in which no letter comes twice; of several, the first.",
      (s) =>
        parts(s)
          .filter((p) => new Set(p).size === p.length)
          .reduce((a, b) => (b.length > a.length ? b : a), ""),
      "Keep the start of the best window, not the text.",
      low("abcd"),
      "string",
    ),
    one(
      "two-kinds",
      "Two Kinds of Fruit",
      "medium",
      "Return the length of the longest stretch of `s` with at most two different letters.",
      (s) => longest(parts(s).filter((p) => new Set(p).size < 3)),
      "A map of counts with at most two keys.",
    ),
    one(
      "all-kinds",
      "Shortest Stretch With Every Letter",
      "medium",
      "Return the length of the shortest stretch that holds every letter that stands in `s`.",
      (s) => {
        const k = new Set(s).size;
        return Math.min(
          ...parts(s)
            .filter((p) => new Set(p).size === k)
            .map((p) => p.length),
        );
      },
      "First count how many different letters there are.",
    ),
    one(
      "even-counts",
      "Every Letter an Even Number of Times",
      "hard",
      "Return the length of the longest stretch in which every letter comes an even number of times, or 0.",
      (s) =>
        longest(
          parts(s).filter((p) => [...new Set(p)].every((c) => (p.split(c).length - 1) % 2 === 0)),
        ),
      "One bit for each letter. The same bits twice mean that everything between came an even number of times.",
      low("abc"),
    ),
    one(
      "vowels-order",
      "Vowels in Order",
      "medium",
      "Return the length of the longest stretch in which the letters never go back in the alphabet.",
      (s) => longest(parts(s).filter((p) => [...p].every((c, i) => !i || c >= (p[i - 1] ?? "")))),
      "A new stretch begins whenever a letter is smaller than the one before.",
      low("aeiou"),
    ),
    withK(
      "k-kinds",
      "At Most K Kinds of Letters",
      "medium",
      "Return the length of the longest stretch of `s` with at most `k` different letters.",
      (s, k) => longest(parts(s).filter((p) => new Set(p).size <= k)),
      "A map of counts. When it has more than k keys, shrink.",
      [1, 3],
      low("abcd"),
    ),
    withK(
      "replace",
      "Make Them Equal",
      "medium",
      "You may replace up to `k` letters of `s`. Return the length of the longest stretch of equal letters you can get.",
      (s, k) => longest(parts(s).filter((p) => p.length - top(p) <= k)),
      "A window works when its length minus its most common letter is at most k.",
      [1, 2],
    ),
    withK(
      "each-k",
      "Each Letter K Times or More",
      "hard",
      "Return the length of the longest stretch in which every letter that's there comes at least `k` times, or 0.",
      (s, k) =>
        longest(parts(s).filter((p) => [...new Set(p)].every((c) => p.split(c).length > k))),
      "Fix how many different letters the window may have: 1, 2, 3 and so on. Each of them slides.",
      [2, 3],
    ),
    withK(
      "vowels",
      "Most Vowels in K Letters",
      "easy",
      "Return the largest number of vowels in a stretch of exactly `k` letters, or of the whole text if it's shorter.",
      (s, k) =>
        Math.max(
          ...parts(s)
            .filter((p) => p.length === Math.min(k, s.length))
            .map((p) => [...p].filter((c) => "aeiou".includes(c)).length),
        ),
      "One letter comes in, one leaves.",
      [2, 5],
      low("aeibcd"),
    ),
    withK(
      "k-count",
      "Stretches of Exactly K Kinds",
      "hard",
      "Return how many stretches of `s` hold exactly `k` different letters.",
      (s, k) => parts(s).filter((p) => new Set(p).size === k).length,
      "At most k, minus at most k - 1.",
      [1, 3],
    ),
    withK(
      "copies",
      "No Letter More Than K Times",
      "medium",
      "Return the length of the longest stretch in which no letter comes more than `k` times.",
      (s, k) => longest(parts(s).filter((p) => top(p) <= k)),
      "Only the letter that came in last can break the rule.",
      [1, 3],
    ),
    two(
      "cover",
      "Shortest Stretch That Covers T",
      "hard",
      "Return the shortest stretch of `s` that holds all letters of `t`, copies included; of several, the first. If there is none, return an empty text.",
      "string",
      (s, t) =>
        parts(s)
          .filter((p) => covers(p, t))
          .reduce((a, b) => (!a || b.length < a.length ? b : a), ""),
      "Keep how many letters are still missing. At 0 the window works.",
    ),
    two(
      "cover-length",
      "How Short Can It Cover T?",
      "hard",
      "Return the length of the shortest stretch of `s` that holds all letters of `t`, copies included, or -1.",
      "int",
      (s, t) => {
        const l = parts(s)
          .filter((p) => covers(p, t))
          .map((p) => p.length);
        return l.length ? Math.min(...l) : -1;
      },
      "Keep how many letters are still missing.",
    ),
    two(
      "cover-count",
      "Stretches That Cover T",
      "hard",
      "Return how many stretches of `s` hold all letters of `t`, copies included.",
      "int",
      (s, t) => parts(s).filter((p) => covers(p, t)).length,
      "For each end, all starts up to the last one that works count.",
    ),
    two(
      "mixed",
      "T, Shaken, Inside S",
      "medium",
      "Return true if some stretch of `s` is an order of the letters of `t`.",
      "bool",
      (s, t) => parts(s).some((p) => p.length === t.length && covers(p, t)),
      "A window of fixed size.",
    ),
    two(
      "only",
      "Only Letters of T",
      "easy",
      "Return the length of the longest stretch of `s` that uses only letters which stand in `t`.",
      "int",
      (s, t) => longest(parts(s).filter((p) => [...p].every((c) => t.includes(c)))),
      "A letter outside t ends the stretch.",
    ),
  ];
};

/* ---------------------------------------------------------------------------- Two ends of a sorted list */

const sortedList = ints(-20, 40, { small: [6, 9], sorted: true, most: 90 });
const tuples = (l: number[], n: number, from = 0): number[][] =>
  n === 0
    ? [[]]
    : l.flatMap((v, i) => (i < from ? [] : tuples(l, n - 1, i + 1).map((t) => [v, ...t])));
const ends = (): Problem[] => {
  const asks: {
    id: string;
    name: string;
    text: string;
    returns: "int" | "bool";
    run: (s: number[], k: number) => JsonValue;
    hint: string;
  }[] = [
    {
      id: "count",
      name: "Sums of Exactly K",
      text: "Return how many of them have the sum `k`.",
      returns: "int",
      run: (s, k) => s.filter((v) => v === k).length,
      hint: "Equal numbers side by side: count them together.",
    },
    {
      id: "less",
      name: "Sums Below K",
      text: "Return how many of them have a sum less than `k`.",
      returns: "int",
      run: (s, k) => s.filter((v) => v < k).length,
      hint: "When the two ends are below, everything between them is too: add right - left.",
    },
    {
      id: "more",
      name: "Sums Above K",
      text: "Return how many of them have a sum greater than `k`.",
      returns: "int",
      run: (s, k) => s.filter((v) => v > k).length,
      hint: "When the two ends are above, every left index up to the right one works.",
    },
    {
      id: "closest",
      name: "Closest Sum to K",
      text: "Return the sum that's closest to `k`. If two are equally close, return the smaller one.",
      returns: "int",
      run: (s, k) =>
        s.reduce(
          (a, b) =>
            Math.abs(b - k) < Math.abs(a - k) || (Math.abs(b - k) === Math.abs(a - k) && b < a)
              ? b
              : a,
          s[0] ?? 0,
        ),
      hint: "Compare every sum you meet on the way.",
    },
    {
      id: "any",
      name: "Is K a Sum?",
      text: "Return true if one of them has the sum `k`.",
      returns: "bool",
      run: (s, k) => s.includes(k),
      hint: "Too small: the left end moves. Too large: the right one.",
    },
    {
      id: "best",
      name: "Largest Sum up to K",
      text: "Return the largest sum that isn't greater than `k`, or -1000 if there is none.",
      returns: "int",
      run: (s, k) => Math.max(-1000, ...s.filter((v) => v <= k)),
      hint: "Each sum that's allowed is a candidate; then the left end moves.",
    },
  ];
  const sizes = [
    {
      id: "pair",
      n: 2,
      name: "Pairs",
      text: "two numbers at different places",
      level: "easy" as const,
      most: 90,
    },
    {
      id: "triple",
      n: 3,
      name: "Triples",
      text: "three numbers at different places",
      level: "medium" as const,
      most: 40,
    },
    {
      id: "quad",
      n: 4,
      name: "Fours",
      text: "four numbers at different places",
      level: "hard" as const,
      most: 18,
    },
  ];
  return sizes.flatMap((size) =>
    asks.map((ask) =>
      problem<[number[], number]>({
        slug: `two-${size.id}-${ask.id}`,
        title: `${size.name}: ${ask.name}`,
        level: size.level,
        module: 1,
        tags: ["two pointers", "sorted"],
        text: `Choose ${size.text} in the sorted list \`nums\` and add them. Do this in every possible way. ${ask.text}`,
        name: "solve",
        params: [
          [
            "nums",
            "int[]",
            ints(-20, 40, {
              least: size.n,
              small: [size.n + 3, size.n + 5],
              sorted: true,
              most: size.most,
            }),
          ],
          ["k", "int", whole(0, 60, 100)],
        ],
        returns: ask.returns,
        solve: (l, k) => ask.run(tuples(l, size.n).map(sum), k),
        hints: [
          size.n === 2
            ? "One index at each end. Their sum tells you which one has to move."
            : `Fix ${size.n === 3 ? "one number" : "two numbers"} with ${size.n === 3 ? "a loop" : "two loops"}. What's left is the question for pairs.`,
          ask.hint,
          "The list is sorted: that's what makes moving one end safe.",
        ],
        mistake: "Using the same place twice.",
        aim: size.n === 2 ? "O(n)" : size.n === 3 ? "O(n²)" : "O(n³)",
      }),
    ),
  );
};
const sortedWork = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "int" | "int[]" | "bool",
    run: (l: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]> = sortedList,
  ) =>
    problem<[number[]]>({
      slug: `two-one-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["two pointers"],
      text: textIs,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns,
      solve: run,
      hints: [
        "Which two places do you want to look at together?",
        hint,
        "One of the two moves in every step, so there are at most n steps.",
      ],
      mistake: "Letting the two indexes cross.",
      aim: "O(n)",
    });
  const dup = ints(1, 6, { small: [7, 11], sorted: true, most: 400 });
  const heights = ints(0, 9, { small: [6, 10], most: 400 });
  const water = (h: number[]) =>
    h.map((v, i) =>
      Math.max(0, Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - v),
    );
  const zero = ints(0, 9, { small: [7, 10], most: 400 });
  return [
    one(
      "squares",
      "Squares in Order",
      "easy",
      "`nums` is sorted and may hold negative numbers. Return the squares of all numbers in ascending order.",
      "int[]",
      (l) => l.map((v) => v * v).sort((a, b) => a - b),
      "The largest square stands at one of the two ends.",
    ),
    one(
      "dedupe",
      "Each Number Once",
      "easy",
      "`nums` is sorted. Return it with every number only once.",
      "int[]",
      (l) => [...new Set(l)],
      "A slow index writes, a fast one reads.",
      dup,
    ),
    one(
      "dedupe-two",
      "Each Number at Most Twice",
      "medium",
      "`nums` is sorted. Return it with every number at most twice.",
      "int[]",
      (l) => l.filter((v, i) => i < 2 || v !== l[i - 2]),
      "Compare with what stands two places back in the result.",
      dup,
    ),
    one(
      "dedupe-all",
      "Only Those Without a Copy",
      "medium",
      "`nums` is sorted. Return only the numbers that stand in it once.",
      "int[]",
      (l) => l.filter((v) => l.indexOf(v) === l.lastIndexOf(v)),
      "Jump over a whole group of equal numbers at a time.",
      dup,
    ),
    one(
      "distinct-abs",
      "Different Sizes",
      "easy",
      "`nums` is sorted. Return how many different absolute values it holds.",
      "int",
      (l) => new Set(l.map(Math.abs)).size,
      "Compare both ends without their signs; the larger one moves in.",
    ),
    one(
      "symmetric",
      "Balanced Around Zero",
      "easy",
      "`nums` is sorted. Return how many pairs of places hold a number and its negative (0 with another 0 counts).",
      "int",
      (l) => tuples(l, 2).filter(([a = 0, b = 0]) => a + b === 0).length,
      "It's the pair question with the sum 0.",
      ints(-6, 6, { small: [7, 10], sorted: true, most: 90 }),
    ),
    one(
      "zeros",
      "Zeros to the End",
      "easy",
      "Move all zeros of `nums` to the end. The other numbers keep their order.",
      "int[]",
      (l) => [...l.filter(Boolean), ...l.filter((v) => !v)],
      "The slow index is the next free place for a number that isn't 0.",
      ints(0, 3, { small: [7, 10], most: 400 }),
    ),
    one(
      "flag",
      "Three Colours",
      "medium",
      "`nums` holds only 0, 1 and 2. Return it in ascending order, in one walk and without counting.",
      "int[]",
      (l) => [...l].sort((a, b) => a - b),
      "Three borders: zeros grow from the left, twos from the right, and the middle index reads.",
      ints(0, 2, { small: [7, 11], most: 400 }),
    ),
    one(
      "parity-places",
      "Even Places, Even Numbers",
      "easy",
      "Half of `nums` is even, half odd. Return an order in which even numbers stand at even indexes and odd ones at odd indexes. Inside both kinds the old order stays.",
      "int[]",
      (l) => {
        const e = l.filter((v) => v % 2 === 0),
          o = l.filter((v) => v % 2);
        return l.map((_, i) => (i % 2 ? (o.shift() ?? 0) : (e.shift() ?? 0)));
      },
      "One index for the even places, one for the odd ones; both step by 2.",
      made(
        "2 to 400 numbers from 1 to 40, half of them even",
        (r, large) => {
          const h = large ? 150 : r.int(3, 4);
          return r.shuffle([
            ...r.many(h, () => 2 * r.int(1, 20)),
            ...r.many(h, () => 2 * r.int(1, 20) - 1),
          ]);
        },
        [[1, 2]],
      ),
    ),
    one(
      "container",
      "The Widest Pool",
      "medium",
      "`nums[i]` is the height of a wall at place i. Two walls hold water up to the lower one: the area is their distance times that height. Return the largest area.",
      "int",
      (l) =>
        Math.max(0, ...l.flatMap((a, i) => l.slice(i + 1).map((b, d) => Math.min(a, b) * (d + 1)))),
      "Begin with both ends. Moving the higher wall can never help.",
      heights,
    ),
    one(
      "rain",
      "Rain Between the Walls",
      "hard",
      "`nums[i]` is the height of a wall of width 1. Return how much rain stays between the walls.",
      "int",
      (l) => sum(water(l)),
      "At each place: the lower of the highest wall to its left and to its right, minus its own height.",
      heights,
    ),
    one(
      "deepest",
      "The Deepest Water",
      "hard",
      "`nums[i]` is the height of a wall of width 1, and it rains until nothing more stays. Return how deep the water is where it's deepest.",
      "int",
      (l) => Math.max(...water(l)),
      "Work out the depth of every place.",
      heights,
    ),
    one(
      "wet",
      "How Many Places Get Wet?",
      "hard",
      "`nums[i]` is the height of a wall of width 1, and it rains until nothing more stays. Return how many places have water above them.",
      "int",
      (l) => water(l).filter(Boolean).length,
      "A place is wet when a higher wall stands on each side.",
      heights,
    ),
    one(
      "mountain",
      "Is It a Mountain?",
      "easy",
      "Return true if `nums` first rises strictly and then falls strictly, both at least one step.",
      "bool",
      (l) => {
        const t = l.indexOf(Math.max(...l));
        return (
          t > 0 &&
          t < l.length - 1 &&
          l.every((v, i) => !i || (i <= t ? v > (l[i - 1] ?? 0) : v < (l[i - 1] ?? 0)))
        );
      },
      "Climb from both ends. Do you meet at the same place?",
      made(
        "1 to 400 whole numbers from 0 to 30",
        (r) =>
          r.pick([
            [1, 4, 7, 3, 0],
            [2, 5, 5, 1],
            [0, 3, 8, 9],
            [9, 4, 2],
            [1, 6, 9, 8, 2, 1],
            [3, 7, 3, 7, 1],
          ]),
        [[1], [1, 2, 1]],
      ),
    ),
    one(
      "longest-mountain",
      "The Longest Mountain",
      "medium",
      "A mountain is a stretch that rises strictly and then falls strictly, both at least one step. Return the length of the longest one, or 0.",
      "int",
      (l) => {
        let best = 0;
        l.forEach((_, t) => {
          let a = t,
            b = t;
          while (a > 0 && (l[a - 1] ?? 0) < (l[a] ?? 0)) a -= 1;
          while (b < l.length - 1 && (l[b + 1] ?? 0) < (l[b] ?? 0)) b += 1;
          if (a < t && b > t) best = Math.max(best, b - a + 1);
        });
        return best;
      },
      "From each top, walk down on both sides.",
      heights,
    ),
    one(
      "triangle",
      "Three Sides",
      "medium",
      "Return how many triples of places could be the sides of a triangle: each two together must be longer than the third.",
      "int",
      (l) =>
        tuples(l, 3).filter((t) => {
          const [a = 0, b = 0, c = 0] = [...t].sort((x, y) => x - y);
          return a + b > c;
        }).length,
      "Sort. Fix the longest side, then use both ends of what's before it.",
      ints(1, 12, { small: [5, 8], most: 40 }),
    ),
    one(
      "boats",
      "Two in a Boat",
      "medium",
      "`nums` holds weights from 1 to 10. A boat carries at most two people and at most 10 together. Return the fewest boats.",
      "int",
      (l) => {
        const s = [...l].sort((a, b) => a - b);
        let i = 0,
          j = s.length - 1,
          n = 0;
        while (i <= j) {
          if (i < j && (s[i] ?? 0) + (s[j] ?? 0) <= 10) i += 1;
          j -= 1;
          n += 1;
        }
        return n;
      },
      "The heaviest goes with the lightest, if they fit.",
      ints(1, 10, { small: [6, 9], most: 400 }),
    ),
    one(
      "palindrome-merge",
      "Merge Into a Palindrome",
      "medium",
      "In one step you may replace two neighbours by their sum. Return the fewest steps after which `nums` reads the same backwards.",
      "int",
      (l) => {
        const c = [...l];
        let i = 0,
          j = c.length - 1,
          n = 0;
        while (i < j) {
          const a = c[i] ?? 0,
            b = c[j] ?? 0;
          if (a === b) {
            i += 1;
            j -= 1;
          } else if (a < b) {
            c[i + 1] = (c[i + 1] ?? 0) + a;
            i += 1;
            n += 1;
          } else {
            c[j - 1] = (c[j - 1] ?? 0) + b;
            j -= 1;
            n += 1;
          }
        }
        return n;
      },
      "Compare both ends. The smaller one has to grow.",
      ints(1, 6, { small: [5, 9], most: 400 }),
    ),
    one(
      "max-pair-sum",
      "The Fairest Pairs",
      "medium",
      "`nums` has an even length. Put its numbers into pairs so that the largest sum of a pair is as small as possible, and return that sum.",
      "int",
      (l) => {
        const s = [...l].sort((a, b) => a - b);
        return Math.max(...s.map((v, i) => v + (s[s.length - 1 - i] ?? 0)));
      },
      "The smallest with the largest.",
      {
        ...zero,
        small: (r) => r.many(2 * r.int(2, 4), () => r.int(1, 30)),
        big: (r) => r.many(300, () => r.int(1, 900)),
        edges: [[1, 2]],
        say: "2 to 400 whole numbers from 1 to 900, an even number of them",
      },
    ),
    one(
      "swap-pairs",
      "Longest Stretch After One Deletion",
      "medium",
      "`nums` holds 0 and 1. Delete exactly one number. Return the length of the longest stretch of 1 that's left.",
      "int",
      (l) =>
        Math.max(
          ...l.map((_, i) =>
            Math.max(
              ...l
                .filter((_, j) => j !== i)
                .join("")
                .split("0")
                .map((g) => g.length),
              0,
            ),
          ),
        ),
      "A window with at most one 0; its length minus 1.",
      ints(0, 1, { small: [6, 10], most: 60 }),
    ),
  ];
};

/* ------------------------------------------------------------------------------------- Two sorted lists */

const merging = (): Problem[] => {
  const g = ints(0, 25, { small: [4, 6], sorted: true, most: 200 });
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "int" | "int[]" | "double",
    run: (a: number[], b: number[]) => JsonValue,
    hint: string,
  ) =>
    problem<[number[], number[]]>({
      slug: `two-lists-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["two pointers", "merging"],
      text: `\`a\` and \`b\` are sorted in ascending order. ${textIs}`,
      name: "solve",
      params: [
        ["a", "int[]", g],
        ["b", "int[]", g],
      ],
      returns,
      solve: run,
      hints: [
        "One index in each list. The smaller number is the next to be dealt with.",
        hint,
        "When one list has ended, the rest of the other still counts.",
      ],
      mistake: "Forgetting what's left in the longer list.",
      aim: "O(n + m)",
    });
  const all = (a: number[], b: number[]) => [...a, ...b].sort((x, y) => x - y);
  const uniq = (l: number[]) => [...new Set(l)];
  return [
    two(
      "merge",
      "Merge Two Sorted Lists",
      "easy",
      "Return all their numbers as one sorted list.",
      "int[]",
      all,
      "Equal numbers: take either one first.",
    ),
    two(
      "merge-down",
      "Merge From Large to Small",
      "easy",
      "Return all their numbers in **descending** order.",
      "int[]",
      (a, b) => all(a, b).reverse(),
      "Begin at the ends of both lists.",
    ),
    two(
      "union",
      "Everything Once",
      "easy",
      "Return every number that stands in at least one of them, once, in ascending order.",
      "int[]",
      (a, b) => uniq(all(a, b)),
      "Skip a number that equals the last one you took.",
    ),
    two(
      "shared",
      "What They Share",
      "easy",
      "Return every number that stands in both, once, in ascending order.",
      "int[]",
      (a, b) => uniq(a).filter((v) => b.includes(v)),
      "Only when both are equal do both indexes move.",
    ),
    two(
      "minus",
      "In A, Not in B",
      "easy",
      "Return the different numbers of `a` that don't stand in `b`, in ascending order.",
      "int[]",
      (a, b) => uniq(a).filter((v) => !b.includes(v)),
      "Move the index in b up to the first number that isn't smaller.",
    ),
    two(
      "first-shared",
      "The Smallest They Share",
      "easy",
      "Return the smallest number that stands in both, or -1.",
      "int",
      (a, b) => a.find((v) => b.includes(v)) ?? -1,
      "Move the index that stands at the smaller number.",
    ),
    two(
      "closest",
      "The Closest Two",
      "medium",
      "Take one number from each. Return the smallest difference, without its sign.",
      "int",
      (a, b) => Math.min(...a.flatMap((x) => b.map((y) => Math.abs(x - y)))),
      "Compare, then move the smaller one: only that can bring them closer.",
    ),
    two(
      "count-less",
      "Smaller Ones on the Other Side",
      "medium",
      "Return for each number of `a` how many numbers of `b` are smaller than it.",
      "int[]",
      (a, b) => a.map((x) => b.filter((y) => y < x).length),
      "The index in b never has to go back.",
    ),
    two(
      "pairs-less",
      "Pairs Where A Wins",
      "medium",
      "Return how many pairs of one number from each have the one of `a` greater than the one of `b`.",
      "int",
      (a, b) => sum(a.map((x) => b.filter((y) => y < x).length)),
      "Add up how many smaller ones there are for each.",
    ),
    two(
      "median",
      "The Middle of Both",
      "hard",
      "Return the median of all their numbers together: the middle one, or the average of the two in the middle.",
      "double",
      (a, b) => {
        const l = all(a, b),
          h = l.length / 2;
        return l.length % 2 ? (l[Math.floor(h)] ?? 0) : ((l[h - 1] ?? 0) + (l[h] ?? 0)) / 2;
      },
      "Merging half of it is enough. Interviewers also like the binary search for a cut in the shorter list.",
    ),
    two(
      "max-path",
      "Change Trains",
      "hard",
      "Start in either list at its beginning and walk to the right. At a number that stands in both you may change to the other list, and it counts once. Return the largest sum of a walk. Every number stands at most once in a list.",
      "int",
      (a0, b0) => {
        const a = uniq(a0),
          b = uniq(b0);
        const cut = (l: number[], from: number, to: number) =>
          sum(l.filter((v) => v > from && v < to));
        const s = a.filter((v) => b.includes(v));
        let t = 0,
          last = -1;
        for (const v of [...s, Infinity]) {
          t += Math.max(cut(a, last, v), cut(b, last, v)) + (v === Infinity ? 0 : v);
          last = v;
        }
        return t;
      },
      "Between two shared numbers take the richer way.",
    ),
    two(
      "absent",
      "Numbers Neither Has",
      "easy",
      "Return the whole numbers from 0 to 25 that stand in neither, in ascending order.",
      "int[]",
      (a, b) =>
        Array.from({ length: 26 }, (_, i) => i).filter((v) => !a.includes(v) && !b.includes(v)),
      "Count from 0 to 25 and move both indexes along.",
    ),
  ].map((p) =>
    p.slug === "two-lists-max-path"
      ? ({
          ...p,
          params: [
            ["a", "int[]", ints(0, 25, { small: [4, 6], sorted: true, distinct: true, most: 20 })],
            ["b", "int[]", ints(0, 25, { small: [4, 6], sorted: true, distinct: true, most: 20 })],
          ],
        } as Problem)
      : p,
  );
};

export const POINTERS: Family[] = [
  family("dsa_pointers", "Two ends of a sorted list", ends),
  family("dsa_pointers", "Two indexes in one list", sortedWork),
  family("dsa_pointers", "Two sorted lists", merging),
  family("dsa_pointers", "Windows of fixed size", fixed),
  family("dsa_pointers", "Windows: at most k", growing),
  family("dsa_pointers", "Windows: at least k", enough),
  family("dsa_pointers", "Windows: exactly k", exact),
  family("dsa_pointers", "Windows of letters", letters),
];
