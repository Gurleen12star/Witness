import type { Difficulty, JsonValue } from "@witness/shared";
import {
  digits,
  family,
  ints,
  made,
  problem,
  sum,
  whole,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const up = (a: number, b: number) => a - b;
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/* ----------------------------------------------------------------------------------------- The best K */

const KEYS: { id: string; name: string; text: string; of: (v: number) => number }[] = [
  { id: "value", name: "Value", text: "its value", of: (v) => v },
  { id: "abs", name: "Size Without Sign", text: "its absolute value", of: Math.abs },
  { id: "digit-sum", name: "Digit Sum", text: "the sum of its digits", of: (v) => sum(digits(v)) },
  { id: "last-digit", name: "Last Digit", text: "its last digit", of: (v) => Math.abs(v) % 10 },
  {
    id: "far",
    name: "Distance From 20",
    text: "its distance from 20",
    of: (v) => Math.abs(v - 20),
  },
  {
    id: "bits",
    name: "Number of 1 Bits",
    text: "how many 1s its absolute value has in binary",
    of: (v) => [...Math.abs(v).toString(2)].filter((b) => b === "1").length,
  },
  {
    id: "largest-digit",
    name: "Largest Digit",
    text: "its largest digit",
    of: (v) => Math.max(...digits(v)),
  },
  {
    id: "rest",
    name: "Remainder by 7",
    text: "the remainder of its absolute value when divided by 7",
    of: (v) => Math.abs(v) % 7,
  },
  {
    id: "mirror",
    name: "Mirror Number",
    text: "its digits read backwards, as a number",
    of: (v) => Number([...String(Math.abs(v))].reverse().join("")),
  },
  {
    id: "divisors",
    name: "Number of Divisors",
    text: "how many whole numbers divide its absolute value (for 0 that's 0)",
    of: (v) => span(1, Math.abs(v)).filter((d) => v % d === 0).length,
  },
  {
    id: "product",
    name: "Digit Product",
    text: "the product of its digits",
    of: (v) => digits(v).reduce((a, b) => a * b, 1),
  },
];
const TOP_ASKS: {
  id: string;
  name: (n: string, d: string) => string;
  text: string;
  returns: "int" | "int[]";
  run: (s: number[], k: number) => JsonValue;
  hint: string;
}[] = [
  {
    id: "list",
    name: (n, d) => `K Numbers With the ${d} ${n}`,
    text: "Return the first `k` numbers of that order.",
    returns: "int[]",
    run: (s, k) => s.slice(0, k),
    hint: "A heap of size k: when it grows larger, the worst one goes.",
  },
  {
    id: "kth",
    name: (n, d) => `The K-th by ${n}, ${d} First`,
    text: "Return number `k` of that order, counted from 1.",
    returns: "int",
    run: (s, k) => s[k - 1] ?? -1,
    hint: "The top of a heap of size k is the answer.",
  },
  {
    id: "sum",
    name: (n, d) => `Sum of the K With the ${d} ${n}`,
    text: "Return the sum of the first `k` numbers of that order.",
    returns: "int",
    run: (s, k) => sum(s.slice(0, k)),
    hint: "Add when one comes in, subtract when one goes.",
  },
  {
    id: "rest",
    name: (n, d) => `Without the K With the ${d} ${n}`,
    text: "Return the sum of all numbers except the first `k` of that order.",
    returns: "int",
    run: (s, k) => sum(s.slice(k)),
    hint: "The total minus what the heap holds.",
  },
];
const best = (): Problem[] =>
  KEYS.flatMap((key) =>
    ([true, false] as const).flatMap((large) =>
      TOP_ASKS.map((ask) =>
        problem<[number[], number]>({
          slug: `heap-top-${key.id}-${large ? "large" : "small"}-${ask.id}`,
          title: ask.name(key.name, large ? "Largest" : "Smallest"),
          level: key.id === "value" ? "easy" : "medium",
          module: 2,
          tags: ["heap", "top k"],
          text: `The key of a number is ${key.text}. Order \`nums\` by the key, the ${large ? "largest" : "smallest"} first; numbers with the same key by their value, the smaller first. ${ask.text}`,
          name: "solve",
          params: [
            ["nums", "int[]", ints(-20, 70, { small: [6, 9] })],
            ["k", "int", whole(1, 4, 100)],
          ],
          returns: ask.returns,
          fit: ([l, k]) => [l, ((k - 1) % l.length) + 1],
          solve: (l, k) =>
            ask.run(
              [...l].sort(
                (a, b) => (large ? key.of(b) - key.of(a) : key.of(a) - key.of(b)) || a - b,
              ),
              k,
            ),
          hints: [
            "Sorting works in O(n log n). You need only k of them.",
            ask.hint,
            "Put pairs on the heap: key first, then the value for equal keys.",
          ],
          mistake:
            "Using the wrong kind of heap: to keep the k largest, the smallest of them must be on top.",
          aim: "O(n log k)",
        }),
      ),
    ),
  );

/* --------------------------------------------------------------------------------- Take, change, put back */

type Play = {
  id: string;
  name: string;
  text: string;
  step: (h: number[]) => void;
  stop: (h: number[]) => boolean;
  ask: "last" | "sum" | "rounds" | "max";
  gen?: Gen<number[]>;
  hint: string;
  k?: boolean;
};
const plays = (): Problem[] => {
  const max = (h: number[]) => {
    h.sort((a, b) => b - a);
    return h.shift() ?? 0;
  };
  const min = (h: number[]) => {
    h.sort(up);
    return h.shift() ?? 0;
  };
  const g = ints(1, 30, { small: [4, 7], most: 300 });
  const until: Play[] = [
    {
      id: "smash",
      name: "Two Stones Crash",
      text: "Take the two heaviest stones and smash them together. If they're equal, both are gone; otherwise a stone with the difference is put back. Go on while there are at least two.",
      step: (h) => {
        const a = max(h),
          b = max(h);
        if (a !== b) h.push(a - b);
      },
      stop: (h) => h.length < 2,
      ask: "last",
      hint: "You need the two largest again and again.",
    },
    {
      id: "ropes",
      name: "Tie the Ropes",
      text: "Tie the two shortest ropes together to one; that costs their total length. Go on until one rope is left.",
      step: (h) => {
        h.push(min(h) + min(h));
      },
      stop: (h) => h.length < 2,
      ask: "sum",
      hint: "What's tied early is paid for again and again, so tie short ropes first.",
    },
    {
      id: "sticks-difference",
      name: "Shrink by the Smallest",
      text: "Take the smallest number away from all numbers and drop the zeros. Go on until nothing is left.",
      step: (h) => {
        const m = min(h);
        const r = h.map((v) => v - m).filter(Boolean);
        h.splice(0, h.length, ...r);
      },
      stop: (h) => !h.length,
      ask: "rounds",
      hint: "Each different value costs one round.",
    },
    {
      id: "average",
      name: "The Two Largest Meet",
      text: "Take the two largest numbers and put back their average, rounded down. Go on until one number is left.",
      step: (h) => {
        h.push(Math.floor((max(h) + max(h)) / 2));
      },
      stop: (h) => h.length < 2,
      ask: "last",
      hint: "A heap with the largest on top.",
    },
    {
      id: "pairs",
      name: "Smallest and Largest",
      text: "Take the smallest and the largest number and put back their difference. Go on until one number is left.",
      step: (h) => {
        const a = max(h),
          b = min(h);
        h.push(a - b);
      },
      stop: (h) => h.length < 2,
      ask: "last",
      hint: "Two heaps, or a sorted structure that gives both ends.",
    },
    {
      id: "sweet",
      name: "Sweet Enough",
      text: "While some number is less than 20 and there are at least two, take the two smallest, a and b with a ≤ b, and put back a + 2b.",
      step: (h) => {
        const a = min(h),
          b = min(h);
        h.push(a + 2 * b);
      },
      stop: (h) => h.length < 2 || Math.min(...h) >= 20,
      ask: "rounds",
      hint: "The smallest number tells you whether to go on.",
    },
    {
      id: "three",
      name: "Tie Three at a Time",
      text: "Take the three smallest numbers (or all, if there are fewer) and put back their sum; that costs the sum. Go on until one number is left.",
      step: (h) => {
        h.push(sum(Array.from({ length: Math.min(3, h.length) }, () => min(h))));
      },
      stop: (h) => h.length < 2,
      ask: "sum",
      hint: "The same idea as with two.",
    },
  ];
  const rounds: Play[] = [
    {
      id: "halve",
      name: "Halve the Largest",
      text: "`k` times: take the largest number and put back half of it, rounded up.",
      step: (h) => {
        h.push(Math.ceil(max(h) / 2));
      },
      stop: () => false,
      ask: "sum",
      hint: "Only the largest is worth touching.",
      k: true,
    },
    {
      id: "root",
      name: "The Root of the Largest",
      text: "`k` times: take the largest number and put back its square root, rounded down.",
      step: (h) => {
        h.push(Math.floor(Math.sqrt(max(h))));
      },
      stop: () => false,
      ask: "sum",
      hint: "Only the largest is worth touching.",
      k: true,
    },
    {
      id: "raise",
      name: "Raise the Smallest",
      text: "`k` times: take the smallest number and put back 1 more.",
      step: (h) => {
        h.push(min(h) + 1);
      },
      stop: () => false,
      ask: "max",
      hint: "A heap with the smallest on top.",
      k: true,
    },
    {
      id: "double",
      name: "Double the Smallest",
      text: "`k` times: take the smallest number and put back twice of it.",
      step: (h) => {
        h.push(2 * min(h));
      },
      stop: () => false,
      ask: "sum",
      hint: "A heap with the smallest on top.",
      k: true,
    },
    {
      id: "flip",
      name: "Turn the Smallest Round",
      text: "`k` times: take the smallest number and put it back with the other sign.",
      step: (h) => {
        h.push(-min(h));
      },
      stop: () => false,
      ask: "sum",
      hint: "Once nothing is negative, the same small number goes to and fro.",
      k: true,
      gen: ints(-12, 12, { small: [4, 7], most: 300 }),
    },
    {
      id: "sweets",
      name: "Take the Most",
      text: "`k` times: take the largest number v, eat v sweets, and put back a third of it, rounded up.",
      step: () => undefined,
      stop: () => false,
      ask: "sum",
      hint: "Add what you take, not what's left.",
      k: true,
    },
  ];
  const say = {
    last: "Return the number that's left, or 0 if nothing is.",
    sum: "Return the total cost.",
    rounds: "Return how many rounds that takes.",
    max: "Return the smallest number at the end.",
  };
  return [
    ...until.map((p) =>
      problem<[number[]]>({
        slug: `heap-play-${p.id}`,
        title: p.name,
        level: "medium",
        module: 1,
        tags: ["heap", "simulation"],
        text: `${p.text} ${say[p.ask]}`,
        name: "solve",
        params: [["nums", "int[]", p.gen ?? g]],
        returns: "int",
        solve: (l) => {
          const h = [...l];
          let n = 0,
            cost = 0;
          while (!p.stop(h)) {
            p.step(h);
            n += 1;
            if (p.ask === "sum") cost += h.at(-1) ?? 0;
          }
          return p.ask === "last" ? (h[0] ?? 0) : p.ask === "sum" ? cost : n;
        },
        hints: [
          "Sorting again after every round is slow. What gives you the largest or smallest at once?",
          p.hint,
          "Python's heap has the smallest on top: put negative numbers in for the largest.",
        ],
        mistake: "Looking through the whole list in every round.",
        aim: "O(n log n)",
      }),
    ),
    ...rounds.map((p) =>
      problem<[number[], number]>({
        slug: `heap-play-${p.id}`,
        title: p.name,
        level: "medium",
        module: 1,
        tags: ["heap", "simulation"],
        text: `${p.text} ${p.id === "sweets" ? "Return how many sweets you ate." : p.ask === "max" ? "Return the smallest number at the end." : "Return the sum of all numbers at the end."}`,
        name: "solve",
        params: [
          ["nums", "int[]", p.gen ?? g],
          ["k", "int", whole(1, 5, p.id === "double" ? 40 : 300)],
        ],
        returns: "int",
        solve: (l, k) => {
          const h = [...l];
          let eaten = 0;
          for (let i = 0; i < k; i += 1)
            if (p.id === "sweets") {
              const v = max(h);
              eaten += v;
              h.push(Math.ceil(v / 3));
            } else p.step(h);
          return p.id === "sweets" ? eaten : p.ask === "max" ? Math.min(...h) : sum(h);
        },
        hints: [
          "Sorting again after every round is slow. What gives you the largest or smallest at once?",
          p.hint,
          "Take one off, put one back: 2 log n steps a round.",
        ],
        mistake: "Looking through the whole list in every round.",
        aim: "O((n + k) log n)",
      }),
    ),
  ];
};

/* ----------------------------------------------------------------------------------------- Numbers in a stream */

const streams = (): Problem[] => {
  const g = ints(1, 40, { small: [5, 8], most: 500 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (seen: number[]) => number,
    hint: string,
    returns: "int[]" = "int[]",
  ) =>
    problem<[number[]]>({
      slug: `heap-stream-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["heap", "streams"],
      text: `The numbers of \`nums\` arrive one after the other. After each arrival, note ${text}. Return your notes.`,
      name: "notes",
      params: [["nums", "int[]", g]],
      returns,
      solve: (l) => l.map((_, i) => run(l.slice(0, i + 1))),
      hints: [
        "What do you have to keep of the numbers so far, and what can you forget?",
        hint,
        "Each arrival should cost O(log n).",
      ],
      mistake: "Sorting everything again for each number.",
      aim: "O(n log n)",
    });
  const sorted = (l: number[]) => [...l].sort(up);
  const withK = (
    id: string,
    name: string,
    text: string,
    run: (seen: number[], k: number) => number,
    hint: string,
  ) =>
    problem<[number[], number]>({
      slug: `heap-stream-${id}`,
      title: name,
      level: "medium",
      module: 3,
      tags: ["heap", "streams"],
      text: `The numbers of \`nums\` arrive one after the other. After each arrival, note ${text}. Return your notes.`,
      name: "notes",
      params: [
        ["nums", "int[]", g],
        ["k", "int", whole(1, 4, 60)],
      ],
      returns: "int[]",
      solve: (l, k) => l.map((_, i) => run(l.slice(0, i + 1), k)),
      hints: [
        "What do you have to keep of the numbers so far, and what can you forget?",
        hint,
        "Each arrival should cost O(log n).",
      ],
      mistake: "Keeping everything when k numbers are enough.",
      aim: "O(n log k)",
    });
  return [
    one(
      "median-low",
      "The Middle So Far",
      "hard",
      "the middle number so far in ascending order; of two middle ones, the smaller",
      (l) => sorted(l)[Math.floor((l.length - 1) / 2)] ?? 0,
      "Two heaps: the smaller half with its largest on top, the larger half with its smallest on top.",
    ),
    one(
      "median-high",
      "The Upper Middle So Far",
      "hard",
      "the middle number so far in ascending order; of two middle ones, the larger",
      (l) => sorted(l)[Math.floor(l.length / 2)] ?? 0,
      "Two heaps whose sizes differ by at most one.",
    ),
    one(
      "median-twice",
      "Twice the Median So Far",
      "hard",
      "twice the median so far, so that it's whole: twice the middle number, or the sum of the two middle ones",
      (l) => {
        const s = sorted(l);
        return (s[Math.floor((l.length - 1) / 2)] ?? 0) + (s[Math.floor(l.length / 2)] ?? 0);
      },
      "The tops of two heaps that split the numbers in halves.",
    ),
    one(
      "quarter",
      "The Lower Quarter So Far",
      "hard",
      "the number at place ⌈n / 4⌉ in ascending order, where n is how many there are so far",
      (l) => sorted(l)[Math.ceil(l.length / 4) - 1] ?? 0,
      "Two heaps in the proportion 1 to 3.",
    ),
    one(
      "second",
      "The Second Largest So Far",
      "easy",
      "the second largest number so far, copies counted, or -1",
      (l) => sorted(l).at(-2) ?? -1,
      "Two variables are enough.",
    ),
    one(
      "closest",
      "The Closest Two So Far",
      "medium",
      "the smallest difference between any two numbers so far, or -1",
      (l) => {
        const s = sorted(l);
        return l.length < 2 ? -1 : Math.min(...s.slice(1).map((v, i) => v - (s[i] ?? 0)));
      },
      "A new number can only be close to its two neighbours in sorted order.",
    ),
    one(
      "spread",
      "The Spread So Far",
      "easy",
      "the largest minus the smallest number so far",
      (l) => Math.max(...l) - Math.min(...l),
      "Two variables are enough.",
    ),
    one(
      "free",
      "The Smallest Free Number",
      "medium",
      "the smallest whole number from 1 on that hasn't arrived yet",
      (l) => {
        let v = 1;
        while (l.includes(v)) v += 1;
        return v;
      },
      "It never gets smaller.",
    ),
    withK(
      "kth-large",
      "The K-th Largest So Far",
      "the `k`-th largest number so far, copies counted, or -1 while there are fewer",
      (l, k) => sorted(l).at(-k) ?? -1,
      "A heap of the k largest, the smallest of them on top.",
    ),
    withK(
      "kth-small",
      "The K-th Smallest So Far",
      "the `k`-th smallest number so far, copies counted, or -1 while there are fewer",
      (l, k) => sorted(l)[k - 1] ?? -1,
      "A heap of the k smallest, the largest of them on top.",
    ),
    withK(
      "sum-large",
      "The Sum of the K Largest So Far",
      "the sum of the `k` largest numbers so far (of all, while there are fewer)",
      (l, k) => sum(sorted(l).slice(-k)),
      "Keep the sum of the heap as numbers come and go.",
    ),
    withK(
      "sum-small",
      "The Sum of the K Smallest So Far",
      "the sum of the `k` smallest numbers so far (of all, while there are fewer)",
      (l, k) => sum(sorted(l).slice(0, k)),
      "Keep the sum of the heap as numbers come and go.",
    ),
    withK(
      "window-kth",
      "The Largest of the Last K",
      "the largest of the last `k` numbers (of all, while there are fewer)",
      (l, k) => Math.max(...l.slice(-k)),
      "A heap with places: throw the top away while it's too old.",
    ),
    withK(
      "window-min",
      "The Smallest of the Last K",
      "the smallest of the last `k` numbers (of all, while there are fewer)",
      (l, k) => Math.min(...l.slice(-k)),
      "A heap with places: throw the top away while it's too old.",
    ),
  ];
};

/* ----------------------------------------------------------------------------------------- Many sorted lists */

const lists: Gen<number[][]> = {
  say: "1 to 60 lists, each with 1 to 30 numbers from 0 to 999 in ascending order",
  small: (r) => r.many(r.int(2, 4), () => r.many(r.int(2, 4), () => r.int(0, 30)).sort(up)),
  big: (r) => r.many(40, () => r.many(20, () => r.int(0, 999)).sort(up)),
  edges: [[[4]], [[1, 2], [1]]],
};
const merging = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    run: (l: number[][]) => JsonValue,
    hint: string,
  ) =>
    problem<[number[][]]>({
      slug: `heap-lists-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["heap", "merging"],
      text: `Each list in \`lists\` is sorted in ascending order. ${text}`,
      name: "solve",
      params: [["lists", "int[][]", lists]],
      returns,
      solve: run,
      hints: [
        "Only the first number of each list can be the next one.",
        hint,
        "Take the smallest off and put the next number of its list in.",
      ],
      mistake: "Forgetting which list a number came from.",
      aim: "O(n log k) for n numbers in k lists",
    });
  const withK = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[][], k: number) => number,
    hint: string,
  ) =>
    problem<[number[][], number]>({
      slug: `heap-lists-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["heap", "merging"],
      text: `Each list in \`lists\` is sorted in ascending order. ${text}`,
      name: "solve",
      params: [
        ["lists", "int[][]", lists],
        ["k", "int", whole(1, 9, 500)],
      ],
      returns: "int",
      solve: run,
      hints: [
        "Only the first number of each list can be the next one.",
        hint,
        "Take the smallest off and put the next number of its list in.",
      ],
      mistake: "Merging everything when k steps are enough.",
      aim: "O(k log(number of lists))",
    });
  const range = (l: number[][]) => {
    let bestLow = 0,
      bestLen = Infinity;
    const all = l.flatMap((x, i) => x.map((v) => [v, i] as const)).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < all.length; i += 1) {
      const need = new Set(l.map((_, j) => j));
      for (let j = i; j < all.length; j += 1) {
        need.delete(all[j]?.[1] ?? 0);
        if (!need.size) {
          const len = (all[j]?.[0] ?? 0) - (all[i]?.[0] ?? 0);
          if (len < bestLen) {
            bestLen = len;
            bestLow = all[i]?.[0] ?? 0;
          }
          break;
        }
      }
    }
    return [bestLow, bestLow + bestLen];
  };
  return [
    one(
      "merge",
      "Merge Many Sorted Lists",
      "hard",
      "Return all numbers as one sorted list.",
      "int[]",
      (l) => l.flat().sort(up),
      "A heap with one number from each list.",
    ),
    one(
      "merge-once",
      "Merge Many Lists, Each Value Once",
      "hard",
      "Return all different numbers as one sorted list.",
      "int[]",
      (l) => [...new Set(l.flat())].sort(up),
      "Skip a number that equals the last one you took.",
    ),
    one(
      "median",
      "The Middle of Many Lists",
      "hard",
      "Return the middle number of all numbers together in ascending order; of two middle ones, the smaller.",
      "int",
      (l) => {
        const s = l.flat().sort(up);
        return s[Math.floor((s.length - 1) / 2)] ?? 0;
      },
      "Stop half way through the merging.",
    ),
    one(
      "range",
      "One From Each List",
      "hard",
      "Return `[low, high]`: the shortest range that holds at least one number of each list; of several, the one with the smallest low.",
      "int[]",
      range,
      "With the first number of each list on the heap, the range goes from the smallest to the largest so far. Move the smallest on.",
    ),
    one(
      "shared",
      "In Every List",
      "medium",
      "Return the numbers that stand in every list, each once, in ascending order.",
      "int[]",
      (l) => [...new Set(l[0])].filter((v) => l.every((x) => x.includes(v))).sort(up),
      "Count in how many lists each value stands.",
    ),
    withK(
      "kth",
      "The K-th Smallest of All",
      "medium",
      "Return the `k`-th smallest of all numbers together, copies counted, or -1.",
      (l, k) => l.flat().sort(up)[k - 1] ?? -1,
      "k steps of the merging.",
    ),
    withK(
      "sum",
      "The Sum of the K Smallest of All",
      "medium",
      "Return the sum of the `k` smallest of all numbers together (of all, if there are fewer).",
      (l, k) => sum(l.flat().sort(up).slice(0, k)),
      "Add while you merge.",
    ),
    withK(
      "which",
      "From Which List?",
      "medium",
      "Merge the lists; equal numbers come from the list with the smaller index first. Return the index of the list from which number `k` comes, counted from 1, or -1.",
      (l, k) =>
        l
          .flatMap((x, i) => x.map((v) => [v, i] as const))
          .sort((a, b) => a[0] - b[0] || a[1] - b[1])[k - 1]?.[1] ?? -1,
      "Put pairs on the heap: number and list.",
    ),
  ];
};

/* ------------------------------------------------------------------------------- The next number of a row */

const rows = (): Problem[] => {
  const made1 = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    next: (n: number) => number,
    hint: string,
  ) =>
    problem<[number]>({
      slug: `heap-row-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["heap", "sequences"],
      text,
      name: "nth",
      params: [["n", "int", whole(1, 20, 500)]],
      returns: "int",
      solve: next,
      hints: [
        "Testing every number one by one is slow: such numbers get rare.",
        hint,
        "Take the smallest off the heap n times, and put its followers in. Watch out for copies.",
      ],
      mistake: "Taking the same number twice.",
      aim: "O(n log n)",
    });
  const build = (n: number, from: number, by: (v: number) => number[]) => {
    const seen = new Set([from]);
    let q = [from];
    let v = from;
    for (let i = 0; i < n; i += 1) {
      q.sort(up);
      v = q.shift() ?? 0;
      for (const w of by(v))
        if (!seen.has(w) && w < 2147483647) {
          seen.add(w);
          q.push(w);
        }
      if (q.length > 3 * n) q = q.sort(up).slice(0, 3 * n);
    }
    return v;
  };
  const sets = [
    [2, 3, 5],
    [2, 3],
    [2, 5],
    [3, 5],
    [2, 7],
    [3, 7],
    [2, 3, 7],
    [3, 5, 7],
    [5, 7],
    [2, 11],
    [2, 5, 7],
    [3, 11],
    [2, 13],
    [5, 11],
    [2, 3, 11],
    [2, 7, 11],
    [3, 5, 11],
    [2, 3, 13],
  ];
  return [
    ...sets
      .map((s) =>
        made1(
          `primes-${s.join("-")}`,
          `Built Only From ${s.slice(0, -1).join(", ")} and ${s.at(-1)}`,
          "medium",
          `Write down, in ascending order, 1 and all numbers whose only prime factors are ${s.slice(0, -1).join(", ")} and ${s.at(-1)}. Return number \`n\`, counted from 1. (It fits into 32 bits.)`,
          (n) => build(n, 1, (v) => s.map((p) => v * p)),
          `From each number v come ${s.map((p) => `${p}v`).join(", ")}.`,
        ),
      )
      .map(
        (p) =>
          ({
            ...p,
            params: [["n", "int", whole(1, 20, p.slug.split("-").length > 4 ? 200 : 100)]],
          }) as Problem,
      ),
    made1(
      "plus-double",
      "Double, or Triple Plus One",
      "medium",
      "Begin with 1. If v is in the row, so are 2v + 1 and 3v + 1. Return number `n` in ascending order, counted from 1.",
      (n) => build(n, 1, (v) => [2 * v + 1, 3 * v + 1]),
      "From each number v come 2v + 1 and 3v + 1.",
    ),
    made1(
      "plus-five",
      "Double, or Add Five",
      "medium",
      "Begin with 1. If v is in the row, so are 2v and v + 5. Return number `n` in ascending order, counted from 1.",
      (n) => build(n, 1, (v) => [2 * v, v + 5]),
      "From each number v come 2v and v + 5.",
    ),
    made1(
      "squares",
      "Square, or Triple",
      "medium",
      "Begin with 2. If v is in the row, so are v² and 3v. Return number `n` in ascending order, counted from 1. (It fits into 32 bits.)",
      (n) => build(n, 2, (v) => [v * v, 3 * v]),
      "From each number v come v² and 3v.",
    ),
  ].map((p) =>
    p.slug === "heap-row-squares"
      ? ({ ...p, params: [["n", "int", whole(1, 20, 60)]] } as Problem)
      : p,
  );
};

/* --------------------------------------------------------------------------------------------- Pairs and points */

const pairs = (): Problem[] => {
  const s = ints(1, 40, { small: [3, 5], sorted: true, most: 60 });
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    run: (a: number[], b: number[], k: number) => JsonValue,
    hint: string,
  ) =>
    problem<[number[], number[], number]>({
      slug: `heap-pair-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["heap", "pairs"],
      text: `\`a\` and \`b\` are sorted in ascending order. A pair takes one number from each; different places make different pairs. ${text}`,
      name: "solve",
      params: [
        ["a", "int[]", s],
        ["b", "int[]", s],
        ["k", "int", whole(1, 6, 200)],
      ],
      returns,
      fit: ([a, b, k]) => [a, b, Math.min(k, a.length * b.length)],
      solve: run,
      hints: [
        "You needn't build all pairs. Which one is certainly the first?",
        hint,
        "After (i, j) only (i, j + 1) and (i + 1, j) can follow. Don't put a pair in twice.",
      ],
      mistake: "Building all pairs and sorting them.",
      aim: "O(k log k)",
    });
  const all = (a: number[], b: number[], f: (x: number, y: number) => number) =>
    a.flatMap((x) => b.map((y) => f(x, y))).sort(up);
  const pts: Gen<number[][]> = {
    say: "1 to 300 points `[x, y]` with whole numbers from -50 to 50",
    small: (r) => r.many(r.int(4, 6), () => [r.int(-9, 9), r.int(-9, 9)]),
    big: (r) => r.many(300, () => [r.int(-50, 50), r.int(-50, 50)]),
    edges: [
      [[0, 0]],
      [
        [1, 2],
        [2, 1],
      ],
    ],
  };
  const dist: [string, string, string, (x: number, y: number) => number][] = [
    ["euclid", "as the Crow Flies", "x² + y²", (x, y) => x * x + y * y],
    ["manhattan", "Along the Streets", "|x| + |y|", (x, y) => Math.abs(x) + Math.abs(y)],
    [
      "king",
      "in King's Moves",
      "the larger of |x| and |y|",
      (x, y) => Math.max(Math.abs(x), Math.abs(y)),
    ],
  ];
  return [
    two(
      "sum",
      "The K Smallest Pair Sums",
      "medium",
      "Return the `k` smallest sums of pairs in ascending order.",
      "int[]",
      (a, b, k) => all(a, b, (x, y) => x + y).slice(0, k),
      "The first of both lists.",
    ),
    two(
      "sum-kth",
      "The K-th Smallest Pair Sum",
      "medium",
      "Return the `k`-th smallest sum of a pair.",
      "int",
      (a, b, k) => all(a, b, (x, y) => x + y)[k - 1] ?? 0,
      "The first of both lists.",
    ),
    two(
      "product-kth",
      "The K-th Smallest Pair Product",
      "medium",
      "All numbers are positive. Return the `k`-th smallest product of a pair.",
      "int",
      (a, b, k) => all(a, b, (x, y) => x * y)[k - 1] ?? 0,
      "The first of both lists: all numbers are positive.",
    ),
    two(
      "sum-large",
      "The K Largest Pair Sums",
      "medium",
      "Return the `k` largest sums of pairs in descending order.",
      "int[]",
      (a, b, k) =>
        all(a, b, (x, y) => x + y)
          .reverse()
          .slice(0, k),
      "The last of both lists.",
    ),
    two(
      "difference",
      "The K-th Smallest Pair Difference",
      "hard",
      "Return the `k`-th smallest difference of a pair, without its sign.",
      "int",
      (a, b, k) => all(a, b, (x, y) => Math.abs(x - y))[k - 1] ?? 0,
      "For each number of a, the nearest ones in b stand around its place.",
    ),
    ...dist.flatMap(([id, name, text, f]) => [
      problem<[number[][], number]>({
        slug: `heap-near-${id}-list`,
        title: `The K Nearest Points, ${name.replace(/^./, (c) => c.toUpperCase())}`,
        level: "medium",
        module: 2,
        tags: ["heap", "points"],
        text: `The distance of a point \`[x, y]\` from the origin is ${text}. Return the \`k\` nearest points of \`points\`, in any order. Points at the same distance: the one that stands first in \`points\` is taken first.`,
        name: "nearest",
        params: [
          ["points", "int[][]", pts],
          ["k", "int", whole(1, 4, 100)],
        ],
        returns: "int[][]",
        any: "order",
        fit: ([p, k]) => [p, Math.min(k, p.length)],
        solve: (p, k) =>
          p
            .map((q, i) => [q, i] as const)
            .sort(
              (a, b) =>
                f(a[0][0] ?? 0, a[0][1] ?? 0) - f(b[0][0] ?? 0, b[0][1] ?? 0) || a[1] - b[1],
            )
            .slice(0, k)
            .map((q) => q[0]),
        hints: [
          "You never need a square root to compare distances.",
          "A heap of size k with the farthest on top.",
          "Put distance and place on it, so that ties are decided.",
        ],
        mistake: "Forgetting how ties are decided.",
        aim: "O(n log k)",
      }),
      problem<[number[][], number]>({
        slug: `heap-near-${id}-kth`,
        title: `Distance of the K-th Nearest Point, ${name.replace(/^./, (c) => c.toUpperCase())}`,
        level: "medium",
        module: 2,
        tags: ["heap", "points"],
        text: `The distance of a point \`[x, y]\` from the origin is ${text}. Return the \`k\`-th smallest distance among \`points\`, copies counted.`,
        name: "distance",
        params: [
          ["points", "int[][]", pts],
          ["k", "int", whole(1, 4, 100)],
        ],
        returns: "int",
        fit: ([p, k]) => [p, Math.min(k, p.length)],
        solve: (p, k) => p.map(([x = 0, y = 0]) => f(x, y)).sort(up)[k - 1] ?? 0,
        hints: [
          "Work out all distances.",
          "A heap of size k with the largest on top.",
          "Its top is the answer.",
        ],
        mistake: "Taking the k-th largest.",
        aim: "O(n log k)",
      }),
    ]),
  ];
};

/* --------------------------------------------------------------------------------- Jobs, rooms and machines */

const jobs = (): Problem[] => {
  const tasks: Gen<number[]> = ints(1, 9, { small: [4, 7], most: 300 });
  const nk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    run: (l: number[], k: number) => JsonValue,
    hint: string,
    gen: Gen<number[]> = tasks,
    k: [number, number, number] = [1, 3, 60],
  ) =>
    problem<[number[], number]>({
      slug: `heap-job-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["heap", "scheduling"],
      text,
      name: "solve",
      params: [
        ["nums", "int[]", gen],
        ["k", "int", whole(...k)],
      ],
      returns,
      solve: run,
      hints: [
        "What has to be known at once: who is free next, or what is most urgent?",
        hint,
        "Put times on the heap, together with an index where ties matter.",
      ],
      mistake: "Looking through all machines for every job.",
      aim: "O(n log k)",
    });
  const line = (l: number[], k: number) => {
    const free = Array<number>(k).fill(0);
    return l.map((v) => {
      const i = free.indexOf(Math.min(...free));
      free[i] = (free[i] ?? 0) + v;
      return [i, free[i] ?? 0] as const;
    });
  };
  const pairsGen = (say: string, a: [number, number], b: [number, number]): Gen<number[][]> => ({
    say,
    small: (r) => r.many(r.int(3, 6), () => [r.int(...a), r.int(...b)]),
    big: (r) => r.many(200, () => [r.int(a[0], a[1] * 12), r.int(...b)]),
    edges: [[[a[0], b[0]]]],
  });
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    run: (l: number[][]) => JsonValue,
    hint: string,
    gen: Gen<number[][]>,
  ) =>
    problem<[number[][]]>({
      slug: `heap-job-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["heap", "scheduling"],
      text,
      name: "solve",
      params: [["jobs", "int[][]", gen]],
      returns,
      solve: run,
      hints: [
        "Sort by one of the two numbers, keep a heap by the other.",
        hint,
        "Work through it by hand with three jobs first.",
      ],
      mistake: "Sorting by the wrong number.",
      aim: "O(n log n)",
    });
  const cool = (l: number[], k: number) => {
    const c = [...new Set(l)].map((v) => l.filter((x) => x === v).length).sort((a, b) => b - a);
    const m = c[0] ?? 0;
    return Math.max(l.length, (m - 1) * (k + 1) + c.filter((v) => v === m).length);
  };
  const few = ints(1, 3, { small: [6, 9], most: 300 });
  const cpu = (l: number[][], score: (j: number[], i: number) => [number, number]) => {
    const left = l.map((j, i) => ({ j, i }));
    let t = 0;
    const out: number[] = [];
    let wait = 0;
    while (left.length) {
      let ready = left.filter((x) => (x.j[0] ?? 0) <= t);
      if (!ready.length) {
        t = Math.min(...left.map((x) => x.j[0] ?? 0));
        ready = left.filter((x) => (x.j[0] ?? 0) <= t);
      }
      ready.sort((a, b) => {
        const p = score(a.j, a.i),
          q = score(b.j, b.i);
        return p[0] - q[0] || p[1] - q[1];
      });
      const x = ready[0];
      if (!x) break;
      left.splice(left.indexOf(x), 1);
      wait += t - (x.j[0] ?? 0);
      t += x.j[1] ?? 0;
      out.push(x.i);
    }
    return { out, t, wait };
  };
  const arrive = pairsGen("1 to 200 pairs `[arrives, takes]`", [0, 9], [1, 6]);
  return [
    nk(
      "tills",
      "K Tills",
      "easy",
      "Customers with `nums[i]` minutes of work stand in one queue. There are `k` tills, and the next customer goes to the first till that's free. Return after how many minutes everybody is done.",
      "int",
      (l, k) => Math.max(...line(l, k).map((x) => x[1])),
      "A heap with the time at which each till is free.",
    ),
    nk(
      "which-till",
      "Who Goes Where?",
      "medium",
      "Customers with `nums[i]` minutes of work stand in one queue. There are `k` tills, numbered from 0; the next customer goes to the till that's free first, of several to the one with the smallest number. Return each customer's till.",
      "int[]",
      (l, k) => line(l, k).map((x) => x[0]),
      "Pairs of time and number.",
    ),
    nk(
      "finish",
      "When Is Each One Done?",
      "easy",
      "Customers with `nums[i]` minutes of work stand in one queue. There are `k` tills, and the next customer goes to the first till that's free. Return when each customer is done.",
      "int[]",
      (l, k) => line(l, k).map((x) => x[1]),
      "The new time is the till's old time plus the work.",
    ),
    nk(
      "busiest",
      "The Busiest Till",
      "medium",
      "Customers with `nums[i]` minutes of work stand in one queue. There are `k` tills, numbered from 0; the next customer goes to the till that's free first, of several to the one with the smallest number. Return the largest number of customers one till serves.",
      "int",
      (l, k) => {
        const w = line(l, k).map((x) => x[0]);
        return Math.max(...span(0, k - 1).map((i) => w.filter((x) => x === i).length));
      },
      "Count while you hand them out.",
    ),
    nk(
      "cooldown",
      "Tasks That Need a Break",
      "medium",
      "`nums` holds kinds of tasks; you choose the order. A task takes one unit, and between two tasks of the same kind at least `k` other units must pass, with other tasks or with nothing. Return the fewest units for all tasks.",
      "int",
      cool,
      "The most common kind sets the frame. Or simulate: always the kind with the most left that's allowed.",
      few,
      [0, 3, 60],
    ),
    nk(
      "sweets",
      "The Most in K Minutes",
      "medium",
      "`nums[i]` sweets are in bag i. Each minute you eat all sweets of one bag, then it fills itself again with half of them, rounded down. Return the most you can eat in `k` minutes.",
      "int",
      (l, k) => {
        const h = [...l];
        let t = 0;
        for (let i = 0; i < k; i += 1) {
          h.sort((a, b) => b - a);
          t += h[0] ?? 0;
          h[0] = Math.floor((h[0] ?? 0) / 2);
        }
        return t;
      },
      "Always the fullest bag.",
      ints(1, 40, { small: [3, 5], most: 300 }),
      [1, 5, 300],
    ),
    nk(
      "wealth",
      "Projects With a Threshold",
      "hard",
      "Project i needs a capital of `nums[i]` and brings `nums[i] % 7 + 1` more. You begin with a capital of 5 and may do at most `k` projects, each once; the capital is needed, not spent. Return the largest capital at the end.",
      "int",
      (l, k) => {
        let c = 5;
        const left = [...l];
        for (let i = 0; i < k; i += 1) {
          const ok = left.filter((v) => v <= c).sort((a, b) => (b % 7) - (a % 7));
          const v = ok[0];
          if (v === undefined) break;
          left.splice(left.indexOf(v), 1);
          c += (v % 7) + 1;
        }
        return c;
      },
      "One heap for what you can't afford yet, one for what you can, by profit.",
      ints(0, 20, { small: [4, 7], most: 300 }),
      [1, 4, 60],
    ),
    nk(
      "ladders",
      "Bricks and Ladders",
      "hard",
      "You walk over roofs of the heights `nums`. To climb a step up of d you need d bricks or one ladder; going down is free. You have 12 bricks and `k` ladders. Return the index of the last roof you can reach.",
      "int",
      (l, k) => {
        const h: number[] = [];
        let b = 12;
        for (let i = 1; i < l.length; i += 1) {
          const d = (l[i] ?? 0) - (l[i - 1] ?? 0);
          if (d <= 0) continue;
          h.push(d);
          h.sort(up);
          if (h.length > k) b -= h.shift() ?? 0;
          if (b < 0) return i - 1;
        }
        return l.length - 1;
      },
      "Ladders for the largest steps so far: a heap of size k.",
      ints(1, 20, { small: [6, 9], most: 300 }),
      [0, 2, 60],
    ),
    nk(
      "fuel",
      "Fewest Stops for Fuel",
      "hard",
      "Stations stand 10 km apart, the first after 10 km; station i holds `nums[i]` litres, and a litre is a kilometre. You start with 10 + `k` litres and an endless tank, and want to go 10 km past the last station. Return the fewest stops, or -1.",
      "int",
      (l, k) => {
        let t = 10 + k,
          n = 0;
        const h: number[] = [];
        for (let i = 0; i <= l.length; i += 1) {
          const at = 10 * (i + 1);
          while (t < at) {
            h.sort(up);
            const f = h.pop();
            if (f === undefined) return -1;
            t += f;
            n += 1;
          }
          if (i < l.length) h.push(l[i] ?? 0);
        }
        return n;
      },
      "Pass the stations and remember them. When you run dry, take the largest you've passed.",
      ints(1, 30, { small: [4, 7], most: 200 }),
      [0, 9, 60],
    ),
    two(
      "shortest-first",
      "The Shortest Job First",
      "medium",
      "Job i is `[arrives, takes]`. One worker: when free, she takes of the jobs that have arrived the shortest one (of several, the smallest index), and waits if there is none. Return the order of the jobs.",
      "int[]",
      (l) => cpu(l, (j, i) => [j[1] ?? 0, i]).out,
      "Sort by arrival. A heap of what's waiting, by length.",
      arrive,
    ),
    two(
      "shortest-wait",
      "How Long Do They Wait?",
      "medium",
      "Job i is `[arrives, takes]`. One worker: when free, she takes of the jobs that have arrived the shortest one (of several, the smallest index), and waits if there is none. Return the total time all jobs wait before they begin.",
      "int",
      (l) => cpu(l, (j, i) => [j[1] ?? 0, i]).wait,
      "The same walk; add start minus arrival.",
      arrive,
    ),
    two(
      "longest-first",
      "The Longest Job First",
      "medium",
      "Job i is `[arrives, takes]`. One worker: when free, she takes of the jobs that have arrived the longest one (of several, the smallest index), and waits if there is none. Return when everything is done.",
      "int",
      (l) => cpu(l, (j, i) => [-(j[1] ?? 0), i]).t,
      "Does the order change when everything is done?",
      arrive,
    ),
    two(
      "deadlines",
      "Jobs With a Deadline",
      "hard",
      "Job i is `[deadline, profit]`. Each takes one day, days count from 1, and a job must be done on a day not after its deadline. One job a day. Return the largest total profit.",
      "int",
      (l) => {
        const h: number[] = [];
        for (const [d = 0, p = 0] of [...l].sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0))) {
          h.push(p);
          h.sort(up);
          if (h.length > d) h.shift();
        }
        return sum(h);
      },
      "Sort by deadline. Put the profit on a heap; when there are more jobs than days, the smallest goes.",
      pairsGen("1 to 200 pairs `[deadline, profit]`", [1, 5], [1, 20]),
    ),
    two(
      "courses",
      "The Most Courses",
      "hard",
      "Course i is `[takes, last_day]`: it lasts that many days and must be finished on `last_day` at the latest. One at a time, beginning on day 1. Return how many you can take.",
      "int",
      (l) => {
        const h: number[] = [];
        let t = 0;
        for (const [d = 0, e = 0] of [...l].sort((a, b) => (a[1] ?? 0) - (b[1] ?? 0))) {
          h.push(d);
          t += d;
          if (t > e) {
            h.sort(up);
            t -= h.pop() ?? 0;
          }
        }
        return h.length;
      },
      "Sort by last day. When it doesn't fit any more, the longest course so far goes.",
      pairsGen("1 to 200 pairs `[takes, last_day]`", [1, 6], [2, 18]),
    ),
    two(
      "events",
      "One Event a Day",
      "medium",
      "Event i is `[start, end]`, both days included. Each day you can visit one event that's running. Return the most events you can visit.",
      "int",
      (l) => {
        const left = l.map(([a = 0, b = 0]) => [a, a + b] as const);
        let n = 0;
        for (let d = 0; d <= 400 && left.length; d += 1) {
          const ok = left.filter(([a, b]) => a <= d && b >= d).sort((x, y) => x[1] - y[1]);
          const e = ok[0];
          if (e) {
            left.splice(left.indexOf(e), 1);
            n += 1;
          }
        }
        return n;
      },
      "Each day, of the events that are running, the one that ends first.",
      pairsGen(
        "1 to 200 pairs `[start, days_more]`: the event runs from `start` to `start + days_more`",
        [1, 6],
        [0, 3],
      ),
    ),
  ].map((p) =>
    p.slug === "heap-job-events"
      ? {
          ...p,
          text: [
            "Event i is `[start, days_more]`: it runs from day `start` to day `start + days_more`, both included. Each day you can visit one event that's running. Return the most events you can visit.",
          ],
        }
      : p,
  );
};

/* ------------------------------------------------------------------------------------------ Letters in order */

const letters = (): Problem[] => {
  const s = made<string>(
    "1 to 300 lowercase letters",
    (r, large) => r.many(large ? 200 : r.int(5, 9), () => r.pick([..."aaabbcd"])).join(""),
    ["a", "aab"],
  );
  const count = (t: string) =>
    [...new Set(t)].map((c) => [c, t.split(c).length - 1] as [string, number]);
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "string" | "int",
    run: (t: string) => JsonValue,
    hint: string,
  ) =>
    problem<[string]>({
      slug: `heap-text-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["heap", "strings"],
      text,
      name: "solve",
      params: [["s", "string", s]],
      returns,
      solve: run,
      hints: [
        "Count the letters first.",
        hint,
        "Take the letter with the most left, unless it's the one you just used.",
      ],
      mistake: "Working through the letters in alphabetical order.",
      aim: "O(n)",
    });
  const code = (t: string) => {
    const h = count(t).map((x) => x[1]);
    if (h.length === 1) return t.length;
    let c = 0;
    while (h.length > 1) {
      h.sort(up);
      const v = (h.shift() ?? 0) + (h.shift() ?? 0);
      c += v;
      h.push(v);
    }
    return c;
  };
  const arrange = (t: string, k: number) => {
    const left = count(t),
      out: string[] = [];
    const last = new Map<string, number>();
    for (let i = 0; i < t.length; i += 1) {
      const ok = left
        .filter(([c, n]) => n > 0 && (last.get(c) ?? -99) + k < i)
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      const x = ok[0];
      if (!x) return "";
      x[1] -= 1;
      last.set(x[0], i);
      out.push(x[0]);
    }
    return out.join("");
  };
  return [
    one(
      "apart",
      "No Equal Neighbours",
      "medium",
      "Build a text from the letters of `s` in which no two equal letters stand side by side: at each place take the letter of which most are left and that isn't the one before; of several, the first in the alphabet. Return it, or an empty text if you get stuck.",
      "string",
      (t) => arrange(t, 1),
      "A heap of counts. The letter just used waits for one step.",
    ),
    one(
      "apart-two",
      "Two Letters in Between",
      "hard",
      "Build a text from the letters of `s` in which between two equal letters there are at least two others: at each place take the allowed letter of which most are left; of several, the first in the alphabet. Return it, or an empty text if you get stuck.",
      "string",
      (t) => arrange(t, 2),
      "The letters used last wait in a queue.",
    ),
    one(
      "code",
      "The Shortest Code",
      "hard",
      "Give each different letter of `s` a code of 0 and 1 so that no code is the beginning of another one, and write `s` with it. Return the smallest possible length. (With a single kind of letter, each takes one digit.)",
      "int",
      code,
      "Join the two rarest letters to one, again and again. Each joining costs its count.",
    ),
    one(
      "delete-unique",
      "Every Letter Its Own Count",
      "medium",
      "Return the fewest letters you must delete from `s` so that no two different letters appear equally often.",
      "int",
      (t) => {
        const used = new Set<number>();
        let d = 0;
        for (const [, n] of count(t).sort((a, b) => b[1] - a[1])) {
          let v = n;
          while (v > 0 && used.has(v)) {
            v -= 1;
            d += 1;
          }
          used.add(v);
        }
        return d;
      },
      "From the most common down: if a count is taken, lower it.",
    ),
    one(
      "top",
      "The Three Most Common Letters",
      "easy",
      "Return the three most common letters of `s` (or all, if there are fewer), the most common first; of equally common ones, the first in the alphabet first.",
      "string",
      (t) =>
        count(t)
          .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
          .slice(0, 3)
          .map((x) => x[0])
          .join(""),
      "A heap of pairs: count and letter.",
    ),
    one(
      "groups",
      "Take One of Each Kind",
      "easy",
      "In a round you take one letter of each kind that's left. Return how many rounds it takes until `s` is used up.",
      "int",
      (t) => Math.max(...count(t).map((x) => x[1])),
      "The most common letter decides.",
    ),
  ];
};

export const HEAPS: Family[] = [
  family("dsa_heaps", "Take, change, put back", plays),
  family("dsa_heaps", "The best K", best),
  family("dsa_heaps", "Numbers built from primes", rows),
  family("dsa_heaps", "Jobs, rooms and machines", jobs),
  family("dsa_heaps", "Letters in order", letters),
  family("dsa_heaps", "Pairs and points", pairs),
  family("dsa_heaps", "Numbers in a stream", streams),
  family("dsa_heaps", "Many sorted lists", merging),
];
