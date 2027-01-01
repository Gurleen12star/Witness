import {
  family,
  made,
  sum,
  whole,
  type Family,
  type Gen,
  type Problem,
  type Rng,
  type Spec,
} from "../kit.js";
import { ARRAYS } from "./arrays.js";
import { BASICS } from "./basics.js";
import { byGroup, mean, median, nums, one, quantile, sorted, variance } from "./data-describe.js";
import { HASHING } from "./hashing.js";
import { STRINGS } from "./strings.js";
import { TEXTS } from "./texts.js";

/** The tools behind data work: statistics, the maths of models, cleaning, charts and pipelines. */

const FIVE = "Answers with decimals are compared up to five places.";
const lines = (cols: number, low: number, high: number, least = 2): Gen<number[][]> =>
  made(
    `${least} to 200 rows of ${cols} numbers from ${low} to ${high}`,
    (r: Rng, big: boolean) =>
      r.many(big ? 150 : r.int(Math.max(4, least), 6), () =>
        Array.from({ length: cols }, () => r.int(low, big ? high : Math.min(high, low + 20))),
      ),
    [
      Array.from({ length: least }, (_, i) =>
        Array.from(
          { length: cols },
          (_x, j) => low + ((i * (j + 1)) % Math.max(1, high - low + 1)),
        ),
      ),
    ],
  );
const twin = (low: number, high: number, least = 2): Spec<[number[], number[]]>["params"] => [
  ["x", "int[]", nums(low, high, least)],
  ["y", "int[]", nums(low, high, least)],
];
const even = {
  fit: ([a, b]: [number[], number[]]): [number[], number[]] => {
    const n = Math.min(a.length, b.length);
    return [a.slice(0, n), b.slice(0, n)];
  },
};
const dot = (a: number[], b: number[]) => sum(a.map((v, i) => v * (b[i] ?? 0)));

/* --------------------------------------------------------------------------- Statistics */

const cov = (x: number[], y: number[]) => {
  const a = mean(x),
    b = mean(y);
  return mean(x.map((v, i) => (v - a) * ((y[i] ?? 0) - b)));
};
const choose = (n: number, k: number) => {
  let c = 1;
  for (let i = 0; i < k; i += 1) c = (c * (n - i)) / (i + 1);
  return Math.round(c);
};
const binom = (n: number, k: number, p: number) => choose(n, k) * p ** k * (1 - p) ** (n - k);
const PCT: Gen<number> = whole(5, 95);
const statistics = (): Problem[] => [
  one<[number[], number[]]>(
    "st-cov",
    "Do They Move Together?",
    "easy",
    7,
    ["covariance"],
    ["Return the covariance of `x` and `y`: the mean of (x − mean of x) × (y − mean of y).", FIVE],
    twin(0, 50),
    "double",
    cov,
    [
      "Two means first.",
      "One product for each pair.",
      "Above 0: when one is high, the other tends to be.",
    ],
    "Multiplying the values without taking the means away.",
    even,
  ),
  one<[number[], number[]]>(
    "st-corr",
    "From −1 to 1",
    "medium",
    7,
    ["correlation"],
    [
      "Return the correlation of `x` and `y`: covariance / (spread of x × spread of y); 0 if one of them never changes.",
      FIVE,
    ],
    twin(0, 50),
    "double",
    (x, y) => {
      const s = Math.sqrt(variance(x) * variance(y));
      return s ? cov(x, y) / s : 0;
    },
    [
      "Covariance and two standard deviations.",
      "Use n everywhere or n − 1 everywhere.",
      "Check that the spread isn't 0.",
    ],
    "Mixing n and n − 1.",
    even,
  ),
  one<[number[], number[]]>(
    "st-rank-corr",
    "Only the Order Counts",
    "hard",
    7,
    ["correlation", "ranks"],
    [
      "Return the rank correlation: replace each value by its rank (1 is the smallest, equal values share the mean of their ranks), then work out the ordinary correlation of the ranks; 0 if one of them never changes.",
      FIVE,
    ],
    twin(0, 30),
    "double",
    (x, y) => {
      const rank = (v: number[]) =>
        v.map((a) => v.filter((b) => b < a).length + (v.filter((b) => b === a).length + 1) / 2);
      const a = rank(x),
        b = rank(y);
      const s = Math.sqrt(variance(a) * variance(b));
      return s ? cov(a, b) / s : 0;
    },
    [
      "Rank = how many are smaller + (how many are equal + 1) / 2.",
      "Then it's the correlation you know.",
      "One wild value can't spoil it.",
    ],
    "Giving equal values different ranks.",
    even,
  ),
  one<[number[], number[]]>(
    "st-line",
    "The Line Through the Cloud",
    "medium",
    7,
    ["regression"],
    [
      "Return the slope of the least-squares line for y from x: covariance / variance of x; 0 if x never changes.",
      FIVE,
    ],
    twin(0, 60),
    "double",
    (x, y) => (variance(x) ? cov(x, y) / variance(x) : 0),
    [
      "Both with the same n.",
      "Intercept = mean of y − slope × mean of x.",
      "Swapping x and y gives another line.",
    ],
    "Dividing by the variance of y.",
    even,
  ),
  one<[number[], number[]]>(
    "st-r2",
    "How Much Does the Line Explain?",
    "hard",
    7,
    ["regression", "R²"],
    [
      "Fit the least-squares line for y from x and return R² = 1 − (sum of squared errors) / (sum of squared distances of y from its mean). x and y both change.",
      FIVE,
    ],
    twin(0, 60, 3),
    "double",
    (x, y) => {
      const v = variance(x),
        w = variance(y);
      return v && w ? cov(x, y) ** 2 / (v * w) : 0;
    },
    [
      "For one x, it's the squared correlation.",
      "If one of them never changes, return 0.",
      "0.3 may be a lot in medicine and little in physics.",
    ],
    "Reading it as the share of right answers.",
    even,
  ),
  one<[number, number, number]>(
    "st-bayes",
    "Is It Really Ill?",
    "medium",
    2,
    ["Bayes"],
    [
      "A sickness is found in `ill` of 1,000 people. The test finds `hit` percent of the ill and gives a false alarm for `false_` percent of the healthy. Return the chance in percent that someone with a positive test is ill.",
      FIVE,
    ],
    [
      ["ill", "int", whole(1, 200)],
      ["hit", "int", whole(50, 99)],
      ["false_", "int", whole(1, 20)],
    ],
    "double",
    (i, h, f) => (100 * i * h) / (i * h + (1000 - i) * f),
    [
      "Imagine 1,000 people and count.",
      "Ill and positive / all positive.",
      "With a rare sickness, most alarms are false.",
    ],
    "Answering with the test's hit rate.",
  ),
  one<[number, number, number]>(
    "st-binom",
    "Exactly K of N",
    "medium",
    3,
    ["binomial"],
    [
      "Each of `n` visitors buys with a chance of `p` percent, independently. Return the chance that exactly `k` buy.",
      FIVE,
    ],
    [
      ["n", "int", whole(1, 10, 25)],
      ["k", "int", whole(0, 6, 25)],
      ["p", "int", PCT],
    ],
    "double",
    (n, k, p) => (k > n ? 0 : binom(n, k, p / 100)),
    [
      "In how many ways can k of n be chosen?",
      "times p^k times (1 − p)^(n − k).",
      "k above n is impossible.",
    ],
    "Forgetting the number of ways.",
  ),
  one<[number, number, number]>(
    "st-binom-tail",
    "At Least K of N",
    "hard",
    3,
    ["binomial"],
    [
      "Each of `n` visitors buys with a chance of `p` percent, independently. Return the chance that at least `k` buy.",
      FIVE,
    ],
    [
      ["n", "int", whole(1, 10, 25)],
      ["k", "int", whole(0, 6, 25)],
      ["p", "int", PCT],
    ],
    "double",
    (n, k, p) => {
      let t = 0;
      for (let i = k; i <= n; i += 1) t += binom(n, i, p / 100);
      return t;
    },
    ["Add up k, k + 1, … n.", "Or 1 minus the chance of fewer.", "At least 0 is certain: 1."],
    "Leaving out k itself.",
  ),
  one<[number[], number[]]>(
    "st-expect",
    "What to Expect",
    "easy",
    3,
    ["expected value"],
    [
      "`values[i]` comes with the weight `weights[i]`; the chance is its weight divided by all weights, which add up to more than 0. Return the expected value.",
      FIVE,
    ],
    [
      ["values", "int[]", nums(-20, 60, 2)],
      ["weights", "int[]", nums(1, 9, 2)],
    ],
    "double",
    (v, w) => dot(v, w) / sum(w),
    ["Weighted mean.", "Value × chance, added up.", "It needn't be a value that can really come."],
    "Dividing by the number of values.",
    even,
  ),
  one<[number[]]>(
    "st-se",
    "How Sure Is the Mean?",
    "medium",
    4,
    ["standard error"],
    [
      "Return the standard error of the mean: the sample standard deviation (divide by n − 1) / √n.",
      FIVE,
    ],
    [["values", "int[]", nums(0, 90, 2)]],
    "double",
    (v) => Math.sqrt(variance(v, 1) / v.length),
    [
      "Spread of the values first.",
      "Then divide by the root of n.",
      "Four times the data halves it.",
    ],
    "Dividing by n instead of its root.",
  ),
  one<[number[]]>(
    "st-ci",
    "The Interval Around the Mean",
    "hard",
    5,
    ["confidence interval"],
    [
      "Return half the width of the usual 95% interval of the mean: 1.96 × the sample standard deviation (divide by n − 1) / √n.",
      FIVE,
    ],
    [["values", "int[]", nums(0, 90, 2)]],
    "double",
    (v) => 1.96 * Math.sqrt(variance(v, 1) / v.length),
    [
      "1.96 standard errors.",
      "The interval is mean ± this.",
      "For small n, a t-value would be larger than 1.96.",
    ],
    "Thinking that 95% of the values lie inside.",
  ),
  one<[number[], number[]]>(
    "st-t",
    "Two Groups, One Question",
    "hard",
    6,
    ["t-test"],
    [
      "Return Welch's t: (mean of x − mean of y) / √(s²x / nx + s²y / ny), with the sample variances (divide by n − 1); 0 if the root is 0.",
      FIVE,
    ],
    [
      ["x", "int[]", nums(0, 60, 2)],
      ["y", "int[]", nums(0, 60, 2)],
    ],
    "double",
    (x, y) => {
      const s = Math.sqrt(variance(x, 1) / x.length + variance(y, 1) / y.length);
      return s ? (mean(x) - mean(y)) / s : 0;
    },
    [
      "The two lists may differ in length.",
      "Each variance is divided by its own n.",
      "Beyond about ±2 it's hard to call it chance.",
    ],
    "Dividing by the sum of the two spreads.",
  ),
  one<[number[], number[]]>(
    "st-chi",
    "Does the Die Cheat?",
    "medium",
    6,
    ["chi-square"],
    [
      "`seen` are counts, `share` the expected shares as weights (all above 0). The expected count is share × total / sum of shares. Return the sum of (seen − expected)² / expected.",
      FIVE,
    ],
    [
      ["seen", "int[]", nums(0, 60, 2)],
      ["share", "int[]", nums(1, 6, 2)],
    ],
    "double",
    (s, w) => {
      const t = sum(s),
        a = sum(w);
      return t
        ? sum(
            s.map((x, i) => {
              const e = ((w[i] ?? 0) * t) / a;
              return (x - e) ** 2 / e;
            }),
          )
        : 0;
    },
    [
      "First what you'd expect in each class.",
      "The distance squared, in relation to what's expected.",
      "If nothing was seen, return 0.",
    ],
    "Dividing by what was seen.",
    even,
  ),
  one<[number[], number]>(
    "st-perm",
    "Shuffle the Labels",
    "hard",
    8,
    ["permutation test"],
    [
      "`values` holds up to 8 numbers: the first `k` are group A, the others group B. Among all ways to choose which k values are group A, return the share in which the sum of A is at least as large as it really is.",
      FIVE,
    ],
    [
      [
        "values",
        "int[]",
        made(
          "3 to 8 numbers from 0 to 50",
          (r: Rng, big: boolean) => r.many(big ? 8 : r.int(4, 6), () => r.int(0, 50)),
          [[1, 2, 3]],
        ),
      ],
      ["k", "int", whole(1, 3, 7)],
    ],
    "double",
    (v, k) => {
      let n = 0,
        good = 0;
      const real = sum(v.slice(0, k));
      for (let m = 0; m < 2 ** v.length; m += 1) {
        const p = v.filter((_, i) => (m >> i) & 1);
        if (p.length !== k) continue;
        n += 1;
        if (sum(p) >= real) good += 1;
      }
      return good / n;
    },
    [
      "Go through all subsets of size k.",
      "The real one is among them, so the answer is never 0.",
      "If labels meant nothing, how often would it look like this?",
    ],
    "Leaving out the real arrangement.",
    { fit: ([v, k]) => [v, Math.min(k, v.length - 1)] },
  ),
  one<[number[], number[]]>(
    "st-boot",
    "Draw Again From the Same Bag",
    "medium",
    8,
    ["bootstrap"],
    [
      "`draws` are random indexes; each run of n of them (n = the number of values) makes one new sample with repeats. Return the mean of the medians of all full samples.",
      FIVE,
    ],
    [
      ["values", "int[]", nums(0, 90, 3)],
      [
        "draws",
        "int[]",
        made("indexes", (r: Rng, big: boolean) => r.many(big ? 900 : 24, () => r.int(0, 999)), [
          [0, 1, 2, 3, 4, 5],
        ]),
      ],
    ],
    "double",
    (v, d) => {
      const n = v.length,
        out: number[] = [];
      for (let i = 0; i + n <= d.length; i += n)
        out.push(median(d.slice(i, i + n).map((x) => v[x] ?? 0)));
      return out.length ? mean(out) : 0;
    },
    [
      "Cut the indexes into pieces of n.",
      "A value may come twice in a sample.",
      "No full sample: return 0.",
    ],
    "Drawing without repeats: then every sample is the same.",
    {
      fit: ([v, d]) => {
        const s = v.slice(0, 40);
        return [s, d.map((x) => x % s.length)];
      },
    },
  ),
  one<[number, number, number, number]>(
    "st-beta",
    "A Belief That Learns",
    "medium",
    9,
    ["Bayesian"],
    [
      "Before the test, you believe as if you had seen `a` buyers and `b` who didn't buy. Then `yes` buy and `no` don't. Return the new expected rate: (a + yes) / (a + b + yes + no).",
      FIVE,
    ],
    [
      ["a", "int", whole(1, 20)],
      ["b", "int", whole(1, 40)],
      ["yes", "int", whole(0, 50, 5000)],
      ["no", "int", whole(0, 90, 5000)],
    ],
    "double",
    (a, b, y, n) => (a + y) / (a + b + y + n),
    [
      "Old counts and new counts are simply added.",
      "With much data the first belief hardly matters.",
      "It's the mean of a Beta distribution.",
    ],
    "Taking the mean of the old and the new rate.",
  ),
];

/* --------------------------------------------------------------------- Vectors and slopes */

const maths = (): Problem[] => [
  one<[number[], number[]]>(
    "ma-dot",
    "The Dot Product",
    "easy",
    2,
    ["vectors"],
    "Return the sum of the products of the numbers at equal places.",
    twin(-9, 9),
    "int",
    dot,
    [
      "One product for each place.",
      "0 means: at a right angle.",
      "It's the heart of every neural network.",
    ],
    "Adding before multiplying.",
    even,
  ),
  one<[number[]]>(
    "ma-norm",
    "How Long Is the Arrow?",
    "easy",
    1,
    ["vectors", "norm"],
    ["Return the length of the vector: the root of the sum of the squares.", FIVE],
    [["v", "int[]", nums(-9, 9)]],
    "double",
    (v) => Math.sqrt(dot(v, v)),
    ["Pythagoras in any number of dimensions.", "It's the root of v · v.", "Never negative."],
    "Forgetting the root.",
  ),
  one<[number[], number[]]>(
    "ma-cosine",
    "Same Direction?",
    "medium",
    2,
    ["cosine"],
    [
      "Return the cosine of the angle between the two: x · y / (length of x × length of y); 0 if one of them has the length 0.",
      FIVE,
    ],
    twin(-9, 9),
    "double",
    (a, b) => {
      const l = Math.sqrt(dot(a, a) * dot(b, b));
      return l ? dot(a, b) / l : 0;
    },
    [
      "1: same direction, 0: right angle, −1: opposite.",
      "The length doesn't matter.",
      "Search by meaning is built on it.",
    ],
    "Dividing by only one length.",
    even,
  ),
  one<[number[], number[]]>(
    "ma-dist",
    "Two Ways to Measure",
    "easy",
    1,
    ["distance"],
    ["Return the straight distance between the two points: the root of the sum of (x − y)².", FIVE],
    twin(-20, 20),
    "double",
    (a, b) => Math.hypot(...a.map((x, i) => x - (b[i] ?? 0))),
    [
      "Differences, squares, sum, root.",
      "The city-block distance would add absolute values.",
      "Scale the columns first, or the largest decides alone.",
    ],
    "Subtracting the lengths.",
    even,
  ),
  one<[number[][], number[]]>(
    "ma-matvec",
    "Matrix Times Vector",
    "easy",
    3,
    ["matrices"],
    "Return the product of the matrix and the vector: one dot product for each row.",
    [
      ["m", "int[][]", lines(3, -9, 9, 1)],
      [
        "v",
        "int[]",
        made("3 numbers from -9 to 9", (r: Rng) => r.many(3, () => r.int(-9, 9)), [[1, 0, 0]]),
      ],
    ],
    "int[]",
    (m, v) => m.map((row) => dot(row, v)),
    [
      "Each row gives one number.",
      "As many answers as rows.",
      "The vector must be as long as a row.",
    ],
    "Going along the columns.",
  ),
  one<[number[][]]>(
    "ma-gram",
    "Every Row With Every Row",
    "medium",
    3,
    ["matrices"],
    "Return the matrix of all dot products of the rows with each other: the number in row i and column j is row i · row j.",
    [
      [
        "m",
        "int[][]",
        made(
          "1 to 30 rows of 3 numbers from -9 to 9",
          (r: Rng, big: boolean) =>
            r.many(big ? 25 : r.int(2, 3), () => r.many(3, () => r.int(-9, 9))),
          [[[1, 2, 3]]],
        ),
      ],
    ],
    "int[][]",
    (m) => m.map((a) => m.map((b) => dot(a, b))),
    [
      "It's m times its transpose.",
      "The result is symmetric.",
      "On the diagonal stand squared lengths.",
    ],
    "Multiplying columns instead of rows.",
  ),
  one<[number[][]]>(
    "ma-det",
    "Does It Squash the Plane?",
    "medium",
    4,
    ["determinant"],
    "Return the determinant of the 3 × 3 matrix.",
    [
      [
        "m",
        "int[][]",
        made(
          "3 rows of 3 numbers from -9 to 9",
          (r: Rng) => r.many(3, () => r.many(3, () => r.int(-9, 9))),
          [
            [
              [1, 0, 0],
              [0, 1, 0],
              [0, 0, 1],
            ],
          ],
        ),
      ],
    ],
    "int",
    (m) => {
      const c = m.flat();
      const g = (i: number) => c[i] ?? 0;
      return (
        g(0) * (g(4) * g(8) - g(5) * g(7)) -
        g(1) * (g(3) * g(8) - g(5) * g(6)) +
        g(2) * (g(3) * g(7) - g(4) * g(6))
      );
    },
    [
      "Go along the first row.",
      "The signs are +, −, +.",
      "0: some direction is lost, and there's no inverse.",
    ],
    "Forgetting the minus in the middle.",
  ),
  one<[number[][], number]>(
    "ma-power",
    "The Direction That Stays",
    "hard",
    5,
    ["eigenvalues", "iteration"],
    [
      "`m` is a symmetric 2 × 2 matrix with numbers above 0. Begin with v = (1, 1) and do `steps` times: v = m · v, then divide v by its length. Return v · (m · v): it comes close to the largest eigenvalue.",
      FIVE,
    ],
    [
      [
        "m",
        "int[][]",
        made(
          "[[a, b], [b, c]] with numbers from 1 to 9",
          (r: Rng) => {
            const b = r.int(1, 9);
            return [
              [r.int(1, 9), b],
              [b, r.int(1, 9)],
            ];
          },
          [
            [
              [1, 1],
              [1, 1],
            ],
          ],
        ),
      ],
      ["steps", "int", whole(1, 12, 50)],
    ],
    "double",
    (m, n) => {
      let v = [1, 1];
      const go = (u: number[]) => m.map((row) => dot(row, u));
      for (let i = 0; i < n; i += 1) {
        const w = go(v),
          l = Math.hypot(...w);
        v = w.map((x) => x / l);
      }
      return dot(v, go(v));
    },
    [
      "Two small functions: multiply, and length.",
      "Dividing keeps the numbers from exploding.",
      "The same idea ranked the first web pages.",
    ],
    "Dividing by the sum instead of the length.",
  ),
  one<[number[], number]>(
    "ma-poly",
    "The Slope at a Point",
    "easy",
    6,
    ["derivatives"],
    "`c` are the coefficients of c[0] + c[1]·x + c[2]·x² + … Return the slope at `x`.",
    [
      [
        "c",
        "int[]",
        made(
          "1 to 6 numbers from -9 to 9",
          (r: Rng, big: boolean) => r.many(big ? 6 : r.int(3, 4), () => r.int(-9, 9)),
          [[5]],
        ),
      ],
      ["x", "int", whole(-5, 5)],
    ],
    "int",
    (c, x) => sum(c.map((a, i) => (i ? a * i * x ** (i - 1) : 0))),
    ["The slope of xⁿ is n · xⁿ⁻¹.", "The constant has none.", "Check with (f(x + h) − f(x)) / h."],
    "Keeping the constant.",
  ),
  one<[number, number, number]>(
    "ma-descent",
    "Walk Downhill",
    "medium",
    8,
    ["gradient descent"],
    [
      "f(x) = (x − 3)². Begin at `start` and take `steps` steps: x = x − rate × slope, where rate = `rate` / 100 and the slope is 2 × (x − 3). Return x.",
      FIVE,
    ],
    [
      ["start", "int", whole(-20, 20)],
      ["steps", "int", whole(1, 8, 60)],
      ["rate", "int", whole(1, 95)],
    ],
    "double",
    (x, n, r) => {
      let v = x;
      for (let i = 0; i < n; i += 1) v -= (r / 100) * 2 * (v - 3);
      return v;
    },
    [
      "The distance to 3 shrinks by the same factor each time.",
      "Small rate: slow. Above 1: it flies away.",
      "At 50 it lands on 3 at once.",
    ],
    "Adding the slope instead of taking it away.",
  ),
  one<[number, number, number]>(
    "ma-momentum",
    "A Ball Rolling Downhill",
    "hard",
    8,
    ["gradient descent", "momentum"],
    [
      "f(x) = x². Begin at `start` with the speed 0. In each of `steps` steps: speed = 0.9 × speed + slope (2x), then x = x − rate × speed, with rate = `rate` / 1,000. Return x.",
      FIVE,
    ],
    [
      ["start", "int", whole(-20, 20)],
      ["steps", "int", whole(1, 10, 80)],
      ["rate", "int", whole(1, 100)],
    ],
    "double",
    (s, n, r) => {
      let x = s,
        v = 0;
      for (let i = 0; i < n; i += 1) {
        v = 0.9 * v + 2 * x;
        x -= (r / 1000) * v;
      }
      return x;
    },
    [
      "Two numbers of state.",
      "The speed remembers old slopes.",
      "It may roll past the bottom and come back.",
    ],
    "Using the new x in the slope of the same step.",
  ),
  one<[number, number, number]>(
    "ma-chain",
    "Back Through Two Steps",
    "medium",
    7,
    ["chain rule"],
    "a = w × x, then loss = (a − y)². Return the slope of the loss with respect to `w`: 2 × (w·x − y) × x.",
    [
      ["w", "int", whole(-9, 9)],
      ["x", "int", whole(-9, 9)],
      ["y", "int", whole(-20, 20)],
    ],
    "int",
    (w, x, y) => 2 * (w * x - y) * x,
    [
      "Slope of the outer part: 2 × (a − y).",
      "Slope of the inner part: x.",
      "Multiply them: that's the chain rule.",
    ],
    "Leaving out the inner slope.",
  ),
  one<[number[]]>(
    "ma-entropy",
    "How Surprising Is It?",
    "medium",
    10,
    ["entropy"],
    [
      "`counts` are how often each kind came, at least one above 0. Return the entropy in bits: −Σ p × log₂ p, where kinds with the count 0 add nothing.",
      FIVE,
    ],
    [["counts", "int[]", nums(0, 30)]],
    "double",
    (c) => {
      const t = sum(c);
      return t ? sum(c.map((x) => (x ? -(x / t) * Math.log2(x / t) : 0))) + 0 : 0;
    },
    ["Chances first.", "log of 0 isn't there: leave those out.", "Two equal kinds have 1 bit."],
    "Taking the natural logarithm.",
  ),
  one<[number[], number[]]>(
    "ma-cross",
    "The Price of a Wrong Belief",
    "hard",
    10,
    ["cross-entropy", "KL"],
    [
      "`p` and `q` are weights of two distributions, all above 0; the chances are the weights divided by their sum. Return the KL divergence in bits: Σ p × log₂(p / q).",
      FIVE,
    ],
    twin(1, 20),
    "double",
    (a, b) => {
      const s = sum(a),
        t = sum(b);
      return sum(a.map((x, i) => (x / s) * Math.log2(x / s / ((b[i] ?? 1) / t)))) + 0;
    },
    [
      "Turn both into chances.",
      "It's 0 only if both are equal.",
      "The two sides can't be swapped.",
    ],
    "Using the weights without dividing.",
    even,
  ),
];

/* ------------------------------------------------------------------------------- Models */

const ROWS2 = lines(2, 0, 100, 2);
const sig = (z: number) => 1 / (1 + Math.exp(-z));
const TRUTH: Spec<[number[], number[]]>["params"] = [
  ["truth", "int[]", nums(0, 1, 3)],
  ["guess", "int[]", nums(0, 1, 3)],
];
const four = (t: number[], g: number[]) => {
  const c = (a: number, b: number) => t.filter((x, i) => x === a && g[i] === b).length;
  return { tp: c(1, 1), fp: c(0, 1), fn: c(1, 0), tn: c(0, 0) };
};
const SCORES = [
  {
    id: "accuracy",
    name: "Accuracy",
    text: "the share of right guesses",
    get: (m: ReturnType<typeof four>) => (m.tp + m.tn) / (m.tp + m.tn + m.fp + m.fn),
    hint: "With 1% frauds, “never a fraud” reaches 99%.",
  },
  {
    id: "precision",
    name: "Precision",
    text: "how many of those guessed 1 are really 1 (0 if none is guessed 1)",
    get: (m: ReturnType<typeof four>) => (m.tp + m.fp ? m.tp / (m.tp + m.fp) : 0),
    hint: "When it cries wolf, is there one?",
  },
  {
    id: "recall",
    name: "Recall",
    text: "how many of the real 1s are guessed 1 (0 if there are none)",
    get: (m: ReturnType<typeof four>) => (m.tp + m.fn ? m.tp / (m.tp + m.fn) : 0),
    hint: "How many wolves does it find?",
  },
  {
    id: "f1",
    name: "F1",
    text: "2 × precision × recall / (precision + recall), which is 2·tp / (2·tp + fp + fn) (0 if there's nothing to divide by)",
    get: (m: ReturnType<typeof four>) =>
      2 * m.tp + m.fp + m.fn ? (2 * m.tp) / (2 * m.tp + m.fp + m.fn) : 0,
    hint: "It's low as soon as one of the two is low.",
  },
  {
    id: "mcc",
    name: "The Fair Coefficient",
    text: "(tp·tn − fp·fn) / √((tp+fp)(tp+fn)(tn+fp)(tn+fn)) (0 if the root is 0)",
    get: (m: ReturnType<typeof four>) => {
      const d = Math.sqrt((m.tp + m.fp) * (m.tp + m.fn) * (m.tn + m.fp) * (m.tn + m.fn));
      return d ? (m.tp * m.tn - m.fp * m.fn) / d : 0;
    },
    hint: "It uses all four fields, so a rare class can't be ignored.",
  },
];
const giniOf = (v: number[]) => {
  const n = v.length,
    p = n ? sum(v) / n : 0;
  return 2 * p * (1 - p);
};
const models = (): Problem[] => [
  ...SCORES.map((s, i) =>
    one<[number[], number[]]>(
      `ml-${s.id}`,
      `Judge a Classifier: ${s.name}`,
      i < 2 ? "easy" : i < 4 ? "medium" : "hard",
      i < 2 ? 4 : 10,
      ["evaluation"],
      [`\`truth\` and \`guess\` hold 1 or 0 for each case. Return ${s.text}.`, FIVE],
      TRUTH,
      "double",
      (t, g) => s.get(four(t, g)),
      ["Count tp, fp, fn and tn first.", s.hint, "Think of the case where you'd divide by 0."],
      "Swapping false alarms and missed ones.",
      even,
    ),
  ),
  one<[number[][], number[]]>(
    "ml-knn",
    "Ask the Three Nearest",
    "medium",
    7,
    ["k-nearest neighbours"],
    "Rows are [x, y, class] with the class 0 or 1. Return the class that most of the 3 rows nearest to `point` have (straight distance; of equally near ones, the earlier row).",
    [
      [
        "rows",
        "int[][]",
        made(
          "3 to 200 rows, x and y from 0 to 100",
          (r: Rng, big: boolean) =>
            r.many(big ? 180 : r.int(5, 7), () => [
              r.int(0, big ? 100 : 20),
              r.int(0, big ? 100 : 20),
              r.int(0, 1),
            ]),
          [
            [
              [0, 0, 1],
              [1, 1, 1],
              [5, 5, 0],
            ],
          ],
        ),
      ],
      [
        "point",
        "int[]",
        made("two numbers from 0 to 100", (r: Rng) => [r.int(0, 20), r.int(0, 20)], [[0, 0]]),
      ],
    ],
    "int",
    (rows, [px = 0, py = 0]) => {
      const near = rows
        .map(([x = 0, y = 0, c = 0], i) => [(x - px) ** 2 + (y - py) ** 2, i, c])
        .sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0))
        .slice(0, 3);
      return sum(near.map((n) => n[2] ?? 0)) >= 2 ? 1 : 0;
    },
    [
      "Sort by (squared distance, index).",
      "Three neighbours can't be undecided.",
      "No root needed to compare distances.",
    ],
    "Not scaling the columns: a salary would drown an age.",
  ),
  one<[number[], number[]]>(
    "ml-stump",
    "One Good Question",
    "hard",
    6,
    ["decision tree", "Gini"],
    [
      "`x` is a feature, `y` the class 0 or 1. A split at t puts rows with x ≤ t to the left, the others to the right; t is one of the values except the largest. Its impurity is the mean of 2p(1 − p) of both sides, weighted by their size (p = share of 1s). Return the smallest impurity; if x never changes, the impurity of everything.",
      FIVE,
    ],
    [
      ["x", "int[]", nums(0, 60, 3)],
      ["y", "int[]", nums(0, 1, 3)],
    ],
    "double",
    (x, y) => {
      const cuts = sorted([...new Set(x)]).slice(0, -1);
      return cuts.length
        ? Math.min(
            ...cuts.map((t) => {
              const l = y.filter((_, i) => (x[i] ?? 0) <= t),
                r = y.filter((_, i) => (x[i] ?? 0) > t);
              return (l.length * giniOf(l) + r.length * giniOf(r)) / y.length;
            }),
          )
        : giniOf(y);
    },
    [
      "Try every value as the border.",
      "Two sides, two impurities, one weighted mean.",
      "0 means a perfect question.",
    ],
    "Taking the plain mean of the two sides.",
    even,
  ),
  one<[number[], number]>(
    "ml-kmeans",
    "One Round of K-Means",
    "medium",
    8,
    ["clustering"],
    [
      "`points` lie on a line, two centres begin at the smallest and the largest point. Do `rounds` times: each point goes to the nearer centre (equal: the first), then each centre moves to the mean of its points. Return the distance between the two centres at the end.",
      FIVE,
    ],
    [
      ["points", "int[]", nums(0, 100, 2)],
      ["rounds", "int", whole(1, 3, 10)],
    ],
    "double",
    (v, n) => {
      let a = Math.min(...v),
        b = Math.max(...v);
      if (a === b) return 0;
      for (let i = 0; i < n; i += 1) {
        const l = v.filter((x) => Math.abs(x - a) <= Math.abs(x - b)),
          r = v.filter((x) => Math.abs(x - a) > Math.abs(x - b));
        a = mean(l);
        if (r.length) b = mean(r);
      }
      return b - a;
    },
    [
      "Assign, then move.",
      "Both centres move at the same moment.",
      "If all points are equal, the distance is 0.",
    ],
    "Moving the first centre before all points are assigned.",
  ),
  one<[number, number, number]>(
    "ml-sigmoid",
    "From a Score to a Chance",
    "easy",
    3,
    ["logistic regression"],
    ["Return the chance 1 / (1 + e^(−z)) for z = (`w` × `x` + `b`) / 10.", FIVE],
    [
      ["w", "int", whole(-9, 9)],
      ["x", "int", whole(-9, 9)],
      ["b", "int", whole(-9, 9)],
    ],
    "double",
    (w, x, b) => sig((w * x + b) / 10),
    ["Work out z first.", "z = 0 is exactly a half.", "It never quite reaches 0 or 1."],
    "Forgetting the minus in the exponent.",
  ),
  one<[number[], number[]]>(
    "ml-logloss",
    "Punish Wrong Confidence",
    "medium",
    3,
    ["log loss"],
    [
      "`truth` is 0 or 1, `chance` the forecast chance of a 1 in percent (1 to 99). Return the mean of −ln(chance given to what really happened).",
      FIVE,
    ],
    [
      ["truth", "int[]", nums(0, 1, 2)],
      ["chance", "int[]", nums(1, 99, 2)],
    ],
    "double",
    (t, c) => mean(t.map((x, i) => -Math.log((x ? (c[i] ?? 50) : 100 - (c[i] ?? 50)) / 100))),
    [
      "For a 0, the chance given to it is 100 − c.",
      "Sure and wrong costs a lot.",
      "Always saying 50% costs 0.693.",
    ],
    "Using the chance of a 1 for every row.",
    even,
  ),
  one<[number[], number]>(
    "ml-scale",
    "All Columns Alike",
    "easy",
    9,
    ["scaling"],
    "Bring the values to the range from 0 to `top`: (value − smallest) × top / (largest − smallest), rounded down; if all are equal, all are 0.",
    [
      ["values", "int[]", nums(-50, 200, 2)],
      ["top", "int", whole(1, 100)],
    ],
    "int[]",
    (v, t) => {
      const a = Math.min(...v),
        b = Math.max(...v);
      return v.map((x) => (a === b ? 0 : Math.floor(((x - a) * t) / (b - a))));
    },
    [
      "Find the borders on the training data only.",
      "The smallest becomes 0, the largest top.",
      "Equal values: there's nothing to divide by.",
    ],
    "Fitting the borders on the test data too.",
  ),
  one<[number, number]>(
    "ml-folds",
    "Everyone Is Tested Once",
    "easy",
    9,
    ["cross-validation"],
    "`n` rows are cut into `k` folds in order; the first n % k folds have one row more. Return the sizes of the folds.",
    [
      ["n", "int", whole(5, 40, 1000)],
      ["k", "int", whole(2, 5)],
    ],
    "int[]",
    (n, k) => Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0)),
    ["Base size and a remainder.", "The sizes add up to n.", "Shuffle first, unless time matters."],
    "Leaving the remainder out.",
  ),
  one<[number[], number[], number]>(
    "ml-ridge",
    "Hold the Slope Back",
    "hard",
    5,
    ["regularisation"],
    [
      "For y ≈ w × x without a constant, ridge regression gives w = Σ x·y / (Σ x² + penalty). Return w (0 if there's nothing to divide by).",
      FIVE,
    ],
    [
      ["x", "int[]", nums(-9, 9, 2)],
      ["y", "int[]", nums(-30, 30, 2)],
      ["penalty", "int", whole(0, 50, 1000)],
    ],
    "double",
    (x, y, l) => {
      const d = dot(x, x) + l;
      return d ? dot(x, y) / d + 0 : 0;
    },
    [
      "Two sums.",
      "The larger the penalty, the closer to 0.",
      "It costs a little on the training data and wins on new data.",
    ],
    "Adding the penalty to the top.",
    {
      fit: ([a, b, l]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n), l];
      },
    },
  ),
  one<[number[][]]>(
    "ml-bayes",
    "Count and Decide",
    "hard",
    12,
    ["naive Bayes"],
    [
      "Rows are [word, class], both 0 or 1: does the mail hold the word, and is it spam? Return the chance that a mail with the word is spam: P(word | spam) × P(spam) against the same for no spam, where P(word | class) = (mails of the class with the word + 1) / (mails of the class + 2).",
      FIVE,
    ],
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows of 0 and 1",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(5, 8), () => {
              const s = r.int(0, 1);
              return [r.next() < (s ? 0.7 : 0.2) ? 1 : 0, s];
            }),
          [[[1, 1]]],
        ),
      ],
    ],
    "double",
    (rows) => {
      const f = (c: number) => {
        const m = rows.filter((r) => r[1] === c);
        return (
          ((m.filter((r) => r[0] === 1).length + 1) / (m.length + 2)) * (m.length / rows.length)
        );
      };
      return f(1) / (f(0) + f(1));
    },
    [
      "Two products, one for each class.",
      "Then the share of the spam product.",
      "The +1 keeps a chance from being 0.",
    ],
    "Forgetting how frequent spam is at all.",
  ),
  one<[number[][]]>(
    "ml-nearest-pair",
    "The Two Most Alike",
    "easy",
    8,
    ["clustering"],
    "Return the indexes `[i, j]`, i < j, of the two points with the smallest distance; of equal ones, the first in the order of (i, j).",
    [["points", "int[][]", ROWS2]],
    "int[]",
    (p) => {
      let best = Infinity,
        at = [0, 1];
      p.forEach((a, i) =>
        p.forEach((b, j) => {
          const d = ((a[0] ?? 0) - (b[0] ?? 0)) ** 2 + ((a[1] ?? 0) - (b[1] ?? 0)) ** 2;
          if (i < j && d < best) {
            best = d;
            at = [i, j];
          }
        }),
      );
      return at;
    },
    [
      "Every pair once.",
      "Squared distances are enough.",
      "Hierarchical clustering joins such pairs again and again.",
    ],
    "Comparing a point with itself.",
  ),
];

/* -------------------------------------------------------------------- Cleaning and joining */

const MESSY: Gen<string[]> = made(
  "1 to 300 texts",
  (r: Rng, big: boolean) =>
    r.many(big ? 250 : r.int(5, 7), () => {
      const n = r.int(1, 4000);
      return r.pick([
        `${n}`,
        ` ${n} `,
        `₹${n}`,
        `Rs ${n}`,
        n > 999 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, "0")}` : `${n}`,
        "n/a",
        "",
        "-",
      ]);
    }),
  [["n/a"], ["1,200"]],
);
const NAMES = ["Asha", "ravi", "MEERA", "john", "Sara"];
const cleaning = (): Problem[] => [
  one<[string[]]>(
    "cl-money",
    "₹1,200 Is a Number",
    "easy",
    4,
    ["cleaning", "parsing"],
    'Texts such as "₹1,200", " 300 ", "Rs 45" hold amounts; others hold no digit at all. Return the numbers, with -1 for a text without digits.',
    [["texts", "string[]", MESSY]],
    "int[]",
    (l) =>
      l.map((x) => {
        const d = x.replace(/\D/g, "");
        return d ? Number(d) : -1;
      }),
    [
      "Keep the digits, drop the rest.",
      "Nothing left: it's missing.",
      "Never turn a missing value into 0 in silence.",
    ],
    "Turning “n/a” into 0: the mean falls.",
  ),
  one<[string[]]>(
    "cl-names",
    "One Person, Three Spellings",
    "easy",
    4,
    ["cleaning", "duplicates"],
    "Clean each name: no spaces at the ends, one space inside, first letters large, the others small. Return the different names in the order in which they first come.",
    [
      [
        "names",
        "string[]",
        made(
          "1 to 200 names of one or two words",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 150 : r.int(5, 7),
              () => `${r.pick(["", " "])}${r.pick(NAMES)}${r.pick(["", " rao", "  Rao", " RAO "])}`,
            ),
          [[" asha "]],
        ),
      ],
    ],
    "string[]",
    (l) => [
      ...new Set(
        l.map((x) =>
          x
            .trim()
            .split(/\s+/)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
            .join(" "),
        ),
      ),
    ],
    [
      "Split into words, repair each, join with one space.",
      "Then remove repeats and keep the order.",
      "Write the rule down: “McDonald” would suffer.",
    ],
    "Removing repeats before cleaning.",
  ),
  one<[string[]]>(
    "cl-dates",
    "Which Day Was That?",
    "medium",
    4,
    ["cleaning", "dates"],
    'Dates come as "2026-01-05", "05/01/2026" (day first) or "5 Jan 2026". Return all as "2026-01-05".',
    [
      [
        "dates",
        "string[]",
        made(
          "1 to 200 dates",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : r.int(4, 5), () => {
              const d = r.int(1, 28),
                m = r.int(1, 12),
                y = r.int(2019, 2027);
              const p = (n: number) => String(n).padStart(2, "0");
              return r.pick([
                `${y}-${p(m)}-${p(d)}`,
                `${p(d)}/${p(m)}/${y}`,
                `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`,
              ]);
            }),
          [["5 Jan 2026"]],
        ),
      ],
    ],
    "string[]",
    (l) =>
      l.map((x) => {
        const p = (n: string) => n.padStart(2, "0");
        if (x.includes("/")) {
          const [d = "", m = "", y = ""] = x.split("/");
          return `${y}-${m}-${d}`;
        }
        if (x.includes(" ")) {
          const [d = "", m = "", y = ""] = x.split(" ");
          return `${y}-${p(String(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(m) + 1))}-${p(d)}`;
        }
        return x;
      }),
    [
      "What tells the three forms apart?",
      "A dictionary for the months.",
      "Year-month-day sorts correctly as text.",
    ],
    "Reading 05/01 as the 1st of May.",
  ),
  one<[number[]]>(
    "cl-median-fill",
    "Fill With the Middle",
    "easy",
    4,
    ["missing values"],
    "-1 means missing; at least one value is there. Return the list with each -1 replaced by the median of the others, rounded down.",
    [
      [
        "values",
        "int[]",
        made(
          "1 to 400 numbers from 0 to 100, or -1",
          (r: Rng, big: boolean) => {
            const v = r.many(big ? 350 : r.int(5, 8), () => (r.next() < 0.3 ? -1 : r.int(0, 100)));
            v[0] = r.int(0, 100);
            return v;
          },
          [[5], [5, -1]],
        ),
      ],
    ],
    "int[]",
    (v) => {
      const m = Math.floor(median(v.filter((x) => x >= 0)));
      return v.map((x) => (x < 0 ? m : x));
    },
    [
      "The median of what's known.",
      "One extreme value doesn't move it.",
      "Add a column that says it was filled.",
    ],
    "Letting the −1s into the median.",
  ),
  one<[number[][]]>(
    "cl-group-fill",
    "Fill From Your Own Group",
    "medium",
    5,
    ["missing values", "grouping"],
    "Rows are [group, value], and -1 means missing. Return the values, each -1 replaced by the mean of its group's known values, rounded down; if the group has none, it stays -1.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows, groups from 1 to 9, values from 0 to 100 or -1",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(6, 8), () => [
              r.int(1, big ? 9 : 3),
              r.next() < 0.35 ? -1 : r.int(0, 100),
            ]),
          [[[1, -1]]],
        ),
      ],
    ],
    "int[]",
    (rows) => {
      const m = new Map(
        byGroup(rows.filter((r) => (r[1] ?? 0) >= 0)).map(([k, v]) => [
          k,
          Math.floor(mean(v) + 1e-9),
        ]),
      );
      return rows.map(([g = 0, v = 0]) => (v < 0 ? (m.get(g) ?? -1) : v));
    },
    [
      "Means of the known values, group by group.",
      "Then a second pass fills.",
      "A shop in Goa isn't filled with Delhi's mean.",
    ],
    "One mean for everybody.",
  ),
  one<[number[], number, number]>(
    "cl-winsor",
    "Pull the Extremes In",
    "easy",
    4,
    ["outliers"],
    "Values below `low` become low, values above `high` become high.",
    [
      ["values", "int[]", nums(-50, 300)],
      ["low", "int", whole(0, 40)],
      ["high", "int", whole(100, 200)],
    ],
    "int[]",
    (v, a, b) => v.map((x) => Math.max(a, Math.min(b, x))),
    [
      "max and min, one inside the other.",
      "The number of rows stays the same.",
      "Say in the report that you did it.",
    ],
    "Deleting the rows.",
  ),
  one<[string[], string[]]>(
    "cl-join-check",
    "Before You Join",
    "medium",
    5,
    ["joins", "checks"],
    "Two lists of keys are to be joined. Return `[keys only on the left, keys only on the right, keys that occur more than once on the right]`, counting different keys.",
    [
      [
        "left",
        "string[]",
        made(
          "1 to 200 keys",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : r.int(4, 6), () => `k${r.int(1, big ? 90 : 7)}`),
          [["k1"]],
        ),
      ],
      [
        "right",
        "string[]",
        made(
          "1 to 200 keys",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : r.int(4, 6), () => `k${r.int(1, big ? 90 : 7)}`),
          [["k1", "k1"]],
        ),
      ],
    ],
    "int[]",
    (a, b) => {
      const l = new Set(a),
        r = new Set(b);
      return [
        [...l].filter((x) => !r.has(x)).length,
        [...r].filter((x) => !l.has(x)).length,
        [...r].filter((x) => b.indexOf(x) !== b.lastIndexOf(x)).length,
      ];
    },
    [
      "Sets for the first two.",
      "A repeated key on the right multiplies rows.",
      "Do this before every merge.",
    ],
    "Joining first and wondering later.",
  ),
  one<[number[][]]>(
    "cl-pivot",
    "Long to Wide",
    "medium",
    5,
    ["reshape"],
    "Rows are [day, shop, sales] with shops from 0 to 3. Return for each day, ascending, [day, sales of shop 0, 1, 2, 3]; several rows of a pair are added, a missing pair is 0.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows, days from 1 to 60",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(5, 7), () => [
              r.int(1, big ? 60 : 3),
              r.int(0, 3),
              r.int(1, 50),
            ]),
          [[[1, 2, 5]]],
        ),
      ],
    ],
    "int[][]",
    (rows) => {
      const m = new Map<number, number[]>();
      for (const [d = 0, s = 0, v = 0] of rows) {
        const l = m.get(d) ?? [0, 0, 0, 0];
        l[s] = (l[s] ?? 0) + v;
        m.set(d, l);
      }
      return [...m].sort((a, b) => a[0] - b[0]).map(([d, l]) => [d, ...l]);
    },
    [
      "One list of four zeros for each day.",
      "Add at the shop's place.",
      "Is 0 right for “no row”? Ask.",
    ],
    "Overwriting instead of adding.",
  ),
  one<[number[][]]>(
    "cl-melt",
    "Wide to Long",
    "easy",
    5,
    ["reshape"],
    "Each row is [id, a, b, c]. Return [id, column, value] for every value above 0, where the column is 1, 2 or 3, in the order of reading.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 100 rows of 4 numbers from 0 to 50",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(2, 4), (i) => [
              i + 1,
              ...r.many(3, () => r.pick([0, r.int(1, 50)])),
            ]),
          [[[1, 0, 0, 0]], [[1, 5, 0, 6]]],
        ),
      ],
    ],
    "int[][]",
    (rows) => rows.flatMap(([id = 0, ...v]) => v.map((x, i) => [id, i + 1, x]).filter((r) => r[2])),
    ["Two loops: rows, then columns.", "Most charts want the long shape.", "Leave out the zeros."],
    "Losing which column a value came from.",
  ),
  one<[number[][]]>(
    "cl-dedupe",
    "Keep the Newest",
    "medium",
    4,
    ["duplicates"],
    "Rows are [id, version, value]. Return for each id, ascending, the row with the largest version; of equal versions, the later row.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows, ids from 1 to 50, versions from 1 to 9",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(5, 8), () => [
              r.int(1, big ? 50 : 3),
              r.int(1, big ? 9 : 4),
              r.int(1, 99),
            ]),
          [
            [
              [1, 1, 5],
              [1, 1, 6],
            ],
          ],
        ),
      ],
    ],
    "int[][]",
    (rows) => {
      const m = new Map<number, number[]>();
      for (const r of rows) {
        const o = m.get(r[0] ?? 0);
        if (!o || (r[1] ?? 0) >= (o[1] ?? 0)) m.set(r[0] ?? 0, r);
      }
      return [...m.values()].sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
    },
    [
      "A dictionary from id to the best row so far.",
      "≥, not >, so that later ones win.",
      "Sort by id at the end.",
    ],
    "Keeping the first one that comes.",
  ),
  one<[number[], number]>(
    "cl-bins",
    "Ages Into Groups",
    "easy",
    7,
    ["features", "bins"],
    "Return for each value the number of its bin of `width`: 0 for 0 to width − 1, and so on.",
    [
      ["values", "int[]", nums(0, 120)],
      ["width", "int", whole(5, 25)],
    ],
    "int[]",
    (v, w) => v.map((x) => Math.floor(x / w)),
    [
      "Whole-number division.",
      "Equal widths are easy to read, equal counts easier to compare.",
      "The first bin begins at 0.",
    ],
    "Off by one at the borders.",
  ),
  one<[string[]]>(
    "cl-onehot",
    "Words Into Columns",
    "easy",
    7,
    ["features", "encoding"],
    "Return one row for each word, with a 1 in the column of that word and 0 elsewhere. The columns are the different words in alphabetical order.",
    [
      [
        "words",
        "string[]",
        made(
          "1 to 100 words",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(3, 5), () =>
              r.pick(["red", "blue", "green", ...(big ? ["pink", "grey"] : [])]),
            ),
          [["red"]],
        ),
      ],
    ],
    "int[][]",
    (l) => {
      const c = [...new Set(l)].sort();
      return l.map((w) => c.map((x) => Number(x === w)));
    },
    [
      "The columns come from a sorted set.",
      "Each row has exactly one 1.",
      "A word that's new tomorrow has no column: think of that.",
    ],
    "Numbers 0, 1, 2 instead: a model would think that green is twice blue.",
  ),
  one<[string[], number[]]>(
    "cl-target",
    "A Number for Each City",
    "hard",
    7,
    ["features", "encoding"],
    [
      "Replace each city by a mean of `y` that doesn't look at the row itself: the mean of y over the OTHER rows of the same city; if there are none, the mean of all y. Return the sum of these numbers.",
      FIVE,
    ],
    [
      [
        "city",
        "string[]",
        made(
          "2 to 200 cities",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : r.int(4, 6), () => r.pick(["Pune", "Delhi", "Goa", "Agra"])),
          [["Goa", "Goa"]],
        ),
      ],
      ["y", "int[]", nums(0, 100, 2)],
    ],
    "double",
    (c, y) => {
      const all = mean(y);
      return sum(
        c.map((x, i) => {
          const o = y.filter((_, j) => j !== i && c[j] === x);
          return o.length ? mean(o) : all;
        }),
      );
    },
    [
      "Sum and count for each city.",
      "Take away the row's own y, and 1 from the count.",
      "Otherwise the target leaks into the feature.",
    ],
    "Including the row itself.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
];

/* ------------------------------------------------------------------------------- Charts */

const charts = (): Problem[] => [
  one<[number, number, number]>(
    "vz-scale",
    "From Rupees to Pixels",
    "easy",
    2,
    ["scales"],
    "An axis goes from 0 to `top` and is `height` pixels tall, with 0 at the bottom; pixels count from the top. Return the pixel row of `value`, rounded down.",
    [
      ["value", "int", whole(0, 700, 100000)],
      ["top", "int", whole(4, 1000, 100000)],
      ["height", "int", whole(100, 600, 2000)],
    ],
    "int",
    (v, t, h) => Math.floor(((t - v) * h) / t),
    [
      "Share of the axis × height.",
      "Turn it round: pixels grow downwards.",
      "The value 0 lies at `height`, the value top at 0.",
    ],
    "Drawing the chart upside down.",
    { fit: ([v, t, h]) => [Math.min(v, t), t, h] },
  ),
  one<[number]>(
    "vz-nice",
    "Round Numbers on the Axis",
    "medium",
    2,
    ["axes", "ticks"],
    "Return the smallest number of the form 1, 2 or 5 times a power of ten that's at least `max`: a good end for an axis.",
    [["max", "int", whole(1, 9000, 900000000)]],
    "int",
    (m) => {
      for (let p = 1; ; p *= 10) for (const k of [1, 2, 5]) if (k * p >= m) return k * p;
    },
    [
      "1, 2, 5, 10, 20, 50 …",
      "Take the first that's large enough.",
      "People read 200 more easily than 187.",
    ],
    "Ending the axis at the largest value.",
  ),
  one<[number, number]>(
    "vz-ticks",
    "Where Do the Marks Go?",
    "medium",
    2,
    ["axes", "ticks"],
    "Choose the smallest step of the form 1, 2 or 5 times a power of ten with which at most `most` steps reach from 0 to at least `max`. Return all marks from 0 to the first that's ≥ max.",
    [
      ["max", "int", whole(1, 900, 100000)],
      ["most", "int", whole(3, 8)],
    ],
    "int[]",
    (m, k) => {
      for (let p = 1; ; p *= 10)
        for (const s of [1, 2, 5])
          if (s * p * k >= m) {
            const n = Math.ceil(m / (s * p));
            return Array.from({ length: n + 1 }, (_, i) => i * s * p);
          }
    },
    ["Find the step first.", "Then 0, step, 2 × step …", "Stop when max is covered."],
    "Dividing max into equal, crooked pieces.",
  ),
  one<[number[], number, number]>(
    "vz-hist",
    "Count for a Histogram",
    "easy",
    3,
    ["histogram"],
    "The bins are [start, start + width), [start + width, start + 2·width) … up to the last one that's needed for the largest value. Return the counts, empty bins included. All values are at least start.",
    [
      ["values", "int[]", nums(20, 120)],
      ["start", "int", whole(0, 20)],
      ["width", "int", whole(5, 25)],
    ],
    "int[]",
    (v, s, w) => {
      const o = Array.from({ length: Math.floor((Math.max(...v) - s) / w) + 1 }, () => 0);
      for (const x of v) {
        const i = Math.floor((x - s) / w);
        o[i] = (o[i] ?? 0) + 1;
      }
      return o;
    },
    [
      "Bin = (value − start) / width, rounded down.",
      "How many bins does the largest value need?",
      "Empty bins must be drawn: gaps are information.",
    ],
    "Leaving the empty bins out.",
  ),
  one<[number[]]>(
    "vz-box",
    "Five Numbers for a Box",
    "medium",
    3,
    ["box plot"],
    [
      "Return where the upper whisker ends: the largest value that's at most Q3 + 1.5 × (Q3 − Q1). A quartile stands at q × (n − 1) of the sorted list, counted from 0, between two values the matching point.",
    ],
    [["values", "int[]", nums(0, 200, 4)]],
    "int",
    (v) => {
      const a = quantile(v, 0.25),
        b = quantile(v, 0.75);
      return Math.max(...v.filter((x) => x <= b + 1.5 * (b - a) + 1e-9));
    },
    [
      "The whisker ends at a real value.",
      "What's beyond is drawn as single points.",
      "It isn't simply the maximum.",
    ],
    "Drawing the whisker to the fence.",
  ),
  one<[number[][]]>(
    "vz-stack",
    "Stack the Bars",
    "easy",
    3,
    ["stacked bars"],
    "Each row holds the parts of one bar from the bottom up. Return for each bar the heights at which its parts begin.",
    [["bars", "int[][]", lines(3, 0, 40, 1)]],
    "int[][]",
    (b) => b.map((r) => r.map((_, i) => sum(r.slice(0, i)))),
    [
      "The first begins at 0.",
      "Each next one where the last ended.",
      "Only the lowest part can be compared well across bars.",
    ],
    "Starting every part at 0.",
  ),
  one<[number, number]>(
    "vz-circle",
    "Twice as Large?",
    "medium",
    6,
    ["honest charts"],
    [
      "A circle for the value 100 has the radius `base`. Return the radius of the circle for `value` if the AREA should show the value.",
      FIVE,
    ],
    [
      ["value", "int", whole(1, 400, 100000)],
      ["base", "int", whole(5, 40)],
    ],
    "double",
    (v, b) => b * Math.sqrt(v / 100),
    [
      "Area grows with the square of the radius.",
      "So take the root.",
      "Four times the value: twice the radius.",
    ],
    "Scaling the radius: 2 then looks like 4.",
  ),
  one<[number, number, number]>(
    "vz-lie",
    "How Much Does the Chart Lie?",
    "medium",
    6,
    ["honest charts"],
    [
      "Two bars show `a` and `b` (b > a), but the axis begins at `cut`, below a. Return the lie factor: ((b − cut) / (a − cut)) / (b / a).",
      FIVE,
    ],
    [
      ["a", "int", whole(50, 200, 1000)],
      ["b", "int", whole(60, 300, 2000)],
      ["cut", "int", whole(0, 45)],
    ],
    "double",
    (a, b, c) => (b - c) / (a - c) / (b / a),
    ["How many times taller does it look?", "How many times larger is it?", "1 is honest."],
    "Comparing differences instead of proportions.",
    { fit: ([a, b, c]) => [a, Math.max(b, a + 1), Math.min(c, a - 1)] },
  ),
  one<[number[], number]>(
    "vz-lttb",
    "Ten Points Instead of Ten Thousand",
    "medium",
    8,
    ["downsampling"],
    "To draw a long series quickly, cut it into groups of `k` neighbours (the last may be smaller) and keep the smallest and the largest value of each. Return them as `[smallest, largest]` for each group.",
    [
      ["values", "int[]", nums(-100, 100)],
      ["k", "int", whole(2, 5)],
    ],
    "int[][]",
    (v, k) =>
      Array.from({ length: Math.ceil(v.length / k) }, (_, i) => {
        const g = v.slice(i * k, i * k + k);
        return [Math.min(...g), Math.max(...g)];
      }),
    [
      "Peaks must survive.",
      "Every k-th value would lose them.",
      "Two numbers for each pixel column are enough.",
    ],
    "Taking means: the spikes vanish.",
  ),
  one<[number[], number[]]>(
    "vz-contrast",
    "Can You Read It?",
    "hard",
    4,
    ["colour", "accessibility"],
    [
      "`a` and `b` are colours as [red, green, blue] from 0 to 255. For each part c: s = c / 255; if s ≤ 0.04045 it becomes s / 12.92, else ((s + 0.055) / 1.055)^2.4. Lightness = 0.2126·R + 0.7152·G + 0.0722·B. Return the contrast (lighter + 0.05) / (darker + 0.05).",
      FIVE,
    ],
    [
      [
        "a",
        "int[]",
        made("3 numbers from 0 to 255", (r: Rng) => r.many(3, () => r.int(0, 255)), [[0, 0, 0]]),
      ],
      [
        "b",
        "int[]",
        made("3 numbers from 0 to 255", (r: Rng) => r.many(3, () => r.int(0, 255)), [
          [255, 255, 255],
        ]),
      ],
    ],
    "double",
    (a, b) => {
      const l = (c: number[]) => {
        const [r = 0, g = 0, u = 0] = c.map((x) => {
          const s = x / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * u;
      };
      const [x, y] = [l(a), l(b)];
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    },
    ["Three steps: parts, lightness, ratio.", "Text needs at least 4.5.", "Black on white has 21."],
    "Putting the darker one on top.",
  ),
  one<[string[], number[]]>(
    "vz-order",
    "Sort the Bars",
    "easy",
    1,
    ["bars"],
    "Return the names in the order in which the bars should stand: the largest value first, equal ones by alphabet. The names are all different.",
    [
      [
        "names",
        "string[]",
        made(
          "1 to 100 different names",
          (r: Rng, big: boolean) =>
            r.shuffle(
              big
                ? r.many(90, (i) => `n${i}`)
                : ["Pune", "Delhi", "Goa", "Agra", "Kochi"].slice(0, r.int(3, 5)),
            ),
          [["Goa"]],
        ),
      ],
      ["values", "int[]", nums(0, 40)],
    ],
    "string[]",
    (n, v) =>
      n
        .map((x, i) => [x, v[i] ?? 0] as const)
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
        .map((x) => x[0]),
    [
      "Pairs of value and name.",
      "Sort by (−value, name).",
      "Only things with an order of their own, such as months, keep it.",
    ],
    "Sorting names and values apart.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[number[], number]>(
    "vz-cumulative",
    "How Many Took Less?",
    "medium",
    9,
    ["distributions"],
    "Return for each whole hundred from 0 to 100 × `steps` the percentage of values that are at most that, rounded down: a cumulative chart.",
    [
      ["values", "int[]", nums(0, 600)],
      ["steps", "int", whole(1, 7)],
    ],
    "int[]",
    (v, s) =>
      Array.from({ length: s + 1 }, (_, i) =>
        Math.floor((100 * v.filter((x) => x <= i * 100).length) / v.length),
      ),
    [
      "At most, so equal ones count.",
      "It can never fall.",
      "Where it crosses 50, there's the median.",
    ],
    "Counting each hundred alone.",
  ),
];

/* ----------------------------------------------------------------------------- Pipelines */

const pipes = (): Problem[] => [
  one<[number[][], number[][]]>(
    "de-upsert",
    "Load It Twice, Get It Once",
    "medium",
    2,
    ["idempotence", "upsert"],
    "`table` and `batch` hold rows [id, value]; ids in each are different. Return the table after loading the batch: known ids get the new value, new ones are added; by id, ascending.",
    [
      [
        "table",
        "int[][]",
        made(
          "rows with different ids",
          (r: Rng, big: boolean) =>
            r
              .shuffle(Array.from({ length: big ? 90 : 5 }, (_, i) => i + 1))
              .slice(0, big ? 60 : 3)
              .map((i) => [i, r.int(1, 99)]),
          [[[1, 5]]],
        ),
      ],
      [
        "batch",
        "int[][]",
        made(
          "rows with different ids",
          (r: Rng, big: boolean) =>
            r
              .shuffle(Array.from({ length: big ? 120 : 6 }, (_, i) => i + 1))
              .slice(0, big ? 70 : 3)
              .map((i) => [i, r.int(1, 99)]),
          [[[1, 6]]],
        ),
      ],
    ],
    "int[][]",
    (t, b) =>
      [...new Map([...t, ...b].map((r) => [r[0] ?? 0, r]))]
        .sort((x, y) => x[0] - y[0])
        .map(([, r]) => r),
    [
      "A dictionary by id.",
      "The batch overwrites.",
      "Running it twice gives the same table: idempotent.",
    ],
    "Appending the batch: after a restart everything is there twice.",
  ),
  one<[number[][], number]>(
    "de-watermark",
    "Only What's New",
    "easy",
    2,
    ["incremental loads"],
    "Rows are [id, changed at]. Return the ids of the rows changed after `mark`, by time, then id, and at the end the new mark: the largest time of all rows, or the old mark if that's larger.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows, times from 1 to 1,000",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(4, 6), (i) => [i + 1, r.int(1, big ? 1000 : 30)]),
          [[[1, 5]]],
        ),
      ],
      ["mark", "int", whole(0, 25, 900)],
    ],
    "int[]",
    (rows, m) => [
      ...rows
        .filter((r) => (r[1] ?? 0) > m)
        .sort((a, b) => (a[1] ?? 0) - (b[1] ?? 0) || (a[0] ?? 0) - (b[0] ?? 0))
        .map((r) => r[0] ?? 0),
      Math.max(m, ...rows.map((r) => r[1] ?? 0)),
    ],
    [
      "Strictly after the mark.",
      "Remember the largest time for the next run.",
      "Rows that arrive late need a small overlap.",
    ],
    "Using the clock of now as the new mark.",
  ),
  one<[number[][]]>(
    "de-scd",
    "Keep the History",
    "hard",
    3,
    ["slowly changing dimension"],
    "Rows are [day, price] of one product, by day, days all different. Return `[price, from, to]` for each stretch with the same price: to is the day on which the next price begins, or 0 for the present one. Neighbouring equal prices are one stretch.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows, prices from 1 to 9",
          (r: Rng, big: boolean) => {
            let d = 0;
            return r.many(big ? 250 : r.int(5, 7), () => [
              (d += r.int(1, 5)),
              r.int(1, big ? 9 : 3),
            ]);
          },
          [
            [[3, 5]],
            [
              [1, 5],
              [2, 5],
            ],
          ],
        ),
      ],
    ],
    "int[][]",
    (rows) => {
      const o: number[][] = [];
      for (const [d = 0, p = 0] of rows) {
        const l = o[o.length - 1];
        if (l?.[0] === p) continue;
        if (l) l[2] = d;
        o.push([p, d, 0]);
      }
      return o;
    },
    [
      "Does the price change? If not, go on.",
      "Close the old stretch, open a new one.",
      "That's a type 2 dimension.",
    ],
    "Overwriting the old price: last year's report changes.",
  ),
  one<[string[]]>(
    "de-checks",
    "Stop Bad Data at the Door",
    "medium",
    4,
    ["quality checks"],
    'Rows are texts "id,amount". Return `[rows with an empty id, rows whose id came before, rows whose amount isn\'t a whole number ≥ 0]`. A row may be counted several times; an empty id never counts as a repeat.',
    [
      [
        "rows",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 250 : r.int(5, 7),
              () =>
                `${r.next() < 0.15 ? "" : r.int(1, big ? 200 : 5)},${r.pick([r.int(0, 99), r.int(0, 99), -5, "x", ""])}`,
            ),
          [["1,5"], [",x"]],
        ),
      ],
    ],
    "int[]",
    (l) => {
      const s = new Set<string>(),
        o: [number, number, number] = [0, 0, 0];
      for (const x of l) {
        const [i = "", a = ""] = x.split(",");
        if (!i) o[0] += 1;
        else if (s.has(i)) o[1] += 1;
        s.add(i);
        if (!/^\d+$/.test(a)) o[2] += 1;
      }
      return o;
    },
    [
      "Three independent questions for each row.",
      "A set of the ids so far.",
      "Bad rows go to a table of their own, with the reason.",
    ],
    "Stopping at the first problem of a row.",
  ),
  one<[string[]]>(
    "de-dag",
    "What Can Run at the Same Time?",
    "hard",
    5,
    ["DAG", "scheduling"],
    '`needs` are texts "task:other,other". Nothing goes in circles, and every task has a line. Return for each task, in the given order, its wave: 0 if it needs nothing, else 1 + the largest wave of what it needs.',
    [
      [
        "needs",
        "string[]",
        made(
          "1 to 100 texts",
          (r: Rng, big: boolean) => {
            const n = r.many(big ? 60 : r.int(4, 6), (i) => `t${i}`);
            return r.shuffle(
              n.map(
                (x, i) =>
                  `${x}:${r
                    .shuffle(n.slice(Math.max(0, i - 5), i))
                    .slice(0, r.int(0, 2))
                    .join(",")}`,
              ),
            );
          },
          [["t0:"]],
        ),
      ],
    ],
    "int[]",
    (l) => {
      const m = new Map(
        l.map((x) => {
          const [k = "", v = ""] = x.split(":");
          return [k, v.split(",").filter(Boolean)];
        }),
      );
      const f = (k: string): number => {
        const n = m.get(k) ?? [];
        return n.length ? 1 + Math.max(...n.map(f)) : 0;
      };
      return [...m.keys()].map(f);
    },
    [
      "Recursion with a memory.",
      "Tasks of one wave can run together.",
      "The number of waves is the shortest time.",
    ],
    "Relying on the order of the lines.",
  ),
  one<[number[][], number, number]>(
    "de-window",
    "Late Events",
    "hard",
    8,
    ["streaming", "watermarks"],
    "Events are [time it happened, time it arrived], by arrival. Windows are `size` long and begin at 0. A window [s, s + size) closes when an event arrives at or after s + size + `wait`; that event is counted only if its own window is still open. Return how many events come too late.",
    [
      [
        "events",
        "int[][]",
        made(
          "1 to 300 pairs, arrival never before it happened, by arrival",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(big ? 250 : r.int(6, 9), () => {
              t += r.int(0, 4);
              return [Math.max(0, t - r.pick([0, 0, 1, 3, 9, 14])), t];
            });
          },
          [[[0, 0]], [[0, 50]]],
        ),
      ],
      ["size", "int", whole(3, 10)],
      ["wait", "int", whole(0, 6)],
    ],
    "int",
    (e, s, w) => e.filter(([h = 0, a = 0]) => a >= (Math.floor(h / s) + 1) * s + w).length,
    [
      "Which window does it belong to? By the time it happened.",
      "When does that window close?",
      "Waiting longer: more complete, but later.",
    ],
    "Choosing the window by the arrival.",
  ),
  one<[string[], number]>(
    "de-partition",
    "Who Gets This Key?",
    "medium",
    7,
    ["partitioning", "skew"],
    "A key goes to partition (sum of its letters' codes) % `parts`. Return the number of keys in each partition.",
    [
      [
        "keys",
        "string[]",
        made(
          "1 to 400 keys of small letters",
          (r: Rng, big: boolean) =>
            r.many(big ? 350 : r.int(6, 9), () =>
              r.pick(["pune", "goa", "delhi", "agra", "kochi", "goa"]),
            ),
          [["a"]],
        ),
      ],
      ["parts", "int", whole(2, 6)],
    ],
    "int[]",
    (l, n) => {
      const o = Array.from({ length: n }, () => 0);
      for (const k of l) {
        const i = sum([...k].map((c) => c.charCodeAt(0))) % n;
        o[i] = (o[i] ?? 0) + 1;
      }
      return o;
    },
    [
      "ord() in Python, charAt in Java.",
      "Equal keys land together: that's needed for grouping.",
      "A frequent key makes one worker slow.",
    ],
    "Spreading equal keys over several partitions.",
  ),
  one<[number[], number]>(
    "de-small-files",
    "Too Many Small Files",
    "medium",
    7,
    ["files", "greedy"],
    "Join neighbouring files as long as their sum stays at most `target`; a file larger than that stays alone. Return the sizes of the new files.",
    [
      ["sizes", "int[]", nums(1, 90)],
      ["target", "int", whole(60, 200)],
    ],
    "int[]",
    (v, t) => {
      const o: number[] = [];
      for (const x of v) {
        const l = o.length - 1;
        if (l >= 0 && (o[l] ?? 0) + x <= t) o[l] = (o[l] ?? 0) + x;
        else o.push(x);
      }
      return o;
    },
    [
      "Look at the last new file.",
      "Does the next one still fit?",
      "Each file costs an opening: a thousand small ones are slow.",
    ],
    "Closing a file only after it's too large.",
  ),
  one<[number, number, number]>(
    "de-backfill",
    "Catch Up on Last Month",
    "easy",
    5,
    ["backfill"],
    "`days` days have to be computed again; each takes `minutes`, and `slots` can run at the same time. Return the minutes until all are done.",
    [
      ["days", "int", whole(1, 45, 1000)],
      ["minutes", "int", whole(1, 90)],
      ["slots", "int", whole(1, 8, 50)],
    ],
    "int",
    (d, m, s) => Math.ceil(d / s) * m,
    [
      "Rounds = days / slots, rounded up.",
      "Each round takes `minutes`.",
      "Leave a slot free for today's run.",
    ],
    "Dividing the whole time and rounding later.",
  ),
  one<[number[], number[]]>(
    "de-reconcile",
    "Do the Totals Agree?",
    "easy",
    4,
    ["quality checks"],
    "`source` and `target` hold the daily totals of two systems. Return the days (counted from 0) on which they differ by more than 1.",
    [
      ["source", "int[]", nums(0, 60)],
      ["target", "int[]", nums(0, 60)],
    ],
    "int[]",
    (a, b) => a.map((_, i) => i).filter((i) => Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1),
    [
      "Compare day by day.",
      "A total over all days would hide errors that cancel out.",
      "Allow for rounding: that's the 1.",
    ],
    "Comparing one grand total.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        const c = a.slice(0, n);
        return [c, b.slice(0, n).map((x, i) => (x % 3 ? (c[i] ?? 0) + (x % 2) : x))];
      },
    },
  ),
  one<[string[], string[]]>(
    "de-schema",
    "The Columns Have Changed",
    "easy",
    4,
    ["schema drift"],
    '`old` and `fresh` are texts "name:type". Return texts, in alphabetical order: "+name" for a new column, "-name" for one that\'s gone, "~name" for one with another type.',
    [
      [
        "old",
        "string[]",
        made(
          "1 to 50 columns with different names",
          (r: Rng, big: boolean) =>
            ["id", "name", "city", "day", "sum", ...(big ? r.many(30, (i) => `c${i}`) : [])]
              .filter(() => r.next() < 0.8)
              .map((n) => `${n}:${r.pick(["int", "text"])}`),
          [["id:int"]],
        ),
      ],
      [
        "fresh",
        "string[]",
        made(
          "1 to 50 columns with different names",
          (r: Rng, big: boolean) =>
            ["id", "name", "city", "day", "sum", ...(big ? r.many(30, (i) => `c${i}`) : [])]
              .filter(() => r.next() < 0.8)
              .map((n) => `${n}:${r.pick(["int", "int", "text"])}`),
          [["id:text"]],
        ),
      ],
    ],
    "string[]",
    (a, b) => {
      const m = new Map(a.map((x) => x.split(":") as [string, string])),
        n = new Map(b.map((x) => x.split(":") as [string, string]));
      return [
        ...[...n.keys()].filter((k) => !m.has(k)).map((k) => `+${k}`),
        ...[...m.keys()].filter((k) => !n.has(k)).map((k) => `-${k}`),
        ...[...n].filter(([k, t]) => m.has(k) && m.get(k) !== t).map(([k]) => `~${k}`),
      ].sort();
    },
    [
      "Two dictionaries.",
      "Three questions about the names.",
      "New columns are harmless, missing ones aren't.",
    ],
    "Comparing the lists place by place.",
  ),
  one<[number[][], number]>(
    "de-chunk",
    "Cut a Text With an Overlap",
    "medium",
    10,
    ["chunking", "RAG"],
    "`parts[i]` = [length, overlap] of a document of `parts[i][0]` words. Cut each into pieces of `size` words, where each piece begins size − overlap words after the last one, until the end is covered. Return the number of pieces of each document. The overlap is smaller than size.",
    [
      [
        "parts",
        "int[][]",
        made(
          "1 to 100 pairs, lengths from 1 to 10,000, overlaps from 0 to 20",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(3, 4), () => [r.int(1, big ? 10000 : 200), r.int(0, 20)]),
          [[[1, 0]]],
        ),
      ],
      ["size", "int", whole(25, 100, 500)],
    ],
    "int[]",
    (p, s) => p.map(([n = 0, o = 0]) => (n <= s ? 1 : 1 + Math.ceil((n - s) / (s - o)))),
    ["The first piece covers `size` words.", "Each further one adds size − overlap.", "Round up."],
    "Dividing the length by size − overlap.",
  ),
];

/* --------------------------------------------------------------------- Python for data */

const python = (): Problem[] => [
  one<[string[]]>(
    "py-csv",
    "Read a Small Table",
    "easy",
    4,
    ["csv", "dicts"],
    'The first text is the header "name,units,price", the others are rows. Return the sum of units × price.',
    [
      [
        "lines",
        "string[]",
        made(
          "a header and 1 to 200 rows; the columns stand in any order",
          (r: Rng, big: boolean) => {
            const c = r.shuffle(["name", "units", "price"]);
            return [
              c.join(","),
              ...r.many(big ? 180 : r.int(2, 4), () =>
                c
                  .map((k) =>
                    k === "name" ? r.pick(["tea", "pen", "lamp"]) : String(r.int(1, 30)),
                  )
                  .join(","),
              ),
            ];
          },
          [["name,units,price", "tea,2,5"]],
        ),
      ],
    ],
    "int",
    (l) => {
      const h = (l[0] ?? "").split(",");
      return sum(
        l.slice(1).map((x) => {
          const c = x.split(",");
          return Number(c[h.indexOf("units")]) * Number(c[h.indexOf("price")]);
        }),
      );
    },
    [
      "Look at the header: where do the columns stand?",
      "zip(header, row) makes a dictionary.",
      "Real files need the csv module: commas inside quotes.",
    ],
    "Trusting the order of the columns.",
  ),
  one<[string[]]>(
    "py-config",
    "Settings From a File",
    "easy",
    4,
    ["parsing", "dicts"],
    'Lines are "key = value", empty, or comments that begin with #. Later lines win. Return "key=value" for all keys in alphabetical order, without spaces around them.',
    [
      [
        "lines",
        "string[]",
        made(
          "1 to 100 lines",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(4, 6), () =>
              r.pick([
                "",
                "# note = 1",
                `${r.pick(["port", "host", "debug", "user"])} = ${r.pick(["80", "on", "local"])}`,
                `${r.pick(["port", "host"])}=${r.int(1, 9)}`,
              ]),
            ),
          [[""], ["a = 1", "a = 2"]],
        ),
      ],
    ],
    "string[]",
    (l) => {
      const m = new Map<string, string>();
      for (const x of l) {
        const t = x.trim();
        if (!t || t.startsWith("#")) continue;
        const i = t.indexOf("=");
        m.set(t.slice(0, i).trim(), t.slice(i + 1).trim());
      }
      return [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}=${v}`);
    },
    [
      "Skip what's empty or begins with #.",
      "Split at the first = only.",
      "A dictionary keeps the last value.",
    ],
    "Splitting at every =.",
  ),
  one<[string[]]>(
    "py-log",
    "What Went Wrong Most?",
    "medium",
    10,
    ["logs", "counting"],
    'Lines are "LEVEL place message". Return the places with the most ERROR lines, as "place count", the most frequent first, equal ones by name.',
    [
      [
        "lines",
        "string[]",
        made(
          "1 to 300 lines",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 250 : r.int(6, 8),
              () =>
                `${r.pick(["ERROR", "INFO", "ERROR", "WARN"])} ${r.pick(["db", "api", "mail", "web"])} went ${r.pick(["down", "slow"])}`,
            ),
          [["INFO db ok"], ["ERROR db x"]],
        ),
      ],
    ],
    "string[]",
    (l) => {
      const m = new Map<string, number>();
      for (const x of l) {
        const [a, p = ""] = x.split(" ");
        if (a === "ERROR") m.set(p, (m.get(p) ?? 0) + 1);
      }
      return [...m]
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
        .map(([k, n]) => `${k} ${n}`);
    },
    ["Filter, count, sort.", "Counter does the counting.", "Sort by (−count, name)."],
    "Counting messages that only hold the word ERROR.",
  ),
  one<[string[]]>(
    "py-merge-dicts",
    "Add Up Two Dictionaries",
    "easy",
    3,
    ["dicts"],
    '`pairs` are texts "key:number" from two files, one after the other. Return "key:sum" by key.',
    [
      [
        "pairs",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 250 : r.int(4, 7),
              () => `${r.pick(["tea", "pen", "lamp", "bag"])}:${r.int(-9, 30)}`,
            ),
          [["tea:5"]],
        ),
      ],
    ],
    "string[]",
    (l) => {
      const m = new Map<string, number>();
      for (const x of l) {
        const [k = "", v] = x.split(":");
        m.set(k, (m.get(k) ?? 0) + Number(v));
      }
      return [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}:${v}`);
    },
    [
      "dict.get(key, 0) avoids an error.",
      "One pass is enough.",
      "{**a, **b} would overwrite, not add.",
    ],
    "Overwriting instead of adding.",
  ),
  one<[string[]]>(
    "py-nested",
    "Out of Nested JSON",
    "medium",
    4,
    ["json", "paths"],
    '`leaves` are texts "a.b.c=5". Return for each top-level key, in alphabetical order, "key:count:depth": how many leaves lie below it and the largest number of parts in a path.',
    [
      [
        "leaves",
        "string[]",
        made(
          "1 to 200 different paths",
          (r: Rng, big: boolean) =>
            [
              ...new Set(
                r.many(big ? 150 : r.int(4, 6), () =>
                  r.many(r.int(1, 4), () => r.pick([..."abcd"])).join("."),
                ),
              ),
            ].map((p) => `${p}=${r.int(0, 9)}`),
          [["a=1"]],
        ),
      ],
    ],
    "string[]",
    (l) => {
      const m = new Map<string, [number, number]>();
      for (const x of l) {
        const p = (x.split("=")[0] ?? "").split(".");
        const o = m.get(p[0] ?? "") ?? [0, 0];
        m.set(p[0] ?? "", [o[0] + 1, Math.max(o[1], p.length)]);
      }
      return [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, [n, d]]) => `${k}:${n}:${d}`);
    },
    [
      "Split at “=”, then at “.”.",
      "The first part is the top-level key.",
      "Keep a count and a depth for each.",
    ],
    "Counting the parts instead of the leaves.",
  ),
  one<[number[], number]>(
    "py-batches",
    "Batches, Not Everything at Once",
    "easy",
    7,
    ["generators"],
    "Return the sum of each batch of `size` values; the last one may be smaller.",
    [
      ["values", "int[]", nums(-50, 90)],
      ["size", "int", whole(2, 6)],
    ],
    "int[]",
    (v, k) =>
      Array.from({ length: Math.ceil(v.length / k) }, (_, i) => sum(v.slice(i * k, i * k + k))),
    [
      "range(0, n, size) gives the starts.",
      "Slicing past the end is fine in Python.",
      "A generator with yield never holds it all.",
    ],
    "Dropping the last batch.",
  ),
  one<[string[], string]>(
    "py-validate",
    "Fail Loudly",
    "medium",
    5,
    ["errors", "validation"],
    'Rows are texts "name,age". `mode` is "strict" or "skip". A row is bad if the name is empty or the age isn\'t a whole number from 0 to 120. strict: return "error in row i" for the first bad row (counted from 1). skip: leave bad rows out. If all is fine, return the sum of the ages as text.',
    [
      [
        "rows",
        "string[]",
        made(
          "1 to 200 rows",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 150 : r.int(3, 5),
              () =>
                `${r.next() < 0.1 ? "" : r.pick(["asha", "ravi"])},${r.next() < 0.12 ? r.pick(["x", "-4", "130"]) : r.int(1, 99)}`,
            ),
          [["asha,5"], [",5"]],
        ),
      ],
      [
        "mode",
        "string",
        made('"strict" or "skip"', (r: Rng) => r.pick(["strict", "skip"]), ["strict", "skip"]),
      ],
    ],
    "string",
    (l, m) => {
      let t = 0;
      for (const [i, x] of l.entries()) {
        const [n, a = ""] = x.split(",");
        if (!n || !/^\d+$/.test(a) || Number(a) > 120) {
          if (m === "strict") return `error in row ${i + 1}`;
          continue;
        }
        t += Number(a);
      }
      return String(t);
    },
    [
      "One function that says whether a row is good.",
      "strict stops, skip goes on.",
      "Count and report what was skipped.",
    ],
    "Catching every exception and going on in silence.",
  ),
  one<[number[], number[]]>(
    "py-zip",
    "Without a Loop",
    "easy",
    9,
    ["vectors"],
    "Return for each place x[i] − y[i] where x is larger, else 0.",
    twin(-20, 60),
    "int[]",
    (x, y) => x.map((v, i) => Math.max(0, v - (y[i] ?? 0))),
    [
      "np.maximum(x − y, 0) does it in one line.",
      "zip in plain Python.",
      "Think in whole columns.",
    ],
    "Taking absolute values.",
    even,
  ),
  one<[string[]]>(
    "py-typed",
    "What Type Is This Column?",
    "medium",
    8,
    ["types", "inference"],
    'Return "int" if all texts are whole numbers (a minus is allowed), else "float" if all are numbers, perhaps with a decimal point, else "text". Empty texts are missing and don\'t count; if all are empty, return "empty".',
    [
      [
        "column",
        "string[]",
        made(
          "1 to 200 texts",
          (r: Rng, big: boolean) => {
            const kind = r.int(0, 3);
            return r.many(big ? 180 : r.int(4, 6), () =>
              r.next() < 0.2
                ? ""
                : kind === 0
                  ? String(r.int(-9, 99))
                  : kind === 1
                    ? r.pick([`${r.int(0, 9)}.${r.int(0, 9)}`, "7"])
                    : kind === 2
                      ? r.pick(["12", "ab", "3.5"])
                      : String(r.int(1, 9)),
            );
          },
          [[""], ["-5"], ["1.5", "x"]],
        ),
      ],
    ],
    "string",
    (l) => {
      const v = l.filter(Boolean);
      return !v.length
        ? "empty"
        : v.every((x) => /^-?\d+$/.test(x))
          ? "int"
          : v.every((x) => /^-?\d+(\.\d+)?$/.test(x))
            ? "float"
            : "text";
    },
    [
      "From the strictest to the loosest.",
      "Leave the empty ones out first.",
      "One wrong cell turns the whole column into text: find it.",
    ],
    "Letting an empty cell decide.",
  ),
  one<[number[], number]>(
    "py-rolling",
    "A Rolling Maximum",
    "hard",
    7,
    ["windows", "deque"],
    "Return the largest value of each `k` neighbours.",
    [
      ["values", "int[]", nums(-50, 99, 4)],
      ["k", "int", whole(2, 4)],
    ],
    "int[]",
    (v, k) => v.slice(k - 1).map((_, i) => Math.max(...v.slice(i, i + k))),
    [
      "Trying each window costs n × k.",
      "A deque with falling values does it in O(n).",
      "pandas: rolling(k).max().",
    ],
    "Remembering only the largest: when it leaves, you don't know the next.",
  ),
];

/* ------------------------------------------------------------- First programs, from the DSA shelf */

const FIRST =
  /^(bas-(count-even|previous-three|previous-ends-seven|digits-all-sum|digits-prime-count|star-left|star-frame|star-arrow|star-diamond|div-all-count|div-proper-count|seq-fib|seq-alt|seq-even-odd-sum|to-2|two-gcd|one-collatz|count-prime))$/;
/** Easy problems of the first DSA courses, told apart by where a beginner meets them. */
const firsts = (): Problem[] => {
  const pick = (from: readonly Family[], wanted: RegExp | null, module: number, most: number) =>
    from
      .flatMap((f) => f.make())
      .filter((p) => (wanted ? wanted.test(p.slug) : p.level === "easy"))
      .slice(0, most)
      .map((p) => ({ ...p, module }));
  const all = [
    ...pick(BASICS, FIRST, 4, 18),
    ...pick(TEXTS, null, 5, 8),
    ...pick(STRINGS, null, 5, 8),
    ...pick(ARRAYS, null, 6, 10),
    ...pick(HASHING, null, 7, 8),
  ];
  const titles = new Set<string>();
  return all.filter((p) => !titles.has(p.title) && titles.add(p.title));
};

export const TOOL_FAMILIES: Family[] = [
  family("python_zero", "First programs", firsts),
  family("python_ml", "Python for data", python),
  family("maths_ml", "Vectors, matrices and slopes", maths),
  family("stats_ml", "Statistics by hand", statistics),
  family("ml", "Models from scratch", models),
  family("data_analysis", "Cleaning, joining, reshaping", cleaning),
  family("data_viz", "What a chart library does", charts),
  family("data_eng", "Loads, checks and streams", pipes),
];
