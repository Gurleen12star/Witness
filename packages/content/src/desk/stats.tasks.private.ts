import { formula, p, pyTask, type Built } from "./kit.js";

/** Server only: the tasks of this course, with their hidden checks and solutions. */

const m = (n: number) => `ai-st-${n}`;
const raises = (call: string, label: string) => `
try:
    ${call}
except ValueError:
    pass
else:
    check(False, "${label}", expected="ValueError", got="no error")
`;

export const statsBuilt: Built[] = [
  pyTask({
    id: "ai-st-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "The median, by hand",
    statement: [
      p(
        "Write `median(values)` without `statistics` or `np.median`: sort a copy, and return the middle value, or the mean of the two middle values for an even count. An empty list raises `ValueError`.",
      ),
    ],
    examples: [
      { input: "median([30, 500, 35, 32, 38])", output: "35" },
      { input: "median([4, 1, 3, 2])", output: "2.5" },
    ],
    starter: `
def median(values):
    pass
`,
    visible: [
      ["Odd count: the middle value", "expect_close(median([30, 500, 35, 32, 38]), 35)"],
      ["Even count: the mean of the two middle values", "expect_close(median([4, 1, 3, 2]), 2.5)"],
    ],
    hidden: [
      ["One value", "expect_close(median([7]), 7)"],
      ["Empty raises ValueError", raises("median([])", "median([]) should raise ValueError")],
      ["Doesn't sort the caller's list", "v = [3, 1, 2]; median(v); expect_equal(v, [3, 1, 2])"],
      [
        "Matches NumPy on random data",
        "import numpy as np; rng = np.random.default_rng(2); d = rng.normal(size=101).tolist(); expect_close(median(d), float(np.median(d)))",
      ],
      [
        "Written by hand",
        "check('np.median' not in source and 'statistics' not in source, 'Sort and pick the middle yourself')",
      ],
    ],
    hints: [
      "sorted(values) gives a sorted copy, leaving the original alone.",
      "With n values the middle index is n // 2.",
      "For an even n, average the values at n // 2 - 1 and n // 2.",
    ],
    solution: `
def median(values):
    if not values:
        raise ValueError("median of an empty list")
    s = sorted(values)
    n = len(s)
    mid = n // 2
    if n % 2:
        return s[mid]
    return (s[mid - 1] + s[mid]) / 2
`,
    mistakes: [
      "Calling values.sort(), which reorders the caller's list.",
      "Taking the middle of the unsorted list.",
      "An off-by-one for even counts.",
    ],
    tags: ["descriptive statistics"],
  }),
  pyTask({
    id: "ai-st-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Percentiles with interpolation",
    statement: [
      p(
        "Write `percentile(values, q)` for q from 0 to 100, matching NumPy's default (linear interpolation): sort the values, find position (n − 1) × q / 100, and blend the two values either side in proportion. Without `np.percentile` or `np.quantile`.",
      ),
      p("q outside 0 to 100, or an empty list, raises `ValueError`."),
    ],
    examples: [
      { input: "percentile([1, 2, 3, 4], 50)", output: "2.5" },
      { input: "percentile([10, 20, 30], 90)", output: "28.0" },
    ],
    starter: `
def percentile(values, q):
    pass
`,
    visible: [
      ["The 50th percentile of 1..4 is 2.5", "expect_close(percentile([1, 2, 3, 4], 50), 2.5)"],
      ["Interpolates between values", "expect_close(percentile([10, 20, 30], 90), 28.0)"],
    ],
    hidden: [
      [
        "0 and 100 are the min and max",
        "expect_close([percentile([5, 1, 9], 0), percentile([5, 1, 9], 100)], [1, 9])",
      ],
      [
        "q out of range raises ValueError",
        raises("percentile([1, 2], 101)", "q=101 should raise ValueError"),
      ],
      [
        "Empty raises ValueError",
        raises("percentile([], 50)", "an empty list should raise ValueError"),
      ],
      [
        "Matches NumPy everywhere",
        `
import numpy as np
rng = np.random.default_rng(4)
d = rng.normal(size=57).tolist()
for q in [0, 1, 12.5, 25, 50, 75, 99, 100]:
    expect_close(percentile(d, q), float(np.percentile(d, q)), tol=1e-9)
`,
      ],
      [
        "Written by hand",
        "check('percentile(' not in source.replace('def percentile(', '') and 'quantile' not in source, 'Interpolate yourself')",
      ],
    ],
    hints: [
      "Sort first. The position is (n - 1) * q / 100, which may fall between two indices.",
      "The lower index is int(position) (floor); the fraction is position minus that.",
      "Result = s[lo] + (s[hi] - s[lo]) * fraction, with hi = min(lo + 1, n - 1).",
    ],
    solution: `
def percentile(values, q):
    if not values or q < 0 or q > 100:
        raise ValueError("need values and 0 <= q <= 100")
    s = sorted(values)
    pos = (len(s) - 1) * q / 100
    lo = int(pos)
    hi = min(lo + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)
`,
    mistakes: [
      "Using n instead of n - 1 for the position.",
      "Rounding the position instead of interpolating.",
      "Indexing past the end when q is 100.",
    ],
    tags: ["descriptive statistics", "percentiles"],
  }),
  pyTask({
    id: "ai-st-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Flag outliers with the IQR rule",
    statement: [
      p(
        "Write `iqr_outliers(values)` returning the **indices** of values below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR, in their original order, with Q1 and Q3 as NumPy's default 25th and 75th percentiles.",
      ),
      p(
        "Also write `winsorize(values)` that returns a NumPy array where each outlier is replaced by the fence it crossed.",
      ),
    ],
    examples: [{ input: "iqr_outliers([22, 25, 24, 26, 23, 95, 27, 24])", output: "[5]" }],
    starter: `
import numpy as np


def iqr_outliers(values):
    pass


def winsorize(values):
    pass
`,
    visible: [
      [
        "Finds the 95-minute delivery",
        "expect_equal(list(iqr_outliers([22, 25, 24, 26, 23, 95, 27, 24])), [5])",
      ],
    ],
    hidden: [
      ["Low outliers too", "expect_equal(list(iqr_outliers([50, 52, 51, 49, 1, 50])), [4])"],
      ["No outliers in tidy data", "expect_equal(list(iqr_outliers([1, 2, 3, 4, 5])), [])"],
      [
        "Indices come back in order",
        "expect_equal(list(iqr_outliers([100, 10, 11, 12, 10, 11, -80])), [0, 6])",
      ],
      ["Returns plain ints", "check(all(isinstance(i, int) for i in iqr_outliers([1, 2, 3, 99])))"],
      [
        "Winsorize pulls outliers to the fence",
        `
v = [22, 25, 24, 26, 23, 95, 27, 24]
q1, q3 = np.percentile(v, [25, 75]); hi = q3 + 1.5 * (q3 - q1)
w = winsorize(v)
expect_close(w[5], hi)
expect_close(np.delete(w, 5), np.delete(np.array(v, dtype=float), 5))
`,
      ],
    ],
    hints: [
      "np.percentile(values, [25, 75]) gives Q1 and Q3 together.",
      "Build a boolean mask (x < low) | (x > high).",
      "np.flatnonzero(mask) gives the indices; np.clip(x, low, high) winsorizes.",
    ],
    solution: `
import numpy as np


def _fences(values):
    x = np.asarray(values, dtype=float)
    q1, q3 = np.percentile(x, [25, 75])
    iqr = q3 - q1
    return x, q1 - 1.5 * iqr, q3 + 1.5 * iqr


def iqr_outliers(values):
    x, low, high = _fences(values)
    return [int(i) for i in np.flatnonzero((x < low) | (x > high))]


def winsorize(values):
    x, low, high = _fences(values)
    return np.clip(x, low, high)
`,
    mistakes: [
      "Using the mean and standard deviation, which outliers themselves inflate.",
      "Returning the values instead of their indices.",
      "Using >= so values exactly on a fence get flagged.",
    ],
    tags: ["outliers", "robust statistics"],
  }),
  pyTask({
    id: "ai-st-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Bayes' rule for a test result",
    statement: [
      p(
        "Write `posterior(prior, sensitivity, false_positive_rate)`: the probability someone really has a condition given a positive test.",
      ),
      formula("P(D | +) = sens · prior / (sens · prior + fpr · (1 − prior))"),
      p("If no one can ever test positive (the denominator is 0), return 0.0."),
    ],
    examples: [{ input: "posterior(0.01, 0.99, 0.05)", output: "0.1667 (about 17%)" }],
    starter: `
def posterior(prior, sensitivity, false_positive_rate):
    pass
`,
    visible: [
      [
        "The famous 17%",
        "expect_close(posterior(0.01, 0.99, 0.05), 0.99 * 0.01 / (0.99 * 0.01 + 0.05 * 0.99), tol=1e-9)",
      ],
    ],
    hidden: [
      ["A perfect test is always right", "expect_close(posterior(0.2, 1.0, 0.0), 1.0)"],
      ["A common condition gives a high posterior", "check(posterior(0.5, 0.9, 0.1) > 0.85)"],
      ["Nobody positive gives 0.0", "expect_close(posterior(0.0, 0.9, 0.0), 0.0)"],
      ["Fraud example: about 8%", "expect_close(posterior(0.001, 0.9, 0.01), 0.0826, tol=1e-3)"],
    ],
    hints: [
      "The numerator is true positives: sensitivity times prior.",
      "The denominator is everyone who tests positive: true positives plus false positives.",
      "False positives are false_positive_rate times (1 - prior). Guard a zero denominator.",
    ],
    solution: `
def posterior(prior, sensitivity, false_positive_rate):
    true_pos = sensitivity * prior
    false_pos = false_positive_rate * (1 - prior)
    total = true_pos + false_pos
    return 0.0 if total == 0 else true_pos / total
`,
    mistakes: [
      "Returning the sensitivity, which answers a different question.",
      "Using prior instead of 1 - prior for the false positives.",
    ],
    tags: ["probability", "bayes"],
  }),
  pyTask({
    id: "ai-st-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Estimate a probability by simulation",
    statement: [
      p(
        "Two dice are rolled. Write `estimate_sum_at_least(target, trials, seed)` that simulates `trials` rolls of two fair dice with `np.random.default_rng(seed)` and returns the fraction whose total is at least `target`.",
      ),
      p("Then write `exact_sum_at_least(target)` that counts all 36 outcomes exactly."),
    ],
    examples: [{ input: "exact_sum_at_least(10)", output: "0.1667 (6 of 36)" }],
    starter: `
import numpy as np


def estimate_sum_at_least(target, trials, seed):
    pass


def exact_sum_at_least(target):
    pass
`,
    visible: [
      ["The exact chance of 10 or more is 6/36", "expect_close(exact_sum_at_least(10), 6 / 36)"],
      [
        "The estimate is close with many trials",
        "expect_close(estimate_sum_at_least(10, 200000, 1), 6 / 36, tol=0.02)",
      ],
    ],
    hidden: [
      [
        "Same seed, same answer",
        "expect_close(estimate_sum_at_least(7, 5000, 42), estimate_sum_at_least(7, 5000, 42))",
      ],
      [
        "2 or more is certain",
        "expect_close([exact_sum_at_least(2), estimate_sum_at_least(2, 1000, 0)], [1.0, 1.0])",
      ],
      ["13 or more is impossible", "expect_close(exact_sum_at_least(13), 0.0)"],
      [
        "Uses whole dice faces 1 to 6",
        "expect_close(estimate_sum_at_least(12, 360000, 5), 1 / 36, tol=0.15)",
      ],
      [
        "Vectorised: a million rolls in under a second",
        "import time; t = time.perf_counter(); estimate_sum_at_least(7, 1000000, 3); check(time.perf_counter() - t < 1.0, 'Roll all dice at once with rng.integers')",
      ],
    ],
    hints: [
      "rng.integers(1, 7, size=trials) rolls one die many times: 1 to 6, because the upper bound is excluded.",
      "Add two such arrays and compare with target: you get an array of True and False.",
      "The mean of a boolean array is the fraction of True. For the exact answer, loop over both dice.",
    ],
    solution: `
import numpy as np


def estimate_sum_at_least(target, trials, seed):
    rng = np.random.default_rng(seed)
    totals = rng.integers(1, 7, size=trials) + rng.integers(1, 7, size=trials)
    return float((totals >= target).mean())


def exact_sum_at_least(target):
    hits = sum(1 for a in range(1, 7) for b in range(1, 7) if a + b >= target)
    return hits / 36
`,
    mistakes: [
      "rng.integers(1, 6) only rolls 1 to 5.",
      "Looping a million times in Python.",
      "Creating a new generator per roll, so the seed doesn't control anything.",
    ],
    tags: ["probability", "simulation"],
  }),
  pyTask({
    id: "ai-st-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "The birthday problem",
    statement: [
      p(
        "Write `shared_birthday(n)`: the exact probability that among n people at least two share a birthday (365 equally likely days, no leap years). Then `smallest_group(p)`: the smallest n with probability at least p.",
      ),
      formula("P(shared) = 1 − (365/365) · (364/365) · … · ((365 − n + 1)/365)"),
    ],
    examples: [
      { input: "round(shared_birthday(23), 3)", output: "0.507" },
      { input: "smallest_group(0.5)", output: "23" },
    ],
    starter: `
def shared_birthday(n):
    pass


def smallest_group(p):
    pass
`,
    visible: [
      ["23 people: just over 50%", "expect_close(shared_birthday(23), 0.5072972343, tol=1e-6)"],
      ["The smallest group for 50% is 23", "expect_equal(smallest_group(0.5), 23)"],
    ],
    hidden: [
      ["One person can't share", "expect_close(shared_birthday(1), 0.0)"],
      ["366 people must share", "expect_close(shared_birthday(366), 1.0)"],
      ["70 people: about 99.9%", "expect_close(shared_birthday(70), 0.99916, tol=1e-4)"],
      ["Smallest group for 99%", "expect_equal(smallest_group(0.99), 57)"],
      [
        "Probability only grows",
        "check(all(shared_birthday(k) <= shared_birthday(k + 1) for k in range(1, 100)))",
      ],
    ],
    hints: [
      "It's easier to compute the chance that nobody shares, then subtract from 1.",
      "Person k (counting from 0) must avoid the k days already taken: multiply by (365 - k) / 365.",
      "For smallest_group, count up from 1 until the probability reaches p. Beyond 365 people it's certain.",
    ],
    solution: `
def shared_birthday(n):
    if n > 365:
        return 1.0
    none = 1.0
    for k in range(n):
        none *= (365 - k) / 365
    return 1.0 - none


def smallest_group(p):
    n = 1
    while shared_birthday(n) < p:
        n += 1
    return n
`,
    mistakes: [
      "Multiplying (364/365) n times, which assumes each person only avoids one birthday.",
      "An off-by-one in the product's range.",
    ],
    tags: ["probability", "combinatorics"],
  }),
  pyTask({
    id: "ai-st-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Binomial probabilities",
    statement: [
      p(
        "Write `binomial_pmf(k, n, p)`: the chance of exactly k successes in n independent trials with success probability p. Use `math.comb`. k outside 0..n gives 0.0.",
      ),
      formula("P(X = k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ"),
    ],
    examples: [{ input: "binomial_pmf(2, 4, 0.5)", output: "0.375" }],
    starter: `
from math import comb


def binomial_pmf(k, n, p):
    pass
`,
    visible: [["2 heads in 4 fair flips", "expect_close(binomial_pmf(2, 4, 0.5), 0.375)"]],
    hidden: [
      [
        "Probabilities add to 1",
        "expect_close(sum(binomial_pmf(k, 12, 0.3) for k in range(13)), 1.0)",
      ],
      [
        "Impossible k gives 0",
        "expect_close([binomial_pmf(-1, 5, 0.5), binomial_pmf(6, 5, 0.5)], [0.0, 0.0])",
      ],
      [
        "p = 0 means no successes",
        "expect_close([binomial_pmf(0, 3, 0.0), binomial_pmf(1, 3, 0.0)], [1.0, 0.0])",
      ],
      ["A conversion example", "expect_close(binomial_pmf(3, 10, 0.2), 0.201326592)"],
    ],
    hints: [
      "comb(n, k) counts which trials succeed.",
      "Multiply by p ** k for the successes and (1 - p) ** (n - k) for the failures.",
      "Return 0.0 straight away if k < 0 or k > n.",
    ],
    solution: `
from math import comb


def binomial_pmf(k, n, p):
    if k < 0 or k > n:
        return 0.0
    return comb(n, k) * p ** k * (1 - p) ** (n - k)
`,
    mistakes: ["Forgetting the comb(n, k) factor.", "Swapping k and n - k in the exponents."],
    tags: ["distributions", "binomial"],
  }),
  pyTask({
    id: "ai-st-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "z-scores and the 68-95-99.7 rule",
    statement: [
      p(
        "Write `zscores(values)` returning a NumPy array of z-scores using the population standard deviation (`ddof=0`); if every value is equal, return zeros. Then write `within(k)`: the probability a normal value lies within k standard deviations of its mean, using `math.erf`.",
      ),
      formula("z = (x − μ) / σ        P(|Z| ≤ k) = erf(k / √2)"),
    ],
    examples: [
      { input: "zscores([2, 4, 6])", output: "[-1.2247, 0.0, 1.2247]" },
      { input: "within(1)", output: "0.6827" },
    ],
    starter: `
import numpy as np
from math import erf, sqrt


def zscores(values):
    pass


def within(k):
    pass
`,
    visible: [
      ["z-scores of 2, 4, 6", "expect_close(zscores([2, 4, 6]), [-1.224744871, 0.0, 1.224744871])"],
      ["68% within one standard deviation", "expect_close(within(1), 0.682689492, tol=1e-6)"],
    ],
    hidden: [
      [
        "Mean 0 and std 1 afterwards",
        "z = np.asarray(zscores([3, 9, 1, 7, 5])); expect_close([z.mean(), z.std()], [0.0, 1.0])",
      ],
      ["Equal values give zeros", "expect_close(zscores([5, 5, 5]), [0.0, 0.0, 0.0])"],
      ["95% within two", "expect_close(within(2), 0.954499736, tol=1e-6)"],
      ["99.7% within three", "expect_close(within(3), 0.997300204, tol=1e-6)"],
    ],
    hints: [
      "Subtract the mean from every value, then divide by the standard deviation.",
      "np.std uses ddof=0 by default, which is what's asked for here.",
      "Check for a standard deviation of 0 before dividing; within(k) is erf(k / sqrt(2)).",
    ],
    solution: `
import numpy as np
from math import erf, sqrt


def zscores(values):
    x = np.asarray(values, dtype=float)
    sd = x.std()
    if sd == 0:
        return np.zeros_like(x)
    return (x - x.mean()) / sd


def within(k):
    return erf(k / sqrt(2))
`,
    mistakes: [
      "Using ddof=1 and getting slightly different numbers.",
      "Dividing by zero for a constant column.",
    ],
    tags: ["distributions", "normal", "scaling"],
  }),
  pyTask({
    id: "ai-st-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "See the central limit theorem",
    statement: [
      p(
        "Write `sample_means(n, repeats, seed)`: draw `repeats` samples of size `n` from an exponential distribution with mean 1 (very lopsided), using `np.random.default_rng(seed).exponential`, and return a NumPy array of the `repeats` sample means.",
      ),
      p(
        "The theory says these means centre on 1 with standard deviation 1/√n, and look more normal as n grows. Also write `skewness(x)`: the mean of the cubed z-scores (0 for a symmetric shape).",
      ),
    ],
    examples: [{ input: "sample_means(50, 20000, 0).std()", output: "about 0.141 (1/√50)" }],
    starter: `
import numpy as np


def sample_means(n, repeats, seed):
    pass


def skewness(x):
    pass
`,
    visible: [
      [
        "Means centre on 1",
        "expect_close(float(np.mean(sample_means(50, 20000, 0))), 1.0, tol=0.01)",
      ],
      [
        "Spread is about 1 / sqrt(n)",
        "expect_close(float(np.std(sample_means(50, 20000, 0))), 1 / np.sqrt(50), tol=0.03)",
      ],
    ],
    hidden: [
      ["Returns one mean per repeat", "expect_equal(shape_of(sample_means(5, 300, 1)), (300,))"],
      [
        "Skewness of symmetric data is about 0",
        "expect_close(skewness(np.random.default_rng(1).normal(size=100000)), 0.0, tol=0.03)",
      ],
      [
        "Exponential draws are skewed (about 2)",
        "expect_close(skewness(np.random.default_rng(2).exponential(size=200000)), 2.0, tol=0.1)",
      ],
      [
        "Means of bigger samples are less skewed",
        "check(skewness(sample_means(100, 20000, 3)) < skewness(sample_means(2, 20000, 3)))",
      ],
      [
        "Vectorised: no loop over repeats",
        "import time; t = time.perf_counter(); sample_means(100, 50000, 4); check(time.perf_counter() - t < 1.5, 'Draw a (repeats, n) array at once and take the mean along axis 1')",
      ],
    ],
    hints: [
      "Draw everything at once: rng.exponential(1.0, size=(repeats, n)).",
      "The mean along axis=1 gives one mean per row: per sample.",
      "Skewness: z = (x - x.mean()) / x.std(), then (z ** 3).mean().",
    ],
    solution: `
import numpy as np


def sample_means(n, repeats, seed):
    rng = np.random.default_rng(seed)
    return rng.exponential(1.0, size=(repeats, n)).mean(axis=1)


def skewness(x):
    x = np.asarray(x, dtype=float)
    z = (x - x.mean()) / x.std()
    return float((z ** 3).mean())
`,
    mistakes: [
      "Taking the mean along axis 0, which averages across samples instead of within each.",
      "Looping over repeats in Python.",
    ],
    tags: ["central limit theorem", "simulation"],
  }),
];
