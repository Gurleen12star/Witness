import { h, list, p, py, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the AI Data Engineer path: data that arrives dirty, twice, and late. */
export const dataEngineerRounds: BuiltRound[] = [
  brief({
    id: "sim-messy-marksheets",
    role: "data_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "12,000 Messy Marksheets",
    company: "Pariksha Board",
    hook: "Four districts send the same data in four styles. Clean it without inventing a single mark, and explain every row you refuse.",
    skills: ["data cleaning", "validation", "deduplication", "quality reports"],
    story: [
      "**Pariksha Board** trains a model to find schools that need help. Four districts send marksheets, each in its own style: `07/03/2026`, `2026-03-07`, “AB” for absent, marks out of 50.",
      "The last cleaning script replaced everything it didn't understand with 0. The model decided that a district was failing. Officials visited 31 schools. They were fine: the marks were written as “78/100”.",
      "You write `clean.py`. What can be understood becomes one tidy form. What can't is set aside **with the reason**. Nothing is guessed.",
    ],
    goals: [
      "The model learns from what really happened.",
      "A district can repair its file from the list of reasons.",
    ],
    must: [
      "`parse_marks(text)` returns marks out of 100 as a number, `None` for absent (`AB`, `absent`, `-`, any capitals), and raises `ValueError` for anything else. It accepts `78`, `78.5`, `39/50` (rescaled) and spaces. Marks below 0 or above the maximum are errors.",
      "`parse_date(text)` returns `YYYY-MM-DD` for `2026-03-07`, `07/03/2026` and `7-3-2026` (always **day first**). Impossible dates raise `ValueError`.",
      '`tidy_name(text)` trims, squeezes spaces and writes each word with a capital: `"  asha   RAO "` → `"Asha Rao"`.',
      '`clean(rows)` returns `(good, refused)`. Good rows are `{"roll", "name", "date", "marks"}`. Refused ones are `{"line", "reason"}`, with the line number starting at 1 and **all** problems of the row joined by `; `. The roll number is trimmed, in capitals, and mustn\'t be empty.',
      "When a roll number and date appear again: an identical row is dropped silently. A different one is refused with `conflicts with line N`, and the first stays.",
      '`report(good, refused)` returns `{"rows", "good", "refused", "absent", "share_good"}` (`rows` = good + refused, the share rounded to 3).',
    ],
    theory: [
      h("Missing, zero and wrong are three things"),
      list([
        "**Zero**: the student wrote the exam and got nothing.",
        "**Missing**: the student wasn't there.",
        "**Wrong**: we can't read what's written.",
      ]),
      p(
        "If all three become 0, the average falls and nobody can tell why. Keep missing as `None`, and send wrong back.",
      ),
      h("Refuse loudly"),
      p(
        "Dropping a bad row silently is as bad as guessing. If 400 of 3,000 rows vanish, someone has to know, and know why.",
      ),
      warn(
        "`07/03/2026` is 7 March in India and 3 July in the USA. Python can't know. Ask once, write the rule down, and never let a library guess row by row.",
      ),
      py(
        "from datetime import date\ndate(2026, 2, 30)   # ValueError: day is out of range for month",
        "Let the calendar check the date for you",
      ),
    ],
    client: [
      [
        "What AB means",
        "ab, absent, dash, missing, zero",
        "Absent. Not zero! A child who was ill didn't fail. That was the whole disaster.",
      ],
      [
        "How dates are written",
        "date, day first, month, format",
        "Day first, always. We're in Maharashtra. If you see 07/03, that's the seventh of March.",
      ],
      [
        "What to do with bad rows",
        "bad, wrong, refuse, reject, error, back",
        "Send them back to the district with the line number and what's wrong. All of it at once, please, not one mistake a week.",
      ],
      [
        "The same student twice",
        "twice, duplicate, same, repeat, again",
        "Files get sent twice, that's normal. But if the marks differ, I want to know, not to have you choose.",
      ],
    ],
    data: [
      [
        "data/marks.csv",
        "14 rows from four districts.",
        {
          roll: "Roll number.",
          date: "Exam day, in three styles.",
          marks: "Marks, in five styles.",
        },
        [
          ["roll", "name", "date", "marks"],
          ["p101", "asha  RAO", "2026-03-07", "78"],
          ["P102", "Ravi Patil", "07/03/2026", "39/50"],
          ["P103", "sana khan", "7-3-2026", "AB"],
          ["P104", "John D'Souza", "31/02/2026", "81"],
        ],
      ],
    ],
    look: ["Marks with a slash. They aren't out of 100."],
    ignore: ["Whether a name “looks right”. D'Souza and de Silva are fine."],
    traps: [
      "`nan` and `inf` are numbers for `float()`. They aren't marks.",
      "P101 sent twice, once as `78` and once as `78.0`. It's the same row.",
    ],
    examples: [
      ["39/50", "78", "39 of 50 is 78 of 100."],
      [
        "marks “seventy”, date 31/02/2026",
        "one refused row with both reasons",
        "The district repairs it once, not twice.",
      ],
    ],
    bad: [
      "marks = float(text) if text.isdigit() else 0",
      "“78/100”, “78.5” and “AB” all become 0. This one line sent inspectors to 31 schools.",
    ],
    play: [
      [
        "Ask a model to clean it",
        "Clean this CSV and return tidy rows.",
        [
          ["AB", "0", 40, 600, true],
          ["31/02/2026", "2026-03-03", 40, 600, true],
        ],
        "It returns tidy rows, some of them invented. You can't see which.",
      ],
      [
        "Ask a model to write the rules",
        "List every style of date and mark in this sample. Don't change any value.",
        [["Model", "Dates: 3 styles. Marks: whole, decimal, a/b, AB, absent, -", 70, 800]],
        "This is where a model helps: it finds the styles, and you write exact rules for them.",
      ],
    ],
    needs: [
      ["Files from the districts", ["data"], "", "Four styles."],
      ["Exact rules for each column", ["app"], "rule, parse, clean", "Not a guess."],
      ["Good rows for the model", ["data", "model"], "good, model, tidy", "One form."],
      ["Refused rows with reasons", ["check", "data"], "refuse, reason", "Nothing vanishes."],
      ["The district that repairs them", ["human"], "", "Closes the circle."],
    ],
    board: [
      [
        "data:Files from four districts",
        "app:Rules for each column",
        "data:Good rows in one form",
        "model:Finds schools to help",
      ],
      ["check:Refused rows with reasons", "human:District repairs the file"],
    ],
    arrows: [
      ["Rules for each column", "Refused rows with reasons"],
      ["District repairs the file", "Files from four districts"],
    ],
    files: {
      "main.py": `
"""Cleans one file and says what was refused. Press Run."""
import csv

from clean import clean, parse_date, parse_marks, report, tidy_name

with open("data/marks.csv", encoding="utf-8") as handle:
    ROWS = list(csv.DictReader(handle))

if __name__ == "__main__":
    good, refused = clean(ROWS)
    for row in good:
        print(row)
    print("refused:")
    for row in refused:
        print("  line", row["line"], "-", row["reason"])
    print(report(good, refused))
`,
      "clean.py": `
"""One tidy form for four styles, and a reason for every row refused."""
import re
from datetime import date


def parse_marks(text):
    # Your turn: 78, 78.5, 39/50, AB. Anything else is an error, never a 0.
    return float(text) if text.isdigit() else 0


def parse_date(text):
    return text


def tidy_name(text):
    return text


def clean(rows):
    return list(rows), []


def report(good, refused):
    return {}
`,
      "data/marks.csv": `
roll,name,date,marks
p101,asha  RAO,2026-03-07,78
P102,Ravi Patil,07/03/2026,39/50
P103,sana khan,7-3-2026,AB
P104,John D'Souza,31/02/2026,81
P105,meena joshi,07/03/2026,seventy
P106,Imran Shaikh,2026-03-07,104
 P101 ,Asha Rao,07/03/2026,78.0
P102,Ravi Patil,2026-03-07,81
,Leela Kale,2026-03-07,66
P107,om  prakash,2026-3-7,0
P108,Farida Ali,7/13/2026,nan
P109,Tara Bai,07/03/2026,absent
P110,Kiran More,07/03/2026, 45 / 50
P111,Nila Das,07/03/2026,12/0
`,
    },
    solution: {
      "clean.py": `
"""One tidy form for four styles, and a reason for every row refused."""
import re
from datetime import date

ABSENT = {"ab", "absent", "-"}
NUMBER = r"-?\\d+(?:\\.\\d+)?"


def parse_marks(text):
    seen = text.strip().lower()
    if seen in ABSENT:
        return None
    # An exact pattern, because float() would accept "nan", "inf" and "1e5".
    found = re.fullmatch(rf"({NUMBER})(?:\\s*/\\s*({NUMBER}))?", seen)
    if not found:
        raise ValueError(f"marks '{text.strip()}' can't be read")
    marks, most = float(found[1]), float(found[2] or 100)
    if most <= 0 or not 0 <= marks <= most:
        raise ValueError(f"marks '{text.strip()}' are outside the range")
    return round(marks / most * 100, 2)


def parse_date(text):
    seen = text.strip()
    found = re.fullmatch(r"(\\d{4})-(\\d{1,2})-(\\d{1,2})", seen)
    if found:
        year, month, day = map(int, found.groups())
    else:
        found = re.fullmatch(r"(\\d{1,2})[/-](\\d{1,2})[/-](\\d{4})", seen)
        if not found:
            raise ValueError(f"date '{seen}' can't be read")
        day, month, year = map(int, found.groups())  # day first, always
    try:
        return date(year, month, day).isoformat()
    except ValueError:
        raise ValueError(f"date '{seen}' doesn't exist") from None


def tidy_name(text):
    # str.title() would work too, but it writes "D'souza" and "O'neil" by luck only.
    return " ".join(re.sub(r"[^\\W\\d_]+", lambda m: m[0][0].upper() + m[0][1:].lower(), word) for word in text.split())


def clean(rows):
    good, refused, seen = [], [], {}
    for line, row in enumerate(rows, start=1):
        problems, tidy = [], {"roll": row["roll"].strip().upper(), "name": tidy_name(row["name"])}
        if not tidy["roll"]:
            problems.append("roll number is missing")
        for column, parse in (("date", parse_date), ("marks", parse_marks)):
            try:
                tidy[column] = parse(row[column])
            except ValueError as error:
                problems.append(str(error))
        if problems:
            refused.append({"line": line, "reason": "; ".join(problems)})
            continue
        key = (tidy["roll"], tidy["date"])
        if key not in seen:
            seen[key] = (line, tidy)
            good.append(tidy)
        elif seen[key][1] != tidy:
            refused.append({"line": line, "reason": f"conflicts with line {seen[key][0]}"})
    return good, refused


def report(good, refused):
    rows = len(good) + len(refused)
    return {
        "rows": rows,
        "good": len(good),
        "refused": len(refused),
        "absent": sum(row["marks"] is None for row in good),
        "share_good": round(len(good) / rows, 3) if rows else 0.0,
    }
`,
    },
    visible: [
      [
        "Every style of marks",
        `
expect_equal([parse_marks(t) for t in ("78", "78.5", "39/50", " 45 / 50", "AB", "absent", "-", "0")], [78, 78.5, 78, 90, None, None, None, 0])
`,
      ],
      [
        "Day first, always",
        `
expect_equal([parse_date(t) for t in ("2026-03-07", "07/03/2026", "7-3-2026")], ["2026-03-07"] * 3)
`,
      ],
      [
        "Good rows and reasons",
        `
good, refused = clean(ROWS)
expect_equal([r["roll"] for r in good], ["P101", "P102", "P103", "P107", "P109", "P110"])
expect_equal([r["line"] for r in refused], [4, 5, 6, 8, 9, 11, 14])
`,
      ],
    ],
    hidden: [
      [
        "What can't be read is an error, never a number",
        `
for text in ("seventy", "", "nan", "inf", "1e2", "104", "-5", "60/50", "12/0", "7 8"):
    try:
        got = parse_marks(text); check(False, f"should refuse {text!r}", "ValueError", got)
    except ValueError:
        pass
`,
      ],
      [
        "Dates that don't exist are refused",
        `
for text in ("31/02/2026", "7/13/2026", "2026-13-01", "tomorrow", "07/03/26", ""):
    try:
        got = parse_date(text); check(False, f"should refuse {text!r}", "ValueError", got)
    except ValueError:
        pass
expect_equal(parse_date("29/02/2028"), "2028-02-29")
`,
      ],
      [
        "Names are tidy, and nobody loses an apostrophe",
        `
expect_equal([tidy_name(t) for t in ("  asha   RAO ", "john d'souza", "आशा राव")], ["Asha Rao", "John D'Souza", "आशा राव"])
`,
      ],
      [
        "All problems of a row at once",
        `
_, refused = clean([{"roll": " ", "name": "x", "date": "31/02/2026", "marks": "seventy"}])
expect_equal(len(refused), 1)
expect_equal(refused[0]["reason"].count(";"), 2)
`,
      ],
      [
        "The same row again is dropped, a different one is reported",
        `
a = {"roll": "p1", "name": "asha rao", "date": "2026-03-07", "marks": "78"}
b = {"roll": "P1 ", "name": "Asha  Rao", "date": "07/03/2026", "marks": "78.0"}
c = {**a, "marks": "80"}
good, refused = clean([a, b, c])
expect_equal((len(good), refused), (1, [{"line": 3, "reason": "conflicts with line 1"}]))
`,
      ],
      [
        "The summary of a load adds up",
        `
expect_equal(report(*clean(ROWS)), {"rows": 13, "good": 6, "refused": 7, "absent": 2, "share_good": 0.462})
expect_equal(report([], [])["share_good"], 0.0)
`,
      ],
    ],
    hints: [
      "Use `re.fullmatch` with an exact pattern for a number, so “nan” and “1e2” can't slip through.",
      "Build a `problems` list for each row, trying every column, and refuse once at the end.",
      "Keep a dictionary from (roll, date) to the line and the tidy row. Compare tidy rows, not the raw text.",
    ],
    mistakes: [
      "Turning “absent” or anything unreadable into 0.",
      "Using a library that guesses whether the day comes first.",
      "Stopping at a row's first problem.",
      "Comparing raw text, so `78` and `78.0` look like a conflict.",
    ],
    ask: [
      [
        "marks, slash, fullmatch, nan",
        "One exact pattern: a number, perhaps followed by a slash and another number. Then check the range.",
      ],
      [
        "date, day, format",
        "Two patterns: year first with dashes, or day first. Let `date(…)` check that the day exists.",
      ],
      [
        "duplicate, conflict, twice",
        "Compare the tidy rows with the same roll and date. Same: drop. Different: refuse, and name the first line.",
      ],
      [
        "name, capital, title",
        "Split, join with one space, and write each run of letters with a capital.",
      ],
      ["reason, all, problems", "Try each column in its own `try`, and collect the messages."],
    ],
    plan: [
      "Write one exact function for each column.",
      "Try every column and collect all problems.",
      "Compare tidy rows to find repeats and conflicts.",
      "Count everything, so no row disappears.",
    ],
    changes: [
      {
        title: "Read the marks",
        within: "parse_marks",
        replaces: [
          "# Your turn: 78, 78.5, 39/50, AB. Anything else is an error, never a 0.",
          "return float(text) if text.isdigit() else 0",
        ],
        code: `
    seen = text.strip().lower()
    if seen in ("ab", "absent", "-"):
        return None
    marks, _, most = seen.partition("/")
    return round(float(marks) / float(most or 100) * 100, 2)
`,
        note: "Handles absent students, decimals and marks out of any total.",
        flaw: "`float` accepts “nan” and “inf”, nothing checks the range, so 104 and −5 pass, and `12/0` crashes with the wrong kind of error.",
      },
      {
        title: "Count the result",
        within: "report",
        replaces: ["return {}"],
        code: `
    rows = len(good) + len(refused)
    return {
        "rows": rows,
        "good": len(good),
        "refused": len(refused),
        "absent": sum(row["marks"] is None for row in good),
        "share_good": round(len(good) / rows, 3) if rows else 0.0,
    }
`,
        note: "Counts good, refused and absent rows, also for an empty file.",
      },
    ],
    defend: [
      [
        "Why not fill missing marks with the average?",
        [
          [
            "Absent isn't average: it invents marks",
            "invent*",
            "absent",
            "not real",
            "made up",
            "didn't write",
            "never",
          ],
          [
            "The model should decide or know that it's missing",
            "column",
            "flag",
            "model",
            "later",
            "keep",
            "mark it",
            "none",
            "trace",
          ],
        ],
        "The child didn't write the exam, so any mark is invented, and later nobody can tell it from a real one. I keep it as missing and add a column that says so. If the model needs a value, that choice is made there, openly.",
      ],
      [
        "A district's file has 46% good rows. Do you train on them?",
        [
          [
            "No: the refused ones may be a special group",
            "no",
            "special",
            "not random",
            "same kind",
            "biased",
            "one school",
            "particular",
            "missing group",
          ],
          [
            "Look at the reasons and fix the biggest",
            "reason*",
            "biggest",
            "most common",
            "send back",
            "ask",
            "fix",
          ],
        ],
        "Not yet. The refused rows are probably not random: perhaps they're all from schools that write marks out of 50. I'd group the reasons, repair the most common one with the district, and only then train.",
      ],
      [
        "Next year a fifth style arrives. How does your code notice?",
        [
          [
            "It refuses what it doesn't know, so the share of good rows falls",
            "refus*",
            "share",
            "falls",
            "drops",
            "doesn't know",
            "error",
          ],
          [
            "An alarm on that share",
            "alarm",
            "alert",
            "limit",
            "threshold",
            "watch",
            "stop",
            "below",
          ],
        ],
        "Anything unknown is refused, never guessed, so the share of good rows falls at once. I'd stop the load and tell someone when it's below, say, 95%, with the reasons attached.",
      ],
    ],
  }),
  brief({
    id: "sim-run-it-twice",
    role: "data_engineer",
    difficulty: "medium",
    minutes: 80,
    title: "Safe to Run Twice",
    company: "Kirana Connect",
    hook: "The nightly load crashed halfway, ran again, and doubled the sales. Build a load that can run any number of times.",
    skills: ["idempotent loads", "transactions", "SQL upserts", "schema changes"],
    story: [
      "**Kirana Connect** collects sales from 9,000 small shops each night. A forecasting model learns from the table.",
      "On Tuesday the load crashed after 60% of the rows. Somebody pressed “run again”. The first 60% were counted twice, the model ordered double, and 400 shops threw milk away.",
      "You write `load.py`. If it crashes, nothing has changed. If it runs twice, the result is the same as once.",
    ],
    goals: [
      "Running again is always safe, for anyone, at 3 a.m.",
      "Corrections from shops replace old values, and old files can't undo them.",
    ],
    must: [
      "`setup(db)` creates what's needed and can be called many times. `sales(shop, day, item, qty, version)` has one row for each shop, day and item. `loads(file, status, rows)` has one row for each file.",
      '`load(db, file, rows)` loads a list of dictionaries **completely or not at all**. It returns `{"status", "new", "changed", "same"}`, with the status `"loaded"`.',
      "A row that exists is replaced only when its `version` is **higher**. Then it counts as `changed`, otherwise as `same`.",
      'A file that was already loaded returns status `"skipped"` with zeros and touches nothing.',
      "A bad row (a missing column, a negative or non-integer qty) raises `ValueError` with its position. After that the sales are exactly as before, `loads` says `failed` for that file, and it can be loaded again.",
      "Extra columns are ignored. `total(db, day)` returns the day's total quantity, 0 when there is none.",
    ],
    theory: [
      h("Idempotent"),
      p(
        "A light switch that toggles isn't idempotent: press twice and it's dark again. A button that says ON is: press it ten times, it's on. Loads should be buttons, not toggles.",
      ),
      h("All or nothing"),
      py(
        "with db:                      # commits at the end, or undoes everything\n    db.execute(...)\n    db.execute(...)",
        "SQLite's transaction as a Python block",
      ),
      p(
        "If anything fails inside the block, the database goes back to how it was. No half-loaded nights.",
      ),
      h("Insert or update"),
      py(
        "INSERT INTO sales VALUES (?, ?, ?, ?, ?)\nON CONFLICT (shop, day, item) DO UPDATE\nSET qty = excluded.qty, version = excluded.version\nWHERE excluded.version > sales.version",
        "`excluded` is the row you tried to insert",
      ),
      warn(
        "Without the version, an old file that arrives late overwrites a newer correction. Files don't arrive in order.",
      ),
    ],
    client: [
      [
        "What happened on Tuesday",
        "tuesday, happened, crash, double, twice",
        "It fell over in the middle, and the night person ran it again. That's what I'd have done too!",
      ],
      [
        "Corrections",
        "correct*, change, wrong, version, update",
        "Shops send corrections, with a higher version number. Sometimes the old file arrives after the correction. Don't ask me why.",
      ],
      [
        "Who runs it",
        "who, run, night, person, operator",
        "Whoever is awake. They don't know SQL. “Run it again” must always be the right answer.",
      ],
      [
        "Bad files",
        "bad, broken, missing, wrong file",
        "One bad row means something is wrong with the file. Stop, tell us which row, and leave the table alone.",
      ],
    ],
    data: [
      [
        "data/nights.json",
        "Three files: one night, a correction, and an old copy that arrives late.",
        {
          shop: "The shop.",
          qty: "Pieces sold.",
          version: "1 is the first report. Corrections are higher.",
        },
        [
          ["file", "shop", "item", "qty", "version"],
          ["mon.json", "S1", "milk", "40", "1"],
          ["mon-fix.json", "S1", "milk", "44", "2"],
          ["mon-old.json", "S1", "milk", "40", "1"],
        ],
      ],
    ],
    look: ["`version`. It decides who wins, not the time of arrival."],
    ignore: ["The order of rows within a file."],
    traps: [
      "A file may hold the same shop, day and item twice.",
      "`failed` must be written down even though everything else in that load is undone.",
    ],
    examples: [
      ["load mon, then mon again", "loaded, then skipped", "The total doesn't move."],
      [
        "load a file whose last row has qty −3",
        "ValueError, total unchanged",
        "The good rows before it are undone too.",
      ],
    ],
    bad: [
      'for row in rows: db.execute("INSERT INTO sales …"); db.commit()',
      "It saves after each row, so a crash leaves half a night. Run again, and that half is there twice.",
    ],
    play: [
      [
        "Insert each row",
        "Crash at row 6,000, then run again",
        [
          ["After the crash", "6,000 rows", 0, 1, true],
          ["After running again", "16,000 rows instead of 10,000", 0, 1, true],
        ],
        "Pressing the button again made it worse.",
      ],
      [
        "Delete the day, then insert",
        "Crash after the delete",
        [["After the crash", "0 rows, the day is gone", 0, 1, true]],
        "Safe to repeat, but for a while the day doesn't exist. And a correction for one shop removes all others.",
      ],
      [
        "One transaction with upsert",
        "Crash at row 6,000, then run again",
        [
          ["After the crash", "as before", 0, 1],
          ["After running again", "10,000 rows", 0, 1],
        ],
        "Boring. Which is what you want at 3 a.m.",
      ],
    ],
    needs: [
      ["Files from the shops", ["data"], "", "In any order, sometimes twice."],
      ["A check of every row first", ["check"], "", "Stop before anything changes."],
      ["One transaction", ["app"], "transaction, all or nothing", "All or nothing."],
      ["A record of loaded files", ["data", "memory"], "loads, record, log", "So it can skip."],
      ["The model that learns from it", ["model"], "", "Why correctness matters."],
    ],
    board: [
      [
        "data:Shop files",
        "check:Check every row",
        "app:One transaction with upsert",
        "data:Sales table",
        "model:Forecast",
      ],
      ["memory:Record of loaded files"],
    ],
    arrows: [
      ["Record of loaded files", "Check every row", "seen before?"],
      ["One transaction with upsert", "Record of loaded files"],
    ],
    files: {
      "main.py": `
"""Loads three nights, in a bad order and twice. Press Run."""
import json
import sqlite3

from load import load, setup, total

with open("data/nights.json", encoding="utf-8") as handle:
    NIGHTS = json.load(handle)


def fresh():
    db = sqlite3.connect(":memory:")
    setup(db)
    return db


if __name__ == "__main__":
    db = fresh()
    for file in ("mon.json", "mon.json", "mon-fix.json", "mon-old.json"):
        print(file, load(db, file, NIGHTS[file]), "total now", total(db, "2026-06-01"))
`,
      "load.py": `
"""A nightly load that's safe to run any number of times."""

COLUMNS = ("shop", "day", "item", "qty", "version")


def setup(db):
    # Your turn: which key makes a second insert impossible?
    db.execute("CREATE TABLE IF NOT EXISTS sales (shop TEXT, day TEXT, item TEXT, qty INTEGER, version INTEGER)")


def load(db, file, rows):
    for row in rows:
        db.execute("INSERT INTO sales VALUES (?, ?, ?, ?, ?)", [row[c] for c in COLUMNS])
        db.commit()
    return {"status": "loaded", "new": len(rows), "changed": 0, "same": 0}


def total(db, day):
    return db.execute("SELECT SUM(qty) FROM sales WHERE day = ?", (day,)).fetchone()[0]
`,
      "data/nights.json": `
{
  "mon.json": [
    {"shop": "S1", "day": "2026-06-01", "item": "milk", "qty": 40, "version": 1},
    {"shop": "S1", "day": "2026-06-01", "item": "bread", "qty": 12, "version": 1},
    {"shop": "S2", "day": "2026-06-01", "item": "milk", "qty": 25, "version": 1}
  ],
  "mon-fix.json": [
    {"shop": "S1", "day": "2026-06-01", "item": "milk", "qty": 44, "version": 2, "note": "found a crate"},
    {"shop": "S2", "day": "2026-06-01", "item": "milk", "qty": 25, "version": 1}
  ],
  "mon-old.json": [
    {"shop": "S1", "day": "2026-06-01", "item": "milk", "qty": 40, "version": 1}
  ]
}
`,
    },
    solution: {
      "load.py": `
"""A nightly load that's safe to run any number of times."""

COLUMNS = ("shop", "day", "item", "qty", "version")


def setup(db):
    db.execute(
        """CREATE TABLE IF NOT EXISTS sales (
            shop TEXT, day TEXT, item TEXT, qty INTEGER NOT NULL, version INTEGER NOT NULL,
            PRIMARY KEY (shop, day, item))"""
    )
    db.execute("CREATE TABLE IF NOT EXISTS loads (file TEXT PRIMARY KEY, status TEXT, rows INTEGER)")
    db.commit()


def _check(rows):
    for place, row in enumerate(rows, start=1):
        missing = [column for column in COLUMNS if row.get(column) is None]
        if missing:
            raise ValueError(f"row {place}: {', '.join(missing)} missing")
        for column in ("qty", "version"):
            # bool is a kind of int in Python, and True isn't a quantity.
            if not isinstance(row[column], int) or isinstance(row[column], bool) or row[column] < 0:
                raise ValueError(f"row {place}: {column} can't be {row[column]!r}")


def _write_down(db, file, status, rows):
    db.execute("INSERT OR REPLACE INTO loads VALUES (?, ?, ?)", (file, status, rows))


def load(db, file, rows):
    done = db.execute("SELECT status FROM loads WHERE file = ?", (file,)).fetchone()
    if done and done[0] == "loaded":
        return {"status": "skipped", "new": 0, "changed": 0, "same": 0}
    counts = {"new": 0, "changed": 0, "same": 0}
    try:
        _check(rows)
        with db:  # everything below is kept together, or not at all
            for row in rows:
                key = (row["shop"], row["day"], row["item"])
                old = db.execute("SELECT version FROM sales WHERE shop = ? AND day = ? AND item = ?", key).fetchone()
                db.execute(
                    """INSERT INTO sales VALUES (?, ?, ?, ?, ?)
                       ON CONFLICT (shop, day, item) DO UPDATE
                       SET qty = excluded.qty, version = excluded.version
                       WHERE excluded.version > sales.version""",
                    [row[column] for column in COLUMNS],
                )
                counts["new" if old is None else "changed" if row["version"] > old[0] else "same"] += 1
            _write_down(db, file, "loaded", len(rows))
    except Exception:
        # A transaction of its own, because the one above has been undone.
        with db:
            _write_down(db, file, "failed", 0)
        raise
    return {"status": "loaded", **counts}


def total(db, day):
    return db.execute("SELECT COALESCE(SUM(qty), 0) FROM sales WHERE day = ?", (day,)).fetchone()[0]
`,
    },
    visible: [
      [
        "Running twice changes nothing",
        `
db = fresh()
first, second = load(db, "mon.json", NIGHTS["mon.json"]), load(db, "mon.json", NIGHTS["mon.json"])
expect_equal((first, second["status"], total(db, "2026-06-01")), ({"status": "loaded", "new": 3, "changed": 0, "same": 0}, "skipped", 77))
`,
      ],
      [
        "A correction wins, also when the old file comes later",
        `
db = fresh()
for file in ("mon.json", "mon-fix.json", "mon-old.json"):
    out = load(db, file, NIGHTS[file])
expect_equal((out["same"], total(db, "2026-06-01")), (1, 81))
`,
      ],
      [
        "A bad row undoes the whole file",
        `
db = fresh()
load(db, "mon.json", NIGHTS["mon.json"])
bad = [{"shop": "S9", "day": "2026-06-01", "item": "milk", "qty": 5, "version": 1}, {"shop": "S9", "day": "2026-06-01", "item": "tea", "qty": -3, "version": 1}]
try:
    load(db, "bad.json", bad); check(False, "should raise ValueError")
except ValueError as error:
    check("2" in str(error), "say which row", None, str(error))
expect_equal(total(db, "2026-06-01"), 77)
`,
      ],
    ],
    hidden: [
      [
        "The result is the same in any order of files",
        `
import itertools
answers = set()
for order in itertools.permutations(NIGHTS):
    db = fresh()
    for file in order:
        load(db, file, NIGHTS[file])
    answers.add(tuple(db.execute("SELECT shop, day, item, qty, version FROM sales ORDER BY shop, day, item")))
expect_equal(len(answers), 1)
`,
      ],
      [
        "A failed file is remembered and can be loaded again",
        `
db = fresh()
row = {"shop": "S1", "day": "d", "item": "milk", "qty": 5, "version": 1}
try:
    load(db, "x", [row, {**row, "item": None}])
except ValueError:
    pass
expect_equal(db.execute("SELECT file, status FROM loads").fetchall(), [("x", "failed")])
expect_equal(load(db, "x", [row])["status"], "loaded")
expect_equal(db.execute("SELECT file, status, rows FROM loads").fetchall(), [("x", "loaded", 1)])
`,
      ],
      [
        "Quantities must be whole numbers from 0",
        `
for qty in (2.5, "7", None, True, -1):
    db = fresh()
    try:
        load(db, "x", [{"shop": "S", "day": "d", "item": "i", "qty": qty, "version": 1}]); check(False, f"should refuse {qty!r}")
    except ValueError:
        pass
`,
      ],
      [
        "Setting up again keeps the data",
        `
db = fresh(); load(db, "mon.json", NIGHTS["mon.json"]); setup(db); setup(db)
expect_equal(total(db, "2026-06-01"), 77)
`,
      ],
      [
        "The same key twice in one file: the higher version wins",
        `
db = fresh()
row = {"shop": "S1", "day": "d", "item": "milk", "qty": 5, "version": 2}
out = load(db, "x", [row, {**row, "qty": 9, "version": 1}, {**row, "qty": 6, "version": 3}])
expect_equal((out["new"], out["changed"], out["same"], total(db, "d")), (1, 1, 1, 6))
`,
      ],
      [
        "A day without sales is 0, and an empty file is fine",
        `
db = fresh()
expect_equal((total(db, "never"), load(db, "empty", [])["status"]), (0, "loaded"))
`,
      ],
    ],
    hints: [
      "Make `(shop, day, item)` the primary key. Then the database itself refuses doubles.",
      "Check all rows before you change anything, and put the writing inside one `with db:` block.",
      "Writing down `failed` needs a second transaction, because the first was undone.",
    ],
    mistakes: [
      "Committing after each row.",
      "Marking the file as loaded outside the transaction, so a crash between the two loses the truth.",
      "Replacing without comparing versions.",
    ],
    ask: [
      [
        "key, primary, unique",
        "A primary key on shop, day and item makes a second copy impossible.",
      ],
      [
        "upsert, conflict, excluded, version",
        "`ON CONFLICT … DO UPDATE … WHERE excluded.version > sales.version`.",
      ],
      [
        "transaction, crash, all or nothing",
        "`with db:` commits at the end and undoes everything if an error leaves the block.",
      ],
      [
        "skip, loaded, twice",
        "Look in `loads` first. Write the file's row in the same transaction as its sales.",
      ],
      [
        "fail, failed",
        "Catch the error, write `failed` in a new transaction, and raise the error again.",
      ],
    ],
    plan: [
      "Give the table a key.",
      "Check all rows before changing anything.",
      "Load inside one transaction, with upserts by version.",
      "Record the file in the same transaction, and failures in another.",
      "Try every order of files.",
    ],
    changes: [
      {
        title: "Load in one transaction",
        within: "load",
        replaces: [
          "for row in rows:",
          'db.execute("INSERT INTO sales VALUES (?, ?, ?, ?, ?)", [row[c] for c in COLUMNS])',
          "db.commit()",
        ],
        code: `
    with db:
        for row in rows:
            db.execute("INSERT OR REPLACE INTO sales VALUES (?, ?, ?, ?, ?)", [row[c] for c in COLUMNS])
`,
        note: "All rows are kept together, and an existing row is replaced.",
        flaw: "It replaces whatever is there, so an old file that arrives late overwrites a correction. Without a key on the table, REPLACE also has nothing to replace and adds doubles.",
      },
      {
        title: "Give the table a key",
        within: "setup",
        replaces: [
          "# Your turn: which key makes a second insert impossible?",
          'db.execute("CREATE TABLE IF NOT EXISTS sales (shop TEXT, day TEXT, item TEXT, qty INTEGER, version INTEGER)")',
        ],
        code: `
    db.execute(
        """CREATE TABLE IF NOT EXISTS sales (
            shop TEXT, day TEXT, item TEXT, qty INTEGER NOT NULL, version INTEGER NOT NULL,
            PRIMARY KEY (shop, day, item))"""
    )
    db.execute("CREATE TABLE IF NOT EXISTS loads (file TEXT PRIMARY KEY, status TEXT, rows INTEGER)")
`,
        note: "One row for each shop, day and item, and one for each file.",
      },
    ],
    defend: [
      [
        "Explain “idempotent” to the person on the night shift.",
        [
          [
            "Doing it again gives the same result",
            "same result",
            "again",
            "twice",
            "ten times",
            "no difference",
            "nothing changes",
          ],
          [
            "So “run it again” is always safe",
            "safe",
            "run it again",
            "don't worry",
            "always",
            "press",
          ],
        ],
        "It means you can press the button as often as you like and the result is the same as pressing it once. If it crashes or you aren't sure, run it again. You can't break anything.",
      ],
      [
        "Why must the note “this file is loaded” be in the same transaction as the sales?",
        [
          [
            "A crash between the two would make them disagree",
            "between",
            "crash",
            "disagree",
            "one without the other",
            "half",
          ],
          [
            "Then data is lost or loaded again",
            "lost",
            "never loaded",
            "skipped",
            "again",
            "twice",
            "missing",
          ],
        ],
        "If the note were saved first and the sales then crashed, the file would be skipped for ever and the night would be missing. A crash in between can't separate them when they share one transaction: both happen or neither does.",
      ],
      [
        "Now 200 million rows a night, on a warehouse without a primary key. What changes?",
        [
          [
            "Load whole pieces, such as one day or one file, and swap them",
            "partition*",
            "swap",
            "replace the day",
            "staging",
            "whole day",
            "temporary",
            "one day",
          ],
          [
            "Merge in bulk instead of row by row",
            "merge",
            "bulk",
            "at once",
            "batch",
            "set-based",
            "row_number",
          ],
        ],
        "I'd load the files into a staging table in bulk, keep the highest version for each key with a window function, and then replace the whole day's partition in one step. Replacing a day is idempotent without any key.",
      ],
    ],
  }),
  brief({
    id: "sim-late-events",
    role: "data_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "The Sensor That Was Offline",
    company: "Jal Rakshak",
    hook: "Flood sensors send readings minutes late and twice. Count them in the right window, and decide when to stop waiting.",
    skills: ["stream processing", "event time", "watermarks", "deduplication"],
    story: [
      "**Jal Rakshak** warns villages about floods. Sensors in 300 rivers send the water level, over mobile networks that vanish when it rains.",
      "In July a sensor was offline for 12 minutes. Its readings arrived together and were counted at the time of **arrival**: the river seemed to jump by two metres in one minute. The siren went off, 6,000 people left their homes, and nothing happened. Next time fewer will leave.",
      "You write `stream.py`: windows by the time of **measuring**, a patient but not endless wait for late readings, and honest corrections.",
    ],
    goals: [
      "A reading is counted when it was measured, not when it arrived.",
      "Results come soon enough to act on, and are corrected openly.",
      "Memory doesn't grow for ever.",
    ],
    must: [
      "`Stream(size, wait, keep)` handles windows of `size` seconds. The window of a reading measured at `at` starts at `at` rounded down to a multiple of `size`.",
      '`push(reading)` takes `{"id", "sensor", "at", "level"}` and returns a list of results. The **watermark** is the latest `at` seen, minus `wait`. A window closes when the watermark reaches its **end**.',
      'A closed window gives `{"sensor", "start", "count", "max", "kind": "final"}`. Results of one push are ordered by start, then sensor.',
      'A late reading for a closed window gives the new result at once, with `"kind": "correction"`, as long as the watermark is less than `keep` seconds past the window\'s end. After that it\'s counted in `dropped` and changes nothing.',
      "A repeated `id` changes nothing, for as long as its window is remembered.",
      "Windows that can no longer change are forgotten. `open_windows()` returns how many are remembered. `finish()` closes everything that's still open, in order.",
    ],
    theory: [
      h("Two clocks"),
      p(
        "**Event time** is when it was measured. **Arrival time** is when it reached you. With a good network they're nearly equal. In a storm, when it matters, they aren't.",
      ),
      h("The watermark"),
      p(
        "When is the window 10:00–10:05 complete? You never know for sure: something may still be on its way. The watermark is a promise: “I don't expect anything older than this.” Latest reading seen, minus a patience of, say, 2 minutes.",
      ),
      list([
        "Short patience: quick results, more corrections.",
        "Long patience: fewer corrections, and the warning comes later.",
      ]),
      h("Late, but not too late"),
      p(
        "After a window has closed, keep it a while. A late reading then gives a **correction**, clearly marked. Only after `keep` is it dropped, and counted, so someone notices when that number rises.",
      ),
      warn(
        "Don't use your computer's clock for any of this. When you replay yesterday's data to find a bug, the results must be the same.",
      ),
    ],
    client: [
      [
        "What happened in July",
        "july, happened, false, siren, alarm",
        "Twelve minutes of readings came at once. The program thought the river had jumped. Six thousand people walked out into the rain.",
      ],
      [
        "How quickly a warning is needed",
        "quick, fast, soon, wait, minutes, patience",
        "People need 40 minutes to leave. If I lose two or three waiting for stragglers, that's fine. Not ten.",
      ],
      [
        "What to do with late readings",
        "late, correction, change, after",
        "If a late reading shows it was higher than we said, tell me! Even an hour later. After that it's history.",
      ],
      [
        "Checking afterwards",
        "check, replay, again, test, same",
        "After each flood we replay everything. If the replay gives another answer than the night itself, nobody trusts us.",
      ],
    ],
    data: [
      [
        "data/readings.json",
        "18 readings in the order they arrived.",
        {
          id: "Each reading's own number.",
          at: "Seconds since midnight when it was measured.",
          level: "Water level in metres.",
        },
        [
          ["id", "sensor", "at", "level"],
          ["r1", "krishna-4", "36000", "2.1"],
          ["r6", "krishna-4", "36420", "2.4"],
          ["r7", "bhima-2", "36130", "3.0"],
          ["r7", "bhima-2", "36130", "3.0"],
        ],
      ],
    ],
    look: ["`at`. The rows are in order of arrival, so `at` jumps back."],
    ignore: ["The time at which your program runs."],
    traps: [
      "r7 arrives twice.",
      "A window of a silent sensor is closed by readings of the others.",
      "A reading exactly on the edge belongs to the later window.",
    ],
    examples: [
      [
        "size 300, wait 120: readings at 36000 and 36419",
        "nothing yet",
        "The watermark is 36299, one second before the end of the first window.",
      ],
      ["then one at 36420", "the window from 36000 is final", "The watermark reaches 36300."],
    ],
    bad: [
      "window = int(time.time() // 300)",
      "The computer's clock. Late readings land in the wrong window, and a replay puts a whole night into one. That was July.",
    ],
    play: [
      [
        "By arrival",
        "Group by when it reached us",
        [["10:12", "level jumps from 2.4 to 4.3 → siren", 0, 1, true]],
        "The river had risen slowly for 12 minutes. The jump was in the network.",
      ],
      [
        "By measuring, no patience",
        "Close each window at once",
        [
          ["10:05", "max 2.4, final", 0, 1],
          ["10:06", "correction 2.6", 0, 1],
          ["10:07", "correction 3.0", 0, 1, true],
        ],
        "Right in the end, with a correction for half of the windows. Nobody reads the tenth one.",
      ],
      [
        "By measuring, patience 2 minutes",
        "Watermark = latest − 120 s",
        [["10:07", "max 3.0, final", 0, 1]],
        "Two minutes later, and right the first time.",
      ],
    ],
    needs: [
      ["Sensors with a weak network", ["user", "data"], "", "Late and repeated."],
      ["Windows by time of measuring", ["app"], "window, measur", "Event time."],
      [
        "A watermark with patience",
        ["check", "app"],
        "watermark, patience, wait",
        "When to stop waiting.",
      ],
      ["A memory that's cleaned", ["memory"], "", "Seen ids and recent windows."],
      ["A person before the siren", ["human"], "", "6,000 people will act on it."],
    ],
    board: [
      [
        "data:River sensors",
        "app:Window by time of measuring",
        "check:Watermark: latest minus 2 min",
        "human:Officer sounds the siren",
      ],
      ["memory:Recent windows and seen ids"],
    ],
    arrows: [["Window by time of measuring", "Recent windows and seen ids"]],
    files: {
      "main.py": `
"""Plays a stormy half hour, in the order it arrived. Press Run."""
import json

from stream import Stream

with open("data/readings.json", encoding="utf-8") as handle:
    READINGS = json.load(handle)


def clock(seconds):
    return f"{seconds // 3600:02}:{seconds % 3600 // 60:02}"


if __name__ == "__main__":
    stream = Stream(size=300, wait=120, keep=900)
    for reading in READINGS:
        for out in stream.push(reading):
            print(f"after {reading['id']:>3}: {clock(out['start'])} {out['sensor']:<10} max {out['max']} of {out['count']} ({out['kind']})")
    for out in stream.finish():
        print("at the end:", clock(out["start"]), out["sensor"], out["max"])
    print("dropped:", stream.dropped, " windows in memory:", stream.open_windows())
`,
      "stream.py": `
"""Counts readings in the window where they were measured, however late they arrive."""


class Stream:
    def __init__(self, size, wait, keep):
        self.size, self.wait, self.keep = size, wait, keep
        self.dropped = 0
        # Your turn: what must be remembered, and until when?

    def push(self, reading):
        return []

    def finish(self):
        return []

    def open_windows(self):
        return 0
`,
      "data/readings.json": `
[
  {"id": "r1", "sensor": "krishna-4", "at": 36000, "level": 2.1},
  {"id": "r2", "sensor": "bhima-2", "at": 36010, "level": 2.8},
  {"id": "r3", "sensor": "krishna-4", "at": 36120, "level": 2.2},
  {"id": "r4", "sensor": "krishna-4", "at": 36240, "level": 2.3},
  {"id": "r5", "sensor": "krishna-4", "at": 36360, "level": 2.4},
  {"id": "r7", "sensor": "bhima-2", "at": 36130, "level": 3.0},
  {"id": "r7", "sensor": "bhima-2", "at": 36130, "level": 3.0},
  {"id": "r6", "sensor": "krishna-4", "at": 36420, "level": 2.4},
  {"id": "r8", "sensor": "krishna-4", "at": 36540, "level": 2.5},
  {"id": "r9", "sensor": "bhima-2", "at": 36250, "level": 3.2},
  {"id": "r10", "sensor": "bhima-2", "at": 36370, "level": 3.5},
  {"id": "r11", "sensor": "krishna-4", "at": 36660, "level": 2.5},
  {"id": "r12", "sensor": "krishna-4", "at": 36780, "level": 2.6},
  {"id": "r13", "sensor": "bhima-2", "at": 36790, "level": 4.3},
  {"id": "r14", "sensor": "krishna-4", "at": 37300, "level": 2.6},
  {"id": "r15", "sensor": "krishna-4", "at": 37500, "level": 2.7},
  {"id": "r16", "sensor": "bhima-2", "at": 36020, "level": 2.9},
  {"id": "r17", "sensor": "bhima-2", "at": 37510, "level": 4.4}
]
`,
    },
    solution: {
      "stream.py": `
"""Counts readings in the window where they were measured, however late they arrive."""


class Stream:
    def __init__(self, size, wait, keep):
        self.size, self.wait, self.keep = size, wait, keep
        self.dropped = 0
        self._latest = None
        # (start, sensor) -> {"count", "max", "ids", "closed"}. The ids live and die with their window.
        self._windows = {}

    def _result(self, key, kind):
        start, sensor = key
        window = self._windows[key]
        return {"sensor": sensor, "start": start, "count": window["count"], "max": window["max"], "kind": kind}

    def push(self, reading):
        at = reading["at"]
        start = at - at % self.size
        # The watermark never moves back: a late reading can't reopen anything.
        self._latest = at if self._latest is None else max(self._latest, at)
        watermark = self._latest - self.wait
        if watermark >= start + self.size + self.keep:
            self.dropped += 1
            return self._close(watermark)

        out = []
        key = (start, reading["sensor"])
        window = self._windows.setdefault(key, {"count": 0, "max": reading["level"], "ids": set(), "closed": False})
        if reading["id"] not in window["ids"]:
            window["ids"].add(reading["id"])
            window["count"] += 1
            window["max"] = max(window["max"], reading["level"])
            if window["closed"]:
                out.append(self._result(key, "correction"))
        out += self._close(watermark)
        return sorted(out, key=lambda result: (result["start"], result["sensor"]))

    def _close(self, watermark):
        out = []
        for key in sorted(self._windows):
            window, end = self._windows[key], key[0] + self.size
            if not window["closed"] and watermark >= end:
                window["closed"] = True
                out.append(self._result(key, "final"))
            if watermark >= end + self.keep:
                del self._windows[key]
        return out

    def finish(self):
        out = []
        for key in sorted(self._windows):
            if not self._windows[key]["closed"]:
                self._windows[key]["closed"] = True
                out.append(self._result(key, "final"))
        self._windows.clear()
        return out

    def open_windows(self):
        return len(self._windows)
`,
    },
    visible: [
      [
        "A window closes when the watermark reaches its end",
        `
s = Stream(300, 120, 900)
r = lambda i, at, level=1.0, sensor="a": {"id": i, "sensor": sensor, "at": at, "level": level}
expect_equal([s.push(r(1, 0, 2.0)), s.push(r(2, 419, 1.0))], [[], []])
expect_equal(s.push(r(3, 420)), [{"sensor": "a", "start": 0, "count": 1, "max": 2.0, "kind": "final"}])
`,
      ],
      [
        "A late reading corrects, clearly marked",
        `
s = Stream(300, 120, 900)
r = lambda i, at, level=1.0, sensor="a": {"id": i, "sensor": sensor, "at": at, "level": level}
s.push(r(1, 0, 2.0)); s.push(r(2, 420))
expect_equal(s.push(r(3, 100, 5.0)), [{"sensor": "a", "start": 0, "count": 2, "max": 5.0, "kind": "correction"}])
`,
      ],
      [
        "The same reading twice counts once",
        `
s = Stream(300, 0, 900)
r = {"id": "x", "sensor": "a", "at": 10, "level": 3}
s.push(r); s.push(r)
expect_equal(s.finish(), [{"sensor": "a", "start": 0, "count": 1, "max": 3, "kind": "final"}])
`,
      ],
    ],
    hidden: [
      [
        "The stormy half hour, exactly",
        `
s, out = Stream(300, 120, 900), []
for reading in READINGS:
    out += [(reading["id"], o["sensor"][0], o["start"], o["count"], o["max"], o["kind"][0]) for o in s.push(reading)]
expect_equal(out, [("r6", "b", 36000, 2, 3.0, "f"), ("r6", "k", 36000, 3, 2.3, "f"), ("r9", "b", 36000, 3, 3.2, "c"), ("r12", "b", 36300, 1, 3.5, "f"), ("r12", "k", 36300, 3, 2.5, "f"), ("r14", "b", 36600, 1, 4.3, "f"), ("r14", "k", 36600, 2, 2.6, "f")])
expect_equal(s.dropped, 1)
`,
      ],
      [
        "Too late is dropped and counted, exactly at the limit",
        `
r = lambda i, at: {"id": i, "sensor": "a", "at": at, "level": 1}
s = Stream(100, 0, 50); s.push(r(1, 10)); s.push(r(2, 149))
expect_equal(s.push(r(3, 20))[0]["kind"], "correction")
s.push(r(4, 150))
expect_equal((s.push(r(5, 30)), s.dropped), ([], 1))
`,
      ],
      [
        "A silent sensor's window is closed by the others",
        `
s = Stream(100, 0, 1000)
s.push({"id": 1, "sensor": "quiet", "at": 5, "level": 9})
expect_equal([o["sensor"] for o in s.push({"id": 2, "sensor": "busy", "at": 100, "level": 1})], ["quiet"])
`,
      ],
      [
        "A repeat after closing makes no correction",
        `
r = lambda i, at: {"id": i, "sensor": "a", "at": at, "level": 1}
s = Stream(100, 0, 1000); s.push(r(1, 10)); s.push(r(2, 100))
expect_equal(s.push(r(1, 10)), [])
`,
      ],
      [
        "Memory stays small over a long night",
        `
s = Stream(60, 30, 120)
for i in range(5000):
    s.push({"id": i, "sensor": "a", "at": i * 10, "level": 1})
check(s.open_windows() <= 5, "old windows are forgotten", "at most 5", s.open_windows())
`,
      ],
      [
        "Several windows close in order, and finish closes the rest",
        `
r = lambda i, sensor, at: {"id": i, "sensor": sensor, "at": at, "level": 1}
s = Stream(100, 0, 1000)
for i, (sensor, at) in enumerate((("b", 10), ("a", 20), ("a", 90))):
    s.push(r(i, sensor, at))
expect_equal([(o["start"], o["sensor"]) for o in s.push(r(9, "a", 500))], [(0, "a"), (0, "b")])
expect_equal([(o["start"], o["kind"]) for o in s.finish()], [(500, "final")])
expect_equal((s.finish(), s.open_windows()), ([], 0))
`,
      ],
    ],
    hints: [
      "Store windows in a dictionary by (start, sensor), each with its count, max, seen ids and whether it's closed.",
      "Update the latest time first, then work out the watermark. It must never go back.",
      "After every push, go through the remembered windows in order: close those whose end is reached, forget those that are `keep` past it.",
    ],
    mistakes: [
      "Using the computer's clock anywhere.",
      "One big set of seen ids that grows for ever.",
      "Closing only the sensor that just sent something.",
      "Letting a late reading move the watermark back.",
    ],
    ask: [
      [
        "window, start, round",
        "`at - at % size`. A reading exactly on the edge starts the next window.",
      ],
      [
        "watermark, latest, wait",
        "The largest `at` so far, minus `wait`. A late reading doesn't lower it.",
      ],
      [
        "late, correction, closed",
        "If the window is already closed but still remembered, change it and return the new result as a correction.",
      ],
      ["duplicate, id, repeat", "Keep the ids inside their window, so they're forgotten together."],
      [
        "memory, forget, keep",
        "Delete a window once the watermark is `keep` seconds past its end.",
      ],
    ],
    plan: [
      "Find a reading's window from its own time.",
      "Keep the latest time and derive the watermark.",
      "Drop and count what's too late.",
      "Update the window, ignoring repeats, and correct if it's closed.",
      "Close, then forget, in order.",
    ],
    changes: [
      {
        title: "Remember windows",
        within: "__init__",
        replaces: ["# Your turn: what must be remembered, and until when?"],
        code: `
        self._latest = None
        # (start, sensor) -> {"count", "max", "ids", "closed"}
        self._windows = {}
`,
        note: "One entry for each window and sensor. The seen ids live inside it, so they're forgotten with it.",
      },
      {
        title: "Handle a reading",
        within: "push",
        replaces: ["return []"],
        code: `
        start = reading["at"] - reading["at"] % self.size
        watermark = reading["at"] - self.wait
        out = []
        for key in sorted(self._windows):
            if not self._windows[key]["closed"] and watermark >= key[0] + self.size:
                self._windows[key]["closed"] = True
                out.append({"sensor": key[1], "start": key[0], "count": self._windows[key]["count"], "max": self._windows[key]["max"], "kind": "final"})
        return out
`,
        note: "Works out the watermark and closes every window that's complete.",
        flaw: "The watermark comes from **this** reading, not from the latest one seen, so a late reading pulls it back. It also never stores the reading itself.",
      },
    ],
    defend: [
      [
        "How would you choose the two minutes of patience?",
        [
          [
            "Measure how late readings really are",
            "measure*",
            "how late",
            "past",
            "history",
            "data",
            "99%",
            "95%",
            "percent*",
            "distribution",
          ],
          [
            "Balance against how soon a warning is needed",
            "warning",
            "40 minutes",
            "soon",
            "balance",
            "trade",
            "too long",
            "leave",
            "act",
          ],
        ],
        "I'd look at past storms and measure how late readings arrive. If 99% come within two minutes, two minutes is enough. People need 40 minutes to leave, so I can spend two of them on being right.",
      ],
      [
        "A sensor's clock is wrong and sends a reading dated tomorrow. What happens, and what would you add?",
        [
          [
            "The watermark jumps and closes everything",
            "jump*",
            "closes everything",
            "watermark",
            "all windows",
            "everything is late",
            "dropped",
          ],
          [
            "Refuse times too far in the future, or a watermark for each sensor",
            "refuse",
            "future",
            "reject",
            "each sensor",
            "per sensor",
            "ignore",
            "limit",
            "check",
          ],
        ],
        "The latest time jumps to tomorrow, all windows close, and every honest reading is dropped as too late. I'd refuse readings more than a few minutes ahead of the others, report that sensor, and perhaps keep a watermark for each sensor.",
      ],
      [
        "The program restarts in the middle of a storm. What's lost, and how do you prevent it?",
        [
          ["Open windows and seen ids are lost", "open windows", "lost", "memory", "ids", "state"],
          [
            "Save them regularly and read again from there",
            "save",
            "checkpoint*",
            "snapshot",
            "replay",
            "read again",
            "disk",
            "queue",
            "kafka",
            "offset",
          ],
        ],
        "The open windows and seen ids live in memory, so they'd be gone. I'd save them every minute together with the position in the queue, and after a restart read again from that position. Because repeats are ignored, reading some twice does no harm.",
      ],
    ],
  }),
];
