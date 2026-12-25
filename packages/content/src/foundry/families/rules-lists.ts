import type { Difficulty, JsonValue } from "@witness/shared";
import {
  digits,
  family,
  gcd,
  harder,
  ints,
  problem,
  ruled,
  RULES,
  sum,
  title,
  whole,
  type Family,
  type Problem,
  type Rule,
} from "../kit.js";

/** Problems on lists in which one rule about a number decides: which are even, prime, a square. */

const cap = (text: string) => title(text).replace(/^./, (c) => c.toUpperCase());
const pick = (...ids: string[]): Rule[] => RULES.filter((rule) => ids.includes(rule.id));
const COMMON = pick(
  "even",
  "odd",
  "three",
  "prime",
  "square",
  "palindrome",
  "ends-seven",
  "digit-sum-even",
  "power-two",
  "semi",
  "two-digit",
  "harshad",
);
const stretches = (l: number[]) =>
  l.flatMap((_, i) => l.slice(i).map((_, d) => l.slice(i, i + d + 1)));
const count = (l: number[], r: Rule) => l.filter(r.test).length;

/* ----------------------------------------------------------------------------- A rule and a place */

type Where = {
  id: string;
  name: string;
  text: string;
  ok: (l: number[], i: number) => boolean;
  level: Difficulty;
  hint: string;
};
const at = (l: number[], i: number) => l[i] ?? 0;
const WHERE: Where[] = [
  {
    id: "even-place",
    name: "at Even Places",
    text: "stand at an even index",
    ok: (_, i) => i % 2 === 0,
    level: "easy",
    hint: "Step by 2, or ask the index for its remainder.",
  },
  {
    id: "after-larger",
    name: "After a Larger One",
    text: "come right after a larger number",
    ok: (l, i) => i > 0 && at(l, i - 1) > at(l, i),
    level: "easy",
    hint: "Start at index 1: the first number has nothing before it.",
  },
  {
    id: "above-average",
    name: "Above the Average",
    text: "are greater than the average of the whole list",
    ok: (l, i) => at(l, i) * l.length > sum(l),
    level: "easy",
    hint: "Compare v × n with the sum, so that no division is needed.",
  },
  {
    id: "single",
    name: "Without a Copy",
    text: "stand only once in the list",
    ok: (l, i) => l.indexOf(at(l, i)) === l.lastIndexOf(at(l, i)),
    level: "medium",
    hint: "Count all values first.",
  },
  {
    id: "first-time",
    name: "Seen for the First Time",
    text: "stand there for the first time, counted from the left",
    ok: (l, i) => l.indexOf(at(l, i)) === i,
    level: "easy",
    hint: "Keep a set of what you've seen.",
  },
  {
    id: "before-max",
    name: "Before the Largest",
    text: "stand before the first place of the largest number",
    ok: (l, i) => i < l.indexOf(Math.max(...l)),
    level: "easy",
    hint: "Find the place of the largest number first.",
  },
  {
    id: "record",
    name: "That Set a Record",
    text: "are greater than every number before them",
    ok: (l, i) => l.slice(0, i).every((v) => v < at(l, i)),
    level: "easy",
    hint: "Remember the largest so far.",
  },
  {
    id: "between",
    name: "Between Two Smaller Ones",
    text: "have a smaller number right before and right after them",
    ok: (l, i) => i > 0 && i < l.length - 1 && at(l, i - 1) < at(l, i) && at(l, i + 1) < at(l, i),
    level: "easy",
    hint: "The first and the last number never count.",
  },
  {
    id: "beside",
    name: "Beside One of Their Kind",
    text: "have a neighbour of the same kind",
    ok: () => false,
    level: "medium",
    hint: "Test the number before and the number after with the same rule.",
  },
];
const HOW: {
  id: string;
  name: (r: string, w: string) => string;
  text: string;
  returns: "int" | "int[]";
  run: (vals: number[], places: number[]) => JsonValue;
  hint: string;
}[] = [
  {
    id: "count",
    name: (r, w) => `Count ${r} Numbers ${w}`,
    text: "Return how many there are.",
    returns: "int",
    run: (v) => v.length,
    hint: "Join both conditions with “and”, and count.",
  },
  {
    id: "sum",
    name: (r, w) => `Add Up ${r} Numbers ${w}`,
    text: "Return their sum, or 0 if there are none.",
    returns: "int",
    run: (v) => sum(v),
    hint: "Join both conditions with “and”, and add.",
  },
  {
    id: "places",
    name: (r, w) => `Places of ${r} Numbers ${w}`,
    text: "Return their indexes from left to right.",
    returns: "int[]",
    run: (_, p) => p,
    hint: "Join both conditions with “and”, and collect the index.",
  },
];
const placed = (): Problem[] =>
  COMMON.flatMap((rule) =>
    WHERE.filter((w) => !(w.id === "between" && rule.id === "odd")).flatMap((where) =>
      HOW.map((how) => {
        const beside = where.id === "beside";
        const fits = (l: number[], i: number) =>
          beside
            ? (i > 0 && rule.test(at(l, i - 1))) || (i < l.length - 1 && rule.test(at(l, i + 1)))
            : where.ok(l, i);
        return problem<[number[]]>({
          slug: `arr-where-${rule.id}-${where.id}-${how.id}`,
          title: how.name(cap(rule.adj), where.name),
          level: harder(where.level, rule.level === "hard" ? "medium" : rule.level),
          module: 1,
          tags: ["arrays", rule.tag],
          text: `Look at the numbers in \`nums\` for which two things hold: they ${rule.that}, and they ${where.text}. ${how.text}`,
          name: "solve",
          params: [["nums", "int[]", ruled(rule, 1, 60, { small: [7, 11] })]],
          returns: how.returns,
          solve: (l) => {
            const p = l.flatMap((v, i) => (rule.test(v) && fits(l, i) ? [i] : []));
            return how.run(
              p.map((i) => at(l, i)),
              p,
            );
          },
          hints: [rule.hint, where.hint, how.hint],
          mistake: "Testing only one of the two conditions.",
          aim: "O(n)",
        });
      }),
    ),
  );

/* -------------------------------------------------------------------------------- Moving only some of them */

const some = (): Problem[] => {
  const acts: {
    id: string;
    name: string;
    text: string;
    run: (v: number[]) => number[];
    hint: string;
    level: Difficulty;
    course: "arrays" | "search";
  }[] = [
    {
      id: "reverse",
      name: "Reverse Only the",
      text: "turn their order round",
      run: (v) => [...v].reverse(),
      hint: "One index from each end; both stop at numbers that fit.",
      level: "medium",
      course: "arrays",
    },
    {
      id: "rotate",
      name: "Pass On the",
      text: "move each to the place of the next one of them, and the last to the place of the first",
      run: (v) => (v.length ? [v.at(-1) ?? 0, ...v.slice(0, -1)] : v),
      hint: "Collect them, turn the list by one, and put them back.",
      level: "medium",
      course: "arrays",
    },
    {
      id: "running",
      name: "Running Sums of the",
      text: "replace each by the sum of those up to it, itself included",
      run: (v) => {
        let s = 0;
        return v.map((x) => (s += x));
      },
      hint: "One running total that only grows when a number fits.",
      level: "easy",
      course: "arrays",
    },
    {
      id: "sort",
      name: "Sort Only the",
      text: "put them in ascending order",
      run: (v) => [...v].sort((a, b) => a - b),
      hint: "Collect them, sort them, and put them back into the places they came from.",
      level: "medium",
      course: "search",
    },
    {
      id: "sort-down",
      name: "Sort Downwards Only the",
      text: "put them in descending order",
      run: (v) => [...v].sort((a, b) => b - a),
      hint: "Collect them, sort them, and put them back into the places they came from.",
      level: "medium",
      course: "search",
    },
  ];
  return acts.flatMap((act) =>
    COMMON.map((rule) =>
      problem<[number[]]>({
        slug: `${act.course === "search" ? "sort" : "arr"}-some-${act.id}-${rule.id}`,
        title: `${act.name} ${cap(rule.adj)} Numbers`,
        level: harder(act.level, rule.level === "hard" ? "medium" : rule.level),
        module: 2,
        tags: [act.course === "search" ? "sorting" : "arrays", rule.tag],
        text: `Take only the numbers of \`nums\` that ${rule.that}, and ${act.text}. All others stay where they are. Return the new list.`,
        name: "change",
        params: [["nums", "int[]", ruled(rule, 1, 60, { small: [6, 10] })]],
        returns: "int[]",
        solve: (l) => {
          const v = act.run(l.filter(rule.test));
          return l.map((x) => (rule.test(x) ? (v.shift() ?? 0) : x));
        },
        hints: [
          rule.hint,
          act.hint,
          "The number of those that fit doesn't change, so every place is filled again.",
        ],
        mistake: "Moving the others as well.",
        aim: act.course === "search" ? "O(n log n)" : "O(n)",
      }),
    ),
  );
};
const soFar = (): Problem[] =>
  COMMON.flatMap((rule) =>
    (
      [
        [
          "count-so-far",
          `${cap(rule.adj)} Numbers So Far`,
          `Return for each place how many numbers up to it, itself included, ${rule.that}.`,
          (l: number[], i: number) => count(l.slice(0, i + 1), rule),
          "Carry one counter along.",
        ],
        [
          "last-so-far",
          `The Last ${cap(rule.adj)} Number So Far`,
          `Return for each place the last number up to it, itself included, of this kind: numbers that ${rule.that}. Where there is none yet, write 0.`,
          (l: number[], i: number) =>
            l
              .slice(0, i + 1)
              .filter(rule.test)
              .at(-1) ?? 0,
          "Carry the last match along.",
        ],
        [
          "to-next",
          `How Far to the Next ${cap(rule.adj)} Number?`,
          `Return for each place how many steps to the right the nearest number of this kind stands: numbers that ${rule.that}. A number that fits itself has 0 steps; write -1 where none follows.`,
          (l: number[], i: number) => l.slice(i).findIndex(rule.test),
          "Walk from the right and count the steps since the last match.",
        ],
      ] as [string, string, string, (l: number[], i: number) => number, string][]
    ).map(([id, name, text, run, hint]) =>
      problem<[number[]]>({
        slug: `arr-far-${id}-${rule.id}`,
        title: name,
        level: harder("easy", rule.level === "hard" ? "medium" : rule.level),
        module: 2,
        tags: ["arrays", "prefix"],
        text,
        name: "solve",
        params: [["nums", "int[]", ruled(rule, 1, 60, { small: [6, 9] })]],
        returns: "int[]",
        solve: (l) => l.map((_, i) => run(l, i)),
        hints: [rule.hint, hint, "One walk is enough: what does the neighbour's answer tell you?"],
        mistake: "Starting to count again at every place.",
        aim: "O(n)",
      }),
    ),
  );

/* -------------------------------------------------------------------------------- Stretches and windows by rule */

const WIN = pick(
  "even",
  "three",
  "prime",
  "square",
  "palindrome",
  "ends-seven",
  "digit-sum-even",
  "power-two",
  "two-digit",
  "harshad",
);
const windows = (): Problem[] =>
  WIN.flatMap((rule) => {
    const g = ruled(rule, 1, 60, { small: [6, 10], most: 110 });
    const adj = cap(rule.adj);
    const level = harder("medium", rule.level === "hard" ? "medium" : rule.level);
    const mk = (
      id: string,
      name: string,
      text: string,
      run: (w: number[][], k: number) => number,
      hints: [string, string],
      mark = "sliding window",
    ) =>
      problem<[number[], number]>({
        slug: `win-rule-${rule.id}-${id}`,
        title: name,
        level,
        module: 2,
        tags: [mark, rule.tag],
        text: `A stretch is one or more neighbours in \`nums\`. Call a number special when it's one of the numbers that ${rule.that}. ${text}`,
        name: "solve",
        params: [
          ["nums", "int[]", g],
          ["k", "int", whole(1, 3, 20)],
        ],
        returns: "int",
        solve: (l, k) => run(stretches(l), k),
        hints: [rule.hint, ...hints],
        mistake: "Testing the rule again for every stretch, in place of marking each number once.",
        aim: "O(n)",
      });
    const c = (w: number[]) => count(w, rule);
    const len = (w: number[][]) => Math.max(0, ...w.map((x) => x.length));
    const short = (w: number[][]) => (w.length ? Math.min(...w.map((x) => x.length)) : 0);
    return [
      mk(
        "most-longest",
        `Longest Stretch, at Most K ${adj} Numbers`,
        "Return the length of the longest stretch with at most `k` special numbers, or 0.",
        (w, k) => len(w.filter((x) => c(x) <= k)),
        [
          "A window: the right end moves on, the left one follows while there are too many.",
          "Only the count of special numbers matters.",
        ],
      ),
      mk(
        "most-count",
        `Stretches With at Most K ${adj} Numbers`,
        "Return how many stretches have at most `k` special numbers.",
        (w, k) => w.filter((x) => c(x) <= k).length,
        [
          "When the window keeps the rule, every start inside it works too.",
          "Add the window's length for each right end.",
        ],
      ),
      mk(
        "least-shortest",
        `Shortest Stretch With K ${adj} Numbers`,
        "Return the length of the shortest stretch with at least `k` special numbers, or 0 if there is none.",
        (w, k) => short(w.filter((x) => c(x) >= k)),
        [
          "Note where the special numbers stand.",
          "The best stretch goes from one of them to the k-th from there.",
        ],
      ),
      mk(
        "least-count",
        `Stretches With at Least K ${adj} Numbers`,
        "Return how many stretches have at least `k` special numbers.",
        (w, k) => w.filter((x) => c(x) >= k).length,
        [
          "All stretches minus those with fewer than k.",
          "Or: for each right end, how many starts reach back far enough?",
        ],
      ),
      mk(
        "exact-count",
        `Stretches With Exactly K ${adj} Numbers`,
        "Return how many stretches have exactly `k` special numbers.",
        (w, k) => w.filter((x) => c(x) === k).length,
        [
          "At most k, minus at most k - 1.",
          "Or running counts in a map: how often was it k fewer?",
        ],
        "prefix sums",
      ),
      mk(
        "others-longest",
        `Longest Run of ${adj} Numbers With K Exceptions`,
        "Return the length of the longest stretch in which at most `k` numbers are **not** special.",
        (w, k) => len(w.filter((x) => x.length - c(x) <= k)),
        [
          "Count the exceptions in the window.",
          "When there are too many, the left end moves until one has left.",
        ],
      ),
      mk(
        "richest",
        `Richest Stretch, at Most K ${adj} Numbers`,
        "Return the largest sum of a stretch with at most `k` special numbers, or 0 if there is none.",
        (w, k) => Math.max(0, ...w.filter((x) => c(x) <= k).map(sum)),
        [
          "All numbers are positive, so a longer window is always richer.",
          "Keep the window's sum and its count of special numbers.",
        ],
      ),
      mk(
        "fixed-most",
        `K + 2 in a Row With the Most ${adj} Numbers`,
        "Look at every stretch of exactly `k + 2` numbers (or at the whole list, if it's shorter). Return the largest count of special numbers in one of them.",
        (w, k) => {
          const full = len(w);
          return Math.max(...w.filter((x) => x.length === Math.min(k + 2, full)).map(c));
        },
        [
          "The window has a fixed size: one number comes in, one goes out.",
          "Change the count for these two only.",
        ],
        "fixed size",
      ),
      problem<[number[]]>({
        slug: `hash-rule-${rule.id}-balance`,
        title: `As Many ${adj} Numbers as Others`,
        level,
        module: 3,
        tags: ["prefix sums", "hash map", rule.tag],
        text: `Call a number special when it's one of the numbers that ${rule.that}. Return the length of the longest stretch of neighbours in \`nums\` with as many special numbers as others, or 0.`,
        name: "solve",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: (l) => len(stretches(l).filter((x) => 2 * c(x) === x.length)),
        hints: [
          rule.hint,
          "Count +1 for a special number and -1 for another one: you look for the sum 0.",
          "The same running sum twice: everything between adds up to 0. Remember its first place.",
        ],
        mistake: "Forgetting a stretch that begins at index 0.",
        aim: "O(n)",
      }),
      problem<[number[]]>({
        slug: `hash-rule-${rule.id}-more`,
        title: `More ${adj} Numbers Than Others`,
        level: "hard",
        module: 3,
        tags: ["prefix sums", rule.tag],
        text: `Call a number special when it's one of the numbers that ${rule.that}. Return how many stretches of neighbours in \`nums\` have **more** special numbers than others.`,
        name: "solve",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: (l) => stretches(l).filter((x) => 2 * c(x) > x.length).length,
        hints: [
          rule.hint,
          "Count +1 for a special number and -1 for another one: you look for sums above 0.",
          "For each running sum: how many earlier ones are smaller? It changes by one each time, so counting is easy.",
        ],
        mistake: "Counting only stretches that begin at index 0.",
        aim: "O(n), or O(n log n)",
      }),
      problem<[number[]]>({
        slug: `arr-rule-${rule.id}-inside`,
        title: `Best Stretch of Only ${adj} Numbers`,
        level,
        module: 3,
        tags: ["arrays", "runs"],
        text: `Return the largest sum of a stretch of neighbours in \`nums\` that all ${rule.that}, or 0 if there is none.`,
        name: "solve",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: (l) =>
          Math.max(
            0,
            ...stretches(l)
              .filter((x) => c(x) === x.length)
              .map(sum),
          ),
        hints: [
          rule.hint,
          "All numbers are positive: take whole runs.",
          "Set the sum back to 0 at every number that doesn't fit.",
        ],
        mistake: "Losing the last run.",
        aim: "O(n)",
      }),
      problem<[number[]]>({
        slug: `arr-rule-${rule.id}-without`,
        title: `Best Stretch Without ${adj} Numbers`,
        level,
        module: 3,
        tags: ["arrays", "runs"],
        text: `Return the largest sum of a stretch of neighbours in \`nums\` that holds none of the numbers that ${rule.that}, or 0 if there is none.`,
        name: "solve",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: (l) =>
          Math.max(
            0,
            ...stretches(l)
              .filter((x) => c(x) === 0)
              .map(sum),
          ),
        hints: [
          rule.hint,
          "All numbers are positive: take whole runs between two that fit.",
          "Set the sum back to 0 at every number that fits.",
        ],
        mistake: "Losing the last run.",
        aim: "O(n)",
      }),
    ];
  });

/* ------------------------------------------------------------------------------------- Two numbers together */

const JOIN: { id: string; name: string; text: string; run: (a: number, b: number) => number }[] = [
  { id: "sum", name: "Sum", text: "their sum", run: (a, b) => a + b },
  {
    id: "diff",
    name: "Difference",
    text: "their difference without its sign",
    run: (a, b) => Math.abs(a - b),
  },
  {
    id: "joined",
    name: "Join",
    text: "the number you get by writing the second one behind the first",
    run: (a, b) => Number(`${a}${b}`),
  },
];
const bonds = (): Problem[] => {
  const asks: {
    id: string;
    name: string;
    text: string;
    returns: "int" | "bool";
    run: (p: [number, number, number][]) => JsonValue;
    hint: string;
  }[] = [
    {
      id: "count",
      name: "Count Pairs With a",
      text: "Return how many such pairs there are.",
      returns: "int",
      run: (p) => p.length,
      hint: "Two loops are right. With small values, counts of each value make it faster.",
    },
    {
      id: "best",
      name: "Best Pair With a",
      text: "Return the largest `nums[i] + nums[j]` of such a pair, or -1.",
      returns: "int",
      run: (p) => Math.max(-1, ...p.map((x) => x[2])),
      hint: "Compare whenever a pair fits.",
    },
    {
      id: "far",
      name: "Farthest Pair With a",
      text: "Return the largest `j - i` of such a pair, or -1.",
      returns: "int",
      run: (p) => Math.max(-1, ...p.map((x) => x[1] - x[0])),
      hint: "Try far pairs first and stop early.",
    },
  ];
  return JOIN.flatMap((join) =>
    pick("prime", "square", "palindrome", "power-two", "ends-seven", "digit-sum-even")
      .filter((r) => !(join.id === "joined" && r.id === "power-two"))
      .flatMap((rule) =>
        asks.map((ask) =>
          problem<[number[]]>({
            slug: `hash-bond-${join.id}-${rule.id}-${ask.id}`,
            title: `${ask.name} ${cap(rule.adj)} ${join.name}`,
            level: "medium",
            module: 2,
            tags: ["pairs", rule.tag],
            text: `Take pairs of indexes i < j. A pair fits when ${join.text}, of \`nums[i]\` and \`nums[j]\`, is one of the numbers that ${rule.that}. ${ask.text}`,
            name: "solve",
            params: [["nums", "int[]", ints(1, 40, { small: [5, 8], most: 200 })]],
            returns: ask.returns,
            solve: (l) =>
              ask.run(
                l.flatMap((a, i) =>
                  l
                    .slice(i + 1)
                    .flatMap((b, d): [number, number, number][] =>
                      rule.test(join.run(a, b)) ? [[i, i + 1 + d, a + b]] : [],
                    ),
                ),
              ),
            hints: [rule.hint, ask.hint, "Work out once which results fit, and look them up."],
            mistake: "Pairing a number with itself.",
            aim: "O(n²), or better with counts",
          }),
        ),
      ),
  );
};

/* ------------------------------------------------------------------------------------- The next one of a kind */

const following = (): Problem[] => {
  const ways = [
    [
      "next",
      "Next",
      "to the right of",
      (i: number, n: number) => Array.from({ length: n - i - 1 }, (_, d) => i + 1 + d),
    ],
    [
      "last",
      "Last",
      "to the left of",
      (i: number) => Array.from({ length: i }, (_, d) => i - 1 - d),
    ],
  ] as const;
  const kinds: [string, string, string, (a: number, v: number) => boolean][] = [
    ["divides", "That Divides Me", "divides it", (a, v) => v % a === 0],
    ["multiple", "I Divide", "can be divided by it", (a, v) => a % v === 0],
    [
      "parity",
      "of My Kind",
      "is even if it's even and odd if it's odd",
      (a, v) => (a - v) % 2 === 0,
    ],
    [
      "other",
      "of the Other Kind",
      "is odd if it's even and even if it's odd",
      (a, v) => (a + v) % 2 === 1,
    ],
    ["double", "At Least Twice as Large", "is at least twice as large", (a, v) => a >= 2 * v],
    ["half", "At Most Half as Large", "is at most half as large", (a, v) => 2 * a <= v],
    ["digit", "With My Last Digit", "has the same last digit", (a, v) => a % 10 === v % 10],
    [
      "digit-sum",
      "With a Larger Digit Sum",
      "has a larger digit sum",
      (a, v) => sum(digits(a)) > sum(digits(v)),
    ],
    [
      "coprime",
      "With Nothing in Common",
      "shares no divisor with it except 1",
      (a, v) => gcd(a, v) === 1,
    ],
    ["near", "That's Close", "differs from it by at most 3", (a, v) => Math.abs(a - v) < 4],
  ];
  return ways.flatMap(([wid, wname, wtext, order]) =>
    kinds.flatMap(([id, name, text, ok]) =>
      (["value", "place"] as const).map((give) =>
        problem<[number[]]>({
          slug: `stk-kind-${wid}-${id}-${give}`,
          title: `${wname} One ${name}${give === "place" ? ": Where?" : ""}`,
          level: "medium",
          module: 2,
          tags: ["scanning", "stack"],
          text: `For each number of \`nums\`, find the nearest one ${wtext} it that ${text}. Return for each place ${give === "value" ? "that number" : "its index"}, or -1 if there is none.`,
          name: "solve",
          params: [["nums", "int[]", ints(1, 30, { small: [6, 9], most: 700 })]],
          returns: "int[]",
          solve: (l) =>
            l.map((v, i) => {
              const j = order(i, l.length).find((k) => ok(l[k] ?? 0, v)) ?? -1;
              return give === "place" || j < 0 ? j : (l[j] ?? 0);
            }),
          hints: [
            "Which numbers are still waiting for an answer?",
            id === "double" || id === "half" || id === "digit-sum"
              ? "A stack works when a waiting number can only be answered in order of size."
              : "Remember for each value, or each kind, where it stood last.",
            "Two loops are a fair first answer. Say what they cost.",
          ],
          mistake: "Stopping at a neighbour that doesn't fit.",
          aim: "O(n), where a map or a stack does it",
        }),
      ),
    ),
  );
};

export const RULED_LISTS: Record<
  "arrays" | "hashing" | "pointers" | "search" | "stacks",
  Family[]
> = {
  arrays: [
    family("dsa_arrays", "A rule and a place", placed),
    family("dsa_arrays", "Moving only some of them", () =>
      some().filter((p) => p.slug.startsWith("arr-")),
    ),
    family("dsa_arrays", "So far, and how far", soFar),
    family("dsa_arrays", "Best stretch by a rule", () =>
      windows().filter((p) => p.slug.startsWith("arr-")),
    ),
  ],
  hashing: [
    family("dsa_hashing", "Two numbers together", bonds),
    family("dsa_hashing", "Stretches in balance", () =>
      windows().filter((p) => p.slug.startsWith("hash-")),
    ),
  ],
  pointers: [
    family("dsa_pointers", "Windows by a rule", () =>
      windows().filter((p) => p.slug.startsWith("win-")),
    ),
  ],
  search: [
    family("dsa_search", "Sort only some of them", () =>
      some().filter((p) => p.slug.startsWith("sort-")),
    ),
  ],
  stacks: [family("dsa_stacks", "The next one of a kind", following)],
};
