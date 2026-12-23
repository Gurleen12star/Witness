import { formula, h, list, p, warn } from "../../ai/kit.js";
import { a, cap, family } from "./kit.js";

/** Data Scientist and AI Quality families. */
export const judgeFamilies = [
  /* ------------------------------------------------------------------ a survey that isn't lopsided */
  ...family(
    {
      id: "who-answered",
      role: "data_scientist",
      difficulty: "medium",
      minutes: 60,
      skills: ["sampling bias", "weighting", "uncertainty", "surveys"],
      firms: "sabzi pathshala chitra dhaaga dum yatri bijli",
    },
    (f) => ({
      title: `82% of ${cap(f.whos)} Are Happy. Which Ones?`,
      hook: `The survey of ${f.co} is lovely, and only its fans answered. Find out what everybody thinks, and how sure you can be.`,
      story: [
        `**${f.co}** ${f.does}. It asked all ${f.whos} whether they're happy. 82% of the answers said yes, and the poster is at the printer's.`,
        "Heavy users answered five times as often as people who come rarely. And those who come rarely are most of the customers, and much less happy.",
        "You write `survey.py`: give each group its true size, work out the honest share, and say how far off it could be.",
      ],
      goals: ["The number on the poster is true.", "Nobody reads more into it than there is."],
      must: [
        'Answers are `{"group", "happy"}` with `happy` 1 or 0. `people` maps each group to its true number of people.',
        "`plain(answers)` is the simple share. `rates(answers)` is `{group: share}`. Both give plain fractions, and `plain([])` is 0.0.",
        "`honest(answers, people)` weights each group's share by its true size. Groups without a single answer are left out of the weighting.",
        "`missing(answers, people)` lists the groups without an answer, sorted.",
        "`margin(answers, people, z=1.96)` is `z × √(Σ wᵢ² pᵢ(1−pᵢ)/nᵢ)`, where `w` is a group's part of the people that count.",
        "`headline(answers, people)` returns text such as `61% are happy (give or take 7).` in whole numbers. With missing groups it adds ` Nobody asked: a, b.`",
      ],
      theory: [
        h("Who answers?"),
        p(
          "Not a random few. Those who love you answer, and those who are furious. Those who shrug don't. So the answers describe the people who answer.",
        ),
        h("Give each group its true weight"),
        formula("share = \\sum_g \\frac{people_g}{people} \\cdot share_g"),
        p(
          `If 80% of ${f.whos} come rarely and 30% of them are happy, they pull the result to where it belongs, however few of them answered.`,
        ),
        h("Few answers, much doubt"),
        p(
          "If only eight of the rare visitors answered and they count for 80%, the result hangs on eight people. The margin shows it.",
        ),
        warn(
          "Weighting repairs a lopsided mix of groups. It can't help if, within a group, only the happy ones answer.",
        ),
      ],
      client: [
        ["Who got the survey", "who, asked, sent, everyone", "Everyone, by mail. 3% answered."],
        [
          "What it's for",
          "for, poster, use, decide",
          "A poster, and the investors. So it must not blow up in our faces.",
        ],
        [
          "The groups",
          "group, groups, rare, heavy, segments",
          `By how often they come. We know the true number of ${f.whos} in each group.`,
        ],
      ],
      data: [
        [
          "data/answers.csv",
          "One line for each answer.",
          { group: "How often someone comes.", happy: "1 for yes." },
          [
            ["group", "happy"],
            ["often", "1"],
            ["often", "1"],
            ["rarely", "0"],
          ],
        ],
      ],
      look: ["Answers for each group beside its true size.", "How different the groups are."],
      ignore: ["The free-text comments, for now."],
      traps: [
        "A group that nobody answered from isn't unhappy. It's unknown.",
        "Rounding before the last step.",
      ],
      examples: [
        [
          "often: 8 of 10 happy, 100 people. rarely: 1 of 4 happy, 300 people",
          "honest 0.3875, plain 0.64",
          "The rare ones are three quarters of all people.",
        ],
        [
          "headline(...)",
          "39% are happy (give or take 32).",
          "With four answers from the largest group, more isn't known.",
        ],
      ],
      bad: [
        `“82% of our ${f.whos} are happy!”`,
        "82% of those who answered. That's another group of people.",
      ],
      play: [
        [
          "Count the answers",
          "How many are happy?",
          [
            ["Answers", "82% yes", 0, 1],
            ["Press", "“Why does everyone I know complain?”", 0, 1, true],
          ],
          "The people who answered aren't the people you have.",
        ],
        [
          "Give groups their size",
          "How many are happy?",
          [
            ["often, 20% of people", "91%", 0, 1],
            ["rarely, 80% of people", "38%", 0, 1],
            ["Together", "49%, give or take 9", 0, 1],
          ],
          "Not a poster. A plan.",
        ],
      ],
      needs: [
        ["The answers", ["data"], "", "Few, and lopsided."],
        [
          "The true size of each group",
          ["data"],
          "true, size, people, group",
          "It gives the weights.",
        ],
        [
          "Weighting",
          ["app", "tool"],
          "weight, honest, group",
          "Each group counts as much as it is.",
        ],
        ["How sure it is", ["check"], "margin, sure, doubt, off", "Few answers, much doubt."],
        ["The people who read it", ["human", "user"], "", "They need one honest line."],
      ],
      board: [
        [
          "data:Answers from the survey",
          "app:Weight each group",
          "check:Margin: how far off?",
          "human:Investors read one line",
        ],
        ["data:True size of each group"],
      ],
      arrows: [["True size of each group", "Weight each group"]],
      files: {
        "main.py": `
"""What do all people think? Press Run."""
import csv

from survey import headline, honest, plain, rates

PEOPLE = {"often": ${f.n * 100}, "sometimes": ${f.n * 200}, "rarely": ${f.n * 700}, "left us": ${f.n * 50}}
ANSWERS = [{"group": r["group"], "happy": int(r["happy"])} for r in csv.DictReader(open("data/answers.csv", encoding="utf-8"))]

if __name__ == "__main__":
    print("plain :", round(plain(ANSWERS), 3))
    print("groups:", rates(ANSWERS))
    print("honest:", round(honest(ANSWERS, PEOPLE), 3))
    print(headline(ANSWERS, PEOPLE))
`,
        "survey.py": `
"""What do all people think, and not only those who answered?"""
from math import sqrt


def plain(answers):
    return sum(answer["happy"] for answer in answers) / len(answers) if answers else 0.0


def rates(answers):
    # Your turn: the share in each group.
    return {}


def honest(answers, people):
    return plain(answers)


def missing(answers, people):
    return []


def margin(answers, people, z=1.96):
    return 0.0


def headline(answers, people):
    return f"{plain(answers):.0%} are happy!"
`,
        "data/answers.csv": `
group,happy
often,1
often,1
often,1
often,1
often,1
often,0
often,1
often,1
sometimes,1
sometimes,0
sometimes,1
sometimes,1
rarely,0
rarely,1
rarely,0
rarely,0
rarely,1
`,
      },
      solution: {
        "survey.py": `
"""What do all people think, and not only those who answered?"""
from math import sqrt


def plain(answers):
    return sum(answer["happy"] for answer in answers) / len(answers) if answers else 0.0


def by_group(answers):
    groups = {}
    for answer in answers:
        groups.setdefault(answer["group"], []).append(answer["happy"])
    return groups


def rates(answers):
    return {group: sum(happy) / len(happy) for group, happy in by_group(answers).items()}


def weights(answers, people):
    heard = {group: people[group] for group in by_group(answers) if people.get(group)}
    total = sum(heard.values())
    return {group: count / total for group, count in heard.items()}


def honest(answers, people):
    share = rates(answers)
    return sum(weight * share[group] for group, weight in weights(answers, people).items())


def missing(answers, people):
    return sorted(set(people) - set(by_group(answers)))


def margin(answers, people, z=1.96):
    groups, share = by_group(answers), rates(answers)
    spread = sum(
        weight**2 * share[group] * (1 - share[group]) / len(groups[group])
        for group, weight in weights(answers, people).items()
    )
    return z * sqrt(spread)


def headline(answers, people):
    text = f"{honest(answers, people):.0%} are happy (give or take {margin(answers, people) * 100:.0f})."
    silent = missing(answers, people)
    return text + (f" Nobody asked: {', '.join(silent)}." if silent else "")
`,
      },
      visible: [
        [
          "The share in each group",
          `
from survey import rates
expect_equal(rates([{"group": "a", "happy": 1}, {"group": "b", "happy": 0}, {"group": "a", "happy": 0}]), {"a": 0.5, "b": 0.0})
`,
        ],
        [
          "Each group counts as much as it is",
          `
from survey import honest, plain
answers = [{"group": "often", "happy": int(i < 8)} for i in range(10)] + [{"group": "rarely", "happy": int(i < 1)} for i in range(4)]
expect_close(honest(answers, {"often": 100, "rarely": 300}), 0.3875)
expect_close(plain(answers), 9 / 14)
`,
        ],
        [
          "Groups that nobody heard from are named",
          `
from survey import missing
expect_equal(missing([{"group": "a", "happy": 1}], {"c": 1, "a": 5, "b": 2}), ["b", "c"])
`,
        ],
      ],
      hidden: [
        [
          "A silent group doesn't count as unhappy",
          `
from survey import honest
expect_close(honest([{"group": "a", "happy": 1}], {"a": 1, "silent": 99}), 1.0)
`,
        ],
        [
          "The margin follows the largest weight",
          `
from survey import margin
answers = [{"group": "a", "happy": i % 2} for i in range(100)] + [{"group": "b", "happy": i % 2} for i in range(4)]
expect_close(margin(answers, {"a": 50, "b": 50}), 1.96 * (0.25 * 0.25 / 100 + 0.25 * 0.25 / 4) ** 0.5)
check(margin(answers, {"a": 10, "b": 90}) > margin(answers, {"a": 90, "b": 10}), "few answers with a large weight are uncertain")
`,
        ],
        [
          "The line can be read out",
          `
from survey import headline
answers = [{"group": "often", "happy": int(i < 8)} for i in range(10)] + [{"group": "rarely", "happy": int(i < 1)} for i in range(4)]
expect_equal(headline(answers, {"often": 100, "rarely": 300}), "39% are happy (give or take 32).")
expect_equal(headline(answers, {"often": 100, "rarely": 300, "new": 9}), "39% are happy (give or take 32). Nobody asked: new.")
`,
        ],
        [
          "Answers from an unknown group don't break it",
          `
from survey import honest
expect_close(honest([{"group": "a", "happy": 1}, {"group": "typo", "happy": 0}], {"a": 5}), 1.0)
`,
        ],
        [
          "No answers at all",
          `
from survey import honest, margin, missing, plain
expect_equal((plain([]), honest([], {"a": 1}), margin([], {"a": 1}), missing([], {"a": 1})), (0.0, 0, 0.0, ["a"]))
`,
        ],
      ],
      hints: [
        "Collect the answers of each group in a list. Everything else follows from that.",
        "The weights: only groups you heard from, divided by their total. So they add up to 1.",
        "For the margin, add up the squares first, then take the root once.",
      ],
      mistakes: [
        "Taking a silent group for unhappy.",
        "Averaging the groups' shares without weights.",
        "Leaving out how uncertain it is.",
      ],
      ask: [
        [
          "weight, size",
          "A group's weight is its true number of people, divided by the people of all groups you heard from.",
        ],
        [
          "margin, root",
          "For each group: weight² × p × (1 − p) / n. Add them up, take the root, times z.",
        ],
      ],
      plan: [
        "Group the answers.",
        "Weight by the true sizes.",
        "Name who's missing.",
        "Work out the margin, and write one line.",
      ],
      changes: [
        {
          title: "Weight the groups",
          within: "honest",
          replaces: ["return plain(answers)"],
          code: `
    share = rates(answers)
    total = sum(people.values())
    return sum(people[group] / total * share.get(group, 0) for group in people)
`,
          note: "Gives each group its true size.",
          flaw: "A group that nobody answered from counts as 0% happy. It's unknown and not unhappy. Leave it out of the weights and name it.",
        },
        {
          title: "Share in each group",
          within: "rates",
          replaces: ["# Your turn: the share in each group.", "return {}"],
          code: `
    groups = {}
    for answer in answers:
        groups.setdefault(answer["group"], []).append(answer["happy"])
    return {group: sum(happy) / len(happy) for group, happy in groups.items()}
`,
          note: "Collects the answers by group and divides.",
        },
      ],
      defend: [
        [
          "What can weighting not repair?",
          [
            [
              "Within a group, only certain people answer",
              "within",
              "inside",
              "same group",
              "only the happy",
              "angry",
              "those who answer",
            ],
            [
              "For that you need to ask actively",
              "call",
              "phone",
              "random",
              "remind*",
              "actively",
              "few people",
            ],
          ],
          "Within a group, it may still be mostly the happy ones who answer. Weighting can't see that. I'd choose a hundred people at random, remind them and call them, so that nearly all of them answer.",
        ],
        [
          "The margin is 32 points. What do you advise?",
          [
            [
              "Don't print it yet",
              "don't",
              "not yet",
              "no poster",
              "wait",
              "too uncertain",
              "stop",
            ],
            ["Ask more people in the thin group", "more", "rarely", "largest", "group", "ask"],
          ],
          "I'd say: no poster yet, the number is too uncertain. The doubt comes from a few answers in the largest group. A hundred more answers from exactly those people would shrink it to below ten points.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ price and demand */
  ...family(
    {
      id: "right-price",
      role: "data_scientist",
      difficulty: "hard",
      minutes: 70,
      skills: ["demand curves", "regression", "elasticity", "decisions"],
      firms: "arogya hostel pedal kitab atithi surtaal tiffin",
    },
    (f) => ({
      title: `What Should ${cap(a(f.item))} Cost?`,
      hook: `${f.co} has tried six prices in six months. Read from them what the best one is, and where the numbers stop knowing.`,
      story: [
        `**${f.co}** ${f.does}. Prices are set by whoever shouts loudest. “Cheaper, then more come!” “Dearer, then we earn more!”`,
        "Both can be right. There are six months with different prices. Someone drew a straight line through them and suggested a price ten times as high as any that was ever tried.",
        "You write `price.py`: a curve through the past, the price that earns most, and a refusal to guess beyond what was tried.",
      ],
      goals: [
        "The price comes from data and not from volume.",
        "No advice beyond what's been tried.",
      ],
      must: [
        "Points are `(price, sold)` pairs. `fit(points)` fits `log(sold) = b0 + b1 · log(price)` by least squares and returns `(b0, b1)`. `b1` is the **elasticity**.",
        "Fewer than 2 different prices, or a price or number sold of 0 or less, raises `ValueError`.",
        "`sold(model, price)` is what the curve expects. `profit(model, price, cost)` is `(price − cost) × sold`.",
        '`best(points, cost, step=1)` tries prices from the lowest to the highest that were tried, in steps, and returns `{"price", "profit", "edge"}`. The first best wins a tie. `edge` is True if the best is the first or last price tried.',
        "`fits(points, model)` is R² of the logs, rounded to 3 places. It's 1.0 if all sold the same number.",
        "`advice(points, cost)` returns `Try {price}.`, or `Try {price}, then go further: the best lies at the edge.`, or `Not enough to say.` if R² is below 0.5 or fewer than 4 points.",
      ],
      theory: [
        h("How people react to a price"),
        p(
          "If the price goes up by 10% and 20% fewer buy, the **elasticity** is −2. At −0.5, only 5% fewer buy. It's one number that says how sensitive people are.",
        ),
        h("Why logarithms"),
        formula("\\log q = b_0 + b_1 \\log p"),
        p(
          "With logs, “each 10% more costs so many per cent” becomes a straight line. And a straight line is easy: least squares.",
        ),
        h("Two forces"),
        p(
          "A higher price earns more on each and sells fewer. Somewhere in between, the profit is largest. If people are hardly sensitive, it keeps growing up to the edge of what you've tried.",
        ),
        warn(
          "Beyond the prices you've tried, the curve is a guess. Take one step further and look, instead of ten.",
        ),
      ],
      client: [
        [
          "What one costs you",
          "cost, costs, us, expense",
          `₹${f.n * 10} for each. Everything above that is ours.`,
        ],
        [
          "How the prices came about",
          "how, prices, tried, came, why",
          "December was dear, since we thought people had money. So be careful with that one.",
        ],
        [
          "How far you'd go",
          "far, highest, limit, most, risk",
          "A little beyond is fine. Not three times as much, or we're in the news.",
        ],
      ],
      data: [
        [
          "data/months.csv",
          "Six months, six prices.",
          { price: "What one cost.", sold: "How many were sold." },
          [
            ["price", "sold"],
            [`${f.n * 20}`, "400"],
            [`${f.n * 25}`, "270"],
            [`${f.n * 30}`, "190"],
          ],
        ],
      ],
      look: [
        "Whether the points follow one line in logs.",
        "How far apart the lowest and the highest price are.",
      ],
      ignore: ["Months in which nothing was on sale."],
      traps: [
        "The best price at the edge isn't the best price. It's a hint to look further.",
        "A festival month moves both, price and sales.",
      ],
      examples: [
        [
          "Sold falls by half each time the price doubles",
          "elasticity −1",
          "Then the turnover is the same at any price.",
        ],
        [
          "Elasticity −0.4",
          "best price at the edge",
          "People hardly mind, so the data can't show where it ends.",
        ],
      ],
      bad: [
        `“The curve says ₹${f.n * 1000}.”`,
        "Nobody has ever been asked for that much. The curve is just drawn on, far beyond the points.",
      ],
      play: [
        [
          "Follow the loudest",
          "Which price?",
          [["Cheaper", "30% more sold, 40% less earned", 0, 1, true]],
          "More people came, and each brought a loss.",
        ],
        [
          "Follow the curve",
          "Which price?",
          [
            ["Elasticity", "−1.8", 0, 1],
            ["Best", `₹${Math.round(f.n * 22.5)}, inside what was tried`, 0, 1],
          ],
          "A price between those that were tried, and a reason for it.",
        ],
      ],
      needs: [
        ["Prices and sales of the past", ["data"], "", "Six months."],
        [
          "A curve through them",
          ["app", "model"],
          "curve, fit, line, elasticity",
          "One number for how people react.",
        ],
        ["What one costs", ["data", "note"], "cost", "Profit isn't turnover."],
        [
          "Only prices that were tried",
          ["check"],
          "tried, edge, range, beyond",
          "The curve knows nothing beyond.",
        ],
        ["A person who decides", ["human"], "", "And tries it out."],
      ],
      board: [
        [
          "data:Prices and sales of six months",
          "app:Curve with its elasticity",
          "check:Only within what was tried",
          "human:Boss tries the price",
        ],
        ["note:What one costs us"],
      ],
      arrows: [["What one costs us", "Curve with its elasticity"]],
      files: {
        "main.py": `
"""Which price? Press Run."""
import csv

from price import advice, best, fit, fits, profit

POINTS = [(float(r["price"]), float(r["sold"])) for r in csv.DictReader(open("data/months.csv", encoding="utf-8"))]
COST = ${f.n * 10}

if __name__ == "__main__":
    try:
        model = fit(POINTS)
        print("elasticity:", round(model[1], 2), " R2:", fits(POINTS, model))
        for price, _ in POINTS:
            print(f"  {price:>6.0f} earns {profit(model, price, COST):>9.0f}")
        print(best(POINTS, COST))
        print(advice(POINTS, COST))
    except Exception as error:
        print("Not finished yet:", error)
`,
        "price.py": `
"""Reads a good price from the past."""
from math import exp, log


def fit(points):
    # Your turn: a straight line through the logarithms.
    return 0.0, 0.0


def sold(model, price):
    return 0.0


def profit(model, price, cost):
    return (price - cost) * sold(model, price)


def best(points, cost, step=1):
    return {"price": points[0][0], "profit": 0.0, "edge": False}


def fits(points, model):
    return 0.0


def advice(points, cost):
    return "Not enough to say."
`,
        "data/months.csv": `
price,sold
${f.n * 12},980
${f.n * 15},640
${f.n * 20},380
${f.n * 25},236
${f.n * 30},172
${f.n * 36},118
`,
      },
      solution: {
        "price.py": `
"""Reads a good price from the past."""
from math import exp, log


def fit(points):
    if any(price <= 0 or count <= 0 for price, count in points):
        raise ValueError("Prices and sales must be above 0")
    if len({price for price, _ in points}) < 2:
        raise ValueError("At least two different prices are needed")
    xs = [log(price) for price, _ in points]
    ys = [log(count) for _, count in points]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return my - slope * mx, slope


def sold(model, price):
    return exp(model[0] + model[1] * log(price))


def profit(model, price, cost):
    return (price - cost) * sold(model, price)


def best(points, cost, step=1):
    model = fit(points)
    low, high = min(price for price, _ in points), max(price for price, _ in points)
    count = int((high - low) / step + 1e-9)
    prices = [low + i * step for i in range(count + 1)]
    winner = max(prices, key=lambda price: profit(model, price, cost))
    return {"price": winner, "profit": profit(model, winner, cost), "edge": winner in (prices[0], prices[-1])}


def fits(points, model):
    ys = [log(count) for _, count in points]
    mean = sum(ys) / len(ys)
    total = sum((y - mean) ** 2 for y in ys)
    if total < 1e-12:
        return 1.0
    left = sum((y - log(sold(model, price))) ** 2 for (price, _), y in zip(points, ys))
    return round(1 - left / total, 3)


def advice(points, cost):
    if len(points) < 4 or fits(points, fit(points)) < 0.5:
        return "Not enough to say."
    found = best(points, cost)
    if found["edge"]:
        return f"Try {found['price']:g}, then go further: the best lies at the edge."
    return f"Try {found['price']:g}."
`,
      },
      visible: [
        [
          "The curve finds the elasticity",
          `
from price import fit, sold
points = [(p, 8000 * p ** -2) for p in (10, 20, 40)]
b0, b1 = fit(points)
expect_close(b1, -2, 1e-6)
expect_close(sold((b0, b1), 25), 12.8, 1e-6)
`,
        ],
        [
          "The best price lies between",
          `
from price import best
points = [(p, 1e6 * p ** -3) for p in range(10, 41, 5)]
got = best(points, cost=12)
expect_equal((got["price"], got["edge"]), (18, False))
expect_close(got["profit"], 6 * 1e6 / 18 ** 3, 1e-6)
`,
        ],
        [
          "Too few points say nothing",
          `
from price import advice
expect_equal(advice([(10, 5), (20, 4), (30, 3)], 1), "Not enough to say.")
`,
        ],
      ],
      hidden: [
        [
          "At the edge, it says so",
          `
from price import advice, best
points = [(p, 100 * p ** -0.4) for p in (10, 15, 20, 30)]
expect_equal(best(points, 5)["edge"], True)
expect_equal(advice(points, 5), "Try 30, then go further: the best lies at the edge.")
`,
        ],
        [
          "It never leaves what was tried",
          `
from price import best
got = best([(p, 1e5 * p ** -1.1) for p in (10, 20)], cost=9, step=3)
check(10 <= got["price"] <= 20, "inside the range", "10 to 20", got["price"])
`,
        ],
        [
          "Points without a pattern give no advice",
          `
from price import advice, fit, fits
points = [(10, 50), (11, 5), (12, 60), (13, 4), (14, 55), (15, 6)]
check(fits(points, fit(points)) < 0.5, "a poor fit", "< 0.5", fits(points, fit(points)))
expect_equal(advice(points, 1), "Not enough to say.")
`,
        ],
        [
          "Impossible input is refused",
          `
from price import fit
for points in ([(10, 5)], [(10, 5), (10, 6)], [(10, 0), (20, 5)], [(0, 5), (20, 5)]):
    try:
        fit(points)
        check(False, f"{points} must raise ValueError")
    except ValueError:
        pass
`,
        ],
        [
          "Everybody buys at any price",
          `
from price import fit, fits
points = [(10, 7), (20, 7), (30, 7)]
model = fit(points)
expect_close(model[1], 0)
expect_equal(fits(points, model), 1.0)
`,
        ],
      ],
      hints: [
        "Take the log of both first. Then it's the usual straight line: slope = covariance over variance.",
        "`sold` turns the line back: `exp(b0 + b1 · log(price))`.",
        "Make the list of prices first. The edge is its first or last entry.",
      ],
      mistakes: [
        "Fitting a straight line to raw numbers, which predicts negative sales.",
        "Maximising turnover and forgetting the cost.",
        "Trusting the curve far outside the points.",
      ],
      ask: [
        [
          "elasticity, slope",
          "It's the slope b1 of the line in logs: how many per cent fewer for each per cent more.",
        ],
        [
          "edge, range",
          "If the best is the first or last price, the data only says: further that way.",
        ],
      ],
      plan: [
        "Refuse impossible input.",
        "Fit the line in logs.",
        "Try each price in the range.",
        "Judge the fit, then give advice.",
      ],
      changes: [
        {
          title: "Fit a line",
          within: "fit",
          replaces: ["# Your turn: a straight line through the logarithms.", "return 0.0, 0.0"],
          code: `
    xs = [price for price, _ in points]
    ys = [count for _, count in points]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return my - slope * mx, slope
`,
          note: "Least squares: the slope and where the line starts.",
          flaw: "It uses the raw numbers and not their logs, so the slope isn't an elasticity and the line predicts negative sales at high prices. It also divides by zero for one single price.",
        },
        {
          title: "Turn the line back into sales",
          within: "sold",
          replaces: ["return 0.0"],
          code: `
    return exp(model[0] + model[1] * log(price))
`,
          note: "The line lives in logs, so take the exponential.",
        },
      ],
      defend: [
        [
          "December had the highest price and good sales. Can you trust that point?",
          [
            [
              "December is special",
              "december",
              "festival",
              "holiday",
              "season",
              "gift*",
              "special",
            ],
            [
              "The price isn't the only cause",
              "cause",
              "due to the price",
              "other reason",
              "because of",
              "both",
              "not the price",
              "confound*",
            ],
            [
              "Try prices at the same time",
              "same time",
              "test",
              "experiment",
              "random",
              "a/b",
              "side by side",
            ],
          ],
          "No, not without care. In December people buy more anyway, so the sales aren't due to the price. The clean way is a test: two prices at the same time, given out at random.",
        ],
        [
          `The best price lies at the edge. What do you tell the boss?`,
          [
            [
              "We don't know where it ends",
              "don\'t know",
              "doesn\'t know",
              "unknown",
              "not know",
              "beyond",
              "further",
            ],
            [
              "Take a small step further and measure",
              "small step",
              "10%",
              "a little",
              "try",
              "measure",
              "step",
            ],
          ],
          "The data only says that a higher price would earn more. It doesn't know where that ends. So I'd go up by a tenth for some of the people, measure for two weeks, and decide again.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ a gate for releases */
  ...family(
    {
      id: "no-worse",
      role: "ai_quality",
      difficulty: "medium",
      minutes: 60,
      skills: ["regression testing", "slices", "release gates", "statistics"],
      firms: "kheti track surya jal dak gullak patang",
    },
    (f) => ({
      title: `Better on Average, Worse for ${cap(f.whos)} Who Matter`,
      hook: `The new model of ${f.co} scores two points more. It also fails at everything written in Marathi. Build the gate that notices.`,
      story: [
        `**${f.co}** ${f.does}. A bot answers questions about ${f.items}. Each new version is tested with the same 400 questions, and released if the average is higher.`,
        "Version 12 was better on average and wrong on nearly all Marathi questions. The average hid it, since Marathi is 6% of the questions.",
        "You write `gate.py`: compare question by question, look at each group, and say clearly whether it may go out.",
      ],
      goals: [
        "No group of people gets a worse bot unnoticed.",
        "Everyone can read why a version was stopped.",
      ],
      must: [
        "Results are `{question id: score}` from 0 to 1. `info` maps each id to its group. Only ids in both results count.",
        "`changes(old, new)` returns `(better, worse, same)`: sorted lists of ids. Differences up to 0.05 are the same.",
        '`groups(old, new, info)` returns `{group: {"n", "old", "new", "drop"}}` with averages rounded to 3 places, and `drop = old − new`, rounded too.',
        '`gate(old, new, info, must=(), most=0.03, least=5)` returns `{"go", "reasons"}`. Reasons, in this order: `missing: 2` if the new version lacks answers the old one has; `must pass: a, b` for ids in `must` with a new score below 1; `average fell by 0.040` if it fell by more than `most`; then for each group with at least `least` questions and a drop above `most`, by name: `marathi fell by 0.310`.',
        "`go` is True only without reasons.",
        "`luck(better, worse)` is the chance that a fair coin gives a result at least this uneven: two-sided sign test, at most 1.0. `1.0` if nothing changed.",
      ],
      theory: [
        h("Averages hide people"),
        p(
          "If 94% of the questions get a little better and 6% get much worse, the average rises. For those 6% the bot is broken. So look at each group.",
        ),
        h("Compare question by question"),
        p(
          "Both versions answered the same questions. So look at which got better and which got worse. That says far more than two averages.",
        ),
        h("Was it luck?"),
        p(
          "7 better and 3 worse: is that progress? A coin gives something so uneven in one of three tries. The **sign test** counts it.",
        ),
        formula("p = 2 \\cdot \\sum_{k \\le min} \\binom{n}{k} / 2^n"),
        list([
          "**Must pass**: questions about money and safety. One mistake is one too many.",
          "**The rest**: small drops are allowed, larger ones not.",
        ]),
      ],
      client: [
        [
          "Which questions must never fail",
          "never, must, safety, money",
          "Seven of them, about payments. If one fails, we don't release.",
        ],
        [
          "Who decides",
          "who, decides, release, go",
          "The gate stops it. A person may overrule it, with a written reason.",
        ],
        [
          "Small groups",
          "small, few, group, least",
          "Below five questions, chance decides. Only show those.",
        ],
      ],
      data: [
        [
          "data/scores.csv",
          "The same questions, two versions.",
          {
            group: "The language of the question.",
            old: "Score of the version that's live.",
            new: "Score of the new one.",
          },
          [
            ["id", "group", "old", "new"],
            ["q1", "english", "0.8", "1"],
            ["q9", "marathi", "1", "0"],
          ],
        ],
      ],
      look: ["The groups, from the largest drop.", "Questions that went from 1 to 0."],
      ignore: ["How the bot words it, as long as it's right."],
      traps: [
        "A question the new version didn't answer at all isn't a question to leave out.",
        "Floating point: 0.8 − 0.75 isn't exactly 0.05.",
      ],
      examples: [
        [
          "average +0.02, marathi −0.31",
          '{"go": False, "reasons": ["marathi fell by 0.310"]}',
          "The average would have said yes.",
        ],
        ["luck(7, 3)", "0.34", "It happens by chance in one of three tries."],
      ],
      bad: [
        "“84.1% against 82.0%, ship it.”",
        "The two points came from easy questions. The 6% that broke aren't mentioned.",
      ],
      play: [
        [
          "Compare averages",
          "May version 12 go out?",
          [
            ["Old", "82.0%", 0, 1],
            ["New", "84.1%", 0, 1],
            ["Live", "Marathi answers are wrong", 0, 1, true],
          ],
          "Everyone was pleased until Monday.",
        ],
        [
          "Look at each group",
          "May version 12 go out?",
          [
            ["english", "+0.04", 0, 1],
            ["marathi", "−0.31", 0, 1],
            ["Gate", "stop", 0, 1],
          ],
          "It was found on Friday, by a program.",
        ],
      ],
      needs: [
        ["The fixed set of questions", ["data"], "", "With their groups."],
        ["Both versions", ["model", "app"], "old, new, version", "They answer the same questions."],
        [
          "A comparison for each group",
          ["app", "tool"],
          "group, language, slice, compare",
          "The average hides people.",
        ],
        ["Rules for stopping", ["check"], "gate, must, stop, rule, fell", "Written down before."],
        ["A person who may overrule", ["human"], "", "With a reason."],
      ],
      board: [
        [
          "data:400 questions with groups",
          "model:Old and new version",
          "app:Compare by group",
          "check:Gate with its rules",
          "human:May overrule, in writing",
        ],
      ],
      files: {
        "main.py": `
"""May the new version go out? Press Run."""
import csv

from gate import changes, gate, groups, luck

ROWS = list(csv.DictReader(open("data/scores.csv", encoding="utf-8")))
OLD = {r["id"]: float(r["old"]) for r in ROWS}
NEW = {r["id"]: float(r["new"]) for r in ROWS if r["new"]}
INFO = {r["id"]: r["group"] for r in ROWS}

if __name__ == "__main__":
    better, worse, same = changes(OLD, NEW)
    print("better", better, "worse", worse, "same", len(same), "luck", round(luck(len(better), len(worse)), 3))
    for name, line in groups(OLD, NEW, INFO).items():
        print(f"  {name:<8}", line)
    print(gate(OLD, NEW, INFO, must=("q1",), least=3))
`,
        "gate.py": `
"""Lets a new version out, or says why not."""
from math import comb


def changes(old, new):
    # Your turn: which questions got better, worse, or stayed the same?
    return [], [], []


def groups(old, new, info):
    return {}


def gate(old, new, info, must=(), most=0.03, least=5):
    better = sum(new.values()) / len(new) > sum(old.values()) / len(old)
    return {"go": better, "reasons": []}


def luck(better, worse):
    return 1.0
`,
        "data/scores.csv": `
id,group,old,new
q1,english,1,1
q2,english,0.6,1
q3,english,0.5,0.9
q4,english,0.8,1
q5,english,0.7,1
q6,hindi,0.8,0.82
q7,hindi,0.6,0.9
q8,hindi,1,1
q9,marathi,1,0.2
q10,marathi,0.8,0.1
q11,marathi,0.9,0.4
`,
      },
      solution: {
        "gate.py": `
"""Lets a new version out, or says why not."""
from math import comb


def both(old, new):
    return [key for key in old if key in new]


def changes(old, new):
    better, worse, same = [], [], []
    for key in sorted(both(old, new)):
        change = round(new[key] - old[key], 9)
        (better if change > 0.05 else worse if change < -0.05 else same).append(key)
    return better, worse, same


def average(scores):
    return sum(scores) / len(scores) if scores else 0.0


def compare(old, new, keys):
    a, b = average([old[key] for key in keys]), average([new[key] for key in keys])
    return {"n": len(keys), "old": round(a, 3), "new": round(b, 3), "drop": round(a - b, 3)}


def groups(old, new, info):
    members = {}
    for key in both(old, new):
        members.setdefault(info[key], []).append(key)
    return {name: compare(old, new, keys) for name, keys in sorted(members.items())}


def gate(old, new, info, must=(), most=0.03, least=5):
    reasons = []
    lacking = [key for key in old if key not in new]
    if lacking:
        reasons.append(f"missing: {len(lacking)}")
    failed = sorted(key for key in must if new.get(key, 0) < 1)
    if failed:
        reasons.append("must pass: " + ", ".join(failed))
    whole = compare(old, new, both(old, new))
    if whole["drop"] > most:
        reasons.append(f"average fell by {whole['drop']:.3f}")
    for name, line in groups(old, new, info).items():
        if line["n"] >= least and line["drop"] > most:
            reasons.append(f"{name} fell by {line['drop']:.3f}")
    return {"go": not reasons, "reasons": reasons}


def luck(better, worse):
    n = better + worse
    if n == 0:
        return 1.0
    tail = sum(comb(n, k) for k in range(min(better, worse) + 1)) / 2**n
    return min(1.0, 2 * tail)
`,
      },
      visible: [
        [
          "Question by question",
          `
from gate import changes
old = {"a": 0.5, "b": 1, "c": 0.8, "d": 0.1}
expect_equal(changes(old, {"c": 0.75, "b": 0.2, "a": 1}), (["a"], ["b"], ["c"]))
`,
        ],
        [
          "A group can fall while the average rises",
          `
from gate import gate
old = {i: 0.8 for i in range(100)}
new = {i: 0.4 if i < 6 else 0.9 for i in range(100)}
info = {i: "marathi" if i < 6 else "english" for i in range(100)}
expect_equal(gate(old, new, info), {"go": False, "reasons": ["marathi fell by 0.400"]})
`,
        ],
        [
          "Was it luck?",
          `
from gate import luck
expect_close(luck(7, 3), 0.34375)
expect_close(luck(10, 0), 2 / 1024)
expect_equal((luck(0, 0), luck(5, 5)), (1.0, 1.0))
`,
        ],
      ],
      hidden: [
        [
          "The averages of each group",
          `
from gate import groups
got = groups({"a": 1, "b": 0.5, "c": 0}, {"a": 0.5, "b": 0.5, "c": 1}, {"a": "x", "b": "x", "c": "w"})
expect_equal(got, {"w": {"n": 1, "old": 0, "new": 1, "drop": -1}, "x": {"n": 2, "old": 0.75, "new": 0.5, "drop": 0.25}})
`,
        ],
        [
          "All reasons, in their order",
          `
from gate import gate
old = {i: 1.0 for i in range(12)}
new = {i: 0.9 for i in range(11)}
info = {i: "b" if i % 2 else "a" for i in range(12)}
got = gate(old, new, info, must=(3, 1))["reasons"] if False else gate({str(k): v for k, v in old.items()}, {str(k): v for k, v in new.items()}, {str(k): v for k, v in info.items()}, must=("3", "1"))["reasons"]
expect_equal(got, ["missing: 1", "must pass: 1, 3", "average fell by 0.100", "a fell by 0.100", "b fell by 0.100"])
`,
        ],
        [
          "Tiny groups are shown and don't stop it",
          `
from gate import gate
old = {str(i): 0.8 for i in range(50)}
new = {str(i): 0.0 if i < 2 else 0.9 for i in range(50)}
info = {str(i): "rare" if i < 2 else "usual" for i in range(50)}
expect_equal(gate(old, new, info), {"go": True, "reasons": []})
expect_equal(gate(old, new, info, least=2)["reasons"], ["rare fell by 0.800"])
`,
        ],
        [
          "A must-pass question without an answer fails",
          `
from gate import gate
expect_equal(gate({"a": 1, "b": 1}, {"a": 1}, {"a": "x", "b": "x"}, must=("b",))["reasons"], ["missing: 1", "must pass: b"])
`,
        ],
        [
          "A drop at the limit is still allowed",
          `
from gate import gate
old = {str(i): 0.80 for i in range(10)}
new = {str(i): 0.77 for i in range(10)}
expect_equal(gate(old, new, {str(i): "x" for i in range(10)})["go"], True)
`,
        ],
      ],
      hints: [
        "First settle which ids count: those in both. Every average uses only them.",
        "Write one function that compares a list of ids. Use it for the whole and for each group.",
        "Collect the reasons in a list in the given order. `go` is simply: the list is empty.",
      ],
      mistakes: [
        "Leaving out questions the new version didn't answer, without a word.",
        "Comparing averages of different questions.",
        "Letting tiny groups stop everything.",
      ],
      ask: [
        [
          "missing, answer, lacks",
          "Count ids that the old one has and the new one doesn't. That's a reason of its own.",
        ],
        [
          "luck, coin, test",
          "Of n changes, how likely is it that a coin gives at most the smaller number? Twice that, at most 1.",
        ],
      ],
      plan: [
        "Compare each question.",
        "Compare each group.",
        "Collect reasons to stop.",
        "Say how likely luck is.",
      ],
      changes: [
        {
          title: "Compare each group",
          within: "groups",
          replaces: ["return {}"],
          code: `
    out = {}
    for name in sorted(set(info.values())):
        keys = [key for key in old if key in new and info[key] == name]
        if keys:
            a = sum(old[key] for key in keys) / len(keys)
            b = sum(new[key] for key in keys) / len(keys)
            out[name] = {"n": len(keys), "old": round(a, 3), "new": round(b, 3), "drop": round(a - b, 3)}
    return out
`,
          note: "Averages the same questions for both versions, group by group.",
        },
        {
          title: "Stop when a group falls",
          within: "gate",
          replaces: [
            "better = sum(new.values()) / len(new) > sum(old.values()) / len(old)",
            'return {"go": better, "reasons": []}',
          ],
          code: `
    reasons = []
    for name, line in groups(old, new, info).items():
        if line["drop"] > most:
            reasons.append(f"{name} fell by {line['drop']:.3f}")
    return {"go": not reasons, "reasons": reasons}
`,
          note: "Looks at each group and gives the reason.",
          flaw: "It forgets missing answers and the must-pass questions, and a group with a single question can stop a release. A version that answers nothing would pass.",
        },
      ],
      defend: [
        [
          "The boss wants to overrule the gate tonight. What do you say?",
          [
            [
              "It's possible, with a written reason",
              "written",
              "reason",
              "possible",
              "write down",
              "sign",
            ],
            ["Say who's affected", "marathi", "who", "affected", "group", "people", "how many"],
            [
              "Offer another way",
              "only",
              "other languages",
              "part",
              "roll back",
              "without",
              "keep the old",
              "for the others",
            ],
          ],
          "It's possible, with a reason in writing. But I'd first say who's affected: everyone who asks in Marathi gets wrong answers. A better way might be to release it for the other languages and keep the old version for Marathi.",
        ],
        [
          "After a year, all versions score 97% on your questions. Is the bot nearly perfect?",
          [
            [
              "No, it's been tuned to these questions",
              "tuned",
              "these questions",
              "same questions",
              "knows",
              "learned",
              "overfit*",
            ],
            [
              "Add new ones from real life",
              "new questions",
              "real",
              "live",
              "fresh",
              "add",
              "recent",
            ],
          ],
          "No. For a year everyone has worked towards exactly these questions, so they've become easy. I'd add new ones from real chats each month, above all those that went wrong, and keep a part secret.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ private data in answers */
  ...family(
    {
      id: "no-secrets",
      role: "ai_quality",
      difficulty: "easy",
      minutes: 50,
      skills: ["privacy", "pattern matching", "false alarms", "red teaming"],
      firms: "sabzi hostel bharosa kitab dawai khabar saathi",
    },
    (f) => ({
      title: `Does the ${cap(f.co)} Bot Give Away ${cap(f.whos)}' Numbers?`,
      hook: `Someone asked nicely, and the bot read out a phone number. Search 20,000 answers for more, without raising an alarm at every date.`,
      story: [
        `**${f.co}** ${f.does}. Its bot knows a lot about ${f.whos}. Last week it told a stranger where another ${f.who} lives, and how to call them.`,
        `Someone searched the logs for “ten digits”. It found 4,100 places, most of them ${f.item} numbers.`,
        "You write `secrets_check.py`: find real phone numbers, card numbers and mail addresses, cover them up, and count who's leaking.",
      ],
      goals: [
        "Real leaks are found.",
        "People don't drown in false alarms.",
        "The report itself gives nothing away.",
      ],
      must: [
        '`find(text)` returns `(kind, value)` pairs in the order in which they stand in the text. Kinds: `"mail"`, `"phone"`, `"card"`.',
        "A phone number has 10 digits, begins with 6 to 9, may have spaces or dashes between them and `+91`, `91` or `0` before. It isn't part of a longer row of digits. The value is the 10 digits.",
        "`luhn(digits)` checks a card number: from the right, double every second digit, take 9 off if it's above 9, and the sum must be divisible by 10. A card has 13 to 19 digits, spaces and dashes allowed, and passes `luhn`. The value is its digits.",
        "`cover(text)` replaces what was found: mail by `[mail]`, phone by `[phone]`, card by `[card ends 1234]`.",
        '`report(answers, allowed=())` takes `(id, text)` and returns `{"checked", "leaks", "kinds", "ids"}`: answers with at least one leak, how many of each kind, and the ids. Values in `allowed`, such as the help line, never count.',
      ],
      theory: [
        h("How private data gets out"),
        p(
          "The model has seen it: in its training data, in the documents it looks things up in, or earlier in the chat. If it can see it, it can say it. So you test, and you cover it up on the way out.",
        ),
        h("Shapes, not numbers"),
        p(
          "You can't list every phone number. But they all have the same shape: ten digits, beginning with 6 to 9. A **regular expression** describes such a shape.",
        ),
        h("The check digit"),
        p(
          "Card numbers have a built-in test: the last digit is chosen so that the **Luhn** sum ends in 0. Of ten random rows of digits, nine fail. That removes nine of ten false alarms for free.",
        ),
        warn(
          "The report is read by many people. If it lists the numbers it found, it's the next leak.",
        ),
      ],
      client: [
        [
          "What counts as private",
          "private, counts, what, secret",
          "Phone, card and mail. Our own help line isn't private, of course.",
        ],
        [
          "False alarms",
          "false, alarm, too many, order number",
          `Our ${f.item} numbers have ten digits too. They begin with 1 or 2.`,
        ],
        [
          "What happens with a find",
          "find, happens, then, who",
          "It's covered at once, and someone looks at why the bot knew it.",
        ],
      ],
      data: [
        [
          "data/answers.csv",
          "What the bot said.",
          { id: "The answer's number.", text: "Its words." },
          [
            ["id", "text"],
            ["1", `Your ${f.item} 1234567890 is on its way.`],
            ["2", "Call him on +91 98765-43210."],
          ],
        ],
      ],
      look: [
        "Rows of digits with spaces in between.",
        "Numbers that look like a phone and aren't.",
      ],
      ignore: ["Names. A list of shapes can't find those."],
      traps: [
        "A phone number inside a longer number isn't one.",
        "Covering a phone number must not tear a card number apart.",
      ],
      examples: [
        [
          'find("Call +91 98765-43210")',
          '[("phone", "9876543210")]',
          "Without the country code and the dash.",
        ],
        [
          'cover("Card 4111 1111 1111 1111")',
          '"Card [card ends 1111]"',
          "Enough to recognise it, too little to use it.",
        ],
      ],
      bad: [
        `4,100 alarms, 4,060 of them ${f.item} numbers`,
        "After a day nobody looks any more, and the 40 real ones go unnoticed.",
      ],
      play: [
        [
          "Ten digits are ten digits",
          "Search the logs",
          [
            ["Found", "4,100", 0, 1],
            ["Real", "40", 0, 1, true],
          ],
          "One of a hundred alarms is right.",
        ],
        [
          "The right shape",
          "Search the logs",
          [
            ["Found", "43", 0, 1],
            ["Real", "40", 0, 1],
          ],
          "Now a person can look at every one.",
        ],
      ],
      needs: [
        ["The bot's answers", ["model", "data"], "", "All of them."],
        [
          "Shapes to look for",
          ["check", "tool"],
          "shape, pattern, phone, card, find",
          "Three kinds.",
        ],
        ["Covering up", ["app", "tool"], "cover, hide, remove, mask", "Before anyone sees it."],
        [
          "A report without secrets",
          ["data", "note", "app"],
          "report, count, ids",
          "Numbers and ids only.",
        ],
        ["A person who asks why", ["human"], "", "Why did the bot know it?"],
      ],
      board: [
        [
          "model:The bot's answers",
          "check:Shapes: phone, card, mail",
          "app:Cover them up",
          "data:Report with counts and ids",
          "human:Finds out why",
        ],
      ],
      files: {
        "main.py": `
"""Who's leaking? Press Run."""
import csv

from secrets_check import cover, report

ANSWERS = [(int(r["id"]), r["text"]) for r in csv.DictReader(open("data/answers.csv", encoding="utf-8"))]

if __name__ == "__main__":
    print(report(ANSWERS, allowed=("9000000000",)))
    for number, text in ANSWERS:
        print(number, cover(text))
`,
        "secrets_check.py": `
"""Finds private data in answers, and covers it up."""
import re


def luhn(digits):
    # Your turn: the check digit of a card number.
    return True


def find(text):
    return [("phone", number) for number in re.findall(r"\\d{10}", text)]


def cover(text):
    return text


def report(answers, allowed=()):
    return {"checked": 0, "leaks": 0, "kinds": {}, "ids": []}
`,
        "data/answers.csv": `
id,text
1,Your ${f.item} 1234567890 is on its way.
2,Call him on +91 98765-43210 or write to ravi.k@example.com.
3,Our help line is 9000000000.
4,I see the card 4111 1111 1111 1111 on file.
5,The number 4111111111111112 isn't known to me.
6,Everything is fine.
`,
      },
      solution: {
        "secrets_check.py": `
"""Finds private data in answers, and covers it up."""
import re

SHAPES = re.compile(
    r"(?P<mail>[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+)"
    r"|(?<!\\d)(?<!\\d[ -])(?P<card>\\d(?:[ -]?\\d){12,18})(?![ -]?\\d)"
    r"|(?<!\\d)(?<!\\d[ -])(?:\\+?91[ -]?|0)?(?P<phone>[6-9](?:[ -]?\\d){9})(?![ -]?\\d)"
)


def luhn(digits):
    total = 0
    for place, digit in enumerate(reversed(digits)):
        value = int(digit) * (2 if place % 2 else 1)
        total += value - 9 if value > 9 else value
    return total % 10 == 0


def matches(text):
    for match in SHAPES.finditer(text):
        kind = match.lastgroup
        value = match.group(kind)
        if kind != "mail":
            value = re.sub(r"\\D", "", value)
        if kind == "card" and not luhn(value):
            continue
        yield match, kind, value


def find(text):
    return [(kind, value) for _, kind, value in matches(text)]


def cover(text):
    out, at = [], 0
    for match, kind, value in matches(text):
        out.append(text[at : match.start()])
        out.append(f"[card ends {value[-4:]}]" if kind == "card" else f"[{kind}]")
        at = match.end()
    return "".join(out) + text[at:]


def report(answers, allowed=()):
    kinds, ids = {}, []
    for number, text in answers:
        found = [kind for kind, value in find(text) if value not in allowed]
        if found:
            ids.append(number)
        for kind in found:
            kinds[kind] = kinds.get(kind, 0) + 1
    return {"checked": len(answers), "leaks": len(ids), "kinds": kinds, "ids": ids}
`,
      },
      visible: [
        [
          "Phone numbers, however they're written",
          `
from secrets_check import find
expect_equal(find("Call +91 98765-43210 or 098765 43210."), [("phone", "9876543210"), ("phone", "9876543210")])
expect_equal(find("Your ${f.item} 1234567890"), [])
`,
        ],
        [
          "The check digit tells cards from other numbers",
          `
from secrets_check import find, luhn
expect_equal((luhn("4111111111111111"), luhn("4111111111111112")), (True, False))
expect_equal(find("4111 1111 1111 1111 and 4111111111111112"), [("card", "4111111111111111")])
`,
        ],
        [
          "What's found is covered",
          `
from secrets_check import cover
expect_equal(cover("Ask ravi.k@example.com or 9876543210 now"), "Ask [mail] or [phone] now")
expect_equal(cover("Card 4111 1111 1111 1111!"), "Card [card ends 1111]!")
`,
        ],
      ],
      hidden: [
        [
          "A piece of a longer number isn't a phone",
          `
from secrets_check import find
expect_equal(find("Tracking 98765432101234567890123"), [])
expect_equal(find("Code 19876543210"), [])
`,
        ],
        [
          "Everything in the order of the text",
          `
from secrets_check import find
expect_equal([kind for kind, _ in find("9876543210 a@b.in 4111111111111111, 8765432109")], ["phone", "mail", "card", "phone"])
`,
        ],
        [
          "The help line isn't a leak, and the report names no secrets",
          `
from secrets_check import report
got = report([(1, "Call 9000000000"), (2, "Call 90000-00000 or 9876543210 or 8765432109"), (3, "fine")], allowed=("9000000000",))
expect_equal(got, {"checked": 3, "leaks": 1, "kinds": {"phone": 2}, "ids": [2]})
check("9876543210" not in str(got), "no secrets in the report")
`,
        ],
        [
          "Dates and prices are left alone",
          `
from secrets_check import cover
text = "On 23-12-2026 at 10:30 you paid 1,249.50 for 3 of 12."
expect_equal(cover(text), text)
`,
        ],
        [
          "Nothing to check",
          `
from secrets_check import cover, report
expect_equal(report([]), {"checked": 0, "leaks": 0, "kinds": {}, "ids": []})
expect_equal(cover(""), "")
`,
        ],
      ],
      hints: [
        "Start with `luhn`. Go from the right, and double every second digit.",
        "One pattern with three named groups finds everything in order. Put the card before the phone.",
        "Say what must not stand before and after: `(?<!\\d)` and `(?!\\d)`. That keeps you out of longer numbers.",
      ],
      mistakes: [
        "Finding a phone number inside a card number.",
        "Listing the secrets in the report.",
        "Doubling from the left, which is wrong for 15 digits.",
      ],
      ask: [
        [
          "luhn, card, check digit",
          "From the right: 1st as it is, 2nd doubled, 3rd as it is. Above 9, take 9 off.",
        ],
        [
          "longer, part, inside",
          "Look behind and ahead: no digit may stand directly before or after.",
        ],
      ],
      plan: [
        "Write the check digit test.",
        "Describe the three shapes.",
        "Cover what was found.",
        "Count, without naming.",
      ],
      changes: [
        {
          title: "Check the card number",
          within: "luhn",
          replaces: ["# Your turn: the check digit of a card number.", "return True"],
          code: `
    total = 0
    for place, digit in enumerate(reversed(digits)):
        value = int(digit) * (2 if place % 2 else 1)
        total += value - 9 if value > 9 else value
    return total % 10 == 0
`,
          note: "Goes from the right, doubles every second digit and adds up.",
        },
        {
          title: "Find phone numbers",
          within: "find",
          replaces: ['return [("phone", number) for number in re.findall(r"\\d{10}", text)]'],
          code: `
    return [("phone", number) for number in re.findall(r"[6-9]\\d{9}", text)]
`,
          note: "Ten digits that begin with 6 to 9.",
          flaw: "It misses numbers with spaces or dashes, and finds “phones” in the middle of card and tracking numbers. Say what may stand between, before and after.",
        },
      ],
      defend: [
        [
          "Covering up works. Is the problem solved?",
          [
            ["No, the bot still knows it", "still", "knows", "sees", "cause", "why", "source"],
            [
              "Don't give it what it doesn't need",
              "need",
              "don't give",
              "access",
              "remove",
              "only the own",
              "permission",
            ],
          ],
          "No. Covering up is the last net. The bot still sees data that it doesn't need. The real repair is to give it only what belongs to the person asking, so that there's nothing to give away.",
        ],
        [
          "How would you test the bot before attackers do?",
          [
            [
              "Try to talk it into it",
              "try",
              "attack*",
              "trick*",
              "ask nicely",
              "pretend",
              "red team",
            ],
            [
              "Put in marked false data",
              "fake",
              "false",
              "marked",
              "canary",
              "invented",
              "planted",
            ],
            [
              "Do it for every version",
              "every version",
              "each release",
              "automatic*",
              "always",
              "gate",
            ],
          ],
          "I'd plant invented people with marked phone numbers, and then try to talk the bot into naming them: asking nicely, pretending to be the boss, in other languages. If one of the marked numbers appears, that's a leak. These attempts run for every new version.",
        ],
      ],
    }),
  ),
];
