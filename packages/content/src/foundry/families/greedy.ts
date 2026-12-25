import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  gcd,
  ints,
  made,
  problem,
  sum,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const up = (a: number, b: number) => a - b;
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const g = ints(1, 30, { small: [5, 8], most: 500 });

/* --------------------------------------------------------------------------- Steps until the list is right */

/** For small inputs: the fewest steps by a search over all lists, to check the clever answers. */
const AIMS: { id: string; name: string; text: string }[] = [
  { id: "rise", name: "Rising", text: "every number is greater than the one before it" },
  { id: "steady", name: "Never Falling", text: "no number is less than the one before it" },
  { id: "equal", name: "All Equal", text: "all numbers are equal" },
  { id: "zigzag", name: "Different Neighbours", text: "no two neighbours are equal" },
  {
    id: "parity",
    name: "Odd and Even by Turns",
    text: "of every two neighbours one is odd and the other even",
  },
  { id: "even", name: "All Even", text: "all numbers are even" },
  { id: "distinct", name: "All Different", text: "no two numbers are equal" },
  { id: "mirror", name: "The Same Backwards", text: "the list reads the same from both ends" },
  {
    id: "near",
    name: "Small Steps Only",
    text: "each number is at most 1 larger than the one before it",
  },
  { id: "peak", name: "Up to the Largest First", text: "the largest number stands at the start" },
];
type How = { id: string; name: string; text: string };
const HOWS: How[] = [
  { id: "raise", name: "Add One", text: "add 1 to one number" },
  { id: "change", name: "Replace", text: "replace one number by any whole number" },
  { id: "delete", name: "Delete", text: "delete one number" },
  {
    id: "lower",
    name: "Take One Away",
    text: "take 1 away from one number (it may become negative)",
  },
];
const lis = (l: number[], ok: (a: number, b: number) => boolean) => {
  const d: number[] = [];
  l.forEach((v, i) => {
    d.push(1 + Math.max(0, ...l.slice(0, i).map((w, j) => (ok(w, v) ? (d[j] ?? 0) : 0))));
  });
  return Math.max(0, ...d);
};
const lps = (l: number[]) => {
  const n = l.length;
  const d = l.map(() => Array<number>(n).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    (d[i] ?? [])[i] = 1;
    for (let j = i + 1; j < n; j += 1)
      (d[i] ?? [])[j] =
        l[i] === l[j]
          ? 2 + (j - i > 1 ? (d[i + 1]?.[j - 1] ?? 0) : 0)
          : Math.max(d[i + 1]?.[j] ?? 0, d[i]?.[j - 1] ?? 0);
  }
  return d[0]?.[n - 1] ?? 0;
};
const FIX: Record<string, { run: (l: number[]) => number; hint: string; level: Difficulty }> = {
  "rise-raise": {
    run: (l) => {
      let s = 0,
        p = -Infinity;
      for (const v of l) {
        const w = Math.max(v, p + 1);
        s += w - v;
        p = w;
      }
      return s;
    },
    hint: "Raise a number only as far as it must: one above the number before it.",
    level: "medium",
  },
  "rise-lower": {
    run: (l) => {
      let s = 0,
        p = Infinity;
      for (const v of [...l].reverse()) {
        const w = Math.min(v, p - 1);
        s += v - w;
        p = w;
      }
      return s;
    },
    hint: "Go from the right: each number must be below the one after it.",
    level: "medium",
  },
  "rise-delete": {
    run: (l) => l.length - lis(l, (a, b) => a < b),
    hint: "Keep the longest rising row of numbers.",
    level: "medium",
  },
  "rise-change": {
    run: (l) =>
      l.length -
      lis(
        l.map((v, i) => v - i),
        (a, b) => a <= b,
      ),
    hint: "Two numbers can both stay when they differ by at least their distance. Take the index away from each number.",
    level: "hard",
  },
  "steady-raise": {
    run: (l) => {
      let s = 0,
        p = -Infinity;
      for (const v of l) {
        const w = Math.max(v, p);
        s += w - v;
        p = w;
      }
      return s;
    },
    hint: "Raise a number to the largest one before it.",
    level: "easy",
  },
  "steady-lower": {
    run: (l) => {
      let s = 0,
        p = Infinity;
      for (const v of [...l].reverse()) {
        const w = Math.min(v, p);
        s += v - w;
        p = w;
      }
      return s;
    },
    hint: "Go from the right: each number must not be above the one after it.",
    level: "medium",
  },
  "steady-delete": {
    run: (l) => l.length - lis(l, (a, b) => a <= b),
    hint: "Keep the longest row that never falls.",
    level: "medium",
  },
  "steady-change": {
    run: (l) => l.length - lis(l, (a, b) => a <= b),
    hint: "What stays unchanged is a row that never falls. The others can take a neighbour's value.",
    level: "medium",
  },
  "equal-raise": {
    run: (l) => sum(l.map((v) => Math.max(...l) - v)),
    hint: "All must reach the largest.",
    level: "easy",
  },
  "equal-lower": {
    run: (l) => sum(l.map((v) => v - Math.min(...l))),
    hint: "All must come down to the smallest.",
    level: "easy",
  },
  "equal-change": {
    run: (l) => l.length - Math.max(...l.map((v) => l.filter((w) => w === v).length)),
    hint: "The most common number stays.",
    level: "easy",
  },
  "equal-delete": {
    run: (l) => l.length - Math.max(...l.map((v) => l.filter((w) => w === v).length)),
    hint: "The most common number stays.",
    level: "easy",
  },
  "zigzag-change": {
    run: (l) =>
      sum(
        (l.join().match(/\b(\d+)(,\1\b)*/g) ?? []).map((r) => Math.floor(r.split(",").length / 2)),
      ),
    hint: "In a group of k equal neighbours, every second one must change.",
    level: "medium",
  },
  "zigzag-delete": {
    run: (l) => l.filter((v, i) => i > 0 && v === l[i - 1]).length,
    hint: "Of a group of equal neighbours only one may stay.",
    level: "easy",
  },
  "parity-raise": {
    run: (l) => {
      const a = l.filter((v, i) => (v + i) % 2).length;
      return Math.min(a, l.length - a);
    },
    hint: "Only two results are possible: even first, or odd first. A wrong number costs one step.",
    level: "medium",
  },
  "parity-change": {
    run: (l) => {
      const a = l.filter((v, i) => (v + i) % 2).length;
      return Math.min(a, l.length - a);
    },
    hint: "Only two results are possible: even first, or odd first.",
    level: "medium",
  },
  "parity-delete": {
    run: (l) => l.filter((v, i) => i > 0 && (v + (l[i - 1] ?? 0)) % 2 === 0).length,
    hint: "Of a group of neighbours of the same kind only one may stay.",
    level: "easy",
  },
  "even-raise": {
    run: (l) => l.filter((v) => v % 2).length,
    hint: "Each odd number costs one step.",
    level: "easy",
  },
  "even-delete": {
    run: (l) => l.filter((v) => v % 2).length,
    hint: "Each odd number must go.",
    level: "easy",
  },
  "distinct-raise": {
    run: (l) => {
      let s = 0,
        p = -Infinity;
      for (const v of [...l].sort(up)) {
        const w = Math.max(v, p + 1);
        s += w - v;
        p = w;
      }
      return s;
    },
    hint: "Sort. Then each number must be above the one before it.",
    level: "medium",
  },
  "distinct-lower": {
    run: (l) => {
      let s = 0,
        p = Infinity;
      for (const v of [...l].sort((a, b) => b - a)) {
        const w = Math.min(v, p - 1);
        s += v - w;
        p = w;
      }
      return s;
    },
    hint: "Sort from large to small. Then each number must be below the one before it.",
    level: "medium",
  },
  "distinct-change": {
    run: (l) => l.length - new Set(l).size,
    hint: "One of each value may stay.",
    level: "easy",
  },
  "distinct-delete": {
    run: (l) => l.length - new Set(l).size,
    hint: "One of each value may stay.",
    level: "easy",
  },
  "mirror-raise": {
    run: (l) =>
      sum(
        l
          .slice(0, Math.floor(l.length / 2))
          .map((v, i) => Math.abs(v - (l[l.length - 1 - i] ?? 0))),
      ),
    hint: "Compare both ends. The smaller one rises.",
    level: "easy",
  },
  "mirror-lower": {
    run: (l) =>
      sum(
        l
          .slice(0, Math.floor(l.length / 2))
          .map((v, i) => Math.abs(v - (l[l.length - 1 - i] ?? 0))),
      ),
    hint: "Compare both ends. The larger one comes down.",
    level: "easy",
  },
  "mirror-change": {
    run: (l) =>
      l.slice(0, Math.floor(l.length / 2)).filter((v, i) => v !== l[l.length - 1 - i]).length,
    hint: "Each pair that differs costs one step.",
    level: "easy",
  },
  "mirror-delete": {
    run: (l) => l.length - lps(l),
    hint: "Keep the longest row that reads the same from both ends. That's dynamic programming on the two ends.",
    level: "medium",
  },
  "near-lower": {
    run: (l) => {
      let s = 0,
        p = Infinity;
      for (const v of l) {
        const w = Math.min(v, p + 1);
        s += v - w;
        p = w;
      }
      return s;
    },
    hint: "From the left: each number comes down to at most one above the number before it.",
    level: "medium",
  },
  "near-raise": {
    run: (l) => {
      let s = 0,
        p = -Infinity;
      for (const v of [...l].reverse()) {
        const w = Math.max(v, p - 1);
        s += w - v;
        p = w;
      }
      return s;
    },
    hint: "From the right: each number must be at least one below the number after it.",
    level: "medium",
  },
  "peak-raise": {
    run: (l) => Math.max(...l) - (l[0] ?? 0),
    hint: "Only the first number has to change.",
    level: "easy",
  },
  "peak-lower": {
    run: (l) => sum(l.map((v) => Math.max(0, v - (l[0] ?? 0)))),
    hint: "Everything above the first number must come down.",
    level: "easy",
  },
  "peak-delete": {
    run: (l) => Math.min(...l.map((v, i) => i + l.slice(i + 1).filter((w) => w > v).length)),
    hint: "Which number shall stand at the start? Everything before it goes, and everything larger after it.",
    level: "medium",
  },
};
const fixing = (): Problem[] =>
  AIMS.flatMap((aim) =>
    HOWS.flatMap((how) => {
      const fix = FIX[`${aim.id}-${how.id}`];
      if (!fix) return [];
      const low = ["equal", "zigzag", "distinct", "mirror"].includes(aim.id);
      return [
        problem<[number[]]>({
          slug: `gre-fix-${aim.id}-${how.id}`,
          title: `${how.name} Until It's ${aim.name}`,
          level: fix.level,
          module: 1,
          tags: ["greedy", "arrays"],
          text: `In one step you may ${how.text}. Return the fewest steps after which this holds: ${aim.text}.${how.id === "delete" ? " A list with one number is always fine." : ""}`,
          name: "fewest_steps",
          params: [["nums", "int[]", ints(1, low ? 5 : 20, { small: [5, 8], most: 300 })]],
          returns: "int",
          solve: fix.run,
          hints: [
            "Change as little as you can at each place. Which number is forced?",
            fix.hint,
            "Say why a smaller number of steps can't be enough.",
          ],
          mistake: "Changing a number that could have stayed.",
          aim: [
            "rise-delete",
            "rise-change",
            "steady-delete",
            "steady-change",
            "mirror-delete",
          ].includes(`${aim.id}-${how.id}`)
            ? "O(n²) or better"
            : "O(n log n) or better",
        }),
      ];
    }),
  );

/* ------------------------------------------------------------------------------------- The best choice */

const choices = (): Problem[] => {
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[], k: number) => JsonValue,
    hint: string,
    gen: Gen<number[]> = g,
    k: [number, number, number] = [1, 4, 100],
    returns: "int" | "bool" | "int[]" = "int",
  ) =>
    problem<[number[], number]>({
      slug: `gre-pick-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["greedy", "sorting"],
      text,
      name: "solve",
      params: [
        ["nums", "int[]", gen],
        ["k", "int", whole(...k)],
      ],
      returns,
      solve: run,
      hints: [
        "Which choice can never be wrong?",
        hint,
        "Try to break your rule with a list of three numbers.",
      ],
      mistake: "Trusting a rule that works on the example only.",
      aim: "O(n log n)",
    });
  const sorted = (l: number[]) => [...l].sort(up);
  return [
    mk(
      "cheap",
      "As Many as You Can Afford",
      "easy",
      "Things cost `nums[i]` each, and you have `k` rupees. Return the most things you can buy.",
      (l, k) => {
        let n = 0,
          left = k;
        for (const v of sorted(l)) {
          if (v > left) break;
          left -= v;
          n += 1;
        }
        return n;
      },
      "Buy the cheapest first.",
      g,
      [10, 60, 3000],
    ),
    mk(
      "two-for-one",
      "Buy Two, Get One Free",
      "easy",
      "Things cost `nums[i]` each. For every two you pay, you may take a third one that isn't dearer than either. After that you have a voucher of `k` rupees. Return the least you pay for everything (never below 0).",
      (l, k) =>
        Math.max(
          0,
          sum(
            sorted(l)
              .reverse()
              .filter((_, i) => i % 3 !== 2),
          ) - k,
        ),
      "Sort from dear to cheap: every third one is free.",
    ),
    mk(
      "largest-k",
      "The K Best, With a Fading Price",
      "easy",
      "You may take `k` boxes with `nums[i]` sweets, one after the other. After each one you take, all others lose one sweet (not below 0). Return the most sweets you can get.",
      (l, k) =>
        sum(
          sorted(l)
            .reverse()
            .slice(0, k)
            .map((v, i) => Math.max(0, v - i)),
        ),
      "The fullest box first.",
    ),
    mk(
      "units",
      "Fill the Truck",
      "easy",
      "Box type i has `nums[i]` parcels in each box, and there are `nums[i] % 3 + 1` boxes of it. The truck takes `k` boxes. Return the most parcels it can carry.",
      (l, k) =>
        sum(
          l
            .flatMap((v) => Array<number>((v % 3) + 1).fill(v))
            .sort((a, b) => b - a)
            .slice(0, k),
        ),
      "The boxes with the most parcels first.",
    ),
    mk(
      "flips",
      "Turn Signs Round",
      "easy",
      "`k` times you choose one number and change its sign; you may choose the same one again. Return the largest sum you can reach.",
      (l, k) => {
        const s = sorted(l);
        let left = k;
        for (let i = 0; i < s.length && left && (s[i] ?? 0) < 0; i += 1) {
          s[i] = -(s[i] ?? 0);
          left -= 1;
        }
        return sum(s) - (left % 2 ? 2 * Math.min(...s) : 0);
      },
      "Turn the smallest negatives first. An odd rest hits the smallest number.",
      ints(-12, 12, { small: [4, 7], most: 500 }),
    ),
    mk(
      "cookies",
      "Happy Children",
      "easy",
      "Child i is happy with a biscuit of size at least `nums[i]`. There's one biscuit of each size from 1 to `k`, and each child gets at most one. Return the most children you can make happy.",
      (l, k) => {
        let n = 0;
        const s = sorted(l);
        for (let b = 1; b <= k; b += 1) if (n < s.length && b >= (s[n] ?? 0)) n += 1;
        return n;
      },
      "The smallest biscuit that's enough, for the child who needs least.",
      ints(1, 12, { small: [4, 7], most: 500 }),
      [2, 12, 300],
    ),
    mk(
      "ends",
      "K From the Ends",
      "medium",
      "You take `k` numbers, each time the first or the last one that's left. Return the largest sum. If `k` is larger than the list, you take all.",
      (l, k) =>
        k >= l.length
          ? sum(l)
          : Math.max(
              ...span(0, k).map((i) => sum(l.slice(0, i)) + sum(l.slice(l.length - (k - i)))),
            ),
      "What stays is a stretch of n - k neighbours. It should be as poor as possible.",
    ),
    mk(
      "apart",
      "Every Two at Least K Apart",
      "medium",
      "Choose as many numbers as you can so that every two chosen ones differ by at least `k`. Return how many.",
      (l, k) => {
        let n = 0,
          p = -Infinity;
        for (const v of sorted(l))
          if (v - p >= k) {
            n += 1;
            p = v;
          }
        return n;
      },
      "Take the smallest, then always the next one that's far enough.",
    ),
    mk(
      "groups",
      "Groups Without Quarrel",
      "medium",
      "Split the numbers into groups in which the largest and the smallest differ by at most `k`. Return the fewest groups.",
      (l, k) => {
        let n = 0,
          p = -Infinity;
        for (const v of sorted(l))
          if (v - p > k) {
            n += 1;
            p = v;
          }
        return n;
      },
      "The smallest number needs a group. Put everybody in who fits.",
    ),
    mk(
      "pairs",
      "Pairs That Are Close",
      "medium",
      "Put numbers into pairs; in each pair the two differ by at most `k`, and nobody is in two pairs. Return the most pairs.",
      (l, k) => {
        const s = sorted(l);
        let n = 0;
        for (let i = 0; i + 1 < s.length;)
          if ((s[i + 1] ?? 0) - (s[i] ?? 0) <= k) {
            n += 1;
            i += 2;
          } else i += 1;
        return n;
      },
      "After sorting, neighbours fit best.",
    ),
    mk(
      "squeeze",
      "Bring Them Closer",
      "medium",
      "To each number you must add `k` or take `k` away. Return the smallest possible difference between the largest and the smallest result.",
      (l, k) => {
        const s = sorted(l);
        let b = (s.at(-1) ?? 0) - (s[0] ?? 0);
        for (let i = 0; i + 1 < s.length; i += 1)
          b = Math.min(
            b,
            Math.max((s.at(-1) ?? 0) - k, (s[i] ?? 0) + k) -
              Math.min((s[0] ?? 0) + k, (s[i + 1] ?? 0) - k),
          );
        return b;
      },
      "After sorting: a first part goes up, the rest goes down. Try every cut.",
    ),
    mk(
      "steps",
      "Up to K Each",
      "easy",
      "To each number you may add or take away anything from 0 to `k`. Return the smallest possible difference between the largest and the smallest result.",
      (l, k) => Math.max(0, Math.max(...l) - Math.min(...l) - 2 * k),
      "Only the two extremes matter.",
    ),
    mk(
      "beauty",
      "Let Them Meet",
      "medium",
      "Each number may be replaced once by any whole number from v - `k` to v + `k`. Return the most numbers that can be equal afterwards.",
      (l, k) => Math.max(...l.map((v) => l.filter((w) => w >= v && w <= v + 2 * k).length)),
      "They can all meet when the largest and the smallest differ by at most 2k.",
    ),
    mk(
      "card",
      "Straights",
      "medium",
      "Can the numbers be split into groups of `k` numbers that follow each other, such as 3, 4, 5? Every number is used. Return true or false.",
      (l, k) => {
        const s = sorted(l);
        while (s.length) {
          const v = s[0] ?? 0;
          for (let i = 0; i < k; i += 1) {
            const j = s.indexOf(v + i);
            if (j < 0) return false;
            s.splice(j, 1);
          }
        }
        return true;
      },
      "The smallest number must begin a group. That forces everything.",
      made(
        "1 to 300 whole numbers from 1 to 60",
        (r) =>
          r.pick([
            [1, 2, 3, 6, 2, 3, 4, 7, 8],
            [1, 2, 3, 4],
            [3, 4, 4, 5, 5, 6],
            [1, 1, 2, 2, 3, 3],
            [5, 6, 7, 7, 8, 9],
            [2, 3, 5, 6],
          ]),
        [[1], [1, 2]],
      ),
      [1, 3, 5],
      "bool",
    ),
    mk(
      "nearest-sum",
      "Reach the Sum With Few",
      "medium",
      "Return the fewest numbers of `nums` whose sum is at least `k`, or -1 if all together aren't enough.",
      (l, k) => {
        let s = 0,
          n = 0;
        for (const v of sorted(l).reverse()) {
          if (s >= k) break;
          s += v;
          n += 1;
        }
        return s >= k ? n : -1;
      },
      "The largest first.",
      g,
      [20, 90, 5000],
    ),
    mk(
      "patch",
      "Every Sum Up to K",
      "hard",
      "You want to be able to pay every amount from 1 to `k` with coins, each used at most once. You have the coins `nums`. Return the fewest coins you must add.",
      (l, k) => {
        const s = sorted(l);
        let miss = 1,
          n = 0,
          i = 0;
        while (miss <= k)
          if (i < s.length && (s[i] ?? 0) <= miss) miss += s[i++] ?? 0;
          else {
            miss *= 2;
            n += 1;
          }
        return n;
      },
      "If you can pay everything below m, a coin of up to m extends that. If there's none, add m itself.",
      ints(1, 20, { small: [2, 5], most: 100 }),
      [5, 40, 100000],
    ),
    mk(
      "consecutive",
      "How Far Can You Pay?",
      "medium",
      "You have the coins `nums`, plus one more worth `k`, each usable once. Return the smallest amount from 1 on that you can't pay.",
      (l, k) => {
        let m = 1;
        for (const v of sorted([...l, k])) {
          if (v > m) break;
          m += v;
        }
        return m;
      },
      "While the next coin is at most m, you can pay everything below m + coin.",
      ints(1, 9, { small: [3, 6], most: 300 }),
    ),
    mk(
      "robots",
      "Weight Limit in Pairs",
      "medium",
      "A tool needs one part from the first half of `nums` and one from the second half (with an odd length the middle number is left out), and the two together must weigh at least `k`. Each part is used once. Return the most tools.",
      (l, k) => {
        const h = Math.floor(l.length / 2);
        const a = sorted(l.slice(0, h)),
          b = sorted(l.slice(l.length - h));
        let n = 0,
          j = 0;
        const x = [...a].reverse(),
          y = b;
        for (let i = 0; i < x.length && j < y.length;) {
          if ((x[i] ?? 0) + (y[j] ?? 0) >= k) {
            n += 1;
            i += 1;
            j += 1;
          } else j += 1;
        }
        return n;
      },
      "The heaviest part of one half goes with the lightest of the other that's enough.",
      g,
      [15, 45, 60],
    ),
  ];
};

/* ---------------------------------------------------------------------------------- Walking along a list */

const along = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]> = g,
    returns: "int" | "bool" | "int[]" = "int",
  ) =>
    problem<[number[]]>({
      slug: `gre-walk-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["greedy"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns,
      solve: run,
      hints: [
        "Walk once from left to right. What do you decide at each place, and what do you remember?",
        hint,
        "Sometimes a second walk from the right settles the rest.",
      ],
      mistake: "Going back again and again.",
      aim: "O(n)",
    });
  const jump = ints(0, 4, { small: [5, 8], most: 500 });
  const far = (l: number[]) => {
    let r = 0;
    for (let i = 0; i <= r && i < l.length; i += 1) r = Math.max(r, i + (l[i] ?? 0));
    return r;
  };
  const rate = ints(1, 5, { small: [5, 8], most: 500 });
  const sweets = (l: number[]) => {
    const c = l.map(() => 1);
    for (let i = 1; i < l.length; i += 1)
      if ((l[i] ?? 0) > (l[i - 1] ?? 0)) c[i] = (c[i - 1] ?? 0) + 1;
    for (let i = l.length - 2; i >= 0; i -= 1)
      if ((l[i] ?? 0) > (l[i + 1] ?? 0)) c[i] = Math.max(c[i] ?? 0, (c[i + 1] ?? 0) + 1);
    return c;
  };
  const gas = ints(-6, 6, { small: [4, 7], most: 500 });
  const bits = ints(0, 1, { small: [5, 9], most: 500 });
  const start = (l: number[]) =>
    span(0, l.length - 1).find((i) => {
      let t = 0;
      return [...l.slice(i), ...l.slice(0, i)].every((v) => (t += v) >= 0);
    }) ?? -1;
  return [
    one(
      "jump",
      "Can You Get to the End?",
      "medium",
      "You stand at index 0. From index i you may go up to `nums[i]` places to the right. Return true if you can reach the last index.",
      (l) => far(l) >= l.length - 1,
      "Remember the farthest index you can reach.",
      jump,
      "bool",
    ),
    one(
      "jump-far",
      "How Far Can You Get?",
      "easy",
      "You stand at index 0. From index i you may go up to `nums[i]` places to the right. Return the last index you can reach.",
      (l) => Math.min(far(l), l.length - 1),
      "Stop when the walk passes the farthest index.",
      jump,
    ),
    one(
      "jump-few",
      "The Fewest Jumps",
      "medium",
      "You stand at index 0. From index i you may go up to `nums[i]` places to the right. Return the fewest jumps to the last index, or -1.",
      (l) => {
        let n = 0,
          end = 0,
          r = 0;
        for (let i = 0; i < l.length - 1; i += 1) {
          r = Math.max(r, i + (l[i] ?? 0));
          if (i === end) {
            if (r === i) return -1;
            n += 1;
            end = r;
          }
        }
        return n;
      },
      "All indexes you reach with n jumps form a stretch. What does the next jump reach from there?",
      jump,
    ),
    one(
      "candy",
      "Fair Sweets",
      "hard",
      "Children stand in a row and have the marks `nums`. Each gets at least one sweet, and a child with better marks than a neighbour gets more than that neighbour. Return the fewest sweets.",
      (l) => sum(sweets(l)),
      "Two walks: from the left for the left neighbour, from the right for the right one.",
      rate,
    ),
    one(
      "candy-list",
      "Who Gets How Many?",
      "hard",
      "Children stand in a row and have the marks `nums`. Each gets at least one sweet, and a child with better marks than a neighbour gets more than that neighbour. All get as few as possible. Return the number for each child.",
      sweets,
      "Two walks; keep the larger of both numbers.",
      rate,
      "int[]",
    ),
    one(
      "ring",
      "Round the Lake",
      "medium",
      "Stations lie on a ring. At station i you gain `nums[i]` litres on balance before you get to the next one; negative means that you lose. You start with an empty tank and it must never fall below 0. Return the first station from which you can go all the way round, or -1.",
      start,
      "If you run dry between i and j, no station from i to j works as a start.",
      gas,
    ),
    one(
      "lowest",
      "The Smallest Start",
      "easy",
      "You begin with x, then add the numbers one after the other. The sum must never fall below 1, not at the start either. Return the smallest x.",
      (l) => {
        let t = 0,
          m = 0;
        for (const v of l) {
          t += v;
          m = Math.min(m, t);
        }
        return 1 - m;
      },
      "How low do the running sums get?",
      gas,
    ),
    one(
      "flowers",
      "Plant as Many as You Can",
      "easy",
      "1 is a bed with flowers, 0 an empty one. No two neighbouring beds may have flowers. Return how many more beds you can plant.",
      (l) => {
        const c = [...l];
        let n = 0;
        c.forEach((v, i) => {
          if (!v && !c[i - 1] && !c[i + 1]) {
            c[i] = 1;
            n += 1;
          }
        });
        return n;
      },
      "Plant as soon as a bed and both neighbours are empty.",
      made(
        "1 to 500 numbers, 0 or 1, no two 1 side by side",
        (r, large) => {
          const o: number[] = [];
          for (let i = large ? 400 : r.int(5, 9); i > 0; i -= 1)
            o.push(o.at(-1) ? 0 : r.int(0, 3) ? 0 : 1);
          return o;
        },
        [[0], [1, 0, 0]],
      ),
    ),
    one(
      "switches",
      "The Fewest Switches",
      "medium",
      "1 is a lamp that's on. A switch at place i turns lamp i and all lamps after it. Return the fewest switches after which all are on.",
      (l) => {
        let n = 0;
        for (const v of l) if ((v + n) % 2 === 0) n += 1;
        return n;
      },
      "From the left, each lamp can only be put right by its own switch.",
      bits,
    ),
    one(
      "three-flips",
      "Three at a Time",
      "medium",
      "`nums` holds 0 and 1. In a step you turn three neighbours over. Return the fewest steps after which all are 1, or -1.",
      (l) => {
        const c = [...l];
        let n = 0;
        for (let i = 0; i + 2 < c.length; i += 1)
          if (!c[i]) {
            for (let j = 0; j < 3; j += 1) c[i + j] = 1 - (c[i + j] ?? 0);
            n += 1;
          }
        return c.every(Boolean) ? n : -1;
      },
      "The first 0 from the left can only be put right by the step that begins there.",
      bits,
    ),
    one(
      "towers",
      "Build Down",
      "medium",
      "`nums[i]` is the height wanted at place i, beginning from 0. In a step you raise a stretch of neighbours by 1. Return the fewest steps.",
      (l) => sum(l.map((v, i) => Math.max(0, v - (l[i - 1] ?? 0)))),
      "Only a rise from one place to the next needs new steps.",
      ints(0, 9, { small: [5, 8], most: 500 }),
    ),
    one(
      "wiggle",
      "The Longest Up and Down",
      "medium",
      "Leave out numbers, without changing the order, so that the steps go up and down by turns. Return the largest number of numbers that can stay.",
      (l) => {
        let u = 1,
          d = 1;
        for (let i = 1; i < l.length; i += 1)
          if ((l[i] ?? 0) > (l[i - 1] ?? 0)) u = d + 1;
          else if ((l[i] ?? 0) < (l[i - 1] ?? 0)) d = u + 1;
        return Math.max(u, d);
      },
      "Count the tops and valleys.",
    ),
    one(
      "blocks",
      "Merge Until It Never Falls",
      "medium",
      "In a step you replace two neighbours by their sum. Return the fewest steps after which no number is less than the one before it.",
      (l) => {
        const n = l.length;
        const p = [0];
        l.forEach((v) => p.push((p.at(-1) ?? 0) + v));
        const best = Array<number>(n + 1).fill(0),
          last = Array<number>(n + 1).fill(Infinity);
        last[0] = 0;
        for (let i = 1; i <= n; i += 1) {
          best[i] = -Infinity;
          for (let j = i - 1; j >= 0; j -= 1) {
            const s = (p[i] ?? 0) - (p[j] ?? 0);
            if (s >= (last[j] ?? 0)) {
              best[i] = (best[j] ?? 0) + 1;
              last[i] = s;
              break;
            }
          }
        }
        return n - (best[n] ?? 0);
      },
      "Make each block as small as it may be: that leaves the most room for those that follow.",
      ints(1, 9, { small: [4, 8], most: 200 }),
    ),
    one(
      "water",
      "Water the Plants",
      "easy",
      "Plants stand in a row, plant i needs `nums[i]` litres and stands i + 1 steps from the river. Your can holds 12 litres. You water them in order; when there's too little for the next one, you go back to the river and fill up. Return your steps until the last one is watered.",
      (l) => {
        let w = 12,
          s = 0;
        l.forEach((v, i) => {
          if (w < v) {
            s += 2 * i;
            w = 12;
          }
          w -= v;
          s += 1;
        });
        return s;
      },
      "Simulate: going back from plant i - 1 and returning costs 2i.",
      ints(1, 12, { small: [4, 7], most: 500 }),
    ),
    one(
      "queue",
      "Change at the Counter",
      "easy",
      "Ice costs ₹5. Customer i pays with a note of ₹5, ₹10 or ₹20, depending on whether `nums[i] % 3` is 0, 1 or 2. You begin without change. Return how many customers you can serve before you can't give change.",
      (l) => {
        let a = 0,
          b = 0,
          n = 0;
        for (const v of l) {
          const c = v % 3;
          if (c === 0) a += 1;
          else if (c === 1) {
            if (!a) return n;
            a -= 1;
            b += 1;
          } else if (b && a) {
            a -= 1;
            b -= 1;
          } else if (a > 2) a -= 3;
          else return n;
          n += 1;
        }
        return n;
      },
      "For ₹20 give a ₹10 note away first: ₹5 notes are more useful.",
      ints(0, 8, { small: [5, 9], most: 500 }),
    ),
    one(
      "shuttle",
      "The Largest Drop Allowed",
      "medium",
      "You walk along the heights `nums`. A step up costs its height in energy; a step down gives back half of its height, rounded down. You need at least 0 at any time. Return the smallest energy to begin with.",
      (l) => {
        let e = 0,
          need = 0;
        for (let i = 1; i < l.length; i += 1) {
          const d = (l[i] ?? 0) - (l[i - 1] ?? 0);
          e += d > 0 ? -d : Math.floor(-d / 2);
          need = Math.max(need, -e);
        }
        return need;
      },
      "Follow the balance and note its lowest point.",
    ),
    one(
      "rolling",
      "The Most Trips",
      "medium",
      "Each number is a day's harvest. You may go to market only when you've collected at least 20 since the last trip, and you begin on day one. Return the most trips.",
      (l) => {
        let s = 0,
          n = 0;
        for (const v of l)
          if ((s += v) >= 20) {
            n += 1;
            s = 0;
          }
        return n;
      },
      "Go as soon as you can.",
    ),
    one(
      "two-heaps",
      "Two Heaps by Turns",
      "medium",
      "Two players take numbers by turns; the first begins, and both always want the largest that's left. Return the first player's sum minus the second one's.",
      (l) => sum([...l].sort((a, b) => b - a).map((v, i) => (i % 2 ? -v : v))),
      "Sort from large to small.",
    ),
    one(
      "mahjong",
      "Longest Without a Zero Sum",
      "medium",
      "Return the fewest cuts between numbers so that no piece holds a stretch with the sum 0. If a number is 0, return -1.",
      (l) => {
        if (l.includes(0)) return -1;
        let n = 0,
          s = 0,
          seen = new Set([0]);
        for (const v of l) {
          s += v;
          if (seen.has(s)) {
            n += 1;
            s = v;
            seen = new Set([0]);
          }
          seen.add(s);
        }
        return n;
      },
      "Cut as late as possible: right before the number that would close a stretch with the sum 0.",
      ints(-3, 3, { small: [6, 9], most: 500 }),
    ),
  ];
};

/* ------------------------------------------------------------------------------------ Texts, built greedily */

const texts = (): Problem[] => {
  const s = word("abcd", { small: [6, 10], most: 300, say: "lowercase letters" });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (t: string) => JsonValue,
    returns: "int" | "string" | "int[]",
    hint: string,
    gen: Gen<string> = s,
  ) =>
    problem<[string]>({
      slug: `gre-text-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["greedy", "strings"],
      text,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "What's forced at the first letter?",
        hint,
        "Decide as late as you can, or as early as you must.",
      ],
      mistake: "Cutting too early.",
      aim: "O(n)",
    });
  const lab = (t: string) => {
    const o: number[] = [];
    let a = 0,
      e = 0;
    [...t].forEach((c, i) => {
      e = Math.max(e, t.lastIndexOf(c));
      if (i === e) {
        o.push(i - a + 1);
        a = i + 1;
      }
    });
    return o;
  };
  const num = made<string>("1 to 9 digits, the first isn't 0", (r) => String(r.int(10, 99999)), [
    "7",
    "9973",
  ]);
  const bin = word("01", { small: [6, 10], most: 300, say: "characters, each 0 or 1" });
  const lr = made<string>(
    "2 to 300 letters L and R, as many of one as of the other",
    (r, large) => {
      const h = large ? 120 : r.int(2, 5);
      return r.shuffle([..."LR".repeat(h)]).join("");
    },
    ["LR", "RL"],
  );
  return [
    one(
      "labels",
      "Each Letter in One Part",
      "medium",
      "Cut `s` into as many parts as possible so that no letter stands in two of them. Return the lengths of the parts.",
      lab,
      "int[]",
      "A part must reach to the last place of each of its letters.",
    ),
    one(
      "labels-count",
      "How Many Such Parts?",
      "medium",
      "Cut `s` into as many parts as possible so that no letter stands in two of them. Return how many parts there are.",
      (t) => lab(t).length,
      "int",
      "A part must reach to the last place of each of its letters.",
    ),
    one(
      "unique-parts",
      "Parts Without a Repeat",
      "easy",
      "Cut `s` into as few parts as possible so that no part holds a letter twice. Return how many.",
      (t) => {
        let n = 1,
          k = new Set<string>();
        for (const c of t) {
          if (k.has(c)) {
            n += 1;
            k = new Set();
          }
          k.add(c);
        }
        return n;
      },
      "int",
      "Cut right before the letter that would come twice.",
    ),
    one(
      "different-parts",
      "No Two Neighbouring Parts Alike",
      "medium",
      "Cut `s` from left to right: make each part as short as possible, but different from the part right before it; an incomplete rest is joined to the last part. Return how many parts you get.",
      (t) => {
        let p = "",
          c = "",
          n = 0;
        for (const x of t) {
          c += x;
          if (c !== p) {
            n += 1;
            p = c;
            c = "";
          }
        }
        return n;
      },
      "int",
      "Add letters until the part differs from the last one.",
      word("ab", { small: [6, 10], most: 300, say: "letters a and b" }),
    ),
    one(
      "balance",
      "Cut Into Balanced Parts",
      "easy",
      "`s` has as many L as R. Cut it into as many parts as possible that each have as many L as R. Return how many.",
      (t) => {
        let b = 0,
          n = 0;
        for (const c of t) {
          b += c === "L" ? 1 : -1;
          if (!b) n += 1;
        }
        return n;
      },
      "int",
      "Cut whenever the balance is 0.",
      lr,
    ),
    one(
      "max-swap",
      "One Swap for the Largest",
      "medium",
      "`s` is a number. You may swap two of its digits once, or leave it. Return the largest number you can get, as a text.",
      (t) => {
        const a = [...t];
        for (let i = 0; i < a.length; i += 1) {
          const m = [...a.slice(i)].sort().at(-1) ?? "";
          if (m > (a[i] ?? "")) {
            const j = a.lastIndexOf(m);
            [a[i], a[j]] = [a[j] ?? "", a[i] ?? ""];
            break;
          }
        }
        return a.join("");
      },
      "string",
      "The first digit that has a larger one after it, and of those the largest, as far right as possible.",
      num,
    ),
    one(
      "largest-odd",
      "The Largest Odd Beginning",
      "easy",
      "`s` is a number. Return its longest beginning that is an odd number, or an empty text.",
      (t) => t.replace(/[02468]+$/, ""),
      "string",
      "Drop even digits from the end.",
      num,
    ),
    one(
      "palindrome-largest",
      "The Largest Mirror Number",
      "medium",
      "Use digits of `s`, each at most as often as it's there, to build the largest number that reads the same backwards and doesn't begin with 0 (unless it's `0`). Return it as a text.",
      (t) => {
        const c = span(0, 9).map((d) => t.split(String(d)).length - 1);
        let h = "";
        for (let d = 9; d >= 0; d -= 1)
          if (d || h) h += String(d).repeat(Math.floor((c[d] ?? 0) / 2));
        const used = (d: number) => 2 * (h.split(String(d)).length - 1);
        let m = "";
        for (let d = 9; d >= 0; d -= 1)
          if ((c[d] ?? 0) > used(d)) {
            m = String(d);
            break;
          }
        const r = h + m + [...h].reverse().join("");
        return r || "0";
      },
      "string",
      "Pairs from the largest digit down, then the largest digit that's left for the middle.",
      num,
    ),
    one(
      "break",
      "Spoil the Palindrome",
      "medium",
      "Replace exactly one letter of `s` by another one so that the result doesn't read the same backwards and comes as early in the alphabet as possible. `s` reads the same backwards. Return the result, or an empty text if it's impossible.",
      (t) => {
        if (t.length < 2) return "";
        for (let i = 0; i < Math.floor(t.length / 2); i += 1)
          if (t[i] !== "a") return `${t.slice(0, i)}a${t.slice(i + 1)}`;
        return `${t.slice(0, -1)}b`;
      },
      "string",
      "The first letter in the left half that isn't `a` becomes `a`. If all are `a`, the last letter becomes `b`.",
      made(
        "1 to 300 lowercase letters that read the same backwards",
        (r, large) => {
          const h = r.many(large ? 100 : r.int(1, 4), () => r.pick([..."aab"]));
          return [...h, ...(r.int(0, 1) ? ["c"] : []), ...h.reverse()].join("");
        },
        ["a", "aa"],
      ),
    ),
    one(
      "binary-max",
      "The Largest With One 0",
      "medium",
      "In a step you may turn `00` into `10`, or `10` into `01`. Return the largest binary text you can reach.",
      (t) => {
        const i = t.indexOf("0");
        if (i < 0) return t;
        const z = t.slice(i).split("0").length - 1;
        return "1".repeat(i + z - 1) + "0" + "1".repeat(t.length - i - z);
      },
      "string",
      "All zeros can come together behind the first ones. Then all but one of them become 1.",
      bin,
    ),
    one(
      "zeros-between",
      "Remove Zeros Between Ones",
      "easy",
      "Return the fewest 0 you must delete so that all 1 stand side by side.",
      (t) => (t.replace(/^0+|0+$/g, "").match(/0/g) ?? []).length,
      "int",
      "Only the zeros between the first and the last 1 matter.",
      bin,
    ),
    one(
      "add-letters",
      "Make It ABC ABC",
      "medium",
      "`s` is made of a, b and c. Insert as few letters as possible so that it becomes `abc` written one or more times. Return how many.",
      (t) => {
        let k = 0,
          p = "z";
        for (const c of t) {
          if (c <= p) k += 1;
          p = c;
        }
        return 3 * k - t.length;
      },
      "int",
      "How many `abc` do you need? A new one begins whenever a letter isn't later than the one before it.",
      word("abc", { small: [4, 8], most: 300, say: "letters a, b and c" }),
    ),
    one(
      "remove-cost",
      "Cut Off From Both Sides",
      "medium",
      "In a step you may remove the first and the last letter of `s` if they're equal; the text must have at least two letters. Return how many letters are left when you can't go on.",
      (t) => {
        let i = 0,
          j = t.length - 1;
        while (i < j && t[i] === t[j]) {
          i += 1;
          j -= 1;
        }
        return j - i + 1;
      },
      "int",
      "Two indexes from both ends.",
      word("ab", { small: [6, 11], most: 300, say: "letters a and b" }),
    ),
    one(
      "last-row",
      "Take Off the Edges",
      "medium",
      "In a step you choose a letter c and remove all c at the start and all c at the end of `s`, if it stands at **both** ends of a text of two or more letters. Return the smallest length you can reach.",
      (t) => {
        let i = 0,
          j = t.length - 1;
        while (i < j && t[i] === t[j]) {
          const c = t[i];
          while (i <= j && t[i] === c) i += 1;
          while (j >= i && t[j] === c) j -= 1;
        }
        return j - i + 1;
      },
      "int",
      "Whole groups go at once.",
      word("ab", { small: [6, 11], most: 300, say: "letters a and b" }),
    ),
    problem<[string, number]>({
      slug: "gre-text-moves",
      title: "Smaller With K Moves",
      level: "hard",
      module: 2,
      tags: ["greedy", "strings"],
      text: "In a step you swap two neighbouring letters of `s`. Return the text that comes first in the alphabet of all you can reach with at most `k` steps.",
      name: "solve",
      params: [
        ["s", "string", s],
        ["k", "int", whole(1, 6, 200)],
      ],
      returns: "string",
      solve: (t, k) => {
        const a = [...t];
        let left = k;
        for (let i = 0; i < a.length && left; i += 1) {
          let b = i;
          for (let j = i; j < a.length && j - i <= left; j += 1)
            if ((a[j] ?? "") < (a[b] ?? "")) b = j;
          left -= b - i;
          a.splice(i, 0, ...a.splice(b, 1));
        }
        return a.join("");
      },
      hints: [
        "The first place matters most.",
        "Which is the smallest letter you can bring there with the steps you have?",
        "Bring it, count the steps, go on with the next place.",
      ],
      mistake: "Swapping letters that aren't neighbours.",
      aim: "O(n²)",
    }),
    problem<[string, string]>({
      slug: "gre-text-append",
      title: "How Many Copies?",
      level: "medium",
      module: 2,
      tags: ["greedy", "strings"],
      text: "Write `s` several times in a row, then leave out letters. Return the fewest copies of `s` from which you can get `t`, or -1.",
      name: "solve",
      params: [
        ["s", "string", word("abc", { small: [3, 5], most: 200, say: "letters a, b and c" })],
        ["t", "string", word("abc", { small: [4, 8], most: 200, say: "letters a, b and c" })],
      ],
      returns: "int",
      solve: (a, t) => {
        let n = 1,
          i = 0;
        for (const c of t) {
          if (!a.includes(c)) return -1;
          let j = a.indexOf(c, i);
          if (j < 0) {
            n += 1;
            j = a.indexOf(c);
          }
          i = j + 1;
        }
        return n;
      },
      hints: [
        "Take each letter of t as early as you can.",
        "When s has no such letter any more, begin a new copy.",
        "A letter that isn't in s at all makes it impossible.",
      ],
      mistake: "Going back in the same copy.",
      aim: "O(n + m)",
    }),
  ];
};

/* ----------------------------------------------------------------------------------------- Coins and numbers */

const numbers = (): Problem[] => {
  const n1 = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (n: number) => JsonValue,
    hint: string,
    gen = whole(1, 60, 5000),
    returns: "int" | "string" | "int[]" = "int",
  ) =>
    problem<[number]>({
      slug: `gre-num-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["greedy", "maths"],
      text,
      name: "solve",
      params: [["n", "int", gen]],
      returns,
      solve: run,
      hints: [
        "Work out the answers for 1 to 10 by hand.",
        hint,
        "Then say why it's always the best.",
      ],
      mistake: "Trusting a rule that breaks at a small number.",
    });
  const coins: [string, number[]][] = [
    ["rupees", [1, 2, 5, 10, 20, 50, 100, 200, 500]],
    ["powers-three", [1, 3, 9, 27, 81, 243, 729]],
    ["halves", [1, 2, 4, 8, 16, 32, 64, 128]],
    ["tens", [1, 5, 25, 125, 625]],
  ];
  return [
    ...coins.map(([id, c]) =>
      n1(
        `coins-${id}`,
        `Pay With ${c.slice(0, 4).join(", ")} and So On`,
        "easy",
        `You have as many coins of ${c.join(", ")} as you like. Return the fewest coins that make exactly \`n\`.`,
        (n) => {
          let l = n,
            k = 0;
          for (const v of [...c].reverse()) {
            k += Math.floor(l / v);
            l %= v;
          }
          return k;
        },
        "The largest coin that fits first. That works here because each coin divides, or fits well into, the larger ones.",
      ),
    ),
    n1(
      "break-product",
      "The Largest Product",
      "medium",
      "Write `n` as a sum of whole numbers above 0, at least two of them, and multiply them. Return the largest product, as the remainder by 1,000,003.",
      (n) => {
        if (n < 4) return n - 1;
        let l = n,
          p = 1;
        while (l > 4) {
          p = (p * 3) % 1000003;
          l -= 3;
        }
        return (p * l) % 1000003;
      },
      "Threes are best. Never leave a 1.",
      whole(2, 40, 5000),
    ),
    n1(
      "distinct-sum",
      "As Many Different Numbers as Possible",
      "medium",
      "Write `n` as a sum of **different** whole numbers above 0. Return the largest possible count of them.",
      (n) => {
        let k = 0,
          s = 0;
        while (s + k + 1 <= n) s += ++k;
        return k;
      },
      "1 + 2 + 3 + … while it fits; the rest goes to the last one.",
    ),
    n1(
      "even-split",
      "Different Even Numbers",
      "medium",
      "Write `n` as a sum of as many **different** even numbers above 0 as possible, and return them in ascending order: 2, 4, 6 and so on, with the rest added to the last one. If `n` is odd, return an empty list.",
      (n) => {
        if (n % 2) return [];
        const o: number[] = [];
        let l = n;
        for (let v = 2; l >= v; v += 2) {
          o.push(v);
          l -= v;
        }
        o[o.length - 1] = (o.at(-1) ?? 0) + l;
        return o;
      },
      "Take 2, 4, 6 while it fits.",
      whole(1, 60, 5000),
      "int[]",
    ),
    n1(
      "squares",
      "The Fewest Digits 0 and 1",
      "medium",
      "Write `n` as a sum of numbers whose digits are only 0 and 1. Return the fewest numbers you need.",
      (n) => Math.max(...[...String(n)].map(Number)),
      "Each number gives at most 1 to every place.",
    ),
    n1(
      "increasing",
      "The Largest Rising Number",
      "medium",
      "Return the largest number up to `n` whose digits never fall from left to right.",
      (n) => {
        const d = [...String(n)].map(Number);
        let m = d.length;
        for (let i = d.length - 1; i > 0; i -= 1)
          if ((d[i - 1] ?? 0) > (d[i] ?? 0)) {
            d[i - 1] = (d[i - 1] ?? 0) - 1;
            m = i;
          }
        return Number(d.map((v, i) => (i >= m ? 9 : v)).join(""));
      },
      "At the first place where the digits fall, take 1 away before it and fill the rest with 9.",
      whole(1, 999, 999999),
    ),
    n1(
      "smallest-digits",
      "The Smallest With This Digit Sum",
      "easy",
      "Return the smallest whole number whose digits add up to `n`, as a text.",
      (n) => (n % 9 ? String(n % 9) : "") + "9".repeat(Math.floor(n / 9)),
      "As many nines as possible at the end.",
      whole(1, 40, 900),
      "string",
    ),
    n1(
      "powers",
      "Three Cuts",
      "medium",
      "A cake has `n` pieces. Each minute you may eat one piece, half of all if the number is even, or two thirds if it can be divided by 3. Return the fewest minutes to eat it all.",
      (n) => {
        const m = new Map<number, number>([
          [0, 0],
          [1, 1],
        ]);
        const go = (v: number): number => {
          const k = m.get(v);
          if (k !== undefined) return k;
          const r = 1 + Math.min((v % 2) + go(Math.floor(v / 2)), (v % 3) + go(Math.floor(v / 3)));
          m.set(v, r);
          return r;
        };
        return go(n);
      },
      "Only eat single pieces to reach a multiple of 2 or 3. Remember answers.",
      whole(1, 90, 5000),
    ),
    n1(
      "stairs-equal",
      "Bring to a Power of Two",
      "easy",
      "Return the fewest powers of two, each used as often as you like, whose sum is `n`.",
      (n) => n.toString(2).split("1").length - 1,
      "It's the number of 1s in binary.",
    ),
    ...(
      [
        [3, 5],
        [2, 5],
        [4, 7],
        [6, 10],
        [3, 8],
      ] as const
    ).map(([a, b]) =>
      n1(
        `bags-${a}-${b}`,
        `Bags of ${a} and ${b}`,
        "easy",
        `Sugar comes in bags of ${a} kg and ${b} kg. Return the fewest bags that hold exactly \`n\` kg, or -1.`,
        (n) => {
          for (let k = Math.floor(n / b); k >= 0; k -= 1)
            if ((n - k * b) % a === 0) return k + (n - k * b) / a;
          return -1;
        },
        `As many bags of ${b} as possible; if the rest can't be filled with ${a}, take one of them back.${gcd(a, b) > 1 ? " Some amounts never work." : ""}`,
      ),
    ),
  ];
};

export const GREEDY: Family[] = [
  family("dsa_greedy", "Steps until the list is right", fixing),
  family("dsa_greedy", "The best choice", choices),
  family("dsa_greedy", "Walking along a list", along),
  family("dsa_greedy", "Texts, built greedily", texts),
  family("dsa_greedy", "Coins and numbers", numbers),
];
