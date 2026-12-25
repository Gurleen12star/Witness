import { formula, h, p, py, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the Research path: claims that hold, comparisons that are fair, and honest confidence. */
export const researchRounds: BuiltRound[] = [
  brief({
    id: "sim-lucky-seed",
    role: "research_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "The Lucky Seed",
    company: "Tarka Labs",
    hook: "A new trick gives +1.8%. Or was it a lucky random start? Write the check every paper should pass.",
    skills: ["experiments", "variance", "paired comparisons", "honest tables"],
    story: [
      "**Tarka Labs** wants to publish a new way to train small language models. The draft says “improves accuracy from 71.2 to 73.0”.",
      "A reviewer asks one question: “How many seeds?” Silence. It was one run of each. With another random start, the old method reached 73.4.",
      "You write `claims.py`: averages with their spread, a comparison that pairs the runs, and a table that only makes bold what deserves it.",
    ],
    goals: [
      "A claim in the paper is true on another computer too.",
      "The table shows how much the numbers wobble.",
    ],
    must: [
      '`summary(runs)` returns `{"mean", "sd", "n"}`, using the sample standard deviation (n − 1), and `sd` None for a single run. No runs raise `ValueError`.',
      '`paired(old, new)` compares runs with the **same seeds**: dictionaries `{seed: score}`. It uses only the seeds both have, and returns `{"gain", "low", "high", "wins", "n"}`. The interval is gain ± t × sd ÷ √n of the differences. Fewer than 2 common seeds raise `ValueError`.',
      "t for 95% comes from `T95`, by n − 1. Beyond the table, use 1.96.",
      '`claim(result, matters=0)` returns `"better"` when the whole interval is above `matters`, `"worse"` when it\'s all below `-matters`, and `"not shown"` otherwise.',
      "`table(methods)` takes `{name: {seed: score}}` and returns lines such as `ours: **73.0 ± 0.4** (5)`, best average first (ties by name). Bold goes to the best and to every method that `paired` can't tell from it. One run shows `± ?`. A method with fewer than 2 seeds in common with the best is never bold.",
    ],
    theory: [
      h("A seed is a dice roll"),
      p(
        "Training begins with random numbers and shuffles the data at random. Change the seed and the same method gives another score. Often the seeds differ by more than the methods do.",
      ),
      h("Pair the runs"),
      p(
        "Seed 3 may be a good start for both methods, and seed 4 a bad one. Compare them **seed by seed** and that luck cancels out. What's left is the difference between the methods.",
      ),
      formula("gain ± t × sd(differences) / √n"),
      h("Why t and not 1.96"),
      p(
        "With 5 runs you hardly know how much the scores wobble, so the interval must be wider. For 5 runs t is 2.78, for 30 it's 2.05.",
      ),
      warn(
        "“Best of 5 seeds” against “average of 5 seeds” isn't a comparison. Neither is stopping at the first seed where yours wins.",
      ),
    ],
    client: [
      [
        "What the paper claims",
        "claim, paper, draft, says, 73",
        "“From 71.2 to 73.0.” One run each. I was so pleased that I didn't ask.",
      ],
      [
        "How many runs we can afford",
        "runs, seeds, afford, gpu, money, how many",
        "Five for each method. Each run is three hours on our only card.",
      ],
      [
        "What difference matters",
        "matter, enough, small, half, useful",
        "Below half a point nobody would change their code for it.",
      ],
      [
        "What the reviewer wants",
        "reviewer, wants, accept, table",
        "Averages, spread, the same seeds for all, and no bold numbers that don't deserve it.",
      ],
    ],
    data: [
      [
        "data/runs.json",
        "Scores for four methods, by seed.",
        {
          method: "How the model was trained.",
          seed: "The random start.",
          score: "Accuracy on the test set, in %.",
        },
        [
          ["method", "seed 1", "seed 2", "seed 3", "seed 4", "seed 5"],
          ["old", "71.2", "73.4", "72.0", "72.9", "71.5"],
          ["ours", "73.0", "74.9", "73.5", "74.8", "73.2"],
        ],
      ],
    ],
    look: ["Each column, from top to bottom. A good seed is good for both."],
    ignore: ["The single best number in the file."],
    traps: [
      "`noisy` has the highest single run and wobbles the most.",
      "`late` ran with other seeds, so it can't be paired properly.",
    ],
    examples: [
      [
        "old 71.2, 73.4, 72.0 and ours 73.0, 74.9, 73.5",
        "gain 1.6, every seed a win",
        "Although old's best run beats ours' worst.",
      ],
      ["one run of each", "ValueError", "One pair says nothing about wobble."],
    ],
    bad: [
      "max(ours) > max(old)",
      "The luckier of two lucky runs. Try more seeds and the winner changes.",
    ],
    play: [
      [
        "One seed",
        "Train both once",
        [
          ["old", "71.2", 0, 1],
          ["ours", "73.0, so +1.8!", 0, 1, true],
        ],
        "With seed 2 for old and seed 1 for ours, old wins.",
      ],
      [
        "Five seeds, averages",
        "Compare two averages",
        [
          ["old", "72.2 ± 0.9", 0, 1],
          ["ours", "73.9 ± 0.9", 0, 1],
        ],
        "The spreads overlap. Is it real?",
      ],
      [
        "Five seeds, paired",
        "Difference for each seed",
        [
          ["differences", "+1.8 +1.5 +1.5 +1.9 +1.7", 0, 1],
          ["gain", "1.7, between 1.5 and 1.9", 0, 1],
        ],
        "Once the luck of the seed is gone, the gain is very steady.",
      ],
    ],
    needs: [
      [
        "The question or claim",
        ["user", "note", "human"],
        "claim, question",
        "Written down before the runs.",
      ],
      ["The same seeds for each method", ["app", "check"], "seed", "So luck cancels out."],
      ["The training runs", ["model"], "", "Old and new."],
      ["The scores", ["data"], "", "All of them, not the best."],
      ["The paired check", ["check"], "pair, interval", "Before any bold number."],
    ],
    board: [
      [
        "human:Claim to test",
        "app:Same 5 seeds for all",
        "model:Train old and new",
        "data:All the scores",
        "check:Paired interval above 0.5",
      ],
    ],
    files: {
      "main.py": `
"""Checks the claim in the draft. Press Run."""
import json

from claims import claim, paired, summary, table

with open("data/runs.json", encoding="utf-8") as handle:
    RUNS = {name: {int(seed): score for seed, score in runs.items()} for name, runs in json.load(handle).items()}

if __name__ == "__main__":
    result = paired(RUNS["old"], RUNS["ours"])
    print({k: round(v, 2) for k, v in result.items()}, "->", claim(result, 0.5))
    result = paired(RUNS["old"], RUNS["noisy"])
    print({k: round(v, 2) for k, v in result.items()}, "->", claim(result, 0.5))
    print(table(RUNS))
`,
      "claims.py": `
"""Is it better, or was it the seed?"""
from math import sqrt
from statistics import mean, stdev

# How far a 95% interval reaches, by the number of runs minus 1.
T95 = {1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 14: 2.145, 19: 2.093, 29: 2.045}


def summary(runs):
    # Your turn: mean, spread and number of runs.
    return {"mean": max(runs), "sd": 0.0, "n": len(runs)}


def paired(old, new):
    return {"gain": 0.0, "low": 0.0, "high": 0.0, "wins": 0, "n": 0}


def claim(result, matters=0):
    return "better"


def table(methods):
    return ""
`,
      "data/runs.json": `
{
  "old": {"1": 71.2, "2": 73.4, "3": 72.0, "4": 72.9, "5": 71.5},
  "ours": {"1": 73.0, "2": 74.9, "3": 73.5, "4": 74.8, "5": 73.2},
  "noisy": {"1": 69.1, "2": 77.6, "3": 72.8, "4": 75.9, "5": 70.6},
  "late": {"11": 74.4, "12": 73.6}
}
`,
    },
    solution: {
      "claims.py": `
"""Is it better, or was it the seed?"""
from math import sqrt
from statistics import mean, stdev

# How far a 95% interval reaches, by the number of runs minus 1.
T95 = {1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 14: 2.145, 19: 2.093, 29: 2.045}


def _t95(free):
    if free > max(T95):
        return 1.96
    # Between two entries, take the one for fewer runs: rather too wide than too narrow.
    return T95[max(known for known in T95 if known <= free)]


def summary(runs):
    if not runs:
        raise ValueError("there are no runs")
    return {"mean": mean(runs), "sd": stdev(runs) if len(runs) > 1 else None, "n": len(runs)}


def paired(old, new):
    seeds = sorted(old.keys() & new.keys())
    if len(seeds) < 2:
        raise ValueError("at least two seeds in common are needed")
    differences = [new[seed] - old[seed] for seed in seeds]
    gain, n = mean(differences), len(differences)
    reach = _t95(n - 1) * stdev(differences) / sqrt(n)
    return {"gain": gain, "low": gain - reach, "high": gain + reach, "wins": sum(d > 0 for d in differences), "n": n}


def claim(result, matters=0):
    if result["low"] > matters:
        return "better"
    if result["high"] < -matters:
        return "worse"
    return "not shown"


def _level_with(best, other):
    try:
        return claim(paired(other, best)) == "not shown"
    except ValueError:
        return False  # it can't be compared, so it earns nothing


def table(methods):
    rows = sorted(((name, summary(list(runs.values()))) for name, runs in methods.items()), key=lambda r: (-r[1]["mean"], r[0]))
    lines = []
    for name, found in rows:
        spread = "?" if found["sd"] is None else f"{found['sd']:.1f}"
        text = f"{found['mean']:.1f} ± {spread}"
        best = rows[0][0]
        if name == best or _level_with(methods[best], methods[name]):
            text = f"**{text}**"
        lines.append(f"{name}: {text} ({found['n']})")
    return "\\n".join(lines)
`,
    },
    visible: [
      [
        "Mean and spread",
        `
out = summary([71.2, 73.4, 72.0, 72.9, 71.5])
expect_close([out["mean"], out["sd"]], [72.2, 0.930], tol=1e-2)
expect_equal(summary([5])["sd"], None)
`,
      ],
      [
        "Seed by seed, the gain is steady",
        `
out = paired(RUNS["old"], RUNS["ours"])
expect_close([out["gain"], out["low"], out["high"]], [1.68, 1.458, 1.902], tol=1e-2)
expect_equal((out["wins"], out["n"], claim(out, 0.5)), (5, 5, "better"))
`,
      ],
      [
        "A wobbly method isn't shown to be better",
        `
expect_equal(claim(paired(RUNS["old"], RUNS["noisy"]), 0.5), "not shown")
`,
      ],
    ],
    hidden: [
      [
        "Only common seeds are compared, by seed and not by place",
        `
out = paired({1: 10, 2: 20, 9: 0}, {2: 21, 1: 12, 7: 99})
expect_equal((out["n"], out["gain"], out["wins"]), (2, 1.5, 2))
`,
      ],
      [
        "Too little to compare is refused",
        `
for call in (lambda: summary([]), lambda: paired({1: 1}, {1: 2}), lambda: paired({1: 1, 2: 1}, {3: 2, 4: 2})):
    try:
        call(); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
      [
        "The interval uses the right t",
        `
old = {i: 0 for i in range(12)}; new = {i: i % 2 for i in range(12)}
out = paired(old, new)
expect_close(out["high"] - out["gain"], 2.262 * 0.5222 / 12 ** 0.5, tol=1e-2)
many_old = {i: 0 for i in range(40)}; many_new = {i: i % 2 for i in range(40)}
out = paired(many_old, many_new)
expect_close(out["high"] - out["gain"], 1.96 * 0.5064 / 40 ** 0.5, tol=1e-2)
`,
      ],
      [
        "Real but too small, and worse",
        `
expect_equal([claim({"low": 0.1, "high": 0.3}, 0.5), claim({"low": 0.1, "high": 0.3}), claim({"low": -3, "high": -1}, 0.5), claim({"low": -3, "high": 0.1})], ["not shown", "better", "worse", "not shown"])
`,
      ],
      [
        "Bold only for what deserves it",
        `
lines = table(RUNS).split("\\n")
expect_equal([line.split(":")[0] for line in lines], ["late", "ours", "noisy", "old"])
expect_equal(["**" in line for line in lines], [True, False, False, False])
lines = table({k: RUNS[k] for k in ("old", "ours", "noisy")}).split("\\n")
expect_equal(lines[0], "ours: **73.9 ± 0.9** (5)")
expect_equal(["**" in line for line in lines], [True, True, False])
`,
      ],
      [
        "One run shows a question mark",
        `
expect_equal(table({"a": {1: 50.0}}), "a: **50.0 ± ?** (1)")
`,
      ],
    ],
    hints: [
      "`old.keys() & new.keys()` gives the common seeds. Work with one difference for each.",
      "`stdev` from the standard library already divides by n − 1.",
      "In `table`, a method is bold if it's the best or if `paired` against the best says “not shown”.",
    ],
    mistakes: [
      "Comparing the best run of each.",
      "Pairing by position in a list when a seed is missing.",
      "Making the highest number bold and nothing else, as if the rest were proven worse.",
    ],
    ask: [
      [
        "pair, seed, common",
        "Take the seeds both have, subtract old from new for each, and forget the rest.",
      ],
      [
        "t, interval, 95",
        "t for n − 1, times the standard deviation of the differences, divided by √n.",
      ],
      ["claim, matters, better", "The whole interval must be above the difference that matters."],
      ["table, bold", "The best is bold, and so is every method that can't be told from it."],
    ],
    plan: [
      "Summarise runs honestly, with n.",
      "Pair by seed and work out an interval.",
      "Turn the interval into a claim.",
      "Build the table, with bold only where it's deserved.",
    ],
    changes: [
      {
        title: "Compare the methods",
        within: "paired",
        replaces: ['return {"gain": 0.0, "low": 0.0, "high": 0.0, "wins": 0, "n": 0}'],
        code: `
    differences = [b - a for a, b in zip(old.values(), new.values())]
    gain, n = mean(differences), len(differences)
    reach = 1.96 * stdev(differences) / sqrt(n)
    return {"gain": gain, "low": gain - reach, "high": gain + reach, "wins": sum(d > 0 for d in differences), "n": n}
`,
        note: "Subtracts run by run and builds a 95% interval.",
        flaw: "It pairs by **position**, so one missing seed shifts all the others. And 1.96 is for many runs: with 5 it makes the interval a third too narrow.",
      },
      {
        title: "Summarise the runs",
        within: "summary",
        replaces: [
          "# Your turn: mean, spread and number of runs.",
          'return {"mean": max(runs), "sd": 0.0, "n": len(runs)}',
        ],
        code: `
    if not runs:
        raise ValueError("there are no runs")
    return {"mean": mean(runs), "sd": stdev(runs) if len(runs) > 1 else None, "n": len(runs)}
`,
        note: "The average instead of the best run, and no invented spread for a single one.",
      },
    ],
    defend: [
      [
        "The two spreads overlap. How can you still say that ours is better?",
        [
          [
            "The spread comes from the seeds, and they hit both alike",
            "same seed*",
            "both",
            "alike",
            "good start",
            "luck of the seed",
            "cancel*",
          ],
          [
            "The differences are all positive and steady",
            "difference*",
            "every seed",
            "all five",
            "steady",
            "always",
            "pair*",
          ],
        ],
        "The spread shows how lucky the seeds were, and the same seeds were used for both. For each seed, ours is between 1.5 and 1.9 better. The luck cancels out, and the difference stays.",
      ],
      [
        "Your colleague ran 12 ideas and reports the one with an interval above 0. What do you say?",
        [
          [
            "With many tries, one looks good by luck",
            "luck",
            "many",
            "12",
            "chance",
            "by accident",
            "twenty",
            "one in",
          ],
          [
            "Run it again with fresh seeds, and report all 12",
            "again",
            "fresh",
            "new seeds",
            "report all",
            "repeat",
            "correct*",
            "confirm",
          ],
        ],
        "With 12 ideas, there's a good chance that one looks better by luck alone. I'd run that one again with fresh seeds before believing it, and the paper should say that we tried 12.",
      ],
      [
        "You can afford ten runs. Five seeds for two methods, or one seed for ten methods?",
        [
          [
            "Five seeds for two, if we want to claim something",
            "five",
            "two methods",
            "claim",
            "publish",
            "prove",
            "sure",
          ],
          [
            "Ten methods only to choose what to look at",
            "ten",
            "explore",
            "search",
            "first look",
            "ideas",
            "choose",
            "screen",
          ],
        ],
        "For a claim, five seeds of two methods: otherwise I can't tell luck from progress. One run each of ten methods is fine for a first look, to choose which two deserve the five seeds.",
      ],
    ],
  }),
  brief({
    id: "sim-what-did-the-work",
    role: "research_engineer",
    difficulty: "medium",
    minutes: 80,
    title: "Which Part Did the Work?",
    company: "Tarka Labs",
    hook: "Three new ideas together give +4 points. Find out which of them earned it, and which came along for the ride.",
    skills: ["ablation studies", "interactions", "Shapley values", "experiment design"],
    story: [
      "The new model has three changes: a **cleaned** dataset, a **longer** training schedule and a clever new **loss**. Together they add 4 points. The title of the paper is about the loss.",
      "A student asks what happens without the loss. Nobody had tried. It turns out: nearly nothing changes. The boring data cleaning did most of the work.",
      "You write `ablate.py`: which runs are needed, what each part adds, and whether parts help or disturb each other.",
    ],
    goals: [
      "Credit goes to what earned it.",
      "No run is wasted, and no comparison changes two things at once.",
    ],
    must: [
      'Scores are `{frozenset(parts): score}`. `runs_needed(parts, plan)` returns the sets to train, without repeats, smaller first, then in alphabetical order: `"remove"` = nothing, everything, and everything minus one. `"add"` = nothing, everything, and each part alone. `"all"` = every combination.',
      "`missing(scores, parts, plan)` returns the runs that are still needed.",
      "`remove_one(scores, parts)` returns `{part: full − (full without the part)}`, and `add_one(scores, parts)` returns `{part: (only the part) − nothing}`. A missing run raises `KeyError` naming the parts.",
      "`shapley(scores, parts)` returns each part's fair share: the average, over all orders in which the parts could be added, of what it adds at that moment. The shares add up to full − nothing.",
      "`together(scores, a, b, rest=())` returns how much more the two give together than separately, on top of `rest`: s(rest+a+b) − s(rest+a) − s(rest+b) + s(rest).",
    ],
    theory: [
      h("Ablation"),
      p(
        "Take one part away and see what breaks. If nothing does, the part wasn't needed, however clever it is.",
      ),
      h("Removing and adding can disagree"),
      p(
        "Two parts that repair the **same** problem: remove one, and the other still does it. So removing says “neither matters”, while adding says “each matters a lot”. Both are true. You need to know which question you asked.",
      ),
      h("Fair shares"),
      p(
        "Three friends push a car. How much did each one push? Let them join in every possible order, note what each adds when joining, and average. That's the **Shapley value**. It costs all 2ⁿ runs, so it's for a few parts only.",
      ),
      py(
        "from itertools import permutations\nlist(permutations('ab'))   # [('a', 'b'), ('b', 'a')]",
        "Every order of joining",
      ),
      warn(
        "Change one thing at a time. If the run without the loss also used another learning rate, it answers no question at all.",
      ),
    ],
    client: [
      [
        "What the title says",
        "title, paper, claim, loss",
        "“A new loss for small models.” I'd rather change the title than be wrong about it.",
      ],
      [
        "How many runs are possible",
        "runs, how many, cost, afford, time",
        "Eight, if we must. Three parts, eight combinations. With five parts it wouldn't work any more.",
      ],
      [
        "Why it needed all three",
        "why, three, together, need",
        "Each came from someone else in the team, and everyone wanted theirs in.",
      ],
      [
        "What readers do with it",
        "reader, use, copy, others, do with",
        "They'll copy the part that's worth it. If we tell them the wrong one, they lose weeks.",
      ],
    ],
    data: [
      [
        "data/scores.json",
        "All eight combinations, averages of 5 seeds.",
        { parts: "Which changes were switched on.", score: "Accuracy in %." },
        [
          ["parts", "score"],
          ["none", "70.0"],
          ["clean", "73.0"],
          ["loss", "71.5"],
          ["clean + loss", "73.2"],
          ["clean + longer + loss", "74.0"],
        ],
      ],
    ],
    look: ["`none` and the full set. Every share comes from the gap between them."],
    ignore: ["Which part is the newest or the cleverest."],
    traps: [
      "`loss` alone gives +1.5, but on top of `clean` only +0.2.",
      "The keys are sets: `clean+loss` and `loss+clean` are the same run.",
    ],
    examples: [
      [
        "remove_one",
        "clean 1.7, longer 0.8, loss 0.1",
        "Without the loss, the full model loses a tenth of a point.",
      ],
      ["together(clean, loss)", "−1.3", "Below zero: they repair the same mistakes."],
    ],
    bad: [
      "“Our loss gives +1.5 points”, in a paper that also cleans the data",
      "It's true without cleaning. In the recipe you're recommending, it's worth 0.1.",
    ],
    play: [
      [
        "Only the full model",
        "nothing against everything",
        [
          ["Gain", "+4.0", 0, 1],
          ["Because of", "the loss, says the title", 0, 1, true],
        ],
        "Four points, and no evidence for whose.",
      ],
      [
        "Remove one at a time",
        "Four extra runs at most",
        [
          ["clean", "1.7", 0, 1],
          ["longer", "0.8", 0, 1],
          ["loss", "0.1", 0, 1],
        ],
        "It adds up to 2.6, not 4. The rest is shared between parts that overlap.",
      ],
      [
        "Fair shares",
        "All eight runs",
        [
          ["clean", "2.3", 0, 1],
          ["longer", "0.9", 0, 1],
          ["loss", "0.8", 0, 1],
        ],
        "Now it adds up to 4.0, and the title has to change.",
      ],
    ],
    needs: [
      [
        "A starting point without the changes",
        ["app", "model", "data"],
        "nothing, base, start",
        "To measure from.",
      ],
      [
        "Runs that differ in one thing",
        ["app"],
        "one, combination, run",
        "Otherwise nothing can be concluded.",
      ],
      ["The scores", ["data"], "", "Averages over several seeds."],
      ["A check of overlap", ["check"], "overlap, together", "Parts can do the same job."],
      ["The paper's title", ["human", "note"], "title, paper", "What we tell others."],
    ],
    board: [
      [
        "app:Base without changes",
        "app:Combinations, one change apart",
        "model:Train each, 5 seeds",
        "data:Eight scores",
        "check:Overlap of two parts",
        "human:Title of the paper",
      ],
    ],
    files: {
      "main.py": `
"""Shares out the four points. Press Run."""
import json

from ablate import add_one, missing, remove_one, runs_needed, shapley, together

PARTS = ["clean", "longer", "loss"]
with open("data/scores.json", encoding="utf-8") as handle:
    SCORES = {frozenset(name.split("+")) - {"none"}: score for name, score in json.load(handle).items()}

if __name__ == "__main__":
    show = lambda shares: {part: round(value, 2) for part, value in shares.items()}
    print("runs for 'remove':", [sorted(r) for r in runs_needed(PARTS, "remove")])
    print("remove one:", show(remove_one(SCORES, PARTS)))
    print("add one   :", show(add_one(SCORES, PARTS)))
    print("fair share:", show(shapley(SCORES, PARTS)))
    print("clean and loss together:", round(together(SCORES, "clean", "loss"), 2))
`,
      "ablate.py": `
"""Which part did the work?"""
from itertools import combinations, permutations


def runs_needed(parts, plan):
    # Your turn: which sets have to be trained?
    return [frozenset(parts)]


def missing(scores, parts, plan):
    return []


def remove_one(scores, parts):
    return {part: 0.0 for part in parts}


def add_one(scores, parts):
    return {part: 0.0 for part in parts}


def shapley(scores, parts):
    return add_one(scores, parts)


def together(scores, a, b, rest=()):
    return 0.0
`,
      "data/scores.json": `
{
  "none": 70.0,
  "clean": 73.0,
  "longer": 70.9,
  "loss": 71.5,
  "clean+longer": 73.9,
  "clean+loss": 73.2,
  "longer+loss": 72.3,
  "clean+longer+loss": 74.0
}
`,
    },
    solution: {
      "ablate.py": `
"""Which part did the work?"""
from itertools import combinations, permutations


def runs_needed(parts, plan):
    everything = frozenset(parts)
    if plan == "remove":
        chosen = {frozenset(), everything, *(everything - {part} for part in parts)}
    elif plan == "add":
        chosen = {frozenset(), everything, *(frozenset([part]) for part in parts)}
    elif plan == "all":
        chosen = {frozenset(group) for size in range(len(parts) + 1) for group in combinations(parts, size)}
    else:
        raise ValueError(f"there's no plan called {plan!r}")
    return sorted(chosen, key=lambda run: (len(run), sorted(run)))


def missing(scores, parts, plan):
    return [run for run in runs_needed(parts, plan) if run not in scores]


def _score(scores, run):
    try:
        return scores[frozenset(run)]
    except KeyError:
        raise KeyError(f"no run with {', '.join(sorted(run)) or 'nothing'}") from None


def remove_one(scores, parts):
    full = _score(scores, parts)
    return {part: full - _score(scores, set(parts) - {part}) for part in parts}


def add_one(scores, parts):
    nothing = _score(scores, ())
    return {part: _score(scores, [part]) - nothing for part in parts}


def shapley(scores, parts):
    shares, orders = dict.fromkeys(parts, 0.0), list(permutations(parts))
    for order in orders:
        joined = set()
        for part in order:
            before = _score(scores, joined)
            joined.add(part)
            shares[part] += _score(scores, joined) - before
    return {part: share / len(orders) for part, share in shares.items()}


def together(scores, a, b, rest=()):
    rest = set(rest)
    return (
        _score(scores, rest | {a, b}) - _score(scores, rest | {a}) - _score(scores, rest | {b}) + _score(scores, rest)
    )
`,
    },
    visible: [
      [
        "The runs for each plan",
        `
expect_equal([sorted(r) for r in runs_needed(PARTS, "remove")], [[], ["clean", "longer"], ["clean", "loss"], ["longer", "loss"], ["clean", "longer", "loss"]])
expect_equal(len(runs_needed(PARTS, "all")), 8)
`,
      ],
      [
        "Removing one part at a time",
        `
expect_close(list(remove_one(SCORES, PARTS).values()), [1.7, 0.8, 0.1], tol=1e-6)
`,
      ],
      [
        "Fair shares add up to the whole gain",
        `
shares = shapley(SCORES, PARTS)
expect_close(sum(shares.values()), 4.0)
check(shares["clean"] > 2 * shares["loss"], "cleaning earned the most")
`,
      ],
    ],
    hidden: [
      [
        "Adding one part at a time",
        `
expect_close([add_one(SCORES, PARTS)[p] for p in PARTS], [3.0, 0.9, 1.5], tol=1e-6)
expect_equal([sorted(r) for r in runs_needed(["b", "a"], "add")], [[], ["a"], ["b"], ["a", "b"]])
`,
      ],
      [
        "Fair shares, checked by hand",
        `
s = {frozenset(): 0, frozenset("a"): 10, frozenset("b"): 20, frozenset("ab"): 60}
expect_close([shapley(s, ["a", "b"])["a"], shapley(s, ["a", "b"])["b"]], [25, 35])
`,
      ],
      [
        "Overlap is negative, teamwork is positive",
        `
expect_close(together(SCORES, "clean", "loss"), -1.3, tol=1e-6)
expect_close(together(SCORES, "clean", "loss", rest=["longer"]), -1.3, tol=1e-6)
s = {frozenset(): 0, frozenset("a"): 0, frozenset("b"): 0, frozenset("ab"): 9}
expect_close([together(s, "a", "b"), remove_one(s, "ab")["a"], add_one(s, "ab")["a"], shapley(s, "ab")["a"]], [9, 9, 0, 4.5])
`,
      ],
      [
        "Missing runs are listed and named",
        `
few = {frozenset(): 1, frozenset(["clean"]): 2}
expect_equal([sorted(r) for r in missing(few, PARTS, "add")], [["longer"], ["loss"], ["clean", "longer", "loss"]])
try:
    remove_one(few, PARTS); check(False, "should raise KeyError")
except KeyError as error:
    check("longer" in str(error), "name the parts", None, str(error))
`,
      ],
      [
        "One part, no part and an unknown plan",
        `
expect_equal([sorted(r) for r in runs_needed(["x"], "remove")], [[], ["x"]])
expect_equal(shapley({frozenset(): 5}, []), {})
try:
    runs_needed(PARTS, "some"); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
    ],
    hints: [
      "Sets as keys must be `frozenset`. Write one helper that looks up a score and names the parts when it's missing.",
      "For `runs_needed`, collect everything into a set, then sort by (size, sorted names).",
      "For `shapley`, go through `permutations(parts)`: start with nothing, add one part at a time, and note how the score moves.",
    ],
    mistakes: [
      "Calling the single gain of a part its contribution to the full recipe.",
      "Forgetting that removing one of two overlapping parts shows nothing.",
      "Changing the learning rate together with a part.",
    ],
    ask: [
      ["remove, ablation, without", "Full score minus the score of everything except that part."],
      [
        "shapley, order, fair",
        "For each order of joining, note what each part adds when it joins, then average.",
      ],
      [
        "overlap, interaction, together",
        "Both, minus each one, plus neither. Below 0 means they do the same job.",
      ],
      [
        "frozenset, key, set",
        "A normal set can't be a dictionary key. `frozenset(run)` can, and the order doesn't matter.",
      ],
    ],
    plan: [
      "List the runs each question needs.",
      "Look scores up through one helper.",
      "Remove one, add one.",
      "Average over all orders for fair shares.",
      "Measure the overlap of two parts.",
    ],
    changes: [
      {
        title: "Share out the gain",
        within: "shapley",
        replaces: ["return add_one(scores, parts)"],
        code: `
    gain = scores[frozenset(parts)] - scores[frozenset()]
    alone = add_one(scores, parts)
    total = sum(alone.values())
    return {part: gain * alone[part] / total for part in parts}
`,
        note: "Scales the single gains so that they add up to the whole.",
        flaw: "It adds up, but it isn't fair: it only looks at each part alone. A part that works only together with another gets nothing, and it divides by zero when no part helps alone.",
      },
      {
        title: "Remove one at a time",
        within: "remove_one",
        replaces: ["return {part: 0.0 for part in parts}"],
        code: `
    everything = frozenset(parts)
    return {part: scores[everything] - scores[everything - {part}] for part in parts}
`,
        note: "Compares the full recipe with the same recipe minus one part.",
      },
    ],
    defend: [
      [
        "What title would you give the paper now?",
        [
          ["About the data, not the loss", "data", "clean*", "dataset"],
          ["Honest about the loss", "loss", "little", "small", "0.1", "overlap", "doesn't add"],
        ],
        "Something like “Cleaning the data does most of the work”. The loss helps by itself, but on top of clean data it adds only a tenth of a point. That's a useful finding, and it saves readers weeks.",
      ],
      [
        "Removing says the loss is worth 0.1, adding says 1.5. Which is right?",
        [
          [
            "Both: they answer different questions",
            "both",
            "different question*",
            "depends",
            "question",
          ],
          [
            "Removing for those who use the recipe, adding for those who can take only one part",
            "recipe",
            "only one",
            "alone",
            "with clean",
            "if you",
            "already",
            "without",
          ],
        ],
        "Both. If you use our full recipe, dropping the loss costs you 0.1. If you can't clean your data and want one change, the loss gives you 1.5. The paper should say which question each number answers.",
      ],
      [
        "You have eight parts and can afford 20 runs. What do you do?",
        [
          ["All combinations are 256, so not all", "256", "too many", "not all", "can't"],
          [
            "Remove one at a time, then look closer at the few that matter, or sample orders",
            "remove one",
            "sample",
            "random order*",
            "the few",
            "important ones",
            "group*",
            "then",
          ],
        ],
        "All combinations would be 256 runs. I'd start with the base, the full set and eight runs with one part removed. That's ten. I'd spend the rest on pairs that look as if they overlap, or on a few random orders to estimate fair shares.",
      ],
    ],
  }),
  brief({
    id: "sim-honest-confidence",
    role: "research_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "95% Sure and Still Wrong",
    company: "Drishti Research",
    hook: "An eye-scan model says 97% and is right 86% of the time. Measure the gap, repair it with one number, and learn when to say nothing.",
    skills: ["calibration", "temperature scaling", "selective prediction", "numerical care"],
    story: [
      "**Drishti Research** builds a model that looks for eye disease in village camps. Its accuracy is excellent. Its **confidence** isn't: when it says “more than 95% sure”, it's wrong 1 time in 7.",
      "Nurses learned to trust numbers above 90. In one camp, four patients were sent home who should have seen a doctor the same week.",
      "You write `honest.py`: measure how honest the confidence is, repair it without touching a single answer, and find the point below which a person should look.",
    ],
    goals: [
      "When the model says 80%, it's right 80% of the time.",
      "The accuracy doesn't change.",
      "Unsure cases go to a doctor.",
    ],
    must: [
      "`probabilities(scores, temperature=1.0)` is a softmax over each row of an (n, classes) array, without overflow. `temperature` must be above 0, else `ValueError`.",
      "`loss(scores, labels, temperature=1.0)` is the average −log(probability of the right class). It stays finite for extreme scores.",
      "`calibration_error(scores, labels, temperature=1.0, bins=10)` puts each case into one of `bins` equal ranges by its highest probability (lower edge **not** included, upper edge included), and returns Σ (cases in bin ÷ all) × |accuracy − average confidence|. Empty bins count 0.",
      "`best_temperature(scores, labels)` returns the temperature between 0.05 and 20 with the smallest loss, to within 0.01.",
      "`hand_over(scores, labels, temperature, goal)` returns `(limit, share)`: the smallest confidence limit so that among cases with confidence ≥ limit the accuracy is at least `goal`, and the share of cases kept. Only confidences that occur are possible limits. When none works, it returns `(None, 0.0)`.",
    ],
    theory: [
      h("Accurate isn't honest"),
      p(
        "A weather forecaster who says “70% rain” should be right on 7 of 10 such days. That's **calibrated**. Neural networks usually say 99% far too often: training rewards being ever more certain about cases that are already right.",
      ),
      h("One number repairs a lot"),
      formula("probabilities = softmax(scores / T)", "T above 1 makes the model humbler"),
      p(
        "Dividing all scores by the same T changes how sure the model is, but never which class is highest. So the answers stay, and only the confidence changes. Find T on data the model **wasn't** trained on.",
      ),
      h("Working with logs"),
      py(
        "top = z.max(axis=1, keepdims=True)\nlogp = z - top - np.log(np.exp(z - top).sum(axis=1, keepdims=True))",
        "log(softmax) without ever computing log(0)",
      ),
      warn(
        "The calibration error depends on the bins and can be small by accident: a model that always says 50% on a fair coin has error 0 and is useless. Always report it together with the accuracy.",
      ),
    ],
    client: [
      [
        "How nurses use the number",
        "nurse, use, number, trust, 90",
        "Above 90 they send people home. Nobody told them to. A number looks like a promise.",
      ],
      [
        "How many a doctor can see",
        "doctor, how many, see, camp, share",
        "One doctor for a camp of 200. She can look at 40 or 50, not at everybody.",
      ],
      [
        "What a mistake costs",
        "mistake, miss, cost, wrong, blind",
        "A missed case can go blind within months. A needless visit costs an hour.",
      ],
      [
        "Whether the answers may change",
        "change, answer, accuracy, model, retrain",
        "The answers were approved in a trial. If you change even one, we need a new trial. The confidence we may change.",
      ],
    ],
    data: [
      [
        "data/scans.json",
        "400 scans kept away from training.",
        {
          scores: "The model's score for healthy, mild and serious.",
          label: "What a doctor found: 0, 1 or 2.",
        },
        [
          ["healthy", "mild", "serious", "label"],
          ["9.1", "2.0", "0.3", "0"],
          ["7.7", "3.5", "1.0", "1"],
          ["1.2", "8.8", "2.1", "1"],
        ],
      ],
    ],
    look: ["The size of the scores. Large ones make the softmax nearly 0 or 1."],
    ignore: ["Which scan is which. Only confidence and correctness matter."],
    traps: [
      "A probability of exactly 0 has no logarithm.",
      "The lowest limit that reaches the goal isn't always next to one that doesn't: accuracy goes up and down.",
    ],
    examples: [
      [
        "100 cases at confidence 0.95, of which 70 are right",
        "calibration error 0.25",
        "Said 95, did 70.",
      ],
      [
        "scores (2, 0) with T = 2",
        "0.73 and 0.27 instead of 0.88 and 0.12",
        "Still the first class, but humbler.",
      ],
    ],
    bad: [
      "confidence = min(confidence, 0.9)",
      "The number looks more modest, and cases that differed can no longer be told apart. Nothing has been measured.",
    ],
    play: [
      [
        "As trained",
        "T = 1",
        [
          ["Accuracy", "73%", 0, 1],
          ["Average confidence", "89%", 0, 1, true],
        ],
        "Sixteen points of false certainty.",
      ],
      [
        "Temperature 5",
        "T = 5",
        [
          ["Accuracy", "73%", 0, 1],
          ["Average confidence", "60%", 0, 1, true],
        ],
        "Too humble. A doctor would have to see everyone.",
      ],
      [
        "The temperature with the lowest loss",
        "T ≈ 2.9",
        [
          ["Accuracy", "73%", 0, 1],
          ["Average confidence", "71%", 0, 1],
        ],
        "One number, found on 400 scans. No answer has changed.",
      ],
    ],
    needs: [
      ["Scans kept away from training", ["data"], "", "The model is too sure of what it has seen."],
      ["The approved model", ["model"], "", "Its answers may not change."],
      ["One temperature", ["app"], "temperature", "Repairs the confidence."],
      [
        "A limit below which it hands over",
        ["check"],
        "limit, below, unsure",
        "Honest numbers make this possible.",
      ],
      ["The camp's doctor", ["human"], "", "Sees 40 to 50 a day."],
    ],
    board: [
      [
        "data:400 scans kept aside",
        "model:Approved model",
        "app:Divide by one temperature",
        "check:Below the limit?",
        "human:Doctor looks",
      ],
    ],
    files: {
      "main.py": `
"""Measures the model's honesty and repairs it. Press Run."""
import json

import numpy as np

from honest import best_temperature, calibration_error, hand_over, loss, probabilities

with open("data/scans.json", encoding="utf-8") as handle:
    DATA = json.load(handle)
SCORES, LABELS = np.array(DATA["scores"], dtype=float), np.array(DATA["labels"])

if __name__ == "__main__":
    best = best_temperature(SCORES, LABELS)
    for t in (1.0, best):
        p = probabilities(SCORES, t)
        print(f"T {t:.2f}: accuracy {(p.argmax(1) == LABELS).mean():.2f}, confidence {p.max(1).mean():.2f}, "
              f"error {calibration_error(SCORES, LABELS, t):.3f}, loss {loss(SCORES, LABELS, t):.3f}")
    limit, share = hand_over(SCORES, LABELS, best, goal=0.9)
    print("to be right 90% of the time, answer only above", limit and round(limit, 2), "- that's", round(share, 2), "of the scans")
`,
      "honest.py": `
"""When the model says 80%, is it right 80% of the time?"""
import numpy as np


def probabilities(scores, temperature=1.0):
    # Your turn: a safe softmax for each row.
    return np.ones_like(scores) / scores.shape[1]


def loss(scores, labels, temperature=1.0):
    return 0.0


def calibration_error(scores, labels, temperature=1.0, bins=10):
    return 0.0


def best_temperature(scores, labels):
    return 1.0


def hand_over(scores, labels, temperature, goal):
    return None, 0.0
`,
      "data/scans.json": (() => {
        // A small, fixed random stream: the file must be the same on every build.
        let seed = 20261;
        const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
        const normal = () => Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
        const scores: number[][] = [];
        const labels: number[] = [];
        for (let i = 0; i < 400; i++) {
          const honest = [normal(), normal(), normal()].map((v) => v * 1.7);
          const weights = honest.map(Math.exp);
          let draw = next() * weights.reduce((a, b) => a + b, 0);
          let label = 0;
          while (label < 2 && draw > (weights[label] ?? 0)) draw -= weights[label++] ?? 0;
          labels.push(label);
          scores.push(honest.map((v) => Math.round(v * 3 * 100) / 100));
        }
        return JSON.stringify({ scores, labels });
      })(),
    },
    solution: {
      "honest.py": `
"""When the model says 80%, is it right 80% of the time?"""
import numpy as np


def _log_probabilities(scores, temperature):
    if temperature <= 0:
        raise ValueError("the temperature must be above 0")
    z = np.asarray(scores, dtype=float) / temperature
    z = z - z.max(axis=1, keepdims=True)
    # Stay with logs: turning a tiny probability into a log again could give log(0).
    return z - np.log(np.exp(z).sum(axis=1, keepdims=True))


def probabilities(scores, temperature=1.0):
    return np.exp(_log_probabilities(scores, temperature))


def loss(scores, labels, temperature=1.0):
    logs = _log_probabilities(scores, temperature)
    return float(-logs[np.arange(len(labels)), labels].mean())


def _sure_and_right(scores, labels, temperature):
    p = probabilities(scores, temperature)
    return p.max(axis=1), p.argmax(axis=1) == np.asarray(labels)


def calibration_error(scores, labels, temperature=1.0, bins=10):
    sure, right = _sure_and_right(scores, labels, temperature)
    edges = np.linspace(0, 1, bins + 1)
    error = 0.0
    for low, high in zip(edges, edges[1:]):
        inside = (sure > low) & (sure <= high)
        if inside.any():
            error += inside.mean() * abs(right[inside].mean() - sure[inside].mean())
    return float(error)


def best_temperature(scores, labels):
    # The loss has one valley in 1/T, so close in on it from both sides.
    low, high = 1 / 20, 1 / 0.05
    golden = (5 ** 0.5 - 1) / 2
    for _ in range(80):
        left, right = high - golden * (high - low), low + golden * (high - low)
        if loss(scores, labels, 1 / left) <= loss(scores, labels, 1 / right):
            high = right
        else:
            low = left
    return float(2 / (low + high))


def hand_over(scores, labels, temperature, goal):
    sure, right = _sure_and_right(scores, labels, temperature)
    for limit in np.unique(sure):  # from low to high, so the first that works keeps the most
        kept = sure >= limit
        if right[kept].mean() >= goal:
            return float(limit), float(kept.mean())
    return None, 0.0
`,
    },
    visible: [
      [
        "Probabilities, also for huge scores",
        `
expect_close(probabilities(np.array([[2.0, 0.0]]), 2.0), [[0.7311, 0.2689]], tol=1e-3)
expect_close(probabilities(np.array([[2000.0, 0.0]])), [[1.0, 0.0]])
`,
      ],
      [
        "Said 95, did 70",
        `
s = np.array([[np.log(19), 0.0]] * 100); y = np.array([0] * 70 + [1] * 30)
expect_close(calibration_error(s, y), 0.25, tol=1e-6)
`,
      ],
      [
        "The repair makes it honest and changes no answer",
        `
t = best_temperature(SCORES, LABELS)
check(calibration_error(SCORES, LABELS, t) < calibration_error(SCORES, LABELS) / 2, "the error should at least halve")
expect_equal((probabilities(SCORES, t).argmax(1) == probabilities(SCORES).argmax(1)).all(), True)
`,
      ],
    ],
    hidden: [
      [
        "The loss stays finite",
        `
value = loss(np.array([[5000.0, 0.0]]), np.array([1]))
expect_close(value, 5000.0, tol=1e-6)
expect_close(loss(np.zeros((4, 3)), np.array([0, 1, 2, 0])), np.log(3), tol=1e-9)
`,
      ],
      [
        "The best temperature really is the best",
        `
t = best_temperature(SCORES, LABELS)
grid = np.arange(0.5, 6, 0.01)
expect_close(t, grid[int(np.argmin([loss(SCORES, LABELS, g) for g in grid]))], tol=0.02)
expect_close(best_temperature(SCORES / 3, LABELS), t / 3, tol=0.02)
`,
      ],
      [
        "Edges of the ranges",
        `
s = np.log(np.array([[0.5, 0.5], [0.8, 0.2]])); y = np.array([0, 0])
expect_close(calibration_error(s, y, bins=2), 0.35, tol=1e-6)
expect_close(calibration_error(s, y, bins=1), 0.35, tol=1e-6)
`,
      ],
      [
        "Handing over: the lowest limit that reaches the goal",
        `
s = np.log(np.array([[0.6, 0.4], [0.7, 0.3], [0.8, 0.2], [0.9, 0.1]])); y = np.array([0, 1, 0, 0])
expect_close(hand_over(s, y, 1.0, 0.75), (0.6, 1.0), tol=1e-6)
expect_close(hand_over(s, y, 1.0, 0.9), (0.8, 0.5), tol=1e-6)
expect_equal(hand_over(s, 1 - y * 0, 1.0, 1.0), (None, 0.0))
`,
      ],
      [
        "A temperature of 0 or less is refused",
        `
for t in (0, -1):
    try:
        probabilities(SCORES, t); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
    ],
    hints: [
      "Write one helper that returns **log**-probabilities. `probabilities` is its exponential, and `loss` picks from it directly.",
      "Use `(sure > low) & (sure <= high)` for the ranges, and weigh each by its share of all cases.",
      "For the temperature, a fine grid would do, but it's quicker to narrow an interval: the loss has a single valley.",
    ],
    mistakes: [
      "Taking the log of a probability that has become 0.",
      "Choosing T by the calibration error, which jumps around with the bins. Use the loss.",
      "Choosing T on the training data.",
    ],
    ask: [
      [
        "softmax, overflow, log, zero",
        "Subtract each row's largest score, then `z - log(sum(exp(z)))`. No zero ever appears inside a log.",
      ],
      [
        "bins, calibration, range",
        "For each range: the share of cases in it, times the gap between accuracy and average confidence.",
      ],
      [
        "temperature, search, best",
        "Compare losses at two points inside the interval and throw away the worse end. Repeat.",
      ],
      [
        "hand over, limit, goal",
        "Try each confidence that occurs, from low to high. The first one that reaches the goal keeps the most cases.",
      ],
    ],
    plan: [
      "Write log-probabilities that can't break.",
      "Build the loss and the probabilities on them.",
      "Measure honesty in ranges.",
      "Search the temperature with the lowest loss.",
      "Find the limit for handing over.",
    ],
    changes: [
      {
        title: "Compute the loss",
        within: "loss",
        replaces: ["return 0.0"],
        code: `
    p = probabilities(scores, temperature)
    return float(-np.log(p[np.arange(len(labels)), labels]).mean())
`,
        note: "Takes the probability of the right class for each case and averages the minus logs.",
        flaw: "For large scores the probability becomes exactly 0, and its log is minus infinity. The loss is then infinite and the search for the best temperature goes wrong.",
      },
      {
        title: "Find when to hand over",
        within: "hand_over",
        replaces: ["return None, 0.0"],
        code: `
    p = probabilities(scores, temperature)
    sure, right = p.max(axis=1), p.argmax(axis=1) == np.asarray(labels)
    for limit in np.unique(sure):
        kept = sure >= limit
        if right[kept].mean() >= goal:
            return float(limit), float(kept.mean())
    return None, 0.0
`,
        note: "Tries every confidence from low to high and stops at the first that reaches the goal.",
      },
    ],
    defend: [
      [
        "Why does dividing by a temperature not change any answer?",
        [
          [
            "All scores of a scan are divided by the same number, so the order stays",
            "same number",
            "order",
            "highest",
            "largest",
            "biggest",
            "rank",
          ],
          ["Only the confidence changes", "confidence", "how sure", "only the", "probabilit*"],
        ],
        "Every score of a scan is divided by the same positive number, so the highest stays the highest. Only the distances shrink, which makes the model less sure. That's why we need no new trial.",
      ],
      [
        "To be right 90% of the time, the model may answer only part of the scans. How do you explain that to the camp?",
        [
          ["The unsure ones go to the doctor", "doctor", "unsure", "rest", "hand*"],
          [
            "Check it fits what she can see",
            "40",
            "50",
            "how many",
            "capacity",
            "can see",
            "too many",
            "time",
            "fits",
          ],
        ],
        "I'd say: the model speaks only when it's nearly sure, and the doctor sees the rest. If that's more than the 50 she can manage, we order them by how unsure and how serious they are, or bring a second doctor. We don't lower the goal quietly.",
      ],
      [
        "The camp moves to another state with a new camera. Is your temperature still right?",
        [
          [
            "Probably not: the data has changed",
            "not",
            "changed",
            "different",
            "new camera",
            "no",
            "shift",
          ],
          [
            "Check with fresh labelled scans before trusting it",
            "fresh",
            "labelled",
            "check again",
            "collect",
            "measure",
            "new scans",
            "few hundred",
            "again",
          ],
        ],
        "I wouldn't trust it. A new camera changes the scores, and models are often most overconfident on unfamiliar pictures. I'd let a doctor label a few hundred scans from the new camera, measure again, and send everything to a person until then.",
      ],
    ],
  }),
];
