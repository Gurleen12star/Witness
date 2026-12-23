import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Shipping models, watching them and paying for them. */
export const productionLabs = [
  labModule("data-leakage", {
    theory: [
      p(
        "Imagine a student who scores 100% because the answers were printed on the back of the paper. The score is real, and worthless. **Data leakage** is the same: information that won't exist in real life slips into training, and the test looks wonderful.",
      ),
      h("Three common leaks"),
      list([
        "**From the future:** a column filled in after the event, like “number of recovery calls” when predicting who won't repay.",
        "**The same thing on both sides:** two photos of one patient, one in training and one in the test.",
        "**Preparing before splitting:** working out the average for scaling on all rows, test rows included.",
      ]),
      h("How to catch it"),
      list([
        "Ask of every column: **would I know this at the moment of prediction?**",
        "Be suspicious of very good scores.",
        "Look at the most important feature. If one column does everything, find out why.",
        "Split first, by person or by time, then prepare using only the training part.",
      ]),
      warn(
        "A leak never throws an error. The code runs, the chart looks great, and it fails only in front of customers.",
      ),
    ],
    goal: "For each dataset, find the problem in the table before you press forward.",
    meaning: [
      [
        "Green and blue rows",
        "Training and test. They must have nothing in common except the kind of thing they describe.",
      ],
      [
        "The gap between the two bars",
        "What the leak was worth. An honest test has almost no gap.",
      ],
      ["The highlighted column or rows", "Where the answer slipped in."],
    ],
    challenge: "Invent a fourth kind of leak for a model that predicts exam results.",
    code: `
import numpy as np
rng = np.random.default_rng(0)
person = np.repeat(np.arange(200), 5)                 # 5 photos of each person
label = rng.integers(0, 2, 200)[person]               # pure chance: nothing to learn
face = rng.normal(size=(200, 20))[person] + rng.normal(0, 0.1, (1000, 20))

def nearest_accuracy(train, test):
    hits = [label[train][np.linalg.norm(face[train] - face[i], axis=1).argmin()] == label[i] for i in test]
    return np.mean(hits)

order = rng.permutation(1000)
print("random split   :", nearest_accuracy(order[:800], order[800:]))
print("split by person:", nearest_accuracy(np.flatnonzero(person < 160), np.flatnonzero(person >= 160)))
`,
    prompt: "The labels are random, so 50% is the best possible. Explain the first number.",
    read: {
      ask: "A hospital model finds pneumonia with 99% accuracy. The most important area of the X-ray turns out to be a corner where the machine prints the ward's name. What happened?",
      points: [
        [
          "It learned the ward, not the illness",
          "ward",
          "label",
          "printed",
          "corner",
          "not the illness",
          "not the lungs",
          "shortcut",
        ],
        [
          "Sick patients came from certain wards",
          "particular ward*",
          "ill patients",
          "sick patient*",
          "certain ward*",
          "same ward",
          "emergency",
          "more sick",
          "came from",
        ],
        [
          "Remove the corner and test at another hospital",
          "remove",
          "crop",
          "mask",
          "cover",
          "another hospital",
          "other hospital",
          "new hospital",
          "different hospital",
        ],
      ],
      model:
        "It learned to read the ward's name, because very ill patients were in particular wards. It knows nothing about lungs. I'd crop that corner out, train again, and test on X-rays from a different hospital.",
    },
    quiz: [
      [
        "You're predicting who will cancel. Which column is a leak?",
        [
          "Months as a customer",
          "Date of the goodbye email",
          "Number of support calls last month",
          "Plan type",
        ],
        1,
        "It exists only for people who already cancelled.",
      ],
      [
        "When should you work out the mean for scaling?",
        [
          "Before splitting, on all rows",
          "After splitting, on training rows only",
          "On the test rows",
          "It doesn't matter",
        ],
        1,
        "Otherwise the test rows have influenced training.",
      ],
    ],
    explain: {
      ask: "A colleague is proud of 99.2% accuracy. Which three questions do you ask before celebrating?",
      points: [
        [
          "Would every column be known at prediction time?",
          "known",
          "at the time",
          "in time",
          "future",
          "available",
          "column*",
        ],
        [
          "How was the data split: by person, by time?",
          "split",
          "same person",
          "same customer",
          "by time",
          "duplicate*",
          "both sides",
          "overlap*",
        ],
        [
          "What does a simple baseline score?",
          "baseline",
          "always",
          "majority",
          "balanced",
          "how many",
          "simple",
          "compared",
        ],
      ],
      model:
        "First, would we know every one of those columns at the moment of prediction? Second, how did you split: could the same person, or a later date, be on both sides? Third, what does “always say no” score? If that's 99%, the model has learned nothing.",
    },
  }),
  labModule("feature-store", {
    theory: [
      p(
        "A model needs “orders in the last 7 days”. A data scientist writes it in a notebook for training. An app developer writes it again for the live system. The two versions differ: another time zone, cancelled orders counted or not. Nobody notices, because nothing crashes.",
      ),
      p(
        "This is **training-serving skew**: the model learned from one meaning and is used with another.",
      ),
      h("What a feature store does"),
      list([
        "**One definition**, used in both places.",
        "**Offline store:** years of history, for training.",
        "**Online store:** the latest values, ready in milliseconds.",
        "**Point-in-time joins:** for an example from 3 March, it gives the value **as it was on 3 March**, not today's.",
      ]),
      tip(
        "You don't need a big tool to start. One shared function, imported by both the notebook and the app, solves most of it.",
      ),
      warn(
        "Check for skew: save the features the live app used, work them out again with the training code the next day, and compare.",
      ),
    ],
    goal: "Follow the number 3 through both set-ups. Where does the other set-up lose it?",
    meaning: [
      ["Two boxes of code", "Two chances to understand the same sentence differently."],
      ["3 and 7", "Both are “correct” for the code that made them. The model can't know."],
      ["One box in the middle", "A single answer to the question, for everyone."],
    ],
    challenge:
      "Name three more ways two people could write “orders in the last 7 days” differently.",
    code: `
from datetime import datetime, timedelta
orders = [("2026-12-01 23:30", "ok"), ("2026-12-05 10:00", "ok"), ("2026-12-06 09:00", "cancelled"),
          ("2026-12-07 20:00", "ok"), ("2026-12-09 08:00", "ok")]          # one after the moment we ask about

def orders_7d(orders, at):
    """Orders that weren't cancelled in the 7 days before a moment. Never after it."""
    at = datetime.fromisoformat(at)
    return sum(status == "ok" and at - timedelta(days=7) < datetime.fromisoformat(t) <= at
               for t, status in orders)

print("on 8 December :", orders_7d(orders, "2026-12-08 12:00"))
print("careless count:", len(orders))
`,
    prompt: "Write the test that would have caught the careless version.",
    read: {
      ask: "Offline your model scores 0.86. Live it scores 0.74 from the very first day. Drift is ruled out. How do you find the cause?",
      points: [
        [
          "Compare the features the live app used with the training code's values",
          "compare",
          "same customer*",
          "log*",
          "live feature*",
          "feature values",
          "both",
          "side by side",
        ],
        [
          "It's training-serving skew",
          "skew",
          "different definition*",
          "computed differently",
          "calculated differently",
          "different code",
          "mismatch",
        ],
      ],
      model:
        "Bad from day one points to skew, not drift. I'd log the exact features used for a few hundred live requests, work them out again with the training code, and compare column by column. The one that differs is the culprit.",
    },
    quiz: [
      [
        "What does a point-in-time join prevent?",
        ["Slow queries", "Using values from after the event", "Missing columns", "Duplicate rows"],
        1,
        "Training sees only what was known then.",
      ],
      [
        "Which store answers in milliseconds for the live app?",
        ["Offline", "Online", "Both", "Neither"],
        1,
        "It keeps only the latest values, ready to read.",
      ],
    ],
    explain: {
      ask: "Why is this kind of bug so much harder to notice than a crash?",
      points: [
        [
          "Nothing fails; the model still gives answers",
          "no error",
          "nothing fails",
          "doesn't crash",
          "still gives",
          "still work*",
          "looks fine",
          "silent*",
          "quiet*",
        ],
        [
          "They're just a bit worse, and nobody is told",
          "worse",
          "slightly",
          "a bit",
          "nobody",
          "not obvious",
          "slowly",
          "less accurate",
        ],
      ],
      model:
        "A crash shouts. Here every request gets an answer in the usual form, only a bit worse. There's no error to see, so people blame the model or the market, sometimes for months.",
    },
  }),
  labModule("ci-pipeline", {
    theory: [
      p(
        "A developer changes one line and copies it to the server by hand on Friday evening. You know how this ends. **CI/CD** replaces the hand with a pipeline: every change goes through the same checks, in the same order, every time.",
      ),
      list([
        "**CI, continuous integration:** on every push, run the tests.",
        "**CD, continuous delivery:** if everything passes, release it the same way each time.",
      ]),
      h("What's different with machine learning"),
      p(
        "Ordinary software breaks when the **code** changes. ML can also break when the **data** changes, or when the new **model** is worse although nothing is broken. So the pipeline needs extra gates:",
      ),
      list([
        "Data checks: right columns, sensible ranges, not empty.",
        "A quality gate: better than the present model, overall and **for each group of users**.",
        "Speed and size: a model that takes 4 seconds isn't better.",
      ]),
      tip(
        "Put the quick checks first. Failing in 20 seconds is a gift; failing after a 3-hour training run is a lost afternoon.",
      ),
    ],
    goal: "Hide each problem in turn. Which one costs the most time before it's caught?",
    meaning: [
      ["A green gate", "One kind of mistake that's now ruled out."],
      ["The orange gate", "Where this change stops. Nothing after it runs."],
      ["“Users who met the bug: 0”", "The whole point."],
    ],
    challenge: "Which gate would catch a password left in the code? Where would you add it?",
    code: `
def unit_tests(change):  return change["tests_pass"], "a test failed"
def data_checks(change): return change["empty_columns"] == 0, f"{change['empty_columns']} empty columns"
def quality(change):
    worse = [g for g, (old, new) in change["score_by_group"].items() if new < old - 0.01]
    return not worse, f"worse for {', '.join(worse)}"

def pipeline(change):
    for gate in (unit_tests, data_checks, quality):
        ok, why = gate(change)
        print(f"  {gate.__name__:<12}", "ok" if ok else f"STOP: {why}")
        if not ok: return False
    return True

change = {"tests_pass": True, "empty_columns": 0,
          "score_by_group": {"cities": (0.80, 0.86), "small towns": (0.78, 0.73)}}
print("released" if pipeline(change) else "not released")
`,
    prompt:
      "The average went up from 0.79 to 0.80. Should it ship? Add an “allow, with a reason” option and decide who may use it.",
    read: {
      ask: "Your pipeline takes 95 minutes, so developers have started skipping it with “just this once”. What do you change?",
      points: [
        [
          "Make it faster: quick checks first, long ones later or only when needed",
          "faster",
          "quick* first",
          "parallel",
          "only when",
          "small sample",
          "split",
          "nightly",
          "cache*",
          "short*",
        ],
        [
          "Make skipping impossible or visible",
          "can't skip",
          "cannot skip",
          "not possible",
          "block",
          "protected",
          "approval",
          "visible",
          "record",
        ],
      ],
      model:
        "People skip slow checks, so speed is the real fix: run tests and data checks in the first two minutes, run steps in parallel, train on a small sample for each change and do the full training at night. And protect the main branch, so skipping needs an approval that's recorded.",
    },
    quiz: [
      [
        "Which gate is special to machine learning?",
        [
          "Unit tests",
          "Comparing the new model with the current one",
          "Building a package",
          "Checking code style",
        ],
        1,
        "Code can be correct and the model still worse.",
      ],
      [
        "Why check quality for each group and not only on average?",
        [
          "It's faster",
          "An average can hide harm to a small group",
          "Averages are wrong",
          "To use more data",
        ],
        1,
        "Gains for many can cover losses for a few.",
      ],
    ],
    explain: {
      ask: "Someone says: “Tests slow us down.” Argue the other side.",
      points: [
        [
          "Bugs found early are cheap",
          "early",
          "cheap*",
          "before users",
          "minutes",
          "quick* to fix",
        ],
        [
          "You can change things without fear",
          "fear",
          "confiden*",
          "safely",
          "sure",
          "trust",
          "without worry*",
          "dare",
        ],
        [
          "Outages cost far more time",
          "outage*",
          "weekend",
          "customers",
          "cost* more",
          "broken",
          "emergency",
          "later",
        ],
      ],
      model:
        "A bug caught in two minutes costs two minutes. The same bug in production costs an evening, an apology and some customers. And with good checks, people can change old code without fear, which is what makes a team fast.",
    },
  }),
  labModule("canary", {
    theory: [
      p(
        "Miners once took a canary underground: if the air turned bad, the small bird showed it first. A **canary release** gives the new version to a few users first and watches them closely.",
      ),
      list([
        "**Shadow:** the new model runs on real requests, but its answers are only recorded. Nobody can be harmed.",
        "**Canary:** 1% of users, then 5, 25, 50, 100. Look at the numbers at every stage.",
        "**Blue-green:** two complete copies. Switch everyone at once, and switch back at once if needed.",
        "**A/B test:** a fixed split, to **measure** which is better, not only whether it's safe.",
      ]),
      h("Agree on the brake beforehand"),
      p(
        "Before you start, write down: which numbers, which limits, and who or what stops it. “Errors above 3% for five minutes: roll back automatically.” Decisions made at 2 a.m. in a panic are worse.",
      ),
      warn(
        "1% of users must be a fair sample. If the canary group is only your own staff on fast phones, it will tell you nothing about a village with a weak signal.",
      ),
    ],
    goal: "Release the broken model. How many people were exposed before it stopped?",
    meaning: [
      ["Blue people", "On the new model."],
      ["Orange people", "On the new model, and something went wrong for them."],
      ["The stop line", "Agreed before the release, so nobody has to be brave."],
    ],
    challenge:
      "The stop line is 3%. The canary had 2.4% errors at 1% of users. Would you have continued? What does the old model's rate tell you?",
    code: `
import numpy as np
rng = np.random.default_rng(1)

def release(true_error, stages=(0.01, 0.05, 0.25, 1.0), users=20_000, stop=0.03):
    exposed = 0
    for share in stages:
        n = int(users * share)
        exposed = n
        rate = rng.binomial(n, true_error) / n
        print(f"  {share:>4.0%} of users: {rate:.1%} errors")
        if rate > stop: return f"rolled back after {exposed} users"
    return "fully released"

print("good:", release(0.008)); print("bad:", release(0.06))
`,
    prompt:
      "Give it a true error of 4% and run it several times. How often does the first stage miss the problem, and why?",
    read: {
      ask: "Your canary looks perfect for an hour at 5% on Tuesday morning, so you go to 100%. At 9 pm it falls over. What did the canary not see?",
      points: [
        [
          "The evening's traffic or users",
          "evening",
          "peak",
          "traffic",
          "9 pm",
          "night",
          "load",
          "busy",
          "more users",
        ],
        [
          "Run it through a full day, or test with peak load",
          "full day",
          "24 hours",
          "whole day",
          "longer",
          "load test",
          "peak load",
          "a day",
        ],
      ],
      model:
        "It never saw the evening: far more traffic, and different people doing different things. A canary should run through at least one full day, including the busiest hours, and a separate load test should check peak traffic beforehand.",
    },
    quiz: [
      [
        "Which method shows users nothing new at all?",
        ["Canary", "Shadow", "Blue-green", "A/B test"],
        1,
        "Its answers are only recorded and compared.",
      ],
      [
        "When should you decide the rollback limit?",
        ["When errors appear", "Before the release starts", "After reaching 50%", "Never"],
        1,
        "Under pressure, people find reasons to wait.",
      ],
    ],
    explain: {
      ask: "The new model passed every offline test. Why not give it to everyone on Monday?",
      points: [
        [
          "Real use always has things the tests didn't",
          "real user*",
          "real use",
          "tests didn't",
          "unexpected",
          "never thought",
          "not in the test",
          "surprise*",
          "different",
        ],
        [
          "With a few users, a mistake is small and easy to undo",
          "few people",
          "go back",
          "1%",
          "few user*",
          "small",
          "undo",
          "roll back",
          "limited",
          "fewer people",
          "less harm",
        ],
      ],
      model:
        "Tests contain only what we thought of, and real users always do something else. If only 1% have the new model, a mistake hurts few people and we can go back in a minute. If it's fine, waiting has cost us a day.",
    },
  }),
  labModule("ab-test", {
    theory: [
      p(
        "The new page sold to 11 in 100 visitors, the old one to 10. Is it better, or was it luck? Toss two fair coins 100 times each and you'll rarely get the same count. An **A/B test** separates a real difference from luck.",
      ),
      list([
        "Split visitors **at random**, so the two groups differ only in the page they see.",
        "Measure one thing you chose beforehand.",
        "Work out the difference **and how uncertain it is**.",
      ]),
      formula("standard error = √( pₐ(1−pₐ)/nₐ + p_b(1−p_b)/n_b )"),
      p(
        "If the band of “difference ± 2 standard errors” doesn't touch 0, luck is an unlikely explanation. The **p-value** says it another way: if there were no real difference, how often would you see one this big?",
      ),
      warn(
        "**Don't peek and stop.** If you look every day and stop the first time it says p < 0.05, you'll “find” winners that don't exist, far more often than 1 time in 20. Decide the length first.",
      ),
      tip("Smaller differences need many more people: to see half the effect, four times as many."),
    ],
    goal: "Set the true improvement to 0 and watch the first ten days. Did it ever look like a winner?",
    meaning: [
      ["The line", "The difference measured so far. It swings wildly at first."],
      [
        "The band around it",
        "Where the true difference probably is. It gets thinner as people arrive.",
      ],
      ["Band turns green", "It no longer touches 0."],
    ],
    challenge:
      "With an improvement of 0.5 points, how many visitors a day do you need to be sure within 28 days?",
    code: `
import numpy as np
from math import sqrt, erf

def ab(buyers_a, n_a, buyers_b, n_b):
    a, b = buyers_a / n_a, buyers_b / n_b
    pool = (buyers_a + buyers_b) / (n_a + n_b)
    z = (b - a) / sqrt(pool * (1 - pool) * (1 / n_a + 1 / n_b))
    p_value = 2 * (1 - 0.5 * (1 + erf(abs(z) / sqrt(2))))
    se = sqrt(a * (1 - a) / n_a + b * (1 - b) / n_b)
    return b - a, (b - a - 1.96 * se, b - a + 1.96 * se), p_value

for n in (500, 5_000, 50_000):
    diff, (low, high), pv = ab(0.10 * n, n, 0.11 * n, n)
    print(f"n={n:>6}: +{diff:.1%}, between {low:+.1%} and {high:+.1%}, p={pv:.3f}")
`,
    prompt:
      "Simulate 1,000 tests with no real difference, peeking every day for 20 days. How many “winners” do you find?",
    read: {
      ask: "After 3 days: +18% sales, p = 0.04. The plan said 14 days. The manager wants to launch today. What do you say?",
      points: [
        [
          "Early results swing, so it may be luck",
          "luck",
          "early",
          "swing*",
          "too soon",
          "random",
          "chance",
          "noise",
          "peek*",
        ],
        [
          "Weekends or habits aren't included yet",
          "weekend*",
          "full week",
          "weekday*",
          "novel*",
          "new",
          "curious",
          "days of the week",
        ],
        [
          "Finish the planned 14 days",
          "14 days",
          "finish",
          "wait",
          "plan*",
          "keep going",
          "complete",
        ],
      ],
      model:
        "It's promising, but let's finish the 14 days. Early numbers swing a lot, and checking until something looks good finds false winners. We also haven't seen a weekend, and people click new things out of curiosity. If it's real, it will still be there on day 14.",
    },
    quiz: [
      [
        "What does p = 0.03 mean?",
        [
          "A 3% chance that B is better",
          "If there were no difference, a result this large would appear about 3% of the time",
          "B is 3% better",
          "The test is 97% finished",
        ],
        1,
        "It's about how surprising the data would be with no real difference.",
      ],
      [
        "Why assign visitors at random?",
        [
          "It's fairer to them",
          "So the groups differ only in what they see",
          "To save money",
          "To get more visitors",
        ],
        1,
        "Otherwise some other difference may be the cause.",
      ],
    ],
    explain: {
      ask: "The test says the new page sells 0.1 points more, with p = 0.001. Should you launch it?",
      points: [
        ["It's probably real, but tiny", "tiny", "small", "real", "0.1", "little"],
        [
          "Is it worth the cost and the risk?",
          "worth",
          "cost*",
          "risk*",
          "maintain*",
          "effort",
          "value",
          "how much money",
          "matter*",
        ],
      ],
      model:
        "The difference is almost certainly real, but “real” isn't the same as “important”. 0.1 points may mean crores for a huge shop and nothing for a small one. I'd compare what it earns with what it costs to build and maintain.",
    },
  }),
  labModule("drift", {
    theory: [
      p(
        "A model learns from the past and works in the present. When the world moves, it doesn't. Prices rise, new phones appear, a festival comes, customers get older. Its accuracy fades without a single error message. This is **drift**.",
      ),
      list([
        "**Data drift:** the inputs change. More older customers than in training.",
        "**Concept drift:** the **meaning** changes. The same behaviour now leads to a different result, as when fraudsters learn a new trick.",
        "**Broken pipes:** it looks like drift, but a sensor or a form simply changed its units.",
      ]),
      h("Measuring it"),
      p("Compare each input's shape now with its shape in training. A common score is **PSI**:"),
      formula("PSI = Σ (now% − then%) × ln(now% / then%)"),
      list(["Below 0.1: steady.", "0.1 to 0.25: look closer.", "Above 0.25: act."]),
      warn(
        "Drift in an unimportant feature may not hurt at all, and concept drift can hurt a lot with a PSI of 0. In the end, only fresh labels tell you how good the model is.",
      ),
    ],
    goal: "Let the world change at speed 1. In which week would you have retrained?",
    meaning: [
      ["Blue and orange hills", "Then and now. Overlapping means nothing has changed."],
      ["The two marks on the drift bar", "“Look closer” and “act”."],
      [
        "Accuracy falling behind the drift",
        "The harm comes later than the warning. That's your time to act.",
      ],
    ],
    challenge:
      "Set the speed to 0. Does the score stay at exactly 0? In real life it wouldn't. Why?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
then = rng.normal(30, 6, 10_000)

def psi(then, now, bins=10):
    edges = np.quantile(then, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    a = np.histogram(then, edges)[0] / len(then) + 1e-4
    b = np.histogram(now, edges)[0] / len(now) + 1e-4
    return np.sum((b - a) * np.log(b / a))

for shift in (0, 1, 3, 6):
    print(f"customers {shift} years older: PSI {psi(then, rng.normal(30 + shift, 6, 2_000)):.3f}")
`,
    prompt:
      "Try it with only 50 customers in “now” and a shift of 0. What does that teach you about small samples?",
    read: {
      ask: "Overnight, PSI for “height” jumps from 0.02 to 6.4. Everything else is steady. Is it drift?",
      points: [
        [
          "Too sudden and too large: a broken input",
          "sudden*",
          "overnight",
          "too large",
          "broken",
          "bug",
          "pipeline",
          "form",
          "error",
        ],
        [
          "Probably units, such as cm to inches",
          "unit*",
          "inch*",
          "cm",
          "metre*",
          "feet",
          "format",
        ],
        [
          "Don't retrain; fix the source",
          "don't retrain",
          "not retrain",
          "fix",
          "source",
          "upstream",
          "check the",
        ],
      ],
      model:
        "Almost certainly not. People's heights don't change overnight, and only one column moved. Someone probably switched from centimetres to inches or changed a form. Retraining would teach the model the mistake, so I'd find and fix the source.",
    },
    quiz: [
      [
        "Fraudsters change their method, but the payments look the same as before. This is…",
        ["data drift", "concept drift", "a broken pipe", "no drift"],
        1,
        "The inputs look alike, but what they mean has changed.",
      ],
      [
        "What does a PSI of 0.03 suggest?",
        [
          "Retrain now",
          "Nothing important changed in that input",
          "The model is 3% wrong",
          "The data is missing",
        ],
        1,
        "Below 0.1 is normal wobble.",
      ],
    ],
    explain: {
      ask: "Why not simply retrain every night and stop worrying?",
      points: [
        [
          "Bad data would be learned automatically",
          "bad data",
          "broken data",
          "learn the mistake",
          "mistakes",
          "garbage",
          "corrupt*",
          "wrong data",
        ],
        [
          "Each new model must be checked, and it costs money",
          "check*",
          "test*",
          "cost*",
          "money",
          "verify",
          "expensive",
          "evaluat*",
        ],
        [
          "Fresh labels may not be there yet",
          "label*",
          "don't know yet",
          "weeks later",
          "late",
          "not yet known",
        ],
      ],
      model:
        "If a sensor breaks, tonight's model learns the broken data. Every new model also needs checking, and training costs money. And labels often come late: you don't know today who will repay a loan. So retrain on a sensible schedule or when a signal asks for it, always behind a quality gate.",
    },
  }),
  labModule("autoscaling", {
    theory: [
      p(
        "On a normal evening your app needs 3 servers. During the cricket final it needs 20. Paying for 20 all year is waste; having only 3 means the app dies at its best moment. **Autoscaling** adds and removes copies as the load changes.",
      ),
      formula("copies wanted = copies now × (busy now / busy target)"),
      p("Four copies that are 90% busy, with a target of 60%: 4 × 90/60 = 6."),
      h("What makes models harder"),
      list([
        "A web server starts in seconds. A model may take **minutes**: get a GPU, load 15 GB, warm up. The crowd is already there.",
        "So keep some spare, start earlier, or add copies **before** a known event.",
        "Scale down slowly, or it will flap: remove, add, remove, add.",
      ]),
      h("When even that isn't enough"),
      p(
        "Queue requests, answer from a cache, switch to a smaller model, or politely ask people to try again. A slower or simpler answer is far better than a crash.",
      ),
      warn(
        "Always set a maximum. A bug or an attack can otherwise order a thousand GPUs overnight, and the bill is real.",
      ),
    ],
    goal: "Get through the final with nobody struggling, using as few copies as you can.",
    meaning: [
      [
        "Orange above green",
        "More requests than the copies can handle. People are waiting or getting errors.",
      ],
      ["Green steps coming late", "New copies need three minutes to start."],
      ["The fill of each box", "How busy that copy is. Orange means it's at its limit."],
    ],
    challenge:
      "Lower the busy target instead of raising the maximum. What do you gain, and what do you pay?",
    code: `
from math import ceil

def wanted(copies, busy, target=60, low=1, high=12):
    return max(low, min(high, ceil(copies * busy / target)))

def simulate(load, start_delay=3, each=60):
    copies, coming, late = 2, [], 0
    for t, requests in enumerate(load):
        copies += sum(1 for x in coming if x <= t); coming = [x for x in coming if x > t]
        late += max(0, requests - copies * each)
        need = wanted(copies, 100 * requests / (copies * each)) - copies - len(coming)
        coming += [t + start_delay] * max(0, need)
    return late

crowd = [80] * 10 + [100, 200, 320, 400, 420, 420, 400] + [200] * 5
for d in (0, 1, 3, 6):
    print(f"copies start after {d} minutes: {simulate(crowd, d)} requests struggled")
`,
    prompt: "You know the final starts at minute 10. Add four copies at minute 7 and compare.",
    read: {
      ask: "Every evening at 8 your GPU copies go 4 → 9 → 4 → 8 → 5 → 9 within an hour, and users see errors in between. What's wrong?",
      points: [
        [
          "It scales down too quickly and then needs them again",
          "too quick*",
          "scal* down",
          "too fast",
          "remov* too",
          "flap*",
          "up and down",
          "oscillat*",
        ],
        [
          "Wait before removing copies",
          "wait",
          "cooldown",
          "cool-down",
          "slow*",
          "delay",
          "keep* them",
          "longer",
        ],
        [
          "The pattern is known, so schedule it",
          "every evening",
          "schedul*",
          "in advance",
          "before 8",
          "known",
          "predict*",
        ],
      ],
      model:
        "It's flapping: copies are removed as soon as load dips, then needed again, and each restart takes minutes. I'd wait 10 to 15 minutes before removing any. And since it happens every evening at 8, schedule the extra copies for 7:50.",
    },
    quiz: [
      [
        "5 copies are 80% busy, with a target of 50%. How many are wanted?",
        ["5", "8", "10", "3"],
        1,
        "5 × 80 / 50 = 8.",
      ],
      [
        "Why aim for 60% busy and not 100%?",
        [
          "To save money",
          "To have room while new copies start",
          "GPUs break at 100%",
          "It's a rule of Kubernetes",
        ],
        1,
        "At 100% there's no slack, and the queue grows at once.",
      ],
    ],
    explain: {
      ask: "Your app will be on national television tonight at 9. What do you do at 6?",
      points: [
        [
          "Add copies before the show",
          "extra copies",
          "more copies",
          "start copies",
          "before",
          "in advance",
          "early",
          "add copies",
          "scale up",
          "now",
        ],
        ["Test with a similar load", "load test", "test", "try", "simulat*"],
        [
          "Have a simpler fallback ready",
          "fallback",
          "cache*",
          "smaller model",
          "queue",
          "simple*",
          "turn off",
          "waiting",
        ],
      ],
      model:
        "Start the extra copies by 8:30, so none are loading when the crowd arrives. This afternoon, run a load test at the level we expect. And prepare a fallback: cached answers or a smaller model, and a friendly waiting page if even that is too much.",
    },
  }),
  labModule("batching", {
    theory: [
      p(
        "A GPU is a bus with many seats. Driving it for one passenger costs nearly as much as for thirty. So servers put several requests together in a **batch**.",
      ),
      h("The old way: wait for the bus"),
      p(
        "Collect 3 requests, answer all of them, then take the next 3. But answers have different lengths. One person asked for a poem of 9 lines, another for a yes or no. The short ones finish, and their seats stay **empty** until the poem is done.",
      ),
      h("Continuous batching: hop on, hop off"),
      p(
        "A language model writes one token at a time, so there's a natural stop after each one. Whenever an answer ends, the next request takes its seat at once. The same GPU can serve several times more people. Servers such as **vLLM** do this.",
      ),
      list([
        "**Throughput:** tokens per second for everyone together. The owner cares.",
        "**Latency:** how long one person waits. The user cares.",
        "Bigger batches improve the first and harm the second.",
      ]),
      tip(
        "vLLM's other trick is paged memory for the KV cache: small blocks handed out as they're needed, instead of reserving space for the longest possible answer.",
      ),
    ],
    goal: "Compare the two ways. How many ticks sooner is everyone done?",
    meaning: [
      ["Grey gaps", "Paid-for GPU time that does nothing."],
      ["One very long bar", "In the old way, it holds everybody up."],
      ["Average wait", "The time before your answer even begins."],
    ],
    challenge: "When would continuous batching bring no benefit at all?",
    code: `
def static(lengths, seats):
    return sum(max(lengths[i:i + seats]) for i in range(0, len(lengths), seats))

def continuous(lengths, seats):
    free = [0] * seats
    for n in lengths:
        s = free.index(min(free)); free[s] += n
    return max(free)

lengths = [9, 3, 5, 2, 6, 3, 4, 2]
print("static    :", static(lengths, 3), "ticks")
print("continuous:", continuous(lengths, 3), "ticks")
print("best possible:", -(-sum(lengths) // 3))
`,
    prompt: "Try eight answers that are all 4 long. What do you notice?",
    read: {
      ask: "You raised the batch size from 8 to 64. Tokens per second went up 5 times, and complaints about slowness doubled. How can both be true?",
      points: [
        [
          "Throughput rose, but each person waits longer",
          "each person's",
          "own words",
          "come more slowly",
          "more slowly",
          "each person",
          "each user",
          "throughput",
          "latency",
          "wait* longer",
          "slower for",
          "individual",
        ],
        [
          "The GPU's work is shared by more people at a time",
          "shared",
          "share*",
          "more people",
          "more requests",
          "64",
          "at once",
          "divided",
        ],
        [
          "Set a limit on waiting and choose the batch from that",
          "limit",
          "target",
          "p95",
          "max wait",
          "smaller",
          "balance",
          "32",
          "sla",
        ],
      ],
      model:
        "Together, users get 5 times more tokens. But each person's answer now shares the GPU with 63 others, so their own words come more slowly. I'd set a target, such as the first word within a second for 95% of users, and take the largest batch that keeps it.",
    },
    quiz: [
      [
        "What makes continuous batching possible for language models?",
        [
          "They're small",
          "They produce one token at a time, so requests can join between tokens",
          "All answers are equally long",
          "They don't need memory",
        ],
        1,
        "There's a natural point to swap after every token.",
      ],
      [
        "Which number does a single impatient user feel?",
        ["Throughput", "Latency", "GPU utilisation", "Batch size"],
        1,
        "How long until their answer comes.",
      ],
    ],
    explain: {
      ask: "Explain continuous batching to a restaurant owner.",
      points: [
        [
          "Seat new guests as soon as one table is free",
          "as soon as",
          "table",
          "seat*",
          "free",
          "empty chair*",
          "leave*",
        ],
        [
          "Don't wait for the whole room to finish",
          "whole room",
          "everyone",
          "all guests",
          "wait for",
          "slowest",
          "finish*",
        ],
      ],
      model:
        "Imagine you let nobody in until every table had finished, even the slowest. Half your chairs would be empty all evening. Continuous batching does what every good restaurant does: when one table leaves, the next guests sit down.",
    },
  }),
];
