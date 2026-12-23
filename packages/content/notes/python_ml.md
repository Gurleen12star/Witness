# 4

tasks: pb-safe-number

## 12 | A CSV file is only text

A **CSV** file looks like a table when Excel opens it. On disk it's a text file: one line for a row, commas between the cells. Python hands you that text, and it's your job to turn it into rows.

You could cut each line at the commas. It works until somebody lives in `"Pune, Maharashtra"`: that cell holds a comma itself, so it stands in quotes, and `split(",")` cuts it in two. The `csv` module knows these rules.

```run Add a row for Kabir from Delhi without marks. What does the row hold for the empty cell?
import csv, io

text = '''name,city,marks
Aarav,"Pune, Maharashtra",82
Diya,Jaipur,91
'''
rows = list(csv.DictReader(io.StringIO(text)))
print(rows[0])
print(type(rows[0]["marks"]))
```

Two things surprise beginners. Every value is **text**, also the marks. And an empty cell is an empty text, not `None`. So the first step after reading is always the same: turn each column into the type it should have, and decide what an empty cell means.

### Open files so that they're closed again

```py
with open("students.csv", newline="", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
```

`with` closes the file even if something in the block fails. `encoding="utf-8"` matters as soon as a name holds a letter such as é or अ: without it, Windows guesses, and guesses wrong.

? Why does `rows[0]["marks"] + 1` fail right after reading a CSV file?

- The marks are text until you turn them into numbers

* DictReader returns tuples
* The file is already closed
* CSV files can't hold numbers
  = A CSV file has no types. Write `int(row["marks"])`, and decide what to do when the cell is empty.

## 11 | JSON: data with a shape

A table is flat. An order isn't: it has a customer, and a **list** of things, each with a price. JSON writes such data as dictionaries and lists in each other, and nearly every web API speaks it.

```run Print the total of the order: the sum of price × count over its items.
import json

text = '{"id": 7, "customer": {"name": "Asha"}, "items": [{"what": "pen", "price": 10, "count": 3}, {"what": "book", "price": 120, "count": 1}]}'
order = json.loads(text)
print(order["customer"]["name"])
for item in order["items"]:
    print(item["what"], item["price"] * item["count"])
print(json.dumps(order["items"][0], indent=2))
```

`loads` reads from a text, `load` from a file; `dumps` and `dump` write. JSON knows only six kinds of value: text, number, true/false, null, list and object. A date has to travel as text, and a tuple comes back as a list.

### Making it flat

A model wants rows. So a nested order becomes one row for each item, with the order's id repeated:

```run Add the customer's name to each row.
orders = [{"id": 7, "items": [{"what": "pen", "price": 10}, {"what": "book", "price": 120}]},
          {"id": 8, "items": []}]
rows = [{"order": o["id"], **item} for o in orders for item in o["items"]]
print(rows)
```

Order 8 has vanished: no items, no rows. That's right for “what was sold”, and wrong for “how many orders came in”.

! Use `data.get("phone")` for fields that may be missing. `data["phone"]` stops your program at the first person without one.

? You flatten orders into one row for each item. Which question can you no longer answer?

- How many orders had no items

* Which item sells most
* What the average price is
* How many items were sold
  = Orders without items leave no row. Before you flatten, ask what a row will stand for.

# 5

tasks: pb-merge-intervals

## 11 | Fail loudly

The worst mistake isn't the one that stops your program. It's the one that doesn't: the average is worked out, saved, and shown to your boss, and it's wrong because three marks were −1.

So check what you believe about the data, and stop when it isn't true.

```run Change one mark to -1 and run it again. Then to 100.
def average(marks):
    if not marks:
        raise ValueError("No marks to average")
    for mark in marks:
        if not 0 <= mark <= 100:
            raise ValueError(f"A mark of {mark} can't be right")
    return sum(marks) / len(marks)

print(average([82, 67, 91]))
```

`raise` stops the function and tells the caller why. A good message names the value: “A mark of −1 can't be right” saves ten minutes of searching.

### Catch only what you can repair

```run What happens with "n/a"? And if you catch nothing?
def to_number(text):
    try:
        return float(text)
    except ValueError:
        return None

print([to_number(t) for t in ["12", "3.5", "n/a"]])
```

Catch **one kind** of error, in **one line** where you expect it, and only if you know what to do then. A bare `except:` around the whole program also hides your typing mistakes.

> `assert` is for things that can only be wrong if your own code is wrong. For bad data from outside, use `raise`: asserts can be switched off.

? A loading script wraps everything in `try: … except: pass`. What's the danger?

- It hides every problem, also those you never thought of

* It makes the script slow
* Python doesn't allow it
* It stops at the first error
  = The script always “succeeds”, and one day the table is empty. Let unknown errors through.

## 12 | Tests: proof that it still works

You try a function by hand, it works, you go on. Next month you change it. Does the old case still work? A **test** is that trial by hand, written down so the computer repeats it.

```run Break `price` on purpose, for example with `>` in place of `>=`. Which test notices?
def price(total):
"""10% off from 500 rupees on."""
return total * 0.9 if total >= 500 else total

def test_price():
assert price(100) == 100
assert price(500) == 450
assert price(0) == 0

test_price()
print("All fine")

````

The best test sits **at the edge**. With 100 and 1,000 you'd never notice whether 500 itself gets the discount. For every rule, test the last value on one side and the first on the other, and then the strange ones: nothing, one, negative, missing.

### Comparing decimals
`0.1 + 0.2 == 0.3` is False, because a computer rounds in binary. Compare with a small allowance:

```py
import math
assert math.isclose(0.1 + 0.2, 0.3)
````

: Arrange | Make the smallest input that shows the case.
: Act | Call the function once.
: Assert | Compare with an answer you worked out by hand, never with what the function just gave you.

? Which test finds the most mistakes in “free delivery from ₹500 on”?

- One with 499 and one with 500

* One with 1,000
* Ten random large values
* One with 0
  = Mistakes live at the edge, where `>` and `>=` differ.

# 6

tasks: pb-memoize

## 12 | A class is a kind of thing

A dictionary holds data. As soon as the data can also **do** something, a class keeps both together: what it knows and what it can do.

```run Give Account a method `spend(amount)` that refuses to go below 0.
class Account:
def **init**(self, owner, balance=0):
self.owner = owner
self.balance = balance

    def add(self, amount):
        self.balance += amount

a = Account("Asha", 100)
b = Account("Dev")
a.add(50)
print(a.owner, a.balance)
print(b.owner, b.balance)

````

`Account` is the plan, `a` and `b` are two things built from it. `__init__` runs when one is built. `self` is “this one here”: `a.add(50)` really calls `Account.add(a, 50)`.

You've met classes already: a scikit-learn model is one. `model = LinearRegression()` builds it, `model.fit(X, y)` lets it learn, and what it learned is kept in `model.coef_`.

```run Predict for 10 hours. Where does the model keep what it learned?
class MeanModel:
    def fit(self, xs, ys):
        self.rate = sum(ys) / sum(xs)
        return self

    def predict(self, xs):
        return [round(self.rate * x, 1) for x in xs]

model = MeanModel().fit([1, 2, 3], [10, 21, 29])
print(model.rate, model.predict([4]))
````

! Never write `def __init__(self, items=[])`. That one list is made once and shared by all objects. Use `items=None` and make the list inside.

? What is `self` in a method?

- The object the method was called on

* The class
* A global variable
* The first argument you pass by hand
  = `a.add(50)` puts `a` in as `self`. That's how one method serves every account.

## 10 | Dataclasses: a row with a name

Most small classes only hold a few fields. A **dataclass** writes `__init__`, a readable print and the comparison for you.

```run Add a field `city` with the default "Pune". Must it come last?
from dataclasses import dataclass

@dataclass(frozen=True)
class Student:
name: str
marks: int
passed: bool = False

s = Student("Asha", 82, True)
print(s)
print(s == Student("Asha", 82, True))
try:
s.marks = 100
except Exception as error:
print(type(error).**name**)

````

`frozen=True` makes it unchangeable, so nobody edits a row behind your back, and it can be a key in a dictionary. To change one, make a copy: `replace(s, marks=90)`.

- **Dictionary**: when the fields aren't known beforehand, such as JSON from outside.
- **Dataclass**: when they are. A typing mistake such as `s.mraks` fails at once, and your editor suggests the fields.
- **DataFrame**: for thousands of rows with the same columns.

? You load settings with five known fields and pass them through your program. What fits best?
* A frozen dataclass
- A list of five values
- Five global variables
- A DataFrame with one row
= Fields get names and types, a wrong name fails at once, and nobody can change them on the way.

# 7
tasks: pb-chunk-stream pb-running-total
## 12 | One at a time
`rows = file.readlines()` puts the whole file into memory. For 200 MB of logs that's unpleasant, for 200 GB impossible. A **generator** hands out one value, waits, and goes on where it stopped.

```run Add print("made", n) before the yield. When is each number made?
def numbers(limit):
    n = 1
    while n <= limit:
        yield n
        n += 1

for n in numbers(3):
    print(n)

print(sum(numbers(1_000_000)))
````

The million numbers were never in memory together. `yield` gives one out and freezes the function; the next round of the loop thaws it.

### Pipes

Generators plug into each other, and each line flows through all of them before the next is read:

```run Keep only amounts of 100 or more.
lines = ["id,amount", "1,250", "2,oops", "3,80"]

def rows(lines):
    for line in lines[1:]:
        yield line.split(",")

def amounts(rows):
    for _, amount in rows:
        if amount.isdigit():
            yield int(amount)

print(sum(amounts(rows(lines))))
```

! A generator is used up after one pass. The second `sum(gen)` gives 0, without any error. If you need the values twice, make a list or make a new generator.

? `g = (x * x for x in range(3))`. What does `sum(g), sum(g)` give?

- 5 and 0

* 5 and 5
* 0 and 5
* An error
  = The first sum uses the generator up. The second finds nothing left.

## 10 | Tools for streams

The `itertools` module holds ready-made pipes. Three you'll use often:

```run Get the first five even squares from an endless stream.
from itertools import chain, count, islice

print(list(islice(count(10), 3)))
print(list(chain([1, 2], [3])))
squares = (n * n for n in count(1))
print(list(islice(squares, 4)))
```

- `islice` takes the first few, also from something endless.
- `chain` joins streams one after the other, such as twelve monthly files.
- `zip` walks two streams side by side and stops at the shorter one. Use `zip(a, b, strict=True)` when they must be equally long.

Training a network works the same way: the data loader is a generator of batches. It reads the next few pictures while the model learns from the last ones, so a data set may be far larger than your memory.

? Where does the memory go in `max([len(line) for line in file])`?

- Into a list of all lengths, though only one is needed at a time

* Into the file
* Nowhere, it's a stream
* Into the largest line only
  = Drop the square brackets: `max(len(line) for line in file)` keeps one length at a time.

# 8

tasks: pb-group-rows pb-top-words

## 11 | Names that explain the data

Code is written once and read twenty times, mostly by you, three months later. Compare:

```py Before
def f(d, t):
    r = []
    for x in d:
        if x[2] > t:
            r.append(x[0])
    return r
```

```py After
def students_above(rows, least_marks):
    return [row["name"] for row in rows if row["marks"] > least_marks]
```

Nothing got cleverer. The names carry the meaning, and a question appears by itself: `>` or `>=`?

- A list has a plural name, one item the singular: `for row in rows`.
- A true/false value sounds like a question: `is_paid`, `has_phone`.
- Put the unit into the name: `price_rupees`, `timeout_seconds`. More than one spacecraft was lost to a missing unit.
- A function does one thing. If you need “and” to describe it, make two.

> Replace numbers that appear from nowhere by a name: `if share > 0.35` becomes `if share > MOST_MISSING`.

? Which name tells a reader the most?

- `delivery_minutes`

* `data2`
* `val`
* `tmp_list`
  = It says what's in it and in which unit. `data2` only says that there was a `data1`.

## 11 | Type hints

A type hint says what goes in and what comes out:

```run Call it with a text in place of a list. Does Python complain?
def average(marks: list[float]) -> float | None:
    """The mean, or None when there are no marks."""
    return sum(marks) / len(marks) if marks else None

print(average([80, 90]))
print(average([]))
```

Python itself **doesn't check** hints when it runs. They're for people, for your editor, and for tools such as `mypy` that read the code without running it. `float | None` is the most useful one: it warns everybody that there may be no answer, and `mypy` insists that you handle it.

```py
from typing import Literal, TypedDict

class Row(TypedDict):
    name: str
    marks: int

Level = Literal["easy", "medium", "hard"]
```

A `TypedDict` names the keys of a dictionary, and a `Literal` allows only certain values.

Where are hints worth it? On every function that others call. Inside a function of five lines, they're only noise.

? A function is hinted `-> int` but returns a text. What happens when you run it?

- It runs; only a checker such as mypy complains

* Python stops with a TypeError
* The text becomes a number
* The function returns None
  = Hints are notes, not guards. Run a checker, or test the value yourself when it comes from outside.

# 9

tasks: pb-sliding-window

## 12 | Why loops are slow for numbers

A Python list doesn't hold numbers. It holds **addresses** of number objects that lie anywhere in memory, each with its type and its bookkeeping. For every `a + b`, Python looks up both, asks what they are, finds the right addition, and makes a new object.

A NumPy array holds the bare numbers side by side, all of one type. One order goes out, “add these two blocks”, and fast machine code does the rest, several numbers at a time.

```run Make n ten times larger. Which of the two times grows faster?
import time
import numpy as np

n = 300_000
a = list(range(n))
start = time.perf_counter()
one = [x * 2 + 1 for x in a]
loop = time.perf_counter() - start

b = np.arange(n)
start = time.perf_counter()
two = b * 2 + 1
fast = time.perf_counter() - start
print(one[:3], two[:3])
print(f"The loop took {loop / fast:.0f} times as long")
```

### Say what, not how

Thinking in vectors means saying the whole step at once. Not “for each student, subtract the mean”, but “marks minus their mean”. It's shorter, faster, and closer to the maths.

? What makes `array * 2` quicker than a loop over a list?

- The numbers lie side by side, and one piece of machine code handles them all

* NumPy skips some of them
* NumPy uses fewer digits
* Lists can't be multiplied
  = The work per number shrinks from dozens of steps to about one.

## 12 | From loop to vector

Most loops over numbers have one of four shapes, and each has its vector form.

```run Give 5 bonus marks to everybody below 50, without a loop.
import numpy as np

marks = np.array([82, 45, 91, 38])
print(marks + 5)                         # change each one
print(marks[marks >= 50])                # keep some
print(np.where(marks >= 50, "pass", "fail"))  # choose for each
print(marks.mean(), marks.max())         # boil down to one
```

- **Change each**: write the sum with the array itself.
- **Keep some**: a mask, an array of True and False.
- **Choose for each**: `np.where(question, yes, no)`.
- **Boil down**: `sum`, `mean`, `max`, with `axis` for tables.

### When a loop is right

If each step needs the result of the one before, as in a bank balance with a limit, there's no simple vector form. Then a plain loop is honest and clear. And for 200 rows, speed doesn't matter at all: write what's easiest to read.

~ growth | Find where the slow line leaves the fast one behind | How the work grows with the number of rows

? Which of these is hard to write without a loop?

- A balance that may never fall below 0 after each payment

* Doubling every price
* Counting marks above 50
* The mean of each column
  = Each step depends on the last, cut-off balance. The other three treat every number by itself.

# 10 | Python at Work: Paths, Dates and Logs | The small tools every data script needs around the actual work.

tasks: pb-topo-order pb-flatten

## 11 | Scripts others can run

A script that works on your laptop often holds `C:\Users\asha\data.csv`. On every other machine it fails. Three habits make it portable.

```run Change the folder to "reports" and add a second file name.
from pathlib import Path

folder = Path("data") / "2026"
file = folder / "sales.csv"
print(file.as_posix(), file.suffix, file.stem)
print(file.exists())
```

- **Paths** with `pathlib`: `/` joins parts on any system. Never glue paths from text.
- **Arguments** in place of edits: `python report.py --month 2026-03`. The `argparse` module reads them and writes the help text for you.
- **Settings and secrets** from the environment: `os.environ["API_KEY"]`, never in the code.

And put the part that runs under a guard, so other files can import your functions without starting the whole job:

```py
def main() -> None:
    ...

if __name__ == "__main__":
    main()
```

? Why `if __name__ == "__main__":`?

- The code below runs only when the file is started, not when it's imported

* It makes the script faster
* Python needs it to find `main`
* It hides errors
  = Tests and notebooks import your functions. Without the guard, the import would start the job.

## 12 | Dates and logs

Dates look easy until a day is missing. Let the library count.

```run How many days until 31 March 2027?
from datetime import date, datetime, timedelta, timezone

start = date(2026, 2, 27)
print(start + timedelta(days=3))
print((date(2027, 1, 1) - start).days)
stamp = datetime(2026, 3, 1, 18, 30, tzinfo=timezone.utc)
india = timezone(timedelta(hours=5, minutes=30))
print(stamp.astimezone(india))
```

Look at the last line: 18:30 in London's winter time is already **the next day** in India. Keep moments in UTC, and turn them into local time only when you show them, or your “sales per day” will be wrong at the edges.

### Logs instead of prints

```py
import logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logging.info("loaded %d rows", len(rows))
logging.warning("%d rows without a city", missing)
```

A print is gone when the window closes. A log line has a time and a level, goes to a file, and can be searched when last night's run went wrong. Log what came in, what was dropped, and what went out: three numbers explain most accidents.

! Never log passwords, keys or people's phone numbers. Logs get copied everywhere.

? A nightly job counts orders per Indian day, but uses UTC dates. Which orders land on the wrong day?

- Those between midnight and 5:30 in the morning, Indian time

* None
* All of them
* Those around noon
  = India is 5 h 30 min ahead. At 02:00 in Pune, it's still yesterday in UTC.
