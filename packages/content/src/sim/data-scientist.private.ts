import { formula, h, p, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the Data Scientist path: experiments, forecasts and causes. */
export const dataScientistRounds: BuiltRound[] = [
  brief({
    id: "sim-was-it-luck",
    role: "data_scientist",
    difficulty: "easy",
    minutes: 60,
    title: "Better, or Just Lucky?",
    company: "Chatpat Eats",
    hook: "The new checkout sold more this week. Tell the founder whether to celebrate, in numbers she can act on.",
    skills: ["A/B tests", "confidence intervals", "sample size", "plain answers"],
    story: [
      "**Chatpat Eats** sells snacks online. The team tested a new checkout page: 11.2% of visitors bought, against 10.4% on the old one. The team is already opening sweets.",
      "Last year they celebrated a similar win. Three months later sales were unchanged, and the redesign had cost ₹14 lakh. The “win” had been luck.",
      "You write `abtest.py`: how large the difference is, how unsure we are, how many visitors a fair test needs, and a sentence the founder can use.",
    ],
    goals: [
      "The founder knows whether to launch, wait or stop.",
      "The next test is planned before it starts.",
    ],
    must: [
      '`compare(buy_a, n_a, buy_b, n_b)` returns `{"lift", "low", "high", "p"}`. `lift` is rate B minus rate A. The 95% interval is lift ± 1.96 × √(pA(1−pA)/nA + pB(1−pB)/nB).',
      "`p` is the two-sided p-value of the z-test with the **pooled** rate. When the pooled rate is 0 or 1, p is 1.0.",
      "`visitors_needed(base, lift, power=0.8)` returns the visitors **for each page**, rounded up: (1.96 + z)² × (p₁(1−p₁) + p₂(1−p₂)) / lift², with p₂ = base + lift and z from `NormalDist().inv_cdf(power)`.",
      '`verdict(result, min_lift)` returns `"launch"` when the whole interval is at or above `min_lift`, `"stop"` when the whole interval is below `min_lift`, and `"keep testing"` otherwise.',
      "Numbers that can't be right (no visitors, more buyers than visitors, a negative count) raise `ValueError`.",
    ],
    theory: [
      h("Two coins"),
      p(
        "Toss two fair coins 100 times each and one will show more heads. Nobody would say it's a better coin. The question is always the same: **is this difference larger than luck usually makes?**",
      ),
      h("The interval says more than the p-value"),
      p(
        "“+0.8 points, somewhere between −0.1 and +1.7” tells the founder both how good it may be and how bad. “p = 0.08” tells her neither.",
      ),
      h("Real isn't the same as worth it"),
      p(
        "With a million visitors, a lift of 0.02 points can be certain and still not pay for the redesign. So decide the smallest lift worth having **before** the test, and compare the interval with that.",
      ),
      warn(
        "p = 0.03 doesn't mean “97% sure that B is better”. It means: if there were no difference, a gap this large would appear 3% of the time.",
      ),
    ],
    client: [
      [
        "What a win is worth",
        "worth, cost, minimum, smallest, pay, lift",
        "The new page costs us about half a point to maintain. Anything under half a point isn't worth the trouble.",
      ],
      [
        "Last year's mistake",
        "last year, mistake, wrong, celebrated, before",
        "We looked every morning and stopped on the first good day. I now know that was silly. Fourteen lakh silly.",
      ],
      [
        "How long you can wait",
        "wait, long, time, weeks, how many",
        "About 3,000 visitors a day, in both groups together. I can wait four weeks, not four months.",
      ],
      [
        "Who reads the answer",
        "read, founder, who, explain, simple",
        "Me. I sell namkeen. Tell me launch, wait or stop, and why in one line.",
      ],
    ],
    data: [
      [
        "data/tests.json",
        "Three finished tests.",
        {
          n_a: "Visitors who saw the old page.",
          buy_a: "How many of them bought.",
          n_b: "Visitors who saw the new page.",
        },
        [
          ["test", "buy_a", "n_a", "buy_b", "n_b"],
          ["checkout", "520", "5000", "560", "5000"],
          ["button", "3000", "30000", "3900", "30000"],
          ["banner", "20000", "200000", "20400", "200000"],
        ],
      ],
    ],
    look: ["Visitors as well as buyers. 11% of 5,000 is a much weaker claim than 11% of 200,000."],
    ignore: ["The names of the tests, and how much the team likes them."],
    traps: [
      "The banner's lift is almost certainly real, and tiny.",
      "The pooled rate is for the p-value only. The interval uses each page's own rate.",
    ],
    examples: [
      [
        "checkout: 520/5000 against 560/5000, min_lift 0.005",
        "keep testing: +0.8 points, between −0.4 and +2.0",
        "It may be good and it may be nothing. More visitors will tell.",
      ],
      [
        "banner: 20000/200000 against 20400/200000",
        "stop: +0.2 points, between 0.0 and 0.4",
        "Real, probably, and below the half point that would pay for it.",
      ],
    ],
    bad: [
      "“B won! +7.7%!”",
      "That's 11.2 divided by 10.4, a relative change. It sounds large and hides that the interval includes zero.",
    ],
    play: [
      [
        "Look at the winner",
        "Which rate is higher?",
        [
          ["Day 7", "11.2% > 10.4%, launch!", 0, 1, true],
          ["Month 3", "no change in sales", 0, 1, true],
        ],
        "One rate is always higher. That alone says nothing.",
      ],
      [
        "Look at the p-value",
        "Is p below 0.05?",
        [
          ["checkout", "p = 0.19, not proven", 0, 1],
          ["banner", "p = 0.035, “significant”, launch?", 0, 1, true],
        ],
        "The banner is probably real. It would still lose money.",
      ],
      [
        "Look at the interval and the smallest useful lift",
        "Is the whole interval above 0.5 points?",
        [
          ["checkout", "−0.4 to +2.0: keep testing", 0, 1],
          ["button", "+2.5 to +3.5: launch", 0, 1],
          ["banner", "0.0 to +0.4: stop", 0, 1],
        ],
        "Three tests, three different and useful answers.",
      ],
    ],
    needs: [
      [
        "Visitors, split at random",
        ["user", "app"],
        "random, split, visitor",
        "Otherwise the groups differ for other reasons.",
      ],
      ["The old and the new page", ["app"], "old, new, page", "One difference only."],
      ["The counts", ["data"], "", "Visitors and buyers for each."],
      ["A decision rule agreed beforehand", ["check"], "", "Smallest useful lift, and how long."],
      ["The founder", ["human"], "", "She decides."],
    ],
    board: [
      [
        "user:Visitors",
        "app:Random split",
        "app:Old and new page",
        "data:Visitors and buyers",
        "check:Interval against 0.5 points",
        "human:Founder",
      ],
    ],
    files: {
      "main.py": `
"""Judges three finished tests and plans the next. Press Run."""
import json

from abtest import compare, verdict, visitors_needed

with open("data/tests.json", encoding="utf-8") as handle:
    TESTS = json.load(handle)

if __name__ == "__main__":
    for test in TESTS:
        result = compare(test["buy_a"], test["n_a"], test["buy_b"], test["n_b"])
        print(test["test"], {k: round(v, 4) for k, v in result.items()}, "->", verdict(result, 0.005))
    print("visitors for each page to see +1 point:", visitors_needed(0.10, 0.01))
`,
      "abtest.py": `
"""Was it better, or just lucky?"""
from math import ceil, sqrt
from statistics import NormalDist

Z95 = 1.96


def compare(buy_a, n_a, buy_b, n_b):
    # Your turn: check the numbers, then lift, interval and p-value.
    return {"lift": 0.0, "low": 0.0, "high": 0.0, "p": 1.0}


def visitors_needed(base, lift, power=0.8):
    return 0


def verdict(result, min_lift):
    return "launch"
`,
      "data/tests.json": `
[
  {"test": "checkout", "buy_a": 520, "n_a": 5000, "buy_b": 560, "n_b": 5000},
  {"test": "button", "buy_a": 3000, "n_a": 30000, "buy_b": 3900, "n_b": 30000},
  {"test": "banner", "buy_a": 20000, "n_a": 200000, "buy_b": 20400, "n_b": 200000}
]
`,
    },
    solution: {
      "abtest.py": `
"""Was it better, or just lucky?"""
from math import ceil, sqrt
from statistics import NormalDist

Z95 = 1.96


def _check(buyers, visitors):
    if visitors <= 0 or buyers < 0 or buyers > visitors:
        raise ValueError(f"{buyers} buyers of {visitors} visitors can't be right")


def compare(buy_a, n_a, buy_b, n_b):
    _check(buy_a, n_a)
    _check(buy_b, n_b)
    a, b = buy_a / n_a, buy_b / n_b
    spread = sqrt(a * (1 - a) / n_a + b * (1 - b) / n_b)
    # The p-value supposes there's no difference, so both pages share one rate.
    pooled = (buy_a + buy_b) / (n_a + n_b)
    luck = sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))
    p = 2 * (1 - NormalDist().cdf(abs(b - a) / luck)) if luck else 1.0
    return {"lift": b - a, "low": b - a - Z95 * spread, "high": b - a + Z95 * spread, "p": p}


def visitors_needed(base, lift, power=0.8):
    after = base + lift
    if lift == 0 or not (0 < base < 1 and 0 < after < 1):
        raise ValueError("the rates must be between 0 and 1, and the lift can't be 0")
    z = NormalDist().inv_cdf(power)
    return ceil((Z95 + z) ** 2 * (base * (1 - base) + after * (1 - after)) / lift ** 2)


def verdict(result, min_lift):
    if result["low"] >= min_lift:
        return "launch"
    if result["high"] < min_lift:
        return "stop"
    return "keep testing"
`,
    },
    visible: [
      [
        "The lift and its interval",
        `
r = compare(520, 5000, 560, 5000)
expect_close([r["lift"], r["low"], r["high"]], [0.008, -0.00417, 0.02017], tol=1e-4)
`,
      ],
      [
        "The p-value",
        `
expect_close(compare(520, 5000, 560, 5000)["p"], 0.1977, tol=1e-3)
`,
      ],
      [
        "Three tests, three answers",
        `
got = [verdict(compare(t["buy_a"], t["n_a"], t["buy_b"], t["n_b"]), 0.005) for t in TESTS]
expect_equal(got, ["keep testing", "launch", "stop"])
`,
      ],
    ],
    hidden: [
      [
        "A worse page gives a negative lift and the same p-value",
        `
a, b = compare(560, 5000, 520, 5000), compare(520, 5000, 560, 5000)
expect_close([a["lift"], a["p"]], [-0.008, b["p"]], tol=1e-9)
`,
      ],
      [
        "Planning a test",
        `
expect_equal(visitors_needed(0.10, 0.01), 14749)
check(3.8 < visitors_needed(0.10, 0.01) / visitors_needed(0.10, 0.02) < 4.0, "half the effect needs about four times the people")
check(visitors_needed(0.1, 0.01, power=0.9) > visitors_needed(0.1, 0.01), "more certainty needs more people")
`,
      ],
      [
        "Nobody bought, or everybody did",
        `
expect_equal(compare(0, 100, 0, 200)["p"], 1.0)
expect_close(compare(50, 50, 80, 80)["lift"], 0.0)
`,
      ],
      [
        "Impossible numbers are refused",
        `
for args in ((5, 0, 1, 10), (11, 10, 1, 10), (-1, 10, 1, 10), (1, 10, 20, 10)):
    try:
        compare(*args); check(False, f"should refuse {args}")
    except ValueError:
        pass
`,
      ],
      [
        "The edges of the verdict",
        `
expect_equal([verdict({"low": 0.005, "high": 0.01}, 0.005), verdict({"low": 0.0, "high": 0.005}, 0.005), verdict({"low": -0.1, "high": 0.004}, 0.005)], ["launch", "keep testing", "stop"])
`,
      ],
    ],
    hints: [
      "The interval uses each page's own rate; only the p-value pools them.",
      "`2 * (1 - NormalDist().cdf(abs(z)))` is the two-sided p-value. Guard against dividing by 0.",
      "For the verdict, think about where the **whole** interval lies compared with the smallest useful lift.",
    ],
    mistakes: [
      "Dividing the two rates and calling it the lift.",
      "Launching because p is below 0.05, without asking if the lift pays.",
      "Rounding the number of visitors down.",
    ],
    ask: [
      [
        "interval, low, high, spread",
        "Lift plus and minus 1.96 times the spread, with each page's own rate inside the square root.",
      ],
      [
        "pooled, p-value, z",
        "Put both groups together for one rate, work out the luck from it, divide the lift by it.",
      ],
      [
        "visitors, needed, power, sample",
        "Follow the formula in the brief and use `ceil`. `inv_cdf(0.8)` is about 0.84.",
      ],
      [
        "verdict, launch, stop",
        "Launch if even the low end is good enough. Stop if even the high end isn't. Otherwise wait.",
      ],
    ],
    plan: [
      "Refuse impossible numbers first.",
      "Work out the lift and its interval.",
      "Work out the pooled p-value with a guard.",
      "Plan the number of visitors.",
      "Turn the interval into launch, stop or keep testing.",
    ],
    changes: [
      {
        title: "Turn the result into a verdict",
        within: "verdict",
        replaces: ['return "launch"'],
        code: `
    if result["p"] < 0.05 and result["lift"] > 0:
        return "launch"
    return "keep testing"
`,
        note: "Launches when the difference is significant and positive.",
        flaw: "It launches the banner: its lift is real but only 0.2 points, below what pays for itself. And it never says stop, so a hopeless test runs for ever.",
      },
      {
        title: "Plan the visitors",
        within: "visitors_needed",
        replaces: ["return 0"],
        code: `
    after = base + lift
    z = NormalDist().inv_cdf(power)
    return ceil((Z95 + z) ** 2 * (base * (1 - base) + after * (1 - after)) / lift ** 2)
`,
        note: "Uses the formula from the brief and rounds up.",
      },
    ],
    defend: [
      [
        "Why mustn't the team look every morning and stop on the first good day?",
        [
          [
            "Luck swings, and some day will look good",
            "luck",
            "swing*",
            "some day",
            "sooner or later",
            "chance",
            "by accident",
            "up and down",
          ],
          [
            "So far more false wins",
            "false",
            "wrong",
            "not real",
            "false win*",
            "false positive*",
            "mistake*",
          ],
        ],
        "Early results swing a lot, so sooner or later one morning looks good even when nothing changed. If you stop there, you collect false wins, as happened last year. Fix the length first and look once.",
      ],
      [
        "Explain “keep testing” for the checkout to the founder in two sentences.",
        [
          [
            "It may be better, but it could also be nothing",
            "could be nothing",
            "may be",
            "might",
            "not sure",
            "don't know yet",
            "could be",
            "zero",
          ],
          [
            "What to do and for how long",
            "more visitors",
            "days",
            "weeks",
            "wait",
            "until",
            "14,000",
            "15,000",
            "28,000",
          ],
        ],
        "The new page may add up to two buyers in a hundred, or it might add nothing: we don't know yet. With about 15,000 visitors on each page, roughly ten days, we will.",
      ],
      [
        "What could make this test misleading even with perfect statistics?",
        [
          [
            "The groups weren't split at random or fairly",
            "random",
            "split",
            "different people",
            "not the same",
            "same person",
            "mobile",
            "both pages",
          ],
          [
            "The time was unusual, or novelty",
            "festival",
            "diwali",
            "weekend",
            "novel*",
            "new",
            "season",
            "holiday*",
            "curious",
          ],
        ],
        "If the split isn't random, for example new phones see the new page, we'd compare people and not pages. And a week with Diwali in it, or curiosity about something new, can make a lift that disappears later.",
      ],
    ],
  }),
  brief({
    id: "sim-festival-forecast",
    role: "data_scientist",
    difficulty: "medium",
    minutes: 75,
    title: "How Many Laddoos for Diwali?",
    company: "Mithaas",
    hook: "Forecast sweet sales with seasons and a festival that moves, and prove the forecast beats the simplest guess.",
    skills: ["forecasting", "backtesting", "baselines", "asymmetric cost"],
    story: [
      "**Mithaas** has 60 sweet shops. Laddoos keep for two days. Order too many and they're thrown away; too few, and the queue goes next door.",
      "An expensive tool promised 95% accuracy and got it by being tested on shuffled days. In the real Diwali week it was 60% too low, because Diwali had moved by 20 days and the tool only knew the date.",
      "You write `forecast.py`: simple forecasts that understand weeks and festivals, an honest test through time, and an order size that respects what each mistake costs.",
    ],
    goals: [
      "The forecast is tested the way it's used: only the past is known.",
      "It beats “same day last week”, or it isn't used.",
      "The shop orders the amount that costs least, not the average.",
    ],
    must: [
      "`naive(history, ahead)` repeats the last 7 days: the forecast for day 1 is the value 7 days before it, and so on, also beyond 7 days. Less than 7 days of history raises `ValueError`.",
      "`seasonal(history, ahead, weeks=4)` uses the **median** of the same weekday over the last `weeks` weeks (fewer if there aren't as many).",
      "`with_festivals(days, history, future, base)`: `days` and `future` hold a label for each day (`\"\"` or a festival's name). A festival's effect is the average of value ÷ (the weekday median of the ordinary days). The forecast is `base` times that effect, or `base` for ordinary days and unknown festivals.",
      "`backtest(series, forecast, start, ahead)` walks through time: at `start`, then every `ahead` days while a full window remains, it calls `forecast(series[:now], ahead)` and returns the mean absolute error over all windows.",
      "`order(samples, waste, lost)` returns the order quantity among the past values that costs the least on average, where each unsold piece costs `waste` and each missing one `lost`. For ties, the smaller.",
    ],
    theory: [
      h("The baseline comes first"),
      p(
        "“Same weekday last week” needs no maths and is hard to beat. If your forecast can't beat it, you've built an expensive way to be worse.",
      ),
      h("Festivals move"),
      p(
        "Diwali was on 12 November 2023, 1 November 2024 and 20 October 2025. So “the 1st of November” means nothing, and “Diwali” means everything. Learn the effect of the **name**: on that day, how many times the normal sales did we have?",
      ),
      h("The two mistakes don't cost the same"),
      p(
        "If a wasted laddoo costs ₹6 and a lost sale ₹14, ordering the average is wrong. It pays to order a bit more. How much more? Try each past value and add up what it would have cost.",
      ),
      warn(
        "Never let the forecast see a day it's being tested on. Not for the average, not for the festival effect, not for anything.",
      ),
    ],
    client: [
      [
        "What waste costs",
        "waste, throw, cost, unsold, left over",
        "Six rupees for each laddoo we throw away.",
      ],
      [
        "What an empty shelf costs",
        "empty, lost, sale, missing, queue, run out",
        "Fourteen rupees of profit. And the customer finds the shop next door.",
      ],
      [
        "What went wrong last Diwali",
        "diwali, festival, last year, wrong, moved, tool",
        "The tool looked at the calendar date. Diwali had moved. We ran out by noon.",
      ],
      [
        "Strange days",
        "strange, strike, odd, closed, rain, outlier",
        "There was a transport strike in week two. Please don't let one dead day pull every Tuesday down.",
      ],
    ],
    data: [
      [
        "data/sales.json",
        "Eight weeks of one shop, from a Monday.",
        { sales: "Boxes sold that day.", day: "Empty, or the festival's name." },
        [
          ["day", "sales", "festival"],
          ["Mon", "40", ""],
          ["Sat", "78", ""],
          ["Sun", "85", "diwali"],
        ],
      ],
    ],
    look: [
      "The weekly pattern: weekends are nearly double.",
      "How many times normal a festival is, not how many boxes.",
    ],
    ignore: ["The dates."],
    traps: [
      "The strike day. A mean would carry it into every forecast, a median doesn't.",
      "Working out a normal Sunday must leave festival Sundays out.",
    ],
    examples: [
      ["naive([1,2,3,4,5,6,7], 9)", "1 2 3 4 5 6 7 1 2", "After a week it starts again."],
      [
        "order([10, 20, 30], waste 6, lost 14)",
        "30? No: 20 costs 6.7, 30 costs 6.0 a day, so 30",
        "Because an empty shelf costs more than twice as much.",
      ],
    ],
    bad: [
      "train_test_split(days, shuffle=True)",
      "Tuesday is tested while Monday and Wednesday are in training. That's filling a gap, not forecasting, and it's how they got 95%.",
    ],
    play: [
      [
        "Shuffled test",
        "Random 20% of days held out",
        [
          ["Test", "95% accurate", 0, 1, true],
          ["Diwali week", "60% too low", 0, 1, true],
        ],
        "It was tested on a much easier job.",
      ],
      [
        "Walk through time",
        "Stand at a day, use only the past",
        [
          ["Same day last week", "error 10.3 boxes", 0, 1],
          ["Weekday median", "error 5.8 boxes", 0, 1],
        ],
        "Now the comparison is fair, and the simple median wins.",
      ],
      [
        "With the festival's name",
        "Weekday median × Diwali effect",
        [["Diwali Sunday", "forecast 240, real 251", 0, 1]],
        "It knows that Diwali is about three times a normal day, whatever the date.",
      ],
    ],
    needs: [
      ["Past sales", ["data"], "", "Everything is learned here."],
      ["Festival names", ["data", "memory"], "festival, calendar", "Because dates move."],
      ["A simple baseline", ["check", "app"], "baseline, last week, naive", "Something to beat."],
      ["A test through time", ["check"], "time, backtest, walk", "Only the past is known."],
      [
        "The order for the kitchen",
        ["human", "app"],
        "order, kitchen",
        "A decision, not only a number.",
      ],
    ],
    board: [
      [
        "data:Past sales",
        "app:Weekday median × festival",
        "check:Walk through time",
        "check:Beats last week (baseline)",
        "human:Kitchen order",
      ],
      ["data:Festival names"],
    ],
    arrows: [["Festival names", "Weekday median × festival"]],
    files: {
      "main.py": `
"""Compares two forecasts and orders for Diwali. Press Run."""
import json

from forecast import backtest, naive, order, seasonal, with_festivals

with open("data/sales.json", encoding="utf-8") as handle:
    DATA = json.load(handle)
SALES, DAYS = DATA["sales"], DATA["days"]

if __name__ == "__main__":
    print("same day last week:", round(backtest(SALES, naive, 28, 7), 1), "boxes off")
    print("weekday median    :", round(backtest(SALES, seasonal, 28, 7), 1), "boxes off")
    base = seasonal(SALES, 7)
    print("next week, with Diwali on Thursday:", with_festivals(DAYS, SALES, ["", "", "", "diwali", "", "", ""], base))
    print("order for a normal Saturday:", order(SALES[5::7], waste=6, lost=14))
`,
      "forecast.py": `
"""Forecasts that know weeks and festivals, tested honestly."""
from statistics import mean, median

WEEK = 7


def naive(history, ahead):
    # Your turn: the same weekday, one week before.
    return [0] * ahead


def seasonal(history, ahead, weeks=4):
    return naive(history, ahead)


def with_festivals(days, history, future, base):
    return list(base)


def backtest(series, forecast, start, ahead):
    return 0.0


def order(samples, waste, lost):
    return mean(samples)
`,
      "data/sales.json": JSON.stringify({
        sales: Array.from({ length: 56 }, (_, i) => {
          const usual = [40, 38, 41, 44, 60, 78, 84][i % 7] ?? 40;
          if (i === 8) return 3;
          if (i === 20) return 250;
          if (i === 44) return 130;
          return usual + ((i * 7) % 9) - 4;
        }),
        days: Array.from({ length: 56 }, (_, i) =>
          i === 20 ? "diwali" : i === 44 ? "bhai dooj" : "",
        ),
      }),
    },
    solution: {
      "forecast.py": `
"""Forecasts that know weeks and festivals, tested honestly."""
from statistics import mean, median

WEEK = 7


def naive(history, ahead):
    if len(history) < WEEK:
        raise ValueError("a week of history is needed")
    last = history[-WEEK:]
    return [last[i % WEEK] for i in range(ahead)]


def seasonal(history, ahead, weeks=4):
    if len(history) < WEEK:
        raise ValueError("a week of history is needed")
    # For the i-th day ahead: the same weekday, 1, 2, 3... weeks back.
    out = []
    for i in range(ahead):
        same = history[len(history) - WEEK + i % WEEK::-WEEK][:weeks]
        out.append(median(same))
    return out


def with_festivals(days, history, future, base):
    normal = {}
    for i, (label, value) in enumerate(zip(days, history)):
        if not label:
            normal.setdefault(i % WEEK, []).append(value)
    effects = {}
    for i, (label, value) in enumerate(zip(days, history)):
        if label and normal.get(i % WEEK):
            effects.setdefault(label, []).append(value / median(normal[i % WEEK]))
    return [value * mean(effects[label]) if label in effects else value for label, value in zip(future, base)]


def backtest(series, forecast, start, ahead):
    misses = []
    for now in range(start, len(series) - ahead + 1, ahead):
        guess = forecast(series[:now], ahead)  # only the past goes in
        misses += [abs(g - real) for g, real in zip(guess, series[now:now + ahead])]
    if not misses:
        raise ValueError("there's no full window to test on")
    return mean(misses)


def order(samples, waste, lost):
    def cost(quantity):
        return sum(waste * max(0, quantity - s) + lost * max(0, s - quantity) for s in samples)

    return min(sorted(set(samples)), key=cost)
`,
    },
    visible: [
      [
        "Last week, again and again",
        `
expect_equal(naive([1, 2, 3, 4, 5, 6, 7], 9), [1, 2, 3, 4, 5, 6, 7, 1, 2])
`,
      ],
      [
        "The median forgets the strike",
        `
history = [40, 0, 0, 0, 0, 0, 0] + [42, 0, 0, 0, 0, 0, 0] + [3, 0, 0, 0, 0, 0, 0] + [41, 0, 0, 0, 0, 0, 0]
expect_close(seasonal(history, 1), [40.5])
`,
      ],
      [
        "Diwali is worth about three normal Sundays",
        `
out = with_festivals(DAYS, SALES, ["", "diwali"], [40, 40])
expect_close(out[0], 40)
check(100 < out[1] < 140, "about three times normal", "about 120", out[1])
`,
      ],
    ],
    hidden: [
      [
        "The forecast never sees the day it's tested on",
        `
seen = []
def spy(history, ahead):
    seen.append(len(history)); return [0] * ahead
backtest(list(range(30)), spy, 14, 7)
expect_equal(seen, [14, 21])
`,
      ],
      [
        "The error is the average miss over every window",
        `
expect_close(backtest([0] * 7 + [1] * 7 + [3] * 7, lambda h, n: [0] * n, 7, 7), 2.0)
`,
      ],
      [
        "Each weekday looks at its own past",
        `
history = list(range(21))
expect_close(seasonal(history, 8, weeks=3), [7, 8, 9, 10, 11, 12, 13, 7])
expect_close(seasonal(history, 2, weeks=1), [14, 15])
`,
      ],
      [
        "A festival isn't part of a normal day, and an unknown one changes nothing",
        `
days = [""] * 7 + ["eid"] + [""] * 6
sales = [10] * 7 + [50] + [10] * 6
expect_close(with_festivals(days, sales, ["eid", "holi"], [20, 20]), [100, 20])
`,
      ],
      [
        "The order leans towards the cheaper mistake",
        `
expect_equal([order([10, 20, 30], 6, 14), order([10, 20, 30], 14, 6), order([10, 20, 30, 40], 1, 1)], [30, 10, 20])
`,
      ],
      [
        "Too little history is refused",
        `
for call in (lambda: naive([1, 2], 1), lambda: seasonal([1], 1), lambda: backtest([1, 2], naive, 7, 7)):
    try:
        call(); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
    ],
    hints: [
      "For the i-th day ahead, the same weekday last week is `history[len(history) - 7 + i % 7]`. Step back by 7 from there.",
      "First collect ordinary days for each weekday. Then divide each festival day by the median of its own weekday.",
      "For `order`, the cheapest quantity is always one of the past values, so trying them all is enough.",
    ],
    mistakes: [
      "Using the mean, so one strike day lowers every Tuesday.",
      "Counting festival days as ordinary days.",
      "Letting the last, incomplete window into the average.",
      "Ordering the average although the two mistakes cost different amounts.",
    ],
    ask: [
      [
        "weekday, seasonal, median",
        "Take the value 7, 14, 21… days before the day you forecast, at most `weeks` of them, and use the median.",
      ],
      [
        "festival, effect, diwali",
        "Effect = value ÷ median of ordinary days with the same weekday. Average it when a festival appears twice.",
      ],
      [
        "backtest, window, start",
        "`range(start, len(series) - ahead + 1, ahead)`: stop when a full window no longer fits.",
      ],
      [
        "order, waste, lost, cost",
        "For each past value as the quantity, add up what each past day would have cost.",
      ],
    ],
    plan: [
      "Write the baseline first.",
      "Write the weekday median.",
      "Learn festival effects against ordinary days.",
      "Write the walk through time and compare the two forecasts.",
      "Choose the order by cost, not by average.",
    ],
    changes: [
      {
        title: "Test through time",
        within: "backtest",
        replaces: ["return 0.0"],
        code: `
    misses = []
    for now in range(start, len(series) - ahead + 1, ahead):
        guess = forecast(series[:now], ahead)
        misses += [abs(g - real) for g, real in zip(guess, series[now:now + ahead])]
    return mean(misses)
`,
        note: "Stands at a day, uses only the past, checks and moves on.",
      },
      {
        title: "Learn festival effects",
        within: "with_festivals",
        replaces: ["return list(base)"],
        code: `
    usual = median(history)
    effects = {label: value / usual for label, value in zip(days, history) if label}
    return [value * effects.get(label, 1) for label, value in zip(future, base)]
`,
        note: "Compares each festival day with a usual day.",
        flaw: "It compares a festival Sunday with the middle of **all** days, Mondays included. A normal Sunday is already double, so the effect comes out about twice too large.",
      },
    ],
    defend: [
      [
        "Your forecast beats last week's numbers by 4.5 boxes a day. Is that worth using?",
        [
          [
            "Turn it into rupees for all shops",
            "rupees",
            "money",
            "60 shops",
            "shops",
            "₹",
            "cost",
            "a day",
          ],
          [
            "Check it in several periods and seasons",
            "period*",
            "season*",
            "window*",
            "month*",
            "consistent",
            "every week",
            "how often",
          ],
        ],
        "4.5 boxes a day at about ₹10 each is ₹45, and with 60 shops that's roughly ₹80,000 a month, so yes. But I'd first check that it wins in most weeks, not only on average.",
      ],
      [
        "You have seen Diwali only once in this data. How much do you trust its effect?",
        [
          [
            "Not much: one example",
            "one example",
            "once",
            "not much",
            "little",
            "single",
            "careful",
          ],
          [
            "Use other shops or years, and order with a margin",
            "other shops",
            "other years",
            "last year",
            "margin",
            "range",
            "more data",
            "similar",
          ],
        ],
        "Not much: it's a single example, and rain or a sale may have been part of it. I'd average the effect over all 60 shops and earlier years, and give the kitchen a range instead of one number.",
      ],
      [
        "Why order 30 when the average is 20?",
        [
          [
            "An empty shelf costs more than waste",
            "costs more",
            "14",
            "more than twice",
            "lost sale",
            "empty shelf",
            "expensive",
          ],
          [
            "So the cheapest order is above the average",
            "above",
            "more than the average",
            "higher",
            "lean*",
            "extra",
            "cheapest",
          ],
        ],
        "A lost sale costs ₹14 and a wasted box ₹6. Running out is the more expensive mistake, so the cheapest order over many days is above the average, even though some boxes are thrown away.",
      ],
    ],
  }),
  brief({
    id: "sim-did-it-cause-it",
    role: "data_scientist",
    difficulty: "hard",
    minutes: 90,
    title: "The Coaching That Made Marks Fall",
    company: "Padhai Plus",
    hook: "Students who took extra coaching scored lower. Before the company cancels it, find out what the numbers are hiding.",
    skills: ["causal inference", "confounding", "Simpson's paradox", "bootstrap"],
    story: [
      "**Padhai Plus** offers free extra coaching. A report says students who took it scored 6 marks **less** than those who didn't. The board wants to close it on Friday. 40 teachers would lose their jobs.",
      "A teacher objects: “Of course! The weak students are the ones who come.” Within each level, she says, they do better.",
      "Both sides have the same spreadsheet. You write `cause.py` and find out who's right, and how sure we can be.",
    ],
    goals: [
      "The board sees the effect of coaching, not of who chose it.",
      "The uncertainty is part of the answer.",
      "If the data can't answer the question, the code says so.",
    ],
    must: [
      "Rows are dictionaries with `level`, `coached` (0 or 1) and `score`. `raw(rows)` returns the average score of coached students minus that of the others.",
      '`by_level(rows)` returns `{level: {"effect", "n", "coached"}}`, with the share coached. `effect` is None when a level has only one kind of student.',
      "`adjusted(rows)` averages the effects of the levels, **weighted by all students** in each level, using only levels with both kinds. With none, it raises `ValueError`.",
      "`covered(rows)` returns the share of students in levels that have both kinds.",
      "`interval(rows, rounds=500, seed=0)` returns `(low, high)`, the 2.5th and 97.5th percentiles of `adjusted` over resampled rows (drawn with replacement, as many as there are). Rounds that can't be computed are skipped. The same seed gives the same answer.",
      "`hidden_bias(effect, gap, link)` returns the effect after removing what an unmeasured cause could explain: `effect − gap × link`.",
    ],
    theory: [
      h("Who chose the coaching?"),
      p(
        "If hospitals have more deaths than hotels, hospitals aren't dangerous: sick people go there. Weak students go to coaching. Comparing them with students who didn't need it compares **the students**, not the coaching.",
      ),
      h("Compare like with like"),
      p(
        "Inside one level, coached and uncoached students are alike in that respect. Work out the effect in each level, then join them. Join by the size of the **whole** level, so the answer is about all students.",
      ),
      formula("adjusted = Σ (students in level / all students) × effect in level"),
      p(
        "It can happen that every level shows a gain and the total shows a loss. That's **Simpson's paradox**, and it's in this spreadsheet.",
      ),
      h("What we didn't measure"),
      p(
        "Perhaps motivated students come to coaching. If their motivation is higher by `gap`, and each unit of it is worth `link` marks, then `gap × link` marks aren't the coaching's doing. Ask how large that would have to be to make the effect vanish.",
      ),
      warn(
        "A level where everybody was coached tells you nothing: there's nobody to compare with. Don't guess. Leave it out and say so.",
      ),
    ],
    client: [
      [
        "Who comes to coaching",
        "who, choose, weak, join, come",
        "Teachers send the weak ones. Some strong ones come too, because they like it.",
      ],
      [
        "What the board will do",
        "board, decide, friday, close, cancel",
        "On Friday they vote. They've seen one number: minus six. I want them to see the right one.",
      ],
      [
        "What isn't in the data",
        "missing, not in, motivation, parents, unmeasured, hidden",
        "We never asked about motivation, or help at home. A keen student may come more **and** score more.",
      ],
      [
        "How sure you must be",
        "sure, certain, confidence, proof, how much",
        "Give them a range. Teachers distrust a single number, and they're right.",
      ],
    ],
    data: [
      [
        "data/students.csv",
        "240 students from one term.",
        {
          level: "Their level before the term: basic, middle or strong.",
          coached: "1 if they took the coaching.",
          score: "Marks at the end of the term.",
        },
        [
          ["level", "coached", "score"],
          ["basic", "1", "47"],
          ["basic", "0", "41"],
          ["strong", "0", "83"],
        ],
      ],
    ],
    look: ["How many of each level were coached. It isn't the same share."],
    ignore: ["The order of the rows."],
    traps: [
      "The largest difference in the file is between levels, not between coached and not.",
      "A level with only one coached student gives a very shaky effect.",
    ],
    examples: [
      [
        "All students together",
        "coached 54, others 65: −11",
        "Mostly weak students against mostly strong ones.",
      ],
      [
        "Basic level only",
        "coached 47, others 41: +6",
        "Like with like, and the sign turns around.",
      ],
    ],
    bad: [
      "“Coached students score lower, so coaching harms.”",
      "By the same reasoning umbrellas cause rain. It says who comes, not what coaching does.",
    ],
    play: [
      [
        "Everyone together",
        "mean(coached) − mean(others)",
        [["Effect", "−11 marks", 0, 1, true]],
        "This is the number the board has.",
      ],
      [
        "One level at a time",
        "Compare inside each level",
        [
          ["basic", "+6", 0, 1],
          ["middle", "+5", 0, 1],
          ["strong", "+4", 0, 1],
        ],
        "Every group gains. The minus came from who was in each group.",
      ],
      [
        "Joined, with a range",
        "Weighted by level, resampled 500 times",
        [["Effect", "+5.0, between +4.1 and +5.9", 0, 40]],
        "The range stays far above zero.",
      ],
    ],
    needs: [
      ["The students", ["user", "data"], "", "What we have."],
      [
        "Their level, which affects both",
        ["data", "check"],
        "level",
        "It decides who comes and how they score.",
      ],
      ["The coaching", ["app"], "", "What we ask about."],
      ["The marks", ["data"], "mark, score", "What we care about."],
      [
        "Something we didn't measure",
        ["note", "check", "human"],
        "motivation, hidden, unmeasured",
        "Say it before somebody else does.",
      ],
    ],
    board: [
      ["data:Level before the term", "app:Coaching", "data:Marks at the end"],
      ["user:240 students", "check:Unmeasured motivation"],
    ],
    arrows: [
      ["Level before the term", "Marks at the end"],
      ["Unmeasured motivation", "Coaching"],
      ["Unmeasured motivation", "Marks at the end"],
      ["240 students", "Level before the term"],
    ],
    files: {
      "main.py": `
"""Shows the board's number and the fair one. Press Run."""
import csv

from cause import adjusted, by_level, covered, hidden_bias, interval, raw

with open("data/students.csv", encoding="utf-8") as handle:
    ROWS = [{"level": r["level"], "coached": int(r["coached"]), "score": float(r["score"])} for r in csv.DictReader(handle)]

if __name__ == "__main__":
    print("the board's number:", round(raw(ROWS), 1))
    for level, row in by_level(ROWS).items():
        print(" ", level, row)
    print("like with like:", round(adjusted(ROWS), 1), "between", interval(ROWS))
    print("share of students compared:", covered(ROWS))
    print("if coached students are 0.3 more motivated, worth 8 marks each:", hidden_bias(adjusted(ROWS), 0.3, 8))
`,
      "cause.py": `
"""What did the coaching do, apart from who chose it?"""
import random
from statistics import mean


def raw(rows):
    # Your turn: the simple difference the board has seen.
    return 0.0


def by_level(rows):
    return {}


def adjusted(rows):
    return raw(rows)


def covered(rows):
    return 1.0


def interval(rows, rounds=500, seed=0):
    return 0.0, 0.0


def hidden_bias(effect, gap, link):
    return effect
`,
      "data/students.csv": `
level,coached,score
${Array.from({ length: 240 }, (_, i) => {
  const level = i < 90 ? "basic" : i < 170 ? "middle" : "strong";
  const inLevel = i < 90 ? i : i < 170 ? i - 90 : i - 170;
  const coached =
    level === "basic" ? inLevel < 68 : level === "middle" ? inLevel < 32 : inLevel < 10;
  const base = { basic: 41, middle: 60, strong: 80 }[level];
  const gain = { basic: 6, middle: 5, strong: 4 }[level];
  return `${level},${coached ? 1 : 0},${base + (coached ? gain : 0) + ((i * 7) % 9) - 4}`;
}).join("\n")}
`,
    },
    solution: {
      "cause.py": `
"""What did the coaching do, apart from who chose it?"""
import random
from statistics import mean


def _difference(rows):
    """Coached minus the others, or None when there's only one kind."""
    groups = {0: [], 1: []}
    for row in rows:
        groups[row["coached"]].append(row["score"])
    return mean(groups[1]) - mean(groups[0]) if groups[0] and groups[1] else None


def raw(rows):
    found = _difference(rows)
    if found is None:
        raise ValueError("there's nobody to compare with")
    return found


def _levels(rows):
    levels = {}
    for row in rows:
        levels.setdefault(row["level"], []).append(row)
    return levels


def by_level(rows):
    return {
        level: {
            "effect": _difference(group),
            "n": len(group),
            "coached": sum(row["coached"] for row in group) / len(group),
        }
        for level, group in _levels(rows).items()
    }


def adjusted(rows):
    usable = [entry for entry in by_level(rows).values() if entry["effect"] is not None]
    students = sum(entry["n"] for entry in usable)
    if not students:
        raise ValueError("no level has both coached and uncoached students")
    return sum(entry["effect"] * entry["n"] for entry in usable) / students


def covered(rows):
    if not rows:
        return 0.0
    return sum(e["n"] for e in by_level(rows).values() if e["effect"] is not None) / len(rows)


def interval(rows, rounds=500, seed=0):
    rng = random.Random(seed)
    effects = []
    for _ in range(rounds):
        sample = rng.choices(rows, k=len(rows))
        try:
            effects.append(adjusted(sample))
        except ValueError:
            continue  # this draw had nobody to compare
    if not effects:
        raise ValueError("no resample could be compared")
    effects.sort()
    last = len(effects) - 1
    return effects[round(0.025 * last)], effects[round(0.975 * last)]


def hidden_bias(effect, gap, link):
    return effect - gap * link
`,
    },
    visible: [
      [
        "The board's number and the fair one have opposite signs",
        `
check(raw(ROWS) < -5, "coached students score lower overall", None, raw(ROWS))
check(4 < adjusted(ROWS) < 6.5, "like with like, coaching helps", "about 5", adjusted(ROWS))
`,
      ],
      [
        "Every level is looked at by itself",
        `
levels = by_level(ROWS)
expect_equal(set(levels), {"basic", "middle", "strong"})
check(all(row["effect"] > 0 for row in levels.values()), "each level gains")
expect_close(levels["middle"]["coached"], 0.4)
`,
      ],
      [
        "The range is around the effect and above zero",
        `
low, high = interval(ROWS)
check(0 < low < adjusted(ROWS) < high, "a range around the effect, above 0", None, (low, high))
`,
      ],
    ],
    hidden: [
      [
        "Levels are weighted by all their students",
        `
rows = [{"level": "a", "coached": c, "score": s} for c, s in ((1, 10), (0, 0))] + [{"level": "b", "coached": c, "score": s} for c, s in ((1, 2), (0, 0), (0, 0), (0, 0), (0, 0), (0, 0), (0, 0), (0, 0))]
expect_close(adjusted(rows), (10 * 2 + 2 * 8) / 10)
`,
      ],
      [
        "A level with nobody to compare is left out, and it's reported",
        `
rows = [{"level": "a", "coached": 1, "score": 5}, {"level": "a", "coached": 0, "score": 3}, {"level": "b", "coached": 1, "score": 99}, {"level": "b", "coached": 1, "score": 99}]
expect_equal(by_level(rows)["b"]["effect"], None)
expect_close(adjusted(rows), 2.0)
expect_close(covered(rows), 0.5)
`,
      ],
      [
        "When nothing can be compared, it says so",
        `
try:
    adjusted([{"level": "a", "coached": 1, "score": 5}]); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
      [
        "The same seed gives the same range, and other seeds nearly so",
        `
expect_equal(interval(ROWS, 100, seed=4), interval(ROWS, 100, seed=4))
check(interval(ROWS, 100, seed=4) != interval(ROWS, 100, seed=5), "another seed draws other rows")
`,
      ],
      [
        "Unlucky draws don't crash the range",
        `
few = [{"level": "a", "coached": 1, "score": 5}, {"level": "a", "coached": 0, "score": 3}, {"level": "a", "coached": 0, "score": 4}]
low, high = interval(few, 200, seed=1)
check(0.9 <= low <= high <= 2.1, "between the possible effects", None, (low, high))
`,
      ],
      [
        "What an unmeasured cause could explain",
        `
expect_close([hidden_bias(5, 0.3, 8), hidden_bias(5, 0.5, 10), hidden_bias(5, -0.2, 10)], [2.6, 0, 7])
`,
      ],
    ],
    hints: [
      "Write one helper that takes some rows and returns the difference, or None when one kind is missing. `raw`, `by_level` and everything else use it.",
      "Weight by the whole level (`n`), not by how many were coached.",
      "`rng.choices(rows, k=len(rows))` draws with replacement. Skip draws where `adjusted` raises.",
    ],
    mistakes: [
      "Averaging the level effects without weights.",
      "Treating a level with no comparison as an effect of 0.",
      "Saying “caused” without naming what wasn't measured.",
    ],
    ask: [
      [
        "level, effect, group",
        "Group the rows by level, then compare coached with uncoached inside each.",
      ],
      [
        "weight, adjusted, average",
        "Each level counts by how many students it has in all. Levels without a comparison are left out.",
      ],
      [
        "bootstrap, interval, resample, seed",
        "Draw as many rows as there are, with replacement, compute `adjusted`, repeat, sort, and take the two percentiles.",
      ],
      [
        "hidden, bias, motivation",
        "`gap × link` marks could come from the hidden cause. Take them off the effect.",
      ],
    ],
    plan: [
      "Reproduce the board's number, so we agree on the start.",
      "Compare inside each level.",
      "Join the levels by their size and report who's left out.",
      "Resample for a range.",
      "Ask how strong a hidden cause would have to be.",
    ],
    changes: [
      {
        title: "Compare inside each level",
        within: "by_level",
        replaces: ["return {}"],
        code: `
    levels = {}
    for row in rows:
        levels.setdefault(row["level"], {0: [], 1: []})[row["coached"]].append(row["score"])
    return {
        level: {
            "effect": mean(g[1]) - mean(g[0]) if g[0] and g[1] else None,
            "n": len(g[0]) + len(g[1]),
            "coached": len(g[1]) / (len(g[0]) + len(g[1])),
        }
        for level, g in levels.items()
    }
`,
        note: "Splits the students by level and compares coached with uncoached in each.",
      },
      {
        title: "Join the levels",
        within: "adjusted",
        replaces: ["return raw(rows)"],
        code: `
    return mean(entry["effect"] or 0 for entry in by_level(rows).values())
`,
        note: "Averages the effects of all levels.",
        flaw: "It gives a level of 10 students the same say as one of 90, and counts a level with nobody to compare as “no effect”, which pulls the answer towards zero.",
      },
    ],
    defend: [
      [
        "A board member says: “You changed the numbers until you liked them.” What do you answer?",
        [
          [
            "Same data; we compare similar students",
            "same data",
            "like with like",
            "similar",
            "same level",
            "nothing changed",
          ],
          [
            "The first number compared different students",
            "weak student*",
            "who comes",
            "different students",
            "chose",
            "strong",
            "not the coaching",
          ],
        ],
        "It's the same data, and I'd show both numbers. The first one compares mostly weak students with mostly strong ones, so it shows who comes to coaching. The second compares students of the same level, and every level gains.",
      ],
      [
        "How large would hidden motivation have to be to cancel the effect? Is that believable?",
        [
          [
            "gap × link must reach about 5 marks",
            "5 marks",
            "five",
            "gap",
            "times",
            "equal to the effect",
            "reach",
          ],
          [
            "Judge whether that's realistic",
            "realistic",
            "believable",
            "unlikely",
            "plausible",
            "large",
            "possible",
            "compare*",
            "as strong as",
          ],
        ],
        "The gap times its link to marks must reach about 5 marks. If motivation is worth 8 marks a unit, coached students would have to be 0.6 units more motivated. That's large but not impossible, so I'd say it openly.",
      ],
      [
        "What would give the board real proof next term?",
        [
          [
            "Choose at random who gets a place",
            "random",
            "lottery",
            "experiment",
            "draw lots",
            "assign*",
          ],
          [
            "Fairly: when there are more applicants than places, or later for the rest",
            "applicants",
            "more students than",
            "later",
            "waiting list",
            "fair",
            "everyone",
            "next term",
            "places",
          ],
        ],
        "A lottery. When more students apply than there are places, draw lots, and offer the coaching to the others next term, so it's fair. Then the two groups differ only by chance, motivation included.",
      ],
    ],
  }),
];
