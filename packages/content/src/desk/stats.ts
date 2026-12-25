import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import type { Outline } from "./outlines.js";

/**
 * Probability and statistics, Foundation: describing data, Bayes, and distributions. Taught by
 * simulation first, because a thousand simulated coin flips convince where a formula doesn't.
 */

export const statsLessons = [
  lesson("ai-st-1-l1", "Centre and spread: two numbers that summarise a column", 14, [
    p("**Goal:** summarise a column with a centre and a spread, and know when the mean lies."),
    p(
      "Five friends earn ₹30k, ₹32k, ₹35k, ₹38k and ₹5,00,000 a month. The **mean** is about ₹1.27 lakh, which describes nobody. The **median**, the middle value once sorted, is ₹35k: much more honest. One extreme value drags the mean; the median barely notices.",
    ),
    list([
      "**Mean**: the balance point. Use it when the data is roughly symmetric.",
      "**Median**: the middle. Use it for incomes, prices, house sizes, anything with a long tail.",
      "**Standard deviation**: the typical distance from the mean.",
      "**Percentiles**: the value below which a given share of the data falls. The 90th percentile of delivery times is a promise you can keep 9 times in 10.",
    ]),
    formula(
      "s = √( Σ (xᵢ − x̄)² / (n − 1) )",
      "The sample standard deviation. Dividing by n − 1 corrects for estimating the mean from the same data.",
    ),
    cell(
      `
import numpy as np

incomes = np.array([30, 32, 35, 38, 500])  # thousands of rupees a month
print("mean:", incomes.mean())
print("median:", np.median(incomes))
print("std:", incomes.std(ddof=1).round(1))
print("90th percentile:", np.percentile(incomes, 90))
`,
      "Replace the 500 with 40. Which number changed most?",
    ),
  ]),
  lesson("ai-st-1-l2", "Percentiles, the IQR and outliers", 13, [
    p(
      "**Goal:** compute any percentile and flag outliers with a rule that doesn't break when outliers are present.",
    ),
    p(
      "The **interquartile range** (IQR) is the 75th percentile minus the 25th: the spread of the middle half of the data. Because it ignores the extremes, it's a safe yardstick for spotting them.",
    ),
    steps(
      ["Find Q1 and Q3", "The 25th and 75th percentiles."],
      ["Find the IQR", "IQR = Q3 − Q1."],
      ["Set the fences", "Anything below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR is flagged."],
    ),
    p(
      "NumPy's default percentile interpolates linearly between sorted values. For the p-th percentile of n sorted values it looks at position (n − 1) × p / 100 and blends the two values around it.",
    ),
    py(`
import numpy as np

times = np.array([22, 25, 24, 26, 23, 95, 27, 24])   # delivery minutes
q1, q3 = np.percentile(times, [25, 75])
iqr = q3 - q1
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
print(times[(times < low) | (times > high)])        # [95]
`),
    warn(
      "An outlier isn't automatically a mistake. A 95-minute delivery might be real and the most important row in the dataset. Flag first, then investigate.",
    ),
  ]),
  lesson("ai-st-2-l1", "Conditional probability and Bayes' rule", 16, [
    p(
      "**Goal:** update a belief with evidence, and see why a 99% accurate test can still mostly be wrong.",
    ),
    p(
      "A disease affects 1 in 100 people. A test catches 99% of real cases (its **sensitivity**) but also flags 5% of healthy people (the **false positive rate**). You test positive. How likely is it that you have the disease? Most people say 99%. The answer is about 17%.",
    ),
    lab(
      "bayes",
      "Move the prior (how common the disease is). Watch how the chance of really being ill after a positive test changes.",
      "Each square is a person: true positives are rare when the condition is rare, so false positives outnumber them.",
    ),
    formula(
      "P(D | +) = P(+ | D) · P(D) / P(+)",
      "Bayes' rule: the chance of D given a positive result.",
    ),
    formula("P(+) = P(+ | D) · P(D) + P(+ | not D) · P(not D)"),
    p(
      "Count it out with 10,000 people: 100 have the disease and 99 test positive. Of the 9,900 healthy, 5% (495) also test positive. So 99 of 594 positives are real: 16.7%.",
    ),
    tip(
      "This is exactly why spam filters, fraud models and medical AI report precision separately from accuracy. When the thing you're looking for is rare, false alarms dominate.",
    ),
    quiz(
      "ai-st-2-l1-q1",
      "Fraud is 1 in 1,000 transactions. A model flags 90% of fraud and 1% of honest transactions. Roughly what share of flagged transactions are fraud?",
      ["90%", "About 50%", "About 8%", "1%"],
      2,
      "Per 100,000: 90 frauds flagged, 999 honest flagged. 90 / 1089 ≈ 8%.",
    ),
  ]),
  lesson("ai-st-2-l2", "Simulation: let the computer flip the coins", 13, [
    p(
      "**Goal:** estimate a probability by simulating it, and see estimates settle as the number of trials grows.",
    ),
    p(
      "When the maths is hard, simulate. Generate many random trials, count how often the event happens, divide. The **law of large numbers** says this fraction gets closer to the true probability the more trials you run.",
    ),
    py(`
import numpy as np

rng = np.random.default_rng(seed=7)     # a seeded generator: the same "random" numbers every run
flips = rng.random(10_000) < 0.3        # True with probability 0.3
print(flips.mean())                     # close to 0.3
`),
    tip(
      "Always pass a seed when results must be reproducible: experiments, tests, and every task on Witness.",
    ),
    cell(
      `
import numpy as np

rng = np.random.default_rng(0)
for n in [10, 100, 1_000, 10_000, 100_000]:
    estimate = (rng.random(n) < 0.3).mean()
    print(f"{n:>7} flips: {estimate:.4f}")
`,
      "Watch the estimate settle near 0.3. Change the probability to 0.05.",
    ),
  ]),
  lesson("ai-st-3-l1", "Distributions: the shapes randomness takes", 15, [
    p("**Goal:** recognise the four distributions you'll meet most, and what each one counts."),
    list([
      "**Bernoulli(p)**: one yes/no trial. A click, a churn, a default. Mean p, variance p(1 − p).",
      "**Binomial(n, p)**: how many yeses in n independent trials. Conversions out of 1,000 visitors.",
      "**Poisson(λ)**: how many events in a fixed window, when they arrive independently. Orders per minute.",
      "**Normal(μ, σ)**: the bell curve. Heights, measurement errors, and (as you'll see) averages of almost anything.",
    ]),
    formula(
      "P(X = k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ",
      "Binomial: choose which k trials succeed, times the chance of that exact pattern.",
    ),
    lab(
      "distribution",
      "Move the mean and the spread of the normal curve. What share of the area lies within one standard deviation?",
      "About 68% of a normal distribution lies within one standard deviation of the mean, 95% within two.",
    ),
    cell(
      `
import numpy as np
from math import comb

n, p = 10, 0.3
for k in range(n + 1):
    prob = comb(n, k) * p**k * (1 - p)**(n - k)
    print(f"{k:2d} {'#' * round(prob * 100)}")
`,
      "A binomial distribution drawn in text. Try p = 0.5, then n = 30.",
    ),
  ]),
  lesson("ai-st-3-l2", "The normal curve and z-scores", 14, [
    p("**Goal:** standardise a value into a z-score and turn it into a probability."),
    p(
      "A z-score says how many standard deviations a value sits from the mean. A score of 82 in a test with mean 70 and standard deviation 8 has z = 1.5: unusual, but not rare.",
    ),
    formula("z = (x − μ) / σ"),
    p(
      "For a normal distribution, the chance of landing within k standard deviations of the mean is erf(k / √2). Python's `math.erf` gives it directly.",
    ),
    py(`
from math import erf, sqrt

for k in [1, 2, 3]:
    print(k, round(erf(k / sqrt(2)), 4))   # 0.6827, 0.9545, 0.9973
`),
    lab(
      "central-limit",
      "Pick a lopsided distribution and grow the sample size. Watch the averages pile into a bell.",
      "Averages of many independent draws are nearly normal whatever the original shape: the central limit theorem.",
    ),
    tip(
      "z-scores are also how you scale features for many models: subtract the mean, divide by the standard deviation, column by column.",
    ),
  ]),
];

export const STATS_OUTLINE: Outline = {
  foundation: [
    [
      "Describing data",
      "Centre, spread, percentiles, the IQR and outliers.",
      ["ai-st-1-l1", "ai-st-1-l2"],
    ],
    [
      "Probability and Bayes",
      "Conditional probability, Bayes' rule and simulation.",
      ["ai-st-2-l1", "ai-st-2-l2"],
    ],
    [
      "Random variables and distributions",
      "Binomial, normal, z-scores and the central limit theorem.",
      ["ai-st-3-l1", "ai-st-3-l2"],
    ],
  ],
  intermediate: [
    ["Sampling and the central limit theorem", "Why averages of anything look normal, in depth."],
    ["Estimation and confidence intervals", "Maximum likelihood, standard errors and intervals."],
    [
      "Hypothesis tests and A/B testing",
      "p-values, power and the experiments products run every day.",
    ],
  ],
  advanced: [
    ["Correlation, causation and regression", "What a slope means, and what it doesn't."],
    ["Bootstrap and resampling", "Uncertainty for any statistic, by simulation."],
    ["Bayesian inference in practice", "Priors, posteriors and credible intervals."],
  ],
};
