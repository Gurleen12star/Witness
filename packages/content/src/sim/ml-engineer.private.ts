import { formula, h, list, p, py, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the ML Engineer path: thresholds, honest validation and pipelines that survive. */
export const mlEngineerRounds: BuiltRound[] = [
  brief({
    id: "sim-who-to-call",
    role: "ml_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "Who Should We Call?",
    company: "Tarang Broadband",
    hook: "A churn model gives chances. Turn them into a list the call team can afford, and prove it saves money.",
    skills: ["thresholds", "precision and recall", "cost", "calibration"],
    story: [
      "**Tarang Broadband** loses 6% of its customers each month. A model already gives every customer a chance of leaving. Nobody knows what to do with it.",
      "The team calls everyone above 0.5, because 0.5 “feels right”. That's 40 calls a month, although they could make 300, and most of the people who leave were never called.",
      "You write `decide.py`: measure any cut-off honestly, find the one that saves the most money, and make a list no longer than the team can handle.",
    ],
    goals: [
      "The cut-off comes from money, not from a feeling.",
      "The call list never exceeds what the team can do.",
      "Anyone can see how trustworthy the chances are.",
    ],
    must: [
      '`confusion(y, scores, t)` returns `{"tp", "fp", "fn", "tn"}`, counting a score of `t` or more as “call”.',
      "`precision_recall(counts)` returns both as a pair, with 0.0 where there's nothing to divide by.",
      "`profit(counts, saved, call_cost)`: each right call saves `saved` rupees, and **every** call costs `call_cost`.",
      "`best_threshold(y, scores, saved, call_cost)` returns the threshold with the highest profit, choosing among the scores themselves and `inf` (call nobody). For equal profits, the **higher** threshold wins.",
      "`call_list(ids, scores, t, capacity)` returns the ids to call, highest chance first, at most `capacity`. Equal chances keep their order.",
    ],
    theory: [
      h("A chance isn't a decision"),
      p(
        "The model says 0.31. Whether to call depends on what a call costs and what a kept customer is worth. If a call costs ₹40 and keeping someone saves ₹900, calling a person with a 0.31 chance is an excellent bet.",
      ),
      formula("call when  chance × saved > call cost"),
      p(
        "That only works if 0.31 really means 31 in 100. So instead of trusting the formula, try every threshold on past data and count the money.",
      ),
      list([
        "**Precision:** of those we called, how many would have left?",
        "**Recall:** of those who left, how many did we call?",
      ]),
      warn(
        "With 6% leaving, “call nobody” is 94% accurate. Never report accuracy alone for rare events.",
      ),
    ],
    client: [
      [
        "What a call costs",
        "call cost, cost, call, price, expensive, forty",
        "About 40 rupees a call, agent's time included.",
      ],
      [
        "What a saved customer is worth",
        "worth, value, saved, revenue, save, keep",
        "We keep about one in three we reach. On average a right call is worth 900 rupees to us, that part is already counted.",
      ],
      [
        "How many calls you can make",
        "how many, capacity, team, limit, maximum",
        "Four agents, 300 calls a month. If you give them 500 names, the last 200 are thrown away at random.",
      ],
      [
        "What annoys customers",
        "annoy, angry, complain, happy, customers",
        "Being called when they were happy. So if two plans earn the same, choose the one with fewer calls.",
      ],
    ],
    data: [
      [
        "data/last_month.csv",
        "Last month's scores and what really happened.",
        {
          score: "The model's chance of leaving, from 0 to 1.",
          left: "1 if the customer left, 0 if they stayed.",
        },
        [
          ["id", "score", "left"],
          ["T01", "0.82", "1"],
          ["T02", "0.31", "1"],
          ["T03", "0.31", "0"],
          ["T04", "0.05", "0"],
        ],
      ],
    ],
    look: ["`score` next to `left`: do high scores really leave more often?"],
    ignore: ["`id`, except to make the list."],
    traps: [
      "Two customers can have the same score. A cut-off can't separate them.",
      "Calling nobody earns 0, which beats losing money.",
    ],
    examples: [
      [
        "threshold 0.3 on the four rows above",
        "tp 2, fp 1, fn 0, tn 1; profit 2×900 − 3×40 = 1680",
        "Three calls, two of them right.",
      ],
      [
        "threshold 0.5",
        "tp 1, fp 0, fn 1, tn 2; profit 860",
        "Perfect precision and half the money. High precision isn't the goal.",
      ],
    ],
    bad: [
      "“We should use 0.5 because precision is 100% there.”",
      "One call and one customer lost. Precision looks best when you hardly do anything.",
    ],
    play: [
      [
        "Cut-off 0.5",
        "Call everyone at 0.5 or more",
        [
          ["Counts", "40 calls, 26 right, 118 missed", 0, 5, true],
          ["Money", "26×900 − 40×40 = ₹21,800", 0, 1],
        ],
        "Very few calls are wasted, and most leavers are missed.",
      ],
      [
        "Cut-off 0.12",
        "Call everyone at 0.12 or more",
        [
          ["Counts", "290 calls, 97 right, 47 missed", 0, 5],
          ["Money", "97×900 − 290×40 = ₹75,700", 0, 1],
        ],
        "Two calls in three are “wrong”, and the company earns over three times as much.",
      ],
      [
        "Call everyone",
        "Cut-off 0",
        [
          ["Counts", "2,400 calls, 144 right", 0, 5],
          ["Money", "144×900 − 2400×40 = ₹33,600", 0, 1, true],
        ],
        "Perfect recall, less money, and 2,100 calls nobody has time to make.",
      ],
    ],
    needs: [
      ["The customers' data", ["data"], "", "Where scores come from."],
      ["The churn model", ["model"], "", "It gives chances, not decisions."],
      [
        "A threshold chosen by money",
        ["check", "app"],
        "threshold, cut, money, profit",
        "This is your part.",
      ],
      ["A limit on calls", ["check"], "capacity, 300, limit", "The team can't do more."],
      ["The call team", ["human"], "", "The people who act on it."],
    ],
    board: [
      [
        "data:Customers",
        "model:Churn model",
        "app:Threshold by profit",
        "check:At most 300 calls",
        "human:Call team",
      ],
    ],
    arrows: [["Call team", "Customers", "who really left"]],
    files: {
      "main.py": `
"""Finds the cut-off that earns the most on last month's customers. Press Run."""
import csv

from decide import best_threshold, call_list, confusion, precision_recall, profit

with open("data/last_month.csv", encoding="utf-8") as handle:
    ROWS = list(csv.DictReader(handle))
IDS = [row["id"] for row in ROWS]
SCORES = [float(row["score"]) for row in ROWS]
LEFT = [int(row["left"]) for row in ROWS]

for t in (0.5, best_threshold(LEFT, SCORES, 900, 40)):
    counts = confusion(LEFT, SCORES, t)
    print(t, counts, "precision and recall:", precision_recall(counts), "profit:", profit(counts, 900, 40))
print("call first:", call_list(IDS, SCORES, 0.2, 5))
`,
      "decide.py": `
"""From chances to a call list that pays for itself."""


def confusion(y, scores, t):
    # Your turn: count the four cases.
    return {"tp": 0, "fp": 0, "fn": 0, "tn": 0}


def precision_recall(counts):
    return 0.0, 0.0


def profit(counts, saved, call_cost):
    return 0


def best_threshold(y, scores, saved, call_cost):
    return 0.5


def call_list(ids, scores, t, capacity):
    return list(ids)
`,
      "data/last_month.csv": `
id,score,left
T01,0.82,1
T02,0.31,1
T03,0.31,0
T04,0.05,0
T05,0.64,1
T06,0.12,0
T07,0.47,0
T08,0.22,1
T09,0.03,0
T10,0.09,0
T11,0.55,1
T12,0.02,0
T13,0.18,0
T14,0.27,1
T15,0.01,0
T16,0.07,0
`,
    },
    solution: {
      "decide.py": `
"""From chances to a call list that pays for itself."""
import math


def confusion(y, scores, t):
    counts = {"tp": 0, "fp": 0, "fn": 0, "tn": 0}
    for left, score in zip(y, scores):
        called = score >= t
        counts[("tp" if left else "fp") if called else ("fn" if left else "tn")] += 1
    return counts


def precision_recall(counts):
    called = counts["tp"] + counts["fp"]
    leavers = counts["tp"] + counts["fn"]
    return (counts["tp"] / called if called else 0.0, counts["tp"] / leavers if leavers else 0.0)


def profit(counts, saved, call_cost):
    return counts["tp"] * saved - (counts["tp"] + counts["fp"]) * call_cost


def best_threshold(y, scores, saved, call_cost):
    options = [*set(scores), math.inf]
    # Highest profit first; for equal profits, the higher cut-off means fewer calls.
    return max(options, key=lambda t: (profit(confusion(y, scores, t), saved, call_cost), t))


def call_list(ids, scores, t, capacity):
    chosen = [(score, person) for person, score in zip(ids, scores) if score >= t]
    chosen.sort(key=lambda pair: -pair[0])
    return [person for _, person in chosen[:max(0, capacity)]]
`,
    },
    visible: [
      [
        "The four counts, with the cut-off itself called",
        `
expect_equal(confusion([1, 1, 0, 0], [0.82, 0.31, 0.31, 0.05], 0.31), {"tp": 2, "fp": 1, "fn": 0, "tn": 1})
`,
      ],
      [
        "Every call costs money",
        `
expect_equal(profit({"tp": 2, "fp": 1, "fn": 0, "tn": 1}, 900, 40), 1680)
`,
      ],
      [
        "The best cut-off on last month's data",
        `
expect_equal(best_threshold(LEFT, SCORES, 900, 40), 0.22)
`,
      ],
    ],
    hidden: [
      [
        "Nothing to divide by gives 0.0",
        `
expect_equal(precision_recall({"tp": 0, "fp": 0, "fn": 3, "tn": 1}), (0.0, 0.0))
expect_equal(precision_recall({"tp": 0, "fp": 2, "fn": 0, "tn": 1}), (0.0, 0.0))
`,
      ],
      [
        "Calling nobody wins when calls cost too much",
        `
expect_equal(best_threshold([0, 0, 1], [0.9, 0.8, 0.1], 10, 40), float("inf"))
`,
      ],
      [
        "Equal profits choose fewer calls",
        `
expect_equal(best_threshold([1, 0, 1], [0.9, 0.5, 0.3], 40, 20), 0.9)
`,
      ],
      [
        "The list is sorted, limited and keeps ties in order",
        `
expect_equal(call_list(["a", "b", "c", "d"], [0.2, 0.9, 0.2, 0.1], 0.2, 2), ["b", "a"])
expect_equal(call_list(["a"], [0.9], 0.5, 0), [])
`,
      ],
      [
        "The list holds nobody under the cut-off",
        `
expect_equal(call_list(["a", "b"], [0.4, 0.6], 0.5, 10), ["b"])
`,
      ],
    ],
    hints: [
      "Loop over the pairs once and add to one of four counts. Use `>=` for the cut-off.",
      "In `profit`, wrong calls cost money as well. In `precision_recall`, guard both divisions.",
      "`max` with a key of `(profit, threshold)` handles the tie rule for you. Remember `math.inf` as an option.",
    ],
    mistakes: [
      "Using `>` so customers exactly on the cut-off are skipped.",
      "Charging only for the right calls.",
      "Trying thresholds 0.1, 0.2, … and missing the best one between them.",
    ],
    ask: [
      [
        "confusion, tp, fp, counts",
        "tp: called and left. fp: called and stayed. fn: not called and left. tn: not called and stayed.",
      ],
      [
        "threshold, best, options, inf",
        "Only the scores themselves can change who is called, so try each of them, and infinity for calling nobody.",
      ],
      [
        "tie, equal, higher",
        "Compare pairs: `(profit, threshold)`. Python compares the profit first and then the threshold.",
      ],
      ["capacity, list, sort", "Filter by the cut-off, sort by minus the score, then slice."],
    ],
    plan: [
      "Count the four cases with `>=`.",
      "Write precision and recall with guards.",
      "Write profit: right calls earn, all calls cost.",
      "Try every score and infinity as a cut-off.",
      "Make the list: filter, sort, limit.",
    ],
    changes: [
      {
        title: "Count the cases",
        code: `
    counts = {"tp": 0, "fp": 0, "fn": 0, "tn": 0}
    for left, score in zip(y, scores):
        called = score >= t
        counts[("tp" if left else "fp") if called else ("fn" if left else "tn")] += 1
    return counts
`,
        replaces: [
          "# Your turn: count the four cases.",
          'return {"tp": 0, "fp": 0, "fn": 0, "tn": 0}',
        ],
        note: "Counts each customer once, calling anyone at the cut-off or above.",
      },
      {
        title: "Search for the best cut-off",
        code: `
    options = [i / 10 for i in range(10)]
    return max(options, key=lambda t: profit(confusion(y, scores, t), saved, call_cost))
`,
        replaces: ["return 0.5"],
        note: "Tries ten cut-offs and returns the most profitable.",
        flaw: "The best cut-off is usually between two of those ten. It also never considers calling nobody, and for a tie it picks the lowest cut-off, which means the most calls.",
      },
    ],
    defend: [
      [
        "Two calls in three go to people who wouldn't have left. How do you explain that to the manager?",
        [
          [
            "A right call earns far more than a wrong one costs",
            "earns more",
            "900",
            "40",
            "worth",
            "costs less",
            "cheap",
            "more than",
          ],
          ["Total profit is higher", "profit", "total", "more money", "saves more", "earn* more"],
        ],
        "A wrong call costs ₹40 and a right one is worth ₹900, so even one right call in three pays for the others many times over. Total profit is over three times higher than with the careful list.",
      ],
      [
        "You chose the cut-off on last month's data. What could go wrong next month?",
        [
          [
            "Customers or scores may change",
            "change*",
            "drift",
            "different",
            "season",
            "new",
            "not the same",
          ],
          [
            "Choose it on held-out data and check again",
            "held out",
            "held-out",
            "validation",
            "check again",
            "recheck",
            "each month",
            "other month*",
            "monitor*",
          ],
        ],
        "Next month may be different: a price rise or a new competitor changes who leaves. I'd choose the cut-off on data the model wasn't trained on, and check the profit again every month.",
      ],
      [
        "How would you test whether the calls themselves keep people?",
        [
          [
            "Leave a random group uncalled",
            "random",
            "control",
            "don't call",
            "not call*",
            "group",
          ],
          ["Compare how many leave", "compare", "how many leave", "difference", "left", "rate"],
        ],
        "I'd leave a small random group of high-risk customers uncalled, and compare how many leave in each group. Without that, we only know who was likely to leave, not whether calling helped.",
      ],
    ],
  }),
  brief({
    id: "sim-honest-folds",
    role: "ml_engineer",
    difficulty: "medium",
    minutes: 75,
    title: "The Score That Was Too Good",
    company: "Agri Loan Mitra",
    hook: "A loan model scored 0.97 in the notebook and 0.71 in the villages. Find the leak and build a test that can't be fooled.",
    skills: ["cross-validation", "target encoding", "data leakage", "groups"],
    story: [
      "**Agri Loan Mitra** lends to small farmers. Its model scored 0.97, so the bank approved it. In the field it was barely better than guessing, and 1,100 good farmers were refused.",
      "Two things were wrong. The same farmer appeared in training **and** in the test. And each village had been replaced by its average repayment rate, worked out from **all** rows, the test ones included.",
      "You write `folds.py`: groups that stay together, and an encoding that never sees the answers it's tested on.",
    ],
    goals: [
      "The notebook's score and the field's score agree.",
      "Nobody can leak by accident, because the tool doesn't allow it.",
    ],
    must: [
      "`group_folds(groups, k)` gives each row a fold from 0 to k−1. All rows of one group share a fold. Place the largest groups first, each into the fold with the fewest rows so far (lowest number for ties; equal groups in order of first appearance).",
      "`fit_encoding(cats, y, smooth)` returns `(table, overall)`: for each category, `(sum + smooth × overall) / (count + smooth)`, where `overall` is the average of `y`.",
      "`encode(cats, table, overall)` replaces each category by its value; one that was never seen gets `overall`.",
      "`out_of_fold(cats, y, folds, smooth)` encodes every row with a table fitted **without** that row's fold.",
      "`leaks(groups, folds)` returns, sorted, the groups that appear in more than one fold.",
    ],
    theory: [
      h("What a test is for"),
      p(
        "A test answers one question: how will this do on people it has never met? If the same farmer is on both sides, you're testing on someone it knows.",
      ),
      h("Target encoding, and how it cheats"),
      p(
        "There are 800 villages, so one column for each is too many. Replacing a village by its average repayment rate is neat. But if a village has one farmer, its average **is** that farmer's answer. The model reads the answer off the page.",
      ),
      list([
        "**Fit without the row's fold.** Each row's number comes from other rows only.",
        "**Smooth small groups** towards the overall average, so one lucky farmer isn't a 100% village.",
      ]),
      formula(
        "value = (sum of y + smooth × overall) / (count + smooth)",
        "One row and smooth 10: mostly the overall average. A thousand rows: mostly their own.",
      ),
    ],
    client: [
      [
        "Who appears twice",
        "twice, same farmer, repeat, group, farmer",
        "Most farmers borrow every season. Asha has nine loans in that file.",
      ],
      [
        "What a refusal costs",
        "refuse, refusal, cost, wrong, farmer lost",
        "A good farmer we refuse goes to a moneylender at 5% a month. That's why we exist.",
      ],
      [
        "New villages",
        "new, village, unseen, never",
        "We open two or three villages a month. The model will meet names it has never seen.",
      ],
      [
        "How you'll check",
        "check, trust, believe, prove, audit",
        "Give me something I can run myself that says whether anybody is on both sides.",
      ],
    ],
    data: [
      [
        "data/loans.csv",
        "Twelve loans from the training file.",
        {
          farmer: "Who borrowed. Some appear many times.",
          village: "Where they live.",
          repaid: "1 if the loan was repaid.",
        },
        [
          ["farmer", "village", "repaid"],
          ["asha", "Khed", "1"],
          ["asha", "Khed", "1"],
          ["ravi", "Wai", "0"],
          ["meena", "Bhor", "1"],
        ],
      ],
    ],
    look: [
      "`farmer`: rows with the same name must stay together.",
      "Villages with only one loan. That's where the encoding cheats most.",
    ],
    ignore: ["The order of the rows, except to break ties."],
    traps: [
      "A fold can't be shuffled row by row any more.",
      "If `smooth` is 0, a one-loan village gives the answer away.",
    ],
    examples: [
      [
        "groups a a a b b c, k = 2",
        "0 0 0 1 1 1",
        "a (3 rows) goes to fold 0; b to fold 1; c joins fold 1, which has 2 rows against 3.",
      ],
      [
        "village with one loan, repaid; overall 0.5; smooth 1",
        "0.75",
        "(1 + 1×0.5) / (1 + 1). A small push up, not a promise.",
      ],
    ],
    bad: [
      'df["village_rate"] = df.groupby("village").repaid.transform("mean")',
      "One tidy line, and every row's own answer is inside its own feature. This is the line that produced 0.97.",
    ],
    play: [
      [
        "Random folds, simple average",
        "The notebook as it was",
        [
          ["Test score", "0.97", 0, 20, true],
          ["In the villages", "0.71", 0, 1, true],
        ],
        "The gap between the two numbers is the leak.",
      ],
      [
        "Farmers kept together",
        "Group folds, simple average",
        [
          ["Test score", "0.88", 0, 20, true],
          ["In the villages", "0.71", 0, 1],
        ],
        "One leak closed. The encoding still knows the answers.",
      ],
      [
        "Both fixed",
        "Group folds, encoding out of fold",
        [
          ["Test score", "0.72", 0, 22],
          ["In the villages", "0.71", 0, 1],
        ],
        "The score is lower and finally true. Now improvements mean something.",
      ],
    ],
    needs: [
      ["The loans", ["data"], "", "Where rows come from."],
      ["Folds by farmer", ["app", "check"], "fold, group, farmer", "People stay on one side."],
      ["Encoding fitted without the test fold", ["app"], "encod", "No row sees its own answer."],
      ["The model", ["model"], "", "What's being tested."],
      ["A leak check anyone can run", ["check"], "leak", "Trust, but verify."],
    ],
    board: [
      [
        "data:Loans",
        "app:Folds by farmer",
        "app:Encoding without the test fold",
        "model:Loan model",
        "check:Leak check",
      ],
    ],
    arrows: [["Folds by farmer", "Leak check"]],
    files: {
      "main.py": `
"""Splits the loans by farmer and encodes the villages honestly. Press Run."""
import csv

from folds import encode, fit_encoding, group_folds, leaks, out_of_fold

with open("data/loans.csv", encoding="utf-8") as handle:
    ROWS = list(csv.DictReader(handle))
FARMERS = [row["farmer"] for row in ROWS]
VILLAGES = [row["village"] for row in ROWS]
REPAID = [int(row["repaid"]) for row in ROWS]

folds = group_folds(FARMERS, 3)
values = out_of_fold(VILLAGES, REPAID, folds, smooth=2)
for row, fold, value in zip(ROWS, folds, values):
    print(row["farmer"], row["village"], "fold", fold, "village value", value)
print("farmers in two folds:", leaks(FARMERS, folds))
`,
      "folds.py": `
"""Folds and encodings that can't leak."""


def group_folds(groups, k):
    # Your turn: every group stays in one fold.
    return [i % k for i in range(len(groups))]


def fit_encoding(cats, y, smooth):
    return {}, 0.0


def encode(cats, table, overall):
    return [overall for _ in cats]


def out_of_fold(cats, y, folds, smooth):
    table, overall = fit_encoding(cats, y, smooth)
    return encode(cats, table, overall)


def leaks(groups, folds):
    return []
`,
      "data/loans.csv": `
farmer,village,repaid
asha,Khed,1
asha,Khed,1
asha,Khed,1
ravi,Wai,0
ravi,Wai,0
meena,Bhor,1
imran,Khed,0
imran,Khed,1
leela,Wai,1
john,Mulshi,0
sana,Bhor,1
sana,Bhor,0
`,
    },
    solution: {
      "folds.py": `
"""Folds and encodings that can't leak."""
from collections import Counter


def group_folds(groups, k):
    sizes = Counter(groups)
    load = [0] * k
    home = {}
    # Counter keeps first-appearance order and sorted() is stable, so ties are settled.
    for group in sorted(sizes, key=lambda g: -sizes[g]):
        fold = load.index(min(load))
        home[group] = fold
        load[fold] += sizes[group]
    return [home[group] for group in groups]


def fit_encoding(cats, y, smooth):
    overall = sum(y) / len(y) if y else 0.0
    sums, counts = Counter(), Counter()
    for cat, value in zip(cats, y):
        sums[cat] += value
        counts[cat] += 1
    table = {}
    for cat in counts:
        weight = counts[cat] + smooth
        table[cat] = (sums[cat] + smooth * overall) / weight if weight else overall
    return table, overall


def encode(cats, table, overall):
    return [table.get(cat, overall) for cat in cats]


def out_of_fold(cats, y, folds, smooth):
    values = [0.0] * len(cats)
    for fold in set(folds):
        others = [i for i, f in enumerate(folds) if f != fold]
        table, overall = fit_encoding([cats[i] for i in others], [y[i] for i in others], smooth)
        for i, f in enumerate(folds):
            if f == fold:
                values[i] = table.get(cats[i], overall)
    return values


def leaks(groups, folds):
    seen = {}
    for group, fold in zip(groups, folds):
        seen.setdefault(group, set()).add(fold)
    return sorted(group for group, where in seen.items() if len(where) > 1)
`,
    },
    visible: [
      [
        "A farmer's loans stay together and folds are balanced",
        `
expect_equal(group_folds(["a", "a", "a", "b", "b", "c"], 2), [0, 0, 0, 1, 1, 1])
`,
      ],
      [
        "Small groups are pulled towards the average",
        `
table, overall = fit_encoding(["Wai", "Khed", "Khed"], [1, 0, 0.5], smooth=1)
expect_close(overall, 0.5)
expect_close(table["Wai"], 0.75)
`,
      ],
      [
        "The leak check finds a split farmer",
        `
expect_equal(leaks(["asha", "ravi", "asha"], [0, 0, 1]), ["asha"])
`,
      ],
    ],
    hidden: [
      [
        "No row's own answer is inside its value",
        `
folds = group_folds(FARMERS, 3)
before = out_of_fold(VILLAGES, REPAID, folds, 1)
for i in range(len(REPAID)):
    flipped = list(REPAID); flipped[i] = 1 - flipped[i]
    expect_close(out_of_fold(VILLAGES, flipped, folds, 1)[i], before[i], message=f"row {i} can see its own answer")
`,
      ],
      [
        "A village seen only in this fold gets the others' average",
        `
expect_equal(out_of_fold(["new", "old", "old"], [1, 0, 0], [0, 1, 1], 5)[0], 0.0)
`,
      ],
      [
        "An unseen category gets the overall average",
        `
expect_equal(encode(["Mars"], {"Wai": 0.2}, 0.6), [0.6])
`,
      ],
      [
        "The biggest groups are placed first",
        `
expect_equal(group_folds(["x", "y", "y", "y", "y", "z", "z"], 2), [1, 0, 0, 0, 0, 1, 1])
`,
      ],
      [
        "Our own folds never leak",
        `
expect_equal(leaks(FARMERS, group_folds(FARMERS, 4)), [])
`,
      ],
      [
        "No smoothing gives the plain average",
        `
table, _ = fit_encoding(["a", "a", "b"], [1, 0, 1], 0)
expect_equal(table, {"a": 0.5, "b": 1.0})
`,
      ],
    ],
    hints: [
      "Count each group's rows, go through the groups from largest to smallest, and keep a running total for each fold.",
      "In `fit_encoding`, the smoothing acts like `smooth` extra rows that all have the average value.",
      "In `out_of_fold`, for each fold: take the other rows, fit a table on them, and use it for this fold only.",
    ],
    mistakes: [
      "Fitting one table on all rows.",
      "Using the overall average of all rows for unseen villages: that leaks too.",
      "Dividing by zero when smooth is 0 and a category is missing.",
    ],
    ask: [
      [
        "fold, group, balance",
        "Sort groups by size, largest first. Put each into the fold with the fewest rows so far.",
      ],
      [
        "smooth, encoding, average",
        "`(sum + smooth * overall) / (count + smooth)`. Few rows: close to the average. Many rows: close to their own.",
      ],
      [
        "out of fold, leak, other",
        "For fold 2, fit the table on every row that isn't in fold 2, and use it only on fold 2.",
      ],
      [
        "unseen, new, village",
        "Use `table.get(cat, overall)`, with the overall of the rows the table was fitted on.",
      ],
    ],
    plan: [
      "Count rows for each group and place them largest first.",
      "Fit an encoding with smoothing.",
      "Encode with a default for unseen names.",
      "Go fold by fold, fitting on the others only.",
      "Write the leak check and run it on our own folds.",
    ],
    changes: [
      {
        title: "Encode out of fold",
        code: `
    values = [0.0] * len(cats)
    _, overall = fit_encoding(cats, y, smooth)
    for fold in set(folds):
        others = [i for i, f in enumerate(folds) if f != fold]
        table, _ = fit_encoding([cats[i] for i in others], [y[i] for i in others], smooth)
        for i, f in enumerate(folds):
            if f == fold:
                values[i] = table.get(cats[i], overall)
    return values
`,
        replaces: [
          "table, overall = fit_encoding(cats, y, smooth)",
          "return encode(cats, table, overall)",
        ],
        note: "Fits a table for each fold on the other rows.",
        flaw: "The overall average for unseen villages comes from all rows, so a row's own answer still leaks in, just more quietly.",
      },
      {
        title: "Find split groups",
        code: `
    seen = {}
    for group, fold in zip(groups, folds):
        seen.setdefault(group, set()).add(fold)
    return sorted(group for group, where in seen.items() if len(where) > 1)
`,
        note: "Collects the folds each group appears in.",
        replaces: ["return []"],
        within: "leaks",
      },
    ],
    defend: [
      [
        "The score fell from 0.97 to 0.72. The bank says you made the model worse. Your answer?",
        [
          [
            "The model is the same; the first score was false",
            "same model",
            "never real",
            "false",
            "wrong",
            "leak*",
            "not true",
            "cheat*",
          ],
          ["0.72 matches what happens in the field", "field", "0.71", "real", "match*", "village*"],
        ],
        "The model is the same. 0.97 was never real, because it was tested on farmers and answers it had already seen. 0.72 matches the 0.71 you got in the villages, so now we can trust the number.",
      ],
      [
        "When would keeping farmers together not be enough?",
        [
          [
            "When time matters: training on the future",
            "time",
            "future",
            "season",
            "year",
            "later",
            "date",
          ],
          ["Or when whole villages are new", "new village*", "by village", "village* together"],
        ],
        "If the weather changes between years, a random split still trains on the future, so I'd also split by time. And since we open new villages, I'd run a test where whole villages are held out.",
      ],
      [
        "How do you choose the amount of smoothing?",
        [
          [
            "Try several and compare on the honest folds",
            "try several",
            "compare",
            "cross-validation",
            "folds",
            "validation",
            "tune",
          ],
          [
            "More smoothing for small, noisy groups",
            "small",
            "noisy",
            "few",
            "more smoothing",
            "one loan",
          ],
        ],
        "I'd try several values, such as 1, 10 and 50, and compare them on the honest folds. Many villages have only a few loans, so I'd expect a fairly large value to win.",
      ],
    ],
  }),
  brief({
    id: "sim-pipeline-that-survives",
    role: "ml_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "A Pipeline That Survives Monday",
    company: "Ola Bazaar",
    hook: "The model works on clean data. Make it work on Monday's data: missing ages, a new city, text in a number, a column that vanished.",
    skills: ["fit and transform", "missing values", "saving a model", "graceful failure"],
    story: [
      "**Ola Bazaar** guesses how much a shop will order next week. On its first Monday the service went down for six hours: a shop sent an empty `age`, and one had opened in a city the model had never seen.",
      "The quick fix filled gaps with averages worked out **from Monday's rows**. So the same shop got a different answer depending on who else was asking.",
      "You write `pipeline.py`: learn everything once, from training data only, keep it in a file, and give a sane answer for any row, however broken.",
    ],
    goals: [
      "The same row always gives the same answer, alone or in a crowd.",
      "One bad row never takes down the others.",
      "What was learned can be saved, read by a person and loaded again.",
    ],
    must: [
      "`Pipeline(numbers, categories).fit(rows, y, ridge=1.0)` learns each number's median, mean and spread, the known categories, and the weights of a ridge regression. It returns itself.",
      "Numbers: a value that's missing, not a number, NaN or infinite becomes the **training median**, and is then scaled with the training mean and spread. A spread of 0 counts as 1.",
      "Categories become one column per value seen in training, sorted. An unseen value gives zeros in all of them.",
      "`predict(rows)` returns a list of floats. Missing columns and extra columns are both fine. It learns nothing.",
      "`to_json()` and `Pipeline.from_json(text)` round-trip exactly. Predicting before fitting raises `RuntimeError`.",
    ],
    theory: [
      h("Learn once, apply for ever"),
      p(
        "Everything the pipeline **learns** (medians, means, categories, weights) comes from training rows, in `fit`. `predict` only **applies** it. If `predict` works out a fresh average, answers depend on the neighbours.",
      ),
      h("Ridge in one line"),
      py(
        "w = np.linalg.solve(X.T @ X + penalty, X.T @ y)",
        "penalty is ridge × identity, with 0 for the intercept's place",
      ),
      p(
        "The first column of X is all ones: the intercept. Don't punish it, or the whole prediction is dragged towards zero.",
      ),
      list([
        "Median, not mean, for gaps: one shop of 900 staff doesn't move it.",
        'Numbers sometimes arrive as text: `"12"` is fine, `"twelve"` isn\'t.',
      ]),
      warn("JSON has no NaN and no numpy types. Turn numbers into plain floats before saving."),
    ],
    client: [
      [
        "What broke on Monday",
        "monday, broke, down, outage, crash, happened",
        "An empty age and a new city. Two rows out of 9,000, and all 9,000 got nothing.",
      ],
      [
        "Strange answers",
        "different, strange, same shop, changes, average",
        "The same shop asked twice and got two numbers. Our sellers stopped trusting it that day.",
      ],
      [
        "New cities",
        "new city, city, unseen, open",
        "Two a month. A rough guess is fine at first.",
      ],
      [
        "Who reads the file",
        "file, save, read, json, audit",
        "Our auditor. She must be able to open what the model learned. No pickles.",
      ],
    ],
    data: [
      [
        "data/train.json",
        "Eight shops used for training.",
        {
          age: "Years open. Can be missing.",
          staff: "People working there.",
          city: "Where it is.",
        },
        [
          ["age", "staff", "city", "orders"],
          ["2", "3", "Pune", "31"],
          ["10", "8", "Delhi", "92"],
          ["(missing)", "4", "Pune", "44"],
        ],
      ],
      [
        "data/monday.json",
        "The rows that broke it.",
        { age: "Empty, text, or far too large.", city: "One nobody has seen." },
        [
          ["age", "staff", "city"],
          ["(missing)", "5", "Surat"],
          ['"twelve"', '"6"', "Pune"],
        ],
      ],
    ],
    look: ["Which values are missing, and in how many different ways."],
    ignore: ["Columns the model wasn't told about, such as `owner`."],
    traps: [
      '`float("nan")` works without an error and then spoils every sum.',
      "`True` turns into 1.0. It isn't an age.",
      "`staff` may be the same for all training rows: a spread of 0.",
    ],
    examples: [
      [
        '{"staff": 5, "city": "Surat"}',
        "A sensible number: median age, no city effect",
        "Nothing is learned from this row, and nothing crashes.",
      ],
      [
        "The same shop alone, and among 500 others",
        "Exactly the same number",
        "Because predict only applies what fit learned.",
      ],
    ],
    bad: [
      'ages = [r["age"] or mean(ages_today) for r in rows]',
      "Today's average depends on today's shops. And `0 or mean` replaces a real 0, a shop that opened this week.",
    ],
    play: [
      [
        "Crash on the first gap",
        'float(row["age"])',
        [["Monday", "TypeError: float() argument must be … not NoneType", 0, 1, true]],
        "One empty field, and nobody gets an answer.",
      ],
      [
        "Fill with today's average",
        "mean of the rows that came in",
        [
          ["Shop A, asked alone", "61.2", 0, 2],
          ["Shop A, asked with others", "48.9", 0, 2, true],
        ],
        "No crash, and now the answers can't be trusted.",
      ],
      [
        "Fill with the training median",
        "median kept from fit",
        [
          ["Shop A, asked alone", "57.4", 0, 2],
          ["Shop A, asked with others", "57.4", 0, 2],
        ],
        "The same shop, the same answer.",
      ],
    ],
    needs: [
      ["Training data", ["data"], "train", "Everything is learned here."],
      ["A fit step that learns", ["app"], "fit, learn", "It happens once."],
      ["A saved file", ["data", "memory"], "json, saved, file", "What was learned, readable."],
      ["A predict step that only applies", ["app"], "predict, apply", "It learns nothing."],
      ["A rule for broken values", ["check"], "", "Gaps, text and new cities."],
    ],
    board: [
      ["data:Training rows", "app:fit learns", "memory:Saved as JSON", "app:predict applies"],
      ["user:Monday's shops", "check:Gaps and new cities"],
    ],
    arrows: [["Gaps and new cities", "predict applies"]],
    files: {
      "main.py": `
"""Trains on clean shops, then meets Monday. Press Run."""
import json

from pipeline import Pipeline

with open("data/train.json", encoding="utf-8") as handle:
    TRAIN = json.load(handle)
with open("data/monday.json", encoding="utf-8") as handle:
    MONDAY = json.load(handle)

ORDERS = [row["orders"] for row in TRAIN]
model = Pipeline(numbers=["age", "staff"], categories=["city"]).fit(TRAIN, ORDERS)
for row, guess in zip(MONDAY, model.predict(MONDAY)):
    print(row, "->", round(guess, 1))
`,
      "pipeline.py": `
"""Learns once from training rows, then answers for any row."""
import json
import math

import numpy as np


def number(value):
    """The value as a float, or None when it isn't a usable number."""
    # Your turn: None, text, NaN, infinity and True all need thought.
    return float(value)


class Pipeline:
    def __init__(self, numbers, categories):
        self.numbers = list(numbers)
        self.categories = list(categories)
        self.learned = None

    def fit(self, rows, y, ridge=1.0):
        return self

    def predict(self, rows):
        return [0.0 for _ in rows]

    def to_json(self):
        return "{}"

    @classmethod
    def from_json(cls, text):
        return cls([], [])
`,
      "data/train.json": `
[
  {"age": 2, "staff": 3, "city": "Pune", "orders": 31},
  {"age": 10, "staff": 8, "city": "Delhi", "orders": 92},
  {"staff": 4, "city": "Pune", "orders": 44},
  {"age": 5, "staff": 5, "city": "Pune", "orders": 52},
  {"age": 7, "staff": 9, "city": "Delhi", "orders": 95},
  {"age": 1, "staff": 2, "city": "Nagpur", "orders": 18},
  {"age": 12, "staff": 6, "city": "Nagpur", "orders": 63},
  {"age": 4, "staff": 7, "city": "Delhi", "orders": 78}
]
`,
      "data/monday.json": `
[
  {"age": null, "staff": 5, "city": "Surat", "owner": "Leela"},
  {"age": "twelve", "staff": "6", "city": "Pune"},
  {"staff": 4},
  {}
]
`,
    },
    solution: {
      "pipeline.py": `
"""Learns once from training rows, then answers for any row."""
import json
import math

import numpy as np


def number(value):
    """The value as a float, or None when it isn't a usable number."""
    if value is None or isinstance(value, bool):
        return None
    try:
        result = float(value)
    except (TypeError, ValueError):
        return None
    return result if math.isfinite(result) else None


class Pipeline:
    def __init__(self, numbers, categories):
        self.numbers = list(numbers)
        self.categories = list(categories)
        self.learned = None

    def _table(self, rows):
        """Rows as numbers, using only what was learned."""
        out = np.ones((len(rows), 1 + len(self.numbers) + sum(len(v) for v in self.learned["values"].values())))
        for r, row in enumerate(rows):
            col = 1
            for name in self.numbers:
                stats = self.learned["stats"][name]
                value = number(row.get(name))
                value = stats["median"] if value is None else value
                out[r, col] = (value - stats["mean"]) / stats["spread"]
                col += 1
            for name in self.categories:
                for known in self.learned["values"][name]:
                    out[r, col] = float(row.get(name) == known)
                    col += 1
        return out

    def fit(self, rows, y, ridge=1.0):
        stats = {}
        for name in self.numbers:
            seen = [v for v in (number(row.get(name)) for row in rows) if v is not None]
            median = float(np.median(seen)) if seen else 0.0
            filled = [median if (v := number(row.get(name))) is None else v for row in rows]
            stats[name] = {
                "median": median,
                "mean": float(np.mean(filled)),
                "spread": float(np.std(filled)) or 1.0,
            }
        values = {
            name: sorted({row[name] for row in rows if isinstance(row.get(name), str)})
            for name in self.categories
        }
        self.learned = {"stats": stats, "values": values, "weights": None}
        X = self._table(rows)
        penalty = ridge * np.eye(X.shape[1])
        penalty[0, 0] = 0  # the intercept isn't punished
        weights = np.linalg.solve(X.T @ X + penalty, X.T @ np.asarray(y, dtype=float))
        self.learned["weights"] = [float(w) for w in weights]
        return self

    def predict(self, rows):
        if self.learned is None:
            raise RuntimeError("Fit the pipeline, or load a saved one, before predicting.")
        if not rows:
            return []
        return [float(v) for v in self._table(rows) @ np.array(self.learned["weights"])]

    def to_json(self):
        return json.dumps({"numbers": self.numbers, "categories": self.categories, "learned": self.learned}, indent=1)

    @classmethod
    def from_json(cls, text):
        saved = json.loads(text)
        made = cls(saved["numbers"], saved["categories"])
        made.learned = saved["learned"]
        return made
`,
    },
    visible: [
      [
        "Good rows get sensible guesses",
        `
guesses = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS, ridge=0.1).predict(TRAIN)
check(max(abs(g - o) for g, o in zip(guesses, ORDERS)) < 12, "the guesses should be close to the real orders", None, guesses)
`,
      ],
      [
        "Monday doesn't crash it",
        `
guesses = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS).predict(MONDAY)
expect_equal(len(guesses), 4)
check(all(10 < g < 110 for g in guesses), "every guess should be sane", None, guesses)
`,
      ],
      [
        "A shop gets the same answer alone and in a crowd",
        `
model = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS)
shop = {"age": None, "staff": 5, "city": "Pune"}
expect_equal(model.predict([shop])[0], model.predict([{"age": 90, "staff": 40}, shop])[1])
`,
      ],
    ],
    hidden: [
      [
        "Unusable numbers all count as missing",
        `
model = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS)
gap = model.predict([{"staff": 5, "city": "Pune"}])[0]
for bad in (None, "twelve", "", float("nan"), float("inf"), True, [3]):
    expect_equal(model.predict([{"age": bad, "staff": 5, "city": "Pune"}])[0], gap, f"age={bad!r}")
`,
      ],
      [
        "The gap is filled with the training median, and 0 is a real value",
        `
model = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS)
expect_close(model.predict([{"staff": 5}])[0], model.predict([{"age": 5, "staff": 5}])[0])
check(model.predict([{"age": 0, "staff": 5}]) != model.predict([{"staff": 5}]), "an age of 0 isn't missing")
`,
      ],
      [
        "A constant column doesn't divide by zero",
        `
rows = [{"n": 4, "c": "a"}, {"n": 4, "c": "b"}, {"n": 4, "c": "a"}]
guess = Pipeline(["n"], ["c"]).fit(rows, [1, 2, 1]).predict([{"n": 9, "c": "a"}])[0]
check(guess == guess and abs(guess) < 100, "no NaN, no infinity", None, guess)
`,
      ],
      [
        "Saved and loaded, it gives exactly the same answers",
        `
model = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS)
again = Pipeline.from_json(model.to_json())
expect_equal(again.predict(MONDAY), model.predict(MONDAY))
import json as _json
_json.loads(model.to_json(), parse_constant=lambda c: check(False, "NaN isn't JSON"))
`,
      ],
      [
        "Predicting first is refused, and predicting changes nothing",
        `
try:
    Pipeline(["age"], []).predict([{}])
    check(False, "should raise RuntimeError")
except RuntimeError:
    pass
model = Pipeline(["age", "staff"], ["city"]).fit(TRAIN, ORDERS)
before = model.to_json(); model.predict(MONDAY)
expect_equal(model.to_json(), before)
`,
      ],
      [
        "The intercept isn't punished",
        `
rows = [{"n": i % 2} for i in range(40)]
guesses = Pipeline(["n"], []).fit(rows, [100.0] * 40, ridge=1000).predict(rows)
check(abs(guesses[0] - 100) < 0.5, "a huge ridge shouldn't drag the average to zero", 100, guesses[0])
`,
      ],
      [
        "No rows give no answers",
        `
expect_equal(Pipeline(["age"], []).fit(TRAIN, ORDERS).predict([]), [])
`,
      ],
    ],
    hints: [
      'Write `number` first and test it on None, "twelve", NaN and True. Everything else stands on it.',
      "Make one method that turns rows into a table using only `self.learned`, and use it in both `fit` and `predict`.",
      "Build the penalty as `ridge * np.eye(n)` and set its first entry to 0. Turn weights into plain floats before saving.",
    ],
    mistakes: [
      "Working out a mean or median inside `predict`.",
      "`value or median`, which replaces a real 0.",
      "Letting NaN through: every later sum becomes NaN.",
      "Punishing the intercept.",
    ],
    ask: [
      [
        "missing, median, none, gap, nan",
        "Learn the median in `fit` from usable values only. In `predict`, use it when `number()` gives None.",
      ],
      [
        "category, city, unseen, one-hot",
        "One column for each value seen in training. A new city matches none, so its columns are all 0.",
      ],
      [
        "ridge, solve, intercept, weights",
        "`np.linalg.solve(X.T @ X + penalty, X.T @ y)`. Put a 0 in the penalty for the column of ones.",
      ],
      [
        "json, save, load",
        "Keep what was learned as plain dictionaries, lists and floats. numpy numbers must become `float`.",
      ],
      [
        "spread, scale, zero",
        "If the standard deviation is 0, use 1: the column then becomes all zeros instead of NaN.",
      ],
    ],
    plan: [
      "Write `number`, which says None for anything unusable.",
      "In `fit`, learn medians, means, spreads and categories from training rows.",
      "Write one table-building method used by both `fit` and `predict`.",
      "Solve the ridge regression without punishing the intercept.",
      "Save and load as plain JSON, and refuse to predict before fitting.",
    ],
    changes: [
      {
        title: "Read numbers safely",
        code: `
    if not value:
        return None
    try:
        return float(value)
    except ValueError:
        return None
`,
        replaces: [
          "# Your turn: None, text, NaN, infinity and True all need thought.",
          "return float(value)",
        ],
        note: "Empty or unreadable values become None.",
        flaw: "`not value` is true for 0, so a shop that opened this week is treated as missing. NaN and True still get through, and a list raises TypeError.",
      },
      {
        title: "Save as JSON",
        code: `
        return json.dumps({"numbers": self.numbers, "categories": self.categories, "learned": self.learned}, indent=1)
`,
        replaces: ['return "{}"'],
        note: "Writes everything that was learned as readable JSON.",
      },
    ],
    defend: [
      [
        "Why must the median come from training data and not from today's rows?",
        [
          [
            "Otherwise the same shop gets different answers",
            "different answer*",
            "depends on",
            "same shop",
            "neighbour*",
            "others",
            "changes",
          ],
          [
            "The model learned with the training values",
            "learned with",
            "trained",
            "training",
            "same as in training",
            "consistent",
          ],
        ],
        "If it came from today's rows, the same shop would get different answers depending on who else asked. The model was trained with the training median, so it should meet the same value in use.",
      ],
      [
        "A shop in an unseen city gets zeros in every city column. What does that prediction mean?",
        [
          [
            "It uses only the other facts, with no city effect",
            "no city effect",
            "other",
            "without",
            "staff",
            "average city",
            "baseline",
          ],
          [
            "It's a rough guess, so flag it or retrain",
            "rough",
            "flag",
            "warn*",
            "retrain",
            "less sure",
            "log",
            "monitor*",
          ],
        ],
        "It means: judge this shop by its staff and age, with no city effect. That's a rough guess, so I'd flag it, count how many there are, and retrain once the new city has enough orders.",
      ],
      [
        "What would you watch in production so the next Monday isn't a surprise?",
        [
          [
            "The share of missing or unseen values",
            "missing",
            "unseen",
            "share",
            "new cit*",
            "gaps",
            "how many",
          ],
          [
            "Predictions or errors against real orders",
            "real orders",
            "error*",
            "prediction*",
            "compare",
            "average guess",
            "distribution",
          ],
        ],
        "I'd watch the share of missing and unseen values in every column, with an alarm when it jumps, and compare predictions with real orders each week. Monday's two broken rows would have shown up on Sunday.",
      ],
    ],
  }),
];
