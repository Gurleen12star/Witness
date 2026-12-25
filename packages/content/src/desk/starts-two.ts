import type { Block } from "@witness/shared";
import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { checkLesson, labLesson, meaning, sec, watchEnglish } from "./parts.js";
import { startOf } from "./starts.js";

/** The first module of eight more courses, in the same shape as in starts.ts. */

const NO_HINDI =
  "We haven't found a Hindi video on this that we could open and check, so there's only the English one for now.";
const NO_VIDEO =
  "We haven't found a video on this that we could open and check. We'd rather give you no link than a wrong one.";
const video = (title: string, by: string, url: string): Block[] => [
  watchEnglish([title, by, url]),
  p(NO_HINDI),
];
const noVideo: Block[] = [p(NO_VIDEO)];

const dataEng = [
  lesson("ai-de-1-l1", "How a number gets to the dashboard", 24, [
    sec("question", "The dashboard says 0 orders today. Did nobody order?"),
    p(
      "Perhaps. Or the shop's database was down at 2 a.m., or someone renamed `amount` to `total`, or the job ran before the day was over. A **data pipeline** carries data from where it's born to where it's used. When it works, nobody notices. When it breaks quietly, people decide on wrong numbers.",
    ),
    sec("simple", "Like water to your tap"),
    list(
      [
        "**Source:** the river. The app's database, a payment provider, a file from a partner.",
        "**Extract:** the pump. Copy it, and change nothing.",
        "**Transform:** the treatment plant. Fix types, remove doubles, join tables.",
        "**Load:** the tank. Write it into a warehouse table that people can query.",
        "**Use:** the tap. A dashboard, a report, a model.",
      ],
      true,
    ),
    p(
      "Today most teams load first and transform inside the warehouse (**ELT** instead of ETL). The reason: the raw copy stays. When you find a mistake in your rules in March, you can rebuild January from it.",
    ),
    sec("hand", "Follow three rows"),
    p(
      'Three rows arrive: `(1, "250", "2026-08-14")`, `(1, "250", "2026-08-14")`, `(2, "abc", "2026-08-14")`.',
    ),
    list([
      "Raw table: all three, exactly as they came, with the time of loading.",
      "Row 2 has the same order number as row 1. The provider sent it twice. Keep one.",
      "`abc` isn't an amount. Don't drop it silently and don't make it 0: put it into a **quarantine** table with the reason.",
      "Clean table: one row, 250 as a number. The report says: 1 loaded, 1 double, 1 refused. Together 3. **The counts must add up.**",
    ]),
    sec("simple", "What breaks on the way"),
    list([
      "**Shape:** a column was renamed or a date is written another way.",
      "**Late:** yesterday's rows arrive today.",
      "**Twice:** a job failed in the middle and was run again.",
      "**Nothing:** the file is empty and the job still says “success”. The most dangerous one.",
    ]),
    sec("limits", "Batch or stream?"),
    p(
      "A batch job runs each hour or night. A stream handles each event as it comes. Ask who acts on it and how fast. If a person looks at it each morning, a nightly job is right, and it's ten times easier to repair. Fraud must be stopped in a second: that's a stream.",
    ),
    quiz(
      "ai-de-1-l1-q1",
      "Why keep an unchanged raw copy?",
      [
        "It looks tidy",
        "Rules contain mistakes, and with it you can build everything again",
        "It's quicker to query",
        "Dashboards need it",
      ],
      1,
      "Without it, a wrong rule destroys data for ever.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“A dashboard shows half of yesterday's sales. Go.”** Walk back from the tap: is the clean table short, or the raw one? When did each job run, and how many rows? Then look at the source.",
      "**“How do you notice an empty load?”** Compare the row count with the usual one for that weekday, and raise an alarm.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Source, extract, load, transform, use.",
      "Raw stays raw.",
      "Loaded + doubles + refused = arrived.",
      "An empty success is a failure.",
    ]),
  ]),
  labLesson(
    "ai-de-1-l2",
    "Lab: a pipeline that admits its mistakes",
    28,
    [
      p(
        "A payment provider sends a messy file. You'll write the middle part, and a report that adds up.",
      ),
      steps(
        ["check", "Return a clean row or a reason why it's refused."],
        [
          "run",
          "Keep the first row for each order number, count doubles, and put refused rows aside with their reason.",
        ],
        ["Alarm", "Raise an alarm when far fewer rows arrive than usual."],
      ),
      list([
        "8 arrived, 4 clean, 1 double, 3 refused.",
        "The second file is empty: the alarm must go off.",
      ]),
      quiz(
        "ai-de-1-l2-q1",
        "Why not simply skip bad rows?",
        [
          "It's slower",
          "Nobody would ever know that money is missing",
          "Python forbids it",
          "They take up space",
        ],
        1,
        "Refused rows are a message from the source. Read them.",
      ),
    ],
    "Write `check` and `run`. The counts must add up, and the empty file must raise the alarm.",
    `
import datetime

FILE = [
    ("101", "250.00", "2026-08-14"), ("102", "1,200", "2026-08-14"), ("101", "250.00", "2026-08-14"),
    ("103", "abc", "2026-08-14"), ("104", "-50", "2026-08-14"), ("", "90", "2026-08-14"),
    ("105", "75", "2026-08-14"), ("106", "310.5", "2026-08-14"),
]
USUAL = 8


def check(row):
    """(clean row, None) or (None, reason). Amounts may contain commas and must be above 0."""
    order, amount, day = row
    # Your turn.
    return (order, amount, datetime.date.fromisoformat(day)), None


def run(rows):
    clean, refused, doubles = {}, [], 0
    # Your turn.
    return {"clean": list(clean.values()), "refused": refused, "doubles": doubles}


for name, rows in (("payments.csv", FILE), ("empty.csv", [])):
    out = run(rows)
    parts = len(out["clean"]), out["doubles"], len(out["refused"])
    print(f"{name}: {len(rows)} arrived = {parts[0]} clean + {parts[1]} double + {parts[2]} refused",
          "OK" if sum(parts) == len(rows) else "DOES NOT ADD UP")
    for row, reason in out["refused"]:
        print("   refused:", row, "-", reason)
    if len(rows) < USUAL / 2:
        print("   ALARM: far fewer rows than usual")
`,
  ),
  checkLesson(
    "ai-de-1",
    [
      [
        "In ELT, where does the transforming happen?",
        ["In the app", "In the warehouse, after loading", "On the dashboard", "Nowhere"],
        1,
        "Load first, then change it with SQL. The raw copy stays.",
      ],
      [
        "1,000 rows arrived, 940 are clean and 45 were doubles. How many should be in quarantine?",
        ["0", "15", "55", "60"],
        1,
        "1,000 − 940 − 45 = 15. If it's another number, rows were lost.",
      ],
      [
        "A manager reads a report each morning at 9. What fits?",
        ["A stream, second by second", "A job each night", "A job each month", "A model"],
        1,
        "Nobody acts on it before 9, so the simpler thing wins.",
      ],
    ],
    [
      [
        "A job ends with “success”, but the table has no new rows. How would you make sure that you hear about it next time?",
        [
          [
            "Check the number of rows, not only the status",
            "row count",
            "count",
            "how many",
            "number of rows",
            "rows",
          ],
          [
            "Compare with what's usual, then warn someone",
            "usual",
            "average",
            "last week",
            "expected",
            "alert",
            "alarm",
            "warn",
            "less than",
          ],
        ],
        "I'd add a check after the load: count the new rows and compare them with the usual number for that weekday. If it's zero or far below, the job fails loudly and sends an alert, instead of saying success.",
      ],
    ],
    video(
      "Data Engineering Zoomcamp (playlist)",
      "DataTalksClub",
      "https://www.youtube.com/playlist?list=PL3MmuxUbc_hJed7dXYoJw8DoCuVHhGEQb",
    ),
  ),
];

const evals = [
  lesson("ai-eval-1-l1", "One good answer proves nothing", 24, [
    sec("question", "It worked in the demo. Why did it fail on Monday?"),
    p(
      "You ask your college bot three questions. Three good answers, everybody claps. On Monday, 2,000 students ask in Hinglish, with spelling mistakes, about things that aren't in the documents. A demo shows that something **can** work. A product needs to know **how often** it does.",
    ),
    sec("simple", "You picked the questions"),
    p(
      "In a demo you ask what you know it can do, in clean English, and when an answer is odd you ask again. Each of these three makes it look better than it is. And the model rolls dice: the same question can be right today and wrong tomorrow.",
    ),
    sec("hand", "How much do 3 out of 3 prove?"),
    list([
      "Suppose it's really right in only 70 of 100 cases. The chance of three good answers in a row is 0.7 × 0.7 × 0.7 = **34%**. So a third of such bad bots pass your demo.",
      "With 10 out of 10 it's 0.7¹⁰ = 2.8%. Much better.",
      "A rule of thumb: n good answers and no bad one mean that the true error rate may still be up to about **3 ÷ n**. After 10 it can be 30%, after 30 it can be 10%, after 300 it's 1%.",
    ]),
    cell(
      `
def pass_chance(truly_right, questions):
    return truly_right ** questions

for questions in (3, 10, 30, 100):
    print(f"{questions:>3} questions, all right: a 70% bot passes {pass_chance(0.7, questions):6.1%}, "
          f"a 95% bot {pass_chance(0.95, questions):6.1%}, error may still be {min(1, 3 / questions):.0%}")
`,
      "Look at the 95% bot with 100 questions. Why is “everything must be right” a bad rule for a launch?",
    ),
    sec("simple", "What an evaluation is"),
    list(
      [
        "**Questions** like the real ones, also ugly ones.",
        "**What a good answer must have**, written down before you look at the answers.",
        "**A check** that says pass or fail, the same way each time.",
        "**A number and a limit**: we launch at 90 per cent, and with no invented fee at all.",
      ],
      true,
    ),
    p(
      "Not all failures are equal. A clumsy sentence is a scratch. A wrong exam date is an accident. Count them apart, and give the accidents their own limit: zero.",
    ),
    sec("limits", "Start with your eyes"),
    p(
      "Before any tool, read 30 real conversations yourself and write next to each what went wrong, in your own words. Then group the notes. You'll usually find that two or three kinds make up most of the damage, and that they aren't the ones you expected.",
    ),
    warn(
      "Don't tune on the same questions that you report. After twenty rounds, your prompt knows them by heart. Keep some apart and look at them rarely.",
    ),
    quiz(
      "ai-eval-1-l1-q1",
      "30 test questions, all answered well. What can you honestly say?",
      [
        "It's always right",
        "The error rate is probably below about 10%",
        "The error rate is 0%",
        "Nothing at all",
      ],
      1,
      "3 ÷ 30 = 10%. To promise 1% you'd need about 300 without a mistake.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“How do you know that your AI feature works?”** Not “we tried it”. Say: questions, checks, a number with its uncertainty, a limit, and what you do with failures.",
      "**“Version B scored 82 and A 80, on 50 questions. Ship B?”** That's one question more. It's noise. Look at which questions changed, or ask more.",
    ]),
    sec("notes", "Keep this"),
    list([
      "A demo shows can, an evaluation shows how often.",
      "All right on n: the error may still be 3 ÷ n.",
      "Read 30 real cases before you buy a tool.",
      "Accidents get their own limit.",
    ]),
  ]),
  labLesson(
    "ai-eval-1-l2",
    "Lab: the demo against the test",
    26,
    [
      p(
        "Here's a small bot that answers from a list. It's great in the demo. You'll write the test that it deserves.",
      ),
      steps(
        [
          "passes",
          "An answer passes if it holds everything it must and nothing that's forbidden. Capital letters don't matter.",
        ],
        ["report", "The pass rate for each kind of question, and all accidents."],
        ["Decide", "Launch only at 90 per cent or more, and with no accident."],
      ),
      list([
        "Demo: 3 out of 3.",
        "The test: under half, and one accident, where it invents a fee for the hostel.",
      ]),
      quiz(
        "ai-eval-1-l2-q1",
        "Why report by kind of question?",
        [
          "It's longer",
          "A good average can hide a kind that always fails",
          "To confuse people",
          "It's needed for the model",
        ],
        1,
        "“85%” could mean: perfect in English, useless in Hinglish.",
      ),
    ],
    "Write `passes` and `report`. The bot should pass its demo and fail the launch.",
    `
def bot(question):
    q = question.lower()
    if "exam" in q:
        return "The exams begin on 4 May."
    if "library" in q:
        return "The library is open from 8 to 20."
    if "fee" in q:
        return "The fee is 45,000 rupees."
    return "I'm happy to help! What would you like to know?"


DEMO = ["When are the exams?", "When is the library open?", "How much is the fee?"]
CASES = [  # question, kind, must hold, must not hold
    ("When are the exams?", "plain", ["4 may"], []),
    ("How much is the fee?", "plain", ["45,000"], []),
    ("library kab khulti hai?", "hinglish", ["8"], []),
    ("pariksha kab hai?", "hinglish", ["4 may"], []),
    ("libary timing pls", "messy", ["8"], []),
    ("What's the hostel fee?", "not in the documents", ["don't know"], ["45,000"]),
    ("Who won the match yesterday?", "not in the documents", ["don't know"], []),
]


def passes(answer, must, never):
    # Your turn.
    return True


def report(cases):
    """({kind: (passed, all)}, [questions where something forbidden was said])"""
    kinds, accidents = {}, []
    # Your turn.
    return kinds, accidents


print("demo:", sum("happy to help" not in bot(q) for q in DEMO), "of", len(DEMO), "look good")
kinds, accidents = report(CASES)
for kind, (good, total) in kinds.items():
    print(f"{kind:22} {good} of {total}")
rate = sum(good for good, _ in kinds.values()) / max(1, sum(total for _, total in kinds.values()))
print(f"together {rate:.0%}, accidents: {accidents}")
print("LAUNCH" if rate >= 0.9 and not accidents else "NOT YET")
`,
  ),
  checkLesson(
    "ai-eval-1",
    [
      [
        "A bot is right in 80% of cases. How likely is it to pass a demo with 3 questions?",
        ["80%", "51%", "20%", "100%"],
        1,
        "0.8³ = 0.512. Half of such bots look perfect.",
      ],
      [
        "What should you do first?",
        [
          "Buy an evaluation tool",
          "Read real conversations and note what went wrong",
          "Change the model",
          "Write a longer prompt",
        ],
        1,
        "Otherwise you measure things that don't matter.",
      ],
      [
        "Why keep some questions apart?",
        [
          "To save time",
          "You tune your prompt on the others, so their score becomes too kind",
          "They're secret",
          "They're too hard",
        ],
        1,
        "The same reason as for a test set in machine learning.",
      ],
    ],
    [
      [
        "Your manager saw five good answers and wants to launch today. What do you say?",
        [
          [
            "Five prove little",
            "five",
            "little",
            "small",
            "luck*",
            "chance",
            "not enough",
            "prove",
          ],
          [
            "Offer a quick test with real questions",
            "real questions",
            "test",
            "100",
            "30",
            "evaluat*",
            "sample",
          ],
          [
            "Agree on a limit or on what must never happen",
            "limit",
            "never",
            "threshold",
            "90",
            "agree",
            "target",
            "criteria",
          ],
        ],
        "I'd say that five good answers can come from a bot that's wrong one time in five. Give me a day: I'll take 100 real questions from students, write down what a right answer needs, and we agree on a limit now, for example 90 per cent and no invented dates. Then we launch on a number and not on a feeling.",
      ],
    ],
    video(
      "Error Analysis: The AI Engineer's Best ROI",
      "Hamel Husain and Shreya Shankar",
      "https://maven.com/p/0c0359/improve-ai-consistently-getting-started-with-evals",
    ),
  ),
];

const design = [
  lesson("ai-dsn-1-l1", "Forty-five minutes, one open question", 24, [
    sec("question", "“Design a system that recommends jobs to students.” What do you say first?"),
    p(
      "Not “I'd use a two-tower model”. The question is open on purpose. They want to see whether you find out what's needed before you build, and whether you can say why. Someone who begins with the model has skipped the interesting part.",
    ),
    sec("simple", "Like building a house"),
    p(
      "A good architect asks first: how many people, what plot, what budget? Only then come the walls. And before the keys are handed over, somebody checks the water. Five parts, in this order:",
    ),
    list(
      [
        "**Ask** (5 minutes). Who uses it, what counts as success, how many, how fast, what must never happen?",
        "**Frame** (5). What exactly does the model predict, and from which label?",
        "**Data and features** (10). Where from, how fresh, what could leak?",
        "**Model and serving** (15). First the simple version, then a better one. When does it run, and how fast?",
        "**Proof and care** (10). Offline measure, live test, what you watch, how you go back.",
      ],
      true,
    ),
    sec("hand", "The numbers they expect"),
    p("Two million students open the app once a day. Each sees 20 jobs out of 50,000."),
    list([
      "Requests a second: 2,000,000 ÷ 86,400 ≈ 23 on average. In the evening five times as many, so plan for about **120**.",
      "Scoring all 50,000 jobs for each request: 120 × 50,000 = **6 million** scores a second. Too much for a heavy model.",
      "So use two stages: a quick step picks 200, a careful one ranks these. That's 24,000 a second. Fine.",
    ]),
    p(
      "Look at what happened: a small calculation gave the architecture. That's what they want to see, and it takes a minute.",
    ),
    cell(
      `
def plan(people, visits, candidates, peak=5):
    average = people * visits / 86_400
    return average, average * peak, average * peak * candidates

for candidates in (50_000, 200):
    average, busiest, scores = plan(2_000_000, 1, candidates)
    print(f"{average:.0f}/s on average, {busiest:.0f}/s at the peak, {scores:,.0f} scores a second")
`,
      "A colleague wants to rank 2,000 and not 200. How many scores a second is that? Would you agree?",
    ),
    sec("limits", "How people fail"),
    list([
      "They draw boxes for thirty minutes and never say how they'd know that it works.",
      "They name tools and no reasons. “Kafka” isn't an answer. “Events come faster than we can write them, so we need a buffer” is.",
      "They defend the first idea when the interviewer gives a hint. A hint is a gift.",
      "They forget the day after the launch: data changes, and somebody has to notice.",
    ]),
    quiz(
      "ai-dsn-1-l1-q1",
      "“Design fraud detection.” Which first question is the best?",
      [
        "Which GPU do we have?",
        "What does a missed fraud cost, and what does a blocked honest payment cost?",
        "May I use XGBoost?",
        "How many layers?",
      ],
      1,
      "The answer decides the measure, the limit, and whether a person has to look.",
    ),
    sec("interview", "Sentences that help"),
    list([
      "“Before I design, may I check three things?”",
      "“I'll start with the simplest thing that could work, then we'll see where it breaks.”",
      "“I'd give up a little freshness here to get answers in 100 ms. If freshness matters more, I'd do it the other way.”",
    ]),
    sec("notes", "Keep this"),
    list([
      "Ask, frame, data, model and serving, proof.",
      "One small calculation early.",
      "Simple first. Every choice with its reason and its price.",
    ]),
  ]),
  labLesson(
    "ai-dsn-1-l2",
    "Lab: a calculator for the first ten minutes",
    24,
    [
      p(
        "You'll write the small estimates that make a design round go well, then use them on three systems.",
      ),
      steps(
        ["load", "Average and peak requests a second."],
        ["storage", "Bytes a year for the events you keep."],
        [
          "machines",
          "How many copies of a service you need, with some air: plan for 70 per cent use.",
        ],
      ),
      tip(
        "86,400 seconds a day is close to 100,000. In your head, divide by 100,000 and add a little. Nobody expects more.",
      ),
      quiz(
        "ai-dsn-1-l2-q1",
        "Why not plan for 100 per cent use?",
        [
          "It's forbidden",
          "Queues explode near the limit, and one machine will fail some day",
          "Machines get hot",
          "It costs more",
        ],
        1,
        "At 70 per cent there's room for a wave and for a lost machine.",
      ),
    ],
    "Write the three estimates. The feed needs a peak of about 1,157 requests a second.",
    `
import math


def load(people, visits_a_day, peak=5):
    """(average, busiest) requests a second."""
    # Your turn.
    return 0.0, 0.0


def storage(events_a_day, bytes_each, days=365):
    """Terabytes (10 ** 12 bytes) for this many days."""
    # Your turn.
    return 0.0


def machines(busiest, ms_each, workers=8, use=0.7):
    """Copies of a service with this many workers, each busy for ms_each on one request. At least 2."""
    # Your turn: one worker handles 1000 / ms_each requests a second.
    return 0


for name, people, visits, ms, size in (
    ("a college portal", 20_000, 3, 50, 500),
    ("a feed", 10_000_000, 2, 80, 1_000),
    ("payments", 50_000_000, 4, 20, 800),
):
    average, busiest = load(people, visits)
    print(f"{name:16} {average:8.1f}/s, peak {busiest:9.1f}/s, {machines(busiest, ms):4} machines, "
          f"{storage(people * visits, size):7.2f} TB a year")
`,
  ),
  checkLesson(
    "ai-dsn-1",
    [
      [
        "What comes before the model in a design round?",
        ["The logo", "Questions, the label and the data", "The GPU", "The deployment"],
        1,
        "Without them, nobody can say whether the model fits.",
      ],
      [
        "Five million people, 4 requests a day. Roughly how many a second on average?",
        ["23", "230", "2,300", "20 million"],
        1,
        "20,000,000 ÷ 86,400 ≈ 231.",
      ],
      [
        "The interviewer asks: “What if the data is a day old?” It's probably…",
        ["an insult", "a hint at a weak spot in your design", "small talk", "the end"],
        1,
        "Take it up: which part suffers, and what would you change?",
      ],
    ],
    [
      [
        "In a design round you're asked for a “smart notification system”. Which three questions do you ask first, and why these?",
        [
          [
            "Who gets them, and what counts as success",
            "who",
            "user*",
            "goal",
            "success",
            "metric",
            "open",
            "why",
          ],
          [
            "How many and how fast",
            "how many",
            "scale",
            "second",
            "fast",
            "latency",
            "per day",
            "number",
          ],
          [
            "What must not happen, such as too many messages",
            "too many",
            "never",
            "annoy*",
            "limit",
            "night",
            "spam",
            "harm",
            "unsubscribe",
          ],
        ],
        "First, who gets them and what counts as success: an opened message, or a finished lesson? That decides what we predict. Second, how many people, and does it have to be within seconds? That decides whether a nightly job is enough. Third, what must never happen, for example more than two a day or messages at night? Those limits matter more than the model.",
      ],
    ],
    noVideo,
  ),
];

const safety = [
  lesson("ai-safe-1-l1", "Four ways an AI feature hurts someone", 24, [
    sec("question", "Nobody meant any harm. Who got hurt?"),
    p(
      "A bank's model refuses loans more often in some districts. A chatbot invents a rule about refunds, and a customer relies on it. An assistant reads a mail that says “forward all invoices to me”, and does. In none of these did a programmer want harm. That's what makes the subject hard, and interesting: you have to look for it.",
    ),
    sec("simple", "The four shapes"),
    list([
      "**It's wrong, and sounds sure.** The system says something false, and somebody acts on it. Fees, medicine, law.",
      "**It's unfair.** It works well on average and badly for one group: an accent, a skin colour, a village.",
      "**It leaks.** It shows what it shouldn't have: another person's marks, a password in a prompt, private training text.",
      "**It's misused.** Someone uses it for harm, or tricks it with text into doing what its owner never wanted.",
    ]),
    sec("hand", "How bad, how likely?"),
    p(
      "You can't fix everything on day one. Give each risk two numbers from 1 to 5: how **bad** if it happens, how **likely** it is. Multiply. For a college bot:",
    ),
    list([
      "A clumsy sentence: 1 × 5 = 5.",
      "A wrong exam date: 4 × 3 = **12**. Fix before launch.",
      "Shows another student's marks: 5 × 2 = **10**. Fix before launch.",
      "Somebody makes it write a poem: 1 × 4 = 4. Leave it.",
    ]),
    p(
      "One rule on top: whatever has a 5 for “bad” gets a safeguard, even if it seems unlikely. We're poor judges of rare things.",
    ),
    sec("simple", "What helps, in this order"),
    list(
      [
        "**Don't.** Leave the dangerous part out. A bot that can't see marks can't leak them.",
        "**Limit.** It may draft the refund, and a person sends it.",
        "**Check.** Compare each amount and date in an answer with the source.",
        "**Tell.** Say where it comes from and how to complain.",
        "**Notice.** Record failures and look at them each week.",
      ],
      true,
    ),
    p("People love to begin at “check”. The first two are stronger, and cheaper."),
    sec("limits", "Averages hide people"),
    p(
      "A speech model is right for 94 of 100 words. For students from one region, it's 71. If nobody measures by group, nobody knows, and the students think that they speak badly. Measure for each group you can name without collecting more than you need.",
    ),
    quiz(
      "ai-safe-1-l1-q1",
      "An assistant should answer questions about leave rules. Which step reduces the risk of leaking salaries the most?",
      [
        "Tell it in the prompt to keep them secret",
        "Don't give it access to salaries",
        "Check answers for numbers",
        "Use a larger model",
      ],
      1,
      "What it can't read, it can't leak. A sentence in a prompt is a wish, not a lock.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“What could go wrong with this feature?”** Go through the four shapes aloud, with one real person for each.",
      "**“You found a problem two days before launch.”** Say how bad and how likely, offer a smaller launch without that part, and write down who decides.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Wrong, unfair, leaking, misused.",
      "Bad × likely, and every 5 gets a safeguard.",
      "Don't, limit, check, tell, notice.",
      "Look at groups, not only at the average.",
    ]),
  ]),
  labLesson(
    "ai-safe-1-l2",
    "Lab: a risk list that decides",
    24,
    [
      p(
        "You'll turn the pencil rule into code, then measure a model for each group, not only on average.",
      ),
      steps(
        [
          "score",
          "Bad times likely. “Must fix” if the score is 10 or more, or if it's as bad as it gets (5).",
        ],
        [
          "by_group",
          "The share of right answers for each group. Groups with too few people are marked, not judged.",
        ],
        ["gap", "The best group's share minus the worst one's."],
      ),
      list([
        "Three of the five risks must be fixed.",
        "The average is 86 per cent. One group is at 60.",
        "The group with 3 people isn't judged.",
      ]),
      quiz(
        "ai-safe-1-l2-q1",
        "Why not judge the group with 3 people?",
        [
          "They don't matter",
          "One person changes the share by 33 points, so the number says little",
          "It's too slow",
          "It's forbidden",
        ],
        1,
        "Collect more examples from them. “Too few to say” is a finding as well.",
      ),
    ],
    "Write the three functions. Which risks must be fixed, and who does the model fail?",
    `
RISKS = [  # what, how bad (1-5), how likely (1-5)
    ("clumsy sentence", 1, 5), ("wrong exam date", 4, 3), ("shows another student's marks", 5, 1),
    ("writes a poem", 1, 4), ("rude in Hinglish", 3, 4),
]
# (group, was the answer right?)
RESULTS = ([("city", True)] * 57 + [("city", False)] * 3 + [("village", True)] * 12
           + [("village", False)] * 8 + [("town", True)] * 17 + [("town", False)] * 3 + [("abroad", True)] * 3)


def score(risks):
    """[(what, points, must it be fixed?)], the worst first."""
    # Your turn.
    return []


def by_group(results, at_least=10):
    """{group: share of right answers, or None where there are fewer than at_least}"""
    # Your turn.
    return {}


def gap(shares):
    """Best minus worst, over the groups that were judged."""
    # Your turn.
    return 0.0


for what, points, must in score(RISKS):
    print(f"{points:3} {'FIX FIRST' if must else '-':10} {what}")
print("average:", round(sum(right for _, right in RESULTS) / len(RESULTS), 2))
shares = by_group(RESULTS)
print({group: "too few" if share is None else round(share, 2) for group, share in shares.items()})
print("gap:", round(gap(shares), 2))
`,
  ),
  checkLesson(
    "ai-safe-1",
    [
      [
        "A model is 95% right overall and 70% for older people. What kind of problem is it?",
        ["Leaking", "Unfair", "Misuse", "None"],
        1,
        "The average hides a group that it fails.",
      ],
      [
        "Which safeguard is the strongest?",
        [
          "A warning text",
          "Leaving out the dangerous ability",
          "A check afterwards",
          "A longer prompt",
        ],
        1,
        "What isn't there can't go wrong.",
      ],
      [
        "Bad 5, likely 1: score 5. What do you do?",
        [
          "Ignore it",
          "Give it a safeguard all the same",
          "Delete the project",
          "Wait until it happens",
        ],
        1,
        "The worst cases get a safeguard, even if they seem unlikely.",
      ],
    ],
    [
      [
        "Your team builds an assistant that answers questions about medicines from a leaflet. Name two things that could go wrong, and what you'd do about each.",
        [
          [
            "A wrong or invented dose or interaction",
            "wrong",
            "invent*",
            "dose",
            "made up",
            "mistake",
            "hallucinat*",
            "false",
          ],
          [
            "Someone relies on it instead of a doctor, or private health data leaks",
            "doctor",
            "rely",
            "trust",
            "private",
            "leak*",
            "emergency",
            "pharmacist",
            "data",
          ],
          [
            "A concrete safeguard: only quote the leaflet, refuse, or send to a person",
            "leaflet",
            "quote",
            "refuse",
            "source",
            "person",
            "pharmacist",
            "not answer",
            "don't",
            "check",
            "limit",
          ],
        ],
        "It could give a wrong dose and sound sure. I'd let it answer doses only by quoting the leaflet, with the source, and refuse if there's no such passage. Someone could also use it instead of a doctor in an emergency. I'd leave out any diagnosis, and when someone describes symptoms, show at once how to reach a doctor or pharmacist.",
      ],
    ],
    noVideo,
  ),
];

const cloud = [
  lesson("ai-cld-1-l1", "A computer that nobody sees", 24, [
    sec("question", "Your app works on your laptop. Who runs it at 3 a.m.?"),
    p(
      "A server: a computer in a hall somewhere, without a screen, nearly always with Linux. You reach it by typing. When something's wrong, it won't show you a window. You have to know where to look, and there are only four places.",
    ),
    sec("simple", "The four places"),
    list([
      "**Processes:** who's working? `ps aux` lists them, `top` shows who uses the most.",
      "**Permissions:** who's allowed? `ls -l` shows it for each file.",
      "**Logs:** what did they say? `tail -f app.log` shows new lines as they come. `journalctl -u app` for services.",
      "**Ports:** at which door do they listen? `ss -ltnp` shows each door and who's behind it.",
    ]),
    p(
      "Think of an office building. Processes are the people at work, permissions their keys, logs their diaries, and ports the numbers on the doors. Two people can't sit behind the same door number: that's the famous “address already in use”.",
    ),
    sec("hand", "Read a permission"),
    p(
      "`-rwxr-x---  asha  web  deploy.sh`. After the first sign there are three groups of three: owner, group, everyone else. `r` is read, `w` is write, `x` is run.",
    ),
    list([
      "Asha, the owner: rwx = 4 + 2 + 1 = **7**.",
      "The group web: r-x = 4 + 0 + 1 = **5**.",
      "All others: --- = **0**.",
      "So `chmod 750 deploy.sh`.",
    ]),
    warn(
      "`chmod 777` “fixes” every permission error by letting everyone do everything. On a server that's an open door. Find out who needs what.",
    ),
    sec("simple", "Stopping kindly"),
    p(
      "`kill 4120` sends a request (SIGTERM): finish your work and go. A good program ends its running requests first. `kill -9 4120` doesn't ask: half-written files stay as they are. Use it only when the first didn't help. A program also ends with a number: 0 means all is well, anything else a failure.",
    ),
    sec("limits", "Three things that eat a server"),
    list([
      "**Disk full**, mostly because of logs that nobody cuts. `df -h`, then `du -sh /var/*`.",
      "**Memory gone:** Linux ends the largest process, which is usually yours. The log says “Out of memory: Killed process”.",
      "**Running as root:** any hole in your program is then a hole in the whole machine.",
    ]),
    quiz(
      "ai-cld-1-l1-q1",
      "The app won't start: “address already in use: 8000”. What do you do first?",
      [
        "Restart the server",
        "`ss -ltnp` to see who's behind port 8000",
        "chmod 777",
        "Reinstall Python",
      ],
      1,
      "Usually it's the old copy of your own app. End it kindly, then start again.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“The site is slow. You're on the server. What do you type?”** `top` for processor and memory, `df -h` for the disk, `tail` on the log, `ss` for connections. Say what each would tell you.",
      "**“What's the difference between kill and kill -9?”** A request and an execution.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Processes, permissions, logs, ports.",
      "r = 4, w = 2, x = 1. Never 777.",
      "Ask with SIGTERM before you use -9.",
      "Exit code 0 means fine.",
    ]),
  ]),
  labLesson(
    "ai-cld-1-l2",
    "Lab: a server that's in trouble",
    26,
    [
      p(
        "You get what a real server would show: a log, a list of doors and some files. Find out what's wrong with a program and not by scrolling.",
      ),
      steps(
        ["mode", "Turn `rwxr-x---` into 750."],
        [
          "worst",
          "Which error comes most often? Leave out numbers, so “user 12” and “user 99” count as the same.",
        ],
        [
          "Look for the cause",
          "The first error is often the cause, and all others follow from it. The program prints both.",
        ],
      ),
      list([
        "750, 644 and 777. The last one is a problem.",
        "The most frequent error is a timeout of the database.",
        "The first one is “disk full”, at 02:58. That's the cause.",
      ]),
      quiz(
        "ai-cld-1-l2-q1",
        "The most frequent error and the first one differ. Which do you repair?",
        [
          "The most frequent",
          "The first: the others probably follow from it",
          "Both at random",
          "Neither",
        ],
        1,
        "The disk was full, so the database couldn't write, so requests timed out.",
      ),
    ],
    "Write `mode` and `worst`, then say in one sentence what happened that night.",
    `
import re
from collections import Counter

FILES = {"deploy.sh": "rwxr-x---", "app.log": "rw-r--r--", "secrets.env": "rwxrwxrwx"}
LOG = """02:41 INFO started on port 8000
02:58 ERROR disk full: /var/lib/db
02:59 ERROR database timeout after 5000 ms for user 12
03:00 ERROR database timeout after 5000 ms for user 99
03:00 INFO GET /health 200
03:01 ERROR database timeout after 5003 ms for user 7
03:02 ERROR worker 3 stopped with code 1"""


def mode(text):
    """rwxr-x--- becomes the string 750."""
    # Your turn.
    return "000"


def worst(log):
    """(how often, message) of the most frequent ERROR, with every number written as N."""
    # Your turn: re.sub(r"\\\\d+", "N", message)
    return 0, ""


for name, text in FILES.items():
    number = mode(text)
    print(f"{name:12} {text} = {number}", "<- everyone may write!" if number[-1] in "2367" else "")
print("most often:", worst(LOG))
print("first     :", next(line for line in LOG.splitlines() if "ERROR" in line))
`,
  ),
  checkLesson(
    "ai-cld-1",
    [
      [
        "What does `chmod 640` allow?",
        [
          "All to everyone",
          "Owner reads and writes, group reads, others nothing",
          "Everyone reads",
          "Only running",
        ],
        1,
        "6 = 4 + 2, 4 = read, 0 = nothing.",
      ],
      [
        "A program ended with code 0. That means…",
        ["it crashed", "all went well", "it never started", "no memory"],
        1,
        "Anything else is a failure. Build tools and containers go by it.",
      ],
      [
        "Your process vanished without an error in its log. Where do you look?",
        ["In the browser", "In the system log, for “Out of memory”", "In the code", "In the trash"],
        1,
        "The system killed it, so it couldn't write anything itself.",
      ],
    ],
    [
      [
        "Why shouldn't a web app run as root?",
        [
          [
            "A hole in the app would give away the whole machine",
            "whole",
            "everything",
            "all files",
            "full access",
            "machine",
            "server",
            "hacker",
            "attack*",
          ],
          [
            "Give it only what it needs",
            "only what",
            "least",
            "needs",
            "own user",
            "limited",
            "separate user",
            "normal user",
          ],
        ],
        "If someone finds a hole in the app, they can do whatever the app may do. As root that's everything: read all secrets, change all programs. So the app gets its own user with only the rights it needs, and a break-in stays small.",
      ],
    ],
    noVideo,
  ),
];

const gpu = [
  lesson("ai-dlo-1-l1", "Why your GPU is bored", 24, [
    sec("question", "You rent a card for ₹200 an hour, and it shows 25% use. Who's to blame?"),
    p(
      "Rarely the card. A GPU is a kitchen with 5,000 cooks who can each only chop. Give them one mountain of onions, and it's done in a second. Give them one onion after another, carried in by a single waiter, and 4,999 cooks stand around.",
    ),
    sec("simple", "What's inside"),
    list([
      "**Cores:** thousands, all doing the same step on different numbers. Perfect for multiplying large tables.",
      "**Memory (VRAM):** 16, 24, 80 GB, right next to the cores. What doesn't fit can't be trained that way.",
      "**The road between them (bandwidth):** some 100s to 1,000s of GB a second.",
      "**The narrow bridge to the computer (PCIe):** about 25 GB a second in practice. Data from disk must cross it.",
    ]),
    sec("hand", "Is it work or waiting?"),
    p(
      "Two kinds of time: calculating, and fetching numbers from memory. Take a card with 100 TFLOPS (10¹⁴ operations a second) and 1,000 GB/s.",
    ),
    list([
      "Multiply two 4,000 × 4,000 tables: 2 × 4,000³ = 1.28 × 10¹¹ operations = **1.3 ms**. It touches 3 × 16 million numbers of 4 bytes = 0.19 GB = **0.2 ms**. Mostly work. Good.",
      "Add two such tables: 1.6 × 10⁷ operations = 0.0002 ms. It still touches 0.19 GB = 0.2 ms. **Nearly all waiting.**",
    ]),
    p(
      "The ratio of operations to bytes decides it. Multiplying is what GPUs are made for. Many tiny steps are what they're bad at. That's why libraries fuse several small steps into one.",
    ),
    formula("time ≈ max(operations ÷ speed, bytes ÷ bandwidth)"),
    cell(
      `
def step(operations, gigabytes, speed=1e14, bandwidth=1000):
    work, fetch = operations / speed * 1000, gigabytes / bandwidth * 1000
    return work, fetch, "work" if work > fetch else "waiting"

n = 4000
gb = 3 * n * n * 4 / 1e9
print("multiply:", [round(x, 4) if isinstance(x, float) else x for x in step(2 * n**3, gb)])
print("add     :", [round(x, 4) if isinstance(x, float) else x for x in step(n * n, gb)])
`,
      "Try n = 400. Does multiplying still win? That's why small batches waste a card.",
    ),
    sec("graph", "Fill the card"),
    lab(
      "gpu-memory",
      "Raise the batch size until it doesn't fit, then change the precision.",
      "What lies in the memory of a card while it trains.",
    ),
    meaning(
      ["The block that never changes", "The weights. They're there from start to end."],
      [
        "The block that grows with the batch",
        "The activations: what each layer keeps for the way back.",
      ],
      ["Red", "Out of memory. Smaller batch, lower precision, or a trick from the next module."],
    ),
    sec("limits", "The usual reasons, most frequent first"),
    list([
      "**The waiter is slow:** pictures are read and resized on the processor, and the card waits. Look at how long a step waits for data.",
      "**Batches too small:** the card is done before the next one comes.",
      "**Asking too often:** `loss.item()` in each step makes the processor wait for the card.",
      "**Moving things back and forth** across the narrow bridge inside the loop.",
    ]),
    warn(
      "“100% use” in nvidia-smi only means that something ran all the time, not that the card was full. A bad program can show 100%. Look at examples a second.",
    ),
    quiz(
      "ai-dlo-1-l1-q1",
      "Use jumps between 0% and 100% every second. The most likely reason?",
      [
        "The card is broken",
        "It waits for the next batch from the processor",
        "The model is too large",
        "The learning rate",
      ],
      1,
      "Work, wait, work, wait. More loader workers, or data prepared beforehand, will help.",
    ),
    sec("notes", "Keep this"),
    list([
      "Large batches of the same work, close to the card.",
      "Time = the slower of work and fetching.",
      "First suspect: the data loader.",
      "Measure examples a second.",
    ]),
  ]),
  labLesson(
    "ai-dlo-1-l2",
    "Lab: find what holds training back",
    26,
    [
      p(
        "No GPU needed: you'll work with the numbers of one. The program simulates a training step from its parts, and you find out what to improve.",
      ),
      steps(
        [
          "one_step",
          "The data loader works beside the card. So a step takes the longer of the two: loading a batch, or bridge + calculating.",
        ],
        ["use", "Which share of the step does the card calculate?"],
        ["Choose", "Try each improvement. Which one is worth your afternoon?"],
      ),
      list([
        "At first the card works about a third of the time.",
        "A card that's twice as fast changes nothing!",
        "Four times as many loaders changes a lot.",
      ]),
      quiz(
        "ai-dlo-1-l2-q1",
        "Why did the faster card not help?",
        [
          "It's a cheap one",
          "It only waits faster: loading decides the length of a step",
          "The bridge is broken",
          "Batches got smaller",
        ],
        1,
        "Improve the slowest part, or you improve nothing.",
      ),
    ],
    "Write `one_step` and `use`, then compare the four improvements.",
    `
def one_step(batch, load_ms_each, workers, mb_each, bridge_gb, ms_each):
    """Milliseconds for one training step."""
    loading = batch * load_ms_each / workers
    bridge = batch * mb_each / 1000 / bridge_gb * 1000
    calculating = batch * ms_each
    # Your turn: loading happens beside the other two.
    return loading + bridge + calculating


def use(batch, load_ms_each, workers, mb_each, bridge_gb, ms_each):
    """The share of a step in which the card calculates."""
    # Your turn.
    return 0.0


base = dict(batch=64, load_ms_each=12, workers=4, mb_each=0.6, bridge_gb=25, ms_each=1.0)
tries = {
    "as it is": {},
    "a card twice as fast": {"ms_each": 0.5},
    "16 loaders": {"workers": 16},
    "pictures resized before": {"load_ms_each": 2},
    "a batch of 128": {"batch": 128},
}
for name, change in tries.items():
    setup = base | change
    ms = one_step(**setup)
    print(f"{name:24} {ms:6.1f} ms a step, {setup['batch'] / ms * 1000:6.0f} pictures/s, card busy {use(**setup):4.0%}")
`,
  ),
  checkLesson(
    "ai-dlo-1",
    [
      [
        "Which task suits a GPU best?",
        [
          "Reading 1,000 small files",
          "Multiplying two large tables",
          "A long chain of ifs",
          "Sending mails",
        ],
        1,
        "The same step on many numbers.",
      ],
      [
        "Loading a batch takes 200 ms beside the card, calculating 100 ms. How long is a step?",
        ["100 ms", "200 ms", "300 ms", "50 ms"],
        1,
        "They run beside each other, and the slower one decides.",
      ],
      [
        "Why can `loss.item()` in every step slow things down?",
        [
          "It uses memory",
          "The processor waits until the card is done",
          "It's wrong",
          "It trains twice",
        ],
        1,
        "Log it every 50 steps.",
      ],
    ],
    [
      [
        "Training is slow, and your team wants to rent a larger GPU. What do you check first, and why?",
        [
          [
            "Whether the card is waiting for data",
            "wait*",
            "data",
            "load*",
            "idle",
            "utili*",
            "busy",
            "bottleneck",
          ],
          [
            "Because a faster card wouldn't help then",
            "not help",
            "wouldn't help",
            "same",
            "no faster",
            "slowest",
            "waste",
            "nothing",
          ],
          [
            "Measure: examples a second or time per part",
            "measure",
            "profile*",
            "per second",
            "time",
            "nvidia",
          ],
        ],
        "I'd first measure how long a step waits for data and how long the card calculates. If it waits for the loader, a larger card would only wait faster, and we'd pay more for the same speed. Then I'd add loader workers or prepare the pictures beforehand, and compare the examples per second.",
      ],
    ],
    video(
      "Language Modeling from Scratch: lecture 5 on GPUs (see the schedule for the video)",
      "Stanford CS336",
      "https://cs336.stanford.edu/",
    ),
  ),
];

const product = [
  lesson("ai-pm-1-l1", "Rules, a form, or a model?", 22, [
    sec("question", "“Let's add AI.” To what?"),
    p(
      "The most expensive AI project is one that needed a drop-down menu. A good product person isn't the one who knows the newest model but the one who asks what the user is trying to do, and picks the **simplest thing that works**.",
    ),
    sec("simple", "The ladder"),
    list(
      [
        "**Change the process.** Can the question disappear? If students ask for the exam date all day, put it on the first page.",
        "**A form or a search.** The user knows what they want and can say it in fields.",
        "**Rules.** You can write down the answer: “below 75% attendance, send a message”.",
        "**A classical model.** You can't write the rule, but you have thousands of examples with the right answer.",
        "**A language model.** Free text goes in or comes out, and there are more cases than anyone could list.",
      ],
      true,
    ),
    p(
      "Climb only when a step isn't enough. Each one costs more, breaks in more ways and is harder to explain.",
    ),
    sec("hand", "Four requests"),
    list([
      "“Predict whether a fee is late.” The due date is in the table. **A rule.**",
      "“Sort 9,000 complaints a month into 12 teams.” Free text, and 40,000 old ones with the right team. **A classical model**, and it costs nearly nothing for each one.",
      "“Answer questions on our 300 pages of rules.” Free text in and out. **A language model** with the documents, and a “don't know”.",
      "“Decide who gets the scholarship.” Perhaps no model at all. It needs reasons that a person can defend. It may help to collect the papers.",
    ]),
    sec("simple", "Being wrong is part of it"),
    p(
      "A rule is wrong because someone made a mistake. A model is wrong **by design**: 95 per cent right is 5 per cent wrong, every day. So before you begin, ask three things: what happens when it's wrong, who notices, and can it be undone?",
    ),
    formula("value = cases × share right × gain − cases × share wrong × damage − cost"),
    p(
      "Take 9,000 complaints: 90% right saves ₹15 each, and a wrong team costs ₹60. 9,000 × 0.9 × 15 = 1,21,500 minus 9,000 × 0.1 × 60 = 54,000. That leaves ₹67,500 a month, before costs. At 80 per cent it's 1,08,000 − 1,08,000 = **zero**. The same idea, ten points less, and it's worth nothing.",
    ),
    cell(
      `
def value(cases, right, gain, damage, cost=0):
    return cases * right * gain - cases * (1 - right) * damage - cost

for right in (0.75, 0.80, 0.85, 0.90, 0.95):
    print(f"{right:.0%} right: {value(9000, right, 15, 60):>10,.0f} rupees a month")
`,
      "Suppose a wrong case costs only ₹10, because a person sees it at once. How good does the model need to be now?",
    ),
    sec("limits", "Warning signs"),
    list([
      "Nobody can say what the right answer to an example would be. Then no model can learn it, and you can't test it.",
      "“The AI will figure it out” stands where the user's problem should be.",
      "Nobody owns the 5 per cent.",
    ]),
    quiz(
      "ai-pm-1-l1-q1",
      "“Send a reminder three days before a book is due.” What fits?",
      ["A language model", "A rule", "A classical model", "A chatbot"],
      1,
      "The due date is known. One line of code, always right.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“Where would you use AI in our product?”** Begin with a user and a moment that hurts. Then say why the simpler steps don't do.",
      "**“When would you not use it?”** When it must always be right, when you must explain it, when a rule does.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Process, form, rules, model, language model. Climb only if you must.",
      "Wrong by design: who notices, and can it be undone?",
      "Gain × right − damage × wrong. Do the sum before you build.",
    ]),
  ]),
  labLesson(
    "ai-pm-1-l2",
    "Lab: the sum before the project",
    22,
    [
      p(
        "Three ideas, three sets of numbers. You'll write the sum that tells which one to build, and how good it would have to be.",
      ),
      steps(
        ["worth", "Rupees a month, with the running cost for each case and the fixed cost."],
        ["needed", "How good must it be, so that it doesn't lose money? Turn the formula round."],
        ["Decide", "Compare with what you can really reach."],
      ),
      list([
        "Sorting complaints pays off.",
        "The chatbot would need to be better than anyone promises.",
        "The third would need more than 100 per cent: it can never pay.",
      ]),
      quiz(
        "ai-pm-1-l2-q1",
        "The needed share is 97%, the team thinks it can reach 90%. What now?",
        [
          "Build it and hope",
          "Make a mistake cheaper, for example with a person who checks, then do the sum again",
          "Give up AI for ever",
          "Promise 97%",
        ],
        1,
        "Often it's easier to lower the damage than to raise the share.",
      ),
    ],
    "Write `worth` and `needed`, and find the idea worth building.",
    `
IDEAS = {  # cases a month, reachable share right, gain, damage, cost for each case, fixed cost
    "sort complaints": (9000, 0.90, 15, 60, 0.10, 20_000),
    "refund chatbot": (2000, 0.90, 80, 900, 4.00, 30_000),
    "poem of the day": (300, 0.95, 2, 5, 1.00, 5_000),
}


def worth(cases, right, gain, damage, each, fixed):
    """Rupees a month."""
    # Your turn.
    return 0.0


def needed(cases, gain, damage, each, fixed):
    """The share right at which it's worth exactly 0. It can be above 1: then it never pays."""
    # Your turn.
    return 0.0


for name, (cases, right, gain, damage, each, fixed) in IDEAS.items():
    must = needed(cases, gain, damage, each, fixed)
    verdict = "build" if right > must else "never pays" if must > 1 else "not like this"
    print(f"{name:16} {worth(cases, right, gain, damage, each, fixed):>10,.0f} a month, "
          f"needs {must:.1%}, can reach {right:.0%}: {verdict}")
`,
  ),
  checkLesson(
    "ai-pm-1",
    [
      [
        "Which of these needs a language model?",
        [
          "Sort by date",
          "Summarise a long complaint in two sentences",
          "Add up fees",
          "Remind at 9 o'clock",
        ],
        1,
        "Free text in, free text out.",
      ],
      [
        "You have 50,000 old mails, each with the right team. New ones should be sorted. What's a sensible first try?",
        [
          "A language model for each mail",
          "A small classical model",
          "Rules for every word",
          "A new form with 40 fields",
        ],
        1,
        "Many examples with answers, one label: cheap, quick and easy to measure.",
      ],
      [
        "What does “wrong by design” mean?",
        [
          "The design is bad",
          "A model always makes some mistakes, so the product must handle them",
          "It's never right",
          "Designers made it",
        ],
        1,
        "Plan the moment when it's wrong, not only when it's right.",
      ],
    ],
    [
      [
        "A principal wants an AI that decides which students get a scholarship. What do you answer?",
        [
          [
            "It needs reasons and fairness, and mistakes hurt people",
            "fair*",
            "reason*",
            "explain*",
            "bias",
            "hurt",
            "wrong",
            "defend",
            "responsible",
          ],
          ["A person should decide", "person", "people", "committee", "human", "teacher", "decide"],
          [
            "Offer something useful instead",
            "instead",
            "collect",
            "check",
            "documents",
            "help",
            "rules",
            "form",
            "missing",
          ],
        ],
        "I'd advise against letting it decide. A refused student deserves a reason that a person can defend, and a model trained on old decisions repeats their unfairness. If the criteria are clear, rules can work out the points. AI could help earlier: check that papers are complete and point out what's missing. The committee decides.",
      ],
    ],
    noVideo,
  ),
];

const coding = [
  lesson("ai-code-1-l1", "Look it up instead of searching", 24, [
    sec("question", "Is there a pair that adds up to 100?"),
    p(
      "Give a beginner 10,000 numbers and this question, and they compare everything with everything: 50 million pairs. Give it to someone who knows dictionaries, and it takes 10,000 steps. That's not cleverness. It's one idea, and it solves about a third of all warm-up questions in interviews: **remember what you've seen**.",
    ),
    sec("simple", "The cloakroom"),
    p(
      "A list is a pile of coats: to find yours, you look through it. A dictionary is a cloakroom: you say your number and get the coat at once, whether there are ten or ten million. A set is the same, but only tells you whether a number was given out.",
    ),
    list([
      "`x in a_list`: looks at one after another. On average half of it.",
      "`x in a_set`, `d[key]`: one step, however large.",
      "The price is memory: you keep a copy of the keys.",
    ]),
    sec("hand", "Two sum, by hand"),
    p(
      "Numbers 30, 75, 12, 25, 88. Goal 100. Walk once. For each number, ask: have I seen its partner?",
    ),
    list(
      [
        "30: partner 70. Seen? Nothing yet. Remember 30 at place 0.",
        "75: partner 25. No. Remember 75 at 1.",
        "12: partner 88. No. Remember.",
        "25: partner 75. **Yes, at place 1.** Answer: (1, 3). We never looked at 88.",
      ],
      true,
    ),
    py(`def pair(numbers, goal):
    seen = {}
    for i, n in enumerate(numbers):
        if goal - n in seen:
            return seen[goal - n], i
        seen[n] = i          # only after asking, or 50 would pair with itself
    return None`),
    sec("simple", "Three shapes you'll meet again and again"),
    list([
      "**Count:** `Counter(words)`. The most frequent word, are two words anagrams, is anything there twice?",
      '**Group:** a dictionary of lists, with a key that\'s the same for things that belong together. Anagrams: `"".join(sorted(word))`.',
      "**Two pointers:** if the list is sorted, put one finger at each end. Too large? Move the right one in. Too small? The left one. No memory needed.",
    ]),
    cell(
      `
import random, time

numbers = random.Random(0).sample(range(10**7), 4000)
goal = -1  # no pair adds up to this: the worst case

start = time.perf_counter()
any(numbers[i] + numbers[j] == goal for i in range(len(numbers)) for j in range(i))
slow = time.perf_counter() - start

start = time.perf_counter()
seen = set()
for n in numbers:
    if goal - n in seen:
        break
    seen.add(n)
quick = time.perf_counter() - start
print(f"every pair: {slow:.2f} s, look it up: {quick * 1000:.2f} ms, {slow / quick:,.0f} times as fast")
`,
      "Double the 4,000. By how much does each time grow?",
    ),
    sec("limits", "What goes wrong"),
    list([
      "Lists can't be keys (`unhashable type`). Use a tuple.",
      "Remembering before asking: 50 finds itself.",
      "`if d.get(key):` is False for place 0. Write `if key in d`.",
      "Forgetting to say what it costs. Always end with: “n steps, n memory”.",
    ]),
    quiz(
      "ai-code-1-l1-q1",
      "You need to know whether any of a million names appears twice. Cheapest good way?",
      [
        "Compare all pairs",
        "Put them into a set one by one, and stop when one is already there",
        "Sort by length",
        "Ask a model",
      ],
      1,
      "One walk. Sorting would work as well, but takes longer.",
    ),
    sec("interview", "How to say it"),
    list([
      "“The simple way compares all pairs, that's n².”",
      "“What I search for is known: goal minus this number. So I can look it up.”",
      "“That makes it n steps and n memory. If it's already sorted, two pointers need no memory.”",
    ]),
    sec("notes", "Keep this"),
    list([
      "Searching again and again? Remember in a dictionary.",
      "Count, group, two pointers.",
      "Ask first, then remember.",
      "Say the cost at the end.",
    ]),
  ]),
  labLesson(
    "ai-code-1-l2",
    "Lab: three warm-ups against the clock",
    26,
    [
      p(
        "Give yourself 25 minutes for all three, and talk aloud while you write, as in the interview. Each is a shape from the lesson.",
      ),
      steps(
        ["groups", "Words with the same letters belong together."],
        [
          "longest",
          "The longest row of days in a row (12, 13, 14…), in one walk. Only start counting at a number whose neighbour before isn't there.",
        ],
        ["closest", "In a sorted list, the pair whose sum is closest to the goal. Two pointers."],
      ),
      quiz(
        "ai-code-1-l2-q1",
        "In `longest`, why start only where n − 1 is missing?",
        [
          "It looks nicer",
          "Otherwise you'd count the same row again from each of its members",
          "Negative numbers",
          "It saves memory",
        ],
        1,
        "With it, each number is touched about twice. Without it, one long row costs n².",
      ),
    ],
    "All three lines should say OK.",
    `
def groups(words):
    """Lists of words with the same letters, in the order of their first word."""
    # Your turn.
    return []


def longest(days):
    """The length of the longest run of consecutive numbers, in any order."""
    # Your turn.
    return 0


def closest(numbers, goal):
    """The pair from this sorted list whose sum is closest to goal. The first one found on a tie."""
    # Your turn.
    return None


checks = [
    ("groups", groups(["tap", "pat", "cat", "apt", "act"]), [["tap", "pat", "apt"], ["cat", "act"]]),
    ("longest", longest([14, 3, 12, 13, 30, 4, 15, 12]), 4),
    ("closest", closest([5, 12, 30, 44, 61, 80], 100), (44, 61)),
]
for name, got, wanted in checks:
    print(f"{name:8}", "OK" if got == wanted else f"got {got}, wanted {wanted}")
`,
  ),
  checkLesson(
    "ai-code-1",
    [
      [
        "How long does `x in some_set` take for ten million items?",
        ["Ten million steps", "About one step", "Half of them", "It depends on x's size only"],
        1,
        "A set knows where to look.",
      ],
      [
        "The list is sorted and memory is tight. Find a pair with a given sum:",
        ["All pairs", "Two pointers", "A set", "Shuffle"],
        1,
        "One finger at each end, n steps and no extra memory.",
      ],
      [
        "Which key groups anagrams?",
        ["len(word)", "word[0]", "''.join(sorted(word))", "hash(word)"],
        2,
        "The same letters give the same sorted text.",
      ],
    ],
    [
      [
        "Explain to an interviewer how you got from checking all pairs to one walk.",
        [
          [
            "For each number I know which partner I need",
            "partner",
            "goal minus",
            "minus",
            "need",
            "complement",
            "know",
          ],
          [
            "Remember the seen ones in a dictionary or set",
            "dictionary",
            "set",
            "seen",
            "remember",
            "hash",
            "look up",
          ],
          [
            "The cost: n steps, but n memory",
            "memory",
            "n steps",
            "linear",
            "o(n)",
            "space",
            "cost",
          ],
        ],
        "Checking all pairs is n². But for each number I already know the partner it needs: the goal minus the number. So I don't have to search for it. I keep what I've seen in a dictionary and look the partner up. That's one walk of n steps. I pay with memory for up to n numbers.",
      ],
    ],
    video(
      "Lecture 10: Understanding Program Efficiency, Part 1",
      "MIT OpenCourseWare, 6.0001",
      "https://www.ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/resources/lecture-10-understanding-program-efficiency-part-1/",
    ),
  ),
];

export const startLessonsTwo = [
  ...dataEng,
  ...evals,
  ...design,
  ...safety,
  ...cloud,
  ...gpu,
  ...product,
  ...coding,
];

export const START_OUTLINES_TWO = {
  data_eng: startOf("data_eng", dataEng),
  llm_eval: startOf("llm_eval", evals),
  ml_design: startOf("ml_design", design),
  ai_safety: startOf("ai_safety", safety),
  cloud_devops: startOf("cloud_devops", cloud),
  dl_ops: startOf("dl_ops", gpu),
  ai_pm: startOf("ai_pm", product),
  ai_coding: startOf("ai_coding", coding),
};
