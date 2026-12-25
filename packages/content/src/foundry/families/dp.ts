import type { Difficulty, JsonValue } from "@witness/shared";
import {
  digits,
  family,
  gcd,
  grid,
  ints,
  isPrime,
  made,
  problem,
  sum,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const M = 1000003;
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const REST = ", as the remainder by 1,000,003";

/* ------------------------------------------------------------------------------------- Stairs and steps */

const stairs = (): Problem[] => {
  const SETS = [
    [1, 2],
    [1, 2, 3],
    [1, 3],
    [2, 3],
    [1, 3, 4],
    [1, 5],
    [2, 5],
    [1, 2, 5],
    [3, 4],
    [1, 4],
    [2, 3, 5],
    [1, 2, 4],
    [1, 6],
    [2, 7],
    [3, 5],
    [1, 2, 6],
    [2, 4, 5],
    [1, 7],
  ];
  const say = (s: number[]) => `${s.slice(0, -1).join(", ")} or ${s.at(-1)}`;
  const base = (
    h: string,
  ): Pick<
    Parameters<typeof problem<[number]>>[0],
    "hints" | "mistake" | "aim" | "module" | "tags"
  > => ({
    module: 1,
    tags: ["dynamic programming", "steps"],
    hints: [
      "What was the last step? Before it, you stood on a lower stair.",
      h,
      "Fill a list from the bottom. Which value belongs to stair 0?",
    ],
    mistake:
      "Letting the function call itself without remembering, which takes forever for n = 50.",
    aim: "O(n)",
  });
  return SETS.flatMap((s) => {
    const id = s.join("-");
    const cost: Gen<number[]> = ints(1, 20, {
      least: Math.max(...s),
      small: [Math.max(...s) + 2, Math.max(...s) + 5],
      most: 500,
    });
    const best = (l: number[], pick: (...v: number[]) => number, none: number) => {
      const d = [0];
      for (let i = 1; i <= l.length; i += 1) {
        const o = s
          .filter((k) => i - k >= 0)
          .map((k) => d[i - k] ?? none)
          .filter((v) => v !== none);
        d.push(o.length ? pick(...o) + (l[i - 1] ?? 0) : none);
      }
      return d[l.length] ?? none;
    };
    return [
      problem<[number]>({
        ...base("ways(n) is the sum of ways(n - k) over all allowed k."),
        slug: `dp-stairs-${id}-ways`,
        title: `Stairs in Steps of ${say(s)}`,
        level: "easy",
        text: `You go up \`n\` stairs, ${say(s)} at a time. Return in how many ways you can reach the top${REST}. The order of the steps counts.`,
        name: "ways",
        params: [["n", "int", whole(1, 14, 2000)]],
        returns: "int",
        solve: (n) => {
          const d = [1];
          for (let i = 1; i <= n; i += 1) d.push(sum(s.map((k) => d[i - k] ?? 0)) % M);
          return d[n] ?? 0;
        },
      }),
      problem<[number]>({
        ...base("fewest(n) is 1 plus the smallest fewest(n - k)."),
        slug: `dp-stairs-${id}-few`,
        title: `Fewest Steps of ${say(s)}`,
        level: "easy",
        text: `You go up \`n\` stairs, ${say(s)} at a time. Return the fewest steps to reach the top exactly, or -1.`,
        name: "fewest",
        params: [["n", "int", whole(1, 22, 2000)]],
        returns: "int",
        solve: (n) => {
          const d = [0];
          for (let i = 1; i <= n; i += 1)
            d.push(1 + Math.min(...s.map((k) => d[i - k] ?? Infinity)));
          const v = d[n] ?? Infinity;
          return v === Infinity ? -1 : v;
        },
      }),
      problem<[number[]]>({
        ...base("cheapest(i) is the price of stair i plus the smallest cheapest(i - k)."),
        slug: `dp-stairs-${id}-cheap`,
        title: `The Cheapest Stairs, ${say(s)} at a Time`,
        level: "easy",
        text: `Stair i costs \`cost[i]\` when you step on it, the first stair is index 0. You begin on the ground, go up ${say(s)} at a time, and must step on the last stair. Return the smallest total, or -1 if it can't be reached.`,
        name: "cheapest",
        params: [["cost", "int[]", cost]],
        returns: "int",
        solve: (l) => best(l, Math.min, -1),
      }),
      problem<[number[]]>({
        ...base("The best way to a stair with a hole is none. Everything else adds up as usual."),
        slug: `dp-stairs-${id}-holes`,
        title: `Broken Stairs, ${say(s)} at a Time`,
        level: "medium",
        text: `\`stairs[i]\` is 1 if stair i is broken and 0 if it's fine; the first stair is index 0. You begin on the ground, go up ${say(s)} at a time, never onto a broken one, and want to reach the last stair. Return in how many ways that's possible${REST}.`,
        name: "ways",
        params: [
          [
            "stairs",
            "int[]",
            {
              say: "1 to 500 numbers, each 0 or 1",
              small: (r) => {
                const l = r.many(r.int(6, 10), () => (r.int(0, 4) ? 0 : 1));
                l[l.length - 1] = 0;
                return l;
              },
              big: (r) => {
                const l = r.many(500, () => (r.int(0, 9) ? 0 : 1));
                l[499] = 0;
                return l;
              },
              edges: [[0], [1]],
            },
          ],
        ],
        returns: "int",
        solve: (l) => {
          const d = [1];
          l.forEach((b, i) => {
            d.push(b ? 0 : sum(s.map((k) => d[i + 1 - k] ?? 0)) % M);
          });
          return d.at(-1) ?? 0;
        },
      }),
    ];
  });
};

/* -------------------------------------------------------------------------------- Bags, coins and sums */

type Rule = "once" | "again" | "twice";
const bag = (
  w: number[],
  v: number[],
  k: number,
  rule: Rule,
  exact: boolean,
  pick: "max" | "min" | "ways" | "can",
): number => {
  const none = pick === "max" ? -Infinity : pick === "min" ? Infinity : 0;
  let d: number[] = span(0, k).map((i) =>
    i === 0 || !exact ? (pick === "ways" || pick === "can" ? 1 : 0) : none,
  );
  if (!exact && pick === "ways") d = span(0, k).map((i) => (i ? 0 : 1));
  const join = (a: number, b: number) =>
    pick === "max"
      ? Math.max(a, b)
      : pick === "min"
        ? Math.min(a, b)
        : pick === "ways"
          ? (a + b) % M
          : Math.max(a, b);
  w.forEach((x, i) => {
    const old = [...d];
    for (let c = 0; c <= k; c += 1) {
      const times = rule === "again" ? Math.floor(c / x) : rule === "once" ? 1 : 2;
      for (let t = 1; t <= times && t * x <= c; t += 1) {
        const p = old[c - t * x] ?? none;
        if (p !== none)
          d[c] = join(d[c] ?? none, pick === "max" || pick === "min" ? p + t * (v[i] ?? 0) : p);
      }
    }
  });
  if (!exact && pick === "ways") return d.reduce((a, b) => (a + b) % M, 0);
  const r = d[k] ?? none;
  return Math.abs(r) === Infinity ? -1 : r;
};
const bags = (): Problem[] => {
  const RULES: [Rule, string, string][] = [
    ["once", "Each at Most Once", "each at most once"],
    ["again", "As Often as You Like", "each as often as you like"],
    ["twice", "Each at Most Twice", "each at most twice"],
  ];
  const w = ints(1, 9, { small: [3, 5], most: 40 });
  const k = whole(4, 18, 200);
  const base = {
    module: 2 as const,
    tags: ["dynamic programming", "knapsack"],
    mistake: "Going through the amounts in the wrong direction, so that a thing is used twice.",
    aim: "O(n × k)",
  };
  const hints = (rule: Rule, h: string): [string, string, string] => [
    "For one thing after the other, and for every amount up to k: take it, or leave it?",
    h,
    rule === "once"
      ? "With one list, go through the amounts from large to small."
      : rule === "again"
        ? "With one list, go through the amounts from small to large: then a thing may come again."
        : "Treat each thing as two of the same.",
  ];
  const sums = RULES.flatMap(([rule, name, text]) => {
    const what = `Choose numbers from \`nums\`, ${text}.`;
    const mk = (
      id: string,
      title: string,
      level: Difficulty,
      say: string,
      returns: "int" | "bool",
      run: (l: number[], k: number) => JsonValue,
      h: string,
    ) =>
      problem<[number[], number]>({
        ...base,
        slug: `dp-sum-${rule}-${id}`,
        title: `${title}: ${name}`,
        level,
        text: `${what} ${say}`,
        name: "solve",
        params: [
          ["nums", "int[]", w],
          ["k", "int", k],
        ],
        returns,
        solve: run,
        hints: hints(rule, h),
      });
    return [
      mk(
        "can",
        "Can You Reach K?",
        "medium",
        "Return true if some choice has the sum `k`.",
        "bool",
        (l, x) => bag(l, l, x, rule, true, "can") === 1,
        "reach[c] is true when reach[c] was, or reach[c - v] was.",
      ),
      mk(
        "ways",
        "How Many Ways to K?",
        "medium",
        `Return how many different choices have the sum \`k\`${REST}. Numbers at different places count as different; the order doesn't matter.`,
        "int",
        (l, x) => bag(l, l, x, rule, true, "ways"),
        "ways[c] grows by ways[c - v]. ways[0] is 1.",
      ),
      mk(
        "few",
        "The Fewest Numbers to K",
        "medium",
        "Return how many numbers the smallest choice with the sum `k` has, or -1.",
        "int",
        (l, x) =>
          bag(
            l,
            l.map(() => 1),
            x,
            rule,
            true,
            "min",
          ),
        "few[c] is the smaller of itself and few[c - v] + 1.",
      ),
      mk(
        "many",
        "The Most Numbers to K",
        "medium",
        "Return how many numbers the largest choice with the sum `k` has, or -1.",
        "int",
        (l, x) =>
          bag(
            l,
            l.map(() => 1),
            x,
            rule,
            true,
            "max",
          ),
        "many[c] is the larger of itself and many[c - v] + 1.",
      ),
      mk(
        "under",
        "As Close as Possible Below K",
        "medium",
        "Return the largest sum of a choice that isn't greater than `k`. Choosing nothing has the sum 0.",
        "int",
        (l, x) => bag(l, l, x, rule, false, "max"),
        "The largest reachable amount.",
      ),
      mk(
        "above",
        "As Close as Possible Above K",
        "medium",
        "Return the smallest sum of a choice that's at least `k`, or -1 if there is none.",
        "int",
        (l, x) => {
          for (let t = x; t <= x + 9 * (rule === "again" ? 2 : 1); t += 1)
            if (bag(l, l, t, rule, true, "can") === 1) return t;
          return -1;
        },
        "Fill the list a little further than k: how much further at most?",
      ),
      mk(
        "count-under",
        "How Many Choices up to K?",
        "medium",
        `Return how many different choices have a sum of at most \`k\`${REST}. Choosing nothing counts; numbers at different places count as different.`,
        "int",
        (l, x) => bag(l, l, x, rule, false, "ways"),
        "Count the choices for each sum, then add up.",
      ),
    ];
  });
  const goods: Gen<number[][]> = {
    say: "1 to 30 pairs `[weight, worth]`, weights from 1 to 9, worths from 1 to 30",
    small: (r) => r.many(r.int(3, 5), () => [r.int(1, 9), r.int(1, 30)]),
    big: (r) => r.many(30, () => [r.int(1, 9), r.int(1, 30)]),
    edges: [[[3, 5]]],
  };
  const packs = RULES.flatMap(([rule, name, text]) => {
    const mk = (
      id: string,
      title: string,
      level: Difficulty,
      say: string,
      run: (l: number[][], k: number) => number,
      h: string,
    ) =>
      problem<[number[][], number]>({
        ...base,
        slug: `dp-bag-${rule}-${id}`,
        title: `${title}: ${name}`,
        level,
        text: `Things have a weight and a worth: \`[weight, worth]\`. You take things ${text}. ${say}`,
        name: "solve",
        params: [
          ["things", "int[][]", goods],
          ["k", "int", k],
        ],
        returns: "int",
        solve: run,
        hints: hints(rule, h),
      });
    const W = (l: number[][]) => l.map((t) => t[0] ?? 1),
      V = (l: number[][]) => l.map((t) => t[1] ?? 0);
    return [
      mk(
        "best",
        "The Best Bag",
        "medium",
        "The bag holds at most the weight `k`. Return the largest worth.",
        (l, x) => bag(W(l), V(l), x, rule, false, "max"),
        "best[c] is the larger of itself and best[c - weight] + worth.",
      ),
      mk(
        "full",
        "The Best Full Bag",
        "medium",
        "The bag must be filled to exactly the weight `k`. Return the largest worth, or -1 if that's impossible.",
        (l, x) => bag(W(l), V(l), x, rule, true, "max"),
        "Begin with “impossible” for every weight but 0.",
      ),
      mk(
        "cheap",
        "The Cheapest Full Bag",
        "medium",
        "The weights must add up to exactly `k`. Here the second number is the price. Return the smallest total price, or -1 if it's impossible.",
        (l, x) => bag(W(l), V(l), x, rule, true, "min"),
        "Begin with “impossible” for every weight but 0, and keep the smaller.",
      ),
      mk(
        "enough",
        "At Least K for Little Money",
        "hard",
        "You need a total weight of **at least** `k`. Here the second number is the price. Return the smallest total price, or -1 if it's impossible.",
        (l, x) => {
          let b = -1;
          for (let t = x; t <= x + 9; t += 1) {
            const v = bag(W(l), V(l), t, rule, true, "min");
            if (v >= 0 && (b < 0 || v < b)) b = v;
          }
          return b;
        },
        "An amount above k counts as k: cost[max(0, c - weight)].",
      ),
      mk(
        "light",
        "The Lightest Bag That's Worth It",
        "hard",
        "Return the smallest weight of things that are worth at least `k` together, or -1 if it's impossible.",
        (l, x) => {
          let b = -1;
          for (let t = x; t <= x + 30; t += 1) {
            const v = bag(V(l), W(l), t, rule, true, "min");
            if (v >= 0 && (b < 0 || v < b)) b = v;
          }
          return b;
        },
        "Swap the roles: for each worth, the smallest weight.",
      ),
    ];
  });
  const all = ints(1, 12, { small: [4, 6], most: 30 });
  const one = (
    id: string,
    title: string,
    level: Difficulty,
    text: string,
    returns: "int" | "bool",
    run: (l: number[]) => JsonValue,
    h: string,
  ) =>
    problem<[number[]]>({
      ...base,
      slug: `dp-split-${id}`,
      title,
      level,
      text,
      name: "solve",
      params: [["nums", "int[]", all]],
      returns,
      solve: run,
      hints: [
        "Which sums can some of the numbers have?",
        h,
        "The sums go up to the total: that's the size of your list.",
      ],
      aim: "O(n × sum)",
    });
  const reach = (l: number[]) => {
    let s = new Set([0]);
    for (const v of l) s = new Set([...s, ...[...s].map((x) => x + v)]);
    return s;
  };
  const ways = (l: number[], x: number) =>
    x < 0 ? 0 : x === 0 ? bag(l, l, 0, "once", true, "ways") : bag(l, l, x, "once", true, "ways");
  return [
    ...sums,
    ...packs,
    one(
      "halves",
      "Two Equal Halves",
      "medium",
      "Return true if `nums` can be split into two groups with equal sums.",
      "bool",
      (l) => sum(l) % 2 === 0 && reach(l).has(sum(l) / 2),
      "One group must have half of the total.",
    ),
    one(
      "fair",
      "The Fairest Split",
      "medium",
      "Split `nums` into two groups; one may be empty. Return the smallest difference between their sums.",
      "int",
      (l) => Math.min(...[...reach(l)].map((s) => Math.abs(sum(l) - 2 * s))),
      "The reachable sum nearest to half of the total.",
    ),
    one(
      "sums",
      "How Many Different Sums?",
      "medium",
      "Return how many different sums choices from `nums` can have. Choosing nothing has the sum 0.",
      "int",
      (l) => reach(l).size,
      "Count what's reachable.",
    ),
    one(
      "missing",
      "The First Sum You Can't Reach",
      "medium",
      "Return the smallest whole number from 1 on that no choice from `nums` has as its sum.",
      "int",
      (l) => {
        const s = reach(l);
        let v = 1;
        while (s.has(v)) v += 1;
        return v;
      },
      "The first gap among the reachable sums.",
    ),
    one(
      "three",
      "Three Equal Parts",
      "hard",
      "Return true if `nums` can be split into three groups with equal sums.",
      "bool",
      (l) => {
        const t = sum(l);
        if (t % 3) return false;
        let s = new Set(["0,0"]);
        for (const v of l) {
          const n = new Set(s);
          for (const x of s) {
            const [a = 0, b = 0] = x.split(",").map(Number);
            if (a + v <= t / 3) n.add(`${a + v},${b}`);
            if (b + v <= t / 3) n.add(`${a},${b + v}`);
          }
          s = n;
        }
        return s.has(`${t / 3},${t / 3}`);
      },
      "Keep pairs of sums: of the first and of the second group.",
    ),
    ...(
      [
        [
          "signs",
          "Plus or Minus for Each",
          "Put a plus or a minus in front of every number of `nums`. Return in how many ways the result is `k`",
          0,
        ],
        [
          "larger",
          "One Group Larger by K",
          "Split `nums` into two groups. Return in how many ways the first one's sum is larger than the second one's by exactly `k`",
          0,
        ],
      ] as const
    ).map(([id, title, text]) =>
      problem<[number[], number]>({
        ...base,
        slug: `dp-split-${id}`,
        title,
        level: "medium",
        text: `${text}${REST}.`,
        name: "ways",
        params: [
          ["nums", "int[]", all],
          ["k", "int", whole(0, 9, 60)],
        ],
        returns: "int",
        fit: ([l, x]) => [l, (sum(l) + x) % 2 ? x + 1 : x],
        solve: (l, x) => ((sum(l) + x) % 2 ? 0 : ways(l, (sum(l) + x) / 2)),
        hints: [
          "The numbers with a plus have the sum p, the others m.",
          "p + m is the total, p - m is k. So p is (total + k) / 2.",
          "Then count the choices with the sum p.",
        ],
        aim: "O(n × sum)",
      }),
    ),
  ];
};

/* -------------------------------------------------------------------------------- Longest rows by a rule */

type Rel = { id: string; name: string; text: string; ok: (a: number, b: number) => boolean };
const RELS: Rel[] = [
  {
    id: "rise",
    name: "Rising",
    text: "each number is greater than the one chosen before it",
    ok: (a, b) => b > a,
  },
  {
    id: "fall",
    name: "Falling",
    text: "each number is less than the one chosen before it",
    ok: (a, b) => b < a,
  },
  {
    id: "steady",
    name: "Never Falling",
    text: "no number is less than the one chosen before it",
    ok: (a, b) => b >= a,
  },
  {
    id: "divide",
    name: "Dividing",
    text: "each number can be divided by the one chosen before it",
    ok: (a, b) => b % a === 0,
  },
  {
    id: "one",
    name: "In Steps of One",
    text: "each number differs from the one chosen before it by exactly 1",
    ok: (a, b) => Math.abs(a - b) === 1,
  },
  {
    id: "near",
    name: "In Small Steps",
    text: "each number differs from the one chosen before it by at most 2",
    ok: (a, b) => Math.abs(a - b) <= 2,
  },
  {
    id: "far",
    name: "In Large Steps",
    text: "each number differs from the one chosen before it by at least 5",
    ok: (a, b) => Math.abs(a - b) >= 5,
  },
  {
    id: "parity",
    name: "Odd and Even by Turns",
    text: "odd and even numbers take turns",
    ok: (a, b) => (a + b) % 2 === 1,
  },
  {
    id: "factor",
    name: "With a Common Divisor",
    text: "each number shares a divisor greater than 1 with the one chosen before it",
    ok: (a, b) => gcd(a, b) > 1,
  },
  {
    id: "rise-parity",
    name: "Rising, Same Kind",
    text: "each number is greater than the one chosen before it, and both are odd or both even",
    ok: (a, b) => b > a && (b - a) % 2 === 0,
  },
  {
    id: "rise-three",
    name: "Rising by Three or More",
    text: "each number is at least 3 greater than the one chosen before it",
    ok: (a, b) => b >= a + 3,
  },
  {
    id: "prime",
    name: "With Prime Sums",
    text: "each number and the one chosen before it add up to a prime",
    ok: (a, b) => isPrime(a + b),
  },
  {
    id: "digit",
    name: "Sharing a Digit",
    text: "each number has a digit in common with the one chosen before it",
    ok: (a, b) => digits(a).some((d) => digits(b).includes(d)),
  },
  {
    id: "fall-steady",
    name: "Never Rising",
    text: "no number is greater than the one chosen before it",
    ok: (a, b) => b <= a,
  },
  {
    id: "coprime",
    name: "With Nothing in Common",
    text: "each number shares no divisor with the one chosen before it except 1",
    ok: (a, b) => gcd(a, b) === 1,
  },
  {
    id: "same-last",
    name: "With One Last Digit",
    text: "each number has the same last digit as the one chosen before it",
    ok: (a, b) => a % 10 === b % 10,
  },
  {
    id: "even-sum",
    name: "With Even Sums",
    text: "each number and the one chosen before it add up to an even number",
    ok: (a, b) => (a + b) % 2 === 0,
  },
  {
    id: "rise-slow",
    name: "Rising by at Most Three",
    text: "each number is greater than the one chosen before it, by at most 3",
    ok: (a, b) => b > a && b <= a + 3,
  },
  {
    id: "digit-sum",
    name: "Rising in Digit Sum",
    text: "each number has a larger digit sum than the one chosen before it",
    ok: (a, b) => sum(digits(b)) > sum(digits(a)),
  },
  {
    id: "up-double",
    name: "At Most Doubling",
    text: "each number is greater than the one chosen before it, and at most twice as large",
    ok: (a, b) => b > a && b <= 2 * a,
  },
];
const rows = (): Problem[] => {
  const ASK: {
    id: string;
    name: (r: string) => string;
    text: string;
    level: Difficulty;
    run: (l: number[], ok: Rel["ok"]) => number;
    h: string;
  }[] = [
    {
      id: "length",
      name: (r) => `The Longest Row: ${r}`,
      text: "Return the largest number of numbers in such a row.",
      level: "medium",
      run: (l, ok) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push(1 + Math.max(0, ...l.slice(0, i).map((w, j) => (ok(w, v) ? (d[j] ?? 0) : 0)))),
        );
        return Math.max(...d);
      },
      h: "longest[i]: the longest row that **ends** with number i. Look back at every j before it.",
    },
    {
      id: "sum",
      name: (r) => `The Richest Row: ${r}`,
      text: "Return the largest sum of such a row.",
      level: "medium",
      run: (l, ok) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push(v + Math.max(0, ...l.slice(0, i).map((w, j) => (ok(w, v) ? (d[j] ?? 0) : 0)))),
        );
        return Math.max(...d);
      },
      h: "richest[i]: the largest sum of a row that ends with number i.",
    },
    {
      id: "count",
      name: (r) => `How Many Rows: ${r}`,
      text: `Return how many such rows there are${REST}. Single numbers count; rows at different places are different.`,
      level: "medium",
      run: (l, ok) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push((1 + sum(l.slice(0, i).map((w, j) => (ok(w, v) ? (d[j] ?? 0) : 0)))) % M),
        );
        return sum(d) % M;
      },
      h: "count[i]: how many rows end with number i: itself alone, plus every row it can go on from.",
    },
    {
      id: "delete",
      name: (r) => `The Fewest to Delete: ${r}`,
      text: "Return the fewest numbers you must delete so that what's left is such a row.",
      level: "medium",
      run: (l, ok) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push(1 + Math.max(0, ...l.slice(0, i).map((w, j) => (ok(w, v) ? (d[j] ?? 0) : 0)))),
        );
        return l.length - Math.max(...d);
      },
      h: "Keep the longest row; everything else goes.",
    },
    {
      id: "ways",
      name: (r) => `How Many Longest Rows: ${r}`,
      text: `Return how many rows have the largest possible length${REST}. Rows at different places are different.`,
      level: "hard",
      run: (l, ok) => {
        const d: number[] = [],
          c: number[] = [];
        l.forEach((v, i) => {
          const f = l.slice(0, i).flatMap((w, j) => (ok(w, v) ? [j] : []));
          const m = Math.max(0, ...f.map((j) => d[j] ?? 0));
          d.push(m + 1);
          c.push(m ? sum(f.filter((j) => d[j] === m).map((j) => c[j] ?? 0)) % M : 1);
        });
        const t = Math.max(...d);
        return sum(c.filter((_, i) => d[i] === t)) % M;
      },
      h: "Keep two lists: the longest length, and in how many ways it's reached.",
    },
  ];
  return RELS.flatMap((rel) =>
    ASK.map((ask) =>
      problem<[number[]]>({
        slug: `dp-row-${rel.id}-${ask.id}`,
        title: ask.name(rel.name),
        level: ask.level,
        module: 2,
        tags: ["dynamic programming", "subsequences"],
        text: `Choose numbers of \`nums\` without changing their order; they needn't stand side by side. In the row you get, ${rel.text}. A single number is always a row. ${ask.text}`,
        name: "solve",
        params: [
          ["nums", "int[]", ints(1, rel.id === "digit" ? 60 : 20, { small: [6, 9], most: 300 })],
        ],
        returns: "int",
        solve: (l) => ask.run(l, rel.ok),
        hints: [
          "Think of the last number of the row.",
          ask.h,
          "The answer is the best over all ends, not the value at the last place.",
        ],
        mistake: "Comparing with the neighbour in the list, not with the number chosen before.",
        aim: "O(n²)",
      }),
    ),
  );
};

/* ------------------------------------------------------------------------------------- Ways through a grid */

const WAYS: {
  id: string;
  name: string;
  text: string;
  from: (r: number, c: number) => [number, number][];
}[] = [
  {
    id: "two",
    name: "Right or Down",
    text: "one cell right or down",
    from: (r, c) => [
      [r - 1, c],
      [r, c - 1],
    ],
  },
  {
    id: "three",
    name: "Right, Down or Diagonal",
    text: "one cell right, down, or diagonally to the lower right",
    from: (r, c) => [
      [r - 1, c],
      [r, c - 1],
      [r - 1, c - 1],
    ],
  },
  {
    id: "jump",
    name: "One or Two Cells",
    text: "one or two cells right, or one or two cells down",
    from: (r, c) => [
      [r - 1, c],
      [r, c - 1],
      [r - 2, c],
      [r, c - 2],
    ],
  },
  {
    id: "horse",
    name: "Like a Horse",
    text: "two down and one right, or one down and two right",
    from: (r, c) => [
      [r - 2, c - 1],
      [r - 1, c - 2],
    ],
  },
];
const table = (
  g: number[][],
  from: (r: number, c: number) => [number, number][],
  start: (v: number) => number,
  join: (p: number[], v: number) => number,
  none: number,
) => {
  const d: number[][] = g.map((r) => r.map(() => none));
  g.forEach((row, r) =>
    row.forEach((v, c) => {
      if (!r && !c) {
        (d[0] ?? [])[0] = start(v);
        return;
      }
      const p = from(r, c)
        .map(([a, b]) => d[a]?.[b])
        .filter((x): x is number => x !== undefined && x !== none);
      if (p.length) (d[r] ?? [])[c] = join(p, v);
    }),
  );
  return d;
};
const grids = (): Problem[] => {
  const pay = grid(0, 9, { small: [3, 4] });
  const ASK: {
    id: string;
    name: string;
    text: string;
    run: (g: number[][], f: (typeof WAYS)[number]["from"]) => number;
    h: string;
    gen?: Gen<number[][]>;
    level: Difficulty;
  }[] = [
    {
      id: "cheap",
      name: "The Cheapest Way",
      text: "Each number is what the cell costs, the first and the last included. Return the smallest total, or -1.",
      run: (g, f) => {
        const v =
          table(
            g,
            f,
            (x) => x,
            (p, x) => Math.min(...p) + x,
            Infinity,
          )
            .at(-1)
            ?.at(-1) ?? Infinity;
        return v === Infinity ? -1 : v;
      },
      h: "cheapest(cell) is its own cost plus the cheapest of the cells you can come from.",
      level: "medium",
    },
    {
      id: "rich",
      name: "The Richest Way",
      text: "Each number is what you find in the cell, the first and the last included. Return the largest total, or -1.",
      run: (g, f) => {
        const v =
          table(
            g,
            f,
            (x) => x,
            (p, x) => Math.max(...p) + x,
            -Infinity,
          )
            .at(-1)
            ?.at(-1) ?? -Infinity;
        return v === -Infinity ? -1 : v;
      },
      h: "richest(cell) is its own number plus the richest of the cells you can come from.",
      level: "medium",
    },
    {
      id: "count",
      name: "Count the Ways",
      text: `Cells with 0 are free, cells with 1 are walls you can't step on. Return the number of ways${REST}.`,
      run: (g, f) => {
        if (g[0]?.[0]) return 0;
        const v =
          table(
            g,
            f,
            () => 1,
            (p, x) => (x ? -1 : sum(p) % M),
            -1,
          )
            .at(-1)
            ?.at(-1) ?? -1;
        return Math.max(0, v);
      },
      h: "ways(cell) is the sum of the ways to the cells you can come from. A wall has 0.",
      gen: {
        ...grid(0, 1, { small: [3, 5], chance: 0.18 }),
        small: (r) => {
          const g = r.many(r.int(3, 5), () => r.many(5, () => (r.next() < 0.18 ? 1 : 0)));
          (g[0] ?? [])[0] = 0;
          (g.at(-1) ?? [])[4] = 0;
          return g;
        },
        big: (r) => {
          const g = r.many(20, () => r.many(20, () => (r.next() < 0.1 ? 1 : 0)));
          (g[0] ?? [])[0] = 0;
          (g[19] ?? [])[19] = 0;
          return g;
        },
      },
      level: "medium",
    },
    {
      id: "low",
      name: "The Lowest Highest Point",
      text: "Each number is a height. Of all ways, take the one whose highest cell is as low as possible, and return the height of that cell, or -1 if there's no way.",
      run: (g, f) => {
        const v =
          table(
            g,
            f,
            (x) => x,
            (p, x) => Math.max(Math.min(...p), x),
            Infinity,
          )
            .at(-1)
            ?.at(-1) ?? Infinity;
        return v === Infinity ? -1 : v;
      },
      h: "best(cell) is the larger of its own height and the smallest best of the cells you can come from.",
      level: "medium",
    },
    {
      id: "zeros",
      name: "Through the Most Zeros",
      text: "Return the largest number of cells with a 0 that one way can cross, the first and the last cell included, or -1 if there's no way.",
      run: (g, f) => {
        const v =
          table(
            g,
            f,
            (x) => (x ? 0 : 1),
            (p, x) => Math.max(...p) + (x ? 0 : 1),
            -Infinity,
          )
            .at(-1)
            ?.at(-1) ?? -Infinity;
        return v === -Infinity ? -1 : v;
      },
      h: "Turn each cell into 1 or 0 first: then it's the richest way.",
      gen: grid(0, 2, { small: [3, 4] }),
      level: "medium",
    },
    {
      id: "even",
      name: "Ways With an Even Sum",
      text: `Add up the numbers on a way, the first and the last included. Return how many ways have an even sum${REST}.`,
      run: (g, f) => {
        const e: number[][] = g.map((r) => r.map(() => 0)),
          o: number[][] = g.map((r) => r.map(() => 0));
        g.forEach((row, r) =>
          row.forEach((v, c) => {
            let a = !r && !c ? 1 : 0,
              b = 0;
            if (r || c)
              for (const [x, y] of f(r, c)) {
                a += e[x]?.[y] ?? 0;
                b += o[x]?.[y] ?? 0;
              }
            (e[r] ?? [])[c] = (v % 2 ? b : a) % M;
            (o[r] ?? [])[c] = (v % 2 ? a : b) % M;
          }),
        );
        return e.at(-1)?.at(-1) ?? 0;
      },
      h: "Two tables: ways to a cell with an even sum, and with an odd one.",
      level: "hard",
    },
  ];
  const walk = WAYS.flatMap((w) =>
    ASK.map((ask) =>
      problem<[number[][]]>({
        slug: `dp-grid-${w.id}-${ask.id}`,
        title: `${ask.name}: ${w.name}`,
        level: ask.level,
        module: 1,
        tags: ["dynamic programming", "grid"],
        text: `You go through \`grid\` from the upper left to the lower right cell. A move goes ${w.text}. ${ask.text}`,
        name: "solve",
        params: [
          [
            "grid",
            "int[][]",
            w.id === "horse"
              ? {
                  ...(ask.gen ?? pay),
                  small: (r) => {
                    const n = r.pick([4, 5, 7]);
                    const g = r.many(n, () =>
                      r.many(n === 5 ? 6 : n, () =>
                        ask.id === "count"
                          ? r.int(0, 6)
                            ? 0
                            : 1
                          : ask.id === "zeros"
                            ? r.int(0, 2)
                            : r.int(0, 9),
                      ),
                    );
                    if (ask.id === "count") {
                      (g[0] ?? [])[0] = 0;
                      (g.at(-1) ?? [])[(g[0]?.length ?? 1) - 1] = 0;
                    }
                    return g;
                  },
                }
              : (ask.gen ?? pay),
          ],
        ],
        returns: "int",
        solve: (g) => ask.run(g, w.from),
        hints: [
          "From which cells can you come?",
          ask.h,
          "Fill the table row by row. The first cell is the beginning; cells at the edge have fewer neighbours.",
        ],
        mistake: "Reading cells outside the grid.",
        aim: "O(rows × columns)",
      }),
    ),
  );
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (g: number[][]) => number,
    h: string,
    gen: Gen<number[][]> = pay,
  ) =>
    problem<[number[][]]>({
      slug: `dp-table-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["dynamic programming", "grid"],
      text,
      name: "solve",
      params: [["grid", "int[][]", gen]],
      returns: "int",
      solve: run,
      hints: [
        "What does one cell need to know from its neighbours?",
        h,
        "Fill the table row by row.",
      ],
      mistake: "Mixing up the row and the column.",
      aim: "O(rows × columns)",
    });
  const bin = grid(0, 1, { small: [3, 5], chance: 0.75 });
  const sq = (g: number[][]) => {
    const d: number[][] = [];
    g.forEach((r, i) => {
      d.push([]);
      r.forEach((v, j) => {
        (d[i] ?? [])[j] = v
          ? 1 + Math.min(d[i - 1]?.[j] ?? 0, d[i]?.[j - 1] ?? 0, d[i - 1]?.[j - 1] ?? 0)
          : 0;
      });
    });
    return d.flat();
  };
  const fall = (g: number[][], pick: (...v: number[]) => number, near: number, other = false) => {
    let d = [...(g[0] ?? [])];
    g.slice(1).forEach((r) => {
      const p = d;
      d = r.map(
        (v, c) => v + pick(...p.filter((_, k) => (other ? k !== c : Math.abs(k - c) <= near))),
      );
    });
    return pick(...d);
  };
  const wide: Gen<number[][]> = {
    ...pay,
    small: (r) => {
      const m = r.int(3, 4);
      return r.many(r.int(3, 4), () => r.many(m, () => r.int(0, 9)));
    },
    edges: [
      [[1, 2]],
      [
        [3, 4],
        [5, 1],
      ],
    ],
  };
  const tri: Gen<number[][]> = {
    say: "1 to 40 rows; row i has i + 1 numbers from -9 to 20",
    small: (r) => span(1, r.int(3, 5)).map((n) => r.many(n, () => r.int(-9, 20))),
    big: (r) => span(1, 40).map((n) => r.many(n, () => r.int(-9, 20))),
    edges: [[[7]]],
  };
  const triangle = (g: number[][], pick: (...v: number[]) => number) => {
    let d = [...(g.at(-1) ?? [])];
    for (let i = g.length - 2; i >= 0; i -= 1)
      d = (g[i] ?? []).map((v, c) => v + pick(d[c] ?? 0, d[c + 1] ?? 0));
    return d[0] ?? 0;
  };
  const rise = (g: number[][], ok: (a: number, b: number) => boolean) => {
    const m = new Map<string, number>();
    const go = (r: number, c: number): number => {
      const k = `${r},${c}`;
      const s = m.get(k);
      if (s) return s;
      const v = g[r]?.[c] ?? 0;
      let b = 1;
      for (const [a, e] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ] as const) {
        const w = g[r + a]?.[c + e];
        if (w !== undefined && ok(v, w)) b = Math.max(b, 1 + go(r + a, c + e));
      }
      m.set(k, b);
      return b;
    };
    return Math.max(...g.flatMap((r, i) => r.map((_, j) => go(i, j))));
  };
  return [
    ...walk,
    one(
      "square",
      "The Largest Square of Ones",
      "medium",
      "`grid` holds 0 and 1. Return the number of cells of the largest square made only of 1.",
      (g) => Math.max(...sq(g)) ** 2,
      "side(cell): the side of the largest square with its lower right corner here. Look left, up and diagonally.",
      bin,
    ),
    one(
      "squares",
      "Count the Squares of Ones",
      "medium",
      "`grid` holds 0 and 1. Return how many squares, of any size, are made only of 1.",
      (g) => sum(sq(g)),
      "side(cell) is also the number of squares that end here.",
      bin,
    ),
    one(
      "squares-zero",
      "The Largest Square of Zeros",
      "medium",
      "`grid` holds 0 and 1. Return the side of the largest square made only of 0.",
      (g) => Math.max(...sq(g.map((r) => r.map((v) => 1 - v)))),
      "The same table with the roles swapped.",
      grid(0, 1, { small: [3, 5], chance: 0.3 }),
    ),
    one(
      "fall-min",
      "The Cheapest Fall",
      "medium",
      "Start at any cell of the first row and fall to the last one. From each cell you go to the one below or to one beside that. Return the smallest sum.",
      (g) => fall(g, Math.min, 1),
      "best(cell) is its number plus the best of the three above.",
    ),
    one(
      "fall-max",
      "The Richest Fall",
      "medium",
      "Start at any cell of the first row and fall to the last one. From each cell you go to the one below or to one beside that. Return the largest sum.",
      (g) => fall(g, Math.max, 1),
      "best(cell) is its number plus the best of the three above.",
    ),
    one(
      "paint",
      "Paint the Houses",
      "medium",
      "Row i holds what each colour costs for house i. Neighbouring houses get different colours. There are at least two colours. Return the smallest total.",
      (g) => fall(g, Math.min, 0, true),
      "cost(house, colour) is its price plus the cheapest **other** colour of the house before.",
      wide,
    ),
    one(
      "paint-max",
      "The Best Training Plan",
      "medium",
      "Row i holds what each exercise brings on day i. You never do the same exercise on two days in a row. There are at least two exercises. Return the largest total.",
      (g) => fall(g, Math.max, 0, true),
      "best(day, exercise) is its value plus the best **other** one of the day before.",
      wide,
    ),
    one(
      "triangle-min",
      "Down the Triangle",
      "medium",
      "Start at the top and go down row by row: from place j to place j or j + 1 of the next row. Return the smallest sum.",
      (g) => triangle(g, Math.min),
      "From the bottom up it needs no special cases.",
      tri,
    ),
    one(
      "triangle-max",
      "The Richest Way Down the Triangle",
      "medium",
      "Start at the top and go down row by row: from place j to place j or j + 1 of the next row. Return the largest sum.",
      (g) => triangle(g, Math.max),
      "From the bottom up it needs no special cases.",
      tri,
    ),
    one(
      "rise",
      "The Longest Rise",
      "hard",
      "Go up, down, left or right, always to a larger number, beginning anywhere. Return the largest number of cells on such a way.",
      (g) => rise(g, (a, b) => b > a),
      "Remember for each cell the longest way that begins there. Since numbers only rise, there are no circles.",
    ),
    one(
      "rise-one",
      "One More With Each Step",
      "hard",
      "Go up, down, left or right, always to a number exactly 1 larger, beginning anywhere. Return the largest number of cells on such a way.",
      (g) => rise(g, (a, b) => b === a + 1),
      "Remember for each cell the longest way that begins there.",
      grid(0, 4, { small: [3, 4] }),
    ),
    one(
      "life",
      "How Strong Must You Be?",
      "hard",
      "Go from the upper left to the lower right cell, right or down. Each number is added to your strength, which must always be at least 1, at the start too. Return the smallest strength to begin with.",
      (g) => {
        const d: number[][] = g.map((r) => r.map(() => 0));
        for (let r = g.length - 1; r >= 0; r -= 1)
          for (let c = (g[0]?.length ?? 1) - 1; c >= 0; c -= 1) {
            const n = Math.min(d[r + 1]?.[c] ?? Infinity, d[r]?.[c + 1] ?? Infinity);
            (d[r] ?? [])[c] = Math.max(1, (n === Infinity ? 1 : n) - (g[r]?.[c] ?? 0));
          }
        return d[0]?.[0] ?? 1;
      },
      "Go backwards from the goal: how much do you need when you enter a cell?",
      grid(-9, 6, { small: [3, 4] }),
    ),
    one(
      "plus",
      "The Largest Plus",
      "medium",
      "`grid` holds 0 and 1. A plus of size k has a 1 in its middle and arms of k - 1 more 1s in all four directions. Return the largest size, or 0.",
      (g) =>
        Math.max(
          ...g.flatMap((r, i) =>
            r.map((v, j) => {
              if (!v) return 0;
              let k = 1;
              while (
                [
                  [0, k],
                  [k, 0],
                  [0, -k],
                  [-k, 0],
                ].every(([a = 0, b = 0]) => g[i + a]?.[j + b] === 1)
              )
                k += 1;
              return k;
            }),
          ),
        ),
      "Four tables: how many 1s stand in a row in each direction.",
      bin,
    ),
    one(
      "line",
      "The Longest Line of Ones",
      "medium",
      "`grid` holds 0 and 1. Return the length of the longest line of 1 across, down or on a diagonal.",
      (g) =>
        Math.max(
          ...g.flatMap((r, i) =>
            r.map((v, j) =>
              v
                ? Math.max(
                    ...(
                      [
                        [0, 1],
                        [1, 0],
                        [1, 1],
                        [1, -1],
                      ] as const
                    ).map(([a, b]) => {
                      let k = 1;
                      while (g[i + a * k]?.[j + b * k] === 1) k += 1;
                      return k;
                    }),
                  )
                : 0,
            ),
          ),
        ),
      "Four numbers for each cell: the line that ends here in each of the four directions.",
      bin,
    ),
    one(
      "cherry",
      "There and Back",
      "hard",
      "Go from the upper left to the lower right cell, right or down, and back, left or up. You collect the numbers on both ways, but each cell only once. Return the largest total.",
      (g) => {
        const R = g.length,
          C = g[0]?.length ?? 1;
        const m = new Map<string, number>();
        const go = (r: number, c: number, p: number): number => {
          const q = r + c - p;
          if (r >= R || c >= C || p >= R || q >= C || q < 0) return -Infinity;
          const k = `${r},${c},${p}`;
          const s = m.get(k);
          if (s !== undefined) return s;
          const v = (g[r]?.[c] ?? 0) + (r === p ? 0 : (g[p]?.[q] ?? 0));
          const b =
            r === R - 1 && c === C - 1
              ? v
              : v +
                Math.max(
                  go(r + 1, c, p + 1),
                  go(r + 1, c, p),
                  go(r, c + 1, p + 1),
                  go(r, c + 1, p),
                );
          m.set(k, b);
          return b;
        };
        return go(0, 0, 0);
      },
      "Let two people walk at the same time. After k steps both are on the same diagonal, so three numbers say where they are.",
      grid(0, 9, { small: [3, 4], most: 9 }),
    ),
  ];
};

/* -------------------------------------------------------------------------------- Choosing along a list */

const choosing = (): Problem[] => {
  const g = ints(1, 30, { small: [4, 7], most: 500 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => number,
    h: string,
    gen: Gen<number[]> = g,
  ) =>
    problem<[number[]]>({
      slug: `dp-pick-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["dynamic programming"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns: "int",
      solve: run,
      hints: [
        "For the last number there are only a few possibilities. Which?",
        h,
        "Often the last one or two results are all you must keep.",
      ],
      mistake: "Trying every choice, 2ⁿ of them.",
      aim: "O(n)",
    });
  const gap = (l: number[], k: number) => {
    const d: number[] = [];
    l.forEach((v, i) =>
      d.push(Math.max(d[i - 1] ?? 0, v + (i - k - 1 >= 0 ? (d[i - k - 1] ?? 0) : 0))),
    );
    return d.at(-1) ?? 0;
  };
  const stock = (l: number[], times: number, wait: number, fee: number) => {
    const m = new Map<string, number>();
    const go = (i: number, t: number, has: boolean): number => {
      if (i >= l.length || (!has && !t)) return 0;
      const k = `${i},${t},${has}`;
      const s = m.get(k);
      if (s !== undefined) return s;
      const b = Math.max(
        go(i + 1, t, has),
        has ? (l[i] ?? 0) - fee + go(i + 1 + wait, t, false) : go(i + 1, t - 1, true) - (l[i] ?? 0),
      );
      m.set(k, b);
      return b;
    };
    return go(0, times, false);
  };
  const cuts = (n: number, f: (len: number) => number, pick: (...v: number[]) => number) => {
    const d = [0];
    for (let i = 1; i <= n; i += 1) d.push(pick(...span(1, i).map((k) => f(k) + (d[i - k] ?? 0))));
    return d[n] ?? 0;
  };
  const prices = ints(1, 40, { small: [5, 8], most: 60 });
  return [
    ...([1, 2, 3] as const).map((k) =>
      one(
        `gap-${k}`,
        k === 1 ? "No Two Neighbours" : `At Least ${k} in Between`,
        "medium",
        k === 1
          ? "Choose numbers so that no two of them stand side by side. Return the largest sum."
          : `Choose numbers so that between every two of them at least ${k} numbers stand that you didn't choose. Return the largest sum.`,
        (l) => gap(l, k),
        `best[i] is the larger of best[i - 1] and nums[i] + best[i - ${k + 1}].`,
      ),
    ),
    one(
      "ring",
      "No Two Neighbours in a Ring",
      "medium",
      "The list is a ring: the first and the last number are neighbours. Choose numbers so that no two of them are neighbours. Return the largest sum.",
      (l) => (l.length < 2 ? (l[0] ?? 0) : Math.max(gap(l.slice(1), 1), gap(l.slice(0, -1), 1))),
      "Either the first or the last one stays out: two questions without a ring.",
    ),
    one(
      "values",
      "Take One, Lose Its Neighbours",
      "medium",
      "When you take a number v you earn v, and all numbers with the values v - 1 and v + 1 are gone. You may take as many as are left. Return the most you can earn.",
      (l) => {
        const t = Array<number>(32).fill(0);
        l.forEach((v) => {
          t[v] = (t[v] ?? 0) + v;
        });
        return gap(t, 1);
      },
      "Add up equal numbers first. Then it's the question of no two neighbours, on the values.",
      ints(1, 9, { small: [5, 8], most: 500 }),
    ),
    one(
      "three-row",
      "Never Three in a Row",
      "medium",
      "Choose numbers so that no three of them stand side by side. Return the largest sum.",
      (l) => {
        let a = 0,
          b = 0,
          c = 0;
        for (const v of l) [a, b, c] = [Math.max(a, b, c), a + v, b + v];
        return Math.max(a, b, c);
      },
      "Three states: not chosen, one in a row, two in a row.",
    ),
    one(
      "one-of-two",
      "One of Every Two",
      "medium",
      "Of every two neighbours you must choose at least one. Return the smallest sum of the chosen numbers.",
      (l) => {
        let a = 0,
          b = 0;
        for (const v of l) [a, b] = [b, Math.min(a, b) + v];
        return l.length < 2 ? 0 : Math.min(a, b);
      },
      "Two states: chosen or not. After one that isn't chosen, the next must be.",
    ),
    one(
      "one-of-three",
      "One of Every Three",
      "medium",
      "Of every three neighbours you must choose at least one. Return the smallest sum of the chosen numbers.",
      (l) => {
        let a = 0,
          b = Infinity,
          c = Infinity;
        for (const v of l) [a, b, c] = [Math.min(a, b, c) + v, a, b];
        return l.length < 3 ? 0 : Math.min(a, b, c);
      },
      "Remember how long ago you chose the last one: 0, 1 or 2 places.",
    ),
    one(
      "signs",
      "Plus, Minus, Plus",
      "medium",
      "Choose numbers without changing the order; they count +, -, +, - and so on. Return the largest result.",
      (l) => {
        let a = 0,
          b = 0;
        for (const v of l) [a, b] = [Math.max(a, b + v), Math.max(b, a - v)];
        return Math.max(a, b);
      },
      "Two states: the next one counts plus, or minus.",
    ),
    one(
      "runs-of-two",
      "Two at a Time",
      "medium",
      "You may take numbers only in pairs of neighbours, and pairs must not overlap. Return the largest sum.",
      (l) => {
        const d = [0, 0];
        for (let i = 1; i < l.length; i += 1)
          d.push(Math.max(d[i] ?? 0, (d[i - 1] ?? 0) + (l[i] ?? 0) + (l[i - 1] ?? 0)));
        return d[l.length] ?? 0;
      },
      "best(i) is best(i - 1), or the pair plus best(i - 2).",
    ),
    one(
      "even-sum",
      "The Largest Even Sum",
      "medium",
      "Choose any numbers. Return the largest sum that's even.",
      (l) => {
        const o = l.filter((v) => v % 2).sort((a, b) => a - b);
        return sum(l) - (o.length % 2 ? (o[0] ?? 0) : 0);
      },
      "Keep the best even and the best odd sum. Or: leave out the smallest odd number.",
    ),
    one(
      "three-sum",
      "The Largest Multiple of Three",
      "medium",
      "Choose any numbers. Return the largest sum that can be divided by 3.",
      (l) => {
        let d = [0, -Infinity, -Infinity];
        for (const v of l) {
          const n = [...d];
          d.forEach((x) => {
            if (x > -Infinity) {
              const s = x + v;
              n[s % 3] = Math.max(n[s % 3] ?? 0, s);
            }
          });
          d = n;
        }
        return d[0] ?? 0;
      },
      "Keep the best sum for each remainder by 3.",
    ),
    ...(
      [
        [1, 0, 0, "One Sale"],
        [2, 0, 0, "Two Sales"],
        [3, 0, 0, "Three Sales"],
        [99, 1, 0, "A Day of Rest"],
        [99, 2, 0, "Two Days of Rest"],
        [99, 0, 2, "A Fee of 2"],
        [99, 0, 5, "A Fee of 5"],
        [2, 1, 0, "Two Sales and a Day of Rest"],
        [2, 0, 3, "Two Sales With a Fee of 3"],
      ] as const
    ).map(([t, w, f, n], i) =>
      one(
        `stock-${i}`,
        `Buy and Sell: ${n}`,
        t < 2 ? "easy" : t === 99 ? "medium" : "hard",
        `\`nums[i]\` is the price on day i. You hold one share at most.${t < 99 ? ` You may sell at most ${["", "once", "twice", "three times"][t]}.` : " You may trade as often as you like."}${w ? ` After a sale you must wait ${w === 1 ? "one day" : "two days"} before you buy again.` : ""}${f ? ` Each sale costs a fee of ${f}.` : ""} Return the largest profit.`,
        (l) => stock(l, t, w, f),
        "Two states for each day: with a share, or without. Add the number of sales left where it's limited.",
        prices,
      ),
    ),
    one(
      "rod",
      "Cut the Rod",
      "medium",
      "`nums[i]` is the price of a rod of length i + 1. You have a rod as long as the list. Cut it into pieces, or don't. Return the largest total price.",
      (l) => cuts(l.length, (k) => l[k - 1] ?? 0, Math.max),
      "best(length) is the best of price(first piece) + best(rest).",
    ),
    one(
      "tickets",
      "Travel Passes",
      "medium",
      "You travel on the days `nums` (sorted, all different). A pass for 1 day costs 2, for 7 days 7, for 30 days 20. Return the smallest cost.",
      (l) => {
        const d = [0];
        l.forEach((v, i) => {
          const back = (n: number) => {
            let j = i;
            while (j >= 0 && (l[j] ?? 0) > v - n) j -= 1;
            return d[j + 1] ?? 0;
          };
          d.push(Math.min(back(1) + 2, back(7) + 7, back(30) + 20));
        });
        return d.at(-1) ?? 0;
      },
      "cost(day) is the cheapest of three passes that end on it.",
      ints(1, 40, { small: [5, 8], sorted: true, distinct: true, most: 40 }),
    ),
    one(
      "frog",
      "The Frog",
      "easy",
      "Stones have the heights `nums`. A frog jumps from stone i to i + 1 or i + 2 and needs the difference of the heights as energy. Return the least energy from the first to the last stone.",
      (l) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push(
            i
              ? Math.min(
                  (d[i - 1] ?? 0) + Math.abs(v - (l[i - 1] ?? 0)),
                  i > 1 ? (d[i - 2] ?? 0) + Math.abs(v - (l[i - 2] ?? 0)) : Infinity,
                )
              : 0,
          ),
        );
        return d.at(-1) ?? 0;
      },
      "energy(i) is the smaller of two sums.",
    ),
    one(
      "frog-three",
      "The Frog Jumps Farther",
      "medium",
      "Stones have the heights `nums`. A frog jumps 1, 2 or 3 stones ahead and needs the difference of the heights as energy. Return the least energy from the first to the last stone.",
      (l) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push(
            i
              ? Math.min(
                  ...[1, 2, 3]
                    .filter((k) => i >= k)
                    .map((k) => (d[i - k] ?? 0) + Math.abs(v - (l[i - k] ?? 0))),
                )
              : 0,
          ),
        );
        return d.at(-1) ?? 0;
      },
      "energy(i) is the smallest of three sums.",
    ),
    one(
      "jump-score",
      "The Best Way to the End",
      "medium",
      "Start at index 0 and jump 1 to 3 places ahead until the last index. You collect the numbers you land on, the first one too. Return the largest total.",
      (l) => {
        const d: number[] = [];
        l.forEach((v, i) =>
          d.push(
            v + (i ? Math.max(...[1, 2, 3].filter((k) => i >= k).map((k) => d[i - k] ?? 0)) : 0),
          ),
        );
        return d.at(-1) ?? 0;
      },
      "best(i) is nums[i] plus the best of the three before.",
      ints(-20, 20, { small: [5, 8], most: 500 }),
    ),
    ...([2, 3, 4] as const).map((k) =>
      one(
        `parts-${k}`,
        `Level Up in Groups of up to ${k}`,
        "medium",
        `Cut the list into stretches of at most ${k} numbers. Then every number becomes the largest of its stretch. Return the largest possible sum.`,
        (l) => {
          const d = [0];
          l.forEach((_, i) =>
            d.push(
              Math.max(
                ...span(1, Math.min(k, i + 1)).map(
                  (n) => (d[i + 1 - n] ?? 0) + n * Math.max(...l.slice(i + 1 - n, i + 1)),
                ),
              ),
            ),
          );
          return d.at(-1) ?? 0;
        },
        "best(i): try every length of the last stretch.",
      ),
    ),
  ];
};

/* ----------------------------------------------------------------------------------------- Counting texts */

const counting = (): Problem[] => {
  type Auto = {
    id: string;
    name: string;
    text: string;
    abc: string;
    start: string;
    next: (state: string, c: string) => string | null;
    end?: (state: string) => boolean;
  };
  const AUTOS: Auto[] = [
    {
      id: "no-aa",
      name: "No Two A Together",
      text: "a and b in which no two a stand side by side",
      abc: "ab",
      start: "",
      next: (s, c) => (s === "a" && c === "a" ? null : c),
    },
    {
      id: "no-same",
      name: "No Equal Neighbours",
      text: "a, b and c in which no two equal letters stand side by side",
      abc: "abc",
      start: "",
      next: (s, c) => (s === c ? null : c),
    },
    {
      id: "no-three",
      name: "Never Three Alike",
      text: "a and b in which no three equal letters stand side by side",
      abc: "ab",
      start: "",
      next: (s, c) => (s === c + c ? null : s.at(-1) === c ? c + c : c),
    },
    {
      id: "vowels",
      name: "Vowels in Their Order",
      text: "a, e, i, o and u in which every letter follows only itself or an earlier one of this row",
      abc: "aeiou",
      start: "a",
      next: (s, c) => ("aeiou".indexOf(c) < "aeiou".indexOf(s) ? null : c),
    },
    {
      id: "one-c",
      name: "At Most One C",
      text: "a, b and c with at most one c",
      abc: "abc",
      start: "0",
      next: (s, c) => (c === "c" ? (s === "0" ? "1" : null) : s),
    },
    {
      id: "attendance",
      name: "A Good Record",
      text: "P, L and A with fewer than two A and never three L in a row",
      abc: "PLA",
      start: "0,0",
      next: (s, c) => {
        const [a = 0, l = 0] = s.split(",").map(Number);
        return c === "A"
          ? a
            ? null
            : "1,0"
          : c === "L"
            ? l === 2
              ? null
              : `${a},${l + 1}`
            : `${a},0`;
      },
    },
    {
      id: "even-a",
      name: "An Even Number of A",
      text: "a, b and c with an even number of a",
      abc: "abc",
      start: "0",
      next: (s, c) => (c === "a" ? (s === "0" ? "1" : "0") : s),
      end: (s) => s === "0",
    },
    {
      id: "with-ab",
      name: "With AB in It",
      text: "a, b and c in which `ab` stands somewhere",
      abc: "abc",
      start: "0",
      next: (s, c) => (s === "2" ? "2" : c === "a" ? "1" : s === "1" && c === "b" ? "2" : "0"),
      end: (s) => s === "2",
    },
    {
      id: "without-ab",
      name: "Without AB",
      text: "a, b and c in which `ab` stands nowhere",
      abc: "abc",
      start: "0",
      next: (s, c) => (c === "a" ? "1" : s === "1" && c === "b" ? null : "0"),
    },
    {
      id: "phone",
      name: "A Knight on the Phone",
      text: "digits a knight can dial on a phone (rows 123, 456, 789, and 0 under the 8), jumping from each digit to the next; it may begin anywhere",
      abc: "0123456789",
      start: "",
      next: (s, c) =>
        s === "" ||
        (["46", "68", "79", "48", "039", "", "017", "26", "13", "24"][Number(s)] ?? "").includes(c)
          ? c
          : null,
    },
    {
      id: "steps",
      name: "Digits in Steps of One",
      text: "the digits 0 to 9 in which neighbours differ by exactly 1; the first may be 0",
      abc: "0123456789",
      start: "",
      next: (s, c) => (s === "" || Math.abs(Number(s) - Number(c)) === 1 ? c : null),
    },
    {
      id: "zigzag",
      name: "Digits Up and Down",
      text: "the digits 0 to 4 that go up, down, up, down and so on, strictly",
      abc: "01234",
      start: "",
      next: (s, c) =>
        s === ""
          ? `${c}u`
          : s.endsWith("u")
            ? c > s.charAt(0)
              ? `${c}d`
              : null
            : c < s.charAt(0)
              ? `${c}u`
              : null,
    },
    {
      id: "no-abc",
      name: "Never ABC",
      text: "a, b and c in which `abc` stands nowhere",
      abc: "abc",
      start: "0",
      next: (s, c) =>
        c === "a" ? "1" : s === "1" && c === "b" ? "2" : s === "2" && c === "c" ? null : "0",
    },
    {
      id: "two-a",
      name: "At Most Two A",
      text: "a and b with at most two a",
      abc: "ab",
      start: "0",
      next: (s, c) => (c === "a" ? (s === "2" ? null : String(Number(s) + 1)) : s),
    },
    {
      id: "far-a",
      name: "A Far From A",
      text: "a and b in which between two a at least two b stand",
      abc: "ab",
      start: "2",
      next: (s, c) => (c === "a" ? (s === "2" ? "0" : null) : String(Math.min(2, Number(s) + 1))),
    },
    {
      id: "three",
      name: "Binary Multiples of 3",
      text: "0 and 1 that form a binary number which can be divided by 3 (zeros in front are fine)",
      abc: "01",
      start: "0",
      next: (s, c) => String((2 * Number(s) + Number(c)) % 3),
      end: (s) => s === "0",
    },
    {
      id: "even-runs",
      name: "Only Even Rows of Ones",
      text: "0 and 1 in which every row of neighbouring 1 has an even length",
      abc: "01",
      start: "0",
      next: (s, c) => (c === "1" ? (s === "0" ? "1" : "0") : s === "1" ? null : "0"),
      end: (s) => s === "0",
    },
    {
      id: "balanced",
      name: "Balanced Brackets",
      text: "round brackets that are balanced",
      abc: "()",
      start: "0",
      next: (s, c) =>
        c === "(" ? String(Number(s) + 1) : s === "0" ? null : String(Number(s) - 1),
      end: (s) => s === "0",
    },
    {
      id: "multiple",
      name: "Multiples of 7",
      text: "the digits 1 to 9 that form a number which can be divided by 7",
      abc: "123456789",
      start: "0",
      next: (s, c) => String((10 * Number(s) + Number(c)) % 7),
      end: (s) => s === "0",
    },
  ];
  const run = (a: Auto, n: number) => {
    let d = new Map([[a.start, 1]]);
    for (let i = 0; i < n; i += 1) {
      const e = new Map<string, number>();
      for (const [s, v] of d)
        for (const c of a.abc) {
          const t = a.next(s, c);
          if (t !== null) e.set(t, ((e.get(t) ?? 0) + v) % M);
        }
      d = e;
    }
    return sum([...d].filter(([s]) => !a.end || a.end(s)).map(([, v]) => v)) % M;
  };
  const base = {
    module: 2 as const,
    tags: ["dynamic programming", "counting"],
    mistake: "Building the texts, of which there are far too many.",
    aim: "O(n)",
  };
  return AUTOS.flatMap((a) => {
    const hints: [string, string, string] = [
      "What must you know about a text to say which letters may follow?",
      "That's the state: often only the last letter, or a small count. Keep how many texts are in each state.",
      "Add one letter to all states at once, n times.",
    ];
    return [
      problem<[number]>({
        ...base,
        slug: `dp-text-${a.id}`,
        title: `How Many Texts: ${a.name}`,
        level: "medium",
        text: `Return how many texts of length \`n\` there are, made of ${a.text}${REST}.`,
        name: "count",
        params: [["n", "int", whole(1, 9, 2000)]],
        returns: "int",
        solve: (n) => run(a, n),
        hints,
      }),
      problem<[number]>({
        ...base,
        slug: `dp-text-${a.id}-up-to`,
        title: `Up to Length N: ${a.name}`,
        level: "medium",
        text: `Return how many texts with 1 to \`n\` letters there are, made of ${a.text}${REST}.`,
        name: "count",
        params: [["n", "int", whole(1, 8, 500)]],
        returns: "int",
        solve: (n) => sum(span(1, n).map((k) => run(a, k))) % M,
        hints: [hints[0], hints[1], "Add up the total after each letter."],
      }),
    ];
  });
};

/* ------------------------------------------------------------------------------------ Numbers by digits */

const digitRules = (): Problem[] => {
  const D: [string, string, string, (d: number[]) => boolean][] = [
    [
      "distinct",
      "Different Digits",
      "in which no digit stands twice",
      (d) => new Set(d).size === d.length,
    ],
    [
      "repeat",
      "A Repeated Digit",
      "in which some digit stands at least twice",
      (d) => new Set(d).size < d.length,
    ],
    ["seven", "A Seven in It", "that hold the digit 7", (d) => d.includes(7)],
    ["no-four", "No Four", "that don't hold the digit 4", (d) => !d.includes(4)],
    [
      "rising",
      "Digits That Never Fall",
      "whose digits never fall from left to right",
      (d) => d.every((v, i) => !i || v >= (d[i - 1] ?? 0)),
    ],
    [
      "neighbours",
      "Digits Beside Each Other",
      "in which neighbouring digits differ by exactly 1 (one digit counts)",
      (d) => d.every((v, i) => !i || Math.abs(v - (d[i - 1] ?? 0)) === 1),
    ],
    [
      "far",
      "Digits Far Apart",
      "in which neighbouring digits differ by at least 2 (one digit counts)",
      (d) => d.every((v, i) => !i || Math.abs(v - (d[i - 1] ?? 0)) > 1),
    ],
    [
      "parity",
      "Odd and Even Digits by Turns",
      "in which odd and even digits take turns (one digit counts)",
      (d) => d.every((v, i) => !i || (v + (d[i - 1] ?? 0)) % 2 === 1),
    ],
    ["ten", "Digit Sum Ten", "whose digits add up to 10", (d) => sum(d) === 10],
    [
      "five",
      "Digit Sum Divisible by 5",
      "whose digits add up to a multiple of 5",
      (d) => sum(d) % 5 === 0,
    ],
    [
      "ones",
      "Exactly Two Ones",
      "that hold the digit 1 exactly twice",
      (d) => d.filter((v) => v === 1).length === 2,
    ],
    [
      "falling",
      "Digits That Never Rise",
      "whose digits never rise from left to right",
      (d) => d.every((v, i) => !i || v <= (d[i - 1] ?? 0)),
    ],
    [
      "mirror",
      "Mirror Numbers",
      "that read the same backwards",
      (d) => d.join() === [...d].reverse().join(),
    ],
    [
      "ends",
      "The Same at Both Ends",
      "that begin and end with the same digit",
      (d) => d[0] === d.at(-1),
    ],
    [
      "pair",
      "Two Equal Digits Side by Side",
      "in which two equal digits stand side by side",
      (d) => d.some((v, i) => i > 0 && v === d[i - 1]),
    ],
    [
      "odd-count",
      "More Odd Digits Than Even",
      "with more odd digits than even ones",
      (d) => 2 * d.filter((v) => v % 2).length > d.length,
    ],
    [
      "even-digits",
      "Only Even Digits",
      "made of even digits only",
      (d) => d.every((v) => v % 2 === 0),
    ],
  ];
  const at = (ok: (d: number[]) => boolean) => {
    const c = [0];
    for (let v = 1; v <= 20000; v += 1) c.push((c.at(-1) ?? 0) + (ok(digits(v)) ? 1 : 0));
    return c;
  };
  return D.flatMap(([id, name, text, ok]) => {
    let table: number[] | null = null;
    const count = (n: number) => (table ??= at(ok))[n] ?? 0;
    const base = {
      module: 3 as const,
      tags: ["dynamic programming", "digits"],
      mistake: "Forgetting to count n itself.",
      aim: "O(number of digits), after a first answer in O(n)",
    };
    const h = (x: string): [string, string, string] => [
      "A loop over all numbers gives a first answer. How would you count to 10¹⁸?",
      "Build the number digit by digit. As long as it equals the beginning of n, the next digit is limited; after a smaller one it's free.",
      x,
    ];
    return [
      problem<[number]>({
        ...base,
        slug: `dp-digit-${id}-count`,
        title: `Numbers up to N: ${name}`,
        level: "hard",
        text: `Return how many whole numbers from 1 to \`n\` there are ${text}.`,
        name: "count",
        params: [["n", "int", whole(5, 999, 20000)]],
        returns: "int",
        solve: count,
        hints: h(
          "The state is what you must know about the digits so far, plus whether you're still at the limit.",
        ),
      }),
      problem<[number, number]>({
        ...base,
        slug: `dp-digit-${id}-range`,
        title: `Numbers in a Range: ${name}`,
        level: "hard",
        text: `Return how many whole numbers from \`low\` to \`high\`, both included, there are ${text}.`,
        name: "count",
        params: [
          ["low", "int", whole(1, 500, 20000)],
          ["high", "int", whole(100, 999, 20000)],
        ],
        returns: "int",
        fit: ([a, b]) => (a <= b ? [a, b] : [b, a]),
        solve: (a, b) => count(b) - count(a - 1),
        hints: h("Count up to high, and take away the count up to low - 1."),
      }),
    ];
  });
};

/* ------------------------------------------------------------------------------------------- Two texts */

const twoTexts = (): Problem[] => {
  const s = word("abc", { small: [4, 7], most: 90, say: "letters a, b and c" });
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "string" | "bool",
    run: (a: string, b: string) => JsonValue,
    h: string,
    gen: [Gen<string>, Gen<string>] = [s, s],
  ) =>
    problem<[string, string]>({
      slug: `dp-two-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["dynamic programming", "two texts"],
      text,
      name: "solve",
      params: [
        ["a", "string", gen[0]],
        ["b", "string", gen[1]],
      ],
      returns,
      solve: run,
      hints: [
        "Look at the last letters of both. What can happen to them?",
        h,
        "Make a table with one row for each beginning of `a` and one column for each beginning of `b`, the empty ones too.",
      ],
      mistake: "Forgetting the row and the column for the empty text.",
      aim: "O(n × m)",
    });
  const lcs = (a: string, b: string) => {
    const d = [...a, ""].map(() => [...b, ""].map(() => 0));
    [...a].forEach((x, i) =>
      [...b].forEach((y, j) => {
        (d[i + 1] ?? [])[j + 1] =
          x === y ? (d[i]?.[j] ?? 0) + 1 : Math.max(d[i]?.[j + 1] ?? 0, d[i + 1]?.[j] ?? 0);
      }),
    );
    return d;
  };
  const len = (a: string, b: string) => lcs(a, b)[a.length]?.[b.length] ?? 0;
  const edit = (
    a: string,
    b: string,
    ins: number,
    del: number,
    rep: (x: string, y: string) => number,
    swap = Infinity,
  ) => {
    const d = [...a, ""].map((_, i) => [...b, ""].map((__, j) => (i ? i * del : j * ins)));
    [...a].forEach((x, i) =>
      [...b].forEach((y, j) => {
        let v = Math.min(
          (d[i]?.[j] ?? 0) + (x === y ? 0 : rep(x, y)),
          (d[i]?.[j + 1] ?? 0) + del,
          (d[i + 1]?.[j] ?? 0) + ins,
        );
        if (i && j && x === b[j - 1] && y === a[i - 1])
          v = Math.min(v, (d[i - 1]?.[j - 1] ?? 0) + swap);
        (d[i + 1] ?? [])[j + 1] = v;
      }),
    );
    return d[a.length]?.[b.length] ?? 0;
  };
  const common = (a: string, b: string) => {
    let best = 0,
      end = 0;
    let p = Array<number>(b.length + 1).fill(0);
    [...a].forEach((x, i) => {
      const c = [0];
      [...b].forEach((y, j) => {
        const v = x === y ? (p[j] ?? 0) + 1 : 0;
        c.push(v);
        if (v > best) {
          best = v;
          end = i + 1;
        }
      });
      p = c;
    });
    return a.slice(end - best, end);
  };
  const times = (a: string, b: string) => {
    const d = [1, ...[...b].map(() => 0)];
    for (const x of a)
      for (let j = b.length; j > 0; j -= 1)
        if (x === b[j - 1]) d[j] = ((d[j] ?? 0) + (d[j - 1] ?? 0)) % M;
    return d[b.length] ?? 0;
  };
  const short = word("abc", { small: [2, 3], most: 12, say: "letters a, b and c" });
  const code = (c: string) => c.charCodeAt(0) - 96;
  return [
    mk(
      "lcs",
      "The Longest They Share",
      "medium",
      "Leave out letters of both texts, without changing the order, until they're equal. Return the largest possible length of what's left.",
      "int",
      len,
      "Equal last letters: both belong to it. Otherwise one of them can go.",
    ),
    mk(
      "lcs-delete",
      "Deletions Until They're Equal",
      "medium",
      "In a step you delete one letter from one of the texts. Return the fewest steps until they're equal.",
      "int",
      (a, b) => a.length + b.length - 2 * len(a, b),
      "Keep the longest they share.",
    ),
    mk(
      "super",
      "The Shortest That Holds Both",
      "hard",
      "Return the length of the shortest text from which you can get `a` as well as `b` by leaving out letters.",
      "int",
      (a, b) => a.length + b.length - len(a, b),
      "What they share is written only once.",
    ),
    mk(
      "piece",
      "The Longest Common Piece",
      "medium",
      "Return the length of the longest stretch of neighbouring letters that stands in both.",
      "int",
      (a, b) => common(a, b).length,
      "length(i, j): the common piece that **ends** at both places. A difference sets it to 0.",
    ),
    mk(
      "piece-text",
      "Show the Common Piece",
      "medium",
      "Return the longest stretch of neighbouring letters that stands in both; of several, the one that ends first in `a`.",
      "string",
      common,
      "Remember where the best one ends.",
    ),
    mk(
      "pieces",
      "Count the Common Pieces",
      "medium",
      "Return how many pairs of places (i in `a`, j in `b`) and lengths there are for which the stretches beginning there are equal.",
      "int",
      (a, b) => {
        let n = 0,
          p = Array<number>(b.length + 1).fill(0);
        for (const x of a) {
          const c = [0];
          [...b].forEach((y, j) => {
            const v = x === y ? (p[j] ?? 0) + 1 : 0;
            c.push(v);
            n += v;
          });
          p = c;
        }
        return n;
      },
      "The table of common pieces that end at (i, j): add everything up.",
    ),
    mk(
      "edit",
      "Change One Text Into the Other",
      "medium",
      "In a step you insert, delete or replace one letter. Return the fewest steps that turn `a` into `b`.",
      "int",
      (a, b) => edit(a, b, 1, 1, () => 1),
      "Three possibilities for the last step, and none if the last letters are equal.",
    ),
    mk(
      "edit-two",
      "Only Insert and Delete",
      "medium",
      "In a step you insert or delete one letter. Return the fewest steps that turn `a` into `b`.",
      "int",
      (a, b) => edit(a, b, 1, 1, () => 2),
      "A replacement counts two steps now.",
    ),
    mk(
      "edit-price",
      "Changes With a Price",
      "medium",
      "Inserting a letter costs 2, deleting one 1, replacing one 3. Return the smallest price to turn `a` into `b`.",
      "int",
      (a, b) => edit(a, b, 2, 1, () => 3),
      "The same table with three prices.",
    ),
    mk(
      "edit-swap",
      "Swapping Is Allowed",
      "hard",
      "In a step you insert, delete or replace one letter, or swap two neighbours; swapped letters aren't touched again. Return the fewest steps that turn `a` into `b`.",
      "int",
      (a, b) => edit(a, b, 1, 1, () => 1, 1),
      "A fourth possibility: the last two letters of both are the same, crosswise.",
    ),
    mk(
      "edit-far",
      "Replacing by Distance",
      "medium",
      "Inserting or deleting a letter costs 2. Replacing a letter costs how far apart the two are in the alphabet. Return the smallest price to turn `a` into `b`.",
      "int",
      (a, b) => edit(a, b, 2, 2, (x, y) => Math.abs(code(x) - code(y))),
      "Only the price for replacing depends on the letters.",
    ),
    mk(
      "delete-value",
      "The Cheapest Letters to Delete",
      "medium",
      "Deleting an `a` costs 1, a `b` 2, a `c` 3. Return the smallest price of deletions in both texts after which they're equal.",
      "int",
      (a, b) => {
        const d = [...a, ""].map(() => [...b, ""].map(() => 0));
        [...a].forEach((x, i) => {
          (d[i + 1] ?? [])[0] = (d[i]?.[0] ?? 0) + code(x);
        });
        [...b].forEach((y, j) => {
          (d[0] ?? [])[j + 1] = (d[0]?.[j] ?? 0) + code(y);
        });
        [...a].forEach((x, i) =>
          [...b].forEach((y, j) => {
            (d[i + 1] ?? [])[j + 1] =
              x === y
                ? (d[i]?.[j] ?? 0)
                : Math.min((d[i]?.[j + 1] ?? 0) + code(x), (d[i + 1]?.[j] ?? 0) + code(y));
          }),
        );
        return d[a.length]?.[b.length] ?? 0;
      },
      "Either the last letter of a goes, or that of b.",
    ),
    mk(
      "times",
      "In How Many Ways?",
      "hard",
      `Return in how many ways you can get \`b\` from \`a\` by leaving out letters${REST}.`,
      "int",
      times,
      "If the last letters are equal: use this one, or don't.",
      [word("abc", { small: [5, 9], most: 200, say: "letters a, b and c" }), short],
    ),
    mk(
      "window",
      "The Shortest Stretch With It Inside",
      "hard",
      "Return the length of the shortest stretch of neighbouring letters of `a` from which you can get `b` by leaving out letters, or -1.",
      "int",
      (a, b) => {
        let m = Infinity;
        for (let i = 0; i < a.length; i += 1) {
          let j = 0;
          for (let k = i; k < a.length; k += 1)
            if (a[k] === b[j] && ++j === b.length) {
              m = Math.min(m, k - i + 1);
              break;
            }
        }
        return m === Infinity ? -1 : m;
      },
      "For each place, remember where the latest start of a match so far is.",
      [word("abc", { small: [6, 10], most: 200, say: "letters a, b and c" }), short],
    ),
    mk(
      "pattern",
      "Dots and Stars",
      "hard",
      "In `b`, `.` stands for any single letter, and `*` for zero or more of the character right before it. Return true if `b` fits the **whole** of `a`.",
      "bool",
      (a, b) => {
        const go = (i: number, j: number): boolean => {
          if (j === b.length) return i === a.length;
          const one = i < a.length && (b[j] === "." || b[j] === a[i]);
          return b[j + 1] === "*" ? go(i, j + 2) || (one && go(i + 1, j)) : one && go(i + 1, j + 1);
        };
        return go(0, 0);
      },
      "With a star: skip both characters, or use one letter and stay.",
      [
        made("1 to 20 letters", (r) => r.pick(["aab", "abcc", "aaa", "bca", "abab", "b"]), [
          "a",
          "ab",
        ]),
        made(
          "1 to 20 characters that make a valid pattern",
          (r) => r.pick(["a*b", ".*", "a.c*", "c*a*b", "b.a", "a*", ".b*c", "ab*.b"]),
          [".", "a*"],
        ),
      ],
    ),
    mk(
      "weave",
      "How Alike Are They?",
      "medium",
      "Write both texts under each other; you may put gaps into either. Two equal letters bring 2, two different ones cost 1, a letter with a gap costs 1. Return the best score.",
      "int",
      (a, b) => {
        const d = [...a, ""].map((_, i) => [...b, ""].map((__, j) => -(i || j)));
        [...a].forEach((x, i) =>
          [...b].forEach((y, j) => {
            (d[i + 1] ?? [])[j + 1] = Math.max(
              (d[i]?.[j] ?? 0) + (x === y ? 2 : -1),
              (d[i]?.[j + 1] ?? 0) - 1,
              (d[i + 1]?.[j] ?? 0) - 1,
            );
          }),
        );
        return (d[a.length]?.[b.length] ?? 0) + 0;
      },
      "The same table as for changes, with a largest score.",
    ),
    problem<[string, string, string]>({
      slug: "dp-two-shuffle",
      title: "Shuffled Together",
      level: "medium",
      module: 3,
      tags: ["dynamic programming", "two texts"],
      text: "Return true if `c` is made by mixing `a` and `b`: all letters of both, each text in its own order.",
      name: "mixed",
      params: [
        ["a", "string", made("1 to 60 letters", (r) => r.pick(["ab", "aab", "abc"]), ["a"])],
        ["b", "string", made("1 to 60 letters", (r) => r.pick(["ac", "ba", "cb"]), ["b"])],
        [
          "c",
          "string",
          made(
            "1 to 120 letters",
            (r) =>
              r.pick([
                "aabc",
                "abac",
                "aabba",
                "abcba",
                "acbbc",
                "aaabc",
                "baab",
                "abacb",
                "cabbc",
              ]),
            ["ab", "ba"],
          ),
        ],
      ],
      returns: "bool",
      solve: (a, b, c) => {
        if (a.length + b.length !== c.length) return false;
        const go = (i: number, j: number): boolean =>
          i + j === c.length ||
          (a[i] === c[i + j] && i < a.length && go(i + 1, j)) ||
          (b[j] === c[i + j] && j < b.length && go(i, j + 1));
        return go(0, 0);
      },
      hints: [
        "The next letter of c comes from a or from b.",
        "How many letters of a and of b are used tells you where you are in c.",
        "Remember pairs (i, j) you've tried.",
      ],
      mistake: "Always taking the letter from a when both fit.",
      aim: "O(n × m)",
    }),
  ];
};

/* ------------------------------------------------------------------------------------------- One text, one list */

const stretches = (): Problem[] => {
  const s = word("abc", { small: [5, 8], most: 60, say: "letters a, b and c" });
  const pal = (t: string) => t === [...t].reverse().join("");
  const lps = (t: string) => {
    const r = [...t].reverse();
    let p = Array<number>(t.length + 1).fill(0);
    for (const x of t) {
      const c = [0];
      r.forEach((y, j) => c.push(x === y ? (p[j] ?? 0) + 1 : Math.max(p[j + 1] ?? 0, c[j] ?? 0)));
      p = c;
    }
    return p.at(-1) ?? 0;
  };
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (t: string) => JsonValue,
    h: string,
    gen: Gen<string> = s,
    returns: "int" | "bool" = "int",
  ) =>
    problem<[string]>({
      slug: `dp-text1-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["dynamic programming", "strings"],
      text,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Begin with the shortest texts, for which the answer is clear.",
        h,
        "Fill the table by length, or by where the text ends.",
      ],
      mistake: "Filling the table in an order in which needed values aren't there yet.",
      aim: "O(n²)",
    });
  const cut = (
    t: string,
    ok: (p: string) => boolean,
    pick: (...v: number[]) => number,
    val: (p: string) => number,
    none: number,
  ) => {
    const d = [0];
    for (let i = 1; i <= t.length; i += 1) {
      const o = span(0, i - 1)
        .filter((j) => d[j] !== none && ok(t.slice(j, i)))
        .map((j) => (d[j] ?? 0) + val(t.slice(j, i)));
      d.push(o.length ? pick(...o) : none);
    }
    return d[t.length] ?? none;
  };
  const ways = (t: string, ok: (p: string) => boolean) => {
    const d = [1];
    for (let i = 1; i <= t.length; i += 1)
      d.push(
        sum(
          span(0, i - 1)
            .filter((j) => ok(t.slice(j, i)))
            .map((j) => d[j] ?? 0),
        ) % M,
      );
    return d[t.length] ?? 0;
  };
  const num = made<string>(
    "1 to 60 digits",
    (r, large) => r.many(large ? 60 : r.int(3, 6), () => r.pick([..."1122367820"])).join(""),
    ["0", "10", "27"],
  );
  const list = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => number,
    h: string,
    gen: Gen<number[]> = ints(1, 9, { small: [3, 6], most: 40 }),
  ) =>
    problem<[number[]]>({
      slug: `dp-range-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["dynamic programming", "ranges"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns: "int",
      solve: run,
      hints: [
        "Which step comes **last**? It splits the list into two smaller questions.",
        h,
        "Fill the table by the length of the range.",
      ],
      mistake: "Thinking of the first step, after which the two parts still depend on each other.",
      aim: "O(n³) or O(n²)",
    });
  const memo = (f: (go: (i: number, j: number) => number, i: number, j: number) => number) => {
    const m = new Map<number, number>();
    const go = (i: number, j: number): number => {
      const k = i * 100 + j;
      const s0 = m.get(k);
      if (s0 !== undefined) return s0;
      const v = f(go, i, j);
      m.set(k, v);
      return v;
    };
    return go;
  };
  const pre = (l: number[]) => {
    const p = [0];
    l.forEach((v) => p.push((p.at(-1) ?? 0) + v));
    return (i: number, j: number) => (p[j + 1] ?? 0) - (p[i] ?? 0);
  };
  const DICT = ["tea", "te", "a", "pot", "eat", "at", "pan"];
  const dict = made<string>(
    "1 to 60 lowercase letters",
    (r, large) =>
      r.many(large ? 15 : r.int(2, 4), () => r.pick([...DICT, r.int(0, 3) ? "tea" : "x"])).join(""),
    ["tea", "xt"],
  );
  return [
    one(
      "lps",
      "The Longest Mirror Row",
      "medium",
      "Leave out letters, without changing the order, until the text reads the same backwards. Return the largest possible length.",
      lps,
      "Equal ends: both belong to it. Otherwise one of the two ends can go.",
    ),
    one(
      "insert",
      "Insert Until It's a Mirror",
      "medium",
      "Return the fewest letters you must insert, anywhere, so that `s` reads the same backwards.",
      (t) => t.length - lps(t),
      "Every letter outside the longest mirror row needs a partner.",
    ),
    one(
      "delete-k",
      "Almost a Mirror Row",
      "medium",
      "Return true if `s` reads the same backwards after at most two letters are deleted.",
      (t) => t.length - lps(t) <= 2,
      "The same count as for inserting.",
      made(
        "1 to 60 letters a, b and c",
        (r, large) => {
          const h = r.many(large ? 25 : r.int(2, 3), () => r.pick([..."abc"]));
          const l = [...h, ...[...h].reverse()];
          for (let i = r.int(0, 3); i > 0; i -= 1)
            l.splice(r.int(0, l.length), 0, r.pick([..."abc"]));
          return l.join("");
        },
        ["a", "abcd"],
      ),
      "bool",
    ),
    one(
      "count-rows",
      "Count the Mirror Rows",
      "hard",
      `Choose letters at any places, at least one, that read the same backwards. Return in how many ways that's possible${REST}. Different places count as different.`,
      (t) => {
        const go = memo((g, i, j) =>
          i > j
            ? 0
            : i === j
              ? 1
              : (((g(i + 1, j) + g(i, j - 1) + (t[i] === t[j] ? 1 : -g(i + 1, j - 1))) % M) + M) %
                M,
        );
        return go(0, t.length - 1);
      },
      "Count without the left end, without the right end, and take away what was counted twice.",
    ),
    one(
      "cuts",
      "Cut Into Mirror Pieces",
      "hard",
      "Cut `s` into pieces that each read the same backwards. Return the fewest cuts.",
      (t) => cut(t, pal, Math.min, () => 1, Infinity) - 1,
      "fewest(i): over all last pieces that are mirrors.",
    ),
    one(
      "ways-mirror",
      "How Many Ways to Cut?",
      "medium",
      `Return in how many ways \`s\` can be cut into pieces that each read the same backwards${REST}.`,
      (t) => ways(t, pal),
      "ways(i): the sum over all last pieces that are mirrors.",
    ),
    one(
      "best-mirror",
      "The Best Mirror Pieces",
      "medium",
      "Cut `s` into pieces that each read the same backwards. A piece of k letters is worth k². Return the largest total.",
      (t) => cut(t, pal, Math.max, (p) => p.length ** 2, -Infinity),
      "best(i): over all last pieces that are mirrors.",
    ),
    one(
      "decode",
      "How Many Messages?",
      "medium",
      `a is written as 1, b as 2, …, z as 26, all without gaps. Return how many messages the digits \`s\` can stand for${REST}.`,
      (t) => ways(t, (p) => p[0] !== "0" && p.length < 3 && Number(p) < 27),
      "The last letter took one digit or two.",
      num,
    ),
    one(
      "addresses",
      "Numbers up to 50",
      "medium",
      `Return in how many ways the digits \`s\` can be cut into numbers from 1 to 50 without a 0 in front${REST}.`,
      (t) => ways(t, (p) => p[0] !== "0" && p.length < 3 && Number(p) < 51),
      "The last number has one digit or two.",
      num,
    ),
    one(
      "words",
      "Made of Known Words?",
      "medium",
      `The known words are ${DICT.join(", ")}. Return true if \`s\` can be cut into known words.`,
      (t) => ways(t, (p) => DICT.includes(p)) > 0,
      "possible(i): some known word ends here, and everything before it is possible.",
      dict,
      "bool",
    ),
    one(
      "words-ways",
      "In How Many Ways Is It Readable?",
      "medium",
      `The known words are ${DICT.join(", ")}. Return in how many ways \`s\` can be cut into known words${REST}.`,
      (t) => ways(t, (p) => DICT.includes(p)),
      "ways(i): the sum over all known words that end here.",
      dict,
    ),
    one(
      "words-left",
      "The Fewest Letters Left Over",
      "medium",
      `The known words are ${DICT.join(", ")}. Cut pieces out of \`s\` that are known words and don't overlap. Return the fewest letters that are left over.`,
      (t) =>
        cut(
          t,
          (p) => DICT.includes(p) || p.length === 1,
          Math.min,
          (p) => (DICT.includes(p) ? 0 : 1),
          Infinity,
        ),
      "left(i): this letter is left over, or a known word ends here.",
      dict,
    ),
    one(
      "print",
      "The Strange Printer",
      "hard",
      "A printer prints equal letters in one go, and can print over what's there. Return the fewest goes to print `s`.",
      (t) => {
        const go = memo((g, i, j) => {
          if (i > j) return 0;
          let b = 1 + g(i + 1, j);
          for (let k = i + 1; k <= j; k += 1)
            if (t[k] === t[i]) b = Math.min(b, g(i, k - 1) + g(k + 1, j));
          return b;
        });
        return go(0, t.length - 1);
      },
      "The first letter's go can also print a later equal letter: split there.",
    ),
    one(
      "different",
      "How Many Different Rows?",
      "hard",
      `Leave out letters, without changing the order. Return how many **different** texts you can get, the empty one left out${REST}.`,
      (t) => {
        const last = new Map<string, number>();
        let n = 1;
        for (const c of t) {
          const o = n;
          n = (((2 * n - (last.get(c) ?? 0)) % M) + M) % M;
          last.set(c, o);
        }
        return (n - 1 + M) % M;
      },
      "Each new letter doubles the count, minus what the same letter gave the last time.",
    ),
    list(
      "matrix",
      "The Order of Multiplying",
      "hard",
      "Matrix i has `nums[i]` rows and `nums[i + 1]` columns. Multiplying a × b by b × c costs a · b · c. Return the smallest cost to multiply all in their order.",
      (l) => {
        const go = memo((g, i, j) =>
          j - i < 2
            ? 0
            : Math.min(
                ...span(i + 1, j - 1).map(
                  (k) => g(i, k) + g(k, j) + (l[i] ?? 0) * (l[k] ?? 0) * (l[j] ?? 0),
                ),
              ),
        );
        return go(0, l.length - 1);
      },
      "The last multiplication joins two blocks. Try every border.",
      ints(1, 9, { least: 2, small: [4, 6], most: 40 }),
    ),
    list(
      "balloons",
      "Burst the Balloons",
      "hard",
      "When balloon i bursts you get its number times those of its two neighbours at that moment (1 where there is none). Return the most you can get by bursting all.",
      (l) => {
        const a = [1, ...l, 1];
        const go = memo((g, i, j) =>
          j - i < 2
            ? 0
            : Math.max(
                ...span(i + 1, j - 1).map(
                  (k) => g(i, k) + g(k, j) + (a[i] ?? 0) * (a[k] ?? 0) * (a[j] ?? 0),
                ),
              ),
        );
        return go(0, a.length - 1);
      },
      "Which balloon bursts last in a range? Its neighbours are then the borders.",
    ),
    list(
      "merge",
      "Merge Neighbouring Heaps",
      "hard",
      "You may merge two neighbouring heaps; that costs their sum. Return the smallest cost to get one heap.",
      (l) => {
        const s0 = pre(l);
        const go = memo((g, i, j) =>
          i === j ? 0 : s0(i, j) + Math.min(...span(i, j - 1).map((k) => g(i, k) + g(k + 1, j))),
        );
        return go(0, l.length - 1);
      },
      "The last merge costs the sum of everything. Try every border before it.",
    ),
    list(
      "game",
      "First or Last?",
      "medium",
      "Two players take the first or the last number by turns; both play as well as possible. Return the first player's sum minus the second one's.",
      (l) => {
        const go = memo((g, i, j) =>
          i === j ? (l[i] ?? 0) : Math.max((l[i] ?? 0) - g(i + 1, j), (l[j] ?? 0) - g(i, j - 1)),
        );
        return go(0, l.length - 1);
      },
      "lead(i, j) is what the player whose turn it is wins by: my number minus the other's lead on the rest.",
      ints(1, 20, { small: [4, 7], most: 40 }),
    ),
    list(
      "game-left",
      "Take the First Few",
      "medium",
      "Two players take 1, 2 or 3 numbers from the front by turns; both play as well as possible. Return the first player's sum minus the second one's.",
      (l) => {
        const d: number[] = Array<number>(l.length + 3).fill(0);
        for (let i = l.length - 1; i >= 0; i -= 1)
          d[i] = Math.max(
            ...[1, 2, 3]
              .filter((k) => i + k <= l.length)
              .map((k) => sum(l.slice(i, i + k)) - (d[i + k] ?? 0)),
          );
        return d[0] ?? 0;
      },
      "lead(i): what the player whose turn it is wins by, from place i on. Go from the back.",
      ints(-9, 20, { small: [4, 7], most: 40 }),
    ),
    list(
      "game-stones",
      "What's Left Counts",
      "hard",
      "Two players remove the first or the last number by turns and score the sum of what's **left**; both play as well as possible. Return the first player's score minus the second one's.",
      (l) => {
        const s0 = pre(l);
        const go = memo((g, i, j) =>
          i >= j ? 0 : Math.max(s0(i + 1, j) - g(i + 1, j), s0(i, j - 1) - g(i, j - 1)),
        );
        return go(0, l.length - 1);
      },
      "Running sums give what's left; then it's the same game.",
    ),
    list(
      "fold",
      "Triangles in a Polygon",
      "medium",
      "The corners of a polygon have the numbers `nums`, in order. Cut it into triangles; a triangle is worth the product of its corners. Return the smallest total.",
      (l) => {
        const go = memo((g, i, j) =>
          j - i < 2
            ? 0
            : Math.min(
                ...span(i + 1, j - 1).map(
                  (k) => g(i, k) + g(k, j) + (l[i] ?? 0) * (l[k] ?? 0) * (l[j] ?? 0),
                ),
              ),
        );
        return go(0, l.length - 1);
      },
      "The side from the first to the last corner belongs to one triangle. Which corner is its third?",
      ints(1, 9, { least: 3, small: [4, 6], most: 40 }),
    ),
    list(
      "tree",
      "The Best Search Tree",
      "hard",
      "Key i is looked up `nums[i]` times. In a search tree with the keys 0, 1, 2 and so on, a lookup costs the key's level; the root is on level 1. Return the smallest total cost.",
      (l) => {
        const s0 = pre(l);
        const go = memo((g, i, j) =>
          i > j ? 0 : s0(i, j) + Math.min(...span(i, j).map((k) => g(i, k - 1) + g(k + 1, j))),
        );
        return go(0, l.length - 1);
      },
      "Choose the root of a range: everything in it moves one level down.",
    ),
    list(
      "remove",
      "Remove Equal Boxes",
      "hard",
      "In a step you remove a stretch of k neighbouring equal numbers and get k² points; the rest moves together. Return the most points.",
      (l) => {
        const m = new Map<string, number>();
        const go = (i: number, j: number, k: number): number => {
          if (i > j) return 0;
          const key = `${i},${j},${k}`;
          const s0 = m.get(key);
          if (s0 !== undefined) return s0;
          let b = (k + 1) ** 2 + go(i + 1, j, 0);
          for (let x = i + 1; x <= j; x += 1)
            if (l[x] === l[i]) b = Math.max(b, go(i + 1, x - 1, 0) + go(x, j, k + 1));
          m.set(key, b);
          return b;
        };
        return go(0, l.length - 1, 0);
      },
      "Let the state carry how many equal ones are already waiting at the left end.",
      ints(1, 3, { small: [5, 8], most: 20 }),
    ),
  ];
};

/* ------------------------------------------------------------------------------------------ Tiles and sums */

const tiles = (): Problem[] => {
  const n1 = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (n: number) => number,
    h: string,
    gen = whole(1, 12, 1000),
  ) =>
    problem<[number]>({
      slug: `dp-num-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["dynamic programming", "counting"],
      text,
      name: "solve",
      params: [["n", "int", gen]],
      returns: "int",
      solve: run,
      hints: ["Work out n = 1 to 5 by hand.", h, "Fill a list from small to large."],
      mistake: "Starting with the wrong value for 0.",
      aim: "O(n), or O(n√n) for sums",
    });
  const rec = (start: number[], f: (d: number[], i: number) => number) => (n: number) => {
    const d = [...start];
    for (let i = d.length; i <= n; i += 1) d.push(((f(d, i) % M) + M) % M);
    return d[n] ?? 0;
  };
  const b = (d: number[], i: number, k: number) => d[i - k] ?? 0;
  const POWERS: [string, string, (k: number) => number][] = [
    ["squares", "square numbers (1, 4, 9 and so on)", (k) => k * k],
    ["cubes", "cubes (1, 8, 27 and so on)", (k) => k ** 3],
    ["triangles", "triangle numbers (1, 3, 6, 10 and so on)", (k) => (k * (k + 1)) / 2],
    [
      "fibonacci",
      "Fibonacci numbers (1, 2, 3, 5, 8 and so on)",
      (k) => {
        let x = 1,
          y = 2;
        for (let i = 1; i < k; i += 1) [x, y] = [y, x + y];
        return x;
      },
    ],
    [
      "primes",
      "primes (2, 3, 5 and so on)",
      (k) => {
        let v = 1;
        for (let c = 0; c < k;) if (isPrime((v += 1))) c += 1;
        return v;
      },
    ],
    ["doubles", "powers of two (1, 2, 4 and so on)", (k) => 2 ** (k - 1)],
  ];
  const parts = (n: number, f: (k: number) => number) => {
    const l: number[] = [];
    for (let k = 1; f(k) <= n; k += 1) l.push(f(k));
    return l;
  };
  return [
    n1(
      "domino",
      "Lay Dominoes",
      "easy",
      `A floor is 2 × \`n\`. Return in how many ways dominoes of 2 × 1 cover it${REST}.`,
      rec([1, 1], (d, i) => b(d, i, 1) + b(d, i, 2)),
      "The last piece stands upright, or two lie on top of each other.",
    ),
    n1(
      "domino-square",
      "Dominoes and Squares",
      "medium",
      `A floor is 2 × \`n\`. Return in how many ways dominoes of 2 × 1 and squares of 2 × 2 cover it${REST}.`,
      rec([1, 1], (d, i) => b(d, i, 1) + 2 * b(d, i, 2)),
      "The last two columns: two lying dominoes, or a square.",
    ),
    n1(
      "tromino",
      "Dominoes and Corners",
      "medium",
      `A floor is 2 × \`n\`. Return in how many ways dominoes of 2 × 1 and corners of three cells cover it${REST}.`,
      rec([1, 1, 2], (d, i) => 2 * b(d, i, 1) + b(d, i, 3)),
      "Work out f(4) and f(5): f(n) = 2 f(n - 1) + f(n - 3).",
    ),
    n1(
      "three-wide",
      "A Floor of Width 3",
      "hard",
      `A floor is 3 × \`n\`. Return in how many ways dominoes of 2 × 1 cover it${REST}.`,
      rec([1, 0, 3], (d, i) => (i % 2 ? 0 : 4 * b(d, i, 2) - b(d, i, 4))),
      "Only even n work. Think of floors with one corner missing as a second state.",
    ),
    n1(
      "one-three",
      "Bars of 1 and 3",
      "easy",
      `A strip is 1 × \`n\`. Return in how many ways pieces of length 1 and 3 cover it${REST}.`,
      rec([1, 1, 1], (d, i) => b(d, i, 1) + b(d, i, 3)),
      "The last piece has length 1 or 3.",
    ),
    n1(
      "colours",
      "Coloured Bars",
      "medium",
      `A strip is 1 × \`n\`. There are pieces of length 1 in red and blue, and of length 2 in green. Return in how many ways they cover it${REST}.`,
      rec([1, 2], (d, i) => 2 * b(d, i, 1) + b(d, i, 2)),
      "Two colours for a last piece of length 1.",
    ),
    n1(
      "pairs",
      "Who Goes With Whom?",
      "medium",
      `\`n\` friends go to a party, each alone or in a pair. Return in how many ways that's possible${REST}.`,
      rec([1, 1], (d, i) => b(d, i, 1) + (i - 1) * b(d, i, 2)),
      "The last friend goes alone, or with one of n - 1 others.",
    ),
    n1(
      "wrong",
      "Nobody Gets His Own",
      "hard",
      `\`n\` letters go into \`n\` envelopes so that none is in the right one. Return in how many ways that's possible${REST}.`,
      rec([1, 0], (d, i) => (i - 1) * (b(d, i, 1) + b(d, i, 2))),
      "Letter n goes into envelope k. Does letter k go into envelope n, or not?",
    ),
    n1(
      "fence",
      "Paint a Fence With Three Colours",
      "medium",
      `A fence has \`n\` posts and there are three colours. No three posts in a row may have the same colour. Return the number of ways${REST}.`,
      rec([0, 3, 9], (d, i) => 2 * (b(d, i, 1) + b(d, i, 2))),
      "The last post differs from the one before, or equals it and those two differ from the third.",
    ),
    n1(
      "one-keys",
      "Copy and Paste",
      "medium",
      "A page holds one letter. You can copy all that's there, or paste what was copied last. Return the fewest steps to have exactly `n` letters.",
      (n) => {
        let v = n,
          s = 0;
        for (let d = 2; v > 1; d += 1)
          while (v % d === 0) {
            s += d;
            v /= d;
          }
        return s;
      },
      "To get from d to n letters by pasting costs n / d steps. Which divisors help?",
    ),
    n1(
      "to-one",
      "Down to One",
      "medium",
      "Take 1 away, halve an even number, or divide a multiple of 3 by 3. Return the fewest steps from `n` to 1.",
      (n) => {
        const d = [0, 0];
        for (let i = 2; i <= n; i += 1)
          d.push(
            1 +
              Math.min(
                d[i - 1] ?? 0,
                i % 2 ? Infinity : (d[i / 2] ?? 0),
                i % 3 ? Infinity : (d[i / 3] ?? 0),
              ),
          );
        return d[n] ?? 0;
      },
      "steps(n) is 1 plus the smallest of up to three.",
      whole(1, 40, 5000),
    ),
    n1(
      "divisor-game",
      "Who Takes the Last Divisor?",
      "easy",
      "A number `n` is on the board. By turns, a player chooses a divisor x of it with 0 < x < n and replaces n by n - x. Who can't move loses. Return 1 if the first player can force a win, otherwise 0.",
      (n) => (n % 2 ? 0 : 1),
      "Work out the first ten. What do the winning numbers have in common?",
    ),
    n1(
      "stones",
      "Take 1, 3 or 4",
      "medium",
      "There are `n` stones. By turns, a player takes 1, 3 or 4. Who takes the last one wins. Return 1 if the first player can force a win, otherwise 0.",
      (n) => {
        const w = [false];
        for (let i = 1; i <= n; i += 1) w.push([1, 3, 4].some((k) => i >= k && !w[i - k]));
        return w[n] ? 1 : 0;
      },
      "A number is winning if some move leads to a losing one.",
    ),
    n1(
      "stones-square",
      "Take a Square Number",
      "medium",
      "There are `n` stones. By turns, a player takes a square number of them. Who takes the last one wins. Return 1 if the first player can force a win, otherwise 0.",
      (n) => {
        const w = [false];
        for (let i = 1; i <= n; i += 1) w.push(parts(i, (k) => k * k).some((k) => !w[i - k]));
        return w[n] ? 1 : 0;
      },
      "A number is winning if some move leads to a losing one.",
    ),
    ...POWERS.flatMap(([id, text, f]) => [
      n1(
        `few-${id}`,
        `The Fewest ${id.replace(/^./, (c) => c.toUpperCase())}`,
        "medium",
        `Return the fewest ${text} that add up to \`n\`. A number may be used again. If it can't be done, return -1.`,
        (n) => {
          const l = parts(n, f);
          const d = [0];
          for (let i = 1; i <= n; i += 1)
            d.push(1 + Math.min(...l.map((k) => d[i - k] ?? Infinity)));
          const v = d[n] ?? Infinity;
          return v === Infinity ? -1 : v;
        },
        "fewest(n) is 1 plus the smallest fewest(n - part).",
        whole(1, 60, 1000),
      ),
      n1(
        `ways-${id}`,
        `Sums of ${id.replace(/^./, (c) => c.toUpperCase())}`,
        "medium",
        `Return in how many ways \`n\` can be written as a sum of ${text}${REST}. A number may be used again, and the order doesn't matter.`,
        (n) => {
          const d = [1, ...Array<number>(n).fill(0)];
          for (const k of parts(n, f))
            for (let i = k; i <= n; i += 1) d[i] = ((d[i] ?? 0) + (d[i - k] ?? 0)) % M;
          return d[n] ?? 0;
        },
        "One part after the other: then no sum is counted in two orders.",
        whole(1, 60, 1000),
      ),
      n1(
        `once-${id}`,
        `Different ${id.replace(/^./, (c) => c.toUpperCase())}`,
        "medium",
        `Return in how many ways \`n\` can be written as a sum of **different** ${text}${REST}. The order doesn't matter.`,
        (n) => {
          const d = [1, ...Array<number>(n).fill(0)];
          for (const k of new Set(parts(n, f)))
            for (let i = n; i >= k; i -= 1) d[i] = ((d[i] ?? 0) + (d[i - k] ?? 0)) % M;
          return d[n] ?? 0;
        },
        "Go through the amounts from large to small, so that a part is used once.",
        whole(1, 90, 1000),
      ),
    ]).filter((p) => p.slug !== "dp-num-once-doubles"), // there's always exactly one way
  ];
};

export const DP: Family[] = [
  family("dsa_dp", "Stairs and steps", stairs),
  family("dsa_dp", "Tiles and sums", tiles),
  family("dsa_dp", "Choosing along a list", choosing),
  family("dsa_dp", "Tables on a grid", grids),
  family("dsa_dp", "Bags, coins and sums", bags),
  family("dsa_dp", "Rows by a rule", rows),
  family("dsa_dp", "Counting texts", counting),
  family("dsa_dp", "Two texts", twoTexts),
  family("dsa_dp", "One text, one range", stretches),
  family("dsa_dp", "Numbers by their digits", digitRules),
];
