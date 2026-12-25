import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  grid,
  harder,
  ints,
  problem,
  RULES,
  ruled,
  sum,
  title,
  whole,
  type Family,
  type Problem,
  type Rule,
} from "../kit.js";

/* ---------------------------------------------------------------- One pass with a rule */

type Take = {
  id: string;
  title: (r: Rule) => string;
  text: (r: Rule) => string;
  returns: "int" | "int[]";
  level: Difficulty;
  how: string;
  slip: string;
  run: (list: number[], test: (v: number) => boolean) => JsonValue;
};
const TAKES: Take[] = [
  {
    id: "count",
    title: (r) => `Count the ${r.adj} numbers`,
    text: (r) => `Return how many numbers of \`nums\` ${r.that}.`,
    returns: "int",
    level: "easy",
    how: "Start a counter at 0 and add 1 for each number that passes.",
    slip: "Returning inside the loop, after the first number that passes.",
    run: (l, t) => l.filter(t).length,
  },
  {
    id: "sum",
    title: (r) => `Sum of the ${r.adj} numbers`,
    text: (r) =>
      `Return the sum of the numbers in \`nums\` that ${r.that}. If there are none, return 0.`,
    returns: "int",
    level: "easy",
    how: "Keep a running total that starts at 0.",
    slip: "Adding 1 where the number itself should be added.",
    run: (l, t) => sum(l.filter(t)),
  },
  {
    id: "largest",
    title: (r) => `Largest ${r.adj} number`,
    text: (r) =>
      `Return the largest number in \`nums\` among those that ${r.that}. If there are none, return -1000.`,
    returns: "int",
    level: "easy",
    how: "Keep the best number so far. It starts at -1000, which nothing in the list can lose to.",
    slip: "Starting the best at 0, which is wrong when every number that passes is negative.",
    run: (l, t) => Math.max(-1000, ...l.filter(t)),
  },
  {
    id: "first",
    title: (r) => `Where's the first ${r.adj} number?`,
    text: (r) =>
      `Return the index of the first number in \`nums\` for which this holds: the numbers we want ${r.that}. If there is none, return -1.`,
    returns: "int",
    level: "easy",
    how: "Walk with an index, and return it as soon as the rule holds.",
    slip: "Returning -1 as soon as one number fails, before looking at the rest.",
    run: (l, t) => l.findIndex(t),
  },
  {
    id: "last",
    title: (r) => `Where's the last ${r.adj} number?`,
    text: (r) =>
      `Return the index of the last number in \`nums\` for which this holds: the numbers we want ${r.that}. If there is none, return -1.`,
    returns: "int",
    level: "easy",
    how: "Walk from the end: the first match from there is the last one.",
    slip: "Returning the first match from the left.",
    run: (l, t) => l.findLastIndex(t),
  },
  {
    id: "places",
    title: (r) => `Every place of the ${r.adj} numbers`,
    text: (r) =>
      `Return the indexes, from left to right, of all numbers in \`nums\` that ${r.that}.`,
    returns: "int[]",
    level: "easy",
    how: "Collect the index, not the number.",
    slip: "Collecting the values in place of their places.",
    run: (l, t) => l.flatMap((v, i) => (t(v) ? [i] : [])),
  },
  {
    id: "run",
    title: (r) => `Longest run of ${r.adj} numbers`,
    text: (r) =>
      `Return the length of the longest stretch of neighbours in \`nums\` that all ${r.that}.`,
    returns: "int",
    level: "easy",
    how: "Keep the length of the run that ends here. A number that fails sets it back to 0.",
    slip: "Forgetting to compare the last run, which ends with the list and not with a failing number.",
    run: (l, t) => {
      let best = 0;
      let run = 0;
      for (const v of l) best = Math.max(best, (run = t(v) ? run + 1 : 0));
      return best;
    },
  },
  {
    id: "front",
    title: (r) => `Bring the ${r.adj} numbers to the front`,
    text: (r) =>
      `Return the numbers of \`nums\` in a new order: first those that ${r.that}, then all others. Inside each group the order stays as it was.`,
    returns: "int[]",
    level: "easy",
    how: "Two walks are fine: collect those that pass, then those that don't.",
    slip: "Swapping numbers in place, which mixes up the order inside a group.",
    run: (l, t) => [...l.filter(t), ...l.filter((v) => !t(v))],
  },
  {
    id: "gap",
    title: (r) => `Widest gap between ${r.adj} numbers`,
    text: (r) =>
      `Look only at the numbers of \`nums\` that ${r.that}. Return the largest distance between the indexes of two that follow each other. With fewer than two of them, return 0.`,
    returns: "int",
    level: "medium",
    how: "Remember where the previous match was. Each new match is measured against it.",
    slip: "Measuring from the first match every time, rather than from the previous one.",
    run: (l, t) => {
      const at = l.flatMap((v, i) => (t(v) ? [i] : []));
      return Math.max(0, ...at.slice(1).map((v, i) => v - (at[i] ?? 0)));
    },
  },
  {
    id: "stretches",
    title: (r) => `Stretches with one ${r.adj} number`,
    text: (r) =>
      `Count the stretches of neighbours in \`nums\` (one or more numbers long) that hold exactly one number of this kind: numbers that ${r.that}.`,
    returns: "int",
    level: "medium",
    how: "For each match, multiply how many starts it allows by how many ends it allows.",
    slip: "Trying every stretch: right, but slow when the list is long.",
    run: (l, t) => {
      const at = l.flatMap((v, i) => (t(v) ? [i] : []));
      return sum(at.map((v, i) => (v - (at[i - 1] ?? -1)) * ((at[i + 1] ?? l.length) - v)));
    },
  },
];
const onePass = (): Problem[] =>
  RULES.flatMap((rule) =>
    TAKES.map((take) =>
      problem<[number[]]>({
        slug: `arr-${take.id}-${rule.id}`,
        title: title(take.title(rule)),
        level: harder(take.level, rule.level),
        module: 1,
        tags: ["arrays", rule.tag],
        text: take.text(rule),
        name: "solve",
        params: [["nums", "int[]", ruled(rule, -60, 99, { small: [6, 10] })]],
        returns: take.returns,
        solve: (list) => take.run(list, rule.test),
        hints: [
          "One walk through the list is enough. What do you need to remember while you walk?",
          rule.hint,
          take.how,
        ],
        mistake: take.slip,
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------- A number and its neighbours */

type Look = {
  id: string;
  adj: string;
  text: string;
  level: Difficulty;
  test: (list: number[], i: number) => boolean;
  hint: string;
};
const before = (l: number[], i: number) => l.slice(0, i);
const after = (l: number[], i: number) => l.slice(i + 1);
const LOOKS: Look[] = [
  {
    id: "rise",
    adj: "Steps Up",
    text: "is greater than the number right before it",
    level: "easy",
    test: (l, i) => i > 0 && (l[i] ?? 0) > (l[i - 1] ?? 0),
    hint: "Start at index 1: the first number has nothing before it.",
  },
  {
    id: "peak",
    adj: "Peaks",
    text: "is greater than each neighbour it has",
    level: "easy",
    test: (l, i) => (l[i] ?? 0) > (l[i - 1] ?? -Infinity) && (l[i] ?? 0) > (l[i + 1] ?? -Infinity),
    hint: "At either end only one neighbour exists. Treat the missing one as smaller than everything.",
  },
  {
    id: "valley",
    adj: "Valleys",
    text: "is less than each neighbour it has",
    level: "easy",
    test: (l, i) => (l[i] ?? 0) < (l[i - 1] ?? Infinity) && (l[i] ?? 0) < (l[i + 1] ?? Infinity),
    hint: "Treat a missing neighbour as larger than everything.",
  },
  {
    id: "record",
    adj: "New Records",
    text: "is greater than every number before it",
    level: "easy",
    test: (l, i) => before(l, i).every((v) => v < (l[i] ?? 0)),
    hint: "One number is enough to remember: the largest so far.",
  },
  {
    id: "low",
    adj: "New Lows",
    text: "is less than every number before it",
    level: "easy",
    test: (l, i) => before(l, i).every((v) => v > (l[i] ?? 0)),
    hint: "Remember only the smallest so far.",
  },
  {
    id: "leader",
    adj: "Leaders",
    text: "is greater than every number after it",
    level: "medium",
    test: (l, i) => after(l, i).every((v) => v < (l[i] ?? 0)),
    hint: "Walk from the right, with the largest seen so far.",
  },
  {
    id: "floor",
    adj: "Last Lows",
    text: "is less than every number after it",
    level: "medium",
    test: (l, i) => after(l, i).every((v) => v > (l[i] ?? 0)),
    hint: "Walk from the right, with the smallest seen so far.",
  },
  {
    id: "balance",
    adj: "Balance Points",
    text: "has the same sum on its left as on its right (an empty side adds up to 0)",
    level: "medium",
    test: (l, i) => sum(before(l, i)) === sum(after(l, i)),
    hint: "The right side is the total minus the left side minus the number itself.",
  },
  {
    id: "split",
    adj: "Fair Walls",
    text: "has only smaller numbers before it and only larger numbers after it",
    level: "medium",
    test: (l, i) =>
      before(l, i).every((v) => v < (l[i] ?? 0)) && after(l, i).every((v) => v > (l[i] ?? 0)),
    hint: "Prepare two lists: the largest up to each place, and the smallest from each place on.",
  },
  {
    id: "middle",
    adj: "Smooth Steps",
    text: "lies strictly between its two neighbours in value (the ends never do)",
    level: "easy",
    test: (l, i) =>
      i > 0 &&
      i < l.length - 1 &&
      ((l[i] ?? 0) - (l[i - 1] ?? 0)) * ((l[i + 1] ?? 0) - (l[i] ?? 0)) > 0,
    hint: "Both steps, into the number and out of it, go in the same direction.",
  },
  {
    id: "average",
    adj: "Exact Averages",
    text: "equals the average of its two neighbours (the ends never do)",
    level: "easy",
    test: (l, i) =>
      i > 0 && i < l.length - 1 && 2 * (l[i] ?? 0) === (l[i - 1] ?? 0) + (l[i + 1] ?? 0),
    hint: "Compare twice the number with the sum of its neighbours, so that no division is needed.",
  },
  {
    id: "drop",
    adj: "Steps Down",
    text: "is less than the number right before it",
    level: "easy",
    test: (l, i) => i > 0 && (l[i] ?? 0) < (l[i - 1] ?? 0),
    hint: "Start at index 1: the first number has nothing before it.",
  },
  {
    id: "both-larger",
    adj: "Overshadowed Numbers",
    text: "is less than the sum of its neighbours (a missing neighbour counts as 0)",
    level: "easy",
    test: (l, i) => (l[i] ?? 0) < (l[i - 1] ?? 0) + (l[i + 1] ?? 0),
    hint: "At either end only one neighbour exists.",
  },
  {
    id: "above-before",
    adj: "Numbers Above Their Past",
    text: "is greater than the average of all numbers before it (the first one never is)",
    level: "medium",
    test: (l, i) => i > 0 && (l[i] ?? 0) * i > sum(before(l, i)),
    hint: "Keep the sum so far and compare v × i with it.",
  },
  {
    id: "unique",
    adj: "Newcomers",
    text: "hasn't stood anywhere before it",
    level: "easy",
    test: (l, i) => !before(l, i).includes(l[i] ?? 0),
    hint: "Keep a set of what you've seen.",
  },
  {
    id: "repeat",
    adj: "Repeats",
    text: "equals the number right before it",
    level: "easy",
    test: (l, i) => i > 0 && l[i] === l[i - 1],
    hint: "Start at index 1.",
  },
];
const LOOK_TAKES = [
  {
    id: "count",
    title: "Count",
    text: (t: string) =>
      `Return how many numbers of \`nums\` fit this description: the number ${t}.`,
    returns: "int",
    run: (at: number[]) => at.length,
  },
  {
    id: "where",
    title: "Find All",
    text: (t: string) =>
      `Return the indexes, from left to right, of the numbers in \`nums\` that fit this description: the number ${t}.`,
    returns: "int[]",
    run: (at: number[]) => at,
  },
  {
    id: "sum",
    title: "Add Up",
    text: (t: string) =>
      `Add up the numbers of \`nums\` that fit this description: the number ${t}. If none does, return 0.`,
    returns: "int",
    run: (at: number[], l: number[]) => sum(at.map((i) => l[i] ?? 0)),
  },
  {
    id: "far",
    title: "Widest Gap Between",
    text: (t: string) =>
      `Look at the numbers of \`nums\` that fit this description: the number ${t}. Return the largest difference between the indexes of two that follow each other, or 0 with fewer than two.`,
    returns: "int",
    run: (at: number[]) => Math.max(0, ...at.slice(1).map((v, i) => v - (at[i] ?? 0))),
  },
  {
    id: "last",
    title: "Last of the",
    text: (t: string) =>
      `Return the index of the last number in \`nums\` that fits this description, or -1: the number ${t}.`,
    returns: "int",
    run: (at: number[]) => at.at(-1) ?? -1,
  },
] as const;
const neighbours = (): Problem[] =>
  LOOKS.flatMap((look) =>
    LOOK_TAKES.map((take) =>
      problem<[number[]]>({
        slug: `arr-near-${look.id}-${take.id}`,
        title: `${take.title} ${look.adj}`,
        level: look.level,
        module: 1,
        tags: ["arrays", "neighbours"],
        text: take.text(look.text),
        name: "solve",
        params: [
          [
            "nums",
            "int[]",
            ["balance", "average", "repeat", "unique"].includes(look.id)
              ? ints(
                  look.id === "balance" ? -2 : 0,
                  look.id === "repeat" ? 3 : look.id === "unique" ? 7 : 4,
                  {
                    small: [7, 11],
                  },
                )
              : ints(-20, 60, { small: [6, 10] }),
          ],
        ],
        returns: take.returns,
        solve: (list) =>
          take.run(
            list.flatMap((_, i) => (look.test(list, i) ? [i] : [])),
            list,
          ) as JsonValue,
        hints: [
          "Write the test for one index first, on paper, for the first, a middle and the last place.",
          look.hint,
          "Then one loop collects what the question asks for.",
        ],
        mistake:
          "Reading past an end of the list: in Python index -1 quietly gives the last number.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------ Running answers */

const FOLDS = [
  {
    id: "sum",
    name: "Sum",
    noun: "sum",
    from: 0,
    run: (a: number, b: number) => a + b,
    gen: ints(-20, 30),
  },
  {
    id: "max",
    name: "Maximum",
    noun: "largest number",
    from: -1000,
    run: Math.max,
    gen: ints(-20, 60),
  },
  {
    id: "min",
    name: "Minimum",
    noun: "smallest number",
    from: 1000,
    run: Math.min,
    gen: ints(-20, 60),
  },
  {
    id: "xor",
    name: "XOR",
    noun: "XOR",
    from: 0,
    run: (a: number, b: number) => a ^ b,
    gen: ints(0, 31),
  },
  {
    id: "product",
    name: "Product",
    noun: "product, as the remainder by 1,000,003",
    from: 1,
    run: (a: number, b: number) => (a * b) % 1000003,
    gen: ints(1, 9),
  },
  {
    id: "evens",
    name: "Even Count",
    noun: "number of even values",
    from: 0,
    run: (a: number, b: number) => a + (b % 2 === 0 ? 1 : 0),
    gen: ints(0, 60),
  },
] as const;
const SPANS = [
  {
    id: "prefix",
    title: "Running",
    text: "all numbers up to and including index i",
    of: (l: number[], i: number) => l.slice(0, i + 1),
    hint: "Each answer is the one before it, with one more number.",
  },
  {
    id: "suffix",
    title: "Running From the Right:",
    text: "all numbers from index i to the end",
    of: (l: number[], i: number) => l.slice(i),
    hint: "Walk from the end. Each answer is the one after it, with one more number.",
  },
  {
    id: "before",
    title: "Before Me:",
    text: "all numbers before index i, without the number itself",
    of: (l: number[], i: number) => l.slice(0, i),
    hint: "Write the answer down first, then take the number in.",
  },
  {
    id: "except",
    title: "Everyone Except Me:",
    text: "all numbers except the one at index i",
    of: (l: number[], i: number) => l.filter((_, j) => j !== i),
    hint: "Join two running answers: from the left up to i, and from the right down to i.",
  },
] as const;
const running = (): Problem[] =>
  FOLDS.flatMap((fold) =>
    SPANS.map((span) =>
      problem<[number[]]>({
        slug: `arr-running-${fold.id}-${span.id}`,
        title: `${span.title} ${fold.name}`,
        level: span.id === "except" ? "medium" : "easy",
        module: 2,
        tags: ["arrays", "prefix"],
        text: `Return a list as long as \`nums\`. At index i it holds the ${fold.noun} of ${span.text}. For no numbers at all that is ${fold.from}.`,
        name: "solve",
        params: [["nums", "int[]", fold.gen]],
        returns: "int[]",
        solve: (list) =>
          list.map((_, i) => span.of(list, i).reduce((a: number, b) => fold.run(a, b), fold.from)),
        hints: [
          "Don't start again for every index: what does the answer beside it already know?",
          span.hint,
          "One or two walks are enough, with no loop inside a loop.",
        ],
        mistake: "Adding everything up again for each index, which takes n² steps.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------ Range questions */

const rangeQuestions = (): Problem[] => {
  const asks = [
    { id: "sum", title: "Sums", text: "the sum of", run: (l: number[]) => sum(l) },
    ...RULES.filter((r) =>
      ["even", "odd", "negative", "prime", "square", "palindrome", "three"].includes(r.id),
    ).map((r) => ({
      id: r.id,
      title: `Counts of ${title(r.adj)} Numbers`,
      text: `how many numbers ${r.that} among`,
      run: (l: number[]) => l.filter(r.test).length,
    })),
    {
      id: "alternate",
      title: "Sums With Changing Signs",
      text: "the first number minus the second plus the third, and so on, over",
      run: (l: number[]) => l.reduce((a, v, i) => a + (i % 2 ? -v : v), 0),
    },
    {
      id: "rises",
      title: "Rises",
      text: "how often a number is greater than the one before it, both inside,",
      run: (l: number[]) => l.filter((v, i) => i > 0 && v > (l[i - 1] ?? 0)).length,
    },
  ];
  return asks.map((ask) =>
    problem<[number[], number[][]]>({
      slug: `arr-range-${ask.id}`,
      title: `Many Range ${ask.title}`,
      level: ask.id === "sum" ? "easy" : "medium",
      module: 2,
      tags: ["arrays", "prefix", "queries"],
      text: `Each question in \`asks\` is a pair \`[from, to]\` of indexes, both counted in. For each, find ${ask.text} \`nums[from..to]\`. Return the answers in order.`,
      name: "answer_all",
      params: [
        ["nums", "int[]", ints(-20, 60, { small: [6, 9] })],
        [
          "asks",
          "int[][]",
          {
            say: "1 to 200 pairs of indexes of `nums`, the smaller one first",
            small: (r) => r.many(3, () => [r.int(0, 9), r.int(0, 9)]),
            big: (r) => r.many(200, () => [r.int(0, 999), r.int(0, 999)]),
            edges: [[[0, 0]]],
          },
        ],
      ],
      returns: "int[]",
      fit: ([list, asked]) => [
        list,
        asked.map((pair) => pair.map((v) => v % list.length).sort((a, b) => a - b)),
      ],
      solve: (list, asked) => asked.map(([from = 0, to = 0]) => ask.run(list.slice(from, to + 1))),
      hints: [
        "Two hundred questions on the same list: prepare something once.",
        "Let `p[i]` be the answer for the first i numbers. A range is one entry minus another.",
        "Take care with the index: `p` has one entry more than `nums`.",
      ],
      mistake: "Walking the range again for each question.",
      aim: "O(n + number of questions)",
    }),
  );
};

/* ----------------------------------------------------------------------------- Best stretch */

const kadane = (list: number[]): number => {
  let best = -Infinity;
  let here = 0;
  for (const v of list) best = Math.max(best, (here = Math.max(v, here + v)));
  return best;
};
const stretches = (l: number[]) =>
  l.flatMap((_, i) => l.slice(i).map((_, j) => l.slice(i, i + j + 1)));
const bestStretch = (): Problem[] => {
  const small = ints(-12, 12, { small: [6, 10], most: 1000 });
  const make = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    solve: (l: number[]) => number,
    slow: (l: number[]) => number,
    hints: [string, string, string],
  ) =>
    problem<[number[]]>({
      slug: `arr-best-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["arrays", "subarrays"],
      text,
      name: "best",
      params: [["nums", "int[]", small]],
      returns: "int",
      solve,
      slow,
      hints,
      mistake: "Starting the best at 0, which is wrong when every number is negative.",
      aim: "O(n)",
    });
  const carry: [string, string, string] = [
    "At each number there are two choices: go on with the stretch, or start a new one here.",
    "Going on helps only while the stretch so far adds something.",
    "Keep two values: the best stretch that ends here, and the best anywhere.",
  ];
  const all = (l: number[], f: (s: number[]) => number) => Math.max(...stretches(l).map(f));
  const oneGap = (l: number[]) => {
    let keep = -Infinity,
      cut = -Infinity,
      best = -Infinity;
    l.forEach((v, i) => {
      cut = Math.max(cut + v, i ? keep : -Infinity);
      keep = Math.max(v, keep + v);
      best = Math.max(best, keep, cut);
    });
    return best;
  };
  return [
    make(
      "sum",
      "The Best Stretch",
      "medium",
      "Return the largest sum of a stretch of neighbours in `nums`, at least one number long.",
      kadane,
      (l) => all(l, sum),
      carry,
    ),
    make(
      "low",
      "The Worst Stretch",
      "medium",
      "Return the smallest sum of a stretch of neighbours in `nums`, at least one number long.",
      (l) => -kadane(l.map((v) => -v)),
      (l) => -all(l, (s) => -sum(s)),
      [
        "Turn the question round: what happens to the smallest sum when every sign flips?",
        ...carry.slice(1),
      ] as [string, string, string],
    ),
    make(
      "size",
      "The Strongest Swing",
      "medium",
      "Return the largest **absolute** sum of a stretch of neighbours in `nums`.",
      (l) => Math.max(Math.abs(kadane(l)), kadane(l.map((v) => -v)), 0, ...l.map(Math.abs)),
      (l) => all(l, (s) => Math.abs(sum(s))),
      [
        "The answer is either the largest sum or the smallest one, without its sign.",
        carry[0],
        "With running totals it's even shorter: the highest total minus the lowest.",
      ],
    ),
    make(
      "ring",
      "The Best Stretch in a Ring",
      "hard",
      "The list is a ring: after the last number comes the first one again. Return the largest sum of a stretch, at least one number long, that uses no number twice.",
      (l) => {
        const top = kadane(l);
        const low = -kadane(l.map((v) => -v));
        return top < 0 ? top : Math.max(top, sum(l) - low);
      },
      (l) =>
        Math.max(
          ...l.flatMap((_, i) => {
            const turned = [...l.slice(i), ...l.slice(0, i)];
            return turned.map((_, j) => sum(turned.slice(0, j + 1)));
          }),
        ),
      [
        "Either the best stretch lies inside the list, or it goes round the end.",
        "One that goes round leaves out a stretch in the middle: which one should that be?",
        "Take the total minus the smallest stretch. When everything is negative, that would leave nothing.",
      ],
    ),
    make(
      "one-out",
      "One Mistake Forgiven",
      "hard",
      "Return the largest sum of a stretch of neighbours when you may leave out **at most one** number of the stretch. At least one number must stay.",
      oneGap,
      (l) => all(l, (s) => Math.max(sum(s), ...(s.length > 1 ? s.map((v) => sum(s) - v) : []))),
      [
        "Keep two best sums that end here: with nothing left out, and with one left out.",
        "A new number joins either sum, or is the one that's left out.",
        "Leaving out the number you're at gives the first sum of the place before.",
      ],
    ),
    make(
      "product",
      "The Best Product",
      "hard",
      "Return the largest product of a stretch of neighbours in `nums`, at least one number long. The answer fits into 32 bits.",
      (l) => {
        let hi = 1,
          lo = 1,
          best = -Infinity;
        for (const v of l) {
          const next = [v, hi * v, lo * v];
          hi = Math.max(...next);
          lo = Math.min(...next);
          best = Math.max(best, hi);
        }
        return best + 0;
      },
      (l) => all(l, (s) => s.reduce((a, b) => a * b, 1)) + 0,
      [
        "A negative number turns the smallest product into the largest.",
        "So keep both: the largest and the smallest product that end here.",
        "Work out both new values before you overwrite either.",
      ],
    ),
    make(
      "odd",
      "The Best Stretch of Odd Length",
      "hard",
      "Return the largest sum of a stretch of neighbours whose length is **odd**.",
      (l) => {
        let odd = -Infinity,
          even = -Infinity,
          best = -Infinity;
        for (const v of l) {
          [odd, even] = [Math.max(v, even + v), odd + v];
          best = Math.max(best, odd);
        }
        return best;
      },
      (l) => all(l, (s) => (s.length % 2 ? sum(s) : -Infinity)),
      [
        "Keep two best sums that end here: of odd and of even length.",
        "One more number turns odd into even and the other way round.",
        "Only the odd ones may win.",
      ],
    ),
    make(
      "two",
      "Two Stretches Apart",
      "hard",
      "Choose two stretches that share no number, each at least one number long, and return the largest total of both. A list of one number counts for itself.",
      (l) => {
        if (l.length < 2) return l[0] ?? 0;
        const left: number[] = [];
        l.reduce((here, v) => {
          const now = Math.max(v, here + v);
          left.push(Math.max(left.at(-1) ?? -Infinity, now));
          return now;
        }, 0);
        let here = 0,
          right = -Infinity,
          best = -Infinity;
        for (let i = l.length - 1; i > 0; i -= 1) {
          here = Math.max(l[i] ?? 0, here + (l[i] ?? 0));
          right = Math.max(right, here);
          best = Math.max(best, right + (left[i - 1] ?? 0));
        }
        return best;
      },
      (l) =>
        l.length < 2
          ? (l[0] ?? 0)
          : Math.max(
              ...l.slice(1).map((_, i) => kadane(l.slice(0, i + 1)) + kadane(l.slice(i + 1))),
            ),
      [
        "Somewhere between the two there's a cut. Try every cut.",
        "For each cut you need the best stretch on its left and on its right.",
        "Prepare the best for every beginning and for every ending of the list.",
      ],
    ),
  ].map(
    (entry) =>
      (entry.slug === "arr-best-product"
        ? { ...entry, params: [["nums", "int[]", ints(-4, 4, { small: [5, 8], most: 12 })]] }
        : entry) as Problem,
  );
};

/* -------------------------------------------------------------------------- Runs of neighbours */

const PAIRS = [
  {
    id: "rising",
    name: "Rising",
    text: "each number is greater than the one before it",
    ok: (a: number, b: number) => b > a,
  },
  {
    id: "falling",
    name: "Falling",
    text: "each number is less than the one before it",
    ok: (a: number, b: number) => b < a,
  },
  {
    id: "steady",
    name: "Never Falling",
    text: "no number is less than the one before it",
    ok: (a: number, b: number) => b >= a,
  },
  {
    id: "equal",
    name: "Equal",
    text: "all numbers are the same",
    ok: (a: number, b: number) => b === a,
  },
  {
    id: "one-up",
    name: "Counting Up",
    text: "each number is exactly 1 more than the one before it",
    ok: (a: number, b: number) => b === a + 1,
  },
  {
    id: "parity",
    name: "Odd-Even Changing",
    text: "odd and even numbers take turns",
    ok: (a: number, b: number) => (a + b) % 2 !== 0,
  },
  {
    id: "sign",
    name: "Sign Changing",
    text: "each two neighbours have different signs (0 has no sign and ends the run)",
    ok: (a: number, b: number) => a * b < 0,
  },
  {
    id: "divide",
    name: "Dividing",
    text: "each number can be divided by the one before it",
    ok: (a: number, b: number) => a !== 0 && b % a === 0,
  },
  {
    id: "kind",
    name: "One-Kind",
    text: "all numbers are odd or all are even",
    ok: (a: number, b: number) => (a + b) % 2 === 0,
  },
  {
    id: "sum-three",
    name: "Threefold-Sum",
    text: "every two neighbours have a sum that can be divided by 3",
    ok: (a: number, b: number) => (a + b) % 3 === 0,
  },
  {
    id: "jump",
    name: "Jumpy",
    text: "neighbours differ by at least 3",
    ok: (a: number, b: number) => Math.abs(a - b) > 2,
  },
  {
    id: "near",
    name: "Gentle",
    text: "neighbours differ by at most 2",
    ok: (a: number, b: number) => Math.abs(a - b) <= 2,
  },
] as const;
const RUN_TAKES = [
  {
    id: "longest",
    title: (p: string) => `Longest ${p} Run`,
    text: "Return the length of the longest run in `nums`.",
    returns: "int",
    level: "easy",
    run: (runs: number[][]) => Math.max(...runs.map((r) => r.length)),
  },
  {
    id: "count",
    title: (p: string) => `Split Into ${p} Runs`,
    text: "Cut `nums` from left to right into runs, each as long as it can be. Return how many there are.",
    returns: "int",
    level: "easy",
    run: (runs: number[][]) => runs.length,
  },
  {
    id: "richest",
    title: (p: string) => `Richest ${p} Run`,
    text: "Cut `nums` from left to right into runs, each as long as it can be. Return the largest sum of a run.",
    returns: "int",
    level: "medium",
    run: (runs: number[][]) => Math.max(...runs.map(sum)),
  },
  {
    id: "lengths",
    title: (p: string) => `Lengths of ${p} Runs`,
    text: "Cut `nums` from left to right into runs, each as long as it can be. Return their lengths in order.",
    returns: "int[]",
    level: "easy",
    run: (runs: number[][]) => runs.map((r) => r.length),
  },
  {
    id: "pieces",
    title: (p: string) => `Count ${p} Pieces`,
    text: "Count the stretches of neighbours in `nums`, of any length from 1 on, that are runs.",
    returns: "int",
    level: "medium",
    run: (runs: number[][]) => sum(runs.map((r) => (r.length * (r.length + 1)) / 2)),
  },
] as const;
const runsOf = (list: number[], ok: (a: number, b: number) => boolean): number[][] => {
  const runs: number[][] = [];
  list.forEach((v, i) => {
    if (i && ok(list[i - 1] ?? 0, v)) runs.at(-1)?.push(v);
    else runs.push([v]);
  });
  return runs;
};
const pairRuns = (): Problem[] =>
  PAIRS.flatMap((pair) =>
    RUN_TAKES.map((take) =>
      problem<[number[]]>({
        slug: `arr-runs-${pair.id}-${take.id}`,
        title: take.title(pair.name),
        level: take.level,
        module: 1,
        tags: ["arrays", "runs"],
        text: [
          `A **run** is a stretch of neighbours in which ${pair.text}. A single number is a run too.`,
          take.text,
        ],
        name: "solve",
        params: [
          [
            "nums",
            "int[]",
            pair.id === "sign"
              ? ints(-5, 5, { small: [7, 11] })
              : ints(0, pair.id === "equal" || pair.id === "one-up" ? 3 : 9, { small: [7, 11] }),
          ],
        ],
        returns: take.returns,
        solve: (list) => take.run(runsOf(list, pair.ok)) as JsonValue,
        hints: [
          "Compare each number with the one before it: does the run go on, or does a new one begin?",
          "Keep what you need about the run that's open: its length or its sum.",
          "When the list ends, the last run is still open. Count it too.",
        ],
        mistake: "Losing the last run, because nothing after it closes it.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------------ Grids */

const AXES = [
  { id: "row", name: "Row", lines: (g: number[][]) => g },
  {
    id: "column",
    name: "Column",
    lines: (g: number[][]) => (g[0] ?? []).map((_, c) => g.map((r) => r[c] ?? 0)),
  },
  {
    id: "falling-diagonal",
    name: "Falling Diagonal",
    lines: (g: number[][]) => diagonals(g, (r, c) => c - r),
  },
  {
    id: "rising-diagonal",
    name: "Rising Diagonal",
    lines: (g: number[][]) => diagonals(g, (r, c) => r + c),
  },
] as const;
function diagonals(g: number[][], key: (r: number, c: number) => number): number[][] {
  const by = new Map<number, number[]>();
  g.forEach((row, r) =>
    row.forEach((v, c) => by.set(key(r, c), [...(by.get(key(r, c)) ?? []), v])),
  );
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list);
}
const LINE_ASKS = [
  { id: "sum", name: "Sums", text: "the sum", run: sum },
  {
    id: "max",
    name: "Largest Values",
    text: "the largest value",
    run: (l: number[]) => Math.max(...l),
  },
  {
    id: "min",
    name: "Smallest Values",
    text: "the smallest value",
    run: (l: number[]) => Math.min(...l),
  },
  {
    id: "even",
    name: "Even Counts",
    text: "how many values are even",
    run: (l: number[]) => l.filter((v) => v % 2 === 0).length,
  },
  {
    id: "distinct",
    name: "Different Values",
    text: "how many different values there are",
    run: (l: number[]) => new Set(l).size,
  },
  {
    id: "spread",
    name: "Spreads",
    text: "the largest value minus the smallest",
    run: (l: number[]) => Math.max(...l) - Math.min(...l),
  },
] as const;
const order: Record<string, string> = {
  row: "from the top row down",
  column: "from the left column on",
  "falling-diagonal":
    "beginning with the one that holds the lower left corner. A falling diagonal goes one down and one right with each step",
  "rising-diagonal":
    "beginning with the one that holds the upper left corner. A rising diagonal goes one down and one left with each step",
};
const lines = (): Problem[] =>
  AXES.flatMap((axis) => [
    ...LINE_ASKS.map((ask) =>
      problem<[number[][]]>({
        slug: `arr-grid-${axis.id}-${ask.id}`,
        title: `${axis.name} ${ask.name}`,
        level: axis.id.endsWith("diagonal") ? "medium" : "easy",
        module: 3,
        tags: ["matrix", axis.id.endsWith("diagonal") ? "diagonals" : `${axis.id}s`],
        text: `For every ${axis.name.toLowerCase()} of \`grid\`, find ${ask.text}. Return the answers in order, ${order[axis.id]}.`,
        name: "solve",
        params: [["grid", "int[][]", grid(0, 9)]],
        returns: "int[]",
        solve: (g) => axis.lines(g).map((l) => ask.run([...l])),
        hints: [
          "Name the two indexes `r` and `c`, never `i` and `j`: most grid mistakes are a swap of the two.",
          axis.id === "falling-diagonal"
            ? "On a falling diagonal `c - r` stays the same."
            : axis.id === "rising-diagonal"
              ? "On a rising diagonal `r + c` stays the same."
              : "For columns the outer loop walks over c.",
          "Keep one running answer for each line.",
        ],
        mistake: "Assuming the grid is square.",
        aim: "O(rows × columns)",
      }),
    ),
    problem<[number[][]]>({
      slug: `arr-grid-${axis.id}-best`,
      title: `The Heaviest ${axis.name}`,
      level: axis.id.endsWith("diagonal") ? "medium" : "easy",
      module: 3,
      tags: ["matrix"],
      text: `Return the largest sum that any ${axis.name.toLowerCase()} of \`grid\` has.`,
      name: "solve",
      params: [["grid", "int[][]", grid(-9, 9)]],
      returns: "int",
      solve: (g) => Math.max(...axis.lines(g).map((l) => sum(l))),
      hints: [
        "Work out every line's sum, then take the best.",
        "Start the best at the first sum, not at 0: every sum may be negative.",
        "Two loops are enough.",
      ],
      mistake: "Starting the best at 0.",
      aim: "O(rows × columns)",
    }),
  ]);

const spiral = (g: number[][]): number[] => {
  const left = g.map((r) => [...r]);
  const out: number[] = [];
  while (left.length) {
    out.push(...(left.shift() ?? []));
    // The rest, turned to the left, has the next side on top.
    const width = left[0]?.length ?? 0;
    const turned = Array.from({ length: width }, (_, c) => left.map((r) => r[width - 1 - c] ?? 0));
    left.splice(0, left.length, ...turned);
  }
  return out;
};
const flipRows = (g: number[][]) => [...g].reverse().map((r) => [...r]);
const flipCols = (g: number[][]) => g.map((r) => [...r].reverse());
const turn = (g: number[][]) => (g[0] ?? []).map((_, c) => g.map((r) => r[c] ?? 0));
const WALKS: {
  id: string;
  name: string;
  text: string;
  run: (g: number[][]) => number[];
  level: Difficulty;
  hint: string;
}[] = [
  {
    id: "spiral",
    name: "Spiral Walk",
    text: "Start at the upper left corner, walk to the right, and go round and round towards the middle",
    run: spiral,
    level: "medium",
    hint: "Keep four borders, and move one in after each side.",
  },
  {
    id: "spiral-down",
    name: "Spiral Walk, Down First",
    text: "Start at the upper left corner, walk **down**, and go round and round towards the middle",
    run: (g) => spiral(turn(g)),
    level: "medium",
    hint: "It's the usual spiral of the grid with rows and columns swapped.",
  },
  {
    id: "spiral-right",
    name: "Spiral From the Upper Right",
    text: "Start at the upper right corner, walk to the left, and go round and round towards the middle",
    run: (g) => spiral(flipCols(g)),
    level: "medium",
    hint: "It's the usual spiral of the grid in a mirror.",
  },
  {
    id: "spiral-low",
    name: "Spiral From the Lower Left",
    text: "Start at the lower left corner, walk to the right, and go round and round towards the middle",
    run: (g) => spiral(flipRows(g)),
    level: "medium",
    hint: "It's the usual spiral of the grid turned upside down.",
  },
  {
    id: "spiral-out",
    name: "Spiral From the Middle",
    text: "Take the order of a spiral that starts at the upper left corner and walks to the right, and return it **backwards**, so that it ends at that corner",
    run: (g) => spiral(g).reverse(),
    level: "medium",
    hint: "Build the usual spiral, then turn the list round.",
  },
  {
    id: "snake",
    name: "Snake Walk",
    text: "Walk the first row to the right, the second to the left, the third to the right, and so on",
    run: (g) => g.flatMap((r, i) => (i % 2 ? [...r].reverse() : r)),
    level: "easy",
    hint: "Whether the row's index is even decides the direction.",
  },
  {
    id: "snake-down",
    name: "Snake Walk, Column by Column",
    text: "Walk the first column down, the second up, the third down, and so on",
    run: (g) => turn(g).flatMap((r, i) => (i % 2 ? [...r].reverse() : r)),
    level: "easy",
    hint: "The outer loop goes over the columns.",
  },
  {
    id: "zigzag",
    name: "Zigzag Walk",
    text: "Walk the rising diagonals one after the other. The first is only the upper left corner; the second is walked downwards to the left, the third upwards to the right, and so on",
    run: (g) => diagonals(g, (r, c) => r + c).flatMap((l, i) => (i % 2 ? l : [...l].reverse())),
    level: "medium",
    hint: "Collect the cells by `r + c`, then turn every second list round.",
  },
  {
    id: "border",
    name: "Once Around the Border",
    text: "Start at the upper left corner, walk to the right and once around the border. Leave out everything inside",
    run: (g) => {
      const w = g[0]?.length ?? 0;
      return spiral(g).slice(0, g.length < 3 || w < 3 ? undefined : 2 * (g.length + w) - 4);
    },
    level: "easy",
    hint: "A grid with one row or one column has no way back: take care that nothing is counted twice.",
  },
];
const walks = (): Problem[] => [
  ...WALKS.map((walk) =>
    problem<[number[][]]>({
      slug: `arr-walk-${walk.id}`,
      title: walk.name,
      level: walk.level,
      module: 3,
      tags: ["matrix", "simulation"],
      text: `Return the values of \`grid\` in the order of this walk. ${walk.text}.`,
      name: "walk",
      params: [["grid", "int[][]", grid(0, 99)]],
      returns: "int[]",
      solve: walk.run,
      hints: [
        "Draw a grid of 3 rows and 4 columns and number the cells in the order you meet them.",
        walk.hint,
        "Try a grid with a single row and one with a single column.",
      ],
      mistake: "Walking the middle row twice when the number of rows is odd.",
      aim: "O(rows × columns)",
    }),
  ),
  ...(
    [
      [
        "quarter",
        "Turn a Grid to the Right",
        "Turn `grid` by a quarter to the right: its first column, read upwards, becomes the first row.",
        (g) => flipCols(turn(g)),
        "Swap rows and columns, then reverse each row.",
      ],
      [
        "quarter-left",
        "Turn a Grid to the Left",
        "Turn `grid` by a quarter to the left: its last column, read downwards, becomes the first row.",
        (g) => flipRows(turn(g)),
        "Swap rows and columns, then reverse the order of the rows.",
      ],
      [
        "half",
        "Turn a Grid Upside Down",
        "Turn `grid` by half a turn.",
        (g) => flipRows(flipCols(g)),
        "The cell at (r, c) goes to (rows - 1 - r, columns - 1 - c).",
      ],
      [
        "transpose",
        "Swap Rows and Columns",
        "Return `grid` with its rows and columns swapped.",
        turn,
        "The new grid has as many rows as the old one has columns.",
      ],
      [
        "anti",
        "Mirror on the Other Diagonal",
        "Mirror `grid` on the diagonal from the upper right to the lower left corner.",
        (g) => flipRows(flipCols(turn(g))),
        "Swap rows and columns, then turn by half.",
      ],
      [
        "mirror",
        "A Grid in the Mirror",
        "Return `grid` as a mirror to its right would show it.",
        flipCols,
        "Only the columns change places.",
      ],
      [
        "zeros",
        "Zeros Spread",
        "Wherever `grid` holds a 0, its whole row and its whole column become 0. Return the new grid.",
        (g) =>
          g.map((r, i) =>
            r.map((v, c) => (r.includes(0) || g.some((o) => o[c] === 0) ? 0 : (g[i]?.[c] ?? v))),
          ),
        "Find all rows and columns first. Writing zeros while you look makes them spread too far.",
      ],
      [
        "blur",
        "Sum of the Neighbours",
        "Return a grid of the same size in which each cell holds the sum of its up to 8 neighbours, without itself.",
        (g) =>
          g.map((r, i) =>
            r.map(
              (v, c) =>
                sum([-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => g[i + a]?.[c + b] ?? 0))) - v,
            ),
          ),
        "Two small loops from -1 to 1 give the neighbours. Check that they're inside.",
      ],
      [
        "prefix",
        "Sums From the Corner",
        "Return a grid in which each cell holds the sum of the rectangle from the upper left corner to that cell.",
        (g) =>
          g.map((r, i) =>
            r.map((_, c) => sum(g.slice(0, i + 1).flatMap((o) => o.slice(0, c + 1)))),
          ),
        "Above plus left minus the corner that was counted twice, plus the cell itself.",
      ],
      [
        "slide",
        "Shift the Grid",
        "Move every value one place to the right. The last value of a row goes to the start of the next row, and the very last one to the upper left corner.",
        (g) => {
          const flat = g.flat();
          flat.unshift(flat.pop() ?? 0);
          const w = g[0]?.length ?? 1;
          return g.map((_, i) => flat.slice(i * w, (i + 1) * w));
        },
        "Read the grid as one long list.",
      ],
    ] as [string, string, string, (g: number[][]) => number[][], string][]
  ).map(([id, name, text, run, hint]) =>
    problem<[number[][]]>({
      slug: `arr-turn-${id}`,
      title: name,
      level: id === "zeros" || id === "prefix" || id === "anti" ? "medium" : "easy",
      module: 3,
      tags: ["matrix"],
      text,
      name: "change",
      params: [["grid", "int[][]", grid(0, id === "zeros" ? 7 : 20)]],
      returns: "int[][]",
      solve: run,
      hints: [
        "Where does the cell at (r, c) go? Write that down for one corner first.",
        hint,
        "A grid that isn't square changes its shape in some of these.",
      ],
      mistake: "Changing the grid while you still read from it.",
      aim: "O(rows × columns)",
    }),
  ),
];

/* ------------------------------------------------------------------------ Rearranging in place */

const arrange = (): Problem[] => {
  const k = whole(1, 6, 1000);
  const withK = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[], k: number) => number[],
    hint: string,
  ) =>
    problem<[number[], number]>({
      slug: `arr-move-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["arrays", "rearranging"],
      text,
      name: "rearrange",
      params: [
        ["nums", "int[]", ints(0, 60)],
        ["k", "int", k],
      ],
      returns: "int[]",
      solve: run,
      hints: [
        "What happens when k is larger than the list? Take the remainder by its length where the text allows it.",
        hint,
        "Build a new list first. Then try it with no extra memory.",
      ],
      mistake: "Forgetting that k can be larger than the list.",
      aim: "O(n)",
    });
  const cut = (l: number[], k: number) => k % l.length;
  const plain = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => number[],
    hint: string,
  ) =>
    problem<[number[]]>({
      slug: `arr-move-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["arrays", "rearranging"],
      text,
      name: "rearrange",
      params: [["nums", "int[]", ints(0, 40)]],
      returns: "int[]",
      solve: run,
      hints: [
        "Write down the first four places of the result and where each comes from.",
        hint,
        "Then try it with no extra memory.",
      ],
      mistake: "Overwriting a number that's still needed.",
      aim: "O(n)",
    });
  const pieces = (l: number[], k: number) =>
    Array.from({ length: Math.ceil(l.length / k) }, (_, i) => l.slice(i * k, (i + 1) * k));
  const wave = (l: number[]) => {
    const s = [...l].sort((a, b) => a - b);
    for (let i = 0; i + 1 < s.length; i += 2) [s[i], s[i + 1]] = [s[i + 1] ?? 0, s[i] ?? 0];
    return s;
  };
  return [
    withK(
      "right",
      "Rotate to the Right",
      "easy",
      "Move every number `k` places to the right. Numbers that fall off the end come back at the start.",
      (l, k) => {
        const c = cut(l, k);
        return c ? [...l.slice(-c), ...l.slice(0, -c)] : l;
      },
      "The last k numbers come first.",
    ),
    withK(
      "left",
      "Rotate to the Left",
      "easy",
      "Move every number `k` places to the left. Numbers that fall off the start come back at the end.",
      (l, k) => [...l.slice(cut(l, k)), ...l.slice(0, cut(l, k))],
      "The result starts at index k.",
    ),
    withK(
      "groups",
      "Reverse in Groups",
      "easy",
      "Cut `nums` into groups of `k` from the left (the last may be shorter) and reverse each group.",
      (l, k) => pieces(l, k).flatMap((p) => p.reverse()),
      "Step through the starts 0, k, 2k and so on.",
    ),
    withK(
      "full-groups",
      "Reverse Full Groups Only",
      "medium",
      "Cut `nums` into groups of `k` from the left and reverse each group. A last group that's shorter than `k` stays as it is.",
      (l, k) => pieces(l, k).flatMap((p) => (p.length === k ? p.reverse() : p)),
      "Check whether k numbers are left before you reverse.",
    ),
    withK(
      "every",
      "Reverse Every Second Group",
      "medium",
      "Cut `nums` into groups of `k` from the left (the last may be shorter). Reverse the first group, leave the second, reverse the third, and so on.",
      (l, k) => pieces(l, k).flatMap((p, i) => (i % 2 ? p : p.reverse())),
      "Step by 2k from one reversed group to the next.",
    ),
    withK(
      "deal",
      "Deal Into Piles",
      "medium",
      "Deal the numbers like cards into `k` piles, one after the other, then put the piles behind each other, the first pile first.",
      (l, k) => Array.from({ length: k }, (_, p) => l.filter((_, i) => i % k === p)).flat(),
      "Pile p gets the indexes p, p + k, p + 2k and so on.",
    ),
    withK(
      "first-k-back",
      "First K to the Back, Reversed",
      "easy",
      "Take the first `k` numbers off (all of them if there are fewer), reverse them, and put them at the end.",
      (l, k) => [...l.slice(k), ...l.slice(0, k).reverse()],
      "Two slices and one reverse.",
    ),
    withK(
      "drop",
      "Drop Every K-th Number",
      "easy",
      "Remove every `k`-th number: the ones at the places k, 2k, 3k and so on, counted from 1.",
      (l, k) => l.filter((_, i) => (i + 1) % k !== 0),
      "The place is the index plus one.",
    ),
    withK(
      "repeat-each",
      "Say Each Number K Times",
      "easy",
      "Write each number `k % 4 + 1` times in a row.",
      (l, k) => l.flatMap((v) => Array.from({ length: (k % 4) + 1 }, () => v)),
      "A small loop inside the big one.",
    ),
    plain(
      "shuffle",
      "A Perfect Shuffle",
      "easy",
      "Cut `nums` in the middle; the first half gets one more when the length is odd. Then take one number from each half in turn, beginning with the first half.",
      (l) => {
        const h = Math.ceil(l.length / 2);
        return l.slice(0, h).flatMap((v, i) => (h + i < l.length ? [v, l[h + i] ?? 0] : [v]));
      },
      "The number at i in the first half is followed by the one at half + i.",
    ),
    plain(
      "ends",
      "From Both Ends",
      "easy",
      "Take the first number, then the last, then the second, then the second to last, and so on.",
      (l) => {
        const c = [...l],
          out: number[] = [];
        while (c.length) {
          out.push(c.shift() ?? 0);
          if (c.length) out.push(c.pop() ?? 0);
        }
        return out;
      },
      "Two indexes that walk towards each other.",
    ),
    plain(
      "even-places",
      "Even Places First",
      "easy",
      "First the numbers at even indexes, then those at odd indexes, each in their old order.",
      (l) => [...l.filter((_, i) => i % 2 === 0), ...l.filter((_, i) => i % 2 === 1)],
      "Step by 2, twice.",
    ),
    plain(
      "neighbour-swap",
      "Swap Neighbours",
      "easy",
      "Swap the first with the second number, the third with the fourth, and so on. A last number without a partner stays.",
      (l) => pieces(l, 2).flatMap((p) => p.reverse()),
      "Step by 2, and check that a partner exists.",
    ),
    plain(
      "wave",
      "A Wave",
      "medium",
      "Put the numbers in ascending order first, then swap the first with the second, the third with the fourth, and so on.",
      wave,
      "After sorting, one walk with steps of 2 is left.",
    ),
    plain(
      "doubles",
      "Say Zeros Twice",
      "easy",
      "Write every 0 twice. The list keeps its length: what no longer fits falls off the end.",
      (l) => l.flatMap((v) => (v === 0 ? [0, 0] : [v])).slice(0, l.length),
      "In place it works from the right: count the zeros first.",
    ),
    plain(
      "merge-equal",
      "Merge Equal Neighbours",
      "medium",
      "Walk from the left. When a number equals the next one, double it and turn the next into 0, and go on after the pair. Then move all zeros to the end.",
      (l) => {
        const c = [...l];
        for (let i = 0; i + 1 < c.length; i += 1)
          if (c[i] && c[i] === c[i + 1]) {
            c[i] = 2 * (c[i] ?? 0);
            c[i + 1] = 0;
            i += 1;
          }
        return [...c.filter(Boolean), ...c.filter((v) => !v)];
      },
      "Two separate steps: merge first, move the zeros after.",
    ),
    plain(
      "next-order",
      "The Next Order",
      "hard",
      "Of all orders these numbers can stand in, return the next larger one, compared like words in a dictionary. After the largest comes the smallest.",
      (l) => {
        const c = [...l];
        let i = c.length - 2;
        while (i >= 0 && (c[i] ?? 0) >= (c[i + 1] ?? 0)) i -= 1;
        if (i >= 0) {
          let j = c.length - 1;
          while ((c[j] ?? 0) <= (c[i] ?? 0)) j -= 1;
          [c[i], c[j]] = [c[j] ?? 0, c[i] ?? 0];
        }
        return [...c.slice(0, i + 1), ...c.slice(i + 1).reverse()];
      },
      "From the right, find the first number that's smaller than the one after it. Swap it with the next larger number on its right, then reverse what follows.",
    ),
    plain(
      "previous-order",
      "The Order Before",
      "hard",
      "Of all orders these numbers can stand in, return the next smaller one, compared like words in a dictionary. Before the smallest comes the largest.",
      (l) => {
        const c = [...l];
        let i = c.length - 2;
        while (i >= 0 && (c[i] ?? 0) <= (c[i + 1] ?? 0)) i -= 1;
        if (i >= 0) {
          let j = c.length - 1;
          while ((c[j] ?? 0) >= (c[i] ?? 0)) j -= 1;
          [c[i], c[j]] = [c[j] ?? 0, c[i] ?? 0];
        }
        return [...c.slice(0, i + 1), ...c.slice(i + 1).reverse()];
      },
      "The same three steps as for the next order, with every comparison turned round.",
    ),
  ];
};

/* ---------------------------------------------------------------------- Two numbers over time */

const trades = (): Problem[] => {
  const prices = ints(1, 60, { small: [6, 9] });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => number,
    slow: ((l: number[]) => number) | undefined,
    hint: string,
  ) =>
    problem<[number[]]>({
      slug: `arr-time-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["arrays", "one pass"],
      text,
      name: "solve",
      params: [["prices", "int[]", prices]],
      returns: "int",
      solve: run,
      ...(slow ? { slow } : {}),
      hints: [
        "Stand on one day and ask what you need to know about all days before it.",
        hint,
        "Update that one value after you've used it, not before.",
      ],
      mistake:
        "Taking the smallest and the largest price of the whole list, though the largest may come first.",
      aim: "O(n)",
    });
  const pairs = (l: number[]) =>
    l.flatMap((a, i) => l.slice(i + 1).map((b, j) => [a, b, i, i + j + 1] as const));
  return [
    one(
      "best-sale",
      "Buy Once, Sell Once",
      "easy",
      "`prices[i]` is the price on day i. Buy on one day and sell on a later one. Return the largest profit, or 0 if no sale brings any.",
      (l) => {
        let low = Infinity,
          best = 0;
        for (const p of l) {
          best = Math.max(best, p - low);
          low = Math.min(low, p);
        }
        return best;
      },
      (l) => Math.max(0, ...pairs(l).map(([a, b]) => b - a)),
      "The cheapest day so far is all you need.",
    ),
    one(
      "many-sales",
      "Buy and Sell Every Day",
      "easy",
      "`prices[i]` is the price on day i. You may buy and sell as often as you like, but hold one share at most. Return the largest profit.",
      (l) => sum(l.slice(1).map((p, i) => Math.max(0, p - (l[i] ?? 0)))),
      undefined,
      "Every rise from one day to the next can be yours.",
    ),
    one(
      "worst-fall",
      "The Worst Fall",
      "easy",
      "`prices[i]` is the price on day i. Return the largest loss somebody could have made by buying on one day and selling on a later one, or 0.",
      (l) => {
        let top = -Infinity,
          worst = 0;
        for (const p of l) {
          worst = Math.max(worst, top - p);
          top = Math.max(top, p);
        }
        return worst;
      },
      (l) => Math.max(0, ...pairs(l).map(([a, b]) => a - b)),
      "Remember the highest price so far.",
    ),
    one(
      "tomorrow",
      "Biggest Jump in One Day",
      "easy",
      "`prices[i]` is the price on day i. Return the largest change between two days that follow each other, up or down. With one day, return 0.",
      (l) => Math.max(0, ...l.slice(1).map((p, i) => Math.abs(p - (l[i] ?? 0)))),
      undefined,
      "Take the absolute value of each step.",
    ),
    one(
      "best-pair",
      "Two Sights on One Road",
      "medium",
      "`prices[i]` is how good sight i is. A trip to the sights i < j is worth `prices[i] + prices[j] + i - j`. Return the value of the best trip. A single sight is worth itself.",
      (l) => {
        if (l.length < 2) return l[0] ?? 0;
        let left = -Infinity,
          best = -Infinity;
        l.forEach((p, j) => {
          best = Math.max(best, left + p - j);
          left = Math.max(left, p + j);
        });
        return best;
      },
      (l) =>
        l.length < 2 ? (l[0] ?? 0) : Math.max(...pairs(l).map(([a, b, i, j]) => a + b + i - j)),
      "Split the value: `prices[i] + i` belongs to the left sight, `prices[j] - j` to the right one.",
    ),
    one(
      "lucky-fee",
      "A Fee on Every Sale",
      "medium",
      "`prices[i]` is the price on day i. Buy and sell as often as you like, hold one share at most, and pay a fee of 3 for each sale. Return the largest profit.",
      (l) => {
        let cash = 0,
          hold = -Infinity;
        for (const p of l) {
          cash = Math.max(cash, hold + p - 3);
          hold = Math.max(hold, cash - p);
        }
        return cash;
      },
      undefined,
      "Keep two amounts: the best with a share in hand, and the best without.",
    ),
    one(
      "two-largest",
      "The Best Product of Two",
      "easy",
      "Return the largest product of two numbers at different places in `prices`. With a single number, return it.",
      (l) => {
        const s = [...l].sort((a, b) => b - a);
        return (s[0] ?? 0) * (s[1] ?? 1);
      },
      undefined,
      "Every number is positive, so it's the two largest.",
    ),
    one(
      "second",
      "Second Largest",
      "easy",
      "Return the second largest **different** value in `prices`, or -1 if there is none.",
      (l) => [...new Set(l)].sort((a, b) => b - a)[1] ?? -1,
      undefined,
      "Keep the largest and the second largest. A new largest pushes the old one down.",
    ),
    one(
      "third",
      "Third Largest",
      "medium",
      "Return the third largest **different** value in `prices`, or -1 if there is none.",
      (l) => [...new Set(l)].sort((a, b) => b - a)[2] ?? -1,
      undefined,
      "Three variables and a careful order of comparisons.",
    ),
    one(
      "missing-steps",
      "How Many Steps to Rise?",
      "medium",
      "In one step you may add 1 to one number. Return the fewest steps after which each number in `prices` is greater than the one before it.",
      (l) => {
        let steps = 0,
          last = -Infinity;
        for (const p of l) {
          const now = Math.max(p, last + 1);
          steps += now - p;
          last = now;
        }
        return steps;
      },
      undefined,
      "Raise a number only as far as you must: one more than the number before it, after its own steps.",
    ),
  ];
};

/* --------------------------------------------------------------------------- Votes and places */

const places = (): Problem[] => {
  const list = [
    problem<[number[]]>({
      slug: "arr-place-missing",
      title: "The Missing Number",
      level: "easy",
      module: 2,
      tags: ["arrays", "maths"],
      text: "`nums` holds all numbers from 0 to n except one, in any order, and has n entries. Return the missing one.",
      name: "missing",
      params: [
        [
          "nums",
          "int[]",
          {
            say: "different numbers from 0 to n, n of them, n up to 1,000",
            small: (r) => {
              const s = r.int(5, 8);
              const l = r.shuffle(Array.from({ length: s + 1 }, (_, i) => i));
              return l.slice(1);
            },
            big: (r) => r.shuffle(Array.from({ length: 1000 }, (_, i) => i)).slice(1),
            edges: [[0], [1]],
          },
        ],
      ],
      returns: "int",
      solve: (l) =>
        Array.from({ length: l.length + 1 }, (_, i) => i).find((v) => !l.includes(v)) ?? 0,
      hints: [
        "What would the sum be if nothing were missing?",
        "The numbers from 0 to n add up to n(n + 1) / 2.",
        "The difference is your answer.",
      ],
      mistake: "Sorting first: it works, but costs more than it must.",
      aim: "O(n), without extra memory",
    }),
    problem<[number[]]>({
      slug: "arr-place-first-missing",
      title: "The First Missing Positive",
      level: "hard",
      module: 2,
      tags: ["arrays", "placing"],
      text: "Return the smallest whole number from 1 on that isn't in `nums`.",
      name: "first_missing",
      params: [["nums", "int[]", ints(-4, 12, { small: [6, 9] })]],
      returns: "int",
      solve: (l) => {
        let v = 1;
        while (l.includes(v)) v += 1;
        return v;
      },
      hints: [
        "The answer lies between 1 and n + 1. Everything else in the list doesn't matter.",
        "Let the number v live at index v - 1: swap until every number that can is at home.",
        "The first index with a wrong guest gives the answer.",
      ],
      mistake: "Swapping forever when two equal numbers want the same place.",
      aim: "O(n)",
    }),
    problem<[number[]]>({
      slug: "arr-place-majority",
      title: "More Than Half",
      level: "easy",
      module: 2,
      tags: ["arrays", "voting"],
      text: "Return the number that fills more than half of `nums`, or -1 if there is none.",
      name: "majority",
      params: [
        [
          "nums",
          "int[]",
          {
            ...ints(0, 2, { small: [7, 9] }),
            small: (r) => r.many(r.int(6, 9), () => (r.next() < 0.6 ? 7 : r.int(1, 4))),
            big: (r) => r.many(1000, () => (r.next() < 0.55 ? 9 : r.int(1, 4))),
          },
        ],
      ],
      returns: "int",
      solve: (l) => l.find((v) => l.filter((w) => w === v).length * 2 > l.length) ?? -1,
      hints: [
        "Let two different numbers cancel each other. Who can be left?",
        "Keep a candidate and a counter: the same number adds 1, another takes 1 away.",
        "At the end, count the candidate once more: maybe nobody has more than half.",
      ],
      mistake: "Trusting the candidate without counting it again.",
      aim: "O(n), without extra memory",
    }),
    problem<[number[]]>({
      slug: "arr-place-third",
      title: "More Than a Third",
      level: "medium",
      module: 2,
      tags: ["arrays", "voting"],
      text: "Return all numbers that fill more than a third of `nums`, in ascending order.",
      name: "more_than_third",
      params: [["nums", "int[]", ints(1, 4, { small: [7, 10] })]],
      returns: "int[]",
      solve: (l) =>
        [...new Set(l)]
          .filter((v) => l.filter((w) => w === v).length * 3 > l.length)
          .sort((a, b) => a - b),
      hints: [
        "How many such numbers can there be at most?",
        "Keep two candidates with two counters. A number that is neither takes one from both.",
        "Count both once more at the end.",
      ],
      mistake: "Letting both places hold the same candidate.",
      aim: "O(n), without extra memory",
    }),
    problem<[number[]]>({
      slug: "arr-place-duplicate",
      title: "The One That's There Twice",
      level: "medium",
      module: 2,
      tags: ["arrays", "placing"],
      text: "`nums` holds n + 1 numbers from 1 to n, so at least one repeats. Exactly one number does, two or more times. Return it.",
      name: "find_duplicate",
      params: [
        [
          "nums",
          "int[]",
          {
            say: "n + 1 numbers from 1 to n, one of them repeated",
            small: (r) => {
              const s = r.int(4, 7);
              const l = Array.from({ length: s }, (_, i) => i + 1);
              return r.shuffle([...l, r.pick(l)]);
            },
            big: (r) => {
              const l = Array.from({ length: 900 }, (_, i) => i + 1);
              return r.shuffle([...l, r.pick(l)]);
            },
            edges: [[1, 1]],
          },
        ],
      ],
      returns: "int",
      solve: (l) => l.find((v, i) => l.indexOf(v) !== i) ?? 0,
      hints: [
        "Read the list as a map: from index i you may walk to index nums[i].",
        "Two indexes lead to the same place, so the walk runs into a loop.",
        "A slow and a fast walker meet inside it; a second walk from the start finds its entrance.",
      ],
      mistake: "Changing the list, when an interviewer asked you not to.",
      aim: "O(n), without extra memory",
    }),
    problem<[number[]]>({
      slug: "arr-place-all-missing",
      title: "Everybody Who's Missing",
      level: "easy",
      module: 2,
      tags: ["arrays", "placing"],
      text: "`nums` has n numbers from 1 to n; some may repeat. Return all numbers from 1 to n that aren't there, in ascending order.",
      name: "all_missing",
      params: [
        [
          "nums",
          "int[]",
          {
            say: "n numbers from 1 to n, n up to 1,000",
            small: (r) => {
              const s = r.int(6, 9);
              return r.many(s, () => r.int(1, s));
            },
            big: (r) => r.many(900, () => r.int(1, 900)),
            edges: [[1], [2, 2]],
          },
        ],
      ],
      returns: "int[]",
      solve: (l) => l.flatMap((_, i) => (l.includes(i + 1) ? [] : [i + 1])),
      hints: [
        "A list of n yes-or-no marks is enough.",
        "Without extra memory: mark the number v by making the entry at index v - 1 negative.",
        "Places that are still positive are the answer.",
      ],
      mistake: "Off by one between the number and its index.",
      aim: "O(n)",
    }),
  ];
  return list;
};

/* ------------------------------------------------------------------------ Arithmetic on lists */

const arithmetic = (): Problem[] => {
  const digitsGen = {
    say: "1 to 200 digits, the first one isn't 0",
    small: (r: { int: (a: number, b: number) => number }) =>
      Array.from({ length: r.int(3, 6) }, (_, i) =>
        i ? (r.int(0, 2) ? 9 : r.int(0, 9)) : r.int(1, 9),
      ),
    big: (r: { int: (a: number, b: number) => number }) =>
      Array.from({ length: 200 }, (_, i) => r.int(i ? 0 : 1, 9)),
    edges: [[9], [9, 9, 9]],
  };
  const toBig = (l: number[]) => BigInt(l.join(""));
  const toDigits = (v: bigint) => [...v.toString()].map(Number);
  const onDigits = (
    id: string,
    name: string,
    text: string,
    run: (v: bigint, k: bigint) => bigint,
    hint: string,
  ) =>
    problem<[number[], number]>({
      slug: `arr-digits-${id}`,
      title: name,
      level: "medium",
      module: 2,
      tags: ["arrays", "carrying"],
      text: `\`digits\` holds the digits of a large number, the highest first. ${text} Return the digits of the result. The number may be too large for any number type.`,
      name: "solve",
      params: [
        ["digits", "int[]", digitsGen],
        ["k", "int", whole(1, 30, 1000)],
      ],
      returns: "int[]",
      solve: (l, k) => toDigits(run(toBig(l), BigInt(k))),
      hints: [
        "Do it as on paper, from the last digit to the first.",
        hint,
        "When the digits run out and something is still carried, new digits go to the front.",
      ],
      mistake: "Turning the list into a number: 200 digits don't fit.",
      aim: "O(n)",
    });
  return [
    onDigits(
      "add",
      "Add a Small Number",
      "Add `k` to it.",
      (v, k) => v + k,
      "Add k to the last digit. The remainder by 10 stays, the rest is carried.",
    ),
    onDigits(
      "times",
      "Multiply a Long Number",
      "Multiply it by `k`.",
      (v, k) => v * k,
      "Each digit times k plus what's carried: keep the remainder by 10.",
    ),
    onDigits(
      "minus",
      "Take Away a Small Number",
      "Take `k % 9 + 1` away from it. It's never negative: a number too small gives 0.",
      (v, k) => {
        const w = v - ((k % 9n) + 1n);
        return w < 0n ? 0n : w;
      },
      "Borrow from the digit before when a digit is too small. A 0 at the front goes away.",
    ),
    onDigits(
      "divide",
      "Share a Long Number",
      "Divide it by `k` and drop the remainder.",
      (v, k) => v / k,
      "From the left: the remainder so far times 10, plus the next digit. Zeros at the front go away.",
    ),
    problem<[number[], number]>({
      slug: "arr-digits-mod",
      title: "Remainder of a Long Number",
      level: "easy",
      module: 2,
      tags: ["arrays", "remainders"],
      text: "`digits` holds the digits of a large number, the highest first. Return its remainder when it's divided by `k`.",
      name: "remainder",
      params: [
        ["digits", "int[]", digitsGen],
        ["k", "int", whole(2, 30, 1000)],
      ],
      returns: "int",
      solve: (l, k) => Number(toBig(l) % BigInt(k)),
      hints: [
        "You never need the whole number.",
        "Keep only the remainder: times 10, plus the next digit, remainder again.",
        "One walk from the left.",
      ],
      mistake: "Building the number, which overflows.",
      aim: "O(n)",
    }),
    problem<[number[], number[]]>({
      slug: "arr-digits-sum-two",
      title: "Add Two Long Numbers",
      level: "medium",
      module: 2,
      tags: ["arrays", "carrying"],
      text: "Two large numbers arrive as lists of digits, the highest first. Return the digits of their sum.",
      name: "add",
      params: [
        ["a", "int[]", digitsGen],
        ["b", "int[]", digitsGen],
      ],
      returns: "int[]",
      solve: (a, b) => toDigits(toBig(a) + toBig(b)),
      hints: [
        "Start at both ends and walk to the left.",
        "A list that has run out counts as zeros.",
        "Don't forget the last carry.",
      ],
      mistake: "Stopping when the shorter list ends.",
      aim: "O(n)",
    }),
    problem<[number[], number[]]>({
      slug: "arr-digits-times-two",
      title: "Multiply Two Long Numbers",
      level: "hard",
      module: 2,
      tags: ["arrays", "carrying"],
      text: "Two large numbers arrive as lists of digits, the highest first. Return the digits of their product.",
      name: "multiply",
      params: [
        ["a", "int[]", digitsGen],
        ["b", "int[]", digitsGen],
      ],
      returns: "int[]",
      solve: (a, b) => toDigits(toBig(a) * toBig(b)),
      hints: [
        "The digit at i times the digit at j lands at the places i + j and i + j + 1.",
        "Add up all products first; carry afterwards.",
        "The product has as many digits as both together, or one fewer.",
      ],
      mistake: "Leaving a 0 at the front.",
      aim: "O(n × m)",
    }),
  ];
};

export const ARRAYS: Family[] = [
  family("dsa_arrays", "One pass with a rule", onePass),
  family("dsa_arrays", "A number and its neighbours", neighbours),
  family("dsa_arrays", "Runs", pairRuns),
  family("dsa_arrays", "Running answers", running),
  family("dsa_arrays", "Range questions", rangeQuestions),
  family("dsa_arrays", "Rearranging", arrange),
  family("dsa_arrays", "Prices over time", trades),
  family("dsa_arrays", "Votes and places", places),
  family("dsa_arrays", "Long numbers", arithmetic),
  family("dsa_arrays", "Best stretch", bestStretch),
  family("dsa_arrays", "Lines of a grid", lines),
  family("dsa_arrays", "Walking and turning a grid", walks),
];
