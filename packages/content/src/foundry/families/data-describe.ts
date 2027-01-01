import type { Difficulty, JsonValue, SolveType } from "@witness/shared";
import {
  family,
  ints,
  made,
  problem,
  sum,
  whole,
  type Family,
  type Gen,
  type Problem,
  type Rng,
  type Spec,
} from "../kit.js";

/** An analyst's sums in code: describing, comparing, following customers, and looking ahead. */

export const one = <A extends JsonValue[]>(
  slug: string,
  title: string,
  level: Difficulty,
  module: number,
  tags: string[],
  text: string | string[],
  params: Spec<A>["params"],
  returns: SolveType,
  solve: (...args: A) => JsonValue,
  hints: [string, string, string],
  mistake: string,
  more: Partial<Spec<A>> = {},
) =>
  problem<A>({
    slug,
    title,
    level,
    module,
    tags,
    text,
    name: "solve",
    params,
    returns,
    solve,
    hints,
    mistake,
    ...more,
  });
export const nums = (low: number, high: number, least = 1): Gen<number[]> =>
  ints(low, high, { least, small: [Math.max(5, least), 8], most: 500 });
export const mean = (v: number[]) => sum(v) / v.length;
export const sorted = (v: number[]) => [...v].sort((a, b) => a - b);
export const median = (v: number[]) => {
  const s = sorted(v),
    m = s.length >> 1;
  return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
};
export const variance = (v: number[], less = 0) => {
  const m = mean(v);
  return sum(v.map((x) => (x - m) ** 2)) / (v.length - less);
};
/** The value at a share of the way through the sorted list, between two neighbours if need be. */
export const quantile = (v: number[], q: number) => {
  const s = sorted(v),
    at = q * (s.length - 1),
    i = Math.floor(at);
  return (s[i] ?? 0) + (at - i) * ((s[i + 1] ?? s[i] ?? 0) - (s[i] ?? 0));
};
const FIVE = "Answers with decimals are compared up to five places.";
/** Rows of [group, value]. */
export const groupRows = (
  groups: number,
  low: number,
  high: number,
  say = "rows",
): Gen<number[][]> =>
  made(
    `1 to 400 ${say} [group, value], groups from 1 to ${groups}, values from ${low} to ${high}`,
    (r: Rng, big: boolean) =>
      r.many(big ? 300 : r.int(6, 8), () => [
        r.int(1, big ? groups : Math.min(groups, 3)),
        r.int(low, big ? high : Math.min(high, low + 40)),
      ]),
    [[[1, high]]],
  );
export const byGroup = (rows: number[][]) => {
  const m = new Map<number, number[]>();
  for (const [k = 0, v = 0] of rows) {
    const l = m.get(k);
    if (l) l.push(v);
    else m.set(k, [v]);
  }
  return [...m].sort((a, b) => a[0] - b[0]);
};
const whichMax = <T>(l: T[], f: (x: T) => number): T => l.reduce((a, b) => (f(b) > f(a) ? b : a));

/* ----------------------------------------------------------------------- One column of numbers */

type Measure = {
  id: string;
  name: string;
  level: Difficulty;
  text: string;
  get: (v: number[]) => number;
  least?: number;
  hint: string;
  mistake: string;
  module?: number;
};
const tukey = (v: number[]) => {
  const a = quantile(v, 0.25),
    b = quantile(v, 0.75);
  return [a - 1.5 * (b - a), b + 1.5 * (b - a)] as const;
};
const QUART =
  "A quartile stands at the place q × (n − 1) of the sorted list, counted from 0; between two values take the matching point between them.";
const MEASURES: Measure[] = [
  {
    id: "mean",
    name: "The Average Order",
    level: "easy",
    text: "the mean of the values",
    get: mean,
    hint: "Add them up and divide by how many there are.",
    mistake: "Dividing whole numbers and losing the decimals.",
  },
  {
    id: "median",
    name: "The Order in the Middle",
    level: "easy",
    text: "the median: the middle of the sorted values, or the mean of the two in the middle",
    get: median,
    hint: "Sort first. Is the number of values odd or even?",
    mistake: "Taking the middle of the unsorted list.",
  },
  {
    id: "gap",
    name: "Mean Against Median",
    level: "easy",
    text: "the mean minus the median: far above 0 means that a few large values pull the mean up",
    get: (v) => mean(v) - median(v),
    hint: "Two functions you already have, one minus the other.",
    mistake: "Turning the sign round.",
  },
  {
    id: "range",
    name: "From Smallest to Largest",
    level: "easy",
    text: "the largest value minus the smallest",
    get: (v) => Math.max(...v) - Math.min(...v),
    hint: "One pass can find both.",
    mistake: "Starting the smallest at 0.",
  },
  {
    id: "sd",
    name: "The Usual Distance From the Mean",
    level: "medium",
    text: "the standard deviation: the root of the mean of the squared distances from the mean (divide by n)",
    get: (v) => Math.sqrt(variance(v)),
    hint: "Mean, distances, squares, their mean, root.",
    mistake: "Dividing by n − 1: that's for a sample.",
  },
  {
    id: "sample-sd",
    name: "The Spread of a Sample",
    level: "medium",
    least: 2,
    text: "the sample standard deviation: the root of the sum of squared distances from the mean divided by n − 1",
    get: (v) => Math.sqrt(variance(v, 1)),
    hint: "The same as before, with n − 1.",
    mistake: "Using n although the data is only a sample.",
  },
  {
    id: "cv",
    name: "Spread in Percent of the Mean",
    level: "medium",
    text: "the coefficient of variation: 100 × the standard deviation (divide by n) / the mean. The mean is never 0",
    get: (v) => (100 * Math.sqrt(variance(v))) / mean(v),
    hint: "It makes rupees and kilograms comparable.",
    mistake: "Comparing two plain spreads of different sizes.",
  },
  {
    id: "iqr",
    name: "The Middle Half",
    level: "medium",
    text: `the third quartile minus the first. ${QUART}`,
    get: (v) => quantile(v, 0.75) - quantile(v, 0.25),
    hint: "Write one function for any share q and call it twice.",
    mistake: "Rounding the place to a whole index.",
  },
  {
    id: "p90",
    name: "Nine of Ten Are Below",
    level: "medium",
    text: "the 90th percentile. It stands at the place 0.9 × (n − 1) of the sorted list, counted from 0; between two values take the matching point between them",
    get: (v) => quantile(v, 0.9),
    hint: "The place is seldom a whole number: its decimals say how far to go to the next value.",
    mistake: "Taking 90% of the largest value.",
  },
  {
    id: "mad",
    name: "A Spread That Ignores Extremes",
    level: "medium",
    text: "the median of the distances from the median",
    get: (v) => {
      const m = median(v);
      return median(v.map((x) => Math.abs(x - m)));
    },
    hint: "Median, distances, median again.",
    mistake: "Mixing mean and median.",
  },
  {
    id: "trimmed",
    name: "Leave Out the Extremes",
    level: "medium",
    least: 5,
    text: "the mean after the smallest 20% and the largest 20% of the values are left out (the number on each side rounded down)",
    get: (v) => {
      const k = Math.floor(v.length / 5);
      return mean(sorted(v).slice(k, v.length - k));
    },
    hint: "Sort, cut k = n / 5 from each end, take the mean.",
    mistake: "Cutting 20% altogether instead of on each side.",
  },
  {
    id: "outliers",
    name: "How Many Stand Apart?",
    level: "medium",
    text: `how many values lie more than 1.5 × IQR below the first quartile or above the third. ${QUART}`,
    get: (v) => {
      const [a, b] = tukey(v);
      return v.filter((x) => x < a || x > b).length;
    },
    hint: "Work out the two fences, then count what's outside.",
    mistake: "Counting values that lie exactly on a fence.",
  },
  {
    id: "clean-mean",
    name: "The Mean Without Outliers",
    level: "hard",
    text: `the mean of the values that aren't outliers: those between the first quartile − 1.5 × IQR and the third + 1.5 × IQR, both included. ${QUART}`,
    get: (v) => {
      const [a, b] = tukey(v);
      return mean(v.filter((x) => x >= a && x <= b));
    },
    hint: "The fences come from all values; filter once.",
    mistake: "Working out the fences anew after each removal.",
  },
  {
    id: "zmax",
    name: "The Most Unusual Value",
    level: "hard",
    text: "the largest distance from the mean, measured in standard deviations (divide by n); 0 if all values are equal",
    get: (v) => {
      const s = Math.sqrt(variance(v)),
        m = mean(v);
      return s ? Math.max(...v.map((x) => Math.abs(x - m) / s)) : 0;
    },
    hint: "The z-score of a value is (value − mean) / spread.",
    mistake: "Dividing by a spread of 0.",
  },
  {
    id: "skew",
    name: "Which Way Does It Lean?",
    level: "hard",
    text: "the skewness: the mean of ((value − mean) / standard deviation)³, with n in the standard deviation; 0 if all values are equal",
    get: (v) => {
      const s = Math.sqrt(variance(v)),
        m = mean(v);
      return s ? mean(v.map((x) => ((x - m) / s) ** 3)) : 0;
    },
    hint: "Third powers keep the sign: a long tail to the right gives a positive number.",
    mistake: "Squaring, which loses the direction.",
  },
  {
    id: "gini",
    name: "How Unequal Is It?",
    level: "hard",
    text: "the Gini coefficient: with the values sorted from small to large and i from 1 to n, (2 × the sum of i × value) / (n × the sum of the values) − (n + 1) / n",
    get: (v) => {
      const s = sorted(v),
        n = v.length;
      return (2 * sum(s.map((x, i) => (i + 1) * x))) / (n * sum(s)) - (n + 1) / n;
    },
    hint: "0 means that all have the same; near 1 one has nearly everything.",
    mistake: "Forgetting to sort.",
  },
];
const measures = (): Problem[] =>
  MEASURES.map((m) =>
    one<[number[]]>(
      `one-${m.id}`,
      m.name,
      m.level,
      ["easy"].includes(m.level) ? 1 : 2,
      ["statistics", "summaries"],
      [`\`values\` are the amounts of some orders. Return ${m.text}.`, FIVE],
      [["values", "int[]", nums(1, 500, m.least)]],
      "double",
      (v) => m.get(v),
      [
        m.hint,
        "Try it by hand on the first example.",
        "Compare with your spreadsheet: it has a function for this.",
      ],
      m.mistake,
    ),
  );

/* ------------------------------------------------------------------------- Groups and shares */

const STATS = [
  { id: "mean", name: "Mean", get: mean },
  { id: "median", name: "Median", get: median },
  { id: "sum", name: "Total", get: sum },
  { id: "spread", name: "Range", get: (v: number[]) => Math.max(...v) - Math.min(...v) },
];
const segments = (): Problem[] => [
  ...STATS.map((s) =>
    one<[number[][]]>(
      `seg-best-${s.id}`,
      `The Segment With the Highest ${s.name}`,
      s.id === "sum" ? "easy" : "medium",
      3,
      ["segments", "grouping"],
      `Rows are [segment, amount]. Return the segment whose amounts have the highest ${s.name.toLowerCase()}; of equal ones, the smallest number.`,
      [["rows", "int[][]", groupRows(12, 1, 300)]],
      "int",
      (rows) => whichMax(byGroup(rows), ([, v]) => s.get(v))[0],
      [
        "Collect the amounts of each segment.",
        `Then one ${s.name.toLowerCase()} for each.`,
        "Go through the segments in ascending order and replace only what's strictly better.",
      ],
      "Being fooled by a segment with one row: look at the counts as well.",
    ),
  ),
  one<[number[][]]>(
    "seg-share",
    "Each Segment's Share",
    "easy",
    3,
    ["segments", "shares"],
    "Rows are [segment, amount]. Return `[segment, share]` for each segment, ascending, where share is its part of the total in percent, rounded down.",
    [["rows", "int[][]", groupRows(12, 1, 300)]],
    "int[][]",
    (rows) => {
      const t = sum(rows.map((r) => r[1] ?? 0));
      return byGroup(rows).map(([k, v]) => [k, Math.floor((100 * sum(v)) / t)]);
    },
    [
      "The total of everything first.",
      "100 × part / total, in whole numbers.",
      "Because of rounding the shares may add up to less than 100.",
    ],
    "Rounding before multiplying by 100.",
  ),
  one<[number[], number]>(
    "pareto",
    "Which Few Make the Most?",
    "medium",
    4,
    ["pareto", "sorting"],
    "`sales` holds the sales of each product. How many products, taken from the best-selling down, are needed to reach at least `percent` percent of all sales?",
    [
      ["sales", "int[]", nums(1, 1000)],
      ["percent", "int", whole(1, 90, 100)],
    ],
    "int",
    (v, p) => {
      const s = sorted(v).reverse(),
        t = sum(v);
      let run = 0,
        n = 0;
      for (const x of s) {
        if (run * 100 >= p * t) break;
        run += x;
        n += 1;
      }
      return n;
    },
    [
      "Sort from large to small.",
      "Add until the share is reached.",
      "Compare run × 100 with percent × total: no decimals needed.",
    ],
    "Going up to “more than” instead of “at least”.",
  ),
  one<[number[]]>(
    "abc",
    "A, B and C Products",
    "medium",
    4,
    ["pareto", "classes"],
    "Sort the products by sales, from large to small. A product is A if the sales before it are below 80% of the total, B if they're below 95%, else C. Return how many there are of each: `[A, B, C]`.",
    [["sales", "int[]", nums(1, 1000)]],
    "int[]",
    (v) => {
      const t = sum(v),
        out = [0, 0, 0];
      let run = 0;
      for (const x of sorted(v).reverse()) {
        const i = run * 100 < 80 * t ? 0 : run * 100 < 95 * t ? 1 : 2;
        out[i] = (out[i] ?? 0) + 1;
        run += x;
      }
      return out;
    },
    [
      "Keep the sum of what came before.",
      "Compare it with 80% and 95% of the total.",
      "The best product is always A.",
    ],
    "Including the product itself in the sum before.",
  ),
  one<[number[][], number[][]]>(
    "simpson",
    "Better in Every Part, Worse as a Whole",
    "hard",
    5,
    ["Simpson's paradox", "segments"],
    "`a` and `b` hold for each segment [successes, tries] of two ways of doing something, segment by segment. Return true if one way has a strictly higher rate in every segment, while the other has the strictly higher rate over everything.",
    [
      [
        "a",
        "int[][]",
        made(
          "1 to 20 pairs [successes, tries], 1 ≤ tries ≤ 1,000",
          (r: Rng, big: boolean) =>
            r.next() < 0.6 && !big
              ? [
                  [r.int(78, 82), 90],
                  [r.int(190, 195), 265],
                ]
              : r.many(3, () => {
                  const n = r.int(5, 100);
                  return [r.int(0, n), n];
                }),
          [
            [
              [81, 87],
              [192, 263],
            ],
          ],
        ),
      ],
      [
        "b",
        "int[][]",
        made(
          "as many pairs",
          (r: Rng, big: boolean) =>
            r.next() < 0.7 && !big
              ? [
                  [r.int(230, 236), 272],
                  [r.int(53, 56), 81],
                ]
              : r.many(3, () => {
                  const n = r.int(5, 100);
                  return [r.int(0, n), n];
                }),
          [
            [
              [234, 270],
              [55, 80],
            ],
          ],
        ),
      ],
    ],
    "bool",
    (a, b) => {
      const c = (x: number[], y: number[]) =>
        Math.sign((x[0] ?? 0) * (y[1] ?? 1) - (y[0] ?? 0) * (x[1] ?? 1));
      const all = (l: number[][]) => [sum(l.map((r) => r[0] ?? 0)), sum(l.map((r) => r[1] ?? 0))];
      const parts = a.map((x, i) => c(x, b[i] ?? [0, 1])),
        whole_ = c(all(a), all(b));
      return [1, -1].some((s) => parts.every((p) => p === s) && whole_ === -s);
    },
    [
      "Compare the rates segment by segment.",
      "Then add up successes and tries, and compare again.",
      "Compare fractions by multiplying crosswise.",
    ],
    "Averaging the rates instead of adding up the numbers.",
    {
      fit: (args) => {
        const n = Math.min(args[0].length, args[1].length);
        args[0] = args[0].slice(0, n);
        args[1] = args[1].slice(0, n);
        return args;
      },
    },
  ),
  one<[number[], number[]]>(
    "driver",
    "Who Caused the Drop?",
    "medium",
    5,
    ["root cause", "comparison"],
    "`before` and `after` are the sales of each region in two months. Return the region (counted from 0) that contributed most to the change of the total: the one with the largest change in the same direction as the total. If the total didn't change, return -1. Of equal ones, the first.",
    [
      ["before", "int[]", nums(0, 500, 2)],
      ["after", "int[]", nums(0, 500, 2)],
    ],
    "int",
    (a, b) => {
      const d = a.map((x, i) => (b[i] ?? 0) - x),
        t = Math.sign(sum(d));
      if (!t) return -1;
      const s = d.map((x) => x * t);
      return s.indexOf(Math.max(...s));
    },
    [
      "One change for each region.",
      "The sign of the total says which way to look.",
      "A region that grew can't explain a fall.",
    ],
    "Taking the largest percentage: a tiny region may double and mean nothing.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[number[], number[], number[], number[]]>(
    "mix-rate",
    "Price or Quantity?",
    "hard",
    5,
    ["root cause", "decomposition"],
    "For each product you know units and price in two months: `u1`, `p1`, `u2`, `p2`. Split the change of the revenue into `[volume, price]`: volume = the sum of (u2 − u1) × p1, price = the sum of (p2 − p1) × u2.",
    [
      ["u1", "int[]", nums(0, 50, 2)],
      ["p1", "int[]", nums(1, 90, 2)],
      ["u2", "int[]", nums(0, 50, 2)],
      ["p2", "int[]", nums(1, 90, 2)],
    ],
    "int[]",
    (a, p, b, q) => [
      sum(a.map((x, i) => ((b[i] ?? 0) - x) * (p[i] ?? 0))),
      sum(a.map((_, i) => ((q[i] ?? 0) - (p[i] ?? 0)) * (b[i] ?? 0))),
    ],
    [
      "The two parts must add up to the whole change.",
      "First change the units at the old price, then the price at the new units.",
      "Check: volume + price = new revenue − old revenue.",
    ],
    "Using the new price for both parts: the change is counted twice.",
    {
      fit: (args) => {
        const n = Math.min(...args.map((x) => x.length));
        return args.map((x) => x.slice(0, n)) as typeof args;
      },
    },
  ),
  one<[number[][]]>(
    "crosstab",
    "Count in Two Directions",
    "medium",
    3,
    ["cross table"],
    "Rows are [row, column], both from 0 to 4. Return the table of counts with 5 rows and 5 columns.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 400 pairs from 0 to 4",
          (r: Rng, big: boolean) =>
            r.many(big ? 300 : r.int(6, 9), () => [r.int(0, 4), r.int(0, 4)]),
          [[[0, 0]]],
        ),
      ],
    ],
    "int[][]",
    (rows) => {
      const t = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
      for (const [a = 0, b = 0] of rows) {
        const line = t[a];
        if (line) line[b] = (line[b] ?? 0) + 1;
      }
      return t;
    },
    [
      "Begin with a table of zeros.",
      "Each pair raises one cell.",
      "Make five separate rows, not five times the same one.",
    ],
    "`[[0] * 5] * 5` in Python: all rows are one list.",
  ),
];

/* ------------------------------------------------------------------------- Change over time */

const monthly = nums(10, 900, 2);
const change = (): Problem[] => [
  one<[number[]]>(
    "mom",
    "Month Over Month",
    "easy",
    4,
    ["growth"],
    "`sales` holds one number for each month. Return the change from each month to the next in percent, rounded down (−7.5 becomes −8).",
    [["sales", "int[]", monthly]],
    "int[]",
    (v) => v.slice(1).map((x, i) => Math.floor((100 * (x - (v[i] ?? 1))) / (v[i] ?? 1))),
    [
      "Divide by the earlier month.",
      "There's one answer fewer than months.",
      "Rounding down goes towards minus infinity.",
    ],
    "Dividing by the new month.",
  ),
  one<[number[]]>(
    "best-month",
    "The Strongest Jump",
    "easy",
    4,
    ["growth"],
    "Return the index of the month with the highest growth in percent over the month before; of equal ones, the first.",
    [["sales", "int[]", monthly]],
    "int",
    (v) => {
      let best = 1;
      for (let i = 2; i < v.length; i += 1)
        if ((v[i] ?? 0) * (v[best - 1] ?? 1) > (v[best] ?? 0) * (v[i - 1] ?? 1)) best = i;
      return best;
    },
    [
      "Growth is new / old.",
      "Compare fractions by multiplying crosswise.",
      "Index 0 has nothing before it.",
    ],
    "Taking the largest difference in rupees.",
  ),
  one<[number, number, number]>(
    "cagr",
    "Growth per Year",
    "medium",
    4,
    ["growth", "roots"],
    [
      "Sales grew from `first` to `last` in `years` years. Return the steady yearly growth in percent that leads from one to the other: 100 × ((last / first)^(1 / years) − 1).",
      FIVE,
    ],
    [
      ["first", "int", whole(10, 500, 100000)],
      ["last", "int", whole(10, 900, 1000000)],
      ["years", "int", whole(1, 8, 30)],
    ],
    "double",
    (a, b, n) => 100 * ((b / a) ** (1 / n) - 1),
    [
      "Growth multiplies, so the mean of it is a root.",
      "In Python: ** (1 / years).",
      "Doubling in ten years is 7.18% a year, not 10%.",
    ],
    "Dividing the whole growth by the years.",
  ),
  one<[number[]]>(
    "index100",
    "Everything Starts at 100",
    "easy",
    4,
    ["index", "comparison"],
    "Return `values` as an index: the first one becomes 100, the others keep their proportion, rounded down.",
    [["values", "int[]", monthly]],
    "int[]",
    (v) => v.map((x) => Math.floor((100 * x) / (v[0] ?? 1))),
    [
      "Multiply by 100, divide by the first.",
      "Now two series of very different size fit on one chart.",
      "The first one is always 100.",
    ],
    "Dividing by the largest.",
  ),
  one<[number[]]>(
    "yoy",
    "Against the Same Month Last Year",
    "medium",
    4,
    ["growth", "seasons"],
    "`sales` holds at least 13 months. Return for each month from the 13th on the change against the same month a year before, in percent, rounded down.",
    [["sales", "int[]", nums(10, 900, 13)]],
    "int[]",
    (v) => v.slice(12).map((x, i) => Math.floor((100 * (x - (v[i] ?? 1))) / (v[i] ?? 1))),
    [
      "Look twelve places back.",
      "It takes the seasons out of the comparison.",
      "December against November says little.",
    ],
    "Looking back 11 or 13 places.",
  ),
  one<[number[], number]>(
    "moving",
    "Smooth the Line",
    "easy",
    4,
    ["moving average"],
    "Return the sums of each `k` neighbouring values (a moving average is this divided by k).",
    [
      ["values", "int[]", nums(0, 200, 3)],
      ["k", "int", whole(1, 3, 3)],
    ],
    "int[]",
    (v, k) => v.slice(k - 1).map((_, i) => sum(v.slice(i, i + k))),
    [
      "The first window ends at index k − 1.",
      "Add the new one, take away the oldest.",
      "The larger k, the smoother and the later.",
    ],
    "Adding up each window from scratch for large k.",
  ),
  one<[number[]]>(
    "streak",
    "The Longest Rise",
    "easy",
    4,
    ["runs"],
    "Return the largest number of months in a row in which the sales were higher than in the month before.",
    [["sales", "int[]", nums(1, 60, 2)]],
    "int",
    (v) => {
      let best = 0,
        run = 0;
      for (let i = 1; i < v.length; i += 1) {
        run = (v[i] ?? 0) > (v[i - 1] ?? 0) ? run + 1 : 0;
        best = Math.max(best, run);
      }
      return best;
    },
    ["Count up while it rises.", "Back to 0 when it doesn't.", "Equal isn't higher."],
    "Counting the months instead of the rises.",
  ),
  one<[number[]]>(
    "ytd",
    "The Year So Far",
    "easy",
    4,
    ["running total"],
    "`sales` holds months from January on, over several years. Return for each month the sum from January of its year up to it.",
    [["sales", "int[]", nums(0, 300)]],
    "int[]",
    (v) => {
      let t = 0;
      return v.map((x, i) => (t = i % 12 ? t + x : x));
    },
    ["A running total …", "… that starts anew every twelve months.", "index % 12 == 0 is January."],
    "Running on over the new year.",
  ),
];

/* ------------------------------------------------------------------------ Customers followed */

const EVENTS: Gen<number[][]> = made(
  "1 to 400 pairs [user, week], users from 1 to 60, weeks from 0 to 11",
  (r: Rng, big: boolean) =>
    r.many(big ? 350 : r.int(9, 12), () => [r.int(1, big ? 60 : 4), r.int(0, big ? 11 : 4)]),
  [[[1, 0]]],
);
const weeksOf = (rows: number[][]) => {
  const m = new Map<number, Set<number>>();
  for (const [u = 0, w = 0] of rows) {
    const s = m.get(u) ?? new Set<number>();
    s.add(w);
    m.set(u, s);
  }
  return m;
};
const FUNNEL: Gen<string[]> = made(
  '1 to 300 texts "user step", in order of time; the steps are visit, cart, address, pay',
  (r: Rng, big: boolean) => {
    const out: string[] = [];
    const S = ["visit", "cart", "address", "pay"];
    const left = r.many(big ? 60 : r.int(3, 4), (i) => ({
      u: `u${i + 1}`,
      steps: S.slice(0, r.int(1, 4)).filter(() => r.next() < 0.93),
    }));
    while (left.some((x) => x.steps.length)) {
      const x = r.pick(left.filter((y) => y.steps.length));
      out.push(`${x.u} ${x.steps.shift()}`);
      if (r.next() < 0.12) out.push(`${x.u} visit`);
    }
    return out.length ? out : ["u1 visit"];
  },
  [["u1 visit"], ["u1 pay"]],
);
const STEPS = ["visit", "cart", "address", "pay"];
const reached = (l: string[], strict: boolean) => {
  const m = new Map<string, number>();
  const any = new Map<string, Set<string>>();
  for (const x of l) {
    const [u = "", s = ""] = x.split(" ");
    const at = m.get(u) ?? 0;
    if (STEPS[at] === s) m.set(u, at + 1);
    else if (!m.has(u)) m.set(u, at);
    any.set(u, (any.get(u) ?? new Set()).add(s));
  }
  return STEPS.map((s, i) =>
    strict
      ? [...m.values()].filter((v) => v > i).length
      : [...any.values()].filter((v) => v.has(s)).length,
  );
};
const AB: Spec<[number, number, number, number]>["params"] = [
  ["n1", "int", whole(100, 2000, 100000)],
  ["c1", "int", whole(5, 90, 90)],
  ["n2", "int", whole(100, 2000, 100000)],
  ["c2", "int", whole(5, 95, 99)],
];
const zOf = (n1: number, c1: number, n2: number, c2: number) => {
  const p = (c1 + c2) / (n1 + n2);
  return (c2 / n2 - c1 / n1) / Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
};
const TWO =
  "Version A was seen by `n1` people, of whom `c1` bought; version B by `n2`, of whom `c2` bought.";
const product = (): Problem[] => [
  one<[string[]]>(
    "fun-any",
    "How Far Did They Get?",
    "easy",
    2,
    ["funnel"],
    "Return for each of the steps visit, cart, address, pay how many different users did it at least once, in any order.",
    [["events", "string[]", FUNNEL]],
    "int[]",
    (l) => reached(l, false),
    [
      "A set of users for each step.",
      "A user counts once for each step.",
      "Four numbers, also when one is 0.",
    ],
    "Counting events instead of users.",
  ),
  one<[string[]]>(
    "fun-strict",
    "Step by Step",
    "medium",
    2,
    ["funnel"],
    "Return how many users reached each step in the right order: cart counts only after a visit, address only after such a cart, pay only after such an address. Other steps may lie in between.",
    [["events", "string[]", FUNNEL]],
    "int[]",
    (l) => reached(l, true),
    [
      "Remember for each user how far they've got.",
      "Move on only when the next step comes.",
      "The numbers can never rise from step to step.",
    ],
    "Counting a payment without an address.",
  ),
  one<[number[]]>(
    "fun-worst",
    "Where Do We Lose Them?",
    "easy",
    2,
    ["funnel", "conversion"],
    "`counts` are the users at each step of a funnel, never rising, all above 0. Return the index of the step with the worst conversion from the step before; of equal ones, the first.",
    [
      [
        "counts",
        "int[]",
        made(
          "2 to 12 numbers from 1 to 100,000, never rising",
          (r: Rng, big: boolean) => {
            let v = big ? 100000 : r.int(500, 2000);
            return r.many(
              big ? 12 : r.int(4, 5),
              (i) => (v = i ? Math.max(1, Math.floor((v * r.int(20, 95)) / 100)) : v),
            );
          },
          [[5, 5]],
        ),
      ],
    ],
    "int",
    (v) => {
      let at = 1;
      for (let i = 2; i < v.length; i += 1)
        if ((v[i] ?? 0) * (v[at - 1] ?? 1) < (v[at] ?? 0) * (v[i - 1] ?? 1)) at = i;
      return at;
    },
    [
      "Rate = this step / the step before.",
      "The smallest rate loses.",
      "Compare fractions crosswise.",
    ],
    "Looking for the largest loss in people: that's nearly always the first step.",
  ),
  one<[number[], number, number]>(
    "fun-what-if",
    "What Would Repairing It Bring?",
    "medium",
    2,
    ["funnel", "what-if"],
    "`counts` are the users at each step of a funnel, all above 0. The conversion into step `at` rises by `more` percentage points (never above 100%), and all later conversions stay as they are. Return how many reach the last step then, rounded down at the very end.",
    [
      [
        "counts",
        "int[]",
        made(
          "2 to 8 numbers from 1 to 100,000, never rising",
          (r: Rng, big: boolean) => {
            let v = big ? 80000 : r.int(500, 2000);
            return r.many(
              big ? 8 : r.int(3, 4),
              (i) => (v = i ? Math.max(1, Math.floor((v * r.int(20, 95)) / 100)) : v),
            );
          },
          [[100, 50]],
        ),
      ],
      ["at", "int", whole(1, 2, 7)],
      ["more", "int", whole(1, 15, 50)],
    ],
    "int",
    (v, at, more) => {
      const old = (v[at] ?? 0) / (v[at - 1] ?? 1);
      const rate = Math.min(1, old + more / 100);
      return Math.floor(((v[v.length - 1] ?? 0) * rate) / old + 1e-9);
    },
    [
      "Old rate of this step, new rate of this step.",
      "Everything behind it grows by the same factor.",
      "Last step × new rate / old rate.",
    ],
    "Adding the points to the number of people.",
    { fit: ([v, at, m]) => [v, Math.min(at, v.length - 1), m] },
  ),
  one<[number[][], number]>(
    "ret-week",
    "Who Came Back in Week K?",
    "medium",
    3,
    ["retention", "cohorts"],
    "Rows are [user, week] of visits. A user's week 0 is that of the first visit. Return how many users visited again exactly `k` weeks after their first week.",
    [
      ["rows", "int[][]", EVENTS],
      ["k", "int", whole(0, 3, 11)],
    ],
    "int",
    (rows, k) => [...weeksOf(rows).values()].filter((s) => s.has(Math.min(...s) + k)).length,
    ["First week of each user.", "Then look for first + k.", "With k = 0, it's everybody."],
    "Measuring weeks from the calendar instead of from the first visit.",
  ),
  one<[number[][]]>(
    "ret-table",
    "The Cohort Triangle",
    "hard",
    3,
    ["retention", "cohorts"],
    "Rows are [user, week] of visits, weeks from 0 to 11. Users with the same first week are a cohort. Return `[first week, k, users]` for every cohort and every k ≥ 0 in which at least one of its users came back k weeks after the first week (k = 0 is the cohort's size), by first week, then k.",
    [["rows", "int[][]", EVENTS]],
    "int[][]",
    (rows) => {
      const t = new Map<string, number>();
      for (const s of weeksOf(rows).values()) {
        const f = Math.min(...s);
        for (const w of s) {
          const k = `${f},${w - f}`;
          t.set(k, (t.get(k) ?? 0) + 1);
        }
      }
      return [...t]
        .map(([k, n]) => [...k.split(",").map(Number), n])
        .sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0));
    },
    [
      "Sets of weeks for each user.",
      "Count pairs (first week, distance).",
      "Several visits in one week count once.",
    ],
    "Counting visits instead of users.",
  ),
  one<[number[][]]>(
    "ret-churn",
    "Lost Customers",
    "medium",
    3,
    ["churn"],
    "Rows are [user, week] of visits. The last week in the data is now. A user is lost if the last visit was more than 3 weeks ago. Return `[lost users, all users]`.",
    [["rows", "int[][]", EVENTS]],
    "int[]",
    (rows) => {
      const now = Math.max(...rows.map((r) => r[1] ?? 0));
      const l = [...weeksOf(rows).values()].map((s) => Math.max(...s));
      return [l.filter((w) => now - w > 3).length, l.length];
    },
    ["The last week of each user.", "Now is the largest week of all.", "More than 3, not 3."],
    "Counting a user who came exactly 3 weeks ago.",
  ),
  one<[number[][]]>(
    "ret-back",
    "They Came Back After All",
    "hard",
    3,
    ["churn", "gaps"],
    "Rows are [user, week] of visits. A user came back if there's a gap of more than 3 weeks between two of their visits that follow each other. Return how many users did.",
    [["rows", "int[][]", EVENTS]],
    "int",
    (rows) =>
      [...weeksOf(rows).values()].filter((s) => {
        const w = sorted([...s]);
        return w.some((x, i) => i > 0 && x - (w[i - 1] ?? 0) > 3);
      }).length,
    ["Sort the weeks of each user.", "Look at neighbours.", "One gap is enough."],
    "Comparing the first and the last visit only.",
  ),
  one<[number[][]]>(
    "stick",
    "How Sticky Is It?",
    "medium",
    1,
    ["DAU", "metrics"],
    [
      "Rows are [user, day] of visits, days from 0 to 29. Return 100 × (the mean number of different users per day over the 30 days) / (the number of different users of the month).",
      FIVE,
    ],
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 400 pairs [user, day], users from 1 to 50, days from 0 to 29",
          (r: Rng, big: boolean) =>
            r.many(big ? 380 : r.int(7, 9), () => [r.int(1, big ? 50 : 3), r.int(0, 29)]),
          [
            [[1, 0]],
            [
              [1, 0],
              [1, 0],
            ],
          ],
        ),
      ],
    ],
    "double",
    (rows) => {
      const days = new Set(rows.map((r) => r.join())),
        users = new Set(rows.map((r) => r[0]));
      return (100 * (days.size / 30)) / users.size;
    },
    [
      "Different users per day: a set of pairs.",
      "Days without a visit count as 0.",
      "Average daily users / monthly users.",
    ],
    "Dividing by the days that have visits.",
  ),
  one<[number, number, number]>(
    "ltv",
    "What's a Customer Worth?",
    "medium",
    4,
    ["LTV", "metrics"],
    [
      "A customer brings `profit` rupees in each month they stay; each month `lose` percent of those who are left go. Return the profit of an average customer over `months` months, beginning with month 1 in which all are there: the sum of profit × (1 − lose/100)^(m − 1).",
      FIVE,
    ],
    [
      ["months", "int", whole(1, 12, 60)],
      ["profit", "int", whole(50, 500, 5000)],
      ["lose", "int", whole(1, 30, 60)],
    ],
    "double",
    (m, p, l) => sum(Array.from({ length: m }, (_, i) => p * (1 - l / 100) ** i)),
    [
      "Month 1: everybody is there.",
      "Each month the rest shrinks by the same factor.",
      "Without an end it would be profit / lose rate.",
    ],
    "Losing customers already in the first month.",
  ),
  one<[number, number, number]>(
    "payback",
    "When Does an Ad Pay Off?",
    "easy",
    4,
    ["CAC", "metrics"],
    "Winning a customer costs `cost`. Each month brings `income` of which `percent` percent is profit. Return after how many full months the profit has covered the cost.",
    [
      ["cost", "int", whole(100, 3000, 100000)],
      ["income", "int", whole(50, 900, 5000)],
      ["percent", "int", whole(10, 80, 100)],
    ],
    "int",
    (c, i, p) => Math.ceil((c * 100) / (i * p)),
    [
      "Profit per month = income × percent / 100.",
      "Divide and round up.",
      "Multiply by 100 instead of using decimals.",
    ],
    "Using the income instead of the profit.",
  ),
  one<[number, number, number, number]>(
    "ab-lift",
    "By How Much Is B Better?",
    "easy",
    5,
    ["A/B test", "conversion"],
    [
      TWO,
      "Return by how many percent B's rate is higher than A's: 100 × (rate B − rate A) / rate A.",
      FIVE,
    ],
    AB,
    "double",
    (n1, c1, n2, c2) => (100 * (c2 / n2 - c1 / n1)) / (c1 / n1),
    ["Two rates.", "The difference in relation to A.", "From 4% to 5% is one point, but 25% more."],
    "Returning the difference in points.",
  ),
  one<[number, number, number, number]>(
    "ab-z",
    "Chance or Not?",
    "medium",
    5,
    ["A/B test", "z-test"],
    [
      TWO,
      "Return the z-value: (rate B − rate A) / √(p × (1 − p) × (1/n1 + 1/n2)), where p is the rate of both together.",
      FIVE,
    ],
    AB,
    "double",
    zOf,
    [
      "p = (c1 + c2) / (n1 + n2).",
      "The root is the usual distance between two rates that are really equal.",
      "Beyond ±1.96 it's called significant at 5%.",
    ],
    "Using A's rate for p.",
  ),
  one<[number, number, number, number]>(
    "ab-verdict",
    "Ship It?",
    "medium",
    5,
    ["A/B test", "decision"],
    [
      TWO,
      'Work out z = (rate B − rate A) / √(p × (1 − p) × (1/n1 + 1/n2)) with the rate p of both together. Return "B" if z > 1.96, "A" if z < −1.96, else "no difference shown".',
    ],
    AB,
    "string",
    (a, b, c, d) => {
      const z = zOf(a, b, c, d);
      return z > 1.96 ? "B" : z < -1.96 ? "A" : "no difference shown";
    },
    ["Work out z first.", "Two borders, three answers.", "“Not shown” isn't “there's none”."],
    "Choosing whoever has the higher rate.",
  ),
  one<[number, number]>(
    "ab-size",
    "How Many People Does It Take?",
    "hard",
    5,
    ["A/B test", "sample size"],
    "The rate is `base` percent now, and you want to notice a rise of `lift` percentage points. A usual rule of thumb: each group needs 16 × p × (1 − p) / d² people, with p = base/100 and d = lift/100. Return it, rounded up.",
    [
      ["base", "int", whole(1, 40, 60)],
      ["lift", "int", whole(1, 5, 20)],
    ],
    "int",
    (b, l) => Math.ceil((16 * b * (100 - b)) / (l * l)),
    [
      "Put percent instead of shares in: the 100s cancel out.",
      "Half the effect needs four times the people.",
      "16 stands for 5% significance and 80% power.",
    ],
    "Forgetting to square the effect.",
  ),
  one<[number, number]>(
    "ab-split",
    "Is the Split Itself Broken?",
    "hard",
    5,
    ["A/B test", "sample ratio"],
    "Each visitor should go to A or B with the same chance. `a` and `b` people were counted. Return true if that's suspicious: if (a − b)² / (a + b) is greater than 3.84.",
    [
      ["a", "int", whole(1, 1100, 100000)],
      ["b", "int", whole(1, 1100, 100000)],
    ],
    "bool",
    (a, b) => (a - b) ** 2 / (a + b) > 3.84,
    [
      "It's a chi-square test for 50 : 50.",
      "The more people, the smaller a difference is allowed, in percent.",
      "If it's broken, don't read the result: repair the test first.",
    ],
    "Accepting 51 : 49 without looking at how many people there are.",
  ),
  one<[number, number]>(
    "ab-peek",
    "Twenty Tests, One Winner",
    "medium",
    6,
    ["multiple tests"],
    [
      "Nothing really has an effect. You run `tests` independent tests with a false alarm rate of `alpha` percent each. Return the chance in percent that at least one of them cries “significant”.",
      FIVE,
    ],
    [
      ["tests", "int", whole(1, 20, 100)],
      ["alpha", "int", whole(1, 10)],
    ],
    "double",
    (n, a) => 100 * (1 - (1 - a / 100) ** n),
    [
      "The chance that all stay quiet is the easier one.",
      "1 minus that.",
      "With 20 tests at 5% it's 64%.",
    ],
    "Multiplying: 20 × 5% = 100%.",
  ),
  one<[number[]]>(
    "nps",
    "Would You Recommend Us?",
    "easy",
    1,
    ["NPS", "metrics"],
    "`votes` go from 0 to 10. Promoters gave 9 or 10, detractors 0 to 6. Return the share of promoters minus the share of detractors in percent, rounded down.",
    [["votes", "int[]", nums(0, 10)]],
    "int",
    (v) =>
      Math.floor(
        (100 * (v.filter((x) => x >= 9).length - v.filter((x) => x <= 6).length)) / v.length,
      ),
    [
      "Two counts, one difference.",
      "7 and 8 count only in the total.",
      "It goes from −100 to 100.",
    ],
    "Taking the mean of the votes.",
  ),
  one<[number[][]]>(
    "rfm",
    "Good, Sleeping, New",
    "medium",
    6,
    ["segments", "RFM"],
    'Rows are [days since the last order, number of orders]. Return for each row: "loyal" (≤ 30 days and ≥ 5 orders), "new" (≤ 30 days, fewer orders), "sleeping" (> 30 days and ≥ 5 orders), else "lost".',
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 pairs, days from 0 to 365, orders from 1 to 50",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(4, 6), () => [
              r.pick([r.int(0, 30), r.int(20, 120), 30, 31]),
              r.int(1, big ? 50 : 9),
            ]),
          [[[30, 5]], [[31, 4]]],
        ),
      ],
    ],
    "string[]",
    (rows) =>
      rows.map(([d = 0, n = 0]) =>
        d <= 30 ? (n >= 5 ? "loyal" : "new") : n >= 5 ? "sleeping" : "lost",
      ),
    [
      "Two questions, four answers.",
      "Write the borders down before you code.",
      "Each group gets a different message.",
    ],
    "Mixing up ≤ and <.",
  ),
  one<[number[][]]>(
    "first-touch",
    "Who Gets the Credit?",
    "medium",
    6,
    ["attribution"],
    "Rows are [user, channel] of ad clicks in order of time; every user bought in the end. Return `[channel, first, last]` for each channel, ascending: how many users began with it, and how many ended with it.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 pairs, users from 1 to 60, channels from 1 to 5",
          (r: Rng, big: boolean) =>
            r.many(big ? 280 : r.int(6, 9), () => [r.int(1, big ? 60 : 3), r.int(1, big ? 5 : 3)]),
          [[[1, 1]]],
        ),
      ],
    ],
    "int[][]",
    (rows) => {
      const f = new Map<number, number>(),
        l = new Map<number, number>();
      for (const [u = 0, c = 0] of rows) {
        if (!f.has(u)) f.set(u, c);
        l.set(u, c);
      }
      return [...new Set(rows.map((r) => r[1] ?? 0))]
        .sort((a, b) => a - b)
        .map((c) => [
          c,
          [...f.values()].filter((x) => x === c).length,
          [...l.values()].filter((x) => x === c).length,
        ]);
    },
    [
      "The first channel of a user is set once.",
      "The last one is overwritten each time.",
      "Two ways to count, two very different budgets.",
    ],
    "Counting clicks instead of users.",
  ),
  one<[number[], number[], number]>(
    "guardrail",
    "Faster, but at What Price?",
    "medium",
    6,
    ["guardrails", "decision"],
    "`gain[i]` is the change of the main number of experiment i in percent, `harm[i]` the change of the page's loading time in milliseconds. Return the indexes of those worth shipping: gain above 0 and harm at most `limit`, the largest gain first, equal ones by index.",
    [
      ["gain", "int[]", nums(-9, 20)],
      ["harm", "int[]", nums(-50, 200)],
      ["limit", "int", whole(0, 100)],
    ],
    "int[]",
    (g, h, m) =>
      g
        .map((x, i) => [x, i] as const)
        .filter(([x, i]) => x > 0 && (h[i] ?? 0) <= m)
        .sort((a, b) => b[0] - a[0] || a[1] - b[1])
        .map(([, i]) => i),
    [
      "Filter with both conditions.",
      "Then sort by (−gain, index).",
      "A guardrail is a number that mustn't get worse.",
    ],
    "Sorting first and losing the indexes.",
    {
      fit: ([a, b, l]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n), l];
      },
    },
  ),
];

/* ----------------------------------------------------------------------------- Looking ahead */

const PAST = nums(5, 200, 4);
const fitLine = (y: number[]) => {
  const n = y.length,
    mx = (n - 1) / 2,
    my = mean(y);
  const b = sum(y.map((v, x) => (x - mx) * (v - my))) / sum(y.map((_, x) => (x - mx) ** 2));
  return [my - b * mx, b] as const;
};
type Guess = {
  id: string;
  name: string;
  level: Difficulty;
  module: number;
  text: string;
  get: (y: number[]) => number;
  hint: string;
  mistake: string;
};
const GUESSES: Guess[] = [
  {
    id: "naive",
    name: "As It Was Last Time",
    level: "easy",
    module: 1,
    text: "the forecast for a month is the value of the month before",
    get: (y) => y[y.length - 1] ?? 0,
    hint: "Any clever model has to beat this one.",
    mistake: "Looking at the month itself.",
  },
  {
    id: "mean",
    name: "The Mean of Everything So Far",
    level: "easy",
    module: 1,
    text: "the forecast for a month is the mean of all months before it",
    get: mean,
    hint: "Good when nothing changes, slow when it does.",
    mistake: "Including the month you forecast.",
  },
  {
    id: "ma3",
    name: "The Last Three",
    level: "easy",
    module: 1,
    text: "the forecast for a month is the mean of the three months before it",
    get: (y) => mean(y.slice(-3)),
    hint: "Short memory: it follows changes, and it follows noise.",
    mistake: "Taking three months that include the present one.",
  },
  {
    id: "drift",
    name: "Go On as Before",
    level: "medium",
    module: 1,
    text: "the forecast for a month is the last value plus the mean change so far: last + (last − first) / (number of months so far − 1)",
    get: (y) => {
      const a = y[0] ?? 0,
        b = y[y.length - 1] ?? 0;
      return b + (b - a) / (y.length - 1);
    },
    hint: "A line through the first and the last point.",
    mistake: "Dividing by the number of months instead of the number of steps.",
  },
  {
    id: "ses",
    name: "New Counts More Than Old",
    level: "medium",
    module: 2,
    text: "the forecast is a level: it begins as the first value, and each new value moves it: level = 0.3 × value + 0.7 × level",
    get: (y) => y.slice(1).reduce((l, v) => 0.3 * v + 0.7 * l, y[0] ?? 0),
    hint: "One number to remember, that's all: simple exponential smoothing.",
    mistake: "Turning the two weights round.",
  },
  {
    id: "line",
    name: "A Straight Line Through It",
    level: "hard",
    module: 2,
    text: "a line is fitted to all months before (month 0, 1, 2 …) with least squares and read off at the next month",
    get: (y) => {
      const [a, b] = fitLine(y);
      return a + b * y.length;
    },
    hint: "slope = Σ (x − mean x)(y − mean y) / Σ (x − mean x)².",
    mistake: "Reading the line off at the last month instead of the next one.",
  },
];
const ERRORS = [
  {
    id: "mae",
    name: "Mean Error",
    text: "the mean of the absolute errors",
    get: (e: number[]) => mean(e.map(Math.abs)),
  },
  {
    id: "rmse",
    name: "Root of the Mean Square",
    text: "the root of the mean of the squared errors",
    get: (e: number[]) => Math.sqrt(mean(e.map((x) => x * x))),
  },
];
const forecasts = (): Problem[] =>
  GUESSES.flatMap((g) => [
    one<[number[]]>(
      `fc-${g.id}-next`,
      `${g.name}: Next Month`,
      g.level,
      g.module,
      ["forecast"],
      [`\`past\` are the sales of the last months. Forecast the next one: ${g.text}.`, FIVE],
      [["past", "int[]", PAST]],
      "double",
      (y) => g.get(y),
      [g.hint, "Work out the first example by hand.", "Keep the decimals to the end."],
      g.mistake,
    ),
    ...ERRORS.map((e) =>
      one<[number[], number]>(
        `fc-${g.id}-${e.id}`,
        `${g.name}: ${e.name}`,
        g.level === "easy" ? "medium" : g.level,
        3,
        ["forecast", "validation"],
        [
          `Test a rule on the past: ${g.text}. Forecast each month from index \`first\` on, using only the months before it. An error is the true value minus the forecast. Return ${e.text}.`,
          FIVE,
        ],
        [
          ["past", "int[]", PAST],
          ["first", "int", whole(3, 3)],
        ],
        "double",
        (y, from) => e.get(y.slice(from).map((v, i) => v - g.get(y.slice(0, from + i)))),
        [
          g.hint,
          "For each month: only what was known then.",
          "Collect the errors, then one number from them.",
        ],
        "Letting the forecast see the month it's about.",
      ),
    ),
  ]);
const LABELS: Spec<[number[], number[]]>["params"] = [
  ["truth", "int[]", nums(0, 1, 4)],
  ["score", "int[]", nums(0, 100, 4)],
];
const evenLists = {
  fit: ([a, b]: [number[], number[]]): [number[], number[]] => {
    const n = Math.min(a.length, b.length);
    return [a.slice(0, n), b.slice(0, n)];
  },
};
const evenLists3 = {
  fit: ([a, b, c]: [number[], number[], number]): [number[], number[], number] => {
    const n = Math.min(a.length, b.length);
    return [a.slice(0, n), b.slice(0, n), c];
  },
};
const RISK =
  "`truth[i]` is 1 if customer i really left, `score[i]` is the model's risk from 0 to 100.";
const cut = (t: number[], s: number[], at: number) => {
  const o = [0, 0, 0, 0];
  t.forEach((x, i) => {
    const k = (s[i] ?? 0) >= at ? (x ? 0 : 1) : x ? 2 : 3;
    o[k] = (o[k] ?? 0) + 1;
  });
  return o as [number, number, number, number];
};
const decisions = (): Problem[] => [
  one<[number[], number[], number]>(
    "pr-counts",
    "Four Kinds of Answers",
    "easy",
    4,
    ["classification", "confusion matrix"],
    [
      RISK,
      "A customer counts as “will leave” from a score of `at` on. Return `[right alarms, false alarms, missed, right all-clears]`.",
    ],
    [...LABELS, ["at", "int", whole(20, 80)]],
    "int[]",
    (t, s, at) => cut(t, s, at),
    [
      "Two questions for each: what's true, what did we say?",
      "Four counters.",
      "They add up to all customers.",
    ],
    "Mixing up missed and false alarms.",
    evenLists3,
  ),
  one<[number[], number[], number]>(
    "pr-profit",
    "What Does the Campaign Earn?",
    "medium",
    4,
    ["classification", "money"],
    [
      RISK,
      "Everyone with a score of at least `at` gets a voucher that costs 100. Of those who would really have left, each one kept brings 500; assume the voucher keeps all of them. Return the profit.",
    ],
    [...LABELS, ["at", "int", whole(20, 80)]],
    "int",
    (t, s, at) => {
      const [a, b] = cut(t, s, at);
      return 400 * a - 100 * b;
    },
    [
      "Right alarms bring 500 − 100.",
      "False alarms cost 100.",
      "Missed ones cost nothing extra here.",
    ],
    "Judging by accuracy instead of money.",
    evenLists3,
  ),
  one<[number[], number[]]>(
    "pr-best-cut",
    "Where Should the Line Be?",
    "hard",
    4,
    ["classification", "threshold"],
    [
      RISK,
      "Everyone with a score of at least T gets a voucher that costs 100; each one who'd really have left brings 500. Return the T from 0 to 101 with the largest profit; of equal ones, the largest T.",
    ],
    LABELS,
    "int",
    (t, s) => {
      let best = 101,
        top = 0;
      for (let at = 100; at >= 0; at -= 1) {
        const [a, b] = cut(t, s, at);
        if (400 * a - 100 * b > top) {
          top = 400 * a - 100 * b;
          best = at;
        }
      }
      return best;
    },
    [
      "Try every T: there are only 102.",
      "T = 101 means: nobody, profit 0.",
      "Go down from 101 and take only what's strictly better.",
    ],
    "Always taking 50.",
    evenLists,
  ),
  one<[number[], number[], number]>(
    "pr-lift",
    "Better Than Dialling at Random",
    "medium",
    4,
    ["lift", "ranking"],
    [
      RISK,
      "You can only call `calls` customers. Take those with the highest scores (equal ones by index). Return how many of them would really have left.",
    ],
    [...LABELS, ["calls", "int", whole(1, 4, 100)]],
    "int",
    (t, s, k) =>
      t
        .map((x, i) => [s[i] ?? 0, i, x] as const)
        .sort((a, b) => b[0] - a[0] || a[1] - b[1])
        .slice(0, k)
        .filter((x) => x[2]).length,
    [
      "Sort by (−score, index).",
      "Take the first ones.",
      "Compare with calls × the overall rate: that's the lift.",
    ],
    "Sorting the scores and losing who they belong to.",
    evenLists3,
  ),
  one<[number[], number[]]>(
    "pr-auc",
    "Does It Order Them Well?",
    "hard",
    4,
    ["AUC", "ranking"],
    [
      RISK,
      "Return the share of all pairs of one who left and one who stayed in which the one who left has the higher score; equal scores count half. If there are no such pairs, return 0.5.",
      FIVE,
    ],
    LABELS,
    "double",
    (t, s) => {
      let good = 0,
        n = 0;
      t.forEach((x, i) => {
        if (x)
          t.forEach((y, j) => {
            if (!y) {
              n += 1;
              good += (s[i] ?? 0) > (s[j] ?? 0) ? 1 : s[i] === s[j] ? 0.5 : 0;
            }
          });
      });
      return n ? good / n : 0.5;
    },
    [
      "Two loops over the pairs are enough here.",
      "0.5 is guessing, 1 is a perfect order.",
      "With ranks it goes in O(n log n).",
    ],
    "Comparing neighbours only.",
    evenLists,
  ),
  one<[number[], number[]]>(
    "pr-calibrated",
    "Is 70% Really 70%?",
    "hard",
    5,
    ["calibration"],
    [
      RISK,
      "Put the customers into the bins 0–19, 20–39, 40–59, 60–79 and 80–100 by their score. Return `[bin, customers, how many left]` for each bin that isn't empty, bins from 0 to 4.",
    ],
    LABELS,
    "int[][]",
    (t, s) =>
      [0, 1, 2, 3, 4]
        .map((b) => {
          const m = t.filter((_, i) => Math.min(4, Math.floor((s[i] ?? 0) / 20)) === b);
          return [b, m.length, sum(m)];
        })
        .filter((r) => r[1]),
    [
      "Bin = score / 20, rounded down.",
      "100 belongs to the last bin.",
      "In a well-calibrated bin 60–79, about 70% leave.",
    ],
    "A sixth bin for the score 100.",
    evenLists,
  ),
  one<[number[], number]>(
    "order-stock",
    "How Much to Order?",
    "medium",
    5,
    ["demand", "newsvendor"],
    "`demand` lists what was asked for on past days. Each unit too few costs `shortage`, each unit too many costs 1. Return the order quantity from `demand` with the smallest total cost over all these days; of equal ones, the smallest.",
    [
      ["demand", "int[]", nums(1, 60, 3)],
      ["shortage", "int", whole(1, 5, 20)],
    ],
    "int",
    (d, c) => {
      const cost = (q: number) => sum(d.map((x) => (x > q ? (x - q) * c : q - x)));
      return sorted([...new Set(d)]).reduce((a, b) => (cost(b) < cost(a) ? b : a));
    },
    [
      "Try each past demand as the quantity.",
      "Two kinds of cost for each day.",
      "The dearer a shortage, the higher the best quantity: it's a quantile.",
    ],
    "Ordering the mean.",
  ),
  one<[number[], number[]]>(
    "elastic",
    "What Does a Price Rise Do?",
    "medium",
    5,
    ["elasticity"],
    [
      "`price` and `units` are two months: [before, after]. Return the elasticity: (change of units / mean of both units) / (change of price / mean of both prices). The two prices differ.",
      FIVE,
    ],
    [
      [
        "price",
        "int[]",
        made(
          "two different numbers from 1 to 1,000",
          (r: Rng) => {
            const a = r.int(10, 900);
            return [a, a + r.pick([-9, -5, 4, 10, 50])];
          },
          [[10, 12]],
        ),
      ],
      [
        "units",
        "int[]",
        made("two numbers from 1 to 10,000", (r: Rng) => [r.int(50, 5000), r.int(50, 5000)], [
          [100, 80],
        ]),
      ],
    ],
    "double",
    ([p = 1, q = 1], [a = 1, b = 1]) => (b - a) / ((a + b) / 2) / ((q - p) / ((p + q) / 2)),
    [
      "Change divided by the mean of both, twice.",
      "Usually it's negative.",
      "Below −1, a higher price brings less money.",
    ],
    "Dividing by the first month: then up and down give different answers.",
  ),
  one<[number[], number]>(
    "season",
    "How Strong Is December?",
    "medium",
    2,
    ["seasons"],
    [
      "`sales` holds whole years of `k` seasons each. Return the seasonal factor of the last season of the year: its mean divided by the mean of everything.",
      FIVE,
    ],
    [
      ["sales", "int[]", nums(10, 300, 12)],
      ["k", "int", whole(2, 6)],
    ],
    "double",
    (v, k) => {
      const s = v.slice(0, v.length - (v.length % k));
      return mean(s.filter((_, i) => i % k === k - 1)) / mean(s);
    },
    [
      "Every k-th value belongs to the last season.",
      "1.2 means: 20% above the usual.",
      "Divide by the factor to compare months fairly.",
    ],
    "Comparing with the season before.",
    { fit: ([v, k]) => [v.slice(0, v.length - (v.length % k)), k] },
  ),
  one<[number[], number[]]>(
    "mape-trap",
    "The Error in Percent",
    "easy",
    3,
    ["validation"],
    [
      "Return the mean of |truth − forecast| / truth in percent. All true values are at least 1.",
      FIVE,
    ],
    [
      ["truth", "int[]", nums(1, 200)],
      ["forecast", "int[]", nums(0, 220)],
    ],
    "double",
    (a, b) => mean(a.map((x, i) => (100 * Math.abs(x - (b[i] ?? 0))) / x)),
    [
      "One percentage for each day, then the mean.",
      "Divide by the truth.",
      "Small true values blow it up: 1 sold, 5 forecast is 400%.",
    ],
    "Dividing by the forecast.",
    evenLists,
  ),
  one<[number[], number[]]>(
    "bias",
    "Always Too High?",
    "easy",
    3,
    ["validation", "bias"],
    [
      "Return the mean of forecast − truth: above 0 means that the forecast is usually too high.",
      FIVE,
    ],
    [
      ["truth", "int[]", nums(0, 200)],
      ["forecast", "int[]", nums(0, 220)],
    ],
    "double",
    (a, b) => mean(a.map((x, i) => (b[i] ?? 0) - x)),
    [
      "Keep the sign.",
      "Errors that cancel out are fine for this one.",
      "Use it together with the mean absolute error.",
    ],
    "Taking absolute values.",
    evenLists,
  ),
  one<[number[], number]>(
    "interval",
    "Say How Sure You Are",
    "hard",
    5,
    ["uncertainty"],
    "`errors` are past errors (truth − forecast) in the same unit as the sales. Give a range around the new forecast `next` that would have held 80% of the past: `[next + 10th percentile, next + 90th percentile]` of the errors, each rounded down. A percentile p stands at the place p × (n − 1) of the sorted list, counted from 0, between two values the matching point.",
    [
      ["errors", "int[]", nums(-40, 40, 3)],
      ["next", "int", whole(50, 200, 1000)],
    ],
    "int[]",
    (e, n) => [Math.floor(n + quantile(e, 0.1) + 1e-9), Math.floor(n + quantile(e, 0.9) + 1e-9)],
    [
      "Sort the errors.",
      "Find the two places and go between the neighbours.",
      "One number without a range is a promise you can't keep.",
    ],
    "Giving ± the mean error.",
  ),
];

/* ------------------------------------------------------------------------------ Time series */

const SERIES = nums(0, 200, 4);
const series = (): Problem[] => [
  one<[number[], number]>(
    "ts-diff",
    "Look at the Changes",
    "easy",
    1,
    ["differencing"],
    "Return the differences between each value and the one `lag` places before it.",
    [
      ["values", "int[]", SERIES],
      ["lag", "int", whole(1, 3)],
    ],
    "int[]",
    (v, k) => v.slice(k).map((x, i) => x - (v[i] ?? 0)),
    [
      "There are lag answers fewer than values.",
      "Lag 1 removes a trend, lag 12 a yearly season.",
      "Sum them up again and you're back.",
    ],
    "Beginning with a 0 for the first ones.",
  ),
  one<[number[], number]>(
    "ts-undiff",
    "And Back Again",
    "easy",
    1,
    ["differencing"],
    "`changes` are the differences of neighbouring values, and the series began with `first`. Return the whole series.",
    [
      ["changes", "int[]", nums(-30, 30)],
      ["first", "int", whole(0, 100)],
    ],
    "int[]",
    (c, f) => {
      let t = f;
      return [f, ...c.map((x) => (t += x))];
    },
    [
      "A running total that begins with first.",
      "One value more than changes.",
      "Forecasts of changes must go through this too.",
    ],
    "Leaving out the first value.",
  ),
  one<[number[], number]>(
    "ts-acf",
    "Does It Repeat Itself?",
    "hard",
    2,
    ["autocorrelation"],
    [
      "Return the autocorrelation at `lag`: the sum of (v[t] − m)(v[t − lag] − m) over all t ≥ lag, divided by the sum of (v[t] − m)² over all t, with the mean m of all values; 0 if all are equal.",
      FIVE,
    ],
    [
      ["values", "int[]", SERIES],
      ["lag", "int", whole(1, 3)],
    ],
    "double",
    (v, k) => {
      const m = mean(v),
        d = sum(v.map((x) => (x - m) ** 2));
      return d ? sum(v.slice(k).map((x, i) => (x - m) * ((v[i] ?? 0) - m))) / d : 0;
    },
    [
      "One mean for everything.",
      "Pairs that lie lag apart.",
      "A high value at 7 means a weekly rhythm.",
    ],
    "Working out a mean for each half.",
  ),
  one<[number[], number]>(
    "ts-seasonal-naive",
    "As in the Same Week Last Year",
    "easy",
    2,
    ["baseline", "seasons"],
    "Forecast the next `steps` values: each is the last known value of the same season, where a season has 4 places. (After four steps it repeats.)",
    [
      ["values", "int[]", SERIES],
      ["steps", "int", whole(1, 6, 20)],
    ],
    "int[]",
    (v, n) => Array.from({ length: n }, (_, i) => v[v.length - 4 + (i % 4)] ?? 0),
    [
      "The last four values are all you need.",
      "i % 4 walks through them again and again.",
      "A model that can't beat this isn't worth running.",
    ],
    "Using the season before the last.",
  ),
  one<[number[], number]>(
    "ts-ema",
    "A Weighted Memory",
    "medium",
    4,
    ["smoothing"],
    [
      "Return the level after all values: it begins as the first one, then level = (percent × value + (100 − percent) × level) / 100.",
      FIVE,
    ],
    [
      ["values", "int[]", SERIES],
      ["percent", "int", whole(1, 90, 100)],
    ],
    "double",
    (v, p) => v.slice(1).reduce((l, x) => (p * x + (100 - p) * l) / 100, v[0] ?? 0),
    [
      "Only one number has to be remembered.",
      "A large percent follows quickly.",
      "100 is the naive forecast.",
    ],
    "Starting the level at 0.",
  ),
  one<[number[], number]>(
    "ts-holt",
    "Level and Trend",
    "hard",
    4,
    ["smoothing", "trend"],
    [
      "Holt's method with weights of a half: level = v[0], trend = v[1] − v[0]; then for each value from index 1 on: new level = (value + level + trend) / 2, new trend = (new level − old level + trend) / 2. Return level + `ahead` × trend at the end.",
      FIVE,
    ],
    [
      ["values", "int[]", SERIES],
      ["ahead", "int", whole(1, 6)],
    ],
    "double",
    (v, h) => {
      let l = v[0] ?? 0,
        t = (v[1] ?? 0) - l;
      for (const x of v.slice(1)) {
        const n = (x + l + t) / 2;
        t = (n - l + t) / 2;
        l = n;
      }
      return l + h * t;
    },
    [
      "Keep the old level until the trend is worked out.",
      "Two numbers of memory.",
      "The forecast is a straight line.",
    ],
    "Using the new trend inside the new level.",
  ),
  one<[number[]]>(
    "ts-gap-fill",
    "Fill the Holes",
    "medium",
    1,
    ["missing values"],
    "`values` has -1 where a measurement is missing; the first and the last are there. Fill each hole on the straight line between its neighbours, rounded down.",
    [
      [
        "values",
        "int[]",
        made(
          "2 to 500 numbers from 0 to 100, or -1",
          (r: Rng, big: boolean) => {
            const v = r.many(big ? 400 : r.int(6, 9), () => (r.next() < 0.4 ? -1 : r.int(0, 100)));
            v[0] = r.int(0, 100);
            v[v.length - 1] = r.int(0, 100);
            return v;
          },
          [
            [1, -1, 4],
            [3, 3],
          ],
        ),
      ],
    ],
    "int[]",
    (v) => {
      const out = [...v];
      let last = 0;
      for (let i = 1; i < v.length; i += 1)
        if (v[i] !== -1) {
          for (let j = last + 1; j < i; j += 1)
            out[j] = Math.floor(
              (v[last] ?? 0) + (((v[i] ?? 0) - (v[last] ?? 0)) * (j - last)) / (i - last) + 1e-9,
            );
          last = i;
        }
      return out;
    },
    [
      "Remember the last known place.",
      "When the next one comes, fill what's between.",
      "Share of the way = (j − left) / (right − left).",
    ],
    "Filling with the last value: that's another method.",
  ),
  one<[number[], number]>(
    "ts-resample",
    "From Days to Weeks",
    "easy",
    1,
    ["resampling"],
    "Return the sums of each group of `k` values; the last group may be smaller.",
    [
      ["values", "int[]", SERIES],
      ["k", "int", whole(2, 7)],
    ],
    "int[]",
    (v, k) =>
      Array.from({ length: Math.ceil(v.length / k) }, (_, i) => sum(v.slice(i * k, i * k + k))),
    [
      "Group i goes from i × k to i × k + k.",
      "Round the number of groups up.",
      "Say in the report that the last week isn't complete.",
    ],
    "Losing the last, smaller group.",
  ),
  one<[number[], number]>(
    "ts-windows",
    "Rows for a Model",
    "medium",
    5,
    ["features", "lags"],
    "Turn a series into training rows: for each place with `k` values before it, return those k values and then the value itself.",
    [
      ["values", "int[]", SERIES],
      ["k", "int", whole(1, 3)],
    ],
    "int[][]",
    (v, k) => v.slice(k).map((x, i) => [...v.slice(i, i + k), x]),
    [
      "Each row has k + 1 numbers.",
      "The last one is what's to be learnt.",
      "Nothing from the future may stand among the first k.",
    ],
    "Rows that hold the target twice.",
  ),
  one<[number, number, number]>(
    "ts-splits",
    "Train on the Past Only",
    "medium",
    3,
    ["validation", "backtest"],
    "`n` months are there. Make `folds` tests: each tests on `size` months, the last fold ends with the last month, and each trains on everything before its test. Return `[train end, test end]` for each fold, the earliest first (ends not included).",
    [
      ["n", "int", whole(20, 60, 500)],
      ["folds", "int", whole(1, 4)],
      ["size", "int", whole(1, 4)],
    ],
    "int[][]",
    (n, f, s) => Array.from({ length: f }, (_, i) => [n - (f - i) * s, n - (f - i - 1) * s]),
    [
      "Work backwards from the end.",
      "The test of one fold belongs to the training of the next.",
      "Never shuffle a time series.",
    ],
    "Cutting at random as with other data.",
  ),
  one<[number[], number]>(
    "ts-anomaly",
    "Something Happened Here",
    "medium",
    8,
    ["anomalies"],
    "Return the indexes i ≥ `k` where the value is more than twice, or less than half, the mean of the `k` values before it.",
    [
      ["values", "int[]", nums(1, 200, 4)],
      ["k", "int", whole(2, 3)],
    ],
    "int[]",
    (v, k) =>
      v
        .map((_, i) => i)
        .filter(
          (i) =>
            i >= k &&
            ((v[i] ?? 0) * k > 2 * sum(v.slice(i - k, i)) ||
              2 * (v[i] ?? 0) * k < sum(v.slice(i - k, i))),
        ),
    [
      "Compare with sums instead of means: no decimals.",
      "The value itself isn't part of its own comparison.",
      "An outlier then disturbs the next k as well.",
    ],
    "Including the value in the mean it's compared with.",
  ),
  one<[number[], number, number]>(
    "ts-cusum",
    "A Small Shift, Noticed Early",
    "hard",
    8,
    ["anomalies", "CUSUM"],
    "Add up how far the values lie above `target` + 1: s = max(0, s + value − target − 1), beginning with 0. Return the index at which s is above `limit` for the first time, or -1.",
    [
      ["values", "int[]", nums(0, 40, 4)],
      ["target", "int", whole(5, 25)],
      ["limit", "int", whole(3, 30)],
    ],
    "int",
    (v, t, l) => {
      let s = 0;
      return v.findIndex((x) => (s = Math.max(0, s + x - t - 1)) > l);
    },
    [
      "Never let the sum fall below 0.",
      "Many small deviations add up.",
      "A single threshold on the values would miss a slow drift.",
    ],
    "Looking for one large value.",
  ),
  one<[number[], number[], number]>(
    "ts-mase",
    "Better Than Naive?",
    "hard",
    3,
    ["validation"],
    [
      "`past` is the training series, `truth` what came then, `guess` the forecast, the same for every step. Return the mean of |truth − guess|, divided by the mean of the absolute changes between neighbours in `past`; the changes aren't all 0.",
      FIVE,
    ],
    [
      [
        "past",
        "int[]",
        made(
          "2 to 500 numbers from 0 to 200, not all equal",
          (r: Rng, big: boolean) => {
            const v = r.many(big ? 300 : r.int(4, 6), () => r.int(0, 200));
            v[1] = (v[0] ?? 0) + r.int(1, 9);
            return v;
          },
          [[1, 2]],
        ),
      ],
      ["truth", "int[]", nums(0, 200)],
      ["guess", "int", whole(0, 200)],
    ],
    "double",
    (p, t, g) =>
      mean(t.map((x) => Math.abs(x - g))) /
      mean(p.slice(1).map((x, i) => Math.abs(x - (p[i] ?? 0)))),
    [
      "The error of the naive rule on the past is the measure.",
      "Below 1: better than “as last time”.",
      "It works for series with zeros, where percentages fail.",
    ],
    "Dividing by the mean of the past.",
  ),
  one<[number[][]]>(
    "ts-many",
    "Which Shop Is Hardest to Forecast?",
    "medium",
    6,
    ["many series"],
    "`shops[i]` is the series of shop i. For the rule “as last time”, work out each shop's sum of absolute errors divided by its sum of true values, both from the second value on. Return the index of the shop with the largest share; of equal ones, the first. The sums of values are above 0.",
    [
      [
        "shops",
        "int[][]",
        made(
          "1 to 20 series of 2 to 100 numbers from 1 to 200",
          (r: Rng, big: boolean) =>
            r.many(big ? 18 : 3, () =>
              r.many(big ? 60 : r.int(3, 5), () => r.int(1, big ? 200 : 40)),
            ),
          [[[1, 2]]],
        ),
      ],
    ],
    "int",
    (s) => {
      const f = (v: number[]) =>
        sum(v.slice(1).map((x, i) => Math.abs(x - (v[i] ?? 0)))) / sum(v.slice(1));
      let best = 0;
      s.forEach((v, i) => {
        if (f(v) > f(s[best] ?? []) + 1e-12) best = i;
      });
      return best;
    },
    [
      "This is the weighted percentage error (WAPE).",
      "One number for each shop.",
      "Large shops don't win only by being large.",
    ],
    "Comparing the plain sums of errors.",
  ),
];

export const DESCRIBE_FAMILIES: Family[] = [
  family("descriptive", "One column of numbers", measures),
  family("descriptive", "Segments and shares", segments),
  family("descriptive", "Change over time", change),
  family("product_analytics", "Funnels, retention and tests", product),
  family("predictive", "Simple rules, honestly tested", forecasts),
  family("predictive", "From a score to a decision", decisions),
  family("time_series", "Working with a series", series),
];
