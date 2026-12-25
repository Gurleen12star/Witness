import { formula, h, p, py, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the Data Analyst path: why a number moved, who stays, and where people drop out. */
export const dataAnalystRounds: BuiltRound[] = [
  brief({
    id: "sim-why-orders-fell",
    role: "data_analyst",
    difficulty: "easy",
    minutes: 60,
    title: "Orders Fell 12%. Why?",
    company: "Sabzi Now",
    hook: "It's 9 a.m., orders are down, and three managers have three theories. Find the one that's true before the 10 o'clock call.",
    skills: ["breaking down a metric", "contribution", "mix effects", "clear reporting"],
    story: [
      "**Sabzi Now** delivers vegetables in four cities. Yesterday's orders fell from 1,000 to 880. Marketing blames the weather, the app team blames marketing, and the founder wants to know by ten.",
      "Someone always finds a segment that fell by 50%, and it's usually one with four orders. Last month a whole day went into a “crash” in Nashik that was two orders.",
      "You write `why.py`: which pieces explain the fall, whether fewer people came or fewer of them bought, and one sentence that can be read out in a meeting.",
    ],
    goals: [
      "The largest cause is found in minutes.",
      "Tiny segments don't steal attention.",
      "The founder can repeat the sentence.",
    ],
    must: [
      'Rows have `day` (`"before"` or `"after"`), `city`, `channel`, `visits` and `orders`. `totals(rows, day)` returns `(visits, orders)` for the day.',
      '`pieces(rows, by)` returns one entry for each value of the column `by`: `{"name", "before", "after", "change", "share"}`, counted in orders. `share` is its part of the total change. Biggest **absolute** change first; ties by name. A value seen on only one day counts 0 on the other.',
      "When the total didn't change, every share is 0.0.",
      '`visits_or_buying(rows)` splits the change into two parts that add up exactly: `"visits"` = (visits after − before) × conversion before, and `"buying"` = visits after × (conversion after − before).',
      "`sentence(rows, by, min_before=50)` returns text such as `Orders fell 12% (1000 to 880). Pune explains 92% of it.` It names the biggest piece moving in the **same direction** as the total and with at least `min_before` orders before. Without one: `No single {by} explains it.` Percentages are whole numbers, and it says `rose` or `didn't change` when that's true.",
    ],
    theory: [
      h("Don't guess. Cut."),
      p(
        "“Orders fell” is a total. Cut it by city: did all four fall a little, or one a lot? Then by channel. The cut where one piece explains nearly everything is the one that tells the story.",
      ),
      h("Share of the change, not percent change"),
      p(
        "Nashik fell from 4 to 2: minus 50%! It explains 2 of 120 lost orders. Pune fell from 300 to 190: minus 37%, and it explains 110 of 120. Rank by **how much** of the fall a piece explains.",
      ),
      h("Fewer people, or fewer buyers?"),
      formula("orders = visits × conversion"),
      p(
        "If visits fell, look outside: adverts, weather, a holiday. If conversion fell, look inside: prices, stock, a broken button. It decides whose phone rings.",
      ),
    ],
    client: [
      [
        "What happened yesterday",
        "yesterday, happened, change, release, new",
        "The app team released something at noon. And it rained in Mumbai. Everyone has a theory.",
      ],
      [
        "What you'll do with the answer",
        "do, decide, use, meeting, ten",
        "I open the call with one sentence. Then the right team works and the others go back to their desks.",
      ],
      [
        "Small cities",
        "small, nashik, city, segment",
        "Nashik started last month. A handful of orders. Please, no more Nashik emergencies.",
      ],
      [
        "Is this normal",
        "normal, usual, every day, noise, how often",
        "Up or down 3% is a normal day. Twelve isn't.",
      ],
    ],
    data: [
      [
        "data/days.csv",
        "Orders and visits by city and channel for two days.",
        {
          day: "before is the same weekday last week.",
          channel: "app or web.",
          visits: "People who opened it.",
          orders: "Orders placed.",
        },
        [
          ["day", "city", "channel", "visits", "orders"],
          ["before", "Pune", "app", "2400", "240"],
          ["after", "Pune", "app", "2400", "134"],
          ["after", "Nashik", "web", "30", "2"],
        ],
      ],
    ],
    look: [
      "`orders` by city, then by channel inside the city that stands out.",
      "`visits` beside `orders`: it separates the two kinds of trouble.",
    ],
    ignore: ["Percent changes of tiny segments."],
    traps: [
      "One city rose while the total fell, so shares can be negative or above 100%.",
      "A new city has no rows for the day before.",
    ],
    examples: [
      [
        'pieces(rows, "city")',
        "Pune first: 300 → 190, −110, share 0.92",
        "Nearly the whole fall sits in one place.",
      ],
      [
        "visits_or_buying(rows)",
        "visits: −9, buying: −111",
        "As many people came. They stopped buying, so look at the app.",
      ],
    ],
    bad: [
      "“Nashik is down 50%, we should look into that.”",
      "Two orders. Meanwhile the app in Pune is losing 106 orders a day.",
    ],
    play: [
      [
        "Sort by percent change",
        "The segment that fell the most, in percent",
        [
          ["Nashik web", "−50% (4 to 2)", 0, 1, true],
          ["Time spent", "one day", 0, 1, true],
        ],
        "Small numbers make big percentages.",
      ],
      [
        "Sort by share of the fall",
        "How much of the 120 does each explain?",
        [
          ["Pune app", "106 of 120", 0, 1],
          ["Everything else", "14 of 120", 0, 1],
        ],
        "Now there's one place to look.",
      ],
      [
        "Visits or buying?",
        "Split Pune's app",
        [
          ["Visits", "2,400 → 2,400", 0, 1],
          ["Conversion", "10.0% → 5.6%", 0, 1],
        ],
        "People came and couldn't buy. The noon release broke the payment button.",
      ],
    ],
    needs: [
      ["The two days", ["data"], "", "Same weekday, so they can be compared."],
      [
        "A cut by city and channel",
        ["app", "tool"],
        "city, channel, cut",
        "To find where it happened.",
      ],
      ["Visits or buying", ["app", "check"], "visit, buy, conversion", "To find whose job it is."],
      [
        "A rule against tiny segments",
        ["check"],
        "50, small, tiny, min",
        "No more Nashik emergencies.",
      ],
      ["The founder's sentence", ["human", "user"], "", "One line."],
    ],
    board: [
      [
        "data:Two days of orders",
        "app:Cut by city and channel",
        "app:Visits or buying?",
        "check:At least 50 orders before",
        "human:Founder's 10 o'clock call",
      ],
    ],
    files: {
      "main.py": `
"""Explains yesterday's fall. Press Run."""
import csv

from why import pieces, sentence, totals, visits_or_buying

with open("data/days.csv", encoding="utf-8") as handle:
    ROWS = [{**r, "visits": int(r["visits"]), "orders": int(r["orders"])} for r in csv.DictReader(handle)]

if __name__ == "__main__":
    print(sentence(ROWS, "city"))
    for piece in pieces(ROWS, "city"):
        print("  ", piece)
    print("whole company:", visits_or_buying(ROWS))
    print("Pune only    :", visits_or_buying([r for r in ROWS if r["city"] == "Pune"]))
`,
      "why.py": `
"""Why did the number move?"""


def totals(rows, day):
    # Your turn: visits and orders of one day.
    return 0, 0


def pieces(rows, by):
    return []


def visits_or_buying(rows):
    return {"visits": 0.0, "buying": 0.0}


def sentence(rows, by, min_before=50):
    return "Orders fell."
`,
      "data/days.csv": `
day,city,channel,visits,orders
before,Pune,app,2400,240
before,Pune,web,900,60
before,Mumbai,app,3000,300
before,Mumbai,web,1500,100
before,Delhi,app,2200,216
before,Delhi,web,1200,80
before,Nashik,web,40,4
after,Pune,app,2400,134
after,Pune,web,880,56
after,Mumbai,app,2900,290
after,Mumbai,web,1480,98
after,Delhi,app,2260,220
after,Delhi,web,1190,80
after,Nashik,web,30,2
`,
    },
    solution: {
      "why.py": `
"""Why did the number move?"""


def totals(rows, day):
    chosen = [row for row in rows if row["day"] == day]
    return sum(row["visits"] for row in chosen), sum(row["orders"] for row in chosen)


def pieces(rows, by):
    counts = {}
    for row in rows:
        entry = counts.setdefault(row[by], {"before": 0, "after": 0})
        entry[row["day"]] += row["orders"]
    change = totals(rows, "after")[1] - totals(rows, "before")[1]
    out = []
    for name, entry in counts.items():
        moved = entry["after"] - entry["before"]
        out.append({"name": name, **entry, "change": moved, "share": moved / change if change else 0.0})
    return sorted(out, key=lambda piece: (-abs(piece["change"]), piece["name"]))


def visits_or_buying(rows):
    (visits_before, orders_before), (visits_after, orders_after) = totals(rows, "before"), totals(rows, "after")
    rate_before = orders_before / visits_before if visits_before else 0.0
    # What's left after the visits is the buying, so the two always add up to the change.
    from_visits = (visits_after - visits_before) * rate_before
    return {"visits": from_visits, "buying": orders_after - orders_before - from_visits}


def sentence(rows, by, min_before=50):
    before, after = totals(rows, "before")[1], totals(rows, "after")[1]
    change = after - before
    if change == 0:
        return f"Orders didn't change ({before})."
    size = f" {round(abs(change) / before * 100)}%" if before else ""
    start = f"Orders {'rose' if change > 0 else 'fell'}{size} ({before} to {after})."
    for piece in pieces(rows, by):
        if piece["change"] * change > 0 and piece["before"] >= min_before:
            return f"{start} {piece['name']} explains {round(piece['share'] * 100)}% of it."
    return f"{start} No single {by} explains it."
`,
    },
    visible: [
      [
        "The totals",
        `
expect_equal((totals(ROWS, "before"), totals(ROWS, "after")), ((11240, 1000), (11140, 880)))
`,
      ],
      [
        "Pune explains the fall",
        `
first = pieces(ROWS, "city")[0]
expect_equal((first["name"], first["before"], first["after"], first["change"]), ("Pune", 300, 190, -110))
expect_close(first["share"], 110 / 120)
`,
      ],
      [
        "The sentence for the call",
        `
expect_equal(sentence(ROWS, "city"), "Orders fell 12% (1000 to 880). Pune explains 92% of it.")
`,
      ],
    ],
    hidden: [
      [
        "The two parts add up to the whole change",
        `
parts = visits_or_buying(ROWS)
expect_close(parts["visits"] + parts["buying"], -120)
expect_close(parts["visits"], -100 * 1000 / 11240)
`,
      ],
      [
        "A tiny city is never the headline",
        `
rows = [dict(day=d, city=c, channel="app", visits=100, orders=o) for d, c, o in (("before", "Nashik", 4), ("after", "Nashik", 1), ("before", "Pune", 100), ("after", "Pune", 99))]
expect_equal(sentence(rows, "city"), "Orders fell 4% (104 to 100). Pune explains 25% of it.")
expect_equal(sentence(rows, "city", min_before=500), "Orders fell 4% (104 to 100). No single city explains it.")
`,
      ],
      [
        "A piece that moved the other way isn't the reason",
        `
rows = [dict(day=d, city=c, channel="app", visits=100, orders=o) for d, c, o in (("before", "A", 100), ("after", "A", 190), ("before", "B", 200), ("after", "B", 100))]
expect_equal(sentence(rows, "city"), "Orders fell 3% (300 to 290). B explains 1000% of it.")
`,
      ],
      [
        "A new city counts from zero",
        `
rows = [dict(day="before", city="A", channel="app", visits=10, orders=5), dict(day="after", city="A", channel="app", visits=10, orders=5), dict(day="after", city="New", channel="app", visits=10, orders=7)]
expect_equal([(p["name"], p["before"], p["after"]) for p in pieces(rows, "city")], [("New", 0, 7), ("A", 5, 5)])
`,
      ],
      [
        "No change is said plainly, a rise too",
        `
flat = [dict(day=d, city="A", channel="app", visits=10, orders=60) for d in ("before", "after")]
expect_equal(sentence(flat, "city"), "Orders didn't change (60).")
expect_equal(pieces(flat, "city")[0]["share"], 0.0)
up = [dict(day=d, city="A", channel="app", visits=10, orders=o) for d, o in (("before", 50), ("after", 60))]
expect_equal(sentence(up, "city"), "Orders rose 20% (50 to 60). A explains 100% of it.")
`,
      ],
      [
        "Nobody came the day before",
        `
rows = [dict(day="after", city="A", channel="app", visits=10, orders=6)]
expect_close(visits_or_buying(rows)["buying"], 6)
check(sentence(rows, "city").startswith("Orders rose (0 to 6)."), "no percentage from zero", None, sentence(rows, "city"))
`,
      ],
    ],
    hints: [
      "Collect before and after for each name in a dictionary that starts both at 0.",
      "Work out the visits part with the formula, then let buying be what's left. The two then always add up.",
      "For the sentence, two things must be true: same direction (`change * total > 0`) and enough orders before.",
    ],
    mistakes: [
      "Ranking by percent change.",
      "Dividing by a total change of 0.",
      "Naming a city that grew as the reason for a fall.",
    ],
    ask: [
      [
        "share, explain, change",
        "Share is the piece's change divided by the total change. A piece that moved the other way has a negative share.",
      ],
      [
        "visits, buying, conversion",
        "Visits part = (visits after − before) × the old conversion. The rest is buying.",
      ],
      [
        "sentence, small, min",
        "Skip pieces with fewer than `min_before` orders and pieces that moved the other way.",
      ],
      ["zero, divide, new", "Guard every division: no change, no visits, nobody the day before."],
    ],
    plan: [
      "Add up both days.",
      "Cut by any column and rank by absolute change.",
      "Split the change into visits and buying.",
      "Write the sentence, with a rule against tiny segments.",
    ],
    changes: [
      {
        title: "Cut the total into pieces",
        within: "pieces",
        replaces: ["return []"],
        code: `
    names = {row[by] for row in rows}
    out = []
    for name in names:
        part = [row for row in rows if row[by] == name]
        before, after = totals(part, "before")[1], totals(part, "after")[1]
        out.append({"name": name, "before": before, "after": after, "change": after - before, "share": (after - before) / before})
    return sorted(out, key=lambda piece: piece["share"])
`,
        note: "Compares both days for each name and sorts by how much it fell.",
        flaw: "`share` is each city's own percent change, not its part of the fall. Nashik comes first with −50%, and a new city divides by zero.",
      },
      {
        title: "Add up a day",
        within: "totals",
        replaces: ["# Your turn: visits and orders of one day.", "return 0, 0"],
        code: `
    chosen = [row for row in rows if row["day"] == day]
    return sum(row["visits"] for row in chosen), sum(row["orders"] for row in chosen)
`,
        note: "Sums visits and orders for one day.",
      },
    ],
    defend: [
      [
        "It's 9:55. What exactly do you say in the call?",
        [
          ["What happened and how much", "12%", "120", "fell", "880", "down"],
          ["Where", "pune", "app"],
          [
            "What next, and who does it",
            "app team",
            "release",
            "noon",
            "roll back",
            "check",
            "payment",
            "button",
          ],
        ],
        "Orders fell 12%, and nearly all of it is the app in Pune. As many people came, but only half as many bought, starting after yesterday's noon release. I suggest the app team rolls that back now and checks the payment button.",
      ],
      [
        "Why compare with the same weekday last week and not with the day before?",
        [
          ["Weekdays differ", "weekday*", "weekend*", "sunday", "monday", "days differ", "pattern"],
          [
            "So a normal difference looks like a problem",
            "normal",
            "false alarm",
            "looks like",
            "not a problem",
            "wrong",
            "fair",
          ],
        ],
        "People buy vegetables differently on a Sunday and a Monday. Compared with the day before, a normal Monday would look like a crash. The same weekday makes it a fair comparison.",
      ],
      [
        "Orders fell in Pune's app and rose in Mumbai's. Can both have the same cause?",
        [
          [
            "Yes: one change can help one place and hurt another",
            "yes",
            "same release",
            "same change",
            "help*",
            "hurt*",
            "both",
          ],
          [
            "Look for what's different about Pune",
            "different about",
            "version",
            "phone*",
            "payment",
            "language",
            "stock",
            "price",
            "address",
          ],
        ],
        "Yes. The same release can speed up the app in Mumbai and break it where people pay with a local wallet. I'd look for what's special in Pune: payment types, app versions, language or stock.",
      ],
    ],
  }),
  brief({
    id: "sim-who-stays",
    role: "data_analyst",
    difficulty: "medium",
    minutes: 75,
    title: "Who Comes Back Next Month?",
    company: "Gaana Gully",
    hook: "The user count grows every month and the company is dying. Build the retention table that shows it.",
    skills: ["cohorts", "retention", "dates", "honest denominators"],
    story: [
      "**Gaana Gully** streams folk music. The slide says “2 million users, up 9% a month”. The investors are happy. The founder isn't: hardly anybody seems to stay.",
      "Every month new people arrive faster than old ones leave, so the total goes up. The day the adverts stop, it will fall off a cliff.",
      "You write `retention.py`: group people by the month they came, follow each group, and never count a month that hasn't happened yet as a loss.",
    ],
    goals: [
      "One table shows whether the product is getting better at keeping people.",
      "Young groups aren't blamed for months that lie ahead.",
    ],
    must: [
      'Events are `(user, "YYYY-MM-DD")` in any order, with repeats. `month_index(text)` turns a date into year × 12 + month − 1, so months can be subtracted.',
      '`cohorts(events)` maps each user to their first month, as `"YYYY-MM"`.',
      "`table(events, today)` returns `{cohort: [share, …]}` sorted by cohort. Entry n is the share of the cohort active n months after the first one, rounded to 3 decimals. Entry 0 is always 1.0. The list ends at the last **complete** month before `today`'s month, but always holds entry 0.",
      "`average_curve(table, sizes)` averages each position over the cohorts that have it, weighted by their size. `sizes(events)` counts the users of each cohort.",
      "`lifetime(curve, tail=None)` adds up the curve: the expected number of active months. With `tail` (0 to 1), later months are assumed to keep that share of the month before for ever: add last × tail / (1 − tail). A tail of 1 or more raises `ValueError`.",
    ],
    theory: [
      h("A leaking bucket"),
      p(
        "Pour water in fast enough and a bucket with a hole looks full. Total users is the water level. **Retention** is the hole.",
      ),
      h("Cohorts"),
      p(
        "Put everyone who came in January into one group and follow only them: how many were active one month later, two months later? Do the same for February. If February's line is higher than January's, the product got better at keeping people.",
      ),
      py(
        "cohort   month 0  month 1  month 2\n2026-01     1.00     0.42     0.31\n2026-02     1.00     0.47          <- March isn't over yet",
        "The empty corner is honest",
      ),
      warn(
        "The current month is only half over, so its numbers look terrible. Leave it out. An unfinished month isn't a bad month.",
      ),
    ],
    client: [
      [
        "What the slide hides",
        "slide, hide, investors, growth, total, users",
        "We bought most of those users with adverts. If the adverts stop, I'm afraid there's nobody left.",
      ],
      [
        "What counts as active",
        "active, count, mean, listen, definition",
        "They listened to something, at least once in the month. Opening the app doesn't count, and that's already filtered.",
      ],
      [
        "What changed",
        "change, new, improve, march, feature",
        "In March we added playlists by village. I'd love to know if those people stay longer.",
      ],
      [
        "What a user is worth",
        "worth, money, pay, value, cost, advert",
        "About ₹12 a month from adverts in the app. We pay ₹30 to get one. You see why I ask.",
      ],
    ],
    data: [
      [
        "data/listens.csv",
        "One row for each day a person listened.",
        { user: "Who.", date: "The day. A person has many." },
        [
          ["user", "date"],
          ["u1", "2026-01-04"],
          ["u1", "2026-02-11"],
          ["u7", "2026-03-02"],
        ],
      ],
    ],
    look: ["Each user's **first** date. It decides their group for ever."],
    ignore: ["How many songs or days within a month. Once is enough."],
    traps: [
      "December to January is one month, not minus eleven.",
      "Somebody who's away in month 1 and back in month 2 counts in month 2.",
    ],
    examples: [
      [
        "A January user active in January and March",
        "month 0: yes, month 1: no, month 2: yes",
        "Coming back counts. Retention isn't “never missed a month”.",
      ],
      [
        "today is 2026-04-10, cohort 2026-03",
        "[1.0]",
        "April isn't over, so there's no month 1 yet.",
      ],
    ],
    bad: [
      "active_this_month / all_users_ever",
      "It falls as the company ages, even when each group stays better than the one before. And it mixes people from yesterday with people from two years ago.",
    ],
    play: [
      [
        "Total users",
        "How many are active this month?",
        [
          ["Jan", "10,000", 0, 1],
          ["Feb", "10,900", 0, 1],
          ["Mar", "11,900", 0, 1, true],
        ],
        "Growing! Eight in ten of March's people are brand new.",
      ],
      [
        "Cohorts, current month included",
        "Follow each group, up to today (10 April)",
        [["March group, month 1", "14%", 0, 1, true]],
        "Panic, for nothing: April is ten days old.",
      ],
      [
        "Cohorts, complete months only",
        "Follow each group, finished months only",
        [
          ["January, month 1", "42%", 0, 1],
          ["February, month 1", "47%", 0, 1],
        ],
        "Now the question has an answer: it's slowly getting better.",
      ],
    ],
    needs: [
      ["Listening events", ["data"], "", "One row per person and day."],
      ["Groups by first month", ["app"], "group, cohort, first month", "Everyone has exactly one."],
      [
        "Only complete months",
        ["check"],
        "complete, finished",
        "An unfinished month isn't a bad one.",
      ],
      ["What a user is worth", ["app"], "worth, lifetime", "Months stayed, in rupees."],
      ["The founder's decision", ["human"], "", "Adverts, or fix the leak?"],
    ],
    board: [
      [
        "data:Listens by day",
        "app:Groups by first month",
        "check:Complete months only",
        "app:Lifetime in months",
        "human:Adverts or fix the leak?",
      ],
    ],
    files: {
      "main.py": `
"""Shows who stays, group by group. Press Run."""
import csv

from retention import average_curve, cohorts, lifetime, month_index, sizes, table

with open("data/listens.csv", encoding="utf-8") as handle:
    EVENTS = [(row["user"], row["date"]) for row in csv.DictReader(handle)]
TODAY = "2026-04-10"

if __name__ == "__main__":
    result = table(EVENTS, TODAY)
    for cohort, shares in result.items():
        print(cohort, sizes(EVENTS)[cohort], "people", shares)
    curve = average_curve(result, sizes(EVENTS))
    print("average:", [round(v, 3) for v in curve])
    months = lifetime(curve, tail=0.7)
    print(f"expected months: {months:.1f}, worth Rs {months * 12:.0f} against Rs 30 to get one")
`,
      "retention.py": `
"""Who comes back, group by group."""


def month_index(text):
    # Your turn: a number, so that months can be subtracted.
    return 0


def cohorts(events):
    return {}


def sizes(events):
    return {}


def table(events, today):
    return {}


def average_curve(table, sizes):
    return []


def lifetime(curve, tail=None):
    return 0.0
`,
      "data/listens.csv": `
user,date
${(() => {
  const rows: string[] = [];
  const add = (user: string, dates: string[]) => dates.forEach((d) => rows.push(`${user},${d}`));
  for (let i = 0; i < 40; i++)
    add(`a${i}`, [
      "2026-01-05",
      "2026-01-20",
      ...(i % 5 < 2 ? ["2026-02-08"] : []),
      ...(i % 10 < 3 ? ["2026-03-12"] : []),
      ...(i % 8 === 0 ? ["2026-04-02"] : []),
    ]);
  for (let i = 0; i < 50; i++)
    add(`b${i}`, [
      "2026-02-11",
      ...(i % 2 === 0 ? ["2026-03-03", "2026-03-28"] : []),
      ...(i % 9 === 0 ? ["2026-04-06"] : []),
    ]);
  for (let i = 0; i < 60; i++) add(`c${i}`, ["2026-03-15", ...(i % 7 === 0 ? ["2026-04-04"] : [])]);
  return rows.join("\n");
})()}
`,
    },
    solution: {
      "retention.py": `
"""Who comes back, group by group."""


def month_index(text):
    year, month = text.split("-")[:2]
    return int(year) * 12 + int(month) - 1


def cohorts(events):
    first = {}
    for user, day in events:
        month = day[:7]
        if user not in first or month < first[user]:
            first[user] = month
    return first


def sizes(events):
    counts = {}
    for month in cohorts(events).values():
        counts[month] = counts.get(month, 0) + 1
    return counts


def table(events, today):
    first, size = cohorts(events), sizes(events)
    active = {}  # (cohort, months later) -> the different people who were there
    for user, day in events:
        later = month_index(day) - month_index(first[user])
        active.setdefault((first[user], later), set()).add(user)
    out = {}
    for cohort in sorted(size):
        # The month of today isn't over, so the last one that counts is the month before it.
        last = max(0, month_index(today) - 1 - month_index(cohort))
        out[cohort] = [round(len(active.get((cohort, n), ())) / size[cohort], 3) for n in range(last + 1)]
    return out


def average_curve(table, sizes):
    longest = max((len(shares) for shares in table.values()), default=0)
    curve = []
    for n in range(longest):
        there = [(shares[n], sizes[cohort]) for cohort, shares in table.items() if len(shares) > n]
        curve.append(sum(share * size for share, size in there) / sum(size for _, size in there))
    return curve


def lifetime(curve, tail=None):
    total = sum(curve)
    if tail is None or not curve:
        return total
    if not 0 <= tail < 1:
        raise ValueError("tail must be at least 0 and below 1")
    # last * tail + last * tail**2 + ... = last * tail / (1 - tail)
    return total + curve[-1] * tail / (1 - tail)
`,
    },
    visible: [
      [
        "Months can be subtracted",
        `
expect_equal(month_index("2026-01-15") - month_index("2025-12-31"), 1)
`,
      ],
      [
        "Everybody belongs to their first month",
        `
expect_equal(cohorts([("a", "2026-03-01"), ("a", "2026-01-09"), ("b", "2026-02-02")]), {"a": "2026-01", "b": "2026-02"})
`,
      ],
      [
        "The table ends at the last complete month",
        `
expect_equal(table(EVENTS, TODAY), {"2026-01": [1.0, 0.4, 0.3], "2026-02": [1.0, 0.5], "2026-03": [1.0]})
`,
      ],
    ],
    hidden: [
      [
        "Listening twice in a month counts once, and coming back counts",
        `
events = [("a", "2026-01-01"), ("a", "2026-01-02"), ("b", "2026-01-05"), ("a", "2026-03-09"), ("a", "2026-03-10")]
expect_equal(table(events, "2026-04-01"), {"2026-01": [1.0, 0.0, 0.5]})
`,
      ],
      [
        "A group from this month still has its first entry",
        `
expect_equal(table([("a", "2026-04-02")], "2026-04-10"), {"2026-04": [1.0]})
`,
      ],
      [
        "Groups cross the new year",
        `
expect_equal(table([("a", "2025-12-30"), ("a", "2026-01-02")], "2026-02-15"), {"2025-12": [1.0, 1.0]})
`,
      ],
      [
        "The average is weighted and uses only groups that got that far",
        `
expect_close(average_curve({"x": [1.0, 0.5], "y": [1.0]}, {"x": 10, "y": 90}), [1.0, 0.5])
expect_close(average_curve({"x": [1.0, 0.5], "y": [1.0, 0.1]}, {"x": 10, "y": 30}), [1.0, 0.2])
`,
      ],
      [
        "Expected months, with and without a tail",
        `
expect_close([lifetime([1, 0.5]), lifetime([1, 0.5], tail=0.5), lifetime([1, 0.5], tail=0), lifetime([])], [1.5, 2.0, 1.5, 0])
for bad in (1, 1.2, -0.1):
    try:
        lifetime([1.0], tail=bad); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
    ],
    hints: [
      "`year * 12 + month - 1` makes December 2025 and January 2026 neighbours.",
      "Keep a set of users for each (cohort, months later). Its size over the cohort's size is the share.",
      "The last month that counts is the one before today's. For a brand new cohort that's before month 0, so use `max(0, …)`.",
    ],
    mistakes: [
      "Dividing by everyone who ever came.",
      "Counting the unfinished month.",
      "Averaging the groups without weights, so 10 people count as much as 10,000.",
    ],
    ask: [
      [
        "month, index, december",
        "Turn year and month into one number. Then subtracting works across new year.",
      ],
      [
        "cohort, first, group",
        "The earliest month in which a user appears. ISO text compares correctly, so `<` is enough.",
      ],
      ["complete, today, unfinished", "The current month isn't over. Stop at the month before."],
      [
        "tail, lifetime, for ever",
        "Each later month keeps `tail` of the one before. The sum of that is last × tail / (1 − tail).",
      ],
    ],
    plan: [
      "Turn dates into month numbers.",
      "Find everyone's first month and the group sizes.",
      "Count different people for each group and distance.",
      "Cut the rows at the last complete month.",
      "Average with weights, then add up the expected months.",
    ],
    changes: [
      {
        title: "Build the table",
        within: "table",
        replaces: ["return {}"],
        code: `
    first, size = cohorts(events), sizes(events)
    out = {}
    for cohort in sorted(size):
        last = month_index(today) - month_index(cohort)
        out[cohort] = [round(sum(first[u] == cohort and month_index(d) - month_index(cohort) == n for u, d in events) / size[cohort], 3) for n in range(last + 1)]
    return out
`,
        note: "Counts events for each cohort and each month after it.",
        flaw: "It counts **listens**, not people, so somebody who listened twice counts twice and month 0 rises above 100%. It also includes the unfinished current month.",
      },
      {
        title: "Number the months",
        within: "month_index",
        replaces: ["# Your turn: a number, so that months can be subtracted.", "return 0"],
        code: `
    year, month = text.split("-")[:2]
    return int(year) * 12 + int(month) - 1
`,
        note: "December and January become neighbours.",
      },
    ],
    defend: [
      [
        "February's group stays better than January's. Did the product improve?",
        [
          [
            "Perhaps: other things changed as well",
            "other thing*",
            "perhaps",
            "maybe",
            "not sure",
            "not proof",
            "could be",
            "advert*",
            "different people",
          ],
          [
            "Check with an experiment or by where people came from",
            "a/b",
            "experiment",
            "test",
            "source",
            "where they came",
            "compare",
            "march",
            "more months",
          ],
        ],
        "Perhaps, but February's people may have come from friends instead of adverts, and such people stay longer anyway. I'd split the groups by where they came from, wait for March, and test new features with a random half.",
      ],
      [
        "The curve flattens at 30% after month 2. Why is that good news?",
        [
          [
            "Those who are left really like it",
            "really like",
            "stay",
            "loyal",
            "keep coming",
            "core",
            "stop leaving",
            "remain*",
          ],
          [
            "Each new group adds lasting users",
            "adds",
            "last*",
            "build*",
            "grow*",
            "pile",
            "for good",
            "worth",
          ],
        ],
        "It means those who are left keep coming: the leaving stops. Every new group then adds a lasting 30%, so the company grows even without buying the same people again. A curve that falls to zero never does.",
      ],
      [
        "A user costs ₹30 and is worth ₹12 a month. What do you tell the founder?",
        [
          [
            "They need about 2.5 months to pay back",
            "2.5",
            "two and a half",
            "three months",
            "pay back",
            "break even",
            "30 / 12",
          ],
          [
            "Compare with the expected months, and with how sure that is",
            "expected months",
            "lifetime",
            "2.1",
            "2.2",
            "2.3",
            "2.4",
            "just",
            "barely",
            "below",
            "tail",
            "assum*",
          ],
        ],
        "A user must stay 2.5 months to pay back ₹30. The expected months are barely around that, and part of them is an assumption about the tail. So fix the leak in month 1 first, before buying more users.",
      ],
    ],
  }),
  brief({
    id: "sim-funnel-in-sql",
    role: "data_analyst",
    difficulty: "hard",
    minutes: 90,
    title: "The Funnel That Counted Backwards",
    company: "Ration Card Online",
    hook: "Write the SQL that shows where applicants give up, in the right order, within a week, without counting anyone twice.",
    skills: ["SQL", "window functions", "funnels", "data quality"],
    story: [
      "**Ration Card Online** lets families apply without standing in a queue. The report says 104% of those who started uploaded their documents. More than everyone.",
      "The query counted **events**, not people, and ignored the order. Somebody who uploaded last year and started again yesterday counted as a success. A page that loses 4 in 10 families looked perfect.",
      "You write the queries in `funnel.py`. They run on SQLite, and the numbers go to the minister on Monday.",
    ],
    goals: [
      "Each family counts once in each step.",
      "A step counts only if it came after the one before, in time.",
      "The slowest and weakest step stands out.",
    ],
    must: [
      "The table `events(user, step, at, device)` has steps `start`, `upload`, `verify`, `approve`, and `at` as `YYYY-MM-DD HH:MM`. Rows can be repeated and out of order.",
      "`FIRST_STEPS` is a SELECT that gives one row for each user who started: `user, device, start_at, upload_at, verify_at, approve_at`. `start_at` is their **first** start, and `device` the one used then. Each later time is the **earliest** event of that step at or after the time of the step before, and within 7 days of `start_at`. Otherwise it's NULL, and so are all steps after it.",
      "`funnel(db)` returns `[(step, families, share_of_start, share_of_previous)]` in order, shares rounded to 3 decimals, 0.0 when there's nothing to divide by.",
      "`by_device(db)` returns `[(device, started, approved, share)]`, most started first, then by name.",
      "`slowest(db)` returns `(step, hours)`: the step with the longest **median** waiting time after the step before, in hours, rounded to 1 decimal, or None without data. For ties, the earlier step.",
    ],
    theory: [
      h("A funnel follows people"),
      p(
        "Of 100 families who start, 70 upload, 60 are verified, 55 approved. For that to be true, each number must count **families**, and the steps must have happened in that order.",
      ),
      h("One step at a time, with CTEs"),
      py(
        "WITH s AS (SELECT user, MIN(at) AS start_at FROM events WHERE step = 'start' GROUP BY user)\nSELECT s.user, s.start_at,\n       (SELECT MIN(e.at) FROM events e\n         WHERE e.user = s.user AND e.step = 'upload' AND e.at >= s.start_at) AS upload_at\nFROM s",
        "Name a small result, then build the next on it",
      ),
      p(
        "`WITH` gives a small query a name. Do it for each step, and each one only has to look at the one before.",
      ),
      h("NULL does the right thing here"),
      p(
        "If `upload_at` is NULL, then `e.at >= NULL` is unknown, so no row matches and the next step is NULL as well. That's exactly what a funnel needs.",
      ),
      warn(
        "SQLite's `MIN(at)` with a bare column returns the row of the minimum, but other databases refuse that. To pick the device of the first start, use a window function: `ROW_NUMBER() OVER (PARTITION BY user ORDER BY at)`.",
      ),
    ],
    client: [
      [
        "What 104% did",
        "104, wrong, report, more than, hundred",
        "I read it out in a meeting. Somebody laughed. I'd like to never repeat that.",
      ],
      [
        "Why seven days",
        "seven, week, days, window, late",
        "If it takes longer than a week, they've already gone to the office in person. That isn't our success.",
      ],
      [
        "Who struggles",
        "who, struggle, phone, device, village, old",
        "Cheap phones, I believe. Photos of documents fail. But I believe many things. Show me.",
      ],
      [
        "Starting again",
        "again, twice, restart, repeat, start",
        "Many start, stop, and start again after dinner. That's one family, not two.",
      ],
    ],
    data: [
      [
        "data/events.csv",
        "Events of 13 families.",
        {
          user: "One family.",
          step: "What they did.",
          at: "When.",
          device: "phone, desktop or kiosk.",
        },
        [
          ["user", "step", "at", "device"],
          ["f1", "start", "2026-05-01 09:00", "phone"],
          ["f1", "upload", "2026-05-01 09:20", "phone"],
          ["f4", "upload", "2025-11-02 10:00", "desktop"],
          ["f4", "start", "2026-05-02 18:00", "phone"],
        ],
      ],
    ],
    look: ["`at` against the step before. Order is everything here."],
    ignore: ["The order of the rows in the file."],
    traps: [
      "f4 uploaded **before** starting.",
      "f6 was verified without an upload in between.",
      "Exactly 7 days still counts.",
    ],
    examples: [
      [
        "f4: upload in November, start in May",
        "started, and nothing after",
        "The upload belongs to another application.",
      ],
      [
        "start twice, upload once",
        "one family, first start",
        "Starting again after dinner doesn't make a second family.",
      ],
    ],
    bad: [
      "SELECT step, COUNT(*) FROM events GROUP BY step",
      "Short, quick and wrong in three ways: events instead of families, no order, no time limit. It's where 104% came from.",
    ],
    play: [
      [
        "Count events",
        "SELECT step, COUNT(*) … GROUP BY step",
        [
          ["start", "14", 0, 2],
          ["upload", "15 (107%)", 0, 2, true],
        ],
        "More uploads than starts. Somebody uploaded three times.",
      ],
      [
        "Count families",
        "COUNT(DISTINCT user)",
        [
          ["start", "12", 0, 2],
          ["upload", "11 (92%)", 0, 2, true],
        ],
        "Below 100%, so it looks right. It still counts last year's upload.",
      ],
      [
        "Count families in order, within a week",
        "Each step after the one before",
        [
          ["start", "12", 0, 3],
          ["upload", "9 (75%)", 0, 3],
        ],
        "One family in four stops at the upload page. Now it's visible.",
      ],
    ],
    needs: [
      ["Families applying", ["user"], "", "The people behind the rows."],
      ["The events table", ["data"], "", "Repeats and all."],
      ["Steps in order", ["app", "check"], "order, after, step", "Each after the one before."],
      ["The seven-day limit", ["check"], "7, seven, week", "Agreed with the client."],
      ["The report", ["human", "app"], "report, minister", "Where it goes."],
    ],
    board: [
      [
        "user:Families",
        "data:Events table",
        "app:Steps in order, one row a family",
        "check:Within 7 days of the start",
        "human:Monday's report",
      ],
    ],
    files: {
      "main.py": `
"""Loads the events and prints the report. Press Run."""
import csv
import sqlite3

from funnel import FIRST_STEPS, by_device, funnel, slowest


def load(rows):
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE events (user TEXT, step TEXT, at TEXT, device TEXT)")
    db.executemany("INSERT INTO events VALUES (?, ?, ?, ?)", rows)
    return db


with open("data/events.csv", encoding="utf-8") as handle:
    ROWS = [tuple(row) for row in list(csv.reader(handle))[1:]]
DB = load(ROWS)

if __name__ == "__main__":
    for row in funnel(DB):
        print("  ", row)
    print("by device:", by_device(DB))
    print("slowest step:", slowest(DB))
`,
      "funnel.py": `
"""The queries behind Monday's report. They run on SQLite."""
from statistics import median

STEPS = ("start", "upload", "verify", "approve")

# Your turn: one row for each family that started, with the time of each step in order.
FIRST_STEPS = """
SELECT user, device, at AS start_at, NULL AS upload_at, NULL AS verify_at, NULL AS approve_at
FROM events WHERE step = 'start'
"""


def funnel(db):
    return []


def by_device(db):
    return []


def slowest(db):
    return None
`,
      "data/events.csv": `
user,step,at,device
f1,start,2026-05-01 09:00,phone
f1,upload,2026-05-01 09:20,phone
f1,upload,2026-05-01 09:25,phone
f1,upload,2026-05-01 09:31,phone
f1,verify,2026-05-02 09:20,phone
f1,approve,2026-05-03 11:00,phone
f2,start,2026-05-01 10:00,desktop
f2,upload,2026-05-01 10:10,desktop
f2,verify,2026-05-03 10:10,desktop
f2,approve,2026-05-04 10:00,desktop
f3,start,2026-05-01 20:00,phone
f3,start,2026-05-01 22:00,desktop
f3,upload,2026-05-01 22:30,desktop
f3,verify,2026-05-04 09:00,desktop
f4,upload,2025-11-02 10:00,desktop
f4,start,2026-05-02 18:00,phone
f5,start,2026-05-02 08:00,phone
f5,upload,2026-05-12 08:00,phone
f6,start,2026-05-02 09:00,kiosk
f6,verify,2026-05-02 09:30,kiosk
f6,upload,2026-05-02 10:00,kiosk
f7,start,2026-05-02 11:00,phone
f7,upload,2026-05-02 11:05,phone
f8,start,2026-05-02 12:00,desktop
f8,upload,2026-05-02 12:15,desktop
f8,verify,2026-05-05 12:15,desktop
f8,approve,2026-05-06 12:00,desktop
f9,start,2026-05-03 09:00,phone
f9,upload,2026-05-03 09:30,phone
f9,verify,2026-05-06 09:30,phone
f9,approve,2026-05-10 09:00,phone
f10,start,2026-05-03 10:00,phone
f11,start,2026-05-03 11:00,kiosk
f11,start,2026-05-03 11:00,kiosk
f11,upload,2026-05-03 11:20,kiosk
f11,verify,2026-05-04 11:20,kiosk
f12,start,2026-05-03 12:00,phone
f12,upload,2026-05-03 12:45,phone
f13,upload,2026-05-03 12:45,phone
`,
    },
    solution: {
      "funnel.py": `
"""The queries behind Monday's report. They run on SQLite."""
from statistics import median

STEPS = ("start", "upload", "verify", "approve")

FIRST_STEPS = """
WITH started AS (
    SELECT user, device, at AS start_at
    FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY user ORDER BY at, device) AS place
          FROM events WHERE step = 'start')
    WHERE place = 1
),
uploaded AS (
    SELECT s.*, (SELECT MIN(e.at) FROM events e
                 WHERE e.user = s.user AND e.step = 'upload' AND e.at >= s.start_at
                   AND julianday(e.at) <= julianday(s.start_at) + 7.0001) AS upload_at
    FROM started s
),
verified AS (
    SELECT u.*, (SELECT MIN(e.at) FROM events e
                 WHERE e.user = u.user AND e.step = 'verify' AND e.at >= u.upload_at
                   AND julianday(e.at) <= julianday(u.start_at) + 7.0001) AS verify_at
    FROM uploaded u
)
SELECT v.user, v.device, v.start_at, v.upload_at, v.verify_at,
       (SELECT MIN(e.at) FROM events e
        WHERE e.user = v.user AND e.step = 'approve' AND e.at >= v.verify_at
          AND julianday(e.at) <= julianday(v.start_at) + 7.0001) AS approve_at
FROM verified v
"""


def _share(part, whole):
    return round(part / whole, 3) if whole else 0.0


def funnel(db):
    # COUNT(column) skips NULL, so it counts the families that got that far.
    counts = db.execute(
        f"SELECT COUNT(start_at), COUNT(upload_at), COUNT(verify_at), COUNT(approve_at) FROM ({FIRST_STEPS})"
    ).fetchone()
    return [
        (step, n, _share(n, counts[0]), _share(n, counts[max(0, i - 1)]))
        for i, (step, n) in enumerate(zip(STEPS, counts))
    ]


def by_device(db):
    rows = db.execute(
        f"""SELECT device, COUNT(*) AS started, COUNT(approve_at) FROM ({FIRST_STEPS})
            GROUP BY device ORDER BY started DESC, device"""
    )
    return [(device, started, approved, _share(approved, started)) for device, started, approved in rows]


def slowest(db):
    worst = None
    for before, step in zip(STEPS, STEPS[1:]):
        waits = [row[0] for row in db.execute(
            f"""SELECT (julianday({step}_at) - julianday({before}_at)) * 24
                FROM ({FIRST_STEPS}) WHERE {step}_at IS NOT NULL"""
        )]
        if waits:
            hours = round(median(waits), 1)
            if worst is None or hours > worst[1]:
                worst = (step, hours)
    return worst
`,
    },
    visible: [
      [
        "Families, in order, within a week",
        `
expect_equal([(step, n) for step, n, _, _ in funnel(DB)], [("start", 12), ("upload", 9), ("verify", 6), ("approve", 4)])
`,
      ],
      [
        "The first start decides, and there's one row a family",
        `
rows = {r[0]: r for r in DB.execute(FIRST_STEPS)}
expect_equal(len(rows), 12)
expect_equal(rows["f3"][1:4], ("phone", "2026-05-01 20:00", "2026-05-01 22:30"))
`,
      ],
      [
        "Last year's upload doesn't count",
        `
rows = {r[0]: r for r in DB.execute(FIRST_STEPS)}
expect_equal(rows["f4"][3], None)
`,
      ],
    ],
    hidden: [
      [
        "Shares of the start and of the step before",
        `
expect_equal(funnel(DB)[2], ("verify", 6, 0.5, 0.667))
expect_equal(funnel(load([])), [(s, 0, 0.0, 0.0) for s in ("start", "upload", "verify", "approve")])
`,
      ],
      [
        "A missing step ends the journey, whatever comes later",
        `
db = load([("a", "start", "2026-01-01 08:00", "phone"), ("a", "verify", "2026-01-01 09:00", "phone"), ("a", "approve", "2026-01-01 10:00", "phone")])
expect_equal([n for _, n, _, _ in funnel(db)], [1, 0, 0, 0])
`,
      ],
      [
        "A step too early is skipped for a later one",
        `
db = load([("a", "start", "2026-01-01 08:00", "p"), ("a", "verify", "2026-01-01 08:30", "p"), ("a", "upload", "2026-01-01 09:00", "p"), ("a", "verify", "2026-01-02 09:00", "p")])
expect_equal(db.execute(FIRST_STEPS).fetchone()[3:5], ("2026-01-01 09:00", "2026-01-02 09:00"))
`,
      ],
      [
        "Exactly seven days counts, a minute more doesn't",
        `
for at, n in (("2026-01-08 08:00", 1), ("2026-01-08 08:01", 0)):
    db = load([("a", "start", "2026-01-01 08:00", "p"), ("a", "upload", at, "p")])
    expect_equal(funnel(db)[1][1], n, at)
`,
      ],
      [
        "Devices, by how many started",
        `
expect_equal(by_device(DB), [("phone", 8, 2, 0.25), ("desktop", 2, 2, 1.0), ("kiosk", 2, 0, 0.0)])
`,
      ],
      [
        "The slowest step by the median wait",
        `
expect_equal(slowest(DB), ("verify", 53.2))
expect_equal(slowest(load([])), None)
db = load([("a", "start", "2026-01-01 08:00", "p"), ("a", "upload", "2026-01-01 10:30", "p"), ("a", "verify", "2026-01-01 11:00", "p")])
expect_equal(slowest(db), ("upload", 2.5))
`,
      ],
    ],
    hints: [
      "Build it with `WITH`: first `started` with `ROW_NUMBER()`, then add one column for each step with a small subquery.",
      "`julianday(at)` turns a time into a number of days, so seven days is `+ 7`. Allow a hair more for rounding.",
      "`COUNT(upload_at)` counts only rows where it isn't NULL. That's your funnel.",
    ],
    mistakes: [
      "Counting events instead of families.",
      "Taking the first upload ever instead of the first after the start.",
      "Comparing with `datetime(…, '+7 days')`, whose text has seconds and so sorts differently from the table's.",
      "Measuring the average wait, which one forgotten application can triple.",
    ],
    ask: [
      [
        "row_number, first, device",
        "`ROW_NUMBER() OVER (PARTITION BY user ORDER BY at)` numbers each family's starts. Keep number 1.",
      ],
      [
        "order, after, earliest, min",
        "For each step: `MIN(at)` of that step where `at >=` the time of the step before.",
      ],
      [
        "null, missing",
        "Comparing with NULL matches nothing, so once a step is missing, the rest are missing too.",
      ],
      [
        "seven, days, julianday",
        "`julianday(e.at) <= julianday(start_at) + 7`, with a hair of tolerance.",
      ],
      [
        "median, slowest, hours",
        "The difference of two juliandays times 24 is hours. Fetch them and use Python's median.",
      ],
    ],
    plan: [
      "Find each family's first start and its device.",
      "Add upload, verify and approve one at a time, each after the last.",
      "Put the seven-day limit on every step.",
      "Count non-NULL times for the funnel.",
      "Group by device, then find the longest median wait.",
    ],
    changes: [
      {
        title: "Count the funnel",
        within: "funnel",
        replaces: ["return []"],
        code: `
    counts = [db.execute("SELECT COUNT(DISTINCT user) FROM events WHERE step = ?", (step,)).fetchone()[0] for step in STEPS]
    return [(step, n, round(n / counts[0], 3), round(n / counts[max(0, i - 1)], 3)) for i, (step, n) in enumerate(zip(STEPS, counts))]
`,
        note: "Counts different families at each step.",
        flaw: "It counts families, which is better, but ignores the order and the seven days. Last year's upload still counts, and an empty table divides by zero.",
      },
      {
        title: "Group by device",
        within: "by_device",
        replaces: ["return []"],
        code: `
    rows = db.execute(
        f"""SELECT device, COUNT(*) AS started, COUNT(approve_at) FROM ({FIRST_STEPS})
            GROUP BY device ORDER BY started DESC, device"""
    )
    return [(device, started, approved, round(approved / started, 3)) for device, started, approved in rows]
`,
        note: "Uses the one-row-a-family query, so a family counts once.",
      },
    ],
    defend: [
      [
        "Phones finish 25% of the time and desktops 100%. Is the phone page broken?",
        [
          [
            "Too few families to be sure",
            "too few",
            "small",
            "only two",
            "2 desktop*",
            "eight",
            "not enough",
            "few families",
          ],
          [
            "People on phones may differ in other ways",
            "different people",
            "other ways",
            "poorer",
            "network",
            "older",
            "who use*",
            "not the page",
          ],
          [
            "Look at which step loses them",
            "which step",
            "upload",
            "photo*",
            "step by step",
            "watch",
          ],
        ],
        "Not proven: there are only two desktop families. People on phones may also have a weaker network or less help. I'd look at which step loses them: if it's the upload, I'd watch five people try to photograph a document.",
      ],
      [
        "Why the median wait and not the average?",
        [
          [
            "A few forgotten applications pull the average",
            "few",
            "forgotten",
            "outlier*",
            "pull*",
            "extreme",
            "one",
            "skew*",
          ],
          [
            "The median is a typical family",
            "typical",
            "half",
            "middle",
            "most families",
            "normal",
          ],
        ],
        "One application forgotten for six days would pull the average far up. The median is the wait of a typical family: half waited less, half waited longer.",
      ],
      [
        "This query runs on 13 families. What changes with 20 million events?",
        [
          ["An index on user, step and time", "index", "indexes", "indices"],
          [
            "Window functions in one pass, or a prepared table",
            "one pass",
            "window",
            "prepared",
            "daily",
            "materiali*",
            "summary table",
            "partition",
            "every night",
            "incremental",
          ],
        ],
        "The small subqueries look up each family several times, so I'd add an index on user, step and time. For daily reports I'd build the one-row-a-family table every night and only add new events.",
      ],
    ],
  }),
];
