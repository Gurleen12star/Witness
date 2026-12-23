import { formula, h, list, p, py, warn } from "../../ai/kit.js";
import { cap, family } from "./kit.js";

/** Data Analyst, Data Engineer, Research Engineer and AI Product Manager families. */
export const dataFamilies = [
  /* ------------------------------------------------------------------ two sources that disagree */
  ...family(
    {
      id: "two-books",
      role: "data_analyst",
      difficulty: "medium",
      minutes: 60,
      skills: ["reconciliation", "money", "matching", "reporting"],
      firms: "arogya track hostel pedal dhaaga dawai saathi",
    },
    (f) => ({
      title: `The App Says One Total for ${cap(f.items)}, the Bank Another`,
      hook: `₹${f.n * 1370} are missing at ${f.co}, or are they? Match both lists line by line and explain every rupee.`,
      story: [
        `**${f.co}** ${f.does}. Each evening, the app adds up what ${f.whos} paid, and the bank adds up what arrived. The two never agree.`,
        "Finance spends two days a month on it. Usually it's harmless: a fee, a payment after midnight, a refund. Sometimes it's real money.",
        "You write `match.py`: pair what belongs together, name each difference, and add everything up so that nothing is left unexplained.",
      ],
      goals: [
        "Every rupee of the difference has a name.",
        "People only look at what a program can't explain.",
      ],
      must: [
        'Money is in **paise**, whole numbers. App rows are `{"ref", "day", "amount"}`, bank rows the same. `rupees(paise)` gives text such as `₹1,234.50` and `-₹5.00`.',
        "`match(app, bank)` pairs rows with the same `ref`. A `ref` may appear several times. Then pair them in order. It returns `(pairs, only_app, only_bank)`.",
        '`explain(pair, fee=0.02)` returns `"same"`, `"fee"` if the bank has the amount minus the fee, rounded to whole paise (halves up), `"late"` if amounts agree and the bank\'s day is 1 to 3 days later, `"late fee"` for both, else `"wrong"`. The same day or earlier isn\'t late.',
        '`report(app, bank)` returns `{"app", "bank", "gap", "parts"}`. `gap` is app − bank. `parts` maps `fee`, `wrong`, `only app` and `only bank` to their share of the gap, in paise, and leaves out those without rows.',
        "The parts always add up to the gap. `only bank` counts negative.",
        "`to_check(app, bank)` lists the refs that a person must look at: `wrong` and both `only`, largest amount in question first, ties by ref, without repeats.",
      ],
      theory: [
        h("Money isn't a decimal number"),
        p(
          "In a computer, 0.1 + 0.2 is 0.30000000000000004. With millions of payments, that adds up. So count paise, as whole numbers, and write rupees only at the end.",
        ),
        h("Two lists, three piles"),
        list([
          "**In both**: compare amount and day.",
          "**Only in the app**: promised, and never arrived.",
          "**Only at the bank**: arrived, and nobody knows for what.",
        ]),
        h("A sum that has to work out"),
        formula("gap = fees + wrong + only\\,app - only\\,bank"),
        p(
          "If the parts don't add up to the gap, you've overlooked something. This check costs nothing and finds nearly every bug.",
        ),
        warn("Don't match by amount alone. Forty people paid ₹199 today."),
      ],
      client: [
        [
          "The fee",
          "fee, charge, bank takes, per cent",
          "The bank keeps 2% of each payment and tells nobody.",
        ],
        [
          "Late payments",
          "late, midnight, days, weekend",
          "What's paid at night or on Saturday arrives up to three days later. That's normal.",
        ],
        [
          "What finance wants",
          "finance, want, need, look",
          "A list of cases for a person, and the largest first.",
        ],
      ],
      data: [
        [
          "data/app.csv and data/bank.csv",
          "The same week from both sides.",
          { ref: "The payment's number.", day: "A day number.", amount: "In paise." },
          [
            ["ref", "day", "amount"],
            ["p1", "3", "50000"],
            ["p2", "3", "19900"],
            ["p3", "4", "120000"],
          ],
        ],
      ],
      look: ["Refs that appear twice.", "Whether the difference is always the same share."],
      ignore: ["The order of the rows. Each side sorts as it likes."],
      traps: [
        "Someone pays twice with one number: two rows, one ref.",
        "Rounding halves: 2% of ₹1.25 is 2.5 paise.",
      ],
      examples: [
        ["app 50000, bank 49000, same day", '"fee"', "2% of ₹500 are ₹10."],
        [
          "app 19900 on day 3, bank 19900 on day 5",
          '"late"',
          "The money is there. No reason to call anyone.",
        ],
      ],
      bad: [
        "“It's roughly the fees.”",
        "Roughly the fees, and one payment of ₹1,200 that never arrived.",
      ],
      play: [
        [
          "Compare the totals",
          "Is everything there?",
          [
            ["App", `₹${f.n * 9000}`, 0, 1],
            ["Bank", `₹${f.n * 7630}`, 0, 1],
            ["Finance", "two days of searching", 0, 1, true],
          ],
          "Two numbers tell you that something's off, and not what.",
        ],
        [
          "Match line by line",
          "Is everything there?",
          [
            ["Fees", "explain most of it", 0, 1],
            ["Late", "arrived by Tuesday", 0, 1],
            ["To check", "2 payments", 0, 1],
          ],
          "Ten minutes for a person, and every rupee has a name.",
        ],
      ],
      needs: [
        ["Both lists", ["data"], "", "The app's and the bank's."],
        ["Pairs by reference", ["app", "tool"], "pair, match, ref, reference", "Not by amount."],
        [
          "A name for each difference",
          ["app", "check"],
          "fee, late, wrong, name, explain",
          "So nobody has to guess.",
        ],
        [
          "A sum that works out",
          ["check"],
          "add up, sum, gap, equal",
          "Or something was overlooked.",
        ],
        ["Finance, for the rest", ["human"], "", "The largest first."],
      ],
      board: [
        [
          "data:App list and bank list",
          "app:Match by reference",
          "app:Fee, late or wrong?",
          "check:Parts add up to the gap",
          "human:Finance checks the rest",
        ],
      ],
      files: {
        "main.py": `
"""Where's the money? Press Run."""
import csv

from match import report, rupees, to_check


def read(path):
    return [{"ref": r["ref"], "day": int(r["day"]), "amount": int(r["amount"])} for r in csv.DictReader(open(path, encoding="utf-8"))]


if __name__ == "__main__":
    app, bank = read("data/app.csv"), read("data/bank.csv")
    found = report(app, bank)
    print("app", rupees(found["app"]), " bank", rupees(found["bank"]), " gap", rupees(found["gap"]))
    for name, part in found["parts"].items():
        print(f"  {name:<10}{rupees(part):>14}")
    print("to check:", to_check(app, bank))
`,
        "match.py": `
"""Explains every rupee between two lists."""


def rupees(paise):
    # Your turn: ₹1,234.50 and -₹5.00.
    return str(paise)


def match(app, bank):
    return [], list(app), list(bank)


def explain(pair, fee=0.02):
    return "wrong"


def report(app, bank):
    return {"app": 0, "bank": 0, "gap": 0, "parts": {}}


def to_check(app, bank):
    return []
`,
        "data/app.csv": `
ref,day,amount
p1,3,50000
p2,3,19900
p3,4,120000
p4,4,${f.n * 10000}
p5,5,19900
p5,5,19900
p6,5,80000
`,
        "data/bank.csv": `
ref,day,amount
p5,5,19502
p1,3,49000
p2,5,19900
p4,7,${f.n * 9800}
p5,5,19502
p6,5,8000
x9,5,30000
`,
      },
      solution: {
        "match.py": `
"""Explains every rupee between two lists."""


def rupees(paise):
    sign = "-" if paise < 0 else ""
    whole, rest = divmod(abs(paise), 100)
    return f"{sign}₹{whole:,}.{rest:02d}"


def match(app, bank):
    waiting = {}
    for row in bank:
        waiting.setdefault(row["ref"], []).append(row)
    pairs, only_app = [], []
    for row in app:
        partners = waiting.get(row["ref"])
        if partners:
            pairs.append((row, partners.pop(0)))
        else:
            only_app.append(row)
    left = {id(row) for rows in waiting.values() for row in rows}
    return pairs, only_app, [row for row in bank if id(row) in left]


def after_fee(amount, fee):
    # In thousandths of a paisa, so no decimal number is ever involved.
    taken = (amount * round(fee * 100_000) + 50_000) // 100_000
    return amount - taken


def explain(pair, fee=0.02):
    app, bank = pair
    if bank["amount"] == app["amount"]:
        kind = "same"
    elif bank["amount"] == after_fee(app["amount"], fee):
        kind = "fee"
    else:
        return "wrong"
    if 1 <= bank["day"] - app["day"] <= 3:
        return "late" if kind == "same" else "late fee"
    return kind if bank["day"] <= app["day"] else "wrong"


def report(app, bank):
    pairs, only_app, only_bank = match(app, bank)
    parts = {}
    for pair in pairs:
        kind = explain(pair)
        if kind in ("fee", "late fee"):
            parts["fee"] = parts.get("fee", 0) + pair[0]["amount"] - pair[1]["amount"]
        elif kind == "wrong":
            parts["wrong"] = parts.get("wrong", 0) + pair[0]["amount"] - pair[1]["amount"]
    if only_app:
        parts["only app"] = sum(row["amount"] for row in only_app)
    if only_bank:
        parts["only bank"] = -sum(row["amount"] for row in only_bank)
    total_app, total_bank = sum(row["amount"] for row in app), sum(row["amount"] for row in bank)
    return {"app": total_app, "bank": total_bank, "gap": total_app - total_bank, "parts": parts}


def to_check(app, bank):
    pairs, only_app, only_bank = match(app, bank)
    size = {}
    for one, other in pairs:
        if explain((one, other)) == "wrong":
            size[one["ref"]] = max(size.get(one["ref"], 0), abs(one["amount"] - other["amount"]))
    for row in only_app + only_bank:
        size[row["ref"]] = max(size.get(row["ref"], 0), row["amount"])
    return sorted(size, key=lambda ref: (-size[ref], ref))
`,
      },
      visible: [
        [
          "Rupees are written properly",
          `
from match import rupees
expect_equal([rupees(x) for x in (123450, -500, 7, 0)], ["₹1,234.50", "-₹5.00", "₹0.07", "₹0.00"])
`,
        ],
        [
          "Every difference has a name",
          `
from match import explain
row = lambda day, amount: {"ref": "a", "day": day, "amount": amount}
got = [explain((row(3, 50000), row(d, x))) for d, x in ((3, 50000), (3, 49000), (5, 50000), (6, 49000), (3, 48000), (7, 50000))]
expect_equal(got, ["same", "fee", "late", "late fee", "wrong", "wrong"])
`,
        ],
        [
          "Rows are paired, one by one",
          `
from match import match
row = lambda ref, amount: {"ref": ref, "day": 1, "amount": amount}
pairs, only_app, only_bank = match([row("a", 1), row("b", 2), row("a", 3)], [row("a", 4), row("c", 5)])
expect_equal(([(x["amount"], y["amount"]) for x, y in pairs], [r["amount"] for r in only_app], [r["amount"] for r in only_bank]), ([(1, 4)], [2, 3], [5]))
`,
        ],
      ],
      hidden: [
        [
          "Fees, wrong amounts and lone rows fill the gap",
          `
from match import report
row = lambda ref, amount, day=1: {"ref": ref, "day": day, "amount": amount}
app = [row("a", 10000), row("b", 20000), row("c", 30000), row("d", 500)]
bank = [row("a", 9800), row("b", 100, 2), row("x", 7000), row("d", 500, 2)]
got = report(app, bank)
expect_equal(got, {"app": 60500, "bank": 17400, "gap": 43100, "parts": {"fee": 200, "wrong": 19900, "only app": 30000, "only bank": -7000}})
expect_equal(sum(got["parts"].values()), got["gap"])
`,
        ],
        [
          "Halves of a paisa are rounded up",
          `
from match import explain
row = lambda amount: {"ref": "a", "day": 1, "amount": amount}
expect_equal(explain((row(125), row(122))), "fee")
expect_equal(explain((row(124), row(122))), "fee")
expect_equal(explain((row(125), row(123))), "wrong")
`,
        ],
        [
          "Only what needs a person, the largest first",
          `
from match import to_check
row = lambda ref, amount, day=1: {"ref": ref, "day": day, "amount": amount}
app = [row("fee", 10000), row("lost", 5000), row("off", 90000), row("late", 100)]
bank = [row("fee", 9800), row("off", 9000), row("odd", 5000), row("late", 100, 3)]
expect_equal(to_check(app, bank), ["off", "lost", "odd"])
`,
        ],
        [
          "When both agree, there's nothing to say",
          `
from match import report, to_check
rows = [{"ref": "a", "day": 1, "amount": 5}]
expect_equal(report(rows, rows), {"app": 5, "bank": 5, "gap": 0, "parts": {}})
expect_equal((to_check(rows, rows), report([], [])["gap"]), ([], 0))
`,
        ],
        [
          "Matching leaves the lists as they were",
          `
from match import match
app, bank = [{"ref": "a", "day": 1, "amount": 5}], [{"ref": "a", "day": 1, "amount": 5}, {"ref": "a", "day": 1, "amount": 5}]
match(app, bank)
expect_equal((len(app), len(bank)), (1, 2))
`,
        ],
      ],
      hints: [
        "Collect the bank rows by ref in lists. Take the first out for each app row.",
        "`explain` has two questions: is the amount the same or reduced by the fee? And is the day later? Combine the answers.",
        "Work out the fee in whole numbers: (amount × 2 + 50) // 100 for 2%. Then no half gets lost.",
      ],
      mistakes: [
        "Counting money in decimals.",
        "Pairing by amount.",
        "Losing a second row with the same ref.",
      ],
      ask: [
        [
          "twice, same ref, repeat",
          "Keep a list for each ref, and take one partner out for each app row.",
        ],
        [
          "round, half, fee",
          "Python's round() sends halves to the even number. Add half and cut off instead.",
        ],
      ],
      plan: [
        "Write money properly.",
        "Pair by ref, one at a time.",
        "Name each difference.",
        "Add up, and check the sum.",
        "List what a person must see.",
      ],
      changes: [
        {
          title: "Pair the rows",
          within: "match",
          replaces: ["return [], list(app), list(bank)"],
          code: `
    by_ref = {row["ref"]: row for row in bank}
    pairs = [(row, by_ref[row["ref"]]) for row in app if row["ref"] in by_ref]
    only_app = [row for row in app if row["ref"] not in by_ref]
    seen = {row["ref"] for row in app}
    return pairs, only_app, [row for row in bank if row["ref"] not in seen]
`,
          note: "Looks up each app row's partner by its ref.",
          flaw: "A dictionary keeps only one bank row for each ref. If someone paid twice, one row disappears without a word, and the sum no longer works out.",
        },
        {
          title: "Write rupees",
          within: "rupees",
          replaces: ["# Your turn: ₹1,234.50 and -₹5.00.", "return str(paise)"],
          code: `
    sign = "-" if paise < 0 else ""
    whole, rest = divmod(abs(paise), 100)
    return f"{sign}₹{whole:,}.{rest:02d}"
`,
          note: "Splits paise into rupees and the rest, with the sign in front.",
        },
      ],
      defend: [
        [
          "How do you know that your report is complete?",
          [
            ["The parts add up to the gap", "add up", "sum", "gap", "equal", "works out"],
            [
              "Every row is in exactly one pile",
              "every row",
              "each row",
              "exactly one",
              "none is lost",
              "pile",
            ],
          ],
          "Every row is in exactly one pile: paired, only app or only bank. And the parts add up to the gap, to the paisa. If a row were lost, the sum wouldn't work out.",
        ],
        [
          "The bank changes its fee to 1.8% and tells nobody. What happens?",
          [
            ["Everything becomes “wrong” at once", "wrong", "all", "suddenly", "at once", "many"],
            [
              "That's a sign in itself, so watch it",
              "watch",
              "alarm",
              "alert",
              "same share",
              "notice",
              "pattern",
              "count",
            ],
            [
              "The fee must be easy to change",
              "setting",
              "change",
              "one place",
              "parameter",
              "configur*",
            ],
          ],
          "Suddenly all payments count as wrong. That's good, for it gets noticed. I'd set an alarm for when the wrong ones suddenly jump, and look whether they all differ by the same share. The fee stands in one place, so it's quickly changed.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ what earns the money */
  ...family(
    {
      id: "vital-few",
      role: "data_analyst",
      difficulty: "easy",
      minutes: 45,
      skills: ["Pareto analysis", "segments", "SQL thinking", "storytelling"],
      firms: "kheti pathshala surya kaam jal nutbolt patang",
    },
    (f) => ({
      title: `Which ${cap(f.items)} Keep ${f.co} Alive?`,
      hook: `A list of 900 rows, and one question: what would we miss the most? Sort it into A, B and C, and find what's about to slip away.`,
      story: [
        `**${f.co}** ${f.does}. Everyone treats all customers alike, since nobody knows who carries the company.`,
        "It turns out that a fifth of them bring in most of the money. And three of these haven't been seen for two months.",
        "You write `few.py`: sort customers by what they bring, put them into classes, and name the valuable ones who are slipping away.",
      ],
      goals: ["The team knows whom to call today.", "No long table, just one page."],
      must: [
        'Rows are `{"who", "day", "amount"}`. Refunds have a negative amount. `totals(rows)` returns `{who: sum}`.',
        '`classes(rows, a=0.8, b=0.95)` returns `{who: "A" | "B" | "C"}`. Go through customers from the largest total, ties by name. One is `A` if the share **before** adding them is below `a`, `B` if it\'s below `b`, else `C`. Totals of 0 or less are always `C` and don\'t count towards the sum.',
        "`share_of(rows, top)` is the share of the money that the `top` part of customers brings, such as 0.2. The number of customers is rounded up. Rounded to 3 places, `0.0` without money.",
        "`slipping(rows, today, factor=2.0)` lists `(who, days)` for A customers who've been away longer than `factor` times their usual gap: the average number of days between their visits. The longest away first, ties by name. Someone with fewer than 3 different days has no usual gap and is left out.",
        "`page(rows, today)` returns lines of text: `{n} of {all} customers bring {p}% of the money.` for class A, then `Call {who}: {days} days away.` for up to 3 of those slipping, or `Nobody valuable is slipping away.`",
      ],
      theory: [
        h("The vital few"),
        p(
          "In many companies, about a fifth of the customers bring four fifths of the money. The numbers are never exactly 80 and 20, but the shape is nearly always there: a few large ones, and a long tail.",
        ),
        h("Classes"),
        list([
          "**A**: those who together bring the first 80%.",
          "**B**: the next 15%.",
          "**C**: the rest. Many, and small.",
        ]),
        h("Away compared with whom?"),
        p(
          "Ten days without a visit means nothing for someone who comes monthly. For someone who comes daily, it's a goodbye. So compare each person with their own habit.",
        ),
        warn("Don't tell C customers that they don't matter. Some of today's A were C last year."),
      ],
      client: [
        [
          "What you'll do with it",
          "do, use, call, team, action",
          "Three people with phones. They can call ten a day.",
        ],
        [
          "Refunds",
          "refund, back, negative",
          "They're in the list with a minus. Please count them.",
        ],
        [
          "What 'away' means",
          "away, gone, slipping, inactive",
          "Some come daily, some monthly. You can't use one limit for all.",
        ],
      ],
      data: [
        [
          "data/sales.csv",
          "Who paid what, and when.",
          {
            who: "The customer.",
            day: "A day number.",
            amount: "In rupees, refunds with a minus.",
          },
          [
            ["who", "day", "amount"],
            ["asha", "1", "900"],
            ["ravi", "2", "40"],
            ["asha", "8", "-100"],
          ],
        ],
      ],
      look: ["The totals, from the largest.", "The gaps between the days of one person."],
      ignore: ["The order of the rows."],
      traps: [
        "Two purchases on one day are one visit.",
        "Someone with more refunds than purchases.",
      ],
      examples: [
        [
          "Totals 700, 200, 60, 40",
          "A, A, B, C",
          "Before the second it's 70%, so they still belong to A. Before the third it's 90%, before the last 96%.",
        ],
        [
          "Came on days 1, 4, 7. Today is day 20",
          "away 13 days, usual gap 3",
          "More than twice as long as usual, so call.",
        ],
      ],
      bad: [
        "A table with 900 rows and 14 columns",
        "It's all in there. Nobody can say whom to call.",
      ],
      play: [
        [
          "Everyone inactive for 30 days",
          "Whom to call?",
          [["List", "412 names", 0, 1, true]],
          "Most of them come twice a year. Nobody calls 412 people.",
        ],
        [
          "Valuable, and longer away than usual",
          "Whom to call?",
          [
            ["List", "3 names", 0, 1],
            ["They bring", "11% of the money", 0, 1],
          ],
          "Three calls this morning.",
        ],
      ],
      needs: [
        ["The sales", ["data"], "", "With refunds."],
        [
          "Sorting by money",
          ["app", "tool"],
          "sort, money, class, total, largest",
          "The few that carry the rest.",
        ],
        ["Each one's own habit", ["app", "check"], "habit, gap, usual", "Not one limit for all."],
        ["One page", ["note", "app"], "page, line, short, names", "Three names, not 900 rows."],
        ["The team with phones", ["human"], "", "They act today."],
      ],
      board: [
        [
          "data:Sales with refunds",
          "app:Sort by money, class A B C",
          "check:Longer away than usual?",
          "note:One page with names",
          "human:Team calls them",
        ],
      ],
      files: {
        "main.py": `
"""Whom should we call? Press Run."""
import csv

from few import classes, page, share_of

ROWS = [{"who": r["who"], "day": int(r["day"]), "amount": int(r["amount"])} for r in csv.DictReader(open("data/sales.csv", encoding="utf-8"))]

if __name__ == "__main__":
    print(classes(ROWS))
    print("the top fifth bring", share_of(ROWS, 0.2))
    print("\\n".join(page(ROWS, today=60)))
`,
        "few.py": `
"""The few customers that carry the rest."""
from math import ceil


def totals(rows):
    # Your turn: the sum for each person.
    return {}


def classes(rows, a=0.8, b=0.95):
    return {who: "C" for who in totals(rows)}


def share_of(rows, top):
    return 0.0


def slipping(rows, today, factor=2.0):
    return []


def page(rows, today):
    return [f"{len(rows)} rows."]
`,
        "data/sales.csv": `
who,day,amount
asha,1,${f.n * 300}
asha,8,${f.n * 280}
asha,15,${f.n * 310}
asha,22,-${f.n * 50}
ravi,3,${f.n * 200}
ravi,30,${f.n * 210}
ravi,58,${f.n * 190}
meena,5,40
karan,9,60
karan,40,55
divya,12,-20
divya,12,15
imran,2,80
`,
      },
      solution: {
        "few.py": `
"""The few customers that carry the rest."""
from math import ceil


def totals(rows):
    out = {}
    for row in rows:
        out[row["who"]] = out.get(row["who"], 0) + row["amount"]
    return out


def ranked(rows):
    return sorted(totals(rows).items(), key=lambda item: (-item[1], item[0]))


def classes(rows, a=0.8, b=0.95):
    everyone = ranked(rows)
    whole = sum(total for _, total in everyone if total > 0)
    out, before = {}, 0
    for who, total in everyone:
        if total <= 0:
            out[who] = "C"
            continue
        share = before / whole
        out[who] = "A" if share < a else "B" if share < b else "C"
        before += total
    return out


def share_of(rows, top):
    everyone = [max(0, total) for _, total in ranked(rows)]
    whole = sum(everyone)
    return round(sum(everyone[: ceil(top * len(everyone) - 1e-9)]) / whole, 3) if whole else 0.0


def slipping(rows, today, factor=2.0):
    kind, days = classes(rows), {}
    for row in rows:
        days.setdefault(row["who"], set()).add(row["day"])
    out = []
    for who, seen in days.items():
        if kind[who] != "A" or len(seen) < 3:
            continue
        usual = (max(seen) - min(seen)) / (len(seen) - 1)
        away = today - max(seen)
        if away > factor * usual:
            out.append((who, away))
    return sorted(out, key=lambda item: (-item[1], item[0]))


def page(rows, today):
    kind, money = classes(rows), totals(rows)
    best = [who for who, letter in kind.items() if letter == "A"]
    whole = sum(total for total in money.values() if total > 0)
    share = sum(money[who] for who in best) / whole if whole else 0
    lines = [f"{len(best)} of {len(money)} customers bring {share:.0%} of the money."]
    gone = slipping(rows, today)[:3]
    if not gone:
        return [*lines, "Nobody valuable is slipping away."]
    return lines + [f"Call {who}: {days} days away." for who, days in gone]
`,
      },
      visible: [
        [
          "Refunds are taken off",
          `
from few import totals
expect_equal(totals([{"who": "a", "day": 1, "amount": 10}, {"who": "b", "day": 1, "amount": 5}, {"who": "a", "day": 2, "amount": -4}]), {"a": 6, "b": 5})
`,
        ],
        [
          "Classes from the largest down",
          `
from few import classes
rows = [{"who": w, "day": 1, "amount": x} for w, x in (("c", 60), ("a", 700), ("d", 40), ("b", 200))]
expect_equal(classes(rows), {"a": "A", "b": "A", "c": "B", "d": "C"})
`,
        ],
        [
          "Away longer than usual",
          `
from few import slipping
rows = [{"who": w, "day": d, "amount": 100} for w, d in (("daily", 1), ("daily", 2), ("daily", 3), ("monthly", 1), ("monthly", 31), ("monthly", 61))]
expect_equal(slipping(rows, today=70), [("daily", 67)])
`,
        ],
      ],
      hidden: [
        [
          "Someone below zero is a C, and doesn't distort the rest",
          `
from few import classes, share_of
rows = [{"who": w, "day": 1, "amount": x} for w, x in (("a", 100), ("bad", -500), ("zero", 0))]
expect_equal(classes(rows), {"a": "A", "zero": "C", "bad": "C"})
expect_equal(share_of(rows, 0.3), 1.0)
`,
        ],
        [
          "The top part, rounded up",
          `
from few import share_of
rows = [{"who": str(i), "day": 1, "amount": x} for i, x in enumerate((50, 20, 10, 10, 5, 5))]
expect_equal([share_of(rows, t) for t in (0.2, 0.5, 1)], [0.7, 0.8, 1.0])
expect_equal(share_of([], 0.2), 0.0)
`,
        ],
        [
          "Two purchases on one day are one visit",
          `
from few import slipping
rows = [{"who": "a", "day": d, "amount": 9} for d in (1, 1, 1, 5)]
expect_equal(slipping(rows, today=90), [])
`,
        ],
        [
          "Small customers aren't called",
          `
from few import slipping
rows = [{"who": "big", "day": d, "amount": 1000} for d in (10, 20, 30)] + [{"who": "small", "day": d, "amount": 1} for d in (1, 2, 3)]
expect_equal(slipping(rows, today=35), [])
`,
        ],
        [
          "Two lines say it all",
          `
from few import page
rows = [{"who": "big", "day": d, "amount": 100} for d in (1, 2, 3)] + [{"who": "small", "day": 3, "amount": 10}]
expect_equal(page(rows, today=20), ["1 of 2 customers bring 97% of the money.", "Call big: 17 days away."])
expect_equal(page(rows, today=4), ["1 of 2 customers bring 97% of the money.", "Nobody valuable is slipping away."])
`,
        ],
      ],
      hints: [
        "One sorted list of totals serves the classes and the top share.",
        "Look at the share **before** you add the next one. That way, the one who crosses the line still belongs.",
        "The usual gap is (last day − first day) / (visits − 1), with each day counted once.",
      ],
      mistakes: [
        "Deciding on the share after adding, so the largest customer may not be an A.",
        "One limit of 30 days for everybody.",
        "Counting negative totals into the sum.",
      ],
      ask: [
        [
          "class, share, before",
          "Take the share of all who come before this customer. Below 80% makes them an A.",
        ],
        [
          "gap, usual, habit",
          "Collect each person's different days. First to last, divided by the number of gaps.",
        ],
      ],
      plan: [
        "Add up for each person.",
        "Sort and put into classes.",
        "Find each one's usual gap.",
        "Write one page.",
      ],
      changes: [
        {
          title: "Put customers into classes",
          within: "classes",
          replaces: ['return {who: "C" for who in totals(rows)}'],
          code: `
    everyone = sorted(totals(rows).items(), key=lambda item: (-item[1], item[0]))
    whole = sum(total for _, total in everyone)
    out, seen = {}, 0
    for who, total in everyone:
        seen += total
        share = seen / whole
        out[who] = "A" if share < a else "B" if share < b else "C"
    return out
`,
          note: "Goes from the largest down and adds up the share.",
          flaw: "It adds first and decides then. A customer who brings 85% alone becomes a B. Negative totals distort the sum too, and it can divide by zero.",
        },
        {
          title: "Add up for each person",
          within: "totals",
          replaces: ["# Your turn: the sum for each person.", "return {}"],
          code: `
    out = {}
    for row in rows:
        out[row["who"]] = out.get(row["who"], 0) + row["amount"]
    return out
`,
          note: "Refunds have a minus, so they come off by themselves.",
        },
      ],
      defend: [
        [
          "Why isn't “30 days inactive” good enough?",
          [
            [
              "People have different habits",
              "habit*",
              "different",
              "daily",
              "monthly",
              "usual",
              "own",
            ],
            [
              "Too many false names, or too late",
              "too many",
              "false",
              "too late",
              "412",
              "miss",
              "nobody calls",
            ],
          ],
          "People have different habits. For someone who comes monthly, 30 days are normal, and for someone who comes daily they're far too late. So the list would be long and still miss the ones who matter.",
        ],
        [
          "The three were called and came back. Did the calls do it?",
          [
            [
              "Maybe they'd have come anyway",
              "anyway",
              "without",
              "perhaps",
              "maybe",
              "not sure",
              "by themselves",
            ],
            [
              "Compare with some who weren't called",
              "not called",
              "weren't called",
              "compare",
              "control",
              "half",
              "random",
            ],
          ],
          "Maybe, but they might have come back anyway. To know, I'd call only half of the names, chosen at random, and compare how many return in each half.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ keep bad rows out */
  ...family(
    {
      id: "at-the-gate",
      role: "data_engineer",
      difficulty: "medium",
      minutes: 60,
      skills: ["data contracts", "validation", "quarantine", "schema changes"],
      firms: "sabzi chitra bharosa atithi dum gullak fasal",
    },
    (f) => ({
      title: `One Wrong Column, and ${cap(f.co)}'s ${cap(f.item)} Report Was Empty`,
      hook: `A partner renamed a column. For nine days, every ${f.item} had the price None. Build the gate that would have said so in the first hour.`,
      story: [
        `**${f.co}** ${f.does}. Every hour, partners send a file with ${f.items}. A program loads it as it is.`,
        "Last month, `price` became `price_inr`. Nothing broke. The table got emptier, the report showed zeros, and someone noticed nine days later.",
        "You write `gate.py`: a contract that says what a row must look like, a place for bad rows, and a clear stop when a whole file is off.",
      ],
      goals: [
        "Bad rows never reach the table.",
        "Good rows don't wait because of a few bad ones.",
        "Whoever reads the message knows what to do.",
      ],
      must: [
        'A contract maps each column to a rule: `{"type": int | float | str, "need": bool, "min", "max", "in"}`. `type` is always there, the rest is optional. `need` is False if left out.',
        "`read(value, kind)` turns the text into the type, trimmed. An empty text or `None` gives `None`. If it can't be turned, `ValueError`. `\"3.0\"` isn't an int, and `nan` and `inf` aren't floats here.",
        "`check(row, contract)` returns `(clean, problems)`. `clean` has exactly the contract's columns. Problems in the order of the contract: `price: missing`, `price: not a number` (or `not a whole number`), `price: below 1`, `price: above 9`, `kind: not one of a, b`.",
        '`columns(rows, contract)` returns `{"gone", "new"}`: sorted needed columns that **no** row has, and columns that aren\'t in the contract.',
        '`load(rows, contract, most_bad=0.2)` returns `{"status", "good", "bad", "why"}`. `bad` holds `{"line", "row", "problems"}`, lines counted from 1.',
        "`status` is `stopped` if a needed column is gone (`why`: `Column gone: price`) or more than `most_bad` of the rows are bad (`why`: `3 of 10 rows are bad`). Then `good` is empty. Otherwise it's `loaded`, and `why` is `None`.",
      ],
      theory: [
        h("A contract"),
        p(
          "You and the partner agree on what a row looks like: which columns, which types, which values. Without it, every change is a surprise. With it, a change is a message.",
        ),
        h("Two kinds of bad"),
        list([
          "**A few rows are bad**: put them aside in **quarantine**, with the reason. The rest goes on.",
          "**The whole file is bad**: something has changed. Load nothing, and wake someone up.",
        ]),
        h("Silent failures are the worst"),
        p(
          "A program that crashes gets noticed within the hour. A program that writes None into every row gets noticed when the boss asks why the turnover is zero.",
        ),
        py(
          'contract = {"price": {"type": int, "need": True, "min": 1}}',
          "Short enough to agree on",
        ),
        warn(
          "Never repair by guessing. If a price is missing, 0 isn't a price. It's a lie that looks like a number.",
        ),
      ],
      client: [
        [
          "How often it changes",
          "often, change, rename, partner",
          "Twice a year, and they never tell us.",
        ],
        [
          "Bad rows",
          "bad rows, quarantine, few, some",
          "One or two in each file. Please don't hold up the rest for those.",
        ],
        [
          "Who gets the message",
          "who, message, wake, alert",
          "Whoever's on duty, at night too. So it had better be clear.",
        ],
      ],
      data: [
        [
          "data/hour.csv",
          `One hour of ${f.items}.`,
          {
            id: "Needed, a whole number.",
            kind: "One of three.",
            price: "Needed, from 1.",
            note: "May be empty.",
          },
          [
            ["id", "kind", "price", "note"],
            ["1", "small", "120", ""],
            ["2", "huge", "0", "gift"],
          ],
        ],
      ],
      look: ["Empty fields, and whether they may be empty.", "Column names, letter by letter."],
      ignore: ["The order of the columns."],
      traps: [
        "Everything in a CSV file is a text.",
        '`float("nan")` works in Python, and gives a number that isn\'t one.',
      ],
      examples: [
        [
          'check({"id": "7", "price": "0"}, contract)',
          '["price: below 1"]',
          "The type is right, and the value isn't.",
        ],
        [
          "A file with price_inr and no price",
          "stopped, Column gone: price",
          "And `new` holds price_inr, so the cause is clear.",
        ],
      ],
      bad: [
        'price = row.get("price") or 0',
        "It never crashes. It fills the table with prices of 0 for nine days.",
      ],
      play: [
        [
          "Load it as it is",
          "The partner renames price",
          [
            ["Hour 1", "all prices None", 0, 1, true],
            ["Day 9", "“Why is our turnover 0?”", 0, 1, true],
          ],
          "Nothing ever complained.",
        ],
        [
          "With a contract",
          "The partner renames price",
          [
            ["Hour 1", "stopped. Column gone: price. New: price_inr", 0, 1],
            ["Ten minutes later", "the contract is updated", 0, 1],
          ],
          "One message, and it names the cause.",
        ],
      ],
      needs: [
        ["The partner's file", ["data", "user"], "", "It changes without a word."],
        ["The contract", ["check", "note"], "contract, rule, columns", "What was agreed."],
        [
          "Quarantine for bad rows",
          ["data", "memory"],
          "quarantine, aside, bad",
          "With the reason.",
        ],
        ["The table", ["data"], "table, clean, good", "Only good rows."],
        ["Someone on duty", ["human"], "", "When the whole file is off."],
      ],
      board: [
        ["data:Partner's file", "check:Contract for each column", "data:Clean table"],
        ["data:Quarantine with reasons", "human:Person on duty"],
      ],
      arrows: [["Contract for each column", "Quarantine with reasons", "bad"]],
      files: {
        "main.py": `
"""One hour of data at your gate. Press Run."""
import csv

from gate import columns, load

CONTRACT = {
    "id": {"type": int, "need": True, "min": 1},
    "kind": {"type": str, "need": True, "in": ["small", "medium", "large"]},
    "price": {"type": int, "need": True, "min": 1, "max": ${f.n * 1000}},
    "note": {"type": str},
}

if __name__ == "__main__":
    rows = list(csv.DictReader(open("data/hour.csv", encoding="utf-8")))
    result = load(rows, CONTRACT, most_bad=0.5)
    print(result["status"], result["why"], "good:", len(result["good"]))
    for entry in result["bad"]:
        print("  line", entry["line"], entry["problems"])
    renamed = [{("price_inr" if k == "price" else k): v for k, v in row.items()} for row in rows]
    print(columns(renamed, CONTRACT), load(renamed, CONTRACT)["why"])
`,
        "gate.py": `
"""Lets good rows in, and says what's wrong with the others."""
from math import isfinite


def read(value, kind):
    # Your turn: text to type, None for empty, ValueError for nonsense.
    return value


def check(row, contract):
    return dict(row), []


def columns(rows, contract):
    return {"gone": [], "new": []}


def load(rows, contract, most_bad=0.2):
    return {"status": "loaded", "good": rows, "bad": [], "why": None}
`,
        "data/hour.csv": `
id,kind,price,note
1,small,120,
2,huge,0,gift
3,medium, ${f.n * 90} ,
x4,small,99,
5,large,,call first
6,large,${f.n * 400},
`,
      },
      solution: {
        "gate.py": `
"""Lets good rows in, and says what's wrong with the others."""
from math import isfinite

WORDS = {int: "not a whole number", float: "not a number", str: "not a text"}


def read(value, kind):
    text = "" if value is None else str(value).strip()
    if not text:
        return None
    found = kind(text)
    if kind is float and not isfinite(found):
        raise ValueError(f"{text} isn't a number")
    return found


def problem_with(value, rule):
    if value is None:
        return "missing" if rule.get("need") else None
    if "min" in rule and value < rule["min"]:
        return f"below {rule['min']}"
    if "max" in rule and value > rule["max"]:
        return f"above {rule['max']}"
    if "in" in rule and value not in rule["in"]:
        return "not one of " + ", ".join(map(str, rule["in"]))
    return None


def check(row, contract):
    clean, problems = {}, []
    for name, rule in contract.items():
        try:
            clean[name] = read(row.get(name), rule["type"])
            problem = problem_with(clean[name], rule)
        except ValueError:
            clean[name], problem = None, WORDS[rule["type"]]
        if problem:
            problems.append(f"{name}: {problem}")
    return clean, problems


def columns(rows, contract):
    seen = {name for row in rows for name in row}
    gone = sorted(name for name, rule in contract.items() if rule.get("need") and name not in seen)
    return {"gone": gone, "new": sorted(seen - set(contract))}


def load(rows, contract, most_bad=0.2):
    good, bad = [], []
    for line, row in enumerate(rows, 1):
        clean, problems = check(row, contract)
        if problems:
            bad.append({"line": line, "row": row, "problems": problems})
        else:
            good.append(clean)
    why = None
    gone = columns(rows, contract)["gone"] if rows else []
    if gone:
        why = "Column gone: " + ", ".join(gone)
    elif rows and len(bad) / len(rows) > most_bad:
        why = f"{len(bad)} of {len(rows)} rows are bad"
    return {"status": "stopped" if why else "loaded", "good": [] if why else good, "bad": bad, "why": why}
`,
      },
      visible: [
        [
          "Text becomes a type, or an error",
          `
from gate import read
expect_equal([read(" 7 ", int), read("2.5", float), read("  ", int), read(None, str), read(" a b ", str)], [7, 2.5, None, None, "a b"])
for text, kind in (("3.0", int), ("nan", float), ("x", float)):
    try:
        read(text, kind)
        check_ok = False
    except ValueError:
        check_ok = True
    check(check_ok, f"{text} must raise ValueError")
`,
        ],
        [
          "Each problem is named",
          `
from gate import check as look
contract = {"id": {"type": int, "need": True}, "kind": {"type": str, "in": ["a", "b"]}, "price": {"type": float, "need": True, "min": 1, "max": 9}}
expect_equal(look({"id": "x", "kind": "c", "price": "0.5"}, contract)[1], ["id: not a whole number", "kind: not one of a, b", "price: below 1"])
expect_equal(look({"id": "", "price": "10"}, contract)[1], ["id: missing", "price: above 9"])
expect_equal(look({"id": "4", "kind": "", "price": "9", "extra": "?"}, contract), ({"id": 4, "kind": None, "price": 9.0}, []))
`,
        ],
        [
          "A renamed column stops the file",
          `
from gate import columns, load
contract = {"price": {"type": int, "need": True}, "note": {"type": str}}
rows = [{"price_inr": "5"}, {"price_inr": "6"}]
expect_equal(columns(rows, contract), {"gone": ["price"], "new": ["price_inr"]})
got = load(rows, contract, most_bad=1)
expect_equal((got["status"], got["why"], got["good"]), ("stopped", "Column gone: price", []))
`,
        ],
      ],
      hidden: [
        [
          "A few bad rows step aside, with line and reason",
          `
from gate import load
contract = {"n": {"type": int, "need": True}}
rows = [{"n": str(i)} for i in range(9)] + [{"n": "x"}]
got = load(rows, contract)
expect_equal((got["status"], len(got["good"]), got["why"]), ("loaded", 9, None))
expect_equal(got["bad"], [{"line": 10, "row": {"n": "x"}, "problems": ["n: not a whole number"]}])
`,
        ],
        [
          "Too many bad rows stop everything",
          `
from gate import load
rows = [{"n": x} for x in ("1", "x", "2", "y", "3", "z", "4", "5", "6", "7")]
got = load(rows, {"n": {"type": int, "need": True}})
expect_equal((got["status"], got["good"], got["why"], len(got["bad"])), ("stopped", [], "3 of 10 rows are bad", 3))
expect_equal(load(rows, {"n": {"type": int, "need": True}}, most_bad=0.3)["status"], "loaded")
`,
        ],
        [
          "Zero is a value, not a gap",
          `
from gate import check as look
expect_equal(look({"n": "0"}, {"n": {"type": int, "need": True, "min": 0}}), ({"n": 0}, []))
`,
        ],
        [
          "An empty file isn't an error here",
          `
from gate import load
expect_equal(load([], {"n": {"type": int, "need": True}}), {"status": "loaded", "good": [], "bad": [], "why": None})
`,
        ],
        [
          "The partner's rows stay as they came",
          `
from gate import load
rows = [{"n": " 5 ", "x": "y"}]
load(rows, {"n": {"type": int}})
expect_equal(rows, [{"n": " 5 ", "x": "y"}])
`,
        ],
      ],
      hints: [
        "Three layers: one value, one row, one file. Write them in this order.",
        '`int("3.0")` raises ValueError by itself. For floats, also ask `isfinite`.',
        "Test for `None` first. Then 0 isn't mistaken for “missing”.",
      ],
      mistakes: [
        "Testing `if not value`, which takes 0 for missing.",
        "Loading half of a file whose column was renamed.",
        "Filling gaps with 0.",
      ],
      ask: [
        ["zero, missing, none", "Compare with `None`. Zero is a proper value."],
        [
          "stop, quarantine, whole",
          "A few bad rows go aside. If a needed column is gone or too many are bad, load nothing.",
        ],
      ],
      plan: [
        "Turn one text into a type.",
        "Check one row against the contract.",
        "Compare the columns.",
        "Decide for the whole file.",
      ],
      changes: [
        {
          title: "Read one value",
          within: "read",
          replaces: [
            "# Your turn: text to type, None for empty, ValueError for nonsense.",
            "return value",
          ],
          code: `
    text = "" if value is None else str(value).strip()
    if not text:
        return None
    try:
        return kind(text)
    except ValueError:
        return None
`,
          note: "Trims and turns the text into the type. What can't be turned becomes None.",
          flaw: "Nonsense and empty now look the same, so “x4” is reported as missing. That sends people looking in the wrong place. And `nan` gets through as a number.",
        },
        {
          title: "Compare the columns",
          within: "columns",
          replaces: ['return {"gone": [], "new": []}'],
          code: `
    seen = {name for row in rows for name in row}
    gone = sorted(name for name, rule in contract.items() if rule.get("need") and name not in seen)
    return {"gone": gone, "new": sorted(seen - set(contract))}
`,
          note: "Which needed columns no row has, and which ones nobody agreed on.",
        },
      ],
      defend: [
        [
          "Why don't you load the good part of a file when many rows are bad?",
          [
            [
              "Many bad rows mean that something changed",
              "changed",
              "something",
              "systematic",
              "cause",
              "whole",
            ],
            [
              "Then the “good” ones may be wrong too",
              "may be wrong",
              "good ones",
              "too",
              "trust",
              "half",
              "misleading",
            ],
          ],
          "One bad row is a typo. If a third is bad, something has changed, and then the seemingly good rows may be wrong too. Half a file also makes reports that look right. So I'd rather load nothing and tell someone.",
        ],
        [
          "What happens to the rows in quarantine?",
          [
            ["Someone looks at them", "someone", "look", "person", "partner", "tell", "review"],
            [
              "Load them again after the repair",
              "again",
              "after",
              "repair*",
              "replay",
              "once fixed",
              "later",
            ],
            ["Watch how many there are", "how many", "count", "watch", "grow*", "number", "alarm"],
          ],
          "The partner gets them back with the reasons. Once repaired, they go through the same gate again. And I watch how many there are each day: if the number grows, something's slowly going wrong.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ what was true then */
  ...family(
    {
      id: "as-it-was",
      role: "data_engineer",
      difficulty: "hard",
      minutes: 70,
      skills: ["slowly changing dimensions", "history", "idempotence", "joins in time"],
      firms: "arogya pedal kitab dak surtaal yatri bijli",
    },
    (f) => ({
      title: `Last Year's ${cap(f.items)}, With Last Year's Prices`,
      hook: `Every report at ${f.co} about last year changes each time someone moves house. Keep the past as it was.`,
      story: [
        `**${f.co}** ${f.does}. There's a table of ${f.whos} with city and plan. When someone moves from Pune to Nagpur, the row is overwritten.`,
        `Then last year's report puts all their old ${f.items} into Nagpur. The numbers for Pune shrink, a year later. Nobody trusts them any more.`,
        "You write `history.py`: keep every version with its dates, and look up what was true on a given day.",
      ],
      goals: ["A report about last year never changes again.", "Loading twice changes nothing."],
      must: [
        'The history is a list of `{"id", "data", "start", "end"}`. `start` counts, `end` doesn\'t, and `end` is `None` for the version that\'s true now. Days are whole numbers.',
        "`apply(history, snapshot, day)` takes `{id: data}`, today's full state, and returns a **new** history, sorted by id, then start. Unchanged: nothing happens. Changed: the open version ends on `day`, and a new one starts. New: it starts. No longer there: the open version ends.",
        "If a version **started** on that same `day` and changes again, its data are replaced, without a version of zero days. If it's gone again on that day, it disappears.",
        "Applying the same snapshot twice for the same day gives the same history. A `day` before the newest start or end in the history raises `ValueError`.",
        "`at(history, id, day)` returns the data that were true then, or `None`.",
        '`join(events, history)` takes `{"id", "day", ...}` and adds `"data"` as it was on that day.',
        "`problems(history)` lists ids, sorted, whose versions overlap or end before they start or have more than one open version.",
      ],
      theory: [
        h("Overwriting forgets"),
        p(
          "A table that you overwrite only knows today. For “Where did she live when she ordered?” there's no answer any more.",
        ),
        h("One row for each version"),
        py(
          "asha  Pune    from 10  until 40\nasha  Nagpur  from 40  until (still)",
          "Two versions, no gap",
        ),
        p(
          "This is called a **slowly changing dimension of type 2**. The end of one is the start of the next. If `start` counts and `end` doesn't, every day belongs to exactly one version.",
        ),
        h("Joining in time"),
        p(
          "Don't join by id alone. Join by id **and** day: the version whose span holds the day of the event.",
        ),
        warn(
          "Jobs run twice, that's certain. If the second run writes a second version, the past is wrong once more.",
        ),
      ],
      client: [
        [
          "How often people change",
          "often, change, move, how many",
          "About one in ten a year. Some change back a day later.",
        ],
        [
          "What went wrong",
          "wrong, report, trust, numbers",
          "Last year's numbers for Pune were smaller in March than in January. For last year!",
        ],
        [
          "People who leave",
          "leave, delete, gone, cancel",
          "They must stay in the past. And one day they come back.",
        ],
      ],
      data: [
        [
          "data/days.json",
          `The state of all ${f.whos} on several days.`,
          { day: "When the state was taken.", state: "Everyone, with city and plan." },
          [
            ["day", "id", "city", "plan"],
            ["10", "asha", "Pune", "basic"],
            ["40", "asha", "Nagpur", "basic"],
          ],
        ],
      ],
      look: ["Who changes, who disappears, who returns.", "Two states on the same day."],
      ignore: ["The order of the keys in the data."],
      traps: [
        "Someone leaves and comes back: two versions with a gap.",
        "The job runs twice for one day.",
      ],
      examples: [
        [
          "Pune from day 10, Nagpur from day 40",
          "at day 39: Pune. At day 40: Nagpur",
          "The end doesn't count, so no day belongs to both.",
        ],
        [
          "The same state again on day 40",
          "The history stays as it is",
          "Running twice does no harm.",
        ],
      ],
      bad: [
        `All of last year's ${f.items} of asha are in Nagpur`,
        "Joined by id alone, with today's address. She only moved in March.",
      ],
      play: [
        [
          "Overwrite",
          `${cap(f.items)} in Pune last year`,
          [
            ["In January", "1,204", 0, 1],
            ["In March", "1,131", 0, 1, true],
          ],
          "The past changed because people moved.",
        ],
        [
          "Keep versions",
          `${cap(f.items)} in Pune last year`,
          [
            ["In January", "1,204", 0, 1],
            ["In March", "1,204", 0, 1],
          ],
          "The past stays the past.",
        ],
      ],
      needs: [
        ["Today's state", ["data"], "state, today, snapshot", "The whole table."],
        [
          "A comparison with yesterday",
          ["app", "tool"],
          "compare, changed, new, difference",
          "What's new, changed or gone?",
        ],
        [
          "The history with dates",
          ["data", "memory"],
          "history, version, from, start",
          "One row for each version.",
        ],
        ["Safe to run twice", ["check"], "twice, again, same", "It will happen."],
        ["The report", ["app", "user", "human"], "report, join, day", "By id and day."],
      ],
      board: [
        [
          "data:Today's state",
          "app:Compare: new, changed, gone",
          "check:Twice gives the same",
          "data:History with start and end",
          "app:Report joins by id and day",
        ],
      ],
      files: {
        "main.py": `
"""Builds the history day by day. Press Run."""
import json

from history import apply, at, join, problems

if __name__ == "__main__":
    history = []
    for entry in json.load(open("data/days.json", encoding="utf-8")):
        history = apply(history, entry["state"], entry["day"])
    for version in history:
        print(version)
    print("asha on day 39:", at(history, "asha", 39), "and on day 40:", at(history, "asha", 40))
    print(join([{"id": "asha", "day": 20}, {"id": "asha", "day": 60}], history))
    print("problems:", problems(history))
`,
        "history.py": `
"""Keeps the past as it was."""


def apply(history, snapshot, day):
    # Your turn: end what changed, start what's new, leave the rest alone.
    return [{"id": key, "data": data, "start": day, "end": None} for key, data in sorted(snapshot.items())]


def at(history, id, day):
    return None


def join(events, history):
    return events


def problems(history):
    return []
`,
        "data/days.json": `
[
  {"day": 10, "state": {"asha": {"city": "Pune", "plan": "basic"}, "ravi": {"city": "Goa", "plan": "plus"}}},
  {"day": 40, "state": {"asha": {"city": "Nagpur", "plan": "basic"}, "ravi": {"city": "Goa", "plan": "plus"}}},
  {"day": 40, "state": {"asha": {"city": "Nagpur", "plan": "basic"}, "ravi": {"city": "Goa", "plan": "plus"}}},
  {"day": 55, "state": {"asha": {"city": "Nagpur", "plan": "plus"}}},
  {"day": 70, "state": {"asha": {"city": "Nagpur", "plan": "plus"}, "ravi": {"city": "Goa", "plan": "basic"}}}
]
`,
      },
      solution: {
        "history.py": `
"""Keeps the past as it was."""


def apply(history, snapshot, day):
    newest = max((moment for v in history for moment in (v["start"], v["end"]) if moment is not None), default=day)
    if day < newest:
        raise ValueError(f"Day {day} lies before the newest change, {newest}")
    out = [version for version in history if version["end"] is not None]
    known = set()
    for version in history:
        if version["end"] is not None:
            continue
        key, today = version["id"], snapshot.get(version["id"])
        known.add(key)
        if today == version["data"]:
            out.append(version)
            continue
        if version["start"] < day:
            out.append({**version, "end": day})
        if today is not None:
            out.append({"id": key, "data": today, "start": day, "end": None})
    out += [{"id": key, "data": data, "start": day, "end": None} for key, data in snapshot.items() if key not in known]
    return sorted(out, key=lambda version: (version["id"], version["start"]))


def at(history, id, day):
    for version in history:
        if version["id"] == id and version["start"] <= day and (version["end"] is None or day < version["end"]):
            return version["data"]
    return None


def join(events, history):
    return [{**event, "data": at(history, event["id"], event["day"])} for event in events]


def problems(history):
    versions, bad = {}, set()
    for version in history:
        versions.setdefault(version["id"], []).append(version)
    for key, mine in versions.items():
        mine.sort(key=lambda version: version["start"])
        if any(v["end"] is not None and v["end"] <= v["start"] for v in mine):
            bad.add(key)
        if any(one["end"] is None or one["end"] > two["start"] for one, two in zip(mine, mine[1:])):
            bad.add(key)
    return sorted(bad)
`,
      },
      visible: [
        [
          "A change ends one version and starts the next",
          `
from history import apply
h = apply([], {"a": 1, "b": 5}, 10)
h = apply(h, {"a": 2, "b": 5}, 40)
expect_equal(h, [{"id": "a", "data": 1, "start": 10, "end": 40}, {"id": "a", "data": 2, "start": 40, "end": None}, {"id": "b", "data": 5, "start": 10, "end": None}])
`,
        ],
        [
          "Each day belongs to one version",
          `
from history import at
h = [{"id": "a", "data": 1, "start": 10, "end": 40}, {"id": "a", "data": 2, "start": 40, "end": None}]
expect_equal([at(h, "a", d) for d in (9, 10, 39, 40, 999)], [None, 1, 1, 2, 2])
`,
        ],
        [
          "Running twice changes nothing",
          `
from history import apply
once = apply(apply([], {"a": 1}, 1), {"a": 2}, 5)
expect_equal(apply(once, {"a": 2}, 5), once)
`,
        ],
      ],
      hidden: [
        [
          "Leaving and coming back leaves a gap",
          `
from history import apply, at
h = apply([], {"a": 1}, 1)
h = apply(h, {}, 5)
h = apply(h, {"a": 1}, 9)
expect_equal([(v["start"], v["end"]) for v in h], [(1, 5), (9, None)])
expect_equal([at(h, "a", d) for d in (4, 5, 8, 9)], [1, None, None, 1])
`,
        ],
        [
          "A second change on the same day leaves no version of zero days",
          `
from history import apply
h = apply(apply([], {"a": 1}, 1), {"a": 2}, 5)
expect_equal(apply(h, {"a": 3}, 5), [{"id": "a", "data": 1, "start": 1, "end": 5}, {"id": "a", "data": 3, "start": 5, "end": None}])
expect_equal(apply(apply([], {"x": 1}, 5), {}, 5), [])
`,
        ],
        [
          "Nobody rewrites the past",
          `
from history import apply
h = apply(apply([], {"a": 1}, 1), {}, 9)
try:
    apply(h, {"a": 1}, 8)
    check(False, "day 8 lies before the end on day 9")
except ValueError:
    pass
`,
        ],
        [
          "Events get the data of their day",
          `
from history import join
h = [{"id": "a", "data": {"city": "Pune"}, "start": 1, "end": 5}, {"id": "a", "data": {"city": "Goa"}, "start": 5, "end": None}]
got = join([{"id": "a", "day": 4, "x": 9}, {"id": "a", "day": 5}, {"id": "b", "day": 5}], h)
expect_equal(got, [{"id": "a", "day": 4, "x": 9, "data": {"city": "Pune"}}, {"id": "a", "day": 5, "data": {"city": "Goa"}}, {"id": "b", "day": 5, "data": None}])
`,
        ],
        [
          "Broken histories are found",
          `
from history import problems
v = lambda id, start, end: {"id": id, "data": 0, "start": start, "end": end}
expect_equal(problems([v("ok", 1, 3), v("ok", 3, None), v("over", 1, 5), v("over", 4, None), v("open", 1, None), v("open", 6, None), v("back", 5, 5)]), ["back", "open", "over"])
`,
        ],
        [
          "The old history isn't touched",
          `
from history import apply
h = apply([], {"a": 1}, 1)
apply(h, {"a": 2}, 5)
expect_equal(h, [{"id": "a", "data": 1, "start": 1, "end": None}])
`,
        ],
      ],
      hints: [
        "Closed versions never change. Only look at the open ones, one for each id.",
        "For each open version there are three cases: the same, changed, gone. Afterwards add the ids that nobody knew.",
        "If the open version started today, don't close it. Just leave it out, so no version of zero days remains.",
      ],
      mistakes: [
        "Joining by id alone.",
        "Closing a version and opening it again though nothing changed.",
        "Letting the end day belong to both versions.",
      ],
      ask: [
        [
          "twice, same day, again",
          "If the data are the same, do nothing. If the version started today, replace it.",
        ],
        [
          "end, day, both",
          "`start <= day < end`. Then the day of the change belongs to the new version.",
        ],
      ],
      plan: [
        "Keep closed versions as they are.",
        "Compare each open one with today.",
        "Add what's new.",
        "Look up by id and day.",
        "Check for overlaps.",
      ],
      changes: [
        {
          title: "Look up a day",
          within: "at",
          replaces: ["return None"],
          code: `
    for version in history:
        if version["id"] == id and version["start"] <= day and (version["end"] is None or day < version["end"]):
            return version["data"]
    return None
`,
          note: "Finds the one version whose span holds the day.",
        },
        {
          title: "End and start versions",
          within: "apply",
          replaces: [
            "# Your turn: end what changed, start what's new, leave the rest alone.",
            'return [{"id": key, "data": data, "start": day, "end": None} for key, data in sorted(snapshot.items())]',
          ],
          code: `
    out = []
    for version in history:
        if version["end"] is None:
            version["end"] = day
        out.append(version)
    out += [{"id": key, "data": data, "start": day, "end": None} for key, data in snapshot.items()]
    return sorted(out, key=lambda version: (version["id"], version["start"]))
`,
          note: "Ends every open version and starts today's.",
          flaw: "It makes a new version for everyone each day, even if nothing changed. It also changes the old history itself, and a second run writes versions of zero days.",
        },
      ],
      defend: [
        [
          "Why must the end not count?",
          [
            ["Otherwise a day belongs to two versions", "two", "both", "twice", "overlap*"],
            ["Then a join counts double", "double", "count*", "duplicate", "wrong sum"],
          ],
          "On the day of the change, both versions would be true. A join would then find two rows for one event and count it twice. With the end left out, each day belongs to exactly one.",
        ],
        [
          "Someone corrects a typo in an address from last year. What do you do?",
          [
            [
              "A correction isn't a move",
              "correction",
              "typo",
              "not a move",
              "was always",
              "never true",
              "different",
            ],
            [
              "Then the past may change, but it has to be recorded",
              "record*",
              "log",
              "note",
              "when",
              "who",
              "change the past",
              "second date",
            ],
          ],
          "That's a correction and not a move: the old value was never true. So the old version itself may be changed. But I'd record when and by whom, so one can explain why a report looks different today. Strictly, that needs a second pair of dates.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ was the test seen before */
  ...family(
    {
      id: "seen-before",
      role: "research_engineer",
      difficulty: "hard",
      minutes: 70,
      skills: ["contamination", "n-grams", "evaluation", "reproducibility"],
      firms: "kheti hostel jal nutbolt dawai tiffin patang",
    },
    (f) => ({
      title: `Did the Model Know the ${cap(f.item)} Test Already?`,
      hook: `91% on a new test, at the first try. Before ${f.co} writes that into a paper, find out how much of the test was in the training.`,
      story: [
        `**${f.co}** ${f.does}, and its research team trains its own language model. It answers 91% of a test about ${f.items}. The best model in the world gets 84%.`,
        "Test questions are often copied around the web, and the training text came from the web. Then the model doesn't solve them. It remembers.",
        "You write `seen.py`: find test questions that overlap with the training text, give the score with and without them, and say how large the effect is.",
      ],
      goals: [
        "The number in the paper is one that others can get too.",
        "Copies are found even when someone changed a comma.",
      ],
      must: [
        "`words(text)` returns small-letter words without marks. `pieces(text, n)` returns the set of all runs of `n` words, as tuples. A text with fewer than `n` words is one single piece of all its words, and an empty text gives none.",
        "`overlap(question, seen, n)` is the share of the question's pieces that are in the set `seen`. `0.0` without pieces.",
        "`build(texts, n)` collects the pieces of all training texts. For short questions to be found, it also takes **shorter** runs if `short` lists their lengths: `build(texts, n, short=())`.",
        "`split(questions, texts, n=8, limit=0.5)` takes `{id: text}` and returns `(clean, dirty)`, sorted ids. Dirty means an overlap of at least `limit`. Questions shorter than `n` words are compared with runs of their own length.",
        '`honest(results, dirty)` takes `{id: 0 or 1}` and returns `{"all", "clean", "dirty", "gap"}`: scores rounded to 3 places, `None` for an empty group, and `gap = dirty − clean`, or `None`.',
        "`sentence(scores, dirty, total)` returns `{clean:.1%} on {n} questions the model can't have seen ({all:.1%} on all {total}).`, or `Every question was in the training text.` if nothing is clean.",
      ],
      theory: [
        h("Solving or remembering"),
        p(
          "If you've seen the exam before, 91% says nothing about what you can do. With models it's called **contamination**, and it happens without anyone cheating: the web is full of old tests.",
        ),
        h("How to find a copy"),
        p(
          "Comparing whole texts fails at the first changed comma. So cut both into runs of eight words. Two texts that share half of their runs come from the same source. Hardly any eight words in a row come together twice by chance.",
        ),
        formula("overlap = \\frac{shared\\ runs}{runs\\ of\\ the\\ question}"),
        h("Give both numbers"),
        list([
          "The score on **all** questions, so others can compare.",
          "The score on **clean** ones, which is the true one.",
          "The **gap** between them, which shows how much was remembered.",
        ]),
        warn(
          "If you take short runs, such as three words, nearly every question looks copied. “What is the” occurs everywhere.",
        ),
      ],
      client: [
        [
          "Where the training text is from",
          "where, training, text, web, from",
          "The web, up to last spring. The test is from two years ago.",
        ],
        [
          "What the paper should say",
          "paper, say, claim, write",
          "The truth. We'd rather be fourth than withdraw it in a year.",
        ],
        [
          "How large it all is",
          "large, how many, size, memory",
          "Here a small sample. In reality two billion pages, so think of the memory.",
        ],
      ],
      data: [
        [
          "data/test.json and data/train.txt",
          "Test questions, and a sample of the training text.",
          {
            id: "The question's number.",
            text: "Its words.",
            right: "1 if the model got it right.",
          },
          [
            ["id", "text", "right"],
            ["q1", `How many ${f.items} fit on one page of the list?`, "1"],
            ["q2", "Which one came first?", "0"],
          ],
        ],
      ],
      look: ["Questions that stand in the training word for word.", "Short questions."],
      ignore: ["Whether the answers are in the training too. That's a second check."],
      traps: [
        "A question with 5 words has no run of 8.",
        "Capital letters and marks differ between copies.",
      ],
      examples: [
        [
          "A question of 10 words, copied with a changed last word",
          "overlap 2/3 with n = 8",
          "It has three runs, and two are the same.",
        ],
        ["all 0.91, clean 0.62, dirty 0.98", "gap 0.36", "It's good at remembering."],
      ],
      bad: [
        "“We beat the best model in the world by 7 points.”",
        "On questions that stood in the training text. Someone will find out within a week.",
      ],
      play: [
        [
          "Compare whole texts",
          "Is q1 in the training?",
          [
            ["Exact match", "no, a comma differs", 0, 1, true],
            ["Paper", "91%", 0, 1, true],
          ],
          "The copy was there, and one comma hid it.",
        ],
        [
          "Compare runs of words",
          "Is q1 in the training?",
          [
            ["Overlap", "0.86", 0, 1],
            ["Clean score", "62%", 0, 1],
          ],
          "The honest number is lower, and it holds.",
        ],
      ],
      needs: [
        ["The training text", ["data"], "training, text, web", "Where a copy may hide."],
        ["The test questions", ["data"], "test, questions", "With the model's results."],
        [
          "Runs of words",
          ["app", "tool"],
          "runs, words, pieces, overlap",
          "A copy with small changes is a copy.",
        ],
        [
          "A limit for “copied”",
          ["check"],
          "limit, half, dirty, copied",
          "Fixed before you see the score.",
        ],
        [
          "Both numbers in the paper",
          ["note", "human"],
          "both, paper, clean, honest",
          "All and clean.",
        ],
      ],
      board: [
        [
          "data:Training text from the web",
          "app:Overlap of 8-word runs",
          "check:Half or more is dirty",
          "note:Paper with both scores",
        ],
        ["data:Test questions"],
      ],
      arrows: [["Test questions", "Overlap of 8-word runs"]],
      files: {
        "main.py": `
"""How much of the test did the model know? Press Run."""
import json

from seen import honest, sentence, split

TEST = json.load(open("data/test.json", encoding="utf-8"))
TEXTS = [line for line in open("data/train.txt", encoding="utf-8").read().split("\\n\\n") if line.strip()]

if __name__ == "__main__":
    questions = {q["id"]: q["text"] for q in TEST}
    clean, dirty = split(questions, TEXTS, n=5)
    scores = honest({q["id"]: q["right"] for q in TEST}, dirty)
    print("clean", clean, "dirty", dirty)
    print(scores)
    print(sentence(scores, dirty, len(TEST)))
`,
        "seen.py": `
"""Finds test questions that the model may remember."""
import re


def words(text):
    return text.split()


def pieces(text, n):
    # Your turn: every run of n words.
    return set()


def overlap(question, seen, n):
    return 0.0


def build(texts, n, short=()):
    return set()


def split(questions, texts, n=8, limit=0.5):
    dirty = [id for id, text in questions.items() if any(text in t for t in texts)]
    return sorted(set(questions) - set(dirty)), sorted(dirty)


def honest(results, dirty):
    return {"all": 0.0, "clean": 0.0, "dirty": 0.0, "gap": 0.0}


def sentence(scores, dirty, total):
    return f"{scores['all']:.1%}!"
`,
        "data/test.json": `
[
  {"id": "q1", "text": "How many ${f.items} fit on one page of the printed list?", "right": 1},
  {"id": "q2", "text": "A ${f.who} pays for three and gets one back. How much is left to pay?", "right": 1},
  {"id": "q3", "text": "Which ${f.item} came first?", "right": 1},
  {"id": "q4", "text": "Explain in your own words why the second list is longer than the first one.", "right": 0},
  {"id": "q5", "text": "What changes when every price is doubled and half of the people leave?", "right": 1},
  {"id": "q6", "text": "Name two reasons for a delay.", "right": 0}
]
`,
        "data/train.txt": `
Old exam, page 3: How many ${f.items} fit on one page of the printed list, and why?

quiz night! which ${f.item} came first? nobody knew

Today it rained, and a ${f.who} waited for a long time at the door.

A ${f.who} pays for three and gets one back; how much is left to pay (answer below)
`,
      },
      solution: {
        "seen.py": `
"""Finds test questions that the model may remember."""
import re


def words(text):
    return re.findall(r"\\w+", text.lower())


def runs(items, n):
    return {tuple(items[i : i + n]) for i in range(len(items) - n + 1)}


def pieces(text, n):
    items = words(text)
    if not items:
        return set()
    return runs(items, n) if len(items) >= n else {tuple(items)}


def overlap(question, seen, n):
    mine = pieces(question, n)
    return len(mine & seen) / len(mine) if mine else 0.0


def build(texts, n, short=()):
    seen = set()
    for text in texts:
        items = words(text)
        for size in {n, *short}:
            seen |= runs(items, size)
    return seen


def split(questions, texts, n=8, limit=0.5):
    short = {len(words(text)) for text in questions.values()}
    seen = build(texts, n, short={size for size in short if 0 < size < n})
    dirty = {id for id, text in questions.items() if overlap(text, seen, n) >= limit}
    return sorted(set(questions) - dirty), sorted(dirty)


def share(values):
    return round(sum(values) / len(values), 3) if values else None


def honest(results, dirty):
    marked = set(dirty)
    clean = share([right for id, right in results.items() if id not in marked])
    known = share([right for id, right in results.items() if id in marked])
    gap = None if clean is None or known is None else round(known - clean, 3)
    return {"all": share(list(results.values())), "clean": clean, "dirty": known, "gap": gap}


def sentence(scores, dirty, total):
    if scores["clean"] is None:
        return "Every question was in the training text."
    left = total - len(dirty)
    return f"{scores['clean']:.1%} on {left} questions the model can't have seen ({scores['all']:.1%} on all {total})."
`,
      },
      visible: [
        [
          "Runs of words, whatever the marks",
          `
from seen import pieces, words
expect_equal(words("Hello, WORLD! It's 5."), ["hello", "world", "it", "s", "5"])
expect_equal(pieces("a b, C d", 3), {("a", "b", "c"), ("b", "c", "d")})
expect_equal((pieces("a b", 3), pieces("", 3)), ({("a", "b")}, set()))
`,
        ],
        [
          "A copy with a small change is still a copy",
          `
from seen import build, overlap
seen = build(["one two three four five six seven eight nine"], 3)
expect_close(overlap("One two three, four five SIX seven eight ten", seen, 3), 6 / 7)
expect_equal(overlap("", seen, 3), 0.0)
`,
        ],
        [
          "Both scores, and the gap",
          `
from seen import honest
expect_equal(honest({"a": 1, "b": 1, "c": 0, "d": 1}, ["a", "b"]), {"all": 0.75, "clean": 0.5, "dirty": 1.0, "gap": 0.5})
`,
        ],
      ],
      hidden: [
        [
          "Short questions are found by their own length",
          `
from seen import split
questions = {"short": "Which one came first?", "other": "Which one came last?", "long": "a b c d e f g h i j"}
clean, dirty = split(questions, ["Quiz: which one came first, they asked", "a b c d e f g h i j k"], n=8)
expect_equal((clean, dirty), (["other"], ["long", "short"]))
`,
        ],
        [
          "Runs don't reach across two texts",
          `
from seen import build
expect_equal(build(["a b", "c d"], 3), set())
expect_equal(build(["a b", "c d"], 3, short=(2,)), {("a", "b"), ("c", "d")})
`,
        ],
        [
          "Exactly at the limit counts as dirty",
          `
from seen import split
clean, dirty = split({"q": "a b c d"}, ["a b x c d y a b c"], n=3, limit=0.5)
expect_equal((clean, dirty), ([], ["q"]))
expect_equal(split({"q": "a b c d"}, ["a b x c d y a b c"], n=3, limit=0.51), (["q"], []))
`,
        ],
        [
          "Empty groups have no score",
          `
from seen import honest, sentence
expect_equal(honest({"a": 1}, []), {"all": 1.0, "clean": 1.0, "dirty": None, "gap": None})
scores = honest({"a": 1}, ["a"])
expect_equal(scores["clean"], None)
expect_equal(sentence(scores, ["a"], 1), "Every question was in the training text.")
`,
        ],
        [
          "A sentence for the paper",
          `
from seen import sentence
expect_equal(sentence({"all": 0.91, "clean": 0.62, "dirty": 0.98, "gap": 0.36}, ["a", "b"], 10), "62.0% on 8 questions the model can't have seen (91.0% on all 10).")
`,
        ],
      ],
      hints: [
        '`re.findall(r"\\\\w+", text.lower())` gives words without marks.',
        "A set of tuples makes the comparison quick: `mine & seen`.",
        "For questions shorter than n, the training needs runs of their length as well. Collect those lengths first and pass them to `build`.",
      ],
      mistakes: [
        "Looking for the exact text.",
        "Overlooking short questions, for which no run of 8 exists.",
        "Choosing the limit after seeing the score.",
      ],
      ask: [
        [
          "short, few words",
          "A question of 5 words is one piece of 5. So the training needs its runs of 5 too: `short={5}`.",
        ],
        ["limit, dirty", "At least `limit` is dirty, so `>=`."],
      ],
      plan: [
        "Turn texts into runs of words.",
        "Collect the training's runs, short ones too.",
        "Split the test into clean and dirty.",
        "Give both scores and the gap.",
      ],
      changes: [
        {
          title: "Compare runs of words",
          within: "overlap",
          replaces: ["return 0.0"],
          code: `
    mine = pieces(question, n)
    return len(mine & seen) / len(seen) if seen else 0.0
`,
          note: "Counts how many of the question's runs are in the training text.",
          flaw: "It divides by the runs of the training text and not by those of the question. With a billion pages, that's always about 0, and nothing is ever dirty.",
        },
        {
          title: "Turn text into words",
          within: "words",
          replaces: ["return text.split()"],
          code: `
    return re.findall(r"\\w+", text.lower())
`,
          note: "Small letters and no marks, so a comma no longer hides a copy.",
        },
      ],
      defend: [
        [
          "Why eight words and not three?",
          [
            [
              "Short runs occur everywhere",
              "everywhere",
              "often",
              "common",
              "by chance",
              "what is the",
            ],
            [
              "Then everything looks copied",
              "everything",
              "every question",
              "false",
              "looks copied",
              "too many",
            ],
          ],
          "Three words such as “what is the” occur everywhere, so nearly every question would look copied. Eight in a row hardly ever come together by chance. If they match, the text comes from the same source.",
        ],
        [
          "The clean score is 62%. A colleague wants to report only the 91%. What do you say?",
          [
            [
              "It isn't what the model can do",
              "remember*",
              "not what",
              "can do",
              "seen",
              "misleading",
              "true",
            ],
            [
              "Others will find out",
              "others",
              "find out",
              "repeat",
              "reproduce",
              "withdraw",
              "trust",
            ],
            ["Give both, and explain", "both", "explain", "openly", "write down", "all and clean"],
          ],
          "The 91% shows what the model remembers and not what it can do. Others will repeat it with new questions and find out. I'd give both numbers and explain how we separated them. That makes the paper stronger.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ is it a fair ranking */
  ...family(
    {
      id: "first-ten",
      role: "research_engineer",
      difficulty: "medium",
      minutes: 60,
      skills: ["ranking metrics", "recall", "nDCG", "bootstrap"],
      firms: "sabzi track pathshala chitra kaam khabar saathi",
    },
    (f) => ({
      title: `Which Search Finds the Right ${cap(f.item)} First?`,
      hook: `Two ways to search ${f.items}, two teams, and each has a number that proves they're right. Build the ruler that both accept.`,
      story: [
        `**${f.co}** ${f.does}. ${cap(f.whos)} type a few words and want the right one of the ${f.items} at the top.`,
        "Team one found more of the right ones. Team two puts the best first. They used different rulers, and there's shouting in the corridor.",
        "You write `ruler.py`: four measures that everyone knows, and an honest answer on whether the difference is real.",
      ],
      goals: [
        "Everyone measures with the same ruler.",
        "Nobody celebrates a difference that's only chance.",
      ],
      must: [
        "A `ranking` is a list of ids, the best first. `good` maps ids to how good they are: 1, 2 or 3. Whatever isn't in it is 0.",
        "`recall(ranking, good, k)` is the share of all good ids among the first `k`. `precision(ranking, good, k)` is the share of the first `k` places that are good: always divided by `k`.",
        "`first(ranking, good)` is 1 / place of the first good one, or 0.0.",
        "`ndcg(ranking, good, k)`: each place adds `(2^grade − 1) / log2(place + 1)`, divided by the best that's possible. An id that appears twice counts only the first time, and its second place stays empty.",
        "All four give 0.0 if nothing is good. `average(measure, runs)` is the average over `[(ranking, good)]`.",
        "`better(a, b, seed=0, rounds=1000)` takes two lists of scores for the same questions. It returns `(difference, share)`: average of b − a, and the share of `rounds` in which a random draw of the questions, with putting back, has a difference **above 0**. Use `random.Random(seed)`, one `choices` call for each round.",
      ],
      theory: [
        h("Four rulers"),
        list([
          "**Recall**: how many of the good ones were found at all?",
          "**Precision**: how much of what's shown is good?",
          "**First hit** (MRR): how far must someone scroll to the first good one?",
          "**nDCG**: are the best on top? Later places count less and less.",
        ]),
        formula("DCG = \\sum_{i} \\frac{2^{grade_i} - 1}{\\log_2(i+1)}"),
        h("Which one?"),
        p(
          "It depends on what people do. Someone who wants one answer needs the first hit. Someone who compares ten needs nDCG. Someone who must miss nothing, such as a lawyer, needs recall.",
        ),
        h("Real, or chance?"),
        p(
          "Fifty questions are few. Draw fifty from them at random a thousand times, with repeats. If the new search wins in 97% of the draws, it's probably better. In 60%, you don't know.",
        ),
        warn("Always compare on the same questions. Otherwise the easier ones win."),
      ],
      client: [
        [
          "What people do",
          "people, do, look, scroll, click",
          `They look at three, and then they give up. On a phone you see three.`,
        ],
        [
          "How good is good",
          "good, grade, right, judged",
          "Three people judged them: 3 is just right, 1 is related.",
        ],
        ["How many questions", "how many, questions, test", "Fifty so far. More cost money."],
      ],
      data: [
        [
          "data/runs.json",
          "Questions with the results of both searches.",
          { good: "Grades that people gave.", old: "The old ranking.", new: "The new ranking." },
          [
            ["question", "good", "old", "new"],
            ["q1", "a: 3, b: 1", "x a b", "a x b"],
          ],
        ],
      ],
      look: [
        "Where the best one stands, in the old and the new.",
        "Questions with a single good one.",
      ],
      ignore: ["How the searches work inside."],
      traps: ["The list can be shorter than k.", "The same id twice in a list."],
      examples: [
        [
          "ranking x a b, good a: 3 and b: 1",
          "first 0.5, recall at 3 is 1.0",
          "All were found, and the best isn't on top.",
        ],
        [
          "better: difference 0.04, share 0.62",
          "Don't know",
          "In 38% of the draws, the old one is at least as good.",
        ],
      ],
      bad: [
        "“Recall at 100 rose from 91 to 95%!”",
        "Nobody looks at place 60. The first three got worse.",
      ],
      play: [
        [
          "Only recall",
          "Which search is better?",
          [
            ["Old", "0.91", 0, 1],
            ["New", "0.95", 0, 1],
            ["People", "scroll and complain", 0, 1, true],
          ],
          "It finds more, and hides it on page four.",
        ],
        [
          "nDCG at 3",
          "Which search is better?",
          [
            ["Old", "0.74", 0, 1],
            ["New", "0.58", 0, 1],
          ],
          "What people see got worse. That's the ruler for a phone.",
        ],
      ],
      needs: [
        [
          "Questions with grades",
          ["data", "human"],
          "question, grade, judged",
          "People decided what's good.",
        ],
        [
          "Both searches",
          ["app", "tool", "model"],
          "search, old, new, both",
          "On the same questions.",
        ],
        [
          "Measures that fit what people do",
          ["check"],
          "ndcg, recall, first, measure, ruler",
          "The first three count.",
        ],
        ["Chance or not?", ["check"], "chance, draw, real, luck", "Fifty questions are few."],
      ],
      board: [
        [
          "human:People grade the results",
          "data:Questions with their grades",
          "app:Old and new search",
          "check:nDCG and first hit",
          "check:Real, or chance?",
        ],
      ],
      files: {
        "main.py": `
"""Which search is better? Press Run."""
import json

from ruler import average, better, first, ndcg, recall

RUNS = json.load(open("data/runs.json", encoding="utf-8"))

if __name__ == "__main__":
    for name in ("old", "new"):
        runs = [(run[name], run["good"]) for run in RUNS]
        print(name, "recall@3", round(average(lambda r, g: recall(r, g, 3), runs), 3), "first", round(average(first, runs), 3), "ndcg@3", round(average(lambda r, g: ndcg(r, g, 3), runs), 3))
    a = [ndcg(run["old"], run["good"], 3) for run in RUNS]
    b = [ndcg(run["new"], run["good"], 3) for run in RUNS]
    print("difference and share:", better(a, b))
`,
        "ruler.py": `
"""One ruler for every search."""
import random
from math import log2


def recall(ranking, good, k):
    # Your turn: how many of the good ones are among the first k?
    return 0.0


def precision(ranking, good, k):
    return 0.0


def first(ranking, good):
    return 0.0


def ndcg(ranking, good, k):
    return 0.0


def average(measure, runs):
    return sum(measure(ranking, good) for ranking, good in runs) / len(runs)


def better(a, b, seed=0, rounds=1000):
    return sum(b) / len(b) - sum(a) / len(a), 1.0
`,
        "data/runs.json": `
[
  {"question": "q1", "good": {"a": 3, "b": 1}, "old": ["x", "a", "b"], "new": ["a", "x", "b"]},
  {"question": "q2", "good": {"c": 2}, "old": ["c", "x", "y"], "new": ["x", "y", "z", "c"]},
  {"question": "q3", "good": {"d": 1, "e": 3, "f": 2}, "old": ["d", "f", "x", "e"], "new": ["e", "f", "d"]},
  {"question": "q4", "good": {"g": 3}, "old": ["x", "y", "g"], "new": ["g", "x"]},
  {"question": "q5", "good": {"h": 1, "i": 1}, "old": ["x", "h"], "new": ["h", "h", "i"]}
]
`,
      },
      solution: {
        "ruler.py": `
"""One ruler for every search."""
import random
from math import log2


def grades(ranking, good, k):
    seen, out = set(), []
    for item in ranking[:k]:
        out.append(0 if item in seen else good.get(item, 0))
        seen.add(item)
    return out


def recall(ranking, good, k):
    whole = sum(grade > 0 for grade in good.values())
    return sum(grade > 0 for grade in grades(ranking, good, k)) / whole if whole else 0.0


def precision(ranking, good, k):
    return sum(grade > 0 for grade in grades(ranking, good, k)) / k if k else 0.0


def first(ranking, good):
    for place, item in enumerate(ranking, 1):
        if good.get(item, 0) > 0:
            return 1 / place
    return 0.0


def dcg(found):
    return sum((2**grade - 1) / log2(place + 1) for place, grade in enumerate(found, 1))


def ndcg(ranking, good, k):
    best = dcg(sorted(good.values(), reverse=True)[:k])
    return dcg(grades(ranking, good, k)) / best if best else 0.0


def average(measure, runs):
    return sum(measure(ranking, good) for ranking, good in runs) / len(runs) if runs else 0.0


def better(a, b, seed=0, rounds=1000):
    steps = [y - x for x, y in zip(a, b, strict=True)]
    rnd = random.Random(seed)
    wins = sum(sum(rnd.choices(steps, k=len(steps))) > 0 for _ in range(rounds))
    return sum(steps) / len(steps), wins / rounds
`,
      },
      visible: [
        [
          "Found at all, and found among what's shown",
          `
from ruler import precision, recall
good = {"a": 3, "b": 1, "c": 2}
expect_close(recall(["x", "a", "b"], good, 2), 1 / 3)
expect_close(recall(["x", "a", "b"], good, 9), 2 / 3)
expect_close(precision(["a", "b"], good, 5), 0.4)
`,
        ],
        [
          "The first good one",
          `
from ruler import first
expect_equal([first(r, {"a": 1}) for r in (["a"], ["x", "y", "a"], ["x"])], [1.0, 1 / 3, 0.0])
`,
        ],
        [
          "The best on top gets the full mark",
          `
from ruler import ndcg
good = {"a": 3, "b": 1}
expect_close(ndcg(["a", "b", "x"], good, 3), 1.0)
expect_close(ndcg(["x", "a", "b"], good, 3), (7 / 1.5849625007 + 1 / 2) / (7 + 1 / 1.5849625007), 1e-6)
`,
        ],
      ],
      hidden: [
        [
          "An id that comes twice counts once",
          `
from ruler import ndcg, precision, recall
good = {"a": 2, "b": 2}
expect_close(recall(["a", "a", "b"], good, 2), 0.5)
expect_close(precision(["a", "a"], good, 2), 0.5)
check(ndcg(["a", "a", "b"], good, 3) < ndcg(["a", "b"], good, 3), "a repeat leaves its place empty")
`,
        ],
        [
          "Nothing good, nothing to divide",
          `
from ruler import average, first, ndcg, precision, recall
for measure in (recall, precision, ndcg):
    expect_equal(measure(["x"], {}, 3), 0.0)
expect_equal((first([], {"a": 1}), average(first, [])), (0.0, 0.0))
`,
        ],
        [
          "Only the first k count for the best possible",
          `
from ruler import ndcg
good = {"a": 3, "b": 3, "c": 3}
expect_close(ndcg(["a", "x"], good, 1), 1.0)
`,
        ],
        [
          "A clear win, and a tie",
          `
from ruler import better
difference, share = better([0.1] * 20, [0.3] * 20)
expect_close(difference, 0.2)
expect_equal(share, 1.0)
expect_equal(better([0.5, 0.5], [0.5, 0.5]), (0.0, 0.0))
`,
        ],
        [
          "Chance shows, and it can be repeated",
          `
from ruler import better
a, b = [0, 1] * 25, [1, 0] * 24 + [1, 1]
difference, share = better(a, b, seed=3)
expect_close(difference, 0.02)
check(0.35 < share < 0.75, "about a coin toss", "0.35 to 0.75", share)
expect_equal(better(a, b, seed=3), (difference, share))
`,
        ],
      ],
      hints: [
        "Write one helper that turns the first k into grades, with 0 for repeats. Three measures use it.",
        "For nDCG, work out the sum for your list and for the grades sorted from best to worst, both cut at k.",
        "For `better`, work out the difference for each question first, then draw from those differences.",
      ],
      mistakes: [
        "Dividing precision by the length of the list and not by k.",
        "Drawing old and new separately, so the pairs fall apart.",
        "Counting a repeated id twice.",
      ],
      ask: [
        [
          "ndcg, best, ideal",
          "Sort the grades from high to low, take the first k and use the same formula. That's the best possible.",
        ],
        [
          "draw, bootstrap, chance",
          "One difference for each question. Draw as many as there are, with repeats, and look at the sign of the sum.",
        ],
      ],
      plan: [
        "Turn a ranking into grades.",
        "Write recall, precision and first hit.",
        "Write nDCG with the best possible.",
        "Draw again and again, and count the wins.",
      ],
      changes: [
        {
          title: "Find the first good one",
          within: "first",
          replaces: ["return 0.0"],
          code: `
    for place, item in enumerate(ranking, 1):
        if good.get(item, 0) > 0:
            return 1 / place
    return 0.0
`,
          note: "One divided by the place of the first good one.",
        },
        {
          title: "Work out nDCG",
          within: "ndcg",
          replaces: ["return 0.0"],
          code: `
    def total(items):
        return sum((2 ** good.get(item, 0) - 1) / log2(place + 1) for place, item in enumerate(items, 1))
    found = ranking[:k]
    best = total(sorted(found, key=lambda item: -good.get(item, 0)))
    return total(found) / best if best else 0.0
`,
          note: "Adds up the grades with falling weight, and compares with the best order.",
          flaw: "“Best” is only the best order of what was found. If the best result is missing altogether, the search still gets full marks. Take all known grades. Repeats count twice as well.",
        },
      ],
      defend: [
        [
          "Which of the four would you show to the boss, and why?",
          [
            [
              "One that fits what people do",
              "people",
              "phone",
              "three",
              "look at",
              "see",
              "scroll",
            ],
            ["nDCG at 3, or the first hit", "ndcg", "first hit", "first", "top", "at 3"],
          ],
          "People look at three results on a phone and then give up. So I'd take nDCG at 3: it asks whether the best is among those three, and on top. Recall at 100 would be the wrong ruler for that.",
        ],
        [
          "The share is 0.93. Do you release the new search?",
          [
            [
              "Probably better, but not certain",
              "probably",
              "not certain",
              "likely",
              "7%",
              "still",
              "doubt",
            ],
            ["What does a mistake cost?", "cost", "risk", "easy to undo", "back", "harm", "cheap"],
            [
              "Test on people, or with more questions",
              "more questions",
              "test",
              "people",
              "small part",
              "a/b",
              "live",
            ],
          ],
          "It's probably better, but in 7% of the draws it isn't. If it's easy to undo, I'd give it to a small part of the people and look at what they click. If a mistake is costly, I'd have more questions judged first.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ what a feature costs */
  ...family(
    {
      id: "worth-it",
      role: "ai_product_manager",
      difficulty: "easy",
      minutes: 50,
      skills: ["unit economics", "token costs", "scenarios", "decisions"],
      firms: "surya bharosa atithi dhaaga dum gullak bijli",
    },
    (f) => ({
      title: `Does the ${cap(f.item)} Bot Pay for Itself?`,
      hook: `The demo was a hit. Nobody at ${f.co} knows what it costs when 20,000 ${f.whos} use it. Work it out before you sign.`,
      story: [
        `**${f.co}** ${f.does}. A bot is to answer questions about ${f.items}, in place of a phone call. Everyone's excited, and the contract lies on the table.`,
        "Someone wrote “₹0.40 a chat” on a slide. That's the price of one message, and a chat has nine. With each message, the whole chat so far is sent again.",
        "You write `worth.py`: the real cost of a chat, what it saves, and where the whole thing tips.",
      ],
      goals: [
        "The decision rests on a number that holds.",
        "Everyone knows what has to be true for it to pay off.",
      ],
      must: [
        "`chat_cost(turns, question, answer, rules, price_in, price_out)`: in turn t, the model reads the rules, all earlier questions and answers and the new question, and writes one answer. Prices are rupees per **million** tokens. It returns rupees.",
        '`month(plan)` takes `{"chats", "cost", "solved", "call", "fixed", "wrong", "harm"}` and returns `{"spent", "saved", "net"}`. Spent is chats × cost + fixed + chats × wrong × harm. Saved is chats × solved × call. All rounded to 2 places.',
        "`solved` and `wrong` are shares from 0 to 1 and together at most 1. Otherwise `ValueError`, and also for anything negative.",
        "`tips(plan, name, low, high, steps=60)` finds the value of one entry at which `net` is 0, by halving the span. It returns `None` if `net` has the same sign at both ends. Rounded to 4 places.",
        "`advice(plan)` returns `Build it: ₹{net} a month.` if net is above 0 and stays above 0 when `solved` is 20% lower. `Try it small: it only pays if {share}% are solved.` if it's above 0 but not then. Else `Don't build it: it loses ₹{loss} a month.` Money without decimals, with commas.",
      ],
      theory: [
        h("What a chat really costs"),
        p(
          "A model forgets everything after each answer. So each time you send the whole chat again. The ninth message carries the first eight. That's why the cost grows with the **square** of the length.",
        ),
        formula("read_t = rules + (t-1)(q + a) + q"),
        h("Three things beside the tokens"),
        list([
          "**Fixed**: someone looks after it, whether anybody uses it or not.",
          "**Solved**: only what's really solved saves a call.",
          "**Wrong**: a wrong answer costs more than none. A call, an apology, sometimes a refund.",
        ]),
        h("Where does it tip?"),
        p(
          "Nobody knows the share that will be solved. So ask the other way round: how many must be solved for it to pay? If the answer is 30%, go ahead. If it's 85%, think again.",
        ),
        warn(
          "Don't hide the guess. “It pays if 41% are solved” is more useful than “We'll save 4 lakh”.",
        ),
      ],
      client: [
        [
          "What a call costs",
          "call, phone, cost, minute",
          `₹${f.n * 8} on average, with the person's wage.`,
        ],
        [
          "How many chats",
          "how many, chats, month, use",
          "20,000 a month, we hope. It could be 5,000.",
        ],
        [
          "What a mistake costs",
          "mistake, wrong, harm, refund",
          `Around ₹${f.n * 40}. Now and then a lot more.`,
        ],
      ],
      data: [
        [
          "data/pilot.csv",
          "Two weeks with 40 people.",
          {
            turns: "Messages from the person.",
            solved: "1 if no call followed.",
            wrong: "1 if the answer was wrong.",
          },
          [
            ["chat", "turns", "solved", "wrong"],
            ["1", "4", "1", "0"],
            ["2", "9", "0", "1"],
          ],
        ],
      ],
      look: [
        "How long chats are, the long ones above all.",
        "How many were wrong and still counted as solved.",
      ],
      ignore: ["How much people liked the bot in the demo."],
      traps: [
        "The price is for a million tokens.",
        "A cheap model that's wrong more often can cost more.",
      ],
      examples: [
        [
          "1 turn, question 100, answer 200, rules 500, prices 100 and 400",
          "0.14",
          "600 read and 200 written, divided by a million.",
        ],
        ['tips(plan, "solved", 0, 1)', "0.41", "At 41% it breaks even."],
      ],
      bad: [
        "“40 paise a chat, 20,000 chats, so ₹8,000 a month.”",
        "That's the first message of each chat. No upkeep, no wrong answers, and no mention of the guess.",
      ],
      play: [
        [
          "The slide",
          "Shall we sign?",
          [
            ["Cost", "₹8,000 a month", 0, 1],
            ["Saved", "₹6 lakh a month", 0, 1],
            ["Month 3", "the bill: ₹1.9 lakh", 0, 1, true],
          ],
          "The slide counted one message for each chat.",
        ],
        [
          "The full sum",
          "Shall we sign?",
          [
            ["Net", "positive from 41% solved", 0, 1],
            ["Pilot", "52% solved", 0, 1],
            ["Advice", "try it small", 0, 1],
          ],
          "A number, and what has to be true for it.",
        ],
      ],
      needs: [
        ["The people who ask", ["user"], "", "And how long they chat."],
        [
          "The model's price",
          ["model", "data"],
          "price, model, token, cost",
          "It grows with each message.",
        ],
        [
          "The sum with everything",
          ["app", "tool"],
          "sum, spent, saved, net, month",
          "Upkeep and mistakes too.",
        ],
        ["Where it tips", ["check"], "tips, breaks even, at least, must", "What has to be true."],
        ["Whoever signs", ["human"], "", "With a number that holds."],
      ],
      board: [
        [
          "user:People chat, nine messages",
          "model:Price for each token",
          "app:Sum: spent and saved",
          "check:Tips at 41% solved",
          "human:Boss signs or not",
        ],
      ],
      files: {
        "main.py": `
"""Does it pay? Press Run."""
import csv

from worth import advice, chat_cost, month, tips

PILOT = list(csv.DictReader(open("data/pilot.csv", encoding="utf-8")))

if __name__ == "__main__":
    turns = sum(int(r["turns"]) for r in PILOT) / len(PILOT)
    plan = {
        "chats": 20_000,
        "cost": chat_cost(round(turns), 60, 180, 900, price_in=250, price_out=1000),
        "solved": sum(int(r["solved"]) for r in PILOT) / len(PILOT),
        "wrong": sum(int(r["wrong"]) for r in PILOT) / len(PILOT),
        "call": ${f.n * 8},
        "harm": ${f.n * 40},
        "fixed": 90_000,
    }
    print("one chat:", round(plan["cost"], 2), "rupees")
    print(month(plan))
    print("tips at", tips(plan, "solved", 0, 1 - plan["wrong"]), "solved")
    print(advice(plan))
`,
        "worth.py": `
"""What does a chat bot cost, and when does it pay?"""


def chat_cost(turns, question, answer, rules, price_in, price_out):
    # Your turn: each turn reads the whole chat again.
    return (question * price_in + answer * price_out) / 1_000_000


def month(plan):
    return {"spent": 0.0, "saved": 0.0, "net": 0.0}


def tips(plan, name, low, high, steps=60):
    return None


def advice(plan):
    return "Build it!"
`,
        "data/pilot.csv": `
chat,turns,solved,wrong
1,4,1,0
2,9,0,1
3,3,1,0
4,6,1,0
5,12,0,0
6,2,1,0
7,7,1,0
8,5,0,0
9,4,1,0
10,8,0,0
`,
      },
      solution: {
        "worth.py": `
"""What does a chat bot cost, and when does it pay?"""


def chat_cost(turns, question, answer, rules, price_in, price_out):
    read = sum(rules + turn * (question + answer) + question for turn in range(turns))
    return (read * price_in + turns * answer * price_out) / 1_000_000


def month(plan):
    if any(value < 0 for value in plan.values()):
        raise ValueError("Nothing in a plan can be negative")
    if plan["solved"] + plan["wrong"] > 1 + 1e-9:
        raise ValueError("Solved and wrong together can't be more than all")
    spent = plan["chats"] * (plan["cost"] + plan["wrong"] * plan["harm"]) + plan["fixed"]
    saved = plan["chats"] * plan["solved"] * plan["call"]
    return {"spent": round(spent, 2), "saved": round(saved, 2), "net": round(saved - spent, 2)}


def tips(plan, name, low, high, steps=60):
    net = lambda value: month({**plan, name: value})["net"]
    at_low, at_high = net(low), net(high)
    if at_low == 0:
        return round(low, 4)
    if at_high == 0:
        return round(high, 4)
    if (at_low > 0) == (at_high > 0):
        return None
    for _ in range(steps):
        middle = (low + high) / 2
        if (net(middle) > 0) == (at_low > 0):
            low = middle
        else:
            high = middle
    return round((low + high) / 2, 4)


def advice(plan):
    net = month(plan)["net"]
    if net <= 0:
        return f"Don't build it: it loses ₹{-net:,.0f} a month."
    if month({**plan, "solved": plan["solved"] * 0.8})["net"] > 0:
        return f"Build it: ₹{net:,.0f} a month."
    needed = tips(plan, "solved", 0, plan["solved"])
    return f"Try it small: it only pays if {needed:.0%} are solved."
`,
      },
      visible: [
        [
          "Every turn reads the whole chat again",
          `
from worth import chat_cost
expect_close(chat_cost(1, 100, 200, 500, 100, 400), 0.14)
expect_close(chat_cost(3, 100, 200, 500, 100, 400), (600 + 900 + 1200) * 100 / 1e6 + 600 * 400 / 1e6)
`,
        ],
        [
          "The month, with upkeep and mistakes",
          `
from worth import month
plan = {"chats": 1000, "cost": 2, "solved": 0.5, "call": 40, "fixed": 3000, "wrong": 0.1, "harm": 50}
expect_equal(month(plan), {"spent": 10000.0, "saved": 20000.0, "net": 10000.0})
`,
        ],
        [
          "Where it tips",
          `
from worth import tips
plan = {"chats": 1000, "cost": 2, "solved": 0.5, "call": 40, "fixed": 3000, "wrong": 0.1, "harm": 50}
expect_close(tips(plan, "solved", 0, 0.9), 0.25, 1e-3)
expect_equal(tips(plan, "fixed", 0, 5000), None)
`,
        ],
      ],
      hidden: [
        [
          "Long chats cost far more than twice as much",
          `
from worth import chat_cost
one, two = (chat_cost(t, 50, 150, 0, 100, 100) for t in (10, 20))
check(two / one > 3, "it grows with the square", "> 3", round(two / one, 2))
expect_equal(chat_cost(0, 50, 150, 900, 1, 1), 0)
`,
        ],
        [
          "Impossible plans are refused",
          `
from worth import month
plan = {"chats": 10, "cost": 1, "solved": 0.5, "call": 1, "fixed": 0, "wrong": 0.5, "harm": 1}
month(plan)
for change in ({"solved": 0.6}, {"cost": -1}, {"chats": -5}):
    try:
        month({**plan, **change})
        check(False, f"{change} must raise ValueError")
    except ValueError:
        pass
`,
        ],
        [
          "It can tip in either direction",
          `
from worth import tips
plan = {"chats": 1000, "cost": 2, "solved": 0.5, "call": 40, "fixed": 3000, "wrong": 0.1, "harm": 50}
expect_close(tips(plan, "harm", 0, 1000), 150, 1e-2)
expect_close(tips(plan, "chats", 0, 5000), 230.7692, 1e-2)
`,
        ],
        [
          "Three kinds of advice",
          `
from worth import advice
plan = {"chats": 1000, "cost": 2, "solved": 0.5, "call": 40, "fixed": 3000, "wrong": 0.1, "harm": 50}
expect_equal(advice(plan), "Build it: ₹10,000 a month.")
expect_equal(advice({**plan, "fixed": 11000}), "Try it small: it only pays if 45% are solved.")
expect_equal(advice({**plan, "fixed": 30000}), "Don't build it: it loses ₹17,000 a month.")
`,
        ],
        [
          "Breaking even exactly isn't a gain",
          `
from worth import advice
expect_equal(advice({"chats": 100, "cost": 1, "solved": 1, "call": 1, "fixed": 0, "wrong": 0, "harm": 0}), "Don't build it: it loses ₹0 a month.")
`,
        ],
      ],
      hints: [
        "Write down what's read in turn 1, 2 and 3. The pattern is rules + (t − 1) × (question + answer) + question.",
        "`tips` tries a plan with one entry changed: `{**plan, name: value}`.",
        "Halve the span: keep the half in which the sign changes.",
      ],
      mistakes: [
        "Counting only the first message.",
        "Leaving out the cost of wrong answers.",
        "Showing the saving without the share it rests on.",
      ],
      ask: [
        [
          "read, turn, tokens",
          "In each turn the model reads everything again: the rules, all pairs so far and the new question.",
        ],
        [
          "tips, zero, halve",
          "Look at the middle. If its sign is the same as at the low end, move the low end there.",
        ],
      ],
      plan: [
        "Work out one chat, turn by turn.",
        "Add upkeep and mistakes for the month.",
        "Find where it tips.",
        "Turn it into one line of advice.",
      ],
      changes: [
        {
          title: "Work out one chat",
          within: "chat_cost",
          replaces: [
            "# Your turn: each turn reads the whole chat again.",
            "return (question * price_in + answer * price_out) / 1_000_000",
          ],
          code: `
    return turns * ((rules + question) * price_in + answer * price_out) / 1_000_000
`,
          note: "Rules and question are read, the answer is written, once for each turn.",
          flaw: "It forgets that each turn reads all earlier questions and answers again. For a chat of nine turns, that's most of the bill.",
        },
        {
          title: "Add up the month",
          within: "month",
          replaces: ['return {"spent": 0.0, "saved": 0.0, "net": 0.0}'],
          code: `
    if any(value < 0 for value in plan.values()):
        raise ValueError("Nothing in a plan can be negative")
    if plan["solved"] + plan["wrong"] > 1 + 1e-9:
        raise ValueError("Solved and wrong together can't be more than all")
    spent = plan["chats"] * (plan["cost"] + plan["wrong"] * plan["harm"]) + plan["fixed"]
    saved = plan["chats"] * plan["solved"] * plan["call"]
    return {"spent": round(spent, 2), "saved": round(saved, 2), "net": round(saved - spent, 2)}
`,
          note: "Counts tokens, mistakes and upkeep against the calls that were saved.",
        },
      ],
      defend: [
        [
          "How could you halve the cost of a chat without making it worse?",
          [
            [
              "Send less of the old chat",
              "summary",
              "summarise",
              "shorten",
              "less",
              "old messages",
              "last few",
            ],
            [
              "A smaller model for easy questions, or a cache",
              "smaller",
              "cheaper model",
              "easy",
              "cache",
              "same questions",
              "route",
            ],
          ],
          "The old messages are the largest part, so I'd send a short summary and the last few messages instead of everything. Easy questions can go to a smaller model, and the ten most frequent ones come from a cache. Then I'd measure whether as many are still solved.",
        ],
        [
          "The pilot had 40 people who like new things. What does that mean for your number?",
          [
            [
              "They aren't like all the others",
              "not like",
              "different",
              "fans",
              "like new",
              "typical",
              "everyone",
              "others",
            ],
            [
              "The share solved is probably too high",
              "too high",
              "lower",
              "optimistic",
              "less",
              "worse",
            ],
            [
              "Try it with ordinary people first",
              "ordinary",
              "random",
              "small",
              "test",
              "try",
              "first 5%",
            ],
          ],
          "People who like new things are more patient with a bot. So the share that's solved is probably too high for everyone else. I'd open it for a random 5% first and work the sum out again with their numbers.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ people in the loop */
  ...family(
    {
      id: "who-checks",
      role: "ai_product_manager",
      difficulty: "medium",
      minutes: 60,
      skills: ["human in the loop", "queues", "risk", "service levels"],
      firms: "arogya kheti pedal kitab dak yatri fasal",
    },
    (f) => ({
      title: `Who Checks What the AI Decides About ${cap(f.items)}?`,
      hook: `“A human checks everything” was the promise at ${f.co}. There are 3 people and 2,600 cases a day. Design a promise that can be kept.`,
      story: [
        `**${f.co}** ${f.does}. A model decides about ${f.items}, and by promise a person looks at each decision.`,
        "They have nine seconds for each case. So they press “Agree”, 98% of the time. When the model was wrong for a whole afternoon, nobody noticed.",
        "You write `desk.py`: decide which cases a person must see, how many people that needs, and find out whether they're still looking.",
      ],
      goals: [
        "People see the cases where they matter.",
        "Nobody waits for days.",
        "We notice when checking turns into clicking.",
      ],
      must: [
        'Cases are `{"id", "sure", "harm"}`: how sure the model is (0 to 1), and what a mistake would cost in rupees. `risk(case)` is `(1 − sure) × harm`.',
        '`route(case, line, always)` returns `"person"` if the harm is at least `always` or the risk at least `line`, else `"auto"`.',
        "`line_for(cases, seats, always)` returns the smallest line, out of the risks that occur, at which at most `seats` cases go to people. If it isn't possible even with a line of infinity, it raises `ValueError`, for the promise can't be kept.",
        "`people(per_hour, minutes, busy=0.8)` is the number of people needed so that each is busy at most `busy` of the time, rounded up. At least 1 if there's any work.",
        "`wait(arrivals, minutes, staff)` simulates one line: `arrivals` are minutes in order, each takes `minutes`, and the next free person takes the first in line. It returns `(longest wait, average wait)`, rounded to 1 place.",
        '`asleep(checks, planted)` takes `{"id", "agreed", "seconds"}` and the ids of **planted** mistakes. It returns `{"missed", "quick", "alarm"}`: the share of planted ones that were agreed to, the share of all checks under 5 seconds, both rounded to 3 places. Alarm if more than 0.2 were missed or more than half were quick.',
      ],
      theory: [
        h("“A human checks it” isn't a safeguard by itself"),
        p(
          "If someone agrees to a machine 98 times, they'll agree the 99th time too. It's called **automation bias**. A person helps only if they have time, see few cases, and those are worth looking at.",
        ),
        h("Which cases?"),
        formula("risk = (1 - sure) \\cdot harm"),
        p(
          "Unsure and harmless: let it go. Sure and very harmful: look all the same, since the model can be sure and wrong. The rest: the largest risks first, as many as people can manage.",
        ),
        h("Why 80% busy and not 100%?"),
        p(
          "Cases don't come evenly. If everyone is busy all the time, each small rush makes a line that never gets shorter. A little slack keeps the line short.",
        ),
        warn(
          "Plant mistakes. Slip in a case with a known mistake now and then. If people agree to it, they've stopped looking. Tell them that you do this.",
        ),
      ],
      client: [
        [
          "How long a check takes",
          "long, takes, minutes, check",
          "Three minutes if you do it properly. Nine seconds the way it's done now.",
        ],
        [
          "What must always be seen",
          "always, must, law, large",
          `Anything above ₹${f.n * 1000}. That's the law, and also common sense.`,
        ],
        [
          "How long people may wait",
          "wait, patient, how long, answer",
          "An hour is fine. A day isn't.",
        ],
      ],
      data: [
        [
          "data/cases.csv",
          "One day of decisions.",
          { sure: "How sure the model was.", harm: "What a mistake would cost." },
          [
            ["id", "sure", "harm"],
            ["1", "0.98", "200"],
            ["2", "0.55", "900"],
            ["3", "0.99", "9000"],
          ],
        ],
      ],
      look: [
        "Cases that are sure **and** very harmful.",
        "How many cases would fill a person's day.",
      ],
      ignore: ["Which model it is. The desk is the same for any."],
      traps: [
        "Many cases with exactly the same risk go together or not at all.",
        "The average wait is short, and one person waited for four hours.",
      ],
      examples: [
        ["sure 0.9, harm 1000", "risk 100", "One in ten such decisions costs ₹1,000."],
        [
          "30 cases an hour, 3 minutes each",
          "2 people",
          "1.5 hours of work an hour. At 80% busy that's 1.9, so 2.",
        ],
      ],
      bad: [
        "“A human is in the loop.”",
        "A human who agrees within nine seconds, 2,600 times a day.",
      ],
      play: [
        [
          "Everyone sees everything",
          "2,600 cases, 3 people",
          [
            ["Time for each", "9 seconds", 0, 1],
            ["Agreed", "98%", 0, 1],
            ["Planted mistakes found", "1 of 20", 0, 1, true],
          ],
          "The promise was kept, and nobody was looking.",
        ],
        [
          "People see what matters",
          "2,600 cases, 3 people",
          [
            ["To people", "340 cases, 3 minutes each", 0, 1],
            ["Planted mistakes found", "17 of 20", 0, 1],
          ],
          "Fewer cases, and real checking.",
        ],
      ],
      needs: [
        ["The model's decision", ["model"], "", "With how sure it is."],
        [
          "A rule for who sees it",
          ["check"],
          "risk, rule, line, always",
          "Risk, and what's too large.",
        ],
        ["Enough people", ["human"], "", "With time and some slack."],
        [
          "The line of cases",
          ["memory", "data", "app"],
          "line, queue, wait",
          "Nobody waits for a day.",
        ],
        [
          "A test of the checkers",
          ["check", "note"],
          "planted, test, asleep, still looking",
          "Are they still looking?",
        ],
      ],
      board: [
        [
          "model:Decision, and how sure",
          "check:Risk above the line?",
          "memory:Line of cases",
          "human:People with three minutes each",
          "check:Planted mistakes: still looking?",
        ],
      ],
      files: {
        "main.py": `
"""A day at your desk. Press Run."""
import csv

from desk import asleep, line_for, people, risk, route, wait

CASES = [{"id": int(r["id"]), "sure": float(r["sure"]), "harm": float(r["harm"])} for r in csv.DictReader(open("data/cases.csv", encoding="utf-8"))]

if __name__ == "__main__":
    line = line_for(CASES, seats=4, always=${f.n * 1000})
    for case in CASES:
        print(case["id"], "risk", round(risk(case), 1), route(case, line, always=${f.n * 1000}))
    print("line", round(line, 1), "people for 45 an hour:", people(45, 3))
    print("wait with 2:", wait([0, 0, 1, 2, 2, 3, 9], 3, 2))
    print(asleep([{"id": 1, "agreed": True, "seconds": 2}, {"id": 2, "agreed": False, "seconds": 90}], {1}))
`,
        "desk.py": `
"""Which cases need a person, and are the people still looking?"""
from math import ceil, inf


def risk(case):
    # Your turn: how likely is a mistake, and what would it cost?
    return 0.0


def route(case, line, always):
    return "person"


def line_for(cases, seats, always):
    return 0.0


def people(per_hour, minutes, busy=0.8):
    return 1


def wait(arrivals, minutes, staff):
    return 0.0, 0.0


def asleep(checks, planted):
    return {"missed": 0.0, "quick": 0.0, "alarm": False}
`,
        "data/cases.csv": `
id,sure,harm
1,0.98,200
2,0.55,900
3,0.99,${f.n * 1500}
4,0.7,${f.n * 100}
5,0.6,40
6,0.9,${f.n * 300}
7,0.95,80
8,0.51,${f.n * 200}
`,
      },
      solution: {
        "desk.py": `
"""Which cases need a person, and are the people still looking?"""
from math import ceil, inf


def risk(case):
    return (1 - case["sure"]) * case["harm"]


def route(case, line, always):
    return "person" if case["harm"] >= always or risk(case) >= line else "auto"


def line_for(cases, seats, always):
    for line in [*sorted({risk(case) for case in cases}), inf]:
        if sum(route(case, line, always) == "person" for case in cases) <= seats:
            return line
    raise ValueError("Even the cases that must be seen are more than people can check")


def people(per_hour, minutes, busy=0.8):
    work = per_hour * minutes / 60
    return ceil(work / busy - 1e-9)


def wait(arrivals, minutes, staff):
    free = [0.0] * staff
    waits = []
    for moment in arrivals:
        who = min(range(staff), key=lambda i: free[i])
        start = max(moment, free[who])
        waits.append(start - moment)
        free[who] = start + minutes
    if not waits:
        return 0.0, 0.0
    return round(max(waits), 1), round(sum(waits) / len(waits), 1)


def asleep(checks, planted):
    traps = [check for check in checks if check["id"] in planted]
    missed = sum(check["agreed"] for check in traps) / len(traps) if traps else 0.0
    quick = sum(check["seconds"] < 5 for check in checks) / len(checks) if checks else 0.0
    return {"missed": round(missed, 3), "quick": round(quick, 3), "alarm": missed > 0.2 or quick > 0.5}
`,
      },
      visible: [
        [
          "Risk is chance times harm, and large harm always counts",
          `
from desk import risk, route
case = lambda sure, harm: {"id": 1, "sure": sure, "harm": harm}
expect_close(risk(case(0.9, 1000)), 100)
expect_equal([route(c, 50, 5000) for c in (case(0.9, 1000), case(0.99, 1000), case(1.0, 5000))], ["person", "auto", "person"])
`,
        ],
        [
          "The line follows from the seats",
          `
from desk import line_for
cases = [{"id": i, "sure": 0.5, "harm": h} for i, h in enumerate((10, 20, 30, 40))]
expect_close(line_for(cases, seats=2, always=1000), 15)
expect_close(line_for(cases, seats=9, always=1000), 5)
`,
        ],
        [
          "How many people it takes",
          `
from desk import people
expect_equal([people(30, 3), people(16, 3), people(17, 3), people(0, 3), people(1, 1)], [2, 1, 2, 0, 1])
`,
        ],
      ],
      hidden: [
        [
          "A promise that can't be kept is said out loud",
          `
from desk import line_for
cases = [{"id": i, "sure": 1.0, "harm": 9000} for i in range(5)]
try:
    line_for(cases, seats=4, always=5000)
    check(False, "five must be seen, and there are four seats")
except ValueError:
    pass
expect_equal(line_for(cases, seats=5, always=5000), 0.0)
`,
        ],
        [
          "Equal risks go together or not at all",
          `
from desk import line_for, route
cases = [{"id": i, "sure": 0.5, "harm": 10} for i in range(5)] + [{"id": 9, "sure": 0.5, "harm": 90}]
line = line_for(cases, seats=3, always=1000)
expect_equal(sum(route(c, line, 1000) == "person" for c in cases), 1)
`,
        ],
        [
          "The line at the desk",
          `
from desk import wait
expect_equal(wait([0, 0, 0], 3, 1), (6.0, 3.0))
expect_equal(wait([0, 0, 0], 3, 3), (0.0, 0.0))
expect_equal(wait([0, 1, 2, 20], 5, 2), (3.0, 0.8))
expect_equal(wait([], 5, 2), (0.0, 0.0))
`,
        ],
        [
          "People who only click are noticed",
          `
from desk import asleep
checks = [{"id": i, "agreed": True, "seconds": 60} for i in range(10)]
expect_equal(asleep(checks, {1, 2}), {"missed": 1.0, "quick": 0.0, "alarm": True})
awake = [{**c, "agreed": c["id"] not in (1, 2)} for c in checks]
expect_equal(asleep(awake, {1, 2})["alarm"], False)
fast = [{**c, "seconds": 2 if c["id"] < 6 else 60} for c in awake]
expect_equal(asleep(fast, {1, 2}), {"missed": 0.0, "quick": 0.6, "alarm": True})
`,
        ],
        [
          "Nothing checked, no alarm",
          `
from desk import asleep, line_for
expect_equal(asleep([], {1}), {"missed": 0.0, "quick": 0.0, "alarm": False})
check(line_for([], 0, 10) >= 0, "no cases, any line")
`,
        ],
      ],
      hints: [
        "Sort the risks that occur. The smallest line at which few enough cases go to people is the answer.",
        "Work for people: cases an hour × minutes / 60 is the number of people busy all the time. Divide by 0.8 and round up.",
        "For the line at the desk, remember when each person is free next. The next case goes to whoever is free first.",
      ],
      mistakes: [
        "Sending only unsure cases to people and forgetting the large ones.",
        "Planning for 100% busy.",
        "Trusting “agreed” without ever testing it.",
      ],
      ask: [
        [
          "line, seats, infinity",
          "Try the risks from small to large. With infinity, only cases with large harm go to people.",
        ],
        [
          "planted, asleep, test",
          "Of the planted mistakes, how many were agreed to? That's the share missed.",
        ],
      ],
      plan: [
        "Work out the risk.",
        "Route by risk, and always by large harm.",
        "Fit the line to the seats.",
        "Plan people with some slack.",
        "Test whether they're looking.",
      ],
      changes: [
        {
          title: "Decide who sees a case",
          within: "route",
          replaces: ['return "person"'],
          code: `
    return "person" if case["sure"] < 0.8 else "auto"
`,
          note: "Sends unsure cases to people and lets the others through.",
          flaw: "It ignores the harm. A sure decision about a very large sum goes through unseen, and people get harmless cases. It also ignores the line that fits the seats.",
        },
        {
          title: "Work out the risk",
          within: "risk",
          replaces: ["# Your turn: how likely is a mistake, and what would it cost?", "return 0.0"],
          code: `
    return (1 - case["sure"]) * case["harm"]
`,
          note: "The chance of a mistake times what it would cost.",
        },
      ],
      defend: [
        [
          "Isn't it dishonest that people no longer see everything?",
          [
            [
              "They never really looked",
              "never",
              "nine seconds",
              "not really",
              "clicked",
              "agree*",
              "only pretend",
            ],
            [
              "Now they look properly where it matters",
              "properly",
              "matters",
              "three minutes",
              "where",
              "risk*",
            ],
            [
              "Say openly how it works",
              "openly",
              "tell",
              "say",
              "honest*",
              "write down",
              "explain",
            ],
          ],
          "Before, they only pretended: nine seconds for each case isn't checking. Now they look properly at the cases that matter. It would be dishonest to go on saying that a person checks everything. So we tell people openly which cases are seen.",
        ],
        [
          "The model says how sure it is. What if that isn't true?",
          [
            [
              "Compare it with reality",
              "compare",
              "really",
              "how often",
              "calibrat*",
              "90%",
              "right",
            ],
            [
              "Look at random “sure” cases too",
              "random",
              "sample",
              "sure cases",
              "some of the auto",
              "spot check",
            ],
          ],
          "Then the whole desk sorts wrongly. So I'd check how often it's right when it says 90%. And people also get a random sample of the cases that went through by themselves. That way we find out when the model is sure and wrong.",
        ],
      ],
    }),
  ),
];
