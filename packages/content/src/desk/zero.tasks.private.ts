import type { Difficulty } from "@witness/shared";
import { list, p, py, pyTask, tip, type Built, type PyTest } from "./kit.js";

/**
 * Server only: Tasks 2 to 4 of each module of Python from the first line. Functions are taught in
 * module 6, so before that a task is a small program: its values stand at the top, and the hidden
 * checks run it again with other values.
 */

/** Runs the student's program again with other values in the lines at its top. */
const RUN = String.raw`
import contextlib, io, re
def run(**given):
    text = source
    for name, value in given.items():
        text, found = re.subn(rf"(?m)^{name} = .*$", lambda m: f"{name} = {value!r}", text, count=1)
        check(found == 1, f"keep the line that begins with '{name} = ' at the left edge")
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(text, "main.py", "exec"), {"__name__": "__main__"})
    return [line.rstrip() for line in out.getvalue().splitlines()]
`;
const rerun = (test: string) => `${RUN}${test}`;

type Row = {
  n: number;
  level: Difficulty;
  title: string;
  says: Parameters<typeof pyTask>[0]["statement"];
  examples?: Parameters<typeof pyTask>[0]["examples"];
  starter: string;
  visible: PyTest[];
  hidden: PyTest[];
  hints: [string, string, string];
  solution: string;
  mistakes: string[];
  tags: string[];
};
const NUMBER: Record<string, string> = { easy: "Task 2", medium: "Task 3", hard: "Task 4" };
const task = (row: Row): Built =>
  pyTask({
    id: `ai-zero-${row.n}-${row.level}`,
    moduleId: `ai-zero-${row.n}`,
    difficulty: row.level,
    title: `${NUMBER[row.level]}: ${row.title}`,
    statement: row.says,
    ...(row.examples ? { examples: row.examples } : {}),
    starter: row.starter,
    visible: row.visible,
    hidden: row.hidden,
    hints: row.hints,
    solution: row.solution,
    mistakes: row.mistakes,
    tags: row.tags,
  });

export const zeroBuilt: Built[] = [
  /* ------------------------------------------------------------------ 1 What a program is */
  task({
    n: 1,
    level: "easy",
    title: "three lines",
    says: [
      p("Show exactly these three lines, in this order:"),
      py("Namaste, world!\nI can code.\nDay 1 of many"),
      p("Capitals, commas and spaces count."),
    ],
    starter: `
print("Namaste")
`,
    visible: [
      ["The first line", 'expect_equal(printed[0] if printed else "", "Namaste, world!")'],
      ["Three lines", "expect_equal(len(printed), 3)"],
    ],
    hidden: [
      [
        "All three lines, exactly",
        'expect_equal(printed, ["Namaste, world!", "I can code.", "Day 1 of many"])',
      ],
    ],
    hints: [
      "One `print` for each line.",
      "Everything between the quotes is shown exactly as you write it, so compare the full stop and the capitals.",
      'The second line of the program is `print("I can code.")`.',
    ],
    solution: `
print("Namaste, world!")
print("I can code.")
print("Day 1 of many")
`,
    mistakes: ["A missing full stop or comma.", "Quotes that open and never close."],
    tags: ["print"],
  }),
  task({
    n: 1,
    level: "medium",
    title: "let Python work it out",
    says: [
      p(
        "A school buys 24 boxes with 36 pencils each and shares them among 50 children. Show three lines:",
      ),
      list([
        "`pencils: ` and how many there are",
        "`each: ` and how many whole pencils each child gets",
        "`left: ` and how many are left over",
      ]),
      p(
        "Python has to do the sums: write the numbers 24, 36 and 50 into the program, and not the results.",
      ),
    ],
    examples: [
      {
        input: "24 boxes of 36",
        output: "pencils: 864",
        explanation: "A comma in print puts a space between.",
      },
    ],
    starter: `
print("pencils:", 0)
`,
    visible: [["How many pencils", 'expect_equal(printed[0] if printed else "", "pencils: 864")']],
    hidden: [
      ["All three lines", 'expect_equal(printed, ["pencils: 864", "each: 17", "left: 14"])'],
      [
        "Python does the sums",
        'check("864" not in source and "//" in source and "%" in source, "use *, // and % instead of finished results")',
      ],
    ],
    hints: [
      "The number of pencils is boxes times pencils in a box.",
      "`//` tells you how often 50 fits, and `%` tells you what's left.",
      '`print("each:", 24 * 36 // 50)`',
    ],
    solution: `
print("pencils:", 24 * 36)
print("each:", 24 * 36 // 50)
print("left:", 24 * 36 % 50)
`,
    mistakes: [
      "Using `/`, which gives 17.28 pencils.",
      "Working it out on a calculator and typing the results.",
    ],
    tags: ["print", "arithmetic"],
  }),
  task({
    n: 1,
    level: "hard",
    title: "a train ticket",
    says: [
      p("Show this ticket, exactly. The frame has 24 signs in each line."),
      py(
        "+----------------------+\n| PUNE -> NASHIK       |\n| 3 seats x 145        |\n| Total: 435           |\n+----------------------+",
      ),
      p(
        "The 435 must be worked out by Python, and the frame lines must use `*` to repeat the minus sign.",
      ),
      tip('`print("a", 5, "b", sep="")` puts nothing between the parts.'),
    ],
    starter: `
print("+" + "-" * 5 + "+")
`,
    visible: [
      ["The frame", 'expect_equal(printed[0] if printed else "", "+----------------------+")'],
      ["Five lines", "expect_equal(len(printed), 5)"],
    ],
    hidden: [
      [
        "The whole ticket",
        'expect_equal(printed, ["+----------------------+", "| PUNE -> NASHIK       |", "| 3 seats x 145        |", "| Total: 435           |", "+----------------------+"])',
      ],
      [
        "Python does the work",
        'check("435" not in source and "-----" not in source, "let Python work out the total and repeat the minus")',
      ],
    ],
    hints: [
      "The frame has 22 minus signs between the two plus signs.",
      'For the total: text, then the sum, then spaces and the last sign. With `sep=""` you decide about every space yourself.',
      '`print("| Total: ", 3 * 145, " " * 11, "|", sep="")`',
    ],
    solution: `
print("+" + "-" * 22 + "+")
print("| PUNE -> NASHIK       |")
print("| 3 seats x 145        |")
print("| Total: ", 3 * 145, " " * 11, "|", sep="")
print("+" + "-" * 22 + "+")
`,
    mistakes: [
      "Forgetting that a comma in `print` adds a space.",
      "Counting 24 minus signs and then adding the two plus signs.",
    ],
    tags: ["print", "strings"],
  }),
  /* ---------------------------------------------------------------- 2 Variables and types */
  task({
    n: 2,
    level: "easy",
    title: "swap two seats",
    says: [
      p(
        "Two people sit in the wrong seats. Swap the values of `window` and `aisle`, so that the last line shows them the other way round.",
      ),
      p("It must work for any two names, so don't write the names a second time."),
    ],
    starter: `
window = "Ravi"
aisle = "Asha"

# Your turn: swap them.

print("window:", window, "aisle:", aisle)
`,
    visible: [["They've changed places", 'expect_equal(printed[-1], "window: Asha aisle: Ravi")']],
    hidden: [
      [
        "It works for other names",
        rerun('expect_equal(run(window="Sana", aisle="John")[-1], "window: John aisle: Sana")'),
      ],
      [
        "Also for two equal ones",
        rerun('expect_equal(run(window="X", aisle="X")[-1], "window: X aisle: X")'),
      ],
    ],
    hints: [
      "After `window = aisle`, the old value of window is gone. So where could you keep it first?",
      "Use a third name, like an empty chair: put Ravi there for a moment.",
      "`waiting = window`, then `window = aisle`, then `aisle = waiting`.",
    ],
    solution: `
window = "Ravi"
aisle = "Asha"

waiting = window
window = aisle
aisle = waiting

print("window:", window, "aisle:", aisle)
`,
    mistakes: [
      "`window = aisle` and then `aisle = window`: both are Asha now.",
      "Writing the names into the code again.",
    ],
    tags: ["variables"],
  }),
  task({
    n: 2,
    level: "medium",
    title: "split the bill",
    says: [
      p("Friends share a bill and add a tip. Show two lines, with two digits after the point:"),
      py(
        "Total: Rs 1,320.00\nEach: Rs 330.00",
        "For a bill of 1200, a tip of 10 percent and 4 people",
      ),
      p("`bill` arrives as **text**, the way a person would type it."),
    ],
    starter: `
bill = "1200"
tip_percent = 10
people = 4

print("Total: Rs", bill)
`,
    visible: [
      [
        "1200 with 10% for four",
        'expect_equal(printed, ["Total: Rs 1,320.00", "Each: Rs 330.00"])',
      ],
    ],
    hidden: [
      [
        "Other numbers",
        rerun(
          'expect_equal(run(bill="999.60", tip_percent=5, people=3), ["Total: Rs 1,049.58", "Each: Rs 349.86"])',
        ),
      ],
      [
        "No tip, one person",
        rerun(
          'expect_equal(run(bill="80", tip_percent=0, people=1), ["Total: Rs 80.00", "Each: Rs 80.00"])',
        ),
      ],
      [
        "A large bill gets its commas",
        rerun(
          'expect_equal(run(bill="1234567", tip_percent=0, people=1)[0], "Total: Rs 1,234,567.00")',
        ),
      ],
    ],
    hints: [
      "Turn the bill into a number first. It may have a decimal point, so `float` and not `int`.",
      "10 percent more means: times `(1 + tip_percent / 100)`.",
      'Commas and two digits: `f"Total: Rs {total:,.2f}"`.',
    ],
    solution: `
bill = "1200"
tip_percent = 10
people = 4

total = float(bill) * (1 + tip_percent / 100)
print(f"Total: Rs {total:,.2f}")
print(f"Each: Rs {total / people:,.2f}")
`,
    mistakes: ["`bill * 1.1` with text: a TypeError.", "Rounding the total before sharing it."],
    tags: ["types", "f-strings"],
  }),
  task({
    n: 2,
    level: "hard",
    title: "change at the counter",
    says: [
      p(
        "A cashier gives change with as few notes as possible: 500, 100, 20 and 10. Show one line for each, and then what can't be given in notes:",
      ),
      py("500 x 1\n100 x 3\n20 x 2\n10 x 1\nleft: 7", "For a change of 857"),
      p("You only need `//`, `%` and names. No loops, no `if`."),
    ],
    starter: `
change = 857

print("500 x", 0)
`,
    visible: [
      ["857", 'expect_equal(printed, ["500 x 1", "100 x 3", "20 x 2", "10 x 1", "left: 7"])'],
    ],
    hidden: [
      [
        "Nothing to give",
        rerun('expect_equal(run(change=0), ["500 x 0", "100 x 0", "20 x 0", "10 x 0", "left: 0"])'),
      ],
      [
        "Exactly one note",
        rerun(
          'expect_equal(run(change=500), ["500 x 1", "100 x 0", "20 x 0", "10 x 0", "left: 0"])',
        ),
      ],
      [
        "Just below",
        rerun(
          'expect_equal(run(change=499), ["500 x 0", "100 x 4", "20 x 4", "10 x 1", "left: 9"])',
        ),
      ],
      [
        "A lot",
        rerun(
          'expect_equal(run(change=12345), ["500 x 24", "100 x 3", "20 x 2", "10 x 0", "left: 5"])',
        ),
      ],
    ],
    hints: [
      "How many 500s fit into 857? `857 // 500`. And what's left then? `857 % 500`.",
      "Go on with what's left: `left = change % 500`, then `left // 100`, then `left = left % 100`.",
      "It's the same pair of lines four times: show `left // note`, then `left = left % note`.",
    ],
    solution: `
change = 857

left = change
print("500 x", left // 500)
left = left % 500
print("100 x", left // 100)
left = left % 100
print("20 x", left // 20)
left = left % 20
print("10 x", left // 10)
left = left % 10
print("left:", left)
`,
    mistakes: [
      "Dividing the whole change each time instead of what's left.",
      "Using `/`, which gives parts of a note.",
    ],
    tags: ["arithmetic", "variables"],
  }),
  /* ------------------------------------------------------------------- 3 Making decisions */
  task({
    n: 3,
    level: "easy",
    title: "may I ride?",
    says: [
      p(
        "A roller coaster is for people who are at least 120 cm tall **and** at least 8 years old. With an adult, 6 is enough, but the height stays.",
      ),
      p("Show `Welcome!` or `Sorry, not yet.`"),
    ],
    starter: `
height = 125
age = 7
with_adult = True

print("Sorry, not yet.")
`,
    visible: [["7 years, 125 cm, with an adult", 'expect_equal(printed, ["Welcome!"])']],
    hidden: [
      [
        "All the edges",
        rerun(`
cases = [(120, 8, False, True), (119, 8, False, False), (120, 7, False, False), (120, 6, True, True), (120, 5, True, False), (119, 30, True, False), (180, 40, False, True)]
for height, age, adult, ok in cases:
    expect_equal(run(height=height, age=age, with_adult=adult), ["Welcome!" if ok else "Sorry, not yet."], f"height {height}, age {age}, with an adult: {adult}")
`),
      ],
    ],
    hints: [
      "The height is needed in every case. The age depends on the adult.",
      "“At least” includes the number: `>=`.",
      "`height >= 120 and (age >= 8 or (with_adult and age >= 6))`",
    ],
    solution: `
height = 125
age = 7
with_adult = True

if height >= 120 and (age >= 8 or (with_adult and age >= 6)):
    print("Welcome!")
else:
    print("Sorry, not yet.")
`,
    mistakes: [
      "Forgetting the brackets around the part with `or`.",
      "Using `>` where “at least” was said.",
    ],
    tags: ["conditions"],
  }),
  task({
    n: 3,
    level: "medium",
    title: "delivery price",
    says: [
      p("A courier's price in rupees:"),
      list([
        "up to 1 kg: 40. Up to 5 kg: 70. Up to 20 kg: 150. Heavier: not possible.",
        "Express doubles the price.",
        "From 100 km there's 30 more, after the doubling.",
      ]),
      p("Show `Rs 110` or `We can't send that.` A weight of 0 or less can't be sent either."),
    ],
    examples: [
      { input: "weight 0.8, km 250, express True", output: "Rs 110", explanation: "40 × 2 + 30." },
    ],
    starter: `
weight = 0.8
km = 250
express = True

print("Rs", 0)
`,
    visible: [["0.8 kg, 250 km, express", 'expect_equal(printed, ["Rs 110"])']],
    hidden: [
      [
        "The edges of the weights",
        rerun(`
for weight, price in ((1, 40), (1.1, 70), (5, 70), (5.01, 150), (20, 150)):
    expect_equal(run(weight=weight, km=10, express=False), [f"Rs {price}"], f"{weight} kg")
`),
      ],
      [
        "The edge of the distance",
        rerun(
          'expect_equal([run(weight=1, km=k, express=False) for k in (99, 100)], [["Rs 40"], ["Rs 70"]])',
        ),
      ],
      [
        "What can't be sent shows only that",
        rerun(
          'expect_equal([run(weight=w, km=500, express=True) for w in (20.5, 0, -2)], [["We can\'t send that."]] * 3)',
        ),
      ],
      [
        "Everything together",
        rerun('expect_equal(run(weight=12, km=100, express=True), ["Rs 330"])'),
      ],
    ],
    hints: [
      "Sort out what can't be sent first. Everything else goes into `else`.",
      "Choose the price by weight with `elif`. Then two separate `if`s: express, and the distance.",
      "Double before you add the 30.",
    ],
    solution: `
weight = 0.8
km = 250
express = True

if weight <= 0 or weight > 20:
    print("We can't send that.")
else:
    if weight <= 1:
        price = 40
    elif weight <= 5:
        price = 70
    else:
        price = 150
    if express:
        price = price * 2
    if km >= 100:
        price = price + 30
    print("Rs", price)
`,
    mistakes: [
      "Adding the 30 before the doubling.",
      "Printing a price as well as “We can't send that.”",
    ],
    tags: ["conditions", "elif"],
  }),
  task({
    n: 3,
    level: "hard",
    title: "tomorrow's date",
    says: [
      p(
        "From `day`, `month` and `year`, show the date of the **next** day as `1.3.2024`. Remember the lengths of the months, leap years, and the end of the year.",
      ),
      list([
        "30 days: April, June, September, November. February has 28, or 29 in a leap year.",
        "Leap year: divisible by 400, or by 4 but not by 100.",
      ]),
    ],
    starter: `
day = 28
month = 2
year = 2023

print("1.1.2000")
`,
    visible: [["28.2.2023", 'expect_equal(printed, ["1.3.2023"])']],
    hidden: [
      ["An ordinary day", rerun('expect_equal(run(day=14, month=8, year=2025), ["15.8.2025"])')],
      [
        "Leap years",
        rerun(`
for d, y, want in ((28, 2024, "29.2.2024"), (29, 2024, "1.3.2024"), (28, 1900, "1.3.1900"), (28, 2000, "29.2.2000")):
    expect_equal(run(day=d, month=2, year=y), [want])
`),
      ],
      [
        "The end of every month",
        rerun(`
import datetime
for m in range(1, 13):
    last = (datetime.date(2025 + m // 12, m % 12 + 1, 1) - datetime.timedelta(days=1)).day
    after = datetime.date(2025, m, last) + datetime.timedelta(days=1)
    expect_equal(run(day=last, month=m, year=2025), [f"{after.day}.{after.month}.{after.year}"])
    expect_equal(run(day=last - 1, month=m, year=2025), [f"{last}.{m}.2025"])
`),
      ],
    ],
    hints: [
      "First find out how many days this month has. That's an `if` of its own.",
      "Then: is it the last day? If not, only the day grows.",
      "On the last day, the day becomes 1 and the month grows. In December the month becomes 1 and the year grows.",
    ],
    solution: `
day = 28
month = 2
year = 2023

leap = year % 400 == 0 or (year % 4 == 0 and year % 100 != 0)
if month == 2:
    days = 29 if leap else 28
elif month == 4 or month == 6 or month == 9 or month == 11:
    days = 30
else:
    days = 31

if day < days:
    day = day + 1
else:
    day = 1
    if month == 12:
        month = 1
        year = year + 1
    else:
        month = month + 1
print(f"{day}.{month}.{year}")
`,
    mistakes: [
      "Writing `month == 4 or 6 or 9`, which is always true.",
      "Forgetting that 1900 wasn't a leap year.",
      "Changing the month to 13.",
    ],
    tags: ["conditions", "dates"],
  }),
  /* ------------------------------------------------------------------------------ 4 Loops */
  task({
    n: 4,
    level: "easy",
    title: "add up the even ones",
    says: [p("Add up all even numbers from 1 to `n`, n included. Show only the sum.")],
    examples: [{ input: "n = 10", output: "30", explanation: "2 + 4 + 6 + 8 + 10." }],
    starter: `
n = 10

total = 0
print(total)
`,
    visible: [["Up to 10", 'expect_equal(printed, ["30"])']],
    hidden: [
      [
        "An odd end, and small ones",
        rerun('expect_equal([run(n=k) for k in (11, 2, 1, 0)], [["30"], ["2"], ["0"], ["0"]])'),
      ],
      ["A long one", rerun('expect_equal(run(n=1000), ["250500"])')],
    ],
    hints: [
      "Even means: `number % 2 == 0`.",
      "`range(1, n + 1)` includes n.",
      "Or go in steps of two: `range(2, n + 1, 2)`.",
    ],
    solution: `
n = 10

total = 0
for number in range(2, n + 1, 2):
    total += number
print(total)
`,
    mistakes: ["`range(1, n)` leaves out n.", "Printing inside the loop."],
    tags: ["loops", "range"],
  }),
  task({
    n: 4,
    level: "medium",
    title: "FizzBuzz, the famous one",
    says: [
      p(
        "Count from 1 to `n`, one number a line. But instead of numbers divisible by 3 show `Fizz`, by 5 `Buzz`, and by both `FizzBuzz`.",
      ),
      p("At the end, show how many numbers were replaced: `replaced: 7`."),
    ],
    starter: `
n = 15

for i in range(n):
    print(i)
`,
    visible: [
      [
        "Up to 15",
        'expect_equal(printed, ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz", "replaced: 7"])',
      ],
    ],
    hidden: [
      [
        "Up to 100",
        rerun(`
want = ["FizzBuzz" if i % 15 == 0 else "Fizz" if i % 3 == 0 else "Buzz" if i % 5 == 0 else str(i) for i in range(1, 101)]
expect_equal(run(n=100), want + ["replaced: 47"])
`),
      ],
      ["Up to 1", rerun('expect_equal(run(n=1), ["1", "replaced: 0"])')],
    ],
    hints: [
      "Which question must come first? 15 is divisible by 3, too.",
      "Ask about both first, then 3, then 5, else the number.",
      "Count with a name that starts at 0 before the loop. It grows in three of the four branches.",
    ],
    solution: `
n = 15

replaced = 0
for i in range(1, n + 1):
    if i % 15 == 0:
        print("FizzBuzz")
        replaced += 1
    elif i % 3 == 0:
        print("Fizz")
        replaced += 1
    elif i % 5 == 0:
        print("Buzz")
        replaced += 1
    else:
        print(i)
print("replaced:", replaced)
`,
    mistakes: ["Asking about 3 first, so FizzBuzz never appears.", "Starting at 0."],
    tags: ["loops", "conditions", "interview"],
  }),
  task({
    n: 4,
    level: "hard",
    title: "the longest winning run",
    says: [
      p(
        "A cricket team's season as text: `W` won, `L` lost, `D` draw. Show the length of the longest row of wins, and the number of the match where it began, counted from 1:",
      ),
      py("longest: 3 from match 5", "For WWLDWWWLW"),
      p("With several equally long ones, take the first. Without any win, show `longest: 0`."),
    ],
    starter: `
season = "WWLDWWWLW"

print("longest: 0")
`,
    visible: [["WWLDWWWLW", 'expect_equal(printed, ["longest: 3 from match 5"])']],
    hidden: [
      [
        "A tie goes to the first",
        rerun('expect_equal(run(season="WWLWW"), ["longest: 2 from match 1"])'),
      ],
      [
        "At the very end",
        rerun('expect_equal(run(season="LWLWWWW"), ["longest: 4 from match 4"])'),
      ],
      [
        "Nothing won, nothing played, everything won",
        rerun(
          'expect_equal([run(season=s) for s in ("LDL", "", "WWW")], [["longest: 0"], ["longest: 0"], ["longest: 3 from match 1"]])',
        ),
      ],
    ],
    hints: [
      "Keep two numbers: how long the present run is, and the longest so far.",
      "A win makes the present run longer. Everything else sets it back to 0.",
      "If the run ends at match i and is `run_now` long, it began at `i - run_now + 1`. Compare with `>`, so ties keep the first.",
    ],
    solution: `
season = "WWLDWWWLW"

run_now = 0
best = 0
start = 0
match = 0
for result in season:
    match += 1
    if result == "W":
        run_now += 1
        if run_now > best:
            best = run_now
            start = match - run_now + 1
    else:
        run_now = 0
if best == 0:
    print("longest: 0")
else:
    print(f"longest: {best} from match {start}")
`,
    mistakes: [
      "Checking the best only when a run ends, so a run at the very end is missed.",
      "Using `>=`, which takes the last of equal runs.",
    ],
    tags: ["loops", "accumulator"],
  }),
  /* ------------------------------------------------------------------- 5 Lists and strings */
  task({
    n: 5,
    level: "easy",
    title: "initials",
    says: [
      p("Show the initials of a name, in capitals and with a full stop after each: `A.P.J.K.`"),
      p("Names may have extra spaces and any mixture of capitals."),
    ],
    examples: [{ input: 'name = "avul pakir  jainulabdeen kalam"', output: "A.P.J.K." }],
    starter: `
name = "avul pakir  jainulabdeen kalam"

print(name[0])
`,
    visible: [["Four words", 'expect_equal(printed, ["A.P.J.K."])']],
    hidden: [
      [
        "Other names",
        rerun(
          'expect_equal([run(name=n) for n in ("Asha Rao", "  ravi  ", "SANA khan ALI")], [["A.R."], ["R."], ["S.K.A."]])',
        ),
      ],
      [
        "An empty name shows an empty line",
        rerun('expect_equal([line for line in run(name="   ") if line], [])'),
      ],
    ],
    hints: [
      "`name.split()` without anything in the brackets copes with extra spaces.",
      "Take `word[0]` of each word, and `.upper()`.",
      'Start with `initials = ""` and add to it in the loop.',
    ],
    solution: `
name = "avul pakir  jainulabdeen kalam"

initials = ""
for word in name.split():
    initials += word[0].upper() + "."
print(initials)
`,
    mistakes: ['`split(" ")` gives empty words where there are two spaces, and `word[0]` crashes.'],
    tags: ["strings", "split"],
  }),
  task({
    n: 5,
    level: "medium",
    title: "a week of temperatures",
    says: [
      p("From a list of temperatures, show four lines:"),
      py(
        "hottest: 41 on day 5\naverage: 34.1\nabove average: [38, 41, 36]\nrises: 3",
        "For [31, 34, 29, 38, 41, 36, 30]",
      ),
      p(
        "Days are counted from 1. `average` has one digit after the point. `rises` counts how often a day was warmer than the day before. The list has at least one number.",
      ),
    ],
    starter: `
temps = [31, 34, 29, 38, 41, 36, 30]

print("hottest:", max(temps))
`,
    visible: [
      [
        "The example week",
        'expect_equal(printed, ["hottest: 41 on day 5", "average: 34.1", "above average: [38, 41, 36]", "rises: 3"])',
      ],
    ],
    hidden: [
      [
        "One day only",
        rerun(
          'expect_equal(run(temps=[20]), ["hottest: 20 on day 1", "average: 20.0", "above average: []", "rises: 0"])',
        ),
      ],
      [
        "The hottest twice: the first one",
        rerun('expect_equal(run(temps=[5, 9, 1, 9])[0], "hottest: 9 on day 2")'),
      ],
      [
        "Below zero",
        rerun(
          'expect_equal(run(temps=[-5, -2, -9]), ["hottest: -2 on day 2", "average: -5.3", "above average: [-5, -2]", "rises: 1"])',
        ),
      ],
      [
        "The exact average decides, not the rounded one",
        rerun('expect_equal(run(temps=[1, 1, 1, 1, 1, 1.4])[2], "above average: [1.4]")'),
      ],
    ],
    hints: [
      "`temps.index(max(temps))` is the place of the first largest one, counted from 0.",
      "Keep the average in a name. Round only when you show it: `{average:.1f}`.",
      "For the rises, go through `range(1, len(temps))` and compare `temps[i]` with `temps[i - 1]`.",
    ],
    solution: `
temps = [31, 34, 29, 38, 41, 36, 30]

hottest = max(temps)
average = sum(temps) / len(temps)
rises = 0
for i in range(1, len(temps)):
    if temps[i] > temps[i - 1]:
        rises += 1

print(f"hottest: {hottest} on day {temps.index(hottest) + 1}")
print(f"average: {average:.1f}")
print("above average:", [t for t in temps if t > average])
print("rises:", rises)
`,
    mistakes: [
      "Counting the days from 0.",
      "Comparing the first day with the last one: `temps[i - 1]` for i = 0 is the last value.",
    ],
    tags: ["lists", "slicing"],
  }),
  task({
    n: 5,
    level: "hard",
    title: "is it a palindrome?",
    says: [
      p(
        "A palindrome reads the same from both ends. Signs, spaces and capitals don't count: “Was it a car or a cat I saw?” is one.",
      ),
      p(
        "Show `yes` or `no`. If it's `no`, add the first pair of letters that don't match, in small letters: `no: a and b`. An empty text, or one with only signs, is a `yes`.",
      ),
    ],
    starter: `
text = "Was it a car or a cat I saw?"

print("no")
`,
    visible: [["The cat", 'expect_equal(printed, ["yes"])']],
    hidden: [
      [
        "Not one, and where",
        rerun(
          'expect_equal([run(text=t) for t in ("Python", "abca", "Madam, I am Arun")], [["no: p and n"], ["no: b and c"], ["no: m and n"]])',
        ),
      ],
      [
        "Digits count",
        rerun(
          'expect_equal([run(text=t) for t in ("1221", "12 3 21!", "12")], [["yes"], ["yes"], ["no: 1 and 2"]])',
        ),
      ],
      [
        "Nothing left",
        rerun('expect_equal([run(text=t) for t in ("", "?!", "a")], [["yes"]] * 3)'),
      ],
    ],
    hints: [
      "First build a clean version: only what `letter.isalnum()` accepts, in small letters.",
      "For the answer alone, `clean == clean[::-1]` is enough. For the pair, you have to compare letter by letter.",
      "Compare `clean[i]` with `clean[-1 - i]` for the first half, and stop at the first difference with `break`.",
    ],
    solution: `
text = "Was it a car or a cat I saw?"

clean = [letter for letter in text.lower() if letter.isalnum()]
answer = "yes"
for i in range(len(clean) // 2):
    if clean[i] != clean[-1 - i]:
        answer = f"no: {clean[i]} and {clean[-1 - i]}"
        break
print(answer)
`,
    mistakes: [
      "Forgetting the `break`, so the last difference is shown instead of the first.",
      "`clean[-i]` for i = 0 is the first letter again.",
    ],
    tags: ["strings", "interview"],
  }),
  /* -------------------------------------------------------------------------- 6 Functions */
  task({
    n: 6,
    level: "easy",
    title: "from Celsius and back",
    says: [
      p(
        "Write `to_f(c)` and `to_c(f)`. Fahrenheit is Celsius times 9/5 plus 32. Round both to one digit.",
      ),
      p(
        "Then write `describe(c)`. It returns “cold” below 15, “warm” below 30, and otherwise “hot”.",
      ),
    ],
    examples: [
      { input: "to_f(37)", output: "98.6" },
      { input: "describe(30)", output: "'hot'" },
    ],
    starter: `
def to_f(c):
    print(c)
`,
    visible: [
      ["37 °C", "expect_close(to_f(37), 98.6)"],
      ["Back again", "expect_close(to_c(212), 100)"],
      [
        "The edges",
        'expect_equal([describe(c) for c in (14.9, 15, 29.9, 30)], ["cold", "warm", "warm", "hot"])',
      ],
    ],
    hidden: [
      [
        "Both ways",
        "expect_close([to_c(to_f(c)) for c in (-40, 0, 21.5, 100)], [-40, 0, 21.5, 100], tol=0.06)",
      ],
      ["They return and don't print", "expect_equal(printed, [])"],
      ["Rounded to one digit", "expect_equal(to_c(100), 37.8)"],
    ],
    hints: [
      "Each function needs a `return`.",
      "Backwards: first minus 32, then times 5/9. Mind the brackets.",
      "`round(x, 1)` keeps one digit.",
    ],
    solution: `
def to_f(c):
    return round(c * 9 / 5 + 32, 1)


def to_c(f):
    return round((f - 32) * 5 / 9, 1)


def describe(c):
    if c < 15:
        return "cold"
    if c < 30:
        return "warm"
    return "hot"
`,
    mistakes: ["`f - 32 * 5 / 9` without brackets.", "Printing instead of returning."],
    tags: ["functions"],
  }),
  task({
    n: 6,
    level: "medium",
    title: "is the password good enough?",
    says: [
      p(
        "Write `problems(password, shortest=8)`. It returns a list of what's wrong, in this order. An empty list means it's good.",
      ),
      list([
        "`too short`: fewer than `shortest` characters",
        "`no digit`",
        "`no capital letter`",
        "`has a space`",
      ]),
      p("Then write `is_good(password)` in one line, using `problems`."),
    ],
    examples: [
      { input: 'problems("secret")', output: "['too short', 'no digit', 'no capital letter']" },
    ],
    starter: `
def problems(password, shortest=8):
    return []


def is_good(password):
    return False
`,
    visible: [
      [
        "“secret” has three",
        'expect_equal(problems("secret"), ["too short", "no digit", "no capital letter"])',
      ],
      ["A good one", 'expect_equal((problems("Mango2026"), is_good("Mango2026")), ([], True))'],
    ],
    hidden: [
      [
        "The order stays",
        'expect_equal(problems("a b"), ["too short", "no digit", "no capital letter", "has a space"])',
      ],
      [
        "Exactly long enough",
        'expect_equal((problems("Abcdef12"), problems("Abcdef1")), ([], ["too short"]))',
      ],
      [
        "Another limit",
        'expect_equal((problems("Ab1", shortest=3), problems("Abcdefgh1", 12)), ([], ["too short"]))',
      ],
      ["Empty", 'expect_equal(problems(""), ["too short", "no digit", "no capital letter"])'],
      ["Two calls don't share a list", 'problems("a"); expect_equal(problems("Mango2026"), [])'],
    ],
    hints: [
      "Start with an empty list and `append` each problem you find.",
      "`any(letter.isdigit() for letter in password)` asks whether at least one is a digit. A loop works, too.",
      "`is_good` is `return problems(password) == []`.",
    ],
    solution: `
def problems(password, shortest=8):
    found = []
    if len(password) < shortest:
        found.append("too short")
    if not any(letter.isdigit() for letter in password):
        found.append("no digit")
    if not any(letter.isupper() for letter in password):
        found.append("no capital letter")
    if " " in password:
        found.append("has a space")
    return found


def is_good(password):
    return problems(password) == []
`,
    mistakes: [
      "Returning at the first problem.",
      "Using `elif`, so only one problem is ever found.",
    ],
    tags: ["functions", "defaults"],
  }),
  task({
    n: 6,
    level: "hard",
    title: "money in words",
    says: [
      p(
        "Cheques need the amount in words. Write `in_words(n)` for whole numbers from 0 to 9,999,999, in the Indian way with thousand and lakh.",
      ),
      py(
        'in_words(0)          # "zero"\nin_words(42)         # "forty two"\nin_words(305)        # "three hundred five"\nin_words(1250000)    # "twelve lakh fifty thousand"',
      ),
      p(
        "Small letters, one space between words, no “and” and no hyphens. Break it into smaller functions.",
      ),
    ],
    starter: `
ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
        "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]


def below_hundred(n):
    return ONES[n]


def in_words(n):
    return below_hundred(n)
`,
    visible: [
      [
        "Small ones",
        'expect_equal([in_words(n) for n in (0, 7, 13, 20, 42, 99)], ["zero", "seven", "thirteen", "twenty", "forty two", "ninety nine"])',
      ],
      [
        "Hundreds",
        'expect_equal([in_words(n) for n in (100, 305, 999)], ["one hundred", "three hundred five", "nine hundred ninety nine"])',
      ],
    ],
    hidden: [
      [
        "Thousands",
        'expect_equal([in_words(n) for n in (1000, 2019, 45000, 99999)], ["one thousand", "two thousand nineteen", "forty five thousand", "ninety nine thousand nine hundred ninety nine"])',
      ],
      [
        "Lakhs",
        'expect_equal([in_words(n) for n in (100000, 1250000, 9999999, 700001)], ["one lakh", "twelve lakh fifty thousand", "ninety nine lakh ninety nine thousand nine hundred ninety nine", "seven lakh one"])',
      ],
      [
        "No double spaces anywhere",
        `
for n in range(0, 9999999, 7919):
    text = in_words(n)
    check(text == " ".join(text.split()) and text, f"spaces in {n}", None, text)
`,
      ],
    ],
    hints: [
      "`below_hundred`: up to 19 it's in ONES. From 20 on, it's TENS[n // 10] and ONES[n % 10], if that isn't 0.",
      "Then take the number apart: `n // 100000` lakh, then what's left `// 1000` thousand, then `// 100` hundred, then the rest.",
      "Collect the words in a list and join them at the end with one space. That way there are never double spaces.",
    ],
    solution: `
ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
        "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]


def below_hundred(n):
    if n < 20:
        return ONES[n]
    return " ".join(word for word in (TENS[n // 10], ONES[n % 10]) if word)


def in_words(n):
    if n == 0:
        return "zero"
    words = []
    for size, name in ((100000, "lakh"), (1000, "thousand"), (100, "hundred")):
        if n >= size:
            words += [below_hundred(n // size), name]
            n = n % size
    if n:
        words.append(below_hundred(n))
    return " ".join(words)
`,
    mistakes: [
      "“twenty ” with a space at the end for round numbers.",
      "“zero hundred” in the middle.",
      "Forgetting 10 to 19.",
    ],
    tags: ["functions", "decomposition"],
  }),
  /* -------------------------------------------------------------- 7 Dictionaries and sets */
  task({
    n: 7,
    level: "easy",
    title: "the shopping basket",
    says: [
      p(
        "`prices` is a dictionary from item to price. `basket` is a list of items, with repeats. Write `cost(basket, prices)` that returns `(total, unknown)`: the sum of what has a price, and a sorted list of items without one, each once.",
      ),
    ],
    examples: [{ input: 'cost(["tea", "tea", "gum"], {"tea": 15})', output: "(30, ['gum'])" }],
    starter: `
def cost(basket, prices):
    return 0, []
`,
    visible: [
      [
        "Two teas and a gum",
        'expect_equal(cost(["tea", "tea", "gum"], {"tea": 15}), (30, ["gum"]))',
      ],
    ],
    hidden: [
      ["Unknown ones once and sorted", 'expect_equal(cost(["z", "a", "z"], {}), (0, ["a", "z"]))'],
      ["An empty basket", 'expect_equal(cost([], {"tea": 15}), (0, []))'],
      ["Something free isn't unknown", 'expect_equal(cost(["water"], {"water": 0}), (0, []))'],
      [
        "The prices stay as they were",
        'p = {"tea": 15}; cost(["x"], p); expect_equal(p, {"tea": 15})',
      ],
    ],
    hints: [
      "Ask `if item in prices` before you look up.",
      "Collect unknown ones in a set, so repeats vanish.",
      "`return total, sorted(unknown)`",
    ],
    solution: `
def cost(basket, prices):
    total, unknown = 0, set()
    for item in basket:
        if item in prices:
            total += prices[item]
        else:
            unknown.add(item)
    return total, sorted(unknown)
`,
    mistakes: ["`if prices.get(item)` treats a price of 0 as unknown."],
    tags: ["dictionaries", "sets"],
  }),
  task({
    n: 7,
    level: "medium",
    title: "top words",
    says: [
      p(
        "Write `top_words(text, n, ignore=())` that returns the n most frequent words as a list of `(word, count)`. Small letters, signs `.,!?;:\"'()` at the ends of words don't count. For equal counts, alphabetical order. Words in `ignore` are left out.",
      ),
    ],
    examples: [{ input: 'top_words("Go, go! Stop.", 2)', output: "[('go', 2), ('stop', 1)]" }],
    starter: `
def top_words(text, n, ignore=()):
    return []
`,
    visible: [
      ["Go, go! Stop.", 'expect_equal(top_words("Go, go! Stop.", 2), [("go", 2), ("stop", 1)])'],
    ],
    hidden: [
      [
        "Ties go by the alphabet",
        'expect_equal(top_words("pear fig apple fig pear kiwi", 3), [("fig", 2), ("pear", 2), ("apple", 1)])',
      ],
      [
        "Ignored words",
        'expect_equal(top_words("the cat and the dog", 5, ignore=("the", "and")), [("cat", 1), ("dog", 1)])',
      ],
      [
        "Signs inside a word stay",
        'expect_equal(top_words("(don\'t) \\"don\'t\\" well-known", 2), [("don\'t", 2), ("well-known", 1)])',
      ],
      ["Only signs aren't a word", 'expect_equal(top_words("hi ... ! hi", 5), [("hi", 2)])'],
      [
        "More asked than there are, and nothing at all",
        'expect_equal((len(top_words("a b", 10)), top_words("", 3)), (2, []))',
      ],
    ],
    hints: [
      '`word.strip(".,!?;:\\"\'()")` takes those signs from both ends and leaves the middle alone.',
      "Count with a dictionary. Skip empty words and those in `ignore`.",
      "`sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))[:n]` sorts by count, then by the word.",
    ],
    solution: `
def top_words(text, n, ignore=()):
    counts = {}
    for word in text.lower().split():
        word = word.strip(".,!?;:\\"'()")
        if word and word not in ignore:
            counts[word] = counts.get(word, 0) + 1
    return sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))[:n]
`,
    mistakes: [
      "`reverse=True` turns the alphabet round as well.",
      "`replace` also removes the apostrophe inside don't.",
    ],
    tags: ["dictionaries", "sorting", "text"],
  }),
  task({
    n: 7,
    level: "hard",
    title: "who owes whom?",
    says: [
      p(
        "Friends on a trip: each entry `(who, amount, sharers)` says who paid how much, and for whom. Write two functions:",
      ),
      list([
        "`balances(entries)` returns `{name: balance}`, rounded to 2 digits. Plus means: gets money back. Everyone who appears is in it.",
        "`settle(balances)` returns payments `(from, to, amount)` that bring everyone to 0: again and again, the one who owes most pays the one who gets most, as much as possible. For ties, the name that comes first in the alphabet. Amounts below 0.01 are ignored.",
      ]),
    ],
    examples: [
      {
        input: 'balances([("Asha", 300, ["Asha", "Ravi", "Sana"])])',
        output: "{'Asha': 200.0, 'Ravi': -100.0, 'Sana': -100.0}",
      },
    ],
    starter: `
def balances(entries):
    return {}


def settle(balances):
    return []
`,
    visible: [
      [
        "One dinner for three",
        'expect_equal(balances([("Asha", 300, ["Asha", "Ravi", "Sana"])]), {"Asha": 200, "Ravi": -100, "Sana": -100})',
      ],
      [
        "Two payments settle it",
        'expect_equal(settle({"Asha": 200, "Ravi": -100, "Sana": -100}), [("Ravi", "Asha", 100), ("Sana", "Asha", 100)])',
      ],
    ],
    hidden: [
      [
        "Paying only for others",
        'expect_equal(balances([("A", 90, ["B", "C"])]), {"A": 90, "B": -45, "C": -45})',
      ],
      [
        "Several entries",
        'expect_equal(balances([("A", 100, ["A", "B"]), ("B", 60, ["A", "B"])]), {"A": 20, "B": -20})',
      ],
      [
        "The largest first",
        'expect_equal(settle({"A": 50, "B": 100, "C": -120, "D": -30}), [("C", "B", 100), ("D", "A", 30), ("C", "A", 20)])',
      ],
      [
        "After the payments, everyone is at 0",
        `
import random
rng = random.Random(3); names = list("ABCDEFG")
for _ in range(30):
    b = balances([(rng.choice(names), rng.randint(1, 900), rng.sample(names, rng.randint(1, 6))) for _ in range(8)])
    left = dict(b)
    pays = settle(b)
    for a, c, amount in pays:
        check(amount > 0, "amounts are positive"); left[a] += amount; left[c] -= amount
    check(all(abs(v) < 0.1 for v in left.values()), "everyone should be at 0", None, left)
    check(len(pays) < len(b), "at most one payment fewer than people")
`,
      ],
      [
        "Thirds of a rupee don't loop for ever",
        'expect_equal(settle(balances([("A", 100, ["A", "B", "C"])])), [("B", "A", 33.33), ("C", "A", 33.33)])',
      ],
      [
        "Nothing to settle, and the input stays",
        'b = {"A": 5, "B": -5}; settle(b); expect_equal((b, settle({"A": 0.0}), settle({})), ({"A": 5, "B": -5}, [], []))',
      ],
    ],
    hints: [
      "For `balances`: the payer gets plus the amount, each sharer minus their part. Use `.get(name, 0)`.",
      "`min(left, key=lambda name: (left[name], name))` finds the one who owes most, `min(left, key=lambda name: (-left[name], name))` the one who gets most.",
      "Pay the smaller of the two amounts, round it to 2 digits, change both balances and go on. Stop when the amount is below 0.01.",
    ],
    solution: `
def balances(entries):
    out = {}
    for who, amount, sharers in entries:
        out[who] = out.get(who, 0) + amount
        for name in sharers:
            out[name] = out.get(name, 0) - amount / len(sharers)
    return {name: round(value, 2) for name, value in out.items()}


def settle(balances):
    left, payments = dict(balances), []
    while left:
        owes = min(left, key=lambda name: (left[name], name))
        gets = min(left, key=lambda name: (-left[name], name))
        amount = round(min(-left[owes], left[gets]), 2)
        if amount < 0.01:
            break
        payments.append((owes, gets, amount))
        left[owes] += amount
        left[gets] -= amount
    return payments
`,
    mistakes: [
      "Waiting for exactly 0, which decimals never reach.",
      "Changing the dictionary that was handed in.",
      "Forgetting that the payer may not be among the sharers.",
    ],
    tags: ["dictionaries", "greedy"],
  }),
  /* ---------------------------------------------------------------- 8 Finding and fixing bugs */
  task({
    n: 8,
    level: "easy",
    title: "repair three functions",
    says: [
      p(
        "Each function has one bug. The text in quotes says what it should do. Repair them and change as little as possible.",
      ),
    ],
    starter: `
def is_adult(age):
    """True from 18 on."""
    return age > 18


def last_three(items):
    """The last three, or all if there are fewer."""
    return items[len(items) - 3 :]


def shout(words):
    """A NEW list with every word in capitals. The old list stays."""
    for i in range(len(words)):
        words[i] = words[i].upper()
    return words
`,
    visible: [
      ["18 counts", "expect_equal([is_adult(a) for a in (17, 18, 19)], [False, True, True])"],
      [
        "The old list stays",
        'w = ["a", "b"]; out = shout(w); expect_equal((out, w), (["A", "B"], ["a", "b"]))',
      ],
    ],
    hidden: [
      [
        "Lists of any length",
        "expect_equal([last_three(list(range(n))) for n in (0, 1, 2, 3, 5)], [[], [0], [0, 1], [0, 1, 2], [2, 3, 4]])",
      ],
      [
        "Empty lists and mixed words",
        'expect_equal((shout([]), shout(["Hi", "OK"])), ([], ["HI", "OK"]))',
      ],
    ],
    hints: [
      "Try the edge of each: exactly 18, a list with two items, and look at the old list afterwards.",
      "For two items, `len(items) - 3` is −1. What does `items[-1:]` give?",
      "`items[-3:]` copes with short lists. And `[word.upper() for word in words]` makes a new list.",
    ],
    solution: `
def is_adult(age):
    """True from 18 on."""
    return age >= 18


def last_three(items):
    """The last three, or all if there are fewer."""
    return items[-3:]


def shout(words):
    """A NEW list with every word in capitals. The old list stays."""
    return [word.upper() for word in words]
`,
    mistakes: ["Testing only with a long list, where the second bug doesn't show."],
    tags: ["debugging"],
  }),
  task({
    n: 8,
    level: "medium",
    title: "read a messy price list",
    says: [
      p(
        "Lines look like `rice: 60` or ` Dal :120.50`. Write `read_prices(lines)` that returns `(prices, errors)`.",
      ),
      list([
        "`prices`: `{name in small letters: price as a float}`.",
        "`errors`: one text for each bad line, `line 3: …`, counted from 1. The rest of the sentence is yours, but it must not be empty.",
        "Bad are: no colon, no name, a price that isn't a number or is below 0, and a name that came before (the first one stays).",
        "Empty lines are skipped without an error, but they count for the line numbers.",
      ]),
    ],
    starter: `
def read_prices(lines):
    return {}, []
`,
    visible: [
      [
        "Good and bad ones",
        `
prices, errors = read_prices(["rice: 60", " Dal :120.50", "oil", "", "tea: ten"])
expect_equal(prices, {"rice": 60.0, "dal": 120.5})
expect_equal([e.split(":")[0] for e in errors], ["line 3", "line 5"])
`,
      ],
    ],
    hidden: [
      [
        "Below zero, no name, twice",
        `
prices, errors = read_prices(["a: -1", ": 5", "b: 2", "B : 3"])
expect_equal((prices, [e.split(":")[0] for e in errors]), ({"b": 2.0}, ["line 1", "line 2", "line 4"]))
`,
      ],
      [
        "nan and inf aren't prices",
        'expect_equal(len(read_prices(["a: nan", "b: inf", "c: 1"])[1]), 2)',
      ],
      [
        "Every error says something",
        `
_, errors = read_prices(["oil", "a: x"])
check(all(len(e.split(":", 1)[1].strip()) > 3 for e in errors), "explain what's wrong", None, errors)
`,
      ],
      [
        "A free thing is fine, and so is an empty list",
        'expect_equal((read_prices(["water: 0"]), read_prices([])), (({"water": 0.0}, []), ({}, [])))',
      ],
    ],
    hints: [
      "`enumerate(lines, start=1)` gives the numbers. Put a `try` around the work for one line.",
      '`raise ValueError("…")` for everything that\'s wrong, and one `except ValueError as problem` that writes the text.',
      '`float("nan")` works without an error! Check with `0 <= price < float("inf")`, which nan fails.',
    ],
    solution: `
def read_prices(lines):
    prices, errors = {}, []
    for number, line in enumerate(lines, start=1):
        if not line.strip():
            continue
        try:
            name, colon, text = line.partition(":")
            name = name.strip().lower()
            if not colon:
                raise ValueError("there's no colon")
            if not name:
                raise ValueError("the name is missing")
            price = float(text)
            if not 0 <= price < float("inf"):
                raise ValueError(f"{text.strip()} can't be a price")
            if name in prices:
                raise ValueError(f"{name} came before")
            prices[name] = price
        except ValueError as problem:
            errors.append(f"line {number}: {problem}")
    return prices, errors
`,
    mistakes: [
      "One `try` around the whole loop: the first bad line ends everything.",
      "Counting only the lines that aren't empty.",
    ],
    tags: ["exceptions", "parsing"],
  }),
  task({
    n: 8,
    level: "hard",
    title: "a tiny test runner",
    says: [
      p(
        "Write `run_tests(function, cases)`: `cases` is a list of `(inputs, expected)`, where `inputs` is a tuple. `expected` may also be a kind of error, such as `ValueError`: then exactly that must be raised.",
      ),
      p(
        'Return `{"passed": 2, "failed": 1, "report": [...]}`. The report has one text for each **failed** case: `case 2: expected 5, got 6`, or `case 3: expected ValueError, got 0`, or `case 4: expected 1, got ZeroDivisionError`. Values are shown with `repr`.',
      ),
      p(
        "Then write `smallest_failing(function, inputs, good)`: among the lists in `inputs`, return the shortest one for which `good(function(list))` is False or which raises an error. For ties, the first. If none fails, `None`.",
      ),
    ],
    starter: `
def run_tests(function, cases):
    return {"passed": 0, "failed": 0, "report": []}


def smallest_failing(function, inputs, good):
    return None
`,
    visible: [
      [
        "A pass and a fail",
        `
out = run_tests(lambda a, b: a + b, [((1, 2), 3), ((2, 2), 5)])
expect_equal(out, {"passed": 1, "failed": 1, "report": ["case 2: expected 5, got 4"]})
`,
      ],
      [
        "The shortest that fails",
        "expect_equal(smallest_failing(max, [[3, 1], [1], [], [2, 2]], lambda r: r > 1), [])",
      ],
    ],
    hidden: [
      [
        "Errors that are expected",
        `
def f(x):
    if x < 0:
        raise ValueError("no")
    return 1 / x
out = run_tests(f, [((-1,), ValueError), ((2,), ValueError), ((0,), 1), ((0,), ValueError), ((4,), 0.25)])
expect_equal(out, {"passed": 2, "failed": 3, "report": ["case 2: expected ValueError, got 0.5", "case 3: expected 1, got ZeroDivisionError", "case 4: expected ValueError, got ZeroDivisionError"]})
`,
      ],
      [
        "Values are shown with repr",
        `
expect_equal(run_tests(str, [((5,), 5)])["report"], ["case 1: expected 5, got '5'"])
`,
      ],
      [
        "One test can't spoil the next",
        `
def add(items):
    items.append(1)
    return len(items)
shared = []
expect_equal(run_tests(add, [((shared,), 1), ((shared,), 1)])["passed"], 2)
expect_equal(shared, [])
`,
      ],
      [
        "None fails, and a tie",
        `
expect_equal(smallest_failing(len, [[1]], lambda r: True), None)
expect_equal(smallest_failing(len, [[5, 5], [1, 1]], lambda r: False), [5, 5])
`,
      ],
      ["No cases", 'expect_equal(run_tests(len, []), {"passed": 0, "failed": 0, "report": []})'],
    ],
    hints: [
      "Call it with `function(*inputs)`: the star hands in the parts of the tuple one by one.",
      "`isinstance(expected, type) and issubclass(expected, Exception)` tells you that an error is expected. `type(error).__name__` is its name.",
      "`copy.deepcopy(inputs)` gives each test its own data, so a function that changes its list can't spoil the next one.",
    ],
    solution: `
import copy


def run_tests(function, cases):
    passed, report = 0, []
    for number, (inputs, expected) in enumerate(cases, start=1):
        wants_error = isinstance(expected, type) and issubclass(expected, Exception)
        try:
            got = function(*copy.deepcopy(inputs))
            right, shown = not wants_error and got == expected, repr(got)
        except Exception as error:
            right, shown = wants_error and isinstance(error, expected), type(error).__name__
        if right:
            passed += 1
        else:
            wanted = expected.__name__ if wants_error else repr(expected)
            report.append(f"case {number}: expected {wanted}, got {shown}")
    return {"passed": passed, "failed": len(report), "report": report}


def smallest_failing(function, inputs, good):
    failing = []
    for items in inputs:
        try:
            fine = good(function(copy.deepcopy(items)))
        except Exception:
            fine = False
        if not fine:
            failing.append(items)
    return min(failing, key=len) if failing else None
`,
    mistakes: [
      "Letting an error in one case end the whole run.",
      "Handing the same list to every test.",
    ],
    tags: ["testing", "exceptions"],
  }),
  /* ---------------------------------------------------------- 9 Your first small projects */
  task({
    n: 9,
    level: "easy",
    title: "mark a quiz",
    says: [
      p(
        "`key` is a list of `(question, solution, points)`, `answers` a dictionary from question to answer. Write `mark_quiz(key, answers)` that returns `(points, most, wrong)`: the points reached, the points possible, and a list of the questions that were wrong or left out, in the order of the key.",
      ),
      p("Capitals and spaces at the ends don't count."),
    ],
    starter: `
def mark_quiz(key, answers):
    return 0, 0, []
`,
    visible: [
      [
        "Two right, one wrong",
        `
key = [("Capital of Kerala?", "Thiruvananthapuram", 2), ("7 x 8?", "56", 1), ("H2O?", "Water", 1)]
expect_equal(mark_quiz(key, {"Capital of Kerala?": " thiruvananthapuram", "7 x 8?": "54", "H2O?": "WATER "}), (3, 4, ["7 x 8?"]))
`,
      ],
    ],
    hidden: [
      [
        "Left out counts as wrong",
        'expect_equal(mark_quiz([("a", "x", 1), ("b", "y", 5)], {"b": "y"}), (5, 6, ["a"]))',
      ],
      ["Numbers as answers", 'expect_equal(mark_quiz([("a", 56, 1)], {"a": "56"}), (1, 1, []))'],
      [
        "An empty quiz, and extra answers",
        'expect_equal((mark_quiz([], {"z": "1"}), mark_quiz([("a", "x", 1)], {"a": "x", "q": "?"})), ((0, 0, []), (1, 1, [])))',
      ],
    ],
    hints: [
      '`answers.get(question, "")` gives an empty answer for those left out.',
      "Bring both into the same form: `str(…).strip().lower()`.",
      "Three names before the loop, one `if` inside.",
    ],
    solution: `
def tidy(value):
    return str(value).strip().lower()


def mark_quiz(key, answers):
    points, most, wrong = 0, 0, []
    for question, solution, worth in key:
        most += worth
        if tidy(answers.get(question, "")) == tidy(solution):
            points += worth
        else:
            wrong.append(question)
    return points, most, wrong
`,
    mistakes: ["`answers[question]` crashes when one was left out."],
    tags: ["project", "dictionaries"],
  }),
  task({
    n: 9,
    level: "medium",
    title: "a month of spending",
    says: [
      p(
        "Write `summary(csv_text, limit)`. The text has a first line `date,what,kind,amount`, then one expense for each line. Return a dictionary:",
      ),
      list([
        "`total`: the sum, rounded to 2",
        "`by_kind`: `{kind: sum}`, the largest first (ties by name)",
        "`largest`: the `what` of the most expensive one, the first for ties, or None",
        "`over_on`: the first date on which the sum so far is above `limit`, or None. Rows may be in any order, dates look like 2026-03-07",
      ]),
      p("`what` may contain commas, inside quotes, as Excel writes them."),
    ],
    starter: `
import csv
import io


def summary(csv_text, limit):
    rows = list(csv.DictReader(io.StringIO(csv_text)))
    return {"total": 0, "by_kind": {}, "largest": None, "over_on": None}
`,
    visible: [
      [
        "A short month",
        `
text = 'date,what,kind,amount\\n2026-03-05,"lunch, with tea",food,90\\n2026-03-02,bus,travel,120.50\\n2026-03-09,dinner,food,200\\n'
out = summary(text, 200)
expect_equal(out, {"total": 410.5, "by_kind": {"food": 290, "travel": 120.5}, "largest": "dinner", "over_on": "2026-03-05"})
expect_equal(list(out["by_kind"]), ["food", "travel"])
`,
      ],
    ],
    hidden: [
      [
        "Exactly at the limit isn't above it",
        `
text = "date,what,kind,amount\\n2026-01-01,a,x,50\\n2026-01-02,b,x,50\\n"
expect_equal((summary(text, 100)["over_on"], summary(text, 99.99)["over_on"]), (None, "2026-01-02"))
`,
      ],
      [
        "Ties: kinds by name, the first largest",
        `
out = summary("date,what,kind,amount\\n2026-01-02,p,z,5\\n2026-01-01,q,a,5\\n", 1)
expect_equal((list(out["by_kind"]), out["largest"], out["over_on"]), (["a", "z"], "p", "2026-01-01"))
`,
      ],
      [
        "Only the first line",
        'expect_equal(summary("date,what,kind,amount\\n", 10), {"total": 0, "by_kind": {}, "largest": None, "over_on": None})',
      ],
      [
        "Cents add up",
        `
text = "date,what,kind,amount\\n" + "2026-01-01,a,x,0.10\\n" * 3
expect_equal(summary(text, 5)["total"], 0.3)
`,
      ],
    ],
    hints: [
      '`csv.DictReader` gives dictionaries, and every value is text: `float(row["amount"])`.',
      'Dates written as year-month-day sort correctly as text. So `sorted(rows, key=lambda row: row["date"])` is enough.',
      "For `over_on`, go through the sorted rows with a running sum and stop at the first that's above.",
    ],
    solution: `
import csv
import io


def summary(csv_text, limit):
    rows = [{**row, "amount": float(row["amount"])} for row in csv.DictReader(io.StringIO(csv_text))]
    kinds = {}
    for row in rows:
        kinds[row["kind"]] = kinds.get(row["kind"], 0) + row["amount"]
    over_on, so_far = None, 0
    for row in sorted(rows, key=lambda row: row["date"]):
        so_far += row["amount"]
        if so_far > limit:
            over_on = row["date"]
            break
    return {
        "total": round(sum(row["amount"] for row in rows), 2),
        "by_kind": {kind: round(value, 2) for kind, value in sorted(kinds.items(), key=lambda pair: (-pair[1], pair[0]))},
        "largest": max(rows, key=lambda row: row["amount"])["what"] if rows else None,
        "over_on": over_on,
    }
`,
    mistakes: [
      'Comparing amounts as text: "90" is larger than "200".',
      'Cutting lines with `split(",")`.',
    ],
    tags: ["project", "csv"],
  }),
  task({
    n: 9,
    level: "hard",
    title: "a text adventure's engine",
    says: [
      p(
        'Write the class-free engine of a small adventure. `world` maps a room to `{"exits": {direction: room}, "things": [...]}`. Write `play(world, start, commands)` that returns `(messages, room, bag)`. One message for each command:',
      ),
      list([
        "`go north`: `You are in the kitchen` or `You can't go north`",
        "`take lamp`: `You take the lamp` or `There's no lamp here`",
        "`drop lamp`: `You drop the lamp` or `You don't have a lamp`",
        "`look`: `kitchen: lamp, rope` (sorted) or `kitchen: nothing`",
        "Everything else: `I don't understand: …` with the command as it was typed, without spaces at the ends",
      ]),
      p(
        "Capitals and extra spaces don't matter. `bag` is a sorted list. The world you're given must not change, so that a second game can start afresh.",
      ),
    ],
    starter: `
def play(world, start, commands):
    return [], start, []
`,
    visible: [
      [
        "A short walk",
        `
world = {"hall": {"exits": {"north": "kitchen"}, "things": []}, "kitchen": {"exits": {"south": "hall"}, "things": ["rope", "lamp"]}}
out = play(world, "hall", ["look", "go north", "look", "take lamp", "go east"])
expect_equal(out, (["hall: nothing", "You are in the kitchen", "kitchen: lamp, rope", "You take the lamp", "You can't go east"], "kitchen", ["lamp"]))
`,
      ],
    ],
    hidden: [
      [
        "Things stay where they're dropped",
        `
world = {"hall": {"exits": {"north": "kitchen"}, "things": []}, "kitchen": {"exits": {"south": "hall"}, "things": ["rope", "lamp"]}}
messages, room, bag = play(world, "kitchen", ["take rope", "go south", "drop rope", "look", "go north", "look", "drop rope"])
expect_equal((messages[3], messages[5], messages[6], room, bag), ("hall: rope", "kitchen: lamp", "You don't have a rope", "kitchen", []))
`,
      ],
      [
        "The world isn't changed",
        `
world = {"a": {"exits": {}, "things": ["key"]}}
first, second = play(world, "a", ["take key"]), play(world, "a", ["take key"])
expect_equal((first, world), (second, {"a": {"exits": {}, "things": ["key"]}}))
`,
      ],
      [
        "Capitals, spaces and nonsense",
        `
world = {"a": {"exits": {}, "things": ["key"]}}
expect_equal(play(world, "a", ["  TAKE   Key ", " Dance! ", "", "take", "look around"])[0], ["You take the key", "I don't understand: Dance!", "I don't understand: ", "I don't understand: take", "I don't understand: look around"])
`,
      ],
      [
        "Not here, although it's elsewhere",
        `
world = {"a": {"exits": {"up": "b"}, "things": []}, "b": {"exits": {}, "things": ["key"]}}
expect_equal(play(world, "a", ["take key", "go up", "take key", "take key"])[0], ["There's no key here", "You are in the b", "You take the key", "There's no key here"])
`,
      ],
    ],
    hints: [
      'Copy what changes: `things = {room: list(place["things"]) for room, place in world.items()}`.',
      '`words = command.lower().split()`. Then `words == ["look"]`, or `len(words) == 2 and words[0] == "go"`, and so on.',
      "Keep `room` and `bag` as two names, and append exactly one message for each command.",
    ],
    solution: `
def play(world, start, commands):
    things = {room: list(place["things"]) for room, place in world.items()}
    room, bag, messages = start, [], []
    for command in commands:
        words = command.lower().split()
        verb, noun = words if len(words) == 2 else (words[0] if len(words) == 1 else "", None)
        if verb == "look" and noun is None:
            messages.append(f"{room}: {', '.join(sorted(things[room])) or 'nothing'}")
        elif verb == "go" and noun:
            if noun in world[room]["exits"]:
                room = world[room]["exits"][noun]
                messages.append(f"You are in the {room}")
            else:
                messages.append(f"You can't go {noun}")
        elif verb == "take" and noun:
            if noun in things[room]:
                things[room].remove(noun)
                bag.append(noun)
                messages.append(f"You take the {noun}")
            else:
                messages.append(f"There's no {noun} here")
        elif verb == "drop" and noun:
            if noun in bag:
                bag.remove(noun)
                things[room].append(noun)
                messages.append(f"You drop the {noun}")
            else:
                messages.append(f"You don't have a {noun}")
        else:
            messages.append(f"I don't understand: {command.strip()}")
    return messages, room, sorted(bag)
`,
    mistakes: [
      "Changing the lists inside `world`: a shallow copy isn't enough.",
      "Letting `look around` count as `look`.",
    ],
    tags: ["project", "state"],
  }),
];
