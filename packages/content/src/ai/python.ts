import type { Outline } from "./outlines.js";
import { cell, formula, h, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";

/**
 * Python for data and ML, Foundation level. Data work reads rows and columns, so every idea here
 * is taught on data: a row is a dict, a column is a list, a dataset is a list of rows.
 */

export const pythonLessons = [
  lesson("ai-py-1-l1", "Values, names and the shape of data", 14, [
    p(
      "**Goal:** read and write the four kinds of value every dataset is made of, and store a whole row and a whole column.",
    ),
    p(
      "Open any spreadsheet of exam results and you'll find four kinds of thing: numbers (marks), text (names), yes/no facts (passed?) and missing cells. Python has a type for each, and a name is just a label you stick on a value so you can use it again.",
    ),
    py(`
name = "Aarav"          # str: text, in quotes
marks = 82              # int: a whole number
attendance = 0.91       # float: a number with a decimal point
passed = marks >= 40    # bool: True or False, worked out from a comparison
remarks = None          # None: "nothing here", Python's missing value
`),
    p(
      "Two shapes matter more than any other in data work. A **row** describes one thing, so it's a dict: each column name maps to that row's value. A **column** is one measurement across many things, so it's a list.",
    ),
    py(`
row = {"name": "Aarav", "city": "Pune", "marks": 82}
marks_column = [82, 67, 91, 45, 73]

print(row["city"])          # Pune
print(marks_column[0])      # 82: positions start at 0
print(marks_column[-1])     # 73: negative positions count from the end
print(len(marks_column))    # 5
`),
    cell(
      `
marks = [82, 67, 91, 45, 73]
total = sum(marks)
average = total / len(marks)
print(f"{len(marks)} students, average {average:.1f}")
print("Highest:", max(marks), "Lowest:", min(marks))
`,
      "Change a mark and run it again. Then add a sixth student.",
    ),
    tip(
      'An f-string (`f"..."`) puts values into text. `{average:.1f}` shows one digit after the point: you\'ll use this for every metric you report.',
    ),
    quiz(
      "ai-py-1-l1-q1",
      "A dataset has 500 students. Which shape holds one student's name, city and marks?",
      [
        "A list of three values",
        "A dict with keys name, city and marks",
        "Three separate variables",
        "A string",
      ],
      1,
      'A row has named fields, and a dict maps each name to its value, so `row["city"]` always means the city whatever the order.',
    ),
  ]),
  lesson("ai-py-1-l2", "Decisions and loops: doing the same work for every row", 16, [
    p(
      "**Goal:** walk through a column, keep a running total, and decide something about each value.",
    ),
    p(
      "Almost every data job is the same three moves: start somewhere, look at each value in turn, update what you know. That pattern is called an **accumulator**.",
    ),
    steps(
      ["Start", "Set the answer to where it begins: 0 for a sum, an empty list for a filter."],
      ["Look at each value", "A `for` loop hands you the values one at a time."],
      ["Update", "Add to the total, or keep the value if it passes your test."],
      ["Finish", "After the loop, the answer is ready."],
    ),
    py(`
marks = [82, 67, 91, 45, 73]

passed = []
for mark in marks:
    if mark >= 50:
        passed.append(mark)

print(passed)   # [82, 67, 91, 73]
`),
    p(
      "Two helpers make loops over data clearer. `enumerate` gives each value's position as well; `zip` walks two columns side by side, row by row.",
    ),
    py(`
names = ["Aarav", "Diya", "Kabir"]
marks = [82, 91, 45]

for position, (name, mark) in enumerate(zip(names, marks), start=1):
    status = "pass" if mark >= 50 else "needs support"
    print(position, name, mark, status)
`),
    cell(
      `
days = [True, True, False, True, True, True, False]
best = 0
current = 0
for practised in days:
    if practised:
        current += 1
        best = max(best, current)
    else:
        current = 0
print("Longest practice streak:", best)
`,
      "This finds the longest run of True. Trace it by hand for the first four days, then run it.",
    ),
    warn(
      "`=` gives a name a value; `==` asks whether two values are equal. Mixing them up is the most common bug in a first week of Python.",
    ),
  ]),
  lesson("ai-py-2-l1", "Functions: inputs in, one answer out", 15, [
    p(
      "**Goal:** write functions that return an answer instead of printing it, and never change what they were given.",
    ),
    p(
      "A function is a recipe with a name. A good one behaves like a maths function: the same inputs always give the same output, and nothing else changes. Code built from functions like that is easy to test, and every ML library you'll use is built this way.",
    ),
    py(`
def mean(values):
    """The average of a list of numbers."""
    return sum(values) / len(values)

score = mean([82, 67, 91])   # 80.0, ready to use in more code
`),
    p(
      "**Return, don't print.** A printed value is gone: you can read it, but your next line of code can't use it. Return the answer and let whoever called the function decide what to do with it.",
    ),
    h("The trap that catches everyone once"),
    p(
      "A default value is made once, when the function is defined, not each time it's called. A list as a default is shared by every call:",
    ),
    py(`
def add_score(score, scores=[]):      # one list, shared by every call
    scores.append(score)
    return scores

print(add_score(10))   # [10]
print(add_score(20))   # [10, 20]  surprise!

def add_score_safely(score, scores=None):
    scores = [] if scores is None else list(scores)
    scores.append(score)
    return scores
`),
    p(
      "The safe version also copies the list it's given (`list(scores)`), so the caller's list never changes behind their back.",
    ),
    cell(
      `
def minmax(values):
    low, high = min(values), max(values)
    if high == low:
        return [0.0 for _ in values]
    return [(v - low) / (high - low) for v in values]

print(minmax([10, 20, 30]))
print(minmax([5, 5, 5]))
`,
      "Min-max scaling squeezes any column into 0 to 1. Try a column with a negative number in it.",
    ),
    formula(
      "x′ = (x − min) / (max − min)",
      "Min-max scaling: the smallest value becomes 0 and the largest 1.",
    ),
  ]),
  lesson("ai-py-2-l2", "Logic first: turning a problem into steps", 14, [
    p(
      "**Goal:** plan a function in plain words before writing it, then check it with small examples you work out by hand.",
    ),
    p(
      "The fastest programmers don't type fastest; they know what they're about to write. Before any code, answer three questions.",
    ),
    list(
      [
        "**What goes in?** Types and edge cases: an empty list, one value, all the same values, negatives.",
        "**What comes out?** The type, and what it must be for each edge case.",
        "**What are the steps?** In words a friend could follow.",
      ],
      true,
    ),
    p(
      "Take a moving average with a window of 3 over daily sales `[10, 20, 30, 40]`. By hand: (10+20+30)/3 = 20, then (20+30+40)/3 = 30. So the answer is `[20.0, 30.0]`: one value for each window, and there are n − k + 1 windows.",
    ),
    steps(
      [
        "Check the window",
        "If k is less than 1 or more than the number of values, there's no answer: raise ValueError.",
      ],
      ["Slide", "For each start position from 0 to n − k, take the k values from there."],
      ["Average", "Add them and divide by k."],
    ),
    p(
      "Then turn your hand-worked examples into checks with `assert`, which stops the program loudly if something isn't true:",
    ),
    py(`
assert moving_average([10, 20, 30, 40], 3) == [20.0, 30.0]
assert moving_average([5], 1) == [5.0]
`),
    tip(
      "Every task in this course works like this: Witness runs checks like these against your code. Write a few of your own first and you'll rarely be surprised.",
    ),
  ]),
  lesson("ai-py-3-l1", "Lists, tuples, dicts and sets: picking the right container", 15, [
    p(
      "**Goal:** choose the container that makes your code short and fast, and know what each one is bad at.",
    ),
    list([
      "**list** `[82, 67, 91]`: ordered, can change, may repeat. A column.",
      "**tuple** `(18.52, 73.86)`: ordered, never changes. A fixed record such as a latitude and longitude.",
      '**dict** `{"Pune": 3, "Delhi": 5}`: keys to values, looked up instantly. A row, or a count per category.',
      '**set** `{"Pune", "Delhi"}`: unique values, no order, membership checked instantly. "Have I seen this?"',
    ]),
    p(
      "Speed matters once data grows. Asking `x in a_list` checks every item, one by one; asking `x in a_set` or `x in a_dict` jumps straight to it. On a million rows that's the difference between a blink and a coffee break.",
    ),
    py(`
seen = set()
duplicates = []
for email in ["a@x.in", "b@x.in", "a@x.in"]:
    if email in seen:
        duplicates.append(email)
    seen.add(email)
print(duplicates)   # ['a@x.in']
`),
    cell(
      `
rows = [
    {"city": "Pune", "sales": 120},
    {"city": "Delhi", "sales": 90},
    {"city": "Pune", "sales": 60},
]
totals = {}
for row in rows:
    totals[row["city"]] = totals.get(row["city"], 0) + row["sales"]
print(totals)
`,
      "This is a group-by: the heart of every report. Add a row for Chennai.",
    ),
    tip(
      "`d.get(key, 0)` gives the value, or 0 if the key isn't there yet. It turns a crash into a counter.",
    ),
  ]),
  lesson("ai-py-3-l2", "Comprehensions, counting and sorting", 14, [
    p(
      "**Goal:** build lists and dicts in one readable line, count categories, and sort by any rule.",
    ),
    p(
      'A comprehension says what you want, not how to loop. Read it left to right as English: "the square of each value, for each value in values, if it\'s positive".',
    ),
    py(`
values = [3, -1, 4, -1, 5]
squares = [v * v for v in values if v > 0]          # [9, 16, 25]
by_city = {city: len(city) for city in ["Pune", "Goa"]}  # {'Pune': 4, 'Goa': 3}
`),
    p(
      "Counting is so common that Python has a tool for it, and sorting takes a `key` that says what to compare. To sort by count, biggest first, with ties broken alphabetically, sort by a tuple:",
    ),
    py(`
from collections import Counter

counts = Counter(["ml", "dl", "ml", "nlp", "dl", "ml"])
print(counts.most_common(2))     # [('ml', 3), ('dl', 2)]

ranked = sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))
print(ranked)                    # [('ml', 3), ('dl', 2), ('nlp', 1)]
`),
    p(
      "Why `-pair[1]`? Sorting goes smallest first; making counts negative puts the biggest first, while the name still sorts A to Z for ties.",
    ),
    cell(
      `
text = "the model learns the data and the data teaches the model"
counts = {}
for word in text.split():
    counts[word] = counts.get(word, 0) + 1
top = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:3]
print(top)
`,
      "Bag of words: the first step of almost every NLP model. Change the sentence and see the top words change.",
    ),
  ]),
];

export const PYTHON_OUTLINE: Outline = {
  foundation: [
    [
      "Python, the data way",
      "Values, names, rows as dicts and columns as lists; loops that walk a column.",
      ["ai-py-1-l1", "ai-py-1-l2"],
    ],
    [
      "Functions you can trust",
      "Return, don't print; never change your inputs; plan the steps before the code.",
      ["ai-py-2-l1", "ai-py-2-l2"],
    ],
    [
      "Collections that model data",
      "Lists, tuples, dicts and sets; comprehensions, counting and sorting by any rule.",
      ["ai-py-3-l1", "ai-py-3-l2"],
    ],
  ],
  intermediate: [
    [
      "Files, CSV and JSON",
      "Read and write the formats data arrives in, safely and without losing a row.",
    ],
    [
      "Errors, assertions and tests",
      "Fail loudly on bad data, and prove your functions with tests.",
    ],
    ["Classes and dataclasses", "Model a record or a small model object with state and behaviour."],
  ],
  advanced: [
    ["Iterators and generators", "Stream data too big for memory, one row at a time."],
    ["Typing and clean code", "Type hints, small functions and names that explain the data."],
    ["Thinking in vectors", "Why loops are slow for numbers, and the jump to NumPy."],
  ],
};
