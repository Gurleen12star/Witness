import { formula, h, list, p, warn } from "../../ai/kit.js";
import { a, cap, family } from "./kit.js";

/** ML Engineer and MLOps families. */
export const modelFamilies = [
  /* ------------------------------------------------------------------ features from the past */
  ...family(
    {
      id: "past-only",
      role: "ml_engineer",
      difficulty: "medium",
      minutes: 65,
      skills: ["feature engineering", "data leakage", "time", "pandas-free Python"],
      firms: "kheti hostel pedal atithi dawai yatri saathi",
    },
    (f) => ({
      title: `Features for a ${cap(f.who)} That Don't See the Future`,
      hook: `In testing, the model of ${f.co} was 94% right. In real life, 61%. It had read tomorrow's newspaper.`,
      story: [
        `**${f.co}** ${f.does}. A model should say, when a ${f.who} makes a new one of the ${f.items}, whether it will go wrong.`,
        `One feature was “share of this ${f.who}'s ${f.items} that went wrong”. It was worked out over **all** rows, the later ones included. In real life, nobody has later rows.`,
        "You write `features.py`: numbers about a person as they were known at that moment, and a split that keeps the future out of the training.",
      ],
      goals: [
        "The score in testing is the score in real life.",
        "The same code makes the features for training and live.",
      ],
      must: [
        `Rows are \`{"id", "who", "day", "amount", "known", "bad"}\`. \`day\` and \`known\` are day numbers: when it happened, and when we **learned** whether it went wrong. \`bad\` is 0 or 1.`,
        '`features(row, history)` returns `{"count", "bad_rate", "avg_amount", "days_since"}` for this `who`, from rows of `history` with a `day` before this one\'s.',
        "`bad_rate` uses only rows whose `known` is also before this row's `day`, and is smoothed: `(bad + 1) / (n + 5)`.",
        "`avg_amount` is 0.0 and `days_since` is -1 without earlier rows. The row itself never counts.",
        "`split(rows, day, gap=0)` returns `(train, test)`: train holds rows with `known` before `day`, test rows with a `day` of at least `day + gap`. Both in the order of `day`, then `id`.",
      ],
      theory: [
        h("The question to ask of each feature"),
        p(
          "“Would I have known this number at that moment?” If not, it's a **leak**. The model learns from it, shines in testing and fails on the first real day.",
        ),
        h("Two dates, not one"),
        p(
          `${cap(a(f.item))} happens on day 10. Whether it went wrong, you learn on day 40. On day 20, you know that it happened, but not how it ended. So you need both dates.`,
        ),
        h("Small numbers"),
        formula("rate = \\frac{bad + 1}{n + 5}"),
        p(
          "Someone with one row that went wrong isn't a 100% risk. Adding a few pretend rows pulls small counts towards the usual rate, here 20%.",
        ),
        warn(
          "Never split such data at random. Then the model trains on March and is tested on February.",
        ),
      ],
      client: [
        [
          "How long until you know",
          "how long, know, learn, days, late",
          `About ${f.n * 5} days. Sometimes we never find out.`,
        ],
        [
          "When the model is asked",
          "when, asked, moment, live",
          `The second a ${f.who} presses the button. It has 50 milliseconds.`,
        ],
        [
          "New people",
          "new, first time, no history",
          "A third of them are new. For those, just use the usual rate.",
        ],
      ],
      data: [
        [
          "data/rows.csv",
          `${cap(f.items)} with both dates.`,
          {
            day: "When it happened.",
            known: "When we learned how it ended.",
            bad: "1 if it went wrong.",
          },
          [
            ["id", "who", "day", "amount", "known", "bad"],
            ["1", "asha", "10", "200", "40", "1"],
            ["2", "asha", "20", "300", "25", "0"],
          ],
        ],
      ],
      look: ["Rows with a small `day` and a large `known`.", "How often the same person returns."],
      ignore: ["The names. Only whether two are the same matters."],
      traps: [
        "Two rows on the same day: neither is before the other.",
        "Live, `history` holds the whole past, also other people.",
      ],
      examples: [
        [
          "Day 20, one earlier row: bad, known on day 40",
          "count 1, bad_rate 0.2",
          "It counts as happened. How it ended isn't known yet, so the rate is (0 + 1) / (0 + 5).",
        ],
        [
          "A new person",
          '{"count": 0, "bad_rate": 0.2, "avg_amount": 0.0, "days_since": -1}',
          "Nothing is known, and the numbers say so.",
        ],
      ],
      bad: [
        "bad_rate 1.0 for a row that is bad itself",
        "The row was counted in its own average. The model only has to copy the answer.",
      ],
      play: [
        [
          "Average over all rows",
          "How good is the model?",
          [
            ["In testing", "94% right", 0, 1],
            ["First week live", "61% right", 0, 1, true],
          ],
          "The feature held the answer. Live, there's no answer yet.",
        ],
        [
          "Only what was known",
          "How good is the model?",
          [
            ["In testing", "66% right", 0, 1],
            ["First week live", "65% right", 0, 1],
          ],
          "A lower number, and a true one.",
        ],
      ],
      needs: [
        ["The rows with both dates", ["data"], "", "When it happened, and when it was known."],
        ["A rule about time", ["check"], "before, past, known, time", "Only what was known then."],
        ["The feature function", ["app", "tool"], "feature", "One for training and live."],
        [
          "A split by time",
          ["app", "check"],
          "split, train, test",
          "The test lies after the training.",
        ],
        ["The model", ["model"], "", "It learns from the past."],
      ],
      board: [
        [
          "data:Rows with both dates",
          "check:Known before that day?",
          "app:Feature function",
          "app:Split by time",
          "model:Model",
        ],
      ],
      files: {
        "main.py": `
"""Features for each row, and a split. Press Run."""
import csv

from features import features, split

ROWS = [
    {"id": int(r["id"]), "who": r["who"], "day": int(r["day"]), "amount": float(r["amount"]), "known": int(r["known"]), "bad": int(r["bad"])}
    for r in csv.DictReader(open("data/rows.csv", encoding="utf-8"))
]

if __name__ == "__main__":
    for row in ROWS:
        print(row["id"], row["who"], "day", row["day"], features(row, ROWS))
    train, test = split(ROWS, day=40, gap=5)
    print("train", [r["id"] for r in train], "test", [r["id"] for r in test])
`,
        "features.py": `
"""What was known about a person at that moment."""


def features(row, history):
    # Your turn: only rows of the same person, only what was known before this day.
    mine = [other for other in history if other["who"] == row["who"]]
    return {
        "count": len(mine),
        "bad_rate": sum(other["bad"] for other in mine) / max(1, len(mine)),
        "avg_amount": 0.0,
        "days_since": -1,
    }


def split(rows, day, gap=0):
    half = len(rows) // 2
    return rows[:half], rows[half:]
`,
        "data/rows.csv": `
id,who,day,amount,known,bad
1,asha,10,200,${10 + f.n * 5},1
2,ravi,12,100,18,0
3,asha,20,300,25,0
4,meena,30,150,36,0
5,ravi,44,900,60,1
6,asha,50,250,58,0
7,asha,50,80,70,1
`,
      },
      solution: {
        "features.py": `
"""What was known about a person at that moment."""


def features(row, history):
    past = [other for other in history if other["who"] == row["who"] and other["day"] < row["day"]]
    ended = [other for other in past if other["known"] < row["day"]]
    return {
        "count": len(past),
        "bad_rate": (sum(other["bad"] for other in ended) + 1) / (len(ended) + 5),
        "avg_amount": sum(other["amount"] for other in past) / len(past) if past else 0.0,
        "days_since": row["day"] - max(other["day"] for other in past) if past else -1,
    }


def split(rows, day, gap=0):
    ordered = sorted(rows, key=lambda row: (row["day"], row["id"]))
    train = [row for row in ordered if row["known"] < day]
    test = [row for row in ordered if row["day"] >= day + gap]
    return train, test
`,
      },
      visible: [
        [
          "Only earlier rows count, never the row itself",
          `
from features import features
row = lambda day, amount=100, known=0, bad=0, who="a", id=0: dict(id=id, who=who, day=day, amount=amount, known=known, bad=bad)
now = row(20, bad=1, known=21)
got = features(now, [row(5, 100, 6), row(9, 300, 10), now, row(30), row(6, who="b")])
expect_equal((got["count"], got["avg_amount"], got["days_since"]), (2, 200.0, 11))
`,
        ],
        [
          "An ending that isn't known yet stays unknown",
          `
from features import features
row = lambda day, known, bad: dict(id=0, who="a", day=day, amount=1, known=known, bad=bad)
expect_close(features(row(20, 99, 0), [row(10, 40, 1)])["bad_rate"], 0.2)
expect_close(features(row(50, 99, 0), [row(10, 40, 1)])["bad_rate"], 2 / 6)
`,
        ],
        [
          "Someone new",
          `
from features import features
expect_equal(features(dict(id=1, who="new", day=5, amount=1, known=6, bad=0), []), {"count": 0, "bad_rate": 0.2, "avg_amount": 0.0, "days_since": -1})
`,
        ],
      ],
      hidden: [
        [
          "The same day isn't earlier",
          `
from features import features
row = lambda id: dict(id=id, who="a", day=5, amount=9, known=4, bad=1)
expect_equal(features(row(1), [row(1), row(2)])["count"], 0)
`,
        ],
        [
          "Known on that very day is too late",
          `
from features import features
row = lambda day, known, bad: dict(id=0, who="a", day=day, amount=1, known=known, bad=bad)
expect_close(features(row(20, 99, 0), [row(10, 20, 1)])["bad_rate"], 0.2)
`,
        ],
        [
          "The split keeps the future out",
          `
from features import split
rows = [dict(id=i, who="a", day=d, amount=1, known=k, bad=0) for i, d, k in ((4, 30, 31), (1, 10, 50), (2, 12, 15), (3, 25, 26), (5, 25, 40))]
train, test = split(rows, day=25)
expect_equal(([r["id"] for r in train], [r["id"] for r in test]), ([2], [3, 5, 4]))
`,
        ],
        [
          "A gap leaves rows out",
          `
from features import split
rows = [dict(id=i, who="a", day=i, amount=1, known=i, bad=0) for i in range(10)]
train, test = split(rows, day=5, gap=2)
expect_equal((len(train), [r["id"] for r in test]), (5, [7, 8, 9]))
`,
        ],
        [
          "Making features changes nothing",
          `
from features import features
import copy
rows = [dict(id=i, who="a", day=i, amount=i, known=i, bad=0) for i in range(5)]
before = copy.deepcopy(rows)
[features(r, rows) for r in rows]
expect_equal(rows, before)
`,
        ],
      ],
      hints: [
        "Make two lists: what had happened, and what of that had ended.",
        "Use strictly smaller, for the day and for the known date.",
        "`count`, `avg_amount` and `days_since` use the first list, `bad_rate` the second.",
      ],
      mistakes: [
        "Counting the row in its own average.",
        "Using an ending that wasn't known yet.",
        "Splitting by the number of rows and not by time.",
      ],
      ask: [
        [
          "leak, known, ending",
          "Ask for each number: on that day, could I have known it? The ending is known only after `known`.",
        ],
        [
          "split, train",
          "Train on what had **ended** before the day. A row that happened earlier but ended later would leak.",
        ],
      ],
      plan: [
        "Pick the person's earlier rows.",
        "Of those, pick the ones that had ended.",
        "Work out the four numbers, with a smooth rate.",
        "Split by time, with a gap.",
      ],
      changes: [
        {
          title: "Look only at earlier rows",
          within: "features",
          replaces: ['mine = [other for other in history if other["who"] == row["who"]]'],
          code: `
    mine = [other for other in history if other["who"] == row["who"] and other["day"] < row["day"]]
`,
          note: "Leaves out the row itself and everything after it.",
          flaw: "Better, but `bad_rate` still uses endings that weren't known on that day. Look at `known` as well.",
        },
        {
          title: "Split by time",
          within: "split",
          replaces: ["half = len(rows) // 2", "return rows[:half], rows[half:]"],
          code: `
    ordered = sorted(rows, key=lambda row: (row["day"], row["id"]))
    train = [row for row in ordered if row["known"] < day]
    test = [row for row in ordered if row["day"] >= day + gap]
    return train, test
`,
          note: "Trains on what had ended before the day, and tests on what came after.",
        },
      ],
      defend: [
        [
          "How do you find a leak that nobody told you about?",
          [
            ["A score that's too good", "too good", "suspicious", "94", "very high", "surpris*"],
            [
              "Look at which feature carries it",
              "importance",
              "which feature",
              "one feature",
              "remove",
              "strongest",
            ],
            ["Ask when each number is known", "when", "known", "moment", "at the time"],
          ],
          "A score that's too good is the first sign. Then I look at which feature carries it, and ask when exactly that number is known. If removing one feature drops the score sharply, I check how it was made.",
        ],
        [
          "Your honest score is lower than the old one. How do you explain it to the boss?",
          [
            [
              "The old one was never true",
              "never",
              "not true",
              "wrong",
              "false",
              "cheated",
              "leak*",
              "saw the answer",
            ],
            [
              "The new one is what will happen live",
              "live",
              "real life",
              "production",
              "really",
              "first week",
            ],
          ],
          "The old number was never true: the model had seen the answers while it was tested. The new number is what we'll really get in the first week. Now we can improve it and trust that the improvement is real.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ the right threshold */
  ...family(
    {
      id: "cut-off",
      role: "ml_engineer",
      difficulty: "easy",
      minutes: 50,
      skills: ["thresholds", "cost of errors", "precision and recall", "capacity"],
      firms: "sabzi track surya kaam dhaaga gullak tiffin",
    },
    (f) => ({
      title: `Where to Draw the Line for ${cap(f.items)}`,
      hook: `The model at ${f.co} gives each of the ${f.items} a risk from 0 to 1. Someone wrote \`if risk > 0.5\`. What does that cost?`,
      story: [
        `**${f.co}** ${f.does}. A model says how likely one of the ${f.items} is to go wrong, and people check the risky ones by hand.`,
        `The line stands at 0.5, since that's what the example code had. Checking one costs ₹${f.n * 5}. Missing a bad one costs ₹${f.n * 100}.`,
        "You write `line.py`: count what each line would cost, pick the cheapest, and respect that people can only check so many a day.",
      ],
      goals: [
        "The line follows from money and not from a habit.",
        "The team never gets more than it can check.",
      ],
      must: [
        '`counts(rows, line)` takes `(risk, bad)` pairs. A row is checked if `risk >= line`. It returns `{"caught", "wasted", "missed", "fine"}`.',
        "`cost(rows, line, check, miss)` is `check` for each checked row plus `miss` for each missed bad one.",
        "`best_line(rows, check, miss, capacity=None)` tries every risk that occurs, and 1.01 for “check nothing”. It returns the cheapest line. If two cost the same, the **higher** one, which means less work.",
        "With `capacity`, lines that would check more rows than that are left out.",
        "`report(rows, line)` returns `(precision, recall)`, rounded to 2 places: the share of checked ones that were bad, and the share of bad ones that were checked. `0.0` where nothing can be divided.",
      ],
      theory: [
        h("A risk isn't a decision"),
        p(
          "The model says 0.3. Whether that's worth a look depends on what a look costs, and on what happens if you don't look. The model knows neither.",
        ),
        h("Two mistakes with two prices"),
        list([
          `**Wasted**: checked, and it was fine. That cost ₹${f.n * 5}.`,
          `**Missed**: not checked, and it went wrong. That cost ₹${f.n * 100}.`,
        ]),
        p(
          "If a miss costs twenty times as much as a check, it's worth checking even when only one in twenty is bad. So the line lies near 0.05 and not at 0.5.",
        ),
        formula("line \\approx \\frac{check}{miss}"),
        p(
          "This rule holds if the risks are honest, so that of all rows with 0.05, one in twenty really is bad. Counting on real rows works even when they aren't.",
        ),
        warn(
          "Accuracy hides this. If 2% are bad, “all fine” is 98% accurate, and misses every single one.",
        ),
      ],
      client: [
        [
          "What a check costs",
          "check, cost, minutes, price",
          `Ten minutes of somebody's time. We say ₹${f.n * 5}.`,
        ],
        [
          "What a miss costs",
          "miss, wrong, happens, price",
          `About ₹${f.n * 100}, and an angry ${f.who}.`,
        ],
        [
          "How many you can check",
          "how many, capacity, people, day",
          "Two people, so about forty a day. Not one more.",
        ],
      ],
      data: [
        [
          "data/scored.csv",
          `${cap(f.items)} from last month, with the model's risk and how they ended.`,
          { risk: "What the model said.", bad: "1 if it went wrong." },
          [
            ["risk", "bad"],
            ["0.91", "1"],
            ["0.42", "0"],
            ["0.08", "1"],
          ],
        ],
      ],
      look: ["How many bad ones have a risk below 0.5.", "How many share the same risk."],
      ignore: ["How the model works inside."],
      traps: [
        "Rows with exactly the same risk are all checked, or none is.",
        "Checking nothing at all is a choice as well.",
      ],
      examples: [
        [
          "Risks 0.9 (bad), 0.4 (fine), 0.2 (bad), line 0.5",
          "1 caught, 0 wasted, 1 missed, 1 fine",
          "It looks careful, and lets half of the bad ones through.",
        ],
        [
          `check ₹${f.n * 5}, miss ₹${f.n * 100}`,
          "best line 0.2",
          `One wasted check for ₹${f.n * 5} saves ₹${f.n * 100}.`,
        ],
      ],
      bad: [
        "“The model is 97% accurate at 0.5, so 0.5 is right.”",
        "Accuracy treats both mistakes alike. The bill doesn't.",
      ],
      play: [
        [
          "The line at 0.5",
          "What did last month cost?",
          [
            ["Checked", `12, for ₹${12 * f.n * 5}`, 0, 1],
            ["Missed", `9, for ₹${9 * f.n * 100}`, 0, 1, true],
          ],
          "Few checks, and expensive misses.",
        ],
        [
          "The line at 0.1",
          "What did last month cost?",
          [
            ["Checked", `38, for ₹${38 * f.n * 5}`, 0, 1],
            ["Missed", `1, for ₹${f.n * 100}`, 0, 1],
          ],
          "Three times as many checks, and a fraction of the bill.",
        ],
      ],
      needs: [
        ["The model's risks", ["model", "data"], "", "From 0 to 1."],
        [
          "The two prices",
          ["data", "note", "check"],
          "cost, price, check, miss",
          "They decide where the line goes.",
        ],
        ["Counting each line", ["app", "tool"], "count, try, line", "On real rows."],
        [
          "The most people can check",
          ["check"],
          "capacity, forty, most, limit",
          "Or the pile grows.",
        ],
        ["The people who check", ["human"], "", "They look at what's above the line."],
      ],
      board: [
        [
          "model:Risk for each row",
          "app:Count the cost of each line",
          "check:At most forty a day",
          "human:People check",
        ],
        ["note:Price of a check and of a miss"],
      ],
      arrows: [["Price of a check and of a miss", "Count the cost of each line"]],
      files: {
        "main.py": `
"""What does each line cost? Press Run."""
import csv

from line import best_line, cost, counts, report

ROWS = [(float(r["risk"]), int(r["bad"])) for r in csv.DictReader(open("data/scored.csv", encoding="utf-8"))]
CHECK, MISS = ${f.n * 5}, ${f.n * 100}

if __name__ == "__main__":
    for line in (0.5, 0.2, 0.05, best_line(ROWS, CHECK, MISS), best_line(ROWS, CHECK, MISS, capacity=4)):
        print(line, counts(ROWS, line), "costs", cost(ROWS, line, CHECK, MISS), report(ROWS, line))
`,
        "line.py": `
"""Where to draw the line."""


def counts(rows, line):
    # Your turn: caught, wasted, missed, fine.
    return {"caught": 0, "wasted": 0, "missed": 0, "fine": 0}


def cost(rows, line, check, miss):
    return 0


def best_line(rows, check, miss, capacity=None):
    return 0.5


def report(rows, line):
    return 0.0, 0.0
`,
        "data/scored.csv": `
risk,bad
0.91,1
0.77,1
0.64,0
0.42,0
0.33,1
0.2,0
0.2,1
0.12,0
0.08,1
0.05,0
0.03,0
0.01,0
`,
      },
      solution: {
        "line.py": `
"""Where to draw the line."""


def counts(rows, line):
    out = {"caught": 0, "wasted": 0, "missed": 0, "fine": 0}
    for risk, bad in rows:
        if risk >= line:
            out["caught" if bad else "wasted"] += 1
        else:
            out["missed" if bad else "fine"] += 1
    return out


def cost(rows, line, check, miss):
    seen = counts(rows, line)
    return check * (seen["caught"] + seen["wasted"]) + miss * seen["missed"]


def best_line(rows, check, miss, capacity=None):
    lines = {risk for risk, _ in rows} | {1.01}
    if capacity is not None:
        lines = {line for line in lines if sum(risk >= line for risk, _ in rows) <= capacity}
    return min(lines, key=lambda line: (cost(rows, line, check, miss), -line))


def report(rows, line):
    seen = counts(rows, line)
    checked = seen["caught"] + seen["wasted"]
    bad = seen["caught"] + seen["missed"]
    precision = seen["caught"] / checked if checked else 0.0
    recall = seen["caught"] / bad if bad else 0.0
    return round(precision, 2), round(recall, 2)
`,
      },
      visible: [
        [
          "Every row lands in one of four places",
          `
from line import counts
expect_equal(counts([(0.9, 1), (0.6, 0), (0.5, 1), (0.4, 0), (0.2, 1)], 0.5), {"caught": 2, "wasted": 1, "missed": 1, "fine": 1})
`,
        ],
        [
          "What a line costs",
          `
from line import cost
rows = [(0.9, 1), (0.4, 0), (0.2, 1)]
expect_equal([cost(rows, line, ${f.n * 5}, ${f.n * 100}) for line in (0.5, 0.2, 1.01)], [${f.n * 105}, ${f.n * 15}, ${f.n * 200}])
`,
        ],
        [
          "The cheapest line follows the prices",
          `
from line import best_line
rows = [(0.9, 1), (0.4, 0), (0.2, 1)]
expect_equal(best_line(rows, ${f.n * 5}, ${f.n * 100}), 0.2)
expect_equal(best_line(rows, 100, 90), 1.01)
`,
        ],
      ],
      hidden: [
        [
          "People can only check so many",
          `
from line import best_line
rows = [(0.9, 1), (0.8, 1), (0.8, 0), (0.1, 1)]
expect_equal(best_line(rows, 1, 100, capacity=2), 0.9)
expect_equal(best_line(rows, 1, 100, capacity=0), 1.01)
expect_equal(best_line(rows, 1, 100, capacity=99), 0.1)
`,
        ],
        [
          "At the same cost, less work wins",
          `
from line import best_line
expect_equal(best_line([(0.9, 1), (0.5, 1)], 10, 10), 1.01)
expect_equal(best_line([(0.9, 1), (0.5, 0), (0.3, 1)], 10, 20), 0.9)
`,
        ],
        [
          "Precision and recall, also with nothing to divide",
          `
from line import report
rows = [(0.9, 1), (0.8, 0), (0.7, 0), (0.1, 1)]
expect_equal(report(rows, 0.5), (0.33, 0.5))
expect_equal(report(rows, 2), (0.0, 0.0))
expect_equal(report([(0.9, 0)], 0.5), (0.0, 0.0))
`,
        ],
        [
          "No rows at all",
          `
from line import best_line, counts
expect_equal(best_line([], 1, 1), 1.01)
expect_equal(counts([], 0.5), {"caught": 0, "wasted": 0, "missed": 0, "fine": 0})
`,
        ],
      ],
      hints: [
        "Two questions for each row: is it checked, and was it bad? That gives the four places.",
        "The only lines worth trying are the risks that occur, and one above all of them.",
        "Use `min` with a key of two parts: the cost, then minus the line, so the higher one wins a tie.",
      ],
      mistakes: [
        "Using > where the brief says at least.",
        "Forgetting that checking nothing is allowed.",
        "Dividing by zero when nothing is checked.",
      ],
      ask: [
        [
          "tie, same cost",
          "The higher line means less work. Sort by cost first, then by minus the line.",
        ],
        [
          "capacity, many",
          "Count how many rows a line would check, and leave out lines with more than the capacity.",
        ],
      ],
      plan: [
        "Count the four cases.",
        "Turn them into money.",
        "Try each line that makes a difference.",
        "Leave out lines with too much work.",
      ],
      changes: [
        {
          title: "Find the cheapest line",
          within: "best_line",
          replaces: ["return 0.5"],
          code: `
    lines = [step / 10 for step in range(11)]
    return min(lines, key=lambda line: cost(rows, line, check, miss))
`,
          note: "Tries eleven lines from 0 to 1.",
          flaw: "The best line may lie between two steps, ties go to the lower line, and the capacity is ignored. Try the risks that really occur.",
        },
        {
          title: "Count the four cases",
          within: "counts",
          replaces: [
            "# Your turn: caught, wasted, missed, fine.",
            'return {"caught": 0, "wasted": 0, "missed": 0, "fine": 0}',
          ],
          code: `
    out = {"caught": 0, "wasted": 0, "missed": 0, "fine": 0}
    for risk, bad in rows:
        if risk >= line:
            out["caught" if bad else "wasted"] += 1
        else:
            out["missed" if bad else "fine"] += 1
    return out
`,
          note: "Sorts every row into one of four places.",
        },
      ],
      defend: [
        [
          "Why is 0.5 almost never the right line?",
          [
            [
              "The two mistakes cost different amounts",
              "cost*",
              "price",
              "expensive",
              "differ*",
              "more than",
            ],
            ["0.5 treats them alike", "alike", "same", "equal*"],
          ],
          "0.5 treats both mistakes as equal. Here a miss costs twenty times as much as a check, so it pays to look even at small risks. The line has to follow from the prices.",
        ],
        [
          "You drew the line on last month's rows. What can go wrong next month?",
          [
            ["The rows change", "change", "different", "season", "drift", "new"],
            [
              "It was fitted to these rows, so test it on others",
              "other rows",
              "test",
              "unseen",
              "fitted",
              "overfit*",
              "holdout",
              "separate",
            ],
            [
              "Watch cost and workload",
              "watch",
              "monitor",
              "check again",
              "each week",
              "redo",
              "track",
            ],
          ],
          "The line fits last month's rows, so I'd test it on other rows before trusting the number. Next month may be different, for example in a festival season. So I'd watch the cost and the number of checks each week, and draw the line again when they move.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ circuit breaker */
  ...family(
    {
      id: "plan-b",
      role: "mlops_engineer",
      difficulty: "hard",
      minutes: 65,
      skills: ["retries", "circuit breaker", "fallbacks", "reliability"],
      firms: "arogya chitra jal dak surtaal khabar bijli",
    },
    (f) => ({
      title: `When the ${cap(f.item)} Model Is Down, What Then?`,
      hook: `The model of ${f.co} was slow for four minutes. The whole app was down for two hours. Build the part that would have prevented it.`,
      story: [
        `**${f.co}** ${f.does}. A model server ranks the ${f.items}. On Friday it got slow. Every app server tried again, three times, at once.`,
        "The model server, which could have recovered, drowned in repeats. Meanwhile, each page waited thirty seconds and then broke.",
        "You write `steady.py`: try again with patience, stop asking when it's pointless, and always have an answer.",
      ],
      goals: ["A page never waits for a dead server.", "A struggling server gets room to recover."],
      must: [
        "`waits(tries, base=0.1, most=2.0)` lists the pauses between tries: `base`, then double each time, never more than `most`. For `tries` tries there are `tries - 1` pauses.",
        "`retry(call, tries, sleep, base=0.1)` calls until it works. It tries again only for `TimeoutError` and `ConnectionError`. Any other error goes straight through, and so does the last one.",
        "`Breaker(limit, cool, now)`: after `limit` failures **in a row** it's `open`. `cool` seconds later it's `half`: one call may try. If that works it's `closed`, else `open` for another `cool` seconds. `state()` returns the word.",
        "`Breaker.allow()` says whether a call may go out. In `half`, only the first caller gets True until `record(ok)` was called.",
        '`rank(call, breaker, fallback, sleep)` returns `(answer, "model" or "fallback")`: asks if allowed, with `retry` and 2 tries, and records the result once. When it isn\'t allowed or it fails, `fallback()` answers.',
      ],
      theory: [
        h("Trying again, politely"),
        p(
          "A lost packet is gone in a moment, so a second try often works. If a thousand apps try again at the same instant, it's an attack. So wait a little, then longer, and give up soon.",
        ),
        h("The fuse"),
        p(
          "When a cable is overloaded, a fuse cuts it off before the house burns. A **circuit breaker** does it with requests: after some failures in a row, nobody asks any more. After a while one single request looks whether it works again.",
        ),
        list([
          "**closed**: all is well, everyone may ask.",
          "**open**: nobody asks. The answer comes from plan B at once.",
          "**half**: one may try.",
        ]),
        h("Plan B"),
        p(
          `A list of popular ${f.items} is worse than the model's ranking, and much better than an error page.`,
        ),
        warn(
          "Never repeat a request that was wrong in itself, such as a ValueError. It will be just as wrong the second time.",
        ),
      ],
      client: [
        [
          "What people should see",
          "see, show, page, fallback, plan b",
          `The popular ${f.items}, please. Most won't even notice.`,
        ],
        ["How long people wait", "how long, wait, slow, seconds", "After a second they leave."],
        [
          "How often it happens",
          "often, happen, down, outage",
          "Twice a month for a few minutes. It's always a Friday.",
        ],
      ],
      data: [
        [
          "data/friday.csv",
          "Friday evening, second by second.",
          { second: "Since 18:00.", ok: "1 if the model answered." },
          [
            ["second", "ok"],
            ["0", "1"],
            ["1", "0"],
            ["2", "0"],
            ["3", "0"],
          ],
        ],
      ],
      look: ["How long the model was really down.", "How many requests hit it during that time."],
      ignore: ["Why the model got slow. That's another team's question."],
      traps: [
        "A success in between sets the count back to 0.",
        "In the half state, ten requests at once must not all go out.",
      ],
      examples: [
        ["waits(5, base=0.1, most=0.5)", "[0.1, 0.2, 0.4, 0.5]", "Doubling, with a ceiling."],
        [
          "3 failures in a row, limit 3",
          'state() is "open", allow() is False',
          "From now on plan B answers in a millisecond.",
        ],
      ],
      bad: [
        "for attempt in range(10): call()",
        "Ten times the load on a server that's already struggling, and a page that waits for all ten.",
      ],
      play: [
        [
          "Friday without a fuse",
          "Open the page",
          [
            ["Try 1", "10 s, nothing", 0, 10000, true],
            ["Try 2", "10 s, nothing", 0, 10000, true],
            ["Page", "error", 0, 1, true],
          ],
          "Twenty seconds for an error page, and the server got two more requests.",
        ],
        [
          "Friday with one",
          "Open the page",
          [
            ["Breaker", "open, don't ask", 0, 1],
            ["Plan B", `popular ${f.items}`, 0, 4],
          ],
          "Nobody waits, and the server gets a rest.",
        ],
      ],
      needs: [
        ["The app that asks", ["user", "app"], "app, page, asks", "It must not wait."],
        [
          "A patient retry",
          ["app", "tool"],
          "retry, try again, wait, pause",
          "Twice, with a pause.",
        ],
        [
          "The breaker",
          ["check"],
          "breaker, fuse, open, stop",
          "It knows when asking is pointless.",
        ],
        ["The model", ["model"], "", "It gets room to recover."],
        ["Plan B", ["data", "app"], "popular, plan b, fallback", "Always ready."],
      ],
      board: [
        [
          "app:Page asks for a ranking",
          "check:Breaker: may we ask?",
          "app:Try again, with a pause",
          "model:Ranking model",
        ],
        ["data:Plan B: popular ones"],
      ],
      arrows: [["Breaker: may we ask?", "Plan B: popular ones", "no"]],
      files: {
        "main.py": `
"""Friday evening again, with your breaker. Press Run."""
import csv

from steady import Breaker, rank

SECONDS = [(int(r["second"]), int(r["ok"])) for r in csv.DictReader(open("data/friday.csv", encoding="utf-8"))]

if __name__ == "__main__":
    clock, asked = [0], [0]
    breaker = Breaker(limit=2, cool=3, now=lambda: clock[0])
    for second, ok in SECONDS:
        clock[0] = second

        def call():
            asked[0] += 1
            if not ok:
                raise TimeoutError("too slow")
            return ["best first"]

        print(second, breaker.state(), rank(call, breaker, lambda: ["popular"], sleep=lambda s: None))
    print("requests to the model:", asked[0])
`,
        "steady.py": `
"""Asks a model without falling over with it."""


def waits(tries, base=0.1, most=2.0):
    # Your turn: double each time, up to a ceiling.
    return []


def retry(call, tries, sleep, base=0.1):
    return call()


class Breaker:
    def __init__(self, limit, cool, now):
        self.limit = limit
        self.cool = cool
        self.now = now

    def state(self):
        return "closed"

    def allow(self):
        return True

    def record(self, ok):
        pass


def rank(call, breaker, fallback, sleep):
    return call(), "model"
`,
        "data/friday.csv": `
second,ok
0,1
1,0
2,0
3,0
4,0
5,0
6,0
7,1
8,1
9,1
`,
      },
      solution: {
        "steady.py": `
"""Asks a model without falling over with it."""


def waits(tries, base=0.1, most=2.0):
    return [min(most, base * 2**i) for i in range(max(0, tries - 1))]


def retry(call, tries, sleep, base=0.1):
    for pause in [*waits(tries, base), None]:
        try:
            return call()
        except (TimeoutError, ConnectionError):
            if pause is None:
                raise
            sleep(pause)


class Breaker:
    def __init__(self, limit, cool, now):
        self.limit = limit
        self.cool = cool
        self.now = now
        self.failures = 0
        self.opened = None
        self.trying = False

    def state(self):
        if self.opened is None:
            return "closed"
        return "half" if self.now() - self.opened >= self.cool else "open"

    def allow(self):
        state = self.state()
        if state == "half":
            if self.trying:
                return False
            self.trying = True
            return True
        return state == "closed"

    def record(self, ok):
        self.trying = False
        if ok:
            self.failures = 0
            self.opened = None
            return
        self.failures += 1
        if self.opened is not None or self.failures >= self.limit:
            self.opened = self.now()


def rank(call, breaker, fallback, sleep):
    if not breaker.allow():
        return fallback(), "fallback"
    try:
        answer = retry(call, 2, sleep)
    except Exception:
        breaker.record(False)
        return fallback(), "fallback"
    breaker.record(True)
    return answer, "model"
`,
      },
      visible: [
        [
          "Pauses double, up to a ceiling",
          `
from steady import waits
expect_equal(waits(5, base=1, most=5), [1, 2, 4, 5])
expect_equal(waits(1), [])
`,
        ],
        [
          "It tries again only when that can help",
          `
from steady import retry
log = []
def flaky():
    log.append("call")
    if len(log) < 3: raise TimeoutError()
    return "ok"
slept = []
expect_equal(retry(flaky, 3, slept.append, base=1), "ok")
expect_equal(slept, [1, 2])
def wrong():
    log.append("wrong")
    raise ValueError("bad input")
try:
    retry(wrong, 3, slept.append)
    check(False, "the error must come through")
except ValueError:
    pass
expect_equal(log.count("wrong"), 1)
`,
        ],
        [
          "The breaker opens after failures in a row, and tries once later",
          `
from steady import Breaker
t = [0]
b = Breaker(2, 10, lambda: t[0])
b.record(False); b.record(True); b.record(False)
expect_equal(b.state(), "closed")
b.record(False)
expect_equal((b.state(), b.allow()), ("open", False))
t[0] = 10
expect_equal((b.state(), b.allow(), b.allow()), ("half", True, False))
`,
        ],
      ],
      hidden: [
        [
          "A good try closes it, a bad one opens it again",
          `
from steady import Breaker
t = [0]
b = Breaker(1, 10, lambda: t[0])
b.record(False); t[0] = 12
b.allow(); b.record(False)
expect_equal(b.state(), "open"); t[0] = 21
expect_equal(b.state(), "open"); t[0] = 22
b.allow(); b.record(True)
expect_equal((b.state(), b.allow(), b.allow()), ("closed", True, True))
`,
        ],
        [
          "After closing, it takes the full number of failures again",
          `
from steady import Breaker
t = [0]
b = Breaker(2, 5, lambda: t[0])
b.record(False); b.record(False); t[0] = 5
b.allow(); b.record(True); b.record(False)
expect_equal(b.state(), "closed")
`,
        ],
        [
          "Plan B answers when it's down, without asking",
          `
from steady import Breaker, rank
asked = []
def down():
    asked.append(1)
    raise ConnectionError()
b = Breaker(1, 10, lambda: 0)
expect_equal(rank(down, b, lambda: "popular", lambda s: None), ("popular", "fallback"))
expect_equal(len(asked), 2)
expect_equal(rank(down, b, lambda: "popular", lambda s: None), ("popular", "fallback"))
expect_equal(len(asked), 2, "an open breaker sends nothing")
`,
        ],
        [
          "Any error leads to plan B, and one request counts once",
          `
from steady import Breaker, rank
def wrong(): raise ValueError()
b = Breaker(2, 10, lambda: 0)
expect_equal(rank(wrong, b, lambda: "p", lambda s: None)[1], "fallback")
expect_equal(b.state(), "closed")
rank(wrong, b, lambda: "p", lambda s: None)
expect_equal(b.state(), "open")
expect_equal(rank(lambda: 5, Breaker(1, 1, lambda: 0), None, None), (5, "model"))
`,
        ],
        [
          "The last error comes through",
          `
from steady import retry
def down(): raise ConnectionError("gone")
try:
    retry(down, 2, lambda s: None)
    check(False, "must raise")
except ConnectionError as error:
    expect_equal(str(error), "gone")
`,
        ],
      ],
      hints: [
        "Pauses first. Then a loop over them, with None at the end for the last try.",
        "The breaker needs to remember three things: failures in a row, when it opened, and whether someone is trying right now.",
        "The state follows from the time: opened and cooled down is `half`. In `half`, a failure opens it again at once, whatever the count.",
      ],
      mistakes: [
        "Counting failures in total and not in a row.",
        "Letting everyone through in the half state.",
        "Trying again after a ValueError.",
      ],
      ask: [
        ["half, one, try", "Remember that somebody is trying. Only `record` clears it."],
        [
          "retry, which errors",
          "Timeouts and lost connections can pass. Anything else will be the same next time.",
        ],
      ],
      plan: [
        "List the pauses.",
        "Try again for errors that can pass.",
        "Give the breaker its three states.",
        "Put it together, with plan B at every way out.",
      ],
      changes: [
        {
          title: "Try again",
          within: "retry",
          replaces: ["return call()"],
          code: `
    for attempt in range(tries):
        try:
            return call()
        except Exception:
            sleep(base)
`,
          note: "Tries several times with a short pause.",
          flaw: "It repeats errors that never pass, always waits the same time, and after the last try it returns None as if that were an answer.",
        },
        {
          title: "List the pauses",
          within: "waits",
          replaces: ["# Your turn: double each time, up to a ceiling.", "return []"],
          code: `
    return [min(most, base * 2**i) for i in range(max(0, tries - 1))]
`,
          note: "Doubles each time, and never goes above the ceiling.",
        },
      ],
      defend: [
        [
          "Why can trying again make an outage worse?",
          [
            [
              "It multiplies the load",
              "load",
              "more requests",
              "multipl*",
              "double",
              "three times",
              "flood",
            ],
            [
              "On a server that's already struggling",
              "struggling",
              "slow",
              "recover",
              "overloaded",
              "drown*",
            ],
          ],
          "Each retry is another request to a server that's slow because it has too many. With three tries, the load triples just when it needs to recover. So: few tries, growing pauses, and a breaker that stops it all.",
        ],
        [
          `People see popular ${f.items} for an hour, and nobody notices. Is that good?`,
          [
            ["Good for people", "good", "people", "better than", "page works"],
            [
              "Bad if we don't know, so there must be an alarm",
              "alarm",
              "alert",
              "monitor",
              "log",
              "count",
              "share",
              "dashboard",
            ],
          ],
          "For the people it's good, since the page works. For us it would be bad not to know. So I'd count the share of answers from plan B, and set an alarm when it's above a few per cent for five minutes.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ training vs live */
  ...family(
    {
      id: "same-numbers",
      role: "mlops_engineer",
      difficulty: "medium",
      minutes: 60,
      skills: ["training-serving skew", "monitoring", "data checks", "root cause"],
      firms: "pathshala bharosa kitab nutbolt dum patang fasal",
    },
    (f) => ({
      title: `The ${cap(f.item)} Model Sees Other Numbers Than It Learned From`,
      hook: `Same model, same ${f.items}, different answers. Somewhere at ${f.co}, two programs work out the same number in two ways.`,
      story: [
        `**${f.co}** ${f.does}. The model was trained on numbers from the data team's program. Live, the app works out the same numbers itself, in another language.`,
        "“Days since the last visit” is 0 in one and -1 in the other when there was none. Nobody noticed for eleven weeks.",
        "You write `skew.py`: compare both sides row by row, name the numbers that differ, and say what kind of difference it is.",
      ],
      goals: [
        "A difference is found on the first day.",
        "Whoever gets the report knows where to look.",
      ],
      must: [
        '`pair(train, live)` takes two lists of `{"id", ...numbers}` and returns `[(id, train_row, live_row)]` for ids on both sides, in the order of `train`.',
        "`same(a, b, tol=1e-6)`: two `None` are the same, one alone isn't. Numbers may differ by `tol` times the larger one, or by `tol` itself. Anything else has to be equal.",
        '`compare(train, live)` returns, for each field but `id`, `{"field", "share", "kind"}` where `share` is the part of pairs that differ, rounded to 3 places. Only fields with a difference, largest share first, ties by name. A field that one side lacks counts as `None`.',
        '`kind` is `"missing"` if every difference has `None` on one side, `"scale"` if live / train is the same factor in all of them (at least two, within 0.1%), `"shift"` if live − train is the same, and `"other"` else. In this order.',
        "`verdict(report, limit=0.01)` returns `ok` or `stop: a, b` with the fields whose share is above the limit.",
      ],
      theory: [
        h("One number, two programs"),
        p(
          "Models are trained on numbers from one program and used with numbers from another. If the two differ by a little, the model doesn't crash. It just gets worse, silently. This is called **training-serving skew**.",
        ),
        h("The kind tells you the cause"),
        list([
          "**Missing**: a field isn't sent, or has a new name.",
          "**Scale**: always the same factor, such as 100. Rupees and paise, metres and kilometres.",
          "**Shift**: always the same step, such as 1. Counting from 0 or from 1, or another time zone.",
          "**Other**: look at the formula.",
        ]),
        h("Almost equal"),
        p(
          "0.1 + 0.2 isn't exactly 0.3 in a computer. So compare numbers with a small tolerance, in proportion to their size.",
        ),
        warn(
          "The best cure isn't a check. It's one program that both sides use. The check is for the time until then.",
        ),
      ],
      client: [
        [
          "Who computes what",
          "who, computes, two, programs, language",
          "The data team in Python, at night. The app in Java, at once.",
        ],
        [
          "How you noticed",
          "notice, how, found, noticed",
          "We didn't, for eleven weeks. Someone compared two rows by hand.",
        ],
        [
          "What should happen on a difference",
          "happen, difference, stop, do",
          "Stop the release. A person decides.",
        ],
      ],
      data: [
        [
          "data/train.csv and data/live.csv",
          `The same ${f.items}, seen by both programs.`,
          {
            id: "The same on both sides.",
            days: "Days since the last one.",
            price: "One side may use paise.",
          },
          [
            ["id", "days", "price"],
            ["1", "3", "120"],
            ["2", "0", "80"],
          ],
        ],
      ],
      look: [
        "Whether the difference is always the same.",
        "Whether a field is missing on one side.",
      ],
      ignore: ["Rows that only one side has. They're counted elsewhere."],
      traps: [
        "A train value of 0 can't be divided by.",
        "One single difference is always “the same factor”. That proves nothing.",
      ],
      examples: [
        [
          "train 1.20, 0.80 and live 120, 80",
          '{"kind": "scale"}',
          "Always times 100: rupees and paise.",
        ],
        ["train 3, 0 and live 4, 1", '{"kind": "shift"}', "Always one more."],
      ],
      bad: [
        "“The averages are almost the same, so it's fine.”",
        "Averages hide swapped and shifted values. Compare the same row on both sides.",
      ],
      play: [
        [
          "Compare averages",
          "Do both sides agree?",
          [
            ["days", "4.1 and 4.0", 0, 1],
            ["Verdict", "looks fine", 0, 1, true],
          ],
          "Half of the rows were wrong, in both directions.",
        ],
        [
          "Compare row by row",
          "Do both sides agree?",
          [
            ["days", "differs in 31% of the rows, always by 1", 0, 1],
            ["Cause", "one side counts from 0", 0, 1],
          ],
          "The kind of difference names the cause.",
        ],
      ],
      needs: [
        ["Both sides' numbers", ["data"], "", "The same rows."],
        ["Pairs of the same row", ["app", "tool"], "pair, row, id, match", "Not averages."],
        [
          "A comparison with a tolerance",
          ["check"],
          "tolerance, compare, same, almost",
          "Computers don't count exactly.",
        ],
        [
          "The kind of difference",
          ["app", "note"],
          "kind, scale, shift, cause",
          "It names the cause.",
        ],
        ["Someone who decides", ["human"], "", "Before the release."],
      ],
      board: [
        [
          "data:Training and live numbers",
          "app:Pair rows by id",
          "check:Compare with a tolerance",
          "app:Kind of difference",
          "human:Release or stop",
        ],
      ],
      files: {
        "main.py": `
"""Compares both sides. Press Run."""
import csv

from skew import compare, verdict


def read(path):
    rows = csv.DictReader(open(path, encoding="utf-8"))
    return [{k: int(v) if k == "id" else float(v) if v else None for k, v in row.items()} for row in rows]


if __name__ == "__main__":
    report = compare(read("data/train.csv"), read("data/live.csv"))
    for line in report:
        print(line)
    print(verdict(report))
`,
        "skew.py": `
"""Do both programs work out the same numbers?"""


def pair(train, live):
    # Your turn: the same id on both sides.
    return [(a["id"], a, b) for a, b in zip(train, live)]


def same(a, b, tol=1e-6):
    return a == b


def compare(train, live):
    return []


def verdict(report, limit=0.01):
    return "ok"
`,
        "data/train.csv": `
id,days,price,rating
1,3,1.2,4.5
2,0,0.8,3
3,7,2.5,
4,2,1,5
`,
        "data/live.csv": `
id,days,price,rating
4,3,100,5
2,1,80,3
1,4,120,4.5
9,1,1,1
3,8,250,2
`,
      },
      solution: {
        "skew.py": `
"""Do both programs work out the same numbers?"""


def pair(train, live):
    other = {row["id"]: row for row in live}
    return [(row["id"], row, other[row["id"]]) for row in train if row["id"] in other]


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def same(a, b, tol=1e-6):
    if a is None or b is None:
        return a is b
    if is_number(a) and is_number(b):
        return abs(a - b) <= max(tol, tol * max(abs(a), abs(b)))
    return a == b


def constant(values):
    first = values[0]
    return all(abs(value - first) <= 0.001 * abs(first) for value in values)


def kind_of(pairs):
    if all(a is None or b is None for a, b in pairs):
        return "missing"
    if len(pairs) >= 2 and all(is_number(a) and is_number(b) for a, b in pairs):
        if all(a != 0 for a, _ in pairs) and constant([b / a for a, b in pairs]):
            return "scale"
        if constant([b - a for a, b in pairs]):
            return "shift"
    return "other"


def compare(train, live):
    pairs = pair(train, live)
    fields = {field for _, a, b in pairs for field in (*a, *b)} - {"id"}
    report = []
    for field in fields:
        wrong = [(a.get(field), b.get(field)) for _, a, b in pairs if not same(a.get(field), b.get(field))]
        if wrong:
            report.append({"field": field, "share": round(len(wrong) / len(pairs), 3), "kind": kind_of(wrong)})
    return sorted(report, key=lambda line: (-line["share"], line["field"]))


def verdict(report, limit=0.01):
    bad = [line["field"] for line in report if line["share"] > limit]
    return "stop: " + ", ".join(bad) if bad else "ok"
`,
      },
      visible: [
        [
          "Rows are paired by id, not by place",
          `
from skew import pair
got = pair([{"id": 1, "x": 1}, {"id": 2, "x": 2}, {"id": 3, "x": 3}], [{"id": 3, "x": 9}, {"id": 1, "x": 7}])
expect_equal([(i, a["x"], b["x"]) for i, a, b in got], [(1, 1, 7), (3, 3, 9)])
`,
        ],
        [
          "Almost equal is equal, and nothing isn't zero",
          `
from skew import same
expect_equal([same(0.1 + 0.2, 0.3), same(1000000.0, 1000000.5), same(None, None), same(None, 0), same("a", "a"), same(1, 1.1)], [True, True, True, False, True, False])
`,
        ],
        [
          "The kind names the cause",
          `
from skew import compare
train = [{"id": i, "price": i * 1.5, "days": i, "gone": 1, "fine": 2} for i in (1, 2, 3)]
live = [{"id": i, "price": i * 150, "days": i + 1, "fine": 2} for i in (1, 2, 3)]
expect_equal(compare(train, live), [{"field": "days", "share": 1.0, "kind": "shift"}, {"field": "gone", "share": 1.0, "kind": "missing"}, {"field": "price", "share": 1.0, "kind": "scale"}])
`,
        ],
      ],
      hidden: [
        [
          "One difference proves no pattern",
          `
from skew import compare
expect_equal(compare([{"id": 1, "x": 1}, {"id": 2, "x": 5}], [{"id": 1, "x": 100}, {"id": 2, "x": 5}]), [{"field": "x", "share": 0.5, "kind": "other"}])
`,
        ],
        [
          "A zero in training isn't divided by",
          `
from skew import compare
expect_equal(compare([{"id": 1, "x": 0}, {"id": 2, "x": 4}], [{"id": 1, "x": 1}, {"id": 2, "x": 5}])[0]["kind"], "shift")
`,
        ],
        [
          "Only what differs counts for the kind",
          `
from skew import compare
train = [{"id": i, "x": i} for i in range(1, 6)]
live = [{"id": i, "x": i * 10 if i > 3 else i} for i in range(1, 6)]
expect_equal(compare(train, live), [{"field": "x", "share": 0.4, "kind": "scale"}])
`,
        ],
        [
          "The verdict names fields above the limit",
          `
from skew import verdict
report = [{"field": "a", "share": 0.5, "kind": "other"}, {"field": "b", "share": 0.01, "kind": "other"}]
expect_equal(verdict(report), "stop: a")
expect_equal(verdict([]), "ok")
expect_equal(verdict(report, limit=0.6), "ok")
`,
        ],
        [
          "Texts are compared, and nothing in common is no difference",
          `
from skew import compare
expect_equal(compare([{"id": 1, "city": "Pune"}, {"id": 2, "city": "Goa"}], [{"id": 1, "city": "pune"}, {"id": 2, "city": "Goa"}])[0]["kind"], "other")
expect_equal(compare([{"id": 1, "x": 1}], [{"id": 2, "x": 2}]), [])
`,
        ],
      ],
      hints: [
        "Put the live rows in a dictionary by id, then walk through the training rows.",
        "Collect the differing pairs of each field first. The share and the kind both come from that list.",
        "Test for missing first, then the factor, then the step. For factor and step you need at least two pairs of numbers.",
      ],
      mistakes: [
        "Pairing rows by their place in the list.",
        "Taking None for 0.",
        "Calling a single difference a scale.",
      ],
      ask: [
        [
          "scale, factor",
          "Divide live by train for each differing pair. If all give the same number, it's a scale.",
        ],
        [
          "tolerance, equal, float",
          "Allow a difference of `tol` times the larger value, and at least `tol`.",
        ],
      ],
      plan: [
        "Pair the rows by id.",
        "Compare with a tolerance.",
        "Count the share for each field.",
        "Name the kind, and decide.",
      ],
      changes: [
        {
          title: "Pair the rows by id",
          within: "pair",
          replaces: [
            "# Your turn: the same id on both sides.",
            'return [(a["id"], a, b) for a, b in zip(train, live)]',
          ],
          code: `
    other = {row["id"]: row for row in live}
    return [(row["id"], row, other[row["id"]]) for row in train if row["id"] in other]
`,
          note: "Looks up each training row's partner. Rows without one are left out.",
        },
        {
          title: "Compare the averages",
          within: "compare",
          replaces: ["return []"],
          code: `
    out = []
    for field in train[0]:
        a = sum(row[field] or 0 for row in train) / len(train)
        b = sum(row[field] or 0 for row in live) / len(live)
        if abs(a - b) > 0.01:
            out.append({"field": field, "share": abs(a - b), "kind": "other"})
    return out
`,
          note: "Works out the average on each side and compares.",
          flaw: "Averages hide differences that go both ways, missing values count as 0, and the share isn't a share. It even compares the ids. Compare row by row.",
        },
      ],
      defend: [
        [
          "The check is green. Does the model get the right numbers now?",
          [
            [
              "Both sides agree, but both can be wrong",
              "both",
              "agree",
              "same mistake",
              "wrong",
              "still",
            ],
            [
              "Only for the rows that were compared",
              "only",
              "rows",
              "compared",
              "sample",
              "new values",
            ],
          ],
          "Not necessarily. Green means that both sides agree on the rows I compared. Both can make the same mistake, and rare rows may be missing from the sample. So I'd also check ranges and compare again each day.",
        ],
        [
          "What would make this check unnecessary?",
          [
            [
              "One program for both",
              "one program",
              "same code",
              "shared",
              "once",
              "single",
              "feature store",
            ],
            ["Or log the live numbers and train on them", "log", "record", "train on", "save"],
          ],
          "One program that both sides use, for example a shared feature service. Or we log the numbers the model sees live, and train on exactly those. Then there's no second version that could differ.",
        ],
      ],
    }),
  ),
];
