import { formula, h, list, p, py, tip, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the MLOps and LLMOps Engineer path: watching, releasing and rolling back. */
export const mlopsRounds: BuiltRound[] = [
  brief({
    id: "sim-drift-alarm",
    role: "mlops_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "The Alarm That Cried Wolf",
    company: "Doodh Daily",
    hook: "A demand model gets worse without a single error. Build an alarm that rings when it should and stays quiet when it shouldn't.",
    skills: ["data drift", "PSI", "alerting", "monitoring"],
    story: [
      "**Doodh Daily** delivers milk to 80,000 homes. A model guesses tomorrow's demand. In May it slowly went wrong, because schools had closed, and 9,000 litres were poured away before anyone noticed.",
      "Someone added an alarm on every feature. It rang 40 times in a week, mostly for tiny samples and one-day blips. By Thursday the team had muted it.",
      "You write `drift.py`: a fair measure of change, a rule for when to ring, and a message that tells the person on call what to look at.",
    ],
    goals: [
      "Real change is noticed within days.",
      "The alarm is quiet enough that people still trust it.",
      "The message says what changed and which way.",
    ],
    must: [
      '`edges(reference, bins=5)` returns the inner cut points that split the reference values into equal shares, using `statistics.quantiles` with `method="inclusive"`, without repeats.',
      "`shares(values, cuts)` returns the share of values in each of the `len(cuts) + 1` bins. A value equal to a cut goes into the **lower** bin.",
      "`psi(reference, current, bins=5)` adds up `(now − then) × ln(now / then)` over the bins, with shares below 0.001 raised to 0.001.",
      '`status(score)` is `"steady"` below 0.1, `"look"` from 0.1 up to 0.25, and `"act"` from 0.25.',
      '`alarm(history, days=3)` is True only when the last `days` entries are all `"act"`.',
      '`report(reference, today, min_rows=100)` compares every feature of the reference. It returns `{feature: {"psi", "status", "moved"}}`. `moved` is `"up"`, `"down"` or `"flat"` by the medians. With fewer than `min_rows` values today, `psi` is None and the status is `"too_few"`.',
    ],
    theory: [
      h("Quiet failure"),
      p(
        "When code breaks, it shouts. When the **world** changes, a model keeps answering, only worse. This is drift, and you find it by comparing today's inputs with those the model learned from.",
      ),
      h("PSI, the population stability index"),
      p(
        "Cut the old values into five groups of equal size. Put today's values into the same five groups. If nothing changed, each still holds about 20%.",
      ),
      formula("PSI = Σ (now − then) × ln(now / then)"),
      list([
        "Below 0.1: steady.",
        "0.1 to 0.25: look when you have time.",
        "0.25 and above: something real.",
      ]),
      h("Alarms are for people"),
      p(
        "An alarm that rings for nothing gets muted, and then it's worse than none. Ask for enough rows, and for the change to last a few days.",
      ),
    ],
    client: [
      [
        "What went wrong in May",
        "may, school, wrong, happened, waste, poured",
        "Schools closed and families travelled. Demand fell for three weeks and nobody looked.",
      ],
      [
        "Why the alarm was muted",
        "mute, forty, too many, quiet, trust, noise",
        "It rang on Sunday for a village with 12 orders. Then again on Monday. Who can work like that?",
      ],
      [
        "What the person on call needs",
        "on call, person, message, need, night",
        "Which number moved, and up or down. At 2 a.m. nobody wants to open a notebook.",
      ],
      [
        "How fast you must know",
        "fast, days, soon, delay, late",
        "Three days is fine. One strange day is normal here: festivals, rain, a strike.",
      ],
    ],
    data: [
      [
        "data/reference.json",
        "120 homes from the training month.",
        { litres: "Milk ordered per day.", days_ordered: "Days with an order that month." },
        [
          ["feature", "typical", "range"],
          ["litres", "1.5", "0.5 to 3.0"],
          ["days_ordered", "26", "15 to 30"],
        ],
      ],
      [
        "data/may.json",
        "120 homes from the second week of May.",
        { litres: "The same feature, now.", days_ordered: "Now." },
        [
          ["feature", "typical", "range"],
          ["litres", "1.5", "0.5 to 3.0"],
          ["days_ordered", "14", "4 to 24"],
        ],
      ],
    ],
    look: ["`days_ordered`: people didn't drink less, they were away."],
    ignore: ["The order of the homes."],
    traps: [
      "An empty bin makes `ln(0)`, which is why shares have a floor.",
      "Values that repeat a lot can give the same cut point twice.",
    ],
    examples: [
      [
        "litres, May against the reference",
        "psi about 0.0, steady, flat",
        "The amount per order hardly moved.",
      ],
      [
        "days_ordered, May against the reference",
        "psi far above 0.25, act, down",
        "This is the one that poured 9,000 litres away.",
      ],
    ],
    bad: [
      "if abs(mean_now - mean_then) > 1: ring()",
      "“1” means something different for litres and for days, and two very different shapes can share a mean.",
    ],
    play: [
      [
        "Compare averages",
        "Ring when the mean moves by more than 1",
        [
          ["litres", "0.02, quiet", 0, 1],
          ["Village with 12 homes", "1.4, RING", 0, 1, true],
        ],
        "Twelve homes can average anything. The alarm rang for luck.",
      ],
      [
        "PSI, every day",
        "Ring when PSI is 0.25 or more",
        [
          ["Festival Sunday", "0.31, RING", 0, 1, true],
          ["Monday", "0.04, quiet", 0, 1],
        ],
        "A real change that lasted one day. Nobody needed to wake up.",
      ],
      [
        "PSI, three days running",
        "Ring when it lasts",
        [
          ["12 May", "0.9", 0, 1],
          ["13 May", "1.1", 0, 1],
          ["14 May", "1.2, RING", 0, 1],
        ],
        "Two days later than possible, and people still trust it.",
      ],
    ],
    needs: [
      ["The training data to compare with", ["data"], "", "Change is measured against something."],
      ["The live model", ["model"], "", "What you're protecting."],
      [
        "A measure of change",
        ["app", "check"],
        "psi, drift, compare",
        "One number for each feature.",
      ],
      ["A rule for when to ring", ["check"], "3 days, days, rows, ring", "Not for every wobble."],
      ["A person on call", ["human"], "", "Somebody has to act."],
    ],
    board: [
      [
        "data:Training month",
        "app:PSI for each feature",
        "check:3 days and 100 rows",
        "human:Person on call",
      ],
      ["data:Today's orders", "model:Demand model"],
    ],
    arrows: [["Today's orders", "PSI for each feature"]],
    files: {
      "main.py": `
"""Compares May with the training month. Press Run."""
import json

from drift import alarm, edges, psi, report, shares, status


def load(name):
    with open(f"data/{name}.json", encoding="utf-8") as handle:
        return json.load(handle)


REFERENCE, MAY = load("reference"), load("may")
for feature, row in report(REFERENCE, MAY).items():
    print(feature, row)
print("ring?", alarm(["look", "act", "act", "act"]))
`,
      "drift.py": `
"""Notices when the world has moved away from the training data."""
import math
from statistics import median, quantiles

FLOOR = 0.001


def edges(reference, bins=5):
    # Your turn: inner cut points, equal shares, no repeats.
    return []


def shares(values, cuts):
    return [1.0]


def psi(reference, current, bins=5):
    return 0.0


def status(score):
    return "steady"


def alarm(history, days=3):
    return False


def report(reference, today, min_rows=100):
    return {}
`,
      "data/reference.json": JSON.stringify({
        litres: Array.from({ length: 120 }, (_, i) => 0.5 + ((i * 7) % 11) * 0.25),
        days_ordered: Array.from({ length: 120 }, (_, i) => 15 + ((i * 5) % 16)),
      }),
      "data/may.json": JSON.stringify({
        litres: Array.from({ length: 120 }, (_, i) => 0.5 + ((i * 3) % 11) * 0.25),
        days_ordered: Array.from({ length: 120 }, (_, i) => 4 + ((i * 7) % 21)),
      }),
    },
    solution: {
      "drift.py": `
"""Notices when the world has moved away from the training data."""
import math
from bisect import bisect_left
from statistics import median, quantiles

FLOOR = 0.001


def edges(reference, bins=5):
    if len(reference) < 2:
        return []
    return sorted(set(quantiles(reference, n=bins, method="inclusive")))


def shares(values, cuts):
    counts = [0] * (len(cuts) + 1)
    for value in values:
        counts[bisect_left(cuts, value)] += 1  # a value on a cut goes to the lower bin
    return [count / len(values) for count in counts] if values else counts


def psi(reference, current, bins=5):
    cuts = edges(reference, bins)
    total = 0.0
    for then, now in zip(shares(reference, cuts), shares(current, cuts)):
        then, now = max(then, FLOOR), max(now, FLOOR)
        total += (now - then) * math.log(now / then)
    return total


def status(score):
    return "steady" if score < 0.1 else "look" if score < 0.25 else "act"


def alarm(history, days=3):
    recent = history[-days:]
    return len(recent) == days and all(entry == "act" for entry in recent)


def report(reference, today, min_rows=100):
    out = {}
    for feature, then in reference.items():
        now = today.get(feature, [])
        if len(now) < min_rows:
            moved = "flat" if not now else _moved(then, now)
            out[feature] = {"psi": None, "status": "too_few", "moved": moved}
            continue
        score = psi(then, now)
        out[feature] = {"psi": score, "status": status(score), "moved": _moved(then, now)}
    return out


def _moved(then, now):
    before, after = median(then), median(now)
    return "up" if after > before else "down" if after < before else "flat"
`,
    },
    visible: [
      [
        "Equal shares of the reference",
        `
cuts = edges(list(range(1, 101)))
expect_equal(len(cuts), 4)
expect_close(shares(list(range(1, 101)), cuts), [0.2] * 5)
`,
      ],
      [
        "No change gives 0, and May's absence is caught",
        `
expect_close(psi(REFERENCE["litres"], REFERENCE["litres"]), 0.0)
out = report(REFERENCE, MAY)["days_ordered"]
expect_equal((out["status"], out["moved"]), ("act", "down"))
`,
      ],
      [
        "It rings only when it lasts",
        `
expect_equal([alarm(["act", "act", "act"]), alarm(["act", "look", "act", "act"]), alarm(["act", "act"])], [True, False, False])
`,
      ],
    ],
    hidden: [
      [
        "The limits belong to the higher level",
        `
expect_equal([status(0.0999), status(0.1), status(0.2499), status(0.25)], ["steady", "look", "look", "act"])
`,
      ],
      [
        "An empty bin doesn't break the sum",
        `
score = psi(list(range(100)), [5] * 200)
check(score == score and 0.25 < score < 50, "a finite, large number", None, score)
`,
      ],
      [
        "A value on a cut goes to the lower bin",
        `
expect_equal(shares([1, 2, 3, 4], [2, 3]), [0.5, 0.25, 0.25])
`,
      ],
      [
        "Repeated values don't make repeated cuts",
        `
expect_equal(edges([1, 1, 1, 1, 1, 9]), sorted(set(edges([1, 1, 1, 1, 1, 9]))))
expect_close(psi([1] * 50, [1] * 50), 0.0)
`,
      ],
      [
        "Too few rows never raise an alarm, and a missing feature is reported",
        `
out = report(REFERENCE, {"litres": [99.0] * 12})
expect_equal((out["litres"]["status"], out["litres"]["psi"], out["days_ordered"]["status"]), ("too_few", None, "too_few"))
`,
      ],
      [
        "days can be changed, and an empty history is quiet",
        `
expect_equal([alarm(["act"], days=1), alarm([], days=3)], [True, False])
`,
      ],
    ],
    hints: [
      '`quantiles(data, n=5, method="inclusive")` gives four cut points. A set removes repeats.',
      "`bisect_left(cuts, value)` gives the bin's number and puts a value on a cut into the lower bin.",
      "`history[-days:]` may be shorter than `days`. Check its length before you ring.",
    ],
    mistakes: [
      "Making new bins from today's data, so both sides always look even.",
      "Ringing when the history is shorter than the days asked for.",
      "Letting a zero share reach the logarithm.",
    ],
    ask: [
      [
        "quantiles, edges, cut",
        "`statistics.quantiles` returns the inner points only. Remove repeats and sort.",
      ],
      [
        "share, bin, bisect",
        "Find each value's bin with `bisect_left`, count, and divide by how many values there are.",
      ],
      [
        "psi, log, floor, zero",
        "Raise both shares to at least 0.001 before dividing or taking the logarithm.",
      ],
      [
        "alarm, days, history",
        "Take the last `days` entries. All of them must be “act”, and there must be enough.",
      ],
      [
        "report, few, min",
        "Check the number of rows first. With too few, don't compute a score at all.",
      ],
    ],
    plan: [
      "Cut the reference into equal shares.",
      "Count shares with those same cuts, for both months.",
      "Add up the PSI with a floor under each share.",
      "Turn scores into words, and words into an alarm that waits.",
      "Report each feature with its direction, and refuse tiny samples.",
    ],
    changes: [
      {
        title: "Measure the change",
        within: "psi",
        replaces: ["return 0.0"],
        code: `
    cuts = edges(reference, bins)
    now_cuts = edges(current, bins)
    total = 0.0
    for then, now in zip(shares(reference, cuts), shares(current, now_cuts)):
        then, now = max(then, FLOOR), max(now, FLOOR)
        total += (now - then) * math.log(now / then)
    return total
`,
        note: "Adds up the PSI over the bins.",
        flaw: "It cuts today's data at today's own cut points, so both sides always have equal shares and the score is always about 0. The alarm would never ring.",
      },
      {
        title: "Ring only when it lasts",
        within: "alarm",
        replaces: ["return False"],
        code: `
    recent = history[-days:]
    return len(recent) == days and all(entry == "act" for entry in recent)
`,
        note: "Needs enough days, all of them at “act”.",
      },
    ],
    defend: [
      [
        "Why wait three days? Isn't that three days of bad guesses?",
        [
          [
            "One odd day is normal",
            "one day",
            "odd day",
            "festival*",
            "rain",
            "normal",
            "blip*",
            "noise",
          ],
          [
            "False alarms get muted, which costs more",
            "mute*",
            "ignore*",
            "false alarm*",
            "trust",
            "stop listening",
            "tired",
          ],
        ],
        "One odd day is normal here: a festival or rain. If we ring for each, people mute the alarm, as they did before, and then nobody hears the real one. Three days is a small price for being believed.",
      ],
      [
        "PSI is 0.02 for every feature, but the model's errors doubled. How is that possible?",
        [
          [
            "The meaning changed, not the inputs (concept drift)",
            "concept",
            "meaning",
            "relationship",
            "same inputs",
            "behav*",
            "react*",
          ],
          [
            "Watch real results as well",
            "real result*",
            "errors",
            "labels",
            "outcome*",
            "actual",
            "accuracy",
          ],
        ],
        "The inputs look the same, but what they lead to has changed: the same family now buys from a new shop. That's concept drift, and PSI can't see it, so we must also track the errors against actual orders.",
      ],
      [
        "The alarm rings. What are your first three steps?",
        [
          [
            "Check the data isn't simply broken",
            "broken",
            "pipeline",
            "sensor",
            "units",
            "missing",
            "bug",
            "data is right",
            "source",
          ],
          [
            "Find out what changed in the world",
            "what changed",
            "why",
            "world",
            "ask",
            "school",
            "season",
            "holiday*",
          ],
          [
            "Then retrain, adjust or wait",
            "retrain*",
            "adjust*",
            "fall back",
            "wait",
            "baseline",
            "roll back",
          ],
        ],
        "First I'd check that the data isn't broken, for example a changed unit. Then I'd ask what changed in the world: holidays, prices. Only then would I retrain on recent weeks, or fall back to last week's demand until it settles.",
      ],
    ],
  }),
  brief({
    id: "sim-canary-pilot",
    role: "mlops_engineer",
    difficulty: "medium",
    minutes: 75,
    title: "Release It to One Percent",
    company: "Rozgar Reels",
    hook: "Write the pilot that raises a new model from 1% to 100% of users, and pulls it back before anyone important notices.",
    skills: ["canary release", "rollback", "stable splitting", "guardrails"],
    story: [
      "**Rozgar Reels** shows short videos about jobs to 6 million people. A new ranking model went to everyone at once on a Friday. It crashed on old phones, and 40,000 people uninstalled the app that weekend.",
      "Now every release must be gradual. But people do it by hand, at different speeds, and once somebody moved to 100% with 11 users in the sample.",
      "You write `pilot.py`: who sees the new model, when to go on, when to wait and when to go back.",
    ],
    goals: [
      "A bad model is stopped at a few percent.",
      "The same person always sees the same version during a release.",
      "Every decision can be explained the next morning.",
    ],
    must: [
      "`bucket(user_id, salt)` gives a whole number from 0 to 9999, always the same for the same pair, spread evenly. Use SHA-256, not Python's `hash`.",
      "`in_canary(user_id, salt, share)` is True for about `share` of users (0 to 1). Raising the share **never** removes someone who was in.",
      '`judge(old, new, rules)` compares two dictionaries of `{"requests", "errors", "p95_ms"}` and returns `(decision, reason)`. The decision is `"wait"` when the new one has fewer than `rules["min_requests"]`, `"back"` when a limit is broken, or `"go"`.',
      "Limits: the new error rate may be at most the old one plus `max_extra_errors`, and the new `p95_ms` at most `max_slowdown` times the old. If a limit is broken so badly that there are more than `stop_errors` errors, go back **even with too few requests**.",
      '`Release(stages)` starts at the first stage. `.step(decision)` moves it: `go` to the next stage (or `"done"` after the last), `wait` stays, `back` sets the share to 0 and the state to `"rolled_back"`, for good. It keeps `.log`, a list of `(share, decision)`.',
    ],
    theory: [
      h("Why not a random number?"),
      p(
        "If each request flips a coin, one person sees both versions, and their app seems to change its mind. Turn the **user's id** into a number instead: the same id always gives the same number. Everyone below 100 of 10,000 is the first 1%.",
      ),
      py(
        'int(hashlib.sha256(f"{salt}:{user_id}".encode()).hexdigest(), 16) % 10_000',
        "A new salt for each release, so it isn't always the same people who go first",
      ),
      warn(
        'Python\'s `hash("asha")` changes every time the program starts. Your 1% would be different people on every server.',
      ),
      h("Going, waiting and going back"),
      list([
        "**Too little data:** wait. Eleven good requests prove nothing.",
        "**Worse than the old one:** go back. Compare with the old model **now**, not with last month.",
        "**On fire:** go back at once, however little data there is.",
      ]),
    ],
    client: [
      [
        "What happened on Friday",
        "friday, happened, crash, uninstall, wrong",
        "Old phones crashed. Our tests used new ones. By Monday 40,000 people were gone.",
      ],
      [
        "How much worse is acceptable",
        "worse, acceptable, limit, errors, slow",
        "Half a percent more errors, at most. And not more than 20% slower: people swipe away.",
      ],
      [
        "Who should see it first",
        "first, who, users, staff, same people",
        "Real people, not only us. But not always the same ones: they get tired of being our testers.",
      ],
      [
        "After a rollback",
        "after, rollback, again, back, next",
        "Then it's finished. A new try needs a new release, with a fix.",
      ],
    ],
    data: [
      [
        "data/hours.json",
        "Three hours of numbers from a real release.",
        {
          requests: "Answered in that hour.",
          errors: "How many failed.",
          p95_ms: "95% of answers were faster than this.",
        },
        [
          ["hour", "old errors", "new errors", "new p95"],
          ["1", "40 of 10,000", "1 of 90", "180"],
          ["2", "41 of 10,000", "5 of 1,000", "190"],
          ["3", "39 of 10,000", "61 of 1,000", "210"],
        ],
      ],
    ],
    look: [
      "Error **rates**. The new model has far fewer requests, so its counts are always smaller.",
    ],
    ignore: ["The hour itself."],
    traps: [
      "61 errors look small beside 10,000 requests. They're 6% of the new model's.",
      "The old model can have 0 requests at night.",
    ],
    examples: [
      [
        "old 40/10000, new 5/1000, limit +0.5%",
        "go: 0.50% against 0.40%",
        "Worse, but inside the agreed limit.",
      ],
      [
        "new: 60 errors in 90 requests, stop_errors 25",
        "back, although there are too few requests",
        "Nobody waits for 500 requests when two in three fail.",
      ],
    ],
    bad: [
      'if new["errors"] > old["errors"]: roll_back()',
      "61 is less than 39? No: 61 of 1,000 against 39 of 10,000. Counts can't be compared when the groups differ in size.",
    ],
    play: [
      [
        "All at once",
        "Release to 100%",
        [
          ["Friday 18:00", "6,000,000 users", 0, 1],
          ["Friday 18:20", "crash rate 9% on old phones", 0, 1, true],
        ],
        "Everyone met the bug together.",
      ],
      [
        "By hand",
        "Raise it when it looks fine",
        [
          ["09:00", "1%, 11 requests, no errors", 0, 1],
          ["09:05", "“Looks good”, 100%", 0, 1, true],
        ],
        "Eleven requests can't show a problem that hits one phone in ten.",
      ],
      [
        "With the pilot",
        "1%, 5%, 25%, 100%, with rules",
        [
          ["Hour 1", "wait: 90 requests", 0, 1],
          ["Hour 2", "go to 5%", 0, 1],
          ["Hour 3", "back: 6.1% errors against 0.4%", 0, 1],
        ],
        "The bug met 60 people, not 6 million.",
      ],
    ],
    needs: [
      ["Users", ["user"], "", "Who is split."],
      ["A stable split", ["app"], "split, bucket, hash", "The same person, the same version."],
      ["The old and the new model", ["model"], "new", "Both run at once."],
      ["Rules to go, wait or go back", ["check"], "", "Agreed before the release."],
      ["The numbers they're judged on", ["data"], "", "Errors and speed for both."],
    ],
    board: [
      ["user:6 million people", "app:Split by hashed id", "model:Old model"],
      ["check:Go, wait or go back", "data:Errors and speed", "model:New model"],
    ],
    arrows: [
      ["Split by hashed id", "New model"],
      ["Go, wait or go back", "Split by hashed id"],
      ["Old model", "Errors and speed"],
    ],
    files: {
      "main.py": `
"""Replays a real release, hour by hour. Press Run."""
import json

from pilot import Release, bucket, in_canary, judge

RULES = {"min_requests": 500, "max_extra_errors": 0.005, "max_slowdown": 1.2, "stop_errors": 25}

if __name__ == "__main__":
    with open("data/hours.json", encoding="utf-8") as handle:
        hours = json.load(handle)
    release = Release([0.01, 0.05, 0.25, 1.0])
    for hour in hours:
        decision, reason = judge(hour["old"], hour["new"], RULES)
        release.step(decision)
        print(f"{decision}: {reason}. Now {release.share:.0%}, {release.state}")
`,
      "pilot.py": `
"""Takes a new model from a few users to everyone, or back to nobody."""
import hashlib

BUCKETS = 10_000


def bucket(user_id, salt):
    # Your turn: the same number every time, on every server.
    return 0


def in_canary(user_id, salt, share):
    return False


def judge(old, new, rules):
    return "go", "not checked"


class Release:
    def __init__(self, stages):
        self.stages = list(stages)
        self.share = self.stages[0]
        self.state = "running"
        self.log = []

    def step(self, decision):
        pass
`,
      "data/hours.json": `
[
  {"old": {"requests": 10000, "errors": 40, "p95_ms": 175}, "new": {"requests": 90, "errors": 1, "p95_ms": 180}},
  {"old": {"requests": 10000, "errors": 41, "p95_ms": 178}, "new": {"requests": 1000, "errors": 5, "p95_ms": 190}},
  {"old": {"requests": 10000, "errors": 39, "p95_ms": 176}, "new": {"requests": 1000, "errors": 61, "p95_ms": 210}}
]
`,
    },
    solution: {
      "pilot.py": `
"""Takes a new model from a few users to everyone, or back to nobody."""
import hashlib

BUCKETS = 10_000


def bucket(user_id, salt):
    digest = hashlib.sha256(f"{salt}:{user_id}".encode()).hexdigest()
    return int(digest, 16) % BUCKETS


def in_canary(user_id, salt, share):
    # Everyone below the line is in. Raising the line only ever adds people.
    return bucket(user_id, salt) < round(share * BUCKETS)


def _rate(stats):
    return stats["errors"] / stats["requests"] if stats["requests"] else 0.0


def judge(old, new, rules):
    before, after = _rate(old), _rate(new)
    broken = None
    if after > before + rules["max_extra_errors"]:
        broken = f"{after:.2%} errors against {before:.2%}"
    elif old["p95_ms"] and new["p95_ms"] > old["p95_ms"] * rules["max_slowdown"]:
        broken = f"p95 is {new['p95_ms']} ms against {old['p95_ms']} ms"
    if broken and new["errors"] > rules["stop_errors"]:
        return "back", broken
    if new["requests"] < rules["min_requests"]:
        return "wait", f"only {new['requests']} requests, {rules['min_requests']} needed"
    if broken:
        return "back", broken
    return "go", f"{after:.2%} errors against {before:.2%}, inside the limits"


class Release:
    def __init__(self, stages):
        self.stages = list(stages)
        self.share = self.stages[0]
        self.state = "running"
        self.log = []

    def step(self, decision):
        if self.state != "running":
            return  # a finished release never moves again
        self.log.append((self.share, decision))
        if decision == "back":
            self.share, self.state = 0, "rolled_back"
        elif decision == "go":
            place = self.stages.index(self.share)
            if place + 1 < len(self.stages):
                self.share = self.stages[place + 1]
            else:
                self.state = "done"
`,
    },
    visible: [
      [
        "The same person always lands in the same place",
        `
expect_equal(bucket("asha", "r1"), bucket("asha", "r1"))
check(len({bucket(f"u{i}", "r1") for i in range(500)}) > 450, "ids should spread out")
`,
      ],
      [
        "About the right share gets in",
        `
inside = sum(in_canary(f"user-{i}", "r1", 0.05) for i in range(20000)) / 20000
check(abs(inside - 0.05) < 0.01, "about 5%", 0.05, inside)
`,
      ],
      [
        "The three hours go as they should",
        `
def j(new, old=None):
    return judge(old or {"requests": 10000, "errors": 40, "p95_ms": 175}, new, RULES)[0]
expect_equal([j({"requests": 90, "errors": 1, "p95_ms": 180}), j({"requests": 1000, "errors": 5, "p95_ms": 190}), j({"requests": 1000, "errors": 61, "p95_ms": 200})], ["wait", "go", "back"])
`,
      ],
    ],
    hidden: [
      [
        "Raising the share never removes anybody",
        `
ids = [f"u{i}" for i in range(3000)]
small = {i for i in ids if in_canary(i, "x", 0.05)}
large = {i for i in ids if in_canary(i, "x", 0.25)}
check(small <= large, "people who were in must stay in")
expect_equal([in_canary("a", "x", 0), in_canary("a", "x", 1)], [False, True])
`,
      ],
      [
        "Another release starts with other people",
        `
ids = [f"u{i}" for i in range(4000)]
a = {i for i in ids if in_canary(i, "r1", 0.1)}; b = {i for i in ids if in_canary(i, "r2", 0.1)}
check(len(a & b) < len(a) * 0.3, "a new salt should pick new people")
`,
      ],
      [
        "Python's own hash isn't used",
        `
expect_equal(bucket("asha", "r1"), int(__import__("hashlib").sha256(b"r1:asha").hexdigest(), 16) % 10000)
`,
      ],
      [
        "On fire means back, even with few requests",
        `
old = {"requests": 10000, "errors": 40, "p95_ms": 175}
expect_equal(judge(old, {"requests": 90, "errors": 60, "p95_ms": 180}, RULES)[0], "back")
`,
      ],
      [
        "Slowness counts, and a quiet old model doesn't crash it",
        `
old = {"requests": 10000, "errors": 40, "p95_ms": 100}
expect_equal(judge(old, {"requests": 900, "errors": 3, "p95_ms": 121}, RULES)[0], "back")
expect_equal(judge(old, {"requests": 900, "errors": 3, "p95_ms": 120}, RULES)[0], "go")
expect_equal(judge({"requests": 0, "errors": 0, "p95_ms": 0}, {"requests": 900, "errors": 1, "p95_ms": 90}, RULES)[0], "go")
`,
      ],
      [
        "A release climbs, waits, finishes and never comes back from a rollback",
        `
r = Release([0.01, 1.0])
r.step("wait"); r.step("go"); expect_equal((r.share, r.state), (1.0, "running"))
r.step("go"); expect_equal((r.share, r.state), (1.0, "done"))
q = Release([0.01, 1.0]); q.step("back"); q.step("go")
expect_equal((q.share, q.state, q.log), (0, "rolled_back", [(0.01, "back")]))
`,
      ],
    ],
    hints: [
      "Hash the text `salt:user_id`, turn the hex digest into a number and take it modulo 10,000.",
      "Work out both error rates first. Decide whether a limit is broken, then think about the order: on fire, too few, broken, fine.",
      "A finished release ignores every further step.",
    ],
    mistakes: [
      "Comparing numbers of errors instead of rates.",
      "Using `hash()`, which differs between servers.",
      "Checking for too few requests first, so a burning release waits politely.",
    ],
    ask: [
      [
        "bucket, hash, sha, salt",
        '`hashlib.sha256(f"{salt}:{user_id}".encode()).hexdigest()` is the same everywhere. Turn it into an int with base 16.',
      ],
      [
        "share, canary, in",
        "Someone is in when their bucket is below `share * 10000`. That way a larger share keeps everyone.",
      ],
      [
        "judge, wait, back, order",
        "Check the emergency first, then too few requests, then the normal limits.",
      ],
      [
        "rate, errors, zero",
        "Rate is errors divided by requests, and 0 when there are no requests.",
      ],
      [
        "step, stage, release, done",
        "Find the current share in the stages and move one on. After the last stage, the state is done.",
      ],
    ],
    plan: [
      "Turn an id into a stable number with SHA-256.",
      "Let in everyone below the line.",
      "Compare error rates and speed with the old model.",
      "Order the decisions: on fire, too few, broken, fine.",
      "Move through the stages, and make a rollback final.",
    ],
    changes: [
      {
        title: "Give each person a number",
        within: "bucket",
        replaces: ["# Your turn: the same number every time, on every server.", "return 0"],
        code: `
    return hash(f"{salt}:{user_id}") % BUCKETS
`,
        note: "Turns the id and the salt into a number from 0 to 9999.",
        flaw: "Python's `hash` of a text is different each time the program starts, so each server puts the same person in a different group.",
      },
      {
        title: "Move through the stages",
        within: "step",
        replaces: ["pass"],
        code: `
        if self.state != "running":
            return
        self.log.append((self.share, decision))
        if decision == "back":
            self.share, self.state = 0, "rolled_back"
        elif decision == "go":
            place = self.stages.index(self.share)
            if place + 1 < len(self.stages):
                self.share = self.stages[place + 1]
            else:
                self.state = "done"
`,
        note: "Goes to the next stage, finishes, or rolls back for good.",
      },
    ],
    defend: [
      [
        "Why compare with the old model right now, and not with a fixed limit such as 1% errors?",
        [
          [
            "Conditions change for both at once",
            "both",
            "same conditions",
            "at the same time",
            "network",
            "traffic",
            "evening",
            "outage",
          ],
          [
            "Only the difference is the new model's fault",
            "difference",
            "fault",
            "caused by",
            "because of the new",
            "fair",
          ],
        ],
        "If the network is bad this evening, both models have more errors, and a fixed limit would blame the new one. Comparing them at the same time leaves only the difference, which is the new model's fault.",
      ],
      [
        "At 1% everything looks good. What could still go wrong at 100%?",
        [
          ["Load: far more traffic", "load", "traffic", "capacity", "memory", "slow*", "scale"],
          [
            "Rare users or phones not seen yet",
            "rare",
            "old phones",
            "not seen",
            "small group*",
            "other users",
            "different",
          ],
        ],
        "Load, first: servers that manage 1% may fall over at 100%. And 1% may hold few people with rare phones, so a problem for a small group shows only later. That's why there are stages in between.",
      ],
      [
        "The product manager wants to skip from 5% to 100% because of a launch event. What do you say?",
        [
          ["What the risk is, in numbers", "risk", "40,000", "million", "how many", "uninstall*"],
          [
            "An alternative",
            "25%",
            "shorter",
            "faster",
            "faster stage*",
            "switch",
            "instead",
            "smaller step*",
            "tomorrow",
            "keep the old",
          ],
        ],
        "I'd show the risk: a fault at 100% meets six million people, and last time 40,000 left. Then I'd offer an alternative: an hour at 25% with the rollback ready, so we can still reach everyone before the event.",
      ],
    ],
  }),
  brief({
    id: "sim-model-registry",
    role: "mlops_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "Which Model Is Live?",
    company: "Sehat Kosh",
    hook: "Six people train models, nobody knows which one is answering patients. Build the registry that knows, and can go back in one line.",
    skills: ["model registry", "quality gates", "lineage", "audit"],
    story: [
      "**Sehat Kosh** sorts health questions for rural clinics: urgent, soon, or routine. Models live in a shared folder: `final.pkl`, `final2.pkl`, `final_really.pkl`.",
      "In March someone copied the wrong file. For four days urgent questions from Marathi speakers were marked routine. When the clinics complained, nobody could say which model was running or what data it had learned from.",
      "You write `registry.py`: every model gets a number and a birth certificate, none goes live without passing the gate **for every language**, and going back takes one call.",
    ],
    goals: [
      "At any moment, one answer to “what's live?”.",
      "A model that's worse for a small group can't slip through on a good average.",
      "Every change of the live model has a name and a reason.",
    ],
    must: [
      '`register(name, metrics, data, code)` returns a version: 1, 2, 3… for each name. `metrics` maps each group to a score, and must hold `"all"`. `data` is a list of rows; the registry keeps only its **fingerprint**: the same rows in any order give the same one.',
      "Registering changes nothing about what's live. A saved version can never be changed, even through the dictionary that was passed in.",
      "`gate(name, version, min_gain=0.0, max_drop=0.02)` returns a list of reasons to refuse; empty means it may go live. Against the live version, `all` must gain at least `min_gain`, and no group may fall by more than `max_drop`. A group the live version has and the new one lacks is a reason too. With nothing live, only the presence of `all` matters.",
      "`promote(name, version, by, reason, force=False)` makes it live if the gate allows it, or raises `GateError` with the reasons. `force` skips the gate and is written into the log.",
      "`rollback(name, by, reason)` returns to the version that was live before, and can be repeated further back. With nothing to go back to, it raises `RegistryError`.",
      '`live(name)` is the version number or None. `log(name)` returns the changes in order: `{"action", "version", "by", "reason", "forced"}`.',
    ],
    theory: [
      h("A birth certificate for each model"),
      p(
        "When something goes wrong, you need four answers: which model, trained on what, with which code, and who put it there. If any of them lives in someone's head, it's gone when they're on leave.",
      ),
      h("Averages hide people"),
      p(
        "From 0.90 to 0.91 overall looks like progress. If 95% of questions are in Hindi, Marathi can fall from 0.88 to 0.60 and the average still rises. So the gate looks at **every group**.",
      ),
      h("A fingerprint"),
      py(
        'rows = sorted(json.dumps(row, sort_keys=True) for row in data)\nhashlib.sha256("\\n".join(rows).encode()).hexdigest()[:12]',
        "Same rows, same fingerprint, in any order",
      ),
      tip(
        "Going back needs a history, not one “previous” field. Two bad releases in a row happen.",
      ),
    ],
    client: [
      [
        "What happened in March",
        "march, happened, wrong, marathi, four days, mistake",
        "A copied file. Four days. One child with a high fever waited until evening. That can't happen again.",
      ],
      [
        "Small languages",
        "language, group, marathi, small, average",
        "Marathi and Gondi are small in numbers. They're also where the nearest doctor is furthest away.",
      ],
      [
        "Emergencies",
        "emergency, force, skip, urgent, night",
        "Sometimes you must act at night, and I accept that. But then it must be written down who did it and why.",
      ],
      [
        "The auditor",
        "audit, prove, record, log, law, who",
        "She asks two things: what was live on the 14th, and what was it trained on.",
      ],
    ],
    data: [
      [
        "data/runs.json",
        "Three trained models with their scores.",
        {
          metrics: "Accuracy for everyone and for each language.",
          code: "The commit it was trained with.",
        },
        [
          ["run", "all", "hindi", "marathi"],
          ["A", "0.90", "0.91", "0.88"],
          ["B", "0.91", "0.94", "0.60"],
          ["C", "0.92", "0.93", "0.89"],
        ],
      ],
    ],
    look: ["The columns for each language, not only `all`."],
    ignore: ["The file names in the old folder."],
    traps: [
      "Run B has a better average and is the model from March.",
      "A caller may change their dictionary after registering.",
      "0.90 − 0.02 isn't exactly 0.88 in floating point.",
    ],
    examples: [
      [
        "promote B after A",
        "GateError: marathi fell from 0.88 to 0.6",
        "The average went up, and the gate still says no.",
      ],
      [
        "promote A, C, then roll back twice",
        "A, then RegistryError",
        "Back to A works. There's nothing before A.",
      ],
    ],
    bad: [
      'shutil.copy("final_really.pkl", "live.pkl")',
      "One line, no check, no name, no way back. This is what happened in March.",
    ],
    play: [
      [
        "Look at the average",
        "Is `all` higher than before?",
        [
          ["B", "0.91 > 0.90, release", 0, 1, true],
          ["Marathi clinics", "28% more urgent cases missed", 0, 1, true],
        ],
        "The average went up because the largest group did.",
      ],
      [
        "Look at every group",
        "And no group may fall by more than 0.02",
        [
          ["B", "marathi 0.88 → 0.60, refused", 0, 1],
          ["C", "marathi 0.88 → 0.89, released", 0, 1],
        ],
        "One extra rule, and March doesn't happen.",
      ],
    ],
    needs: [
      ["Training runs", ["app", "data"], "train, run", "Where models come from."],
      ["The registry", ["memory", "data"], "registry", "Every version, for good."],
      ["A gate for every group", ["check"], "gate, group, language", "Averages hide people."],
      ["The live model", ["model"], "live", "Exactly one."],
      [
        "A log and a way back",
        ["memory", "check", "human"],
        "log, back, audit",
        "For the auditor, and for 2 a.m.",
      ],
    ],
    board: [
      [
        "app:Training runs",
        "memory:Registry of versions",
        "check:Gate for every language",
        "model:Live model",
      ],
      ["human:Auditor reads the log"],
    ],
    arrows: [
      ["Registry of versions", "Auditor reads the log"],
      ["Live model", "Registry of versions", "roll back"],
    ],
    files: {
      "main.py": `
"""Registers three models and tries to release them. Press Run."""
import json

from registry import GateError, Registry, RegistryError

with open("data/runs.json", encoding="utf-8") as handle:
    RUNS = json.load(handle)

if __name__ == "__main__":
    registry = Registry()
    for run in RUNS:
        version = registry.register("triage", run["metrics"], run["data"], run["code"])
        try:
            registry.promote("triage", version, by="meera", reason=f"run {run['run']}")
            print("version", version, "is live")
        except GateError as error:
            print("version", version, "refused:", error)
    registry.rollback("triage", by="arjun", reason="clinic complaint")
    print("live now:", registry.live("triage"))
    for entry in registry.log("triage"):
        print("  ", entry)
`,
      "registry.py": `
"""Knows every model, which one is live, and how to go back."""
import copy
import hashlib
import json


class RegistryError(Exception):
    """Something asked of the registry that it can't do."""


class GateError(RegistryError):
    """A model that may not go live. The message says why."""


def fingerprint(data):
    # Your turn: the same rows in any order give the same text.
    return ""


class Registry:
    def __init__(self):
        self._models = {}

    def register(self, name, metrics, data, code):
        return 1

    def gate(self, name, version, min_gain=0.0, max_drop=0.02):
        return []

    def promote(self, name, version, by, reason, force=False):
        pass

    def rollback(self, name, by, reason):
        pass

    def live(self, name):
        return None

    def log(self, name):
        return []
`,
      "data/runs.json": `
[
  {"run": "A", "code": "9f1c", "metrics": {"all": 0.90, "hindi": 0.91, "marathi": 0.88}, "data": [{"id": 1}, {"id": 2}]},
  {"run": "B", "code": "b771", "metrics": {"all": 0.91, "hindi": 0.94, "marathi": 0.60}, "data": [{"id": 2}, {"id": 1}]},
  {"run": "C", "code": "c020", "metrics": {"all": 0.92, "hindi": 0.93, "marathi": 0.89}, "data": [{"id": 1}, {"id": 2}, {"id": 3}]}
]
`,
    },
    solution: {
      "registry.py": `
"""Knows every model, which one is live, and how to go back."""
import copy
import hashlib
import json

EPSILON = 1e-9  # 0.90 - 0.02 isn't exactly 0.88


class RegistryError(Exception):
    """Something asked of the registry that it can't do."""


class GateError(RegistryError):
    """A model that may not go live. The message says why."""


def fingerprint(data):
    rows = sorted(json.dumps(row, sort_keys=True) for row in data)
    return hashlib.sha256("\\n".join(rows).encode()).hexdigest()[:12]


class Registry:
    def __init__(self):
        self._models = {}

    def _model(self, name):
        if name not in self._models:
            raise RegistryError(f"There's no model called {name}.")
        return self._models[name]

    def register(self, name, metrics, data, code):
        if "all" not in metrics:
            raise RegistryError("metrics need a score for 'all'.")
        model = self._models.setdefault(name, {"versions": [], "stack": [], "log": []})
        model["versions"].append({"metrics": copy.deepcopy(metrics), "data": fingerprint(data), "code": code})
        return len(model["versions"])

    def version(self, name, version):
        versions = self._model(name)["versions"]
        if not isinstance(version, int) or not 1 <= version <= len(versions):
            raise RegistryError(f"{name} has no version {version}.")
        return copy.deepcopy(versions[version - 1])

    def gate(self, name, version, min_gain=0.0, max_drop=0.02):
        new = self.version(name, version)["metrics"]
        current = self.live(name)
        if current is None:
            return []
        old = self.version(name, current)["metrics"]
        reasons = []
        if new["all"] < old["all"] + min_gain - EPSILON:
            reasons.append(f"all is {new['all']}, and it needs {old['all'] + min_gain:g}")
        for group in old:
            if group == "all":
                continue
            if group not in new:
                reasons.append(f"{group} wasn't measured")
            elif new[group] < old[group] - max_drop - EPSILON:
                reasons.append(f"{group} fell from {old[group]} to {new[group]}")
        return reasons

    def _note(self, name, action, version, by, reason, forced=False):
        self._models[name]["log"].append(
            {"action": action, "version": version, "by": by, "reason": reason, "forced": forced}
        )

    def promote(self, name, version, by, reason, force=False):
        reasons = self.gate(name, version)
        if reasons and not force:
            raise GateError("; ".join(reasons))
        self._models[name]["stack"].append(version)
        self._note(name, "promote", version, by, reason, force)

    def rollback(self, name, by, reason):
        stack = self._model(name)["stack"]
        if len(stack) < 2:
            raise RegistryError(f"{name} has nothing to go back to.")
        stack.pop()
        self._note(name, "rollback", stack[-1], by, reason)

    def live(self, name):
        stack = self._models.get(name, {}).get("stack")
        return stack[-1] if stack else None

    def log(self, name):
        return copy.deepcopy(self._model(name)["log"])
`,
    },
    visible: [
      [
        "Versions count up for each name, and nothing goes live by itself",
        `
r = Registry()
expect_equal([r.register("a", {"all": 0.5}, [], "x"), r.register("a", {"all": 0.6}, [], "y"), r.register("b", {"all": 0.5}, [], "z")], [1, 2, 1])
expect_equal(r.live("a"), None)
`,
      ],
      [
        "A better average can't hide a worse group",
        `
r = Registry()
for run in RUNS: r.register("t", run["metrics"], run["data"], run["code"])
r.promote("t", 1, "meera", "first")
check(any("marathi" in reason for reason in r.gate("t", 2)), "name the group that fell")
expect_equal(r.gate("t", 3), [])
`,
      ],
      [
        "Going back returns the version before",
        `
r = Registry()
for run in RUNS: r.register("t", run["metrics"], run["data"], run["code"])
r.promote("t", 1, "m", "a"); r.promote("t", 3, "m", "b"); r.rollback("t", "m", "complaint")
expect_equal(r.live("t"), 1)
expect_equal([e["action"] for e in r.log("t")], ["promote", "promote", "rollback"])
`,
      ],
    ],
    hidden: [
      [
        "The order of rows doesn't change a fingerprint, their content does",
        `
from registry import fingerprint
expect_equal(fingerprint([{"a": 1, "b": 2}, {"a": 3}]), fingerprint([{"a": 3}, {"b": 2, "a": 1}]))
check(fingerprint([{"a": 1}]) != fingerprint([{"a": 2}]), "different rows, different fingerprint")
`,
      ],
      [
        "A refused model changes nothing",
        `
r = Registry()
for run in RUNS: r.register("t", run["metrics"], run["data"], run["code"])
r.promote("t", 1, "m", "a")
try:
    r.promote("t", 2, "m", "b"); check(False, "should raise GateError")
except GateError as error:
    check("marathi" in str(error), "say why")
expect_equal((r.live("t"), len(r.log("t"))), (1, 1))
r.promote("t", 2, "night", "outage", force=True)
expect_equal((r.live("t"), r.log("t")[-1]["forced"]), (2, True))
`,
      ],
      [
        "A saved version can't be changed from outside",
        `
r = Registry(); metrics = {"all": 0.9, "hindi": 0.9}
r.register("t", metrics, [], "c"); r.promote("t", 1, "m", "a"); metrics["hindi"] = 0.1
r.register("t", {"all": 0.9, "hindi": 0.5}, [], "c")
check(len(r.gate("t", 2)) == 1, "the first version should still have 0.9 for hindi")
`,
      ],
      [
        "Exactly the allowed drop is allowed",
        `
r = Registry()
r.register("t", {"all": 0.9, "hindi": 0.90}, [], "c"); r.register("t", {"all": 0.9, "hindi": 0.88}, [], "c")
r.promote("t", 1, "m", "a")
expect_equal(r.gate("t", 2), [])
expect_equal(len(r.gate("t", 2, min_gain=0.01)), 1)
`,
      ],
      [
        "A group that wasn't measured is a reason",
        `
r = Registry()
r.register("t", {"all": 0.9, "gondi": 0.8}, [], "c"); r.register("t", {"all": 0.99}, [], "c")
r.promote("t", 1, "m", "a")
check("gondi" in str(r.gate("t", 2)), "a missing group must be noticed")
`,
      ],
      [
        "Going back works more than once, then says so",
        `
r = Registry()
for s in (0.5, 0.6, 0.7): r.register("t", {"all": s}, [], "c")
for v in (1, 2, 3): r.promote("t", v, "m", "x")
r.rollback("t", "m", "x"); r.rollback("t", "m", "x")
expect_equal(r.live("t"), 1)
try:
    r.rollback("t", "m", "x"); check(False, "should raise RegistryError")
except RegistryError:
    pass
`,
      ],
      [
        "Unknown names and versions are refused clearly",
        `
r = Registry(); r.register("t", {"all": 0.5}, [], "c")
for call in (lambda: r.promote("t", 9, "m", "x"), lambda: r.promote("t", 0, "m", "x"), lambda: r.log("nope"), lambda: r.register("t", {"hindi": 1}, [], "c")):
    try:
        call(); check(False, "should raise RegistryError")
    except RegistryError:
        pass
`,
      ],
    ],
    hints: [
      "Keep a stack of live versions for each name. Promoting pushes, going back pops, the top is live.",
      "Copy the metrics with `copy.deepcopy` when they come in **and** when they go out.",
      "Compare with a tiny tolerance: `0.90 - 0.02` is 0.88 plus dust.",
    ],
    mistakes: [
      "Keeping one “previous” field, which breaks on the second rollback.",
      "Storing the caller's dictionary itself.",
      "Looking only at groups the new model reports, so a missing group goes unnoticed.",
      "Writing to the log before the gate has said yes.",
    ],
    ask: [
      [
        "stack, live, rollback, back",
        "A list of live versions works well: promote appends, rollback pops, live is the last.",
      ],
      [
        "gate, group, drop, marathi",
        "Go through the groups of the **live** version. Each must be in the new one and not fall too far.",
      ],
      [
        "fingerprint, data, order",
        "Turn each row into JSON with sorted keys, sort the rows, then hash them all.",
      ],
      [
        "copy, change, outside",
        "Dictionaries are shared, not copied. Use `copy.deepcopy` when storing and returning.",
      ],
      [
        "force, log, gate error",
        "Run the gate always. If there are reasons and no force, raise. Otherwise push, then write the log.",
      ],
    ],
    plan: [
      "Fingerprint the data in a way that ignores order.",
      "Store a deep copy of each version and return its number.",
      "Write the gate over the live version's groups.",
      "Promote through the gate, or by force with a note.",
      "Keep a stack so going back works repeatedly, and log everything.",
    ],
    changes: [
      {
        title: "Fingerprint the data",
        within: "fingerprint",
        replaces: ["# Your turn: the same rows in any order give the same text.", 'return ""'],
        code: `
    rows = sorted(json.dumps(row, sort_keys=True) for row in data)
    return hashlib.sha256("\\n".join(rows).encode()).hexdigest()[:12]
`,
        note: "Sorts the keys and the rows, so order doesn't matter.",
      },
      {
        title: "Add the gate",
        within: "gate",
        replaces: ["return []"],
        code: `
        new = self._models[name]["versions"][version - 1]["metrics"]
        old = self._models[name]["versions"][self.live(name) - 1]["metrics"]
        return [f"{group} fell" for group in new if new[group] < old[group] - max_drop]
`,
        note: "Compares every group of the new version with the live one.",
        flaw: "It crashes when nothing is live, because `None - 1` is an error. It also walks the new version's groups, so a language that was never measured isn't noticed.",
      },
    ],
    defend: [
      [
        "You allow `force`. Isn't that a hole in the fence?",
        [
          [
            "Emergencies happen, and people would go around it",
            "emergenc*",
            "night",
            "around",
            "bypass",
            "copy the file",
            "outage",
          ],
          [
            "It's recorded, so it can be reviewed",
            "log*",
            "record*",
            "written",
            "review*",
            "who",
            "name",
          ],
        ],
        "In an emergency people would go around the registry and copy a file, which is how March began. With force, it stays inside: the log shows who did it and why, and we can review it in the morning.",
      ],
      [
        "Gondi has only 40 test questions. Its score jumps by 0.05 from luck alone. What do you do with your 0.02 rule?",
        [
          [
            "Small samples are noisy",
            "noise",
            "noisy",
            "luck",
            "small sample*",
            "40",
            "chance",
            "few",
          ],
          [
            "Collect more, or widen the rule with a warning",
            "collect",
            "more question*",
            "more data",
            "wider",
            "human",
            "review",
            "interval",
            "looser",
          ],
        ],
        "With 40 questions a change of 0.05 can be pure luck, so the rule would refuse good models. I'd collect more Gondi questions first. Until then I'd use a wider limit for it and have a person read the cases that changed.",
      ],
      [
        "The auditor asks what was live on the 14th. Does your registry answer that?",
        [
          ["Not yet: the log needs the time", "time", "date", "timestamp", "when", "not yet"],
          [
            "And it must survive a restart: a database",
            "database",
            "file",
            "restart",
            "saved",
            "disk",
            "permanent",
          ],
        ],
        "Not yet. The log has the order but no time, so I'd add a timestamp to each entry. And it lives in memory, so I'd keep it in a database where entries can be added but never changed.",
      ],
    ],
  }),
];
