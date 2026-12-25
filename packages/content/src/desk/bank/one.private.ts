import { problem } from "./kit.js";

/** Python for data, maths and statistics. Server only. */
export const bankOne = [
  /* ------------------------------------------------------------------------ Python for data */
  problem(
    "python_ml",
    "easy",
    "running-total",
    "Running total",
    "lists, loops",
    "Write `running(numbers)`: a list in which each entry is the sum of everything up to there.",
    "def running(numbers):",
    `
def running(numbers):
    out, total = [], 0
    for n in numbers:
        total += n
        out.append(total)
    return out
`,
    `
Adds up as it goes :: running([1, 2, 3]) => [1, 3, 6]
Negative numbers :: running([5, -5, 2]) => [5, 0, 2]
---
Nothing in, nothing out :: running([]) => []
One number :: running([7]) => [7]
`,
    [
      "Keep the sum so far in a variable.",
      "Add the number first, then store the sum.",
      "Append the running sum inside the loop, after adding.",
    ],
    "Calling sum() on a slice for each place, which gets slow for long lists.",
  ),
  problem(
    "python_ml",
    "easy",
    "group-rows",
    "Group rows by a key",
    "dicts, grouping",
    "Rows are dictionaries. Write `group(rows, key)`: a dictionary from each value of `key` to the list of its rows, in their old order.",
    "def group(rows, key):",
    `
def group(rows, key):
    out = {}
    for row in rows:
        out.setdefault(row[key], []).append(row)
    return out
`,
    `
Two groups :: group([{"c": "a", "n": 1}, {"c": "b", "n": 2}, {"c": "a", "n": 3}], "c") => {"a": [{"c": "a", "n": 1}, {"c": "a", "n": 3}], "b": [{"c": "b", "n": 2}]}
---
No rows :: group([], "c") => {}
Numbers as keys :: list(group([{"k": 1}, {"k": 2}, {"k": 1}], "k")) => [1, 2]
`,
    [
      "You need a list for each key.",
      "Look whether the key is there already.",
      "`out.setdefault(key, [])` gives the list, and makes it if needed.",
    ],
    "Using the same list for all keys.",
  ),
  problem(
    "python_ml",
    "easy",
    "top-words",
    "The most frequent words",
    "counting, sorting",
    "Write `top(text, n)`: the `n` most frequent words as `(word, count)`, in small letters. Equal counts go by the alphabet. Words are split at spaces.",
    "def top(text, n):",
    `
def top(text, n):
    counts = {}
    for word in text.lower().split():
        counts[word] = counts.get(word, 0) + 1
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:n]
`,
    `
Counts without capitals :: top("The cat the dog", 1) => [("the", 2)]
Ties go by the alphabet :: top("b a c a b", 2) => [("a", 2), ("b", 2)]
---
More asked than there are :: top("one", 5) => [("one", 1)]
Empty text :: top("", 3) => []
`,
    [
      "Count first, sort afterwards.",
      "Sort by two things: the count from high to low, then the word.",
      "`key=lambda item: (-item[1], item[0])` does both.",
    ],
    "Sorting with reverse=True, which also turns the alphabet round.",
  ),
  problem(
    "python_ml",
    "medium",
    "flatten",
    "Flatten a nested list",
    "recursion",
    "Write `flatten(items)`: all values of a list that may hold lists in lists, as deep as they like, in one flat list. Texts and tuples stay as they are.",
    "def flatten(items):",
    `
def flatten(items):
    out = []
    for item in items:
        if isinstance(item, list):
            out.extend(flatten(item))
        else:
            out.append(item)
    return out
`,
    `
Lists in lists :: flatten([1, [2, [3, [4]], 5]]) => [1, 2, 3, 4, 5]
---
Texts stay whole :: flatten(["ab", ["cd"]]) => ["ab", "cd"]
Empty lists vanish :: flatten([[], [[]], 1]) => [1]
Tuples stay :: flatten([(1, 2), [(3,)]]) => [(1, 2), (3,)]
`,
    [
      "What do you do with a list inside? The same thing again.",
      "Let the function call itself for each inner list.",
      "`extend` with the result for a list, `append` for anything else.",
    ],
    "Testing for anything iterable, which tears texts into letters.",
  ),
  problem(
    "python_ml",
    "medium",
    "chunk-stream",
    "Batches from a stream",
    "generators",
    "Write a generator `batches(stream, size)` that yields lists of `size` items from any iterable. The last may be shorter. It mustn't read the whole stream into memory first.",
    "def batches(stream, size):",
    `
def batches(stream, size):
    now = []
    for item in stream:
        now.append(item)
        if len(now) == size:
            yield now
            now = []
    if now:
        yield now
`,
    `
The last batch may be short :: list(batches(range(5), 2)) => [[0, 1], [2, 3], [4]]
---
Nothing left over :: list(batches("abcd", 2)) => [["a", "b"], ["c", "d"]]
An empty stream :: list(batches(iter([]), 3)) => []
It never reads ahead :: next(batches(iter(int, 1), 3)) => [0, 0, 0]
`,
    [
      "Collect items in a list until it's full.",
      "`yield` hands out a batch and goes on afterwards.",
      "After the loop, hand out what's left, if there is any.",
    ],
    "Calling list(stream) first, which never ends for an endless stream.",
  ),
  problem(
    "python_ml",
    "medium",
    "merge-intervals",
    "Merge overlapping times",
    "sorting, intervals",
    "Write `merge(spans)`: given `(start, end)` pairs in any order, join those that overlap or touch. Give them back sorted.",
    "def merge(spans):",
    `
def merge(spans):
    out = []
    for start, end in sorted(spans):
        if out and start <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], end))
        else:
            out.append((start, end))
    return out
`,
    `
Two overlap :: merge([(1, 3), (2, 5), (8, 9)]) => [(1, 5), (8, 9)]
---
Touching counts :: merge([(1, 2), (2, 3)]) => [(1, 3)]
One inside another :: merge([(1, 10), (2, 3)]) => [(1, 10)]
Any order :: merge([(5, 6), (1, 2)]) => [(1, 2), (5, 6)]
`,
    [
      "Sorted by start, only neighbours can overlap.",
      "Compare each span with the last one in your result.",
      "When joining, take the larger of both ends.",
    ],
    "Taking the end of the second span, though the first may reach further.",
  ),
  problem(
    "python_ml",
    "medium",
    "memoize",
    "Remember earlier answers",
    "decorators, caching",
    "Write a decorator `remember(fn)`: the returned function calls `fn` only once for the same positional arguments. Its attribute `calls` says how often `fn` really ran.",
    "def remember(fn):",
    `
def remember(fn):
    known = {}

    def wrapped(*args):
        if args not in known:
            wrapped.calls += 1
            known[args] = fn(*args)
        return known[args]

    wrapped.calls = 0
    return wrapped
`,
    `
The same question once :: (lambda f: (f(2), f(2), f(3), f.calls))(remember(lambda x: x * 10)) => (20, 20, 30, 2)
---
None is an answer too :: (lambda f: (f(1), f(1), f.calls))(remember(lambda x: None)) => (None, None, 1)
Several arguments :: (lambda f: (f(1, 2), f(2, 1), f.calls))(remember(lambda a, b: a - b)) => (-1, 1, 2)
`,
    [
      "The arguments, as a tuple, make a good key.",
      "Ask whether the key is there, not whether the answer is true.",
      "Functions can carry attributes: `wrapped.calls = 0`.",
    ],
    "Testing `if known.get(args)`, which runs again when the answer is None or 0.",
  ),
  problem(
    "python_ml",
    "hard",
    "topo-order",
    "What must run first?",
    "graphs, pipelines",
    `Write \`order(steps)\`: \`steps\` maps each step to the list of steps it needs. Give back an order in which every step comes after what it needs. If several could be next, take the first by the alphabet.

If they need each other in a circle, return \`None\`.`,
    "def order(steps):",
    `
def order(steps):
    left = {step: set(needs) for step, needs in steps.items()}
    for needs in steps.values():
        for step in needs:
            left.setdefault(step, set())
    out = []
    while left:
        ready = sorted(step for step, needs in left.items() if not needs)
        if not ready:
            return None
        step = ready[0]
        out.append(step)
        del left[step]
        for needs in left.values():
            needs.discard(step)
    return out
`,
    `
A small pipeline :: order({"train": ["clean"], "clean": ["load"], "load": []}) => ["load", "clean", "train"]
A circle has no order :: order({"a": ["b"], "b": ["a"]}) => None
---
The alphabet decides :: order({"c": [], "a": [], "b": ["c"]}) => ["a", "c", "b"]
A step that's only named :: order({"b": ["a"]}) => ["a", "b"]
Nothing to do :: order({}) => []
`,
    [
      "Which steps need nothing any more? One of them is next.",
      "After a step is done, cross it off everywhere.",
      "If nothing is ready and something is left, it's a circle.",
    ],
    "Forgetting steps that only appear as a need.",
  ),
  problem(
    "python_ml",
    "easy",
    "safe-number",
    "Turn text into numbers",
    "cleaning, errors",
    'Write `number(text)`: turns texts such as `" 1,250.5 "` or `"₹300"` into a float. Anything that isn\'t a number gives `None`.',
    "def number(text):",
    `
def number(text):
    try:
        return float(str(text).replace(",", "").replace("₹", "").strip())
    except ValueError:
        return None
`,
    `
Commas and spaces :: number(" 1,250.5 ") => 1250.5
Not a number :: number("n/a") => None
---
A rupee sign :: number("₹300") => 300.0
Negative :: number("-4") => -4.0
Empty :: number("") => None
`,
    [
      "Clean the text, then try.",
      "`float()` raises ValueError when it can't.",
      "Catch exactly that error and return None.",
    ],
    "Returning 0 for text that isn't a number.",
  ),
  problem(
    "python_ml",
    "medium",
    "sliding-window",
    "Largest sum of k neighbours",
    "sliding window",
    "Write `best(numbers, k)`: the largest sum of `k` numbers in a row. It has to be quick: don't add up each window from scratch. `None` if there are fewer than `k`.",
    "def best(numbers, k):",
    `
def best(numbers, k):
    if k < 1 or len(numbers) < k:
        return None
    total = sum(numbers[:k])
    top = total
    for i in range(k, len(numbers)):
        total += numbers[i] - numbers[i - k]
        top = max(top, total)
    return top
`,
    `
Three in a row :: best([1, 4, 2, 10, 2], 3) => 16
Too few :: best([1, 2], 3) => None
---
All negative :: best([-5, -2, -3], 1) => -2
Long lists are quick :: best(list(range(200000)), 100000) => 14999950000
`,
    [
      "The next window differs in only two numbers.",
      "Add the one that comes in, take off the one that goes out.",
      "Start the best with the first window and not with 0.",
    ],
    "Starting the best at 0, which is wrong when all numbers are negative.",
  ),
  /* ---------------------------------------------------------------------------- Data analysis */
  problem(
    "data_analysis",
    "easy",
    "fill-gaps",
    "Fill gaps from the last value",
    "missing values",
    "Write `fill(values)`: replaces each `None` with the last value before it. Leading `None`s stay.",
    "def fill(values):",
    `
def fill(values):
    out, last = [], None
    for value in values:
        if value is not None:
            last = value
        out.append(last)
    return out
`,
    `
Carries the last one on :: fill([1, None, None, 4]) => [1, 1, 1, 4]
Leading gaps stay :: fill([None, 2]) => [None, 2]
---
Zero is a value :: fill([5, 0, None]) => [5, 0, 0]
Empty :: fill([]) => []
`,
    [
      "Remember the last real value.",
      "Compare with None, not with false.",
      "Append what you remember, for every place.",
    ],
    "Writing `value or last`, which treats 0 as a gap.",
  ),
  problem(
    "data_analysis",
    "medium",
    "join-left",
    "Join two tables",
    "joins",
    "Write `join(left, right, key)`: every row of `left`, with the fields of the matching rows of `right` added. Several matches give several rows, none leaves the row as it is.",
    "def join(left, right, key):",
    `
def join(left, right, key):
    by = {}
    for row in right:
        by.setdefault(row[key], []).append(row)
    out = []
    for row in left:
        for match in by.get(row[key], [{}]):
            out.append({**row, **match})
    return out
`,
    `
One match, and none :: join([{"id": 1, "a": 5}, {"id": 2, "a": 6}], [{"id": 1, "b": 7}], "id") => [{"id": 1, "a": 5, "b": 7}, {"id": 2, "a": 6}]
---
Two matches give two rows :: len(join([{"id": 1}], [{"id": 1, "b": 1}, {"id": 1, "b": 2}], "id")) => 2
Unmatched on the right are left out :: join([], [{"id": 1}], "id") => []
`,
    [
      "Put the right table into a dictionary first.",
      "Each key needs a list, since it may come several times.",
      "For no match, go once through a list with an empty dictionary.",
    ],
    "A dictionary with one row for each key, which loses the others.",
  ),
  problem(
    "data_analysis",
    "medium",
    "pivot",
    "Build a pivot table",
    "reshaping",
    "Write `pivot(rows, down, across, value)`: a nested dictionary `{down: {across: sum}}`. Every row of the table has all columns, with 0 where there's nothing.",
    "def pivot(rows, down, across, value):",
    `
def pivot(rows, down, across, value):
    columns = sorted({row[across] for row in rows})
    out = {}
    for row in rows:
        line = out.setdefault(row[down], dict.fromkeys(columns, 0))
        line[row[across]] += row[value]
    return out
`,
    `
Sums, with 0 for gaps :: pivot([{"c": "x", "m": 1, "v": 5}, {"c": "x", "m": 1, "v": 2}, {"c": "y", "m": 2, "v": 9}], "c", "m", "v") => {"x": {1: 7, 2: 0}, "y": {1: 0, 2: 9}}
---
No rows :: pivot([], "a", "b", "c") => {}
Columns in order :: list(pivot([{"c": 1, "m": "b", "v": 1}, {"c": 1, "m": "a", "v": 1}], "c", "m", "v")[1]) => ["a", "b"]
`,
    [
      "Find all columns first.",
      "Each new row starts with 0 in every column.",
      "`dict.fromkeys(columns, 0)` makes such a row.",
    ],
    "Leaving out the zeros, so later steps meet missing keys.",
  ),
  problem(
    "data_analysis",
    "easy",
    "clip-outliers",
    "Rein in the outliers",
    "cleaning, outliers",
    "Write `clip(values, low, high)`: values below `low` become `low`, those above `high` become `high`. Also return how many were changed: `(new, changed)`.",
    "def clip(values, low, high):",
    `
def clip(values, low, high):
    new = [min(max(v, low), high) for v in values]
    return new, sum(a != b for a, b in zip(values, new))
`,
    `
Both ends :: clip([1, 5, 99], 2, 10) => ([2, 5, 10], 2)
---
The limits themselves are fine :: clip([2, 10], 2, 10) => ([2, 10], 0)
Empty :: clip([], 0, 1) => ([], 0)
`,
    [
      "`max(v, low)` lifts, `min(v, high)` lowers.",
      "Do both for each value.",
      "Compare old and new pairs to count.",
    ],
    "Throwing the values away instead of limiting them.",
  ),
  problem(
    "data_analysis",
    "medium",
    "dedupe-latest",
    "Keep the newest version",
    "cleaning, duplicates",
    "Rows have `id` and `at` (a number). Write `newest(rows)`: one row for each id, the one with the largest `at`. For equal `at`, the later row in the list wins. The order follows the first time each id appeared.",
    "def newest(rows):",
    `
def newest(rows):
    best = {}
    for row in rows:
        old = best.get(row["id"])
        if old is None or row["at"] >= old["at"]:
            best[row["id"]] = row
    return list(best.values())
`,
    `
The newer one stays :: newest([{"id": 1, "at": 5, "v": "a"}, {"id": 2, "at": 1, "v": "b"}, {"id": 1, "at": 9, "v": "c"}]) => [{"id": 1, "at": 9, "v": "c"}, {"id": 2, "at": 1, "v": "b"}]
---
An old one that comes late loses :: newest([{"id": 1, "at": 9, "v": "a"}, {"id": 1, "at": 2, "v": "b"}])[0]["v"] => "a"
A tie goes to the later row :: newest([{"id": 1, "at": 3, "v": "a"}, {"id": 1, "at": 3, "v": "b"}])[0]["v"] => "b"
`,
    [
      "Keep the best row for each id in a dictionary.",
      "Replace it if the new one is at least as new.",
      "A dictionary keeps the order in which keys first came.",
    ],
    "Taking the last row of the list, though it may be an old one that came late.",
  ),
  problem(
    "data_analysis",
    "hard",
    "sessions",
    "Cut clicks into visits",
    "time, sessions",
    "Clicks are `(user, minute)` in any order. A new visit begins after a pause of **more than** `gap` minutes. Write `visits(clicks, gap)`: a list of `(user, start, end, clicks)`, sorted by user, then start.",
    "def visits(clicks, gap=30):",
    `
def visits(clicks, gap=30):
    out = []
    for user, minute in sorted(clicks):
        if out and out[-1][0] == user and minute - out[-1][2] <= gap:
            out[-1] = (user, out[-1][1], minute, out[-1][3] + 1)
        else:
            out.append((user, minute, minute, 1))
    return out
`,
    `
A pause begins a new visit :: visits([("a", 0), ("a", 10), ("a", 60)], 30) => [("a", 0, 10, 2), ("a", 60, 60, 1)]
---
Exactly the gap is still one visit :: visits([("a", 0), ("a", 30)], 30) => [("a", 0, 30, 2)]
People aren't mixed :: visits([("b", 5), ("a", 4), ("b", 6)], 30) => [("a", 4, 4, 1), ("b", 5, 6, 2)]
None :: visits([]) => []
`,
    [
      "Sort by user and time. Then a visit is a run of neighbours.",
      "Compare each click with the end of the last visit.",
      "Same user and a short pause: extend it. Otherwise begin a new one.",
    ],
    "Comparing with the start of the visit and not with its last click.",
  ),
  /* ---------------------------------------------------------------------------------- Maths */
  problem(
    "maths_ml",
    "easy",
    "dot-angle",
    "The angle between two arrows",
    "vectors, cosine",
    "Write `cosine(a, b)`: the cosine similarity of two lists of numbers. If one of them has length 0, return 0.0.",
    "def cosine(a, b):",
    `
from math import sqrt


def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    size = sqrt(sum(x * x for x in a)) * sqrt(sum(y * y for y in b))
    return dot / size if size else 0.0
`,
    `
The same direction :: cosine([1, 2], [2, 4]) ~> 1.0
At a right angle :: cosine([1, 0], [0, 5]) ~> 0.0
---
Opposite :: cosine([1, 1], [-3, -3]) ~> -1.0
No length :: cosine([0, 0], [1, 2]) => 0.0
`,
    [
      "The dot product, divided by both lengths.",
      "The length is the root of the sum of squares.",
      "Ask for length 0 before dividing.",
    ],
    "Dividing by the number of entries and not by the lengths.",
  ),
  problem(
    "maths_ml",
    "easy",
    "matmul",
    "Multiply two matrices",
    "matrices",
    "Write `multiply(a, b)` for matrices as lists of rows. If the sizes don't fit, return `None`.",
    "def multiply(a, b):",
    `
def multiply(a, b):
    if len(a[0]) != len(b):
        return None
    return [[sum(x * y for x, y in zip(row, column)) for column in zip(*b)] for row in a]
`,
    `
Two by two :: multiply([[1, 2], [3, 4]], [[5, 6], [7, 8]]) => [[19, 22], [43, 50]]
Sizes that don't fit :: multiply([[1, 2]], [[1, 2]]) => None
---
Not square :: multiply([[1, 2, 3]], [[1], [2], [3]]) => [[14]]
The one matrix changes nothing :: multiply([[2, 3], [4, 5]], [[1, 0], [0, 1]]) => [[2, 3], [4, 5]]
`,
    [
      "Each entry is a dot product: a row of a with a column of b.",
      "`zip(*b)` gives the columns of b.",
      "The width of a must be the height of b.",
    ],
    "Multiplying entry by entry.",
  ),
  problem(
    "maths_ml",
    "medium",
    "solve-2x2",
    "Two equations, two unknowns",
    "linear systems",
    "Write `solve(a, b)` for a 2 × 2 matrix `a` and a list `b`: the `[x, y]` with `a · [x, y] = b`. If there isn't exactly one answer, return `None`.",
    "def solve(a, b):",
    `
def solve(a, b):
    (p, q), (r, s) = a
    det = p * s - q * r
    if det == 0:
        return None
    return [(b[0] * s - q * b[1]) / det, (p * b[1] - b[0] * r) / det]
`,
    `
One answer :: solve([[2, 1], [1, 3]], [5, 10]) => [1.0, 3.0]
Lines side by side :: solve([[1, 2], [2, 4]], [1, 5]) => None
---
A 0 in the corner :: solve([[0, 1], [1, 0]], [2, 3]) => [3.0, 2.0]
Negative :: solve([[1, 1], [1, -1]], [0, 4]) => [2.0, -2.0]
`,
    [
      "Work out the determinant first: p·s − q·r.",
      "If it's 0, the lines are parallel or the same.",
      "Cramer's rule: put b in place of one column and divide the determinants.",
    ],
    "Dividing by the corner entry, which may be 0.",
  ),
  problem(
    "maths_ml",
    "medium",
    "numeric-slope",
    "Measure a slope",
    "derivatives",
    "Write `gradient(f, point, h=1e-5)`: the partial slopes of `f` (which takes a list) at `point`, measured with the central difference `(f(x + h) − f(x − h)) / 2h`. `point` must stay unchanged.",
    "def gradient(f, point, h=1e-5):",
    `
def gradient(f, point, h=1e-5):
    out = []
    for i in range(len(point)):
        up, down = list(point), list(point)
        up[i] += h
        down[i] -= h
        out.append((f(up) - f(down)) / (2 * h))
    return out
`,
    `
A bowl :: [round(g, 4) for g in gradient(lambda p: p[0] ** 2 + 3 * p[1], [2.0, 5.0])] => [4.0, 3.0]
---
Products :: [round(g, 4) for g in gradient(lambda p: p[0] * p[1], [2.0, 7.0])] => [7.0, 2.0]
The point stays :: (lambda p: (gradient(sum, p), p)[1])([1.0, 2.0]) => [1.0, 2.0]
`,
    [
      "Move one number at a time, and leave the others.",
      "Go a little up and a little down, and compare.",
      "Work on copies, one for up and one for down.",
    ],
    "Moving all numbers at once.",
  ),
  problem(
    "maths_ml",
    "medium",
    "power-iteration",
    "The strongest direction",
    "eigenvectors",
    "Write `strongest(m, steps=100)`: start with a vector of ones, multiply by the square matrix `m` and scale to length 1, `steps` times. Return the largest eigenvalue, `v · (m v)`, rounded to 4 places.",
    "def strongest(m, steps=100):",
    `
from math import sqrt


def strongest(m, steps=100):
    times = lambda v: [sum(x * y for x, y in zip(row, v)) for row in m]
    v = [1.0] * len(m)
    for _ in range(steps):
        w = times(v)
        size = sqrt(sum(x * x for x in w))
        if size == 0:
            return 0.0
        v = [x / size for x in w]
    return round(sum(x * y for x, y in zip(v, times(v))), 4)
`,
    `
Stretches by 3 and 1 :: strongest([[2, 1], [1, 2]]) => 3.0
---
Already diagonal :: strongest([[5, 0], [0, 2]]) => 5.0
One by one :: strongest([[7]]) => 7.0
All zeros :: strongest([[0, 0], [0, 0]]) => 0.0
`,
    [
      "Multiplying again and again turns any vector towards the strongest direction.",
      "Scale to length 1 each time, or the numbers explode.",
      "At the end, v · (m v) is how much that direction is stretched.",
    ],
    "Forgetting to scale, so the numbers overflow.",
  ),
  problem(
    "maths_ml",
    "hard",
    "gauss",
    "Solve any linear system",
    "linear systems, elimination",
    "Write `gauss(a, b)`: solves `a · x = b` for a square matrix with Gaussian elimination, always taking the row with the largest entry as pivot. Return `x` rounded to 6 places, or `None` if a pivot is smaller than 1e-12.",
    "def gauss(a, b):",
    `
def gauss(a, b):
    n = len(a)
    m = [list(map(float, row)) + [float(b[i])] for i, row in enumerate(a)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(m[r][c]))
        if abs(m[p][c]) < 1e-12:
            return None
        m[c], m[p] = m[p], m[c]
        for r in range(c + 1, n):
            f = m[r][c] / m[c][c]
            m[r] = [x - f * y for x, y in zip(m[r], m[c])]
    x = [0.0] * n
    for r in reversed(range(n)):
        x[r] = (m[r][n] - sum(m[r][c] * x[c] for c in range(r + 1, n))) / m[r][r]
    return [round(v, 6) + 0.0 for v in x]
`,
    `
Three unknowns :: gauss([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3]) => [2.0, 3.0, -1.0]
---
A 0 as first pivot :: gauss([[0, 2], [3, 0]], [4, 9]) => [3.0, 2.0]
No single answer :: gauss([[1, 2], [2, 4]], [1, 2]) => None
One unknown :: gauss([[4]], [2]) => [0.5]
`,
    [
      "Write b as an extra column. Then row operations take care of both.",
      "For each column, swap the row with the largest entry to the top, then clear below it.",
      "At the end, go from the last row upwards and put in what you know.",
    ],
    "Taking the row as it comes, which divides by 0 when the pivot is 0.",
  ),
  problem(
    "maths_ml",
    "easy",
    "chain-rule",
    "Slopes through a chain",
    "chain rule",
    "A value passes through several functions, one after the other. Write `chain(steps, x)`: `steps` is a list of `(f, slope)` pairs. Return `(value, slope)` of the whole at `x`.",
    "def chain(steps, x):",
    `
def chain(steps, x):
    slope = 1
    for f, df in steps:
        slope *= df(x)
        x = f(x)
    return x, slope
`,
    `
Double, then square :: chain([(lambda x: 2 * x, lambda x: 2), (lambda x: x * x, lambda x: 2 * x)], 3) => (36, 24)
---
No steps :: chain([], 5) => (5, 1)
The order matters :: chain([(lambda x: x * x, lambda x: 2 * x), (lambda x: 2 * x, lambda x: 2)], 3) => (18, 12)
`,
    [
      "The slopes multiply.",
      "Each slope is taken where its function gets its input.",
      "Take the slope before you replace x.",
    ],
    "Taking all slopes at the first x.",
  ),
  problem(
    "maths_ml",
    "medium",
    "log-sum-exp",
    "Add chances without losing them",
    "numerics, logs",
    'Chances are given as logs. Write `total(logs)`: the log of the sum of `exp(l)`, also when each `exp(l)` is far too small for a computer. For an empty list, return `float("-inf")`.',
    "def total(logs):",
    `
from math import exp, log


def total(logs):
    if not logs:
        return float("-inf")
    top = max(logs)
    if top == float("-inf"):
        return top
    return top + log(sum(exp(l - top) for l in logs))
`,
    `
Two halves make one :: total([-0.6931471805599453, -0.6931471805599453]) ~> 0.0
Far too small for exp :: total([-1000.0, -1000.0]) ~> -999.3068528
---
Large ones don't overflow :: total([1000.0, 0.0]) ~> 1000.0
Nothing :: total([]) => float("-inf")
`,
    [
      "exp(−1000) is 0 on a computer, so don't work it out.",
      "Take the largest log out first.",
      "log Σ exp(l) = m + log Σ exp(l − m), with m the largest.",
    ],
    "Working out exp first, and then the log of 0.",
  ),
  problem(
    "maths_ml",
    "medium",
    "project",
    "A shadow on a line",
    "projection",
    "Write `shadow(a, b)`: the projection of vector `a` onto `b`, and what's left: `(along, rest)` with `along + rest = a`. All rounded to 4 places.",
    "def shadow(a, b):",
    `
def shadow(a, b):
    k = sum(x * y for x, y in zip(a, b)) / sum(y * y for y in b)
    along = [round(k * y, 4) + 0.0 for y in b]
    return along, [round(x - k * y, 4) + 0.0 for x, y in zip(a, b)]
`,
    `
Onto an axis :: shadow([3, 4], [1, 0]) => ([3.0, 0.0], [0.0, 4.0])
---
The length of b doesn't matter :: shadow([3, 4], [10, 0]) => ([3.0, 0.0], [0.0, 4.0])
Onto a slanted line :: shadow([2, 0], [1, 1]) => ([1.0, 1.0], [1.0, -1.0])
`,
    [
      "How many times does b fit into the shadow of a?",
      "That's (a · b) / (b · b).",
      "The rest is a minus the shadow.",
    ],
    "Dividing by the length of b and not by its square.",
  ),
  /* ------------------------------------------------------------------------------ Statistics */
  problem(
    "stats_ml",
    "easy",
    "median",
    "The one in the middle",
    "median",
    "Write `median(values)`: the middle value, or the average of the two in the middle. The list you get must stay unchanged. `None` for an empty list.",
    "def median(values):",
    `
def median(values):
    if not values:
        return None
    ordered = sorted(values)
    half = len(ordered) // 2
    if len(ordered) % 2:
        return ordered[half]
    return (ordered[half - 1] + ordered[half]) / 2
`,
    `
An odd number of values :: median([5, 1, 9]) => 5
An even number :: median([4, 1, 3, 2]) => 2.5
---
None at all :: median([]) => None
The list stays :: (lambda v: (median(v), v)[1])([3, 1, 2]) => [3, 1, 2]
`,
    [
      "Sort a copy first.",
      "`len // 2` is the middle place.",
      "With an even number, take the place before it as well.",
    ],
    "Calling values.sort(), which changes the caller's list.",
  ),
  problem(
    "stats_ml",
    "easy",
    "spread",
    "How far apart?",
    "variance",
    "Write `spread(values)`: the sample standard deviation, which divides by `n − 1`. For fewer than two values, return 0.0.",
    "def spread(values):",
    `
from math import sqrt


def spread(values):
    n = len(values)
    if n < 2:
        return 0.0
    mean = sum(values) / n
    return sqrt(sum((v - mean) ** 2 for v in values) / (n - 1))
`,
    `
Four values :: spread([2, 4, 4, 6]) ~> 1.63299
---
All the same :: spread([5, 5, 5]) ~> 0.0
One value :: spread([3]) => 0.0
`,
    [
      "Mean first, then the squared distances.",
      "Add them up and divide by n − 1.",
      "At the end, take the root.",
    ],
    "Dividing by n, which makes the spread of a sample too small.",
  ),
  problem(
    "stats_ml",
    "medium",
    "bayes-update",
    "Change your mind with evidence",
    "bayes",
    "Write `update(prior, likely_if_true, likely_if_false, times=1)`: how sure you are after seeing the same kind of evidence `times` times. Return a chance.",
    "def update(prior, likely_if_true, likely_if_false, times=1):",
    `
def update(prior, likely_if_true, likely_if_false, times=1):
    yes = prior * likely_if_true**times
    no = (1 - prior) * likely_if_false**times
    return yes / (yes + no) if yes + no else 0.0
`,
    `
A rare illness, one test :: update(0.01, 0.9, 0.05) ~> 0.15385
Two tests :: update(0.01, 0.9, 0.05, times=2) ~> 0.76596
---
Certain stays certain :: update(1.0, 0.2, 0.9) ~> 1.0
Evidence that says nothing :: update(0.3, 0.5, 0.5) ~> 0.3
`,
    [
      "Think of 1,000 people: how many are ill and test positive, how many healthy and positive?",
      "Yes: prior × chance if true. No: (1 − prior) × chance if false.",
      "The answer is yes ÷ (yes + no).",
    ],
    "Forgetting how rare it was to begin with.",
  ),
  problem(
    "stats_ml",
    "medium",
    "bootstrap",
    "How sure is this average?",
    "bootstrap",
    "Write `interval(values, rounds=1000, seed=0)`: use `random.Random(seed)` and draw `len(values)` values with `choices`, `rounds` times. Sort the averages and return those at places `int(0.025 · rounds)` and `int(0.975 · rounds)`.",
    "def interval(values, rounds=1000, seed=0):",
    `
import random


def interval(values, rounds=1000, seed=0):
    rnd = random.Random(seed)
    means = sorted(sum(rnd.choices(values, k=len(values))) / len(values) for _ in range(rounds))
    return means[int(0.025 * rounds)], means[int(0.975 * rounds)]
`,
    `
All the same: no doubt :: interval([4, 4, 4]) => (4.0, 4.0)
The average lies inside :: (lambda r: r[0] < 5.5 < r[1])(interval(list(range(1, 11)))) => True
---
Repeatable :: interval([1, 2, 9], seed=5) == interval([1, 2, 9], seed=5) => True
More data, less doubt :: (lambda a, b: a[1] - a[0] > b[1] - b[0])(interval([1, 9] * 5), interval([1, 9] * 100)) => True
`,
    [
      "One round: draw as many as there are, with repeats, and average them.",
      "Collect the averages of all rounds and sort them.",
      "The middle 95% lie between the two places.",
    ],
    "Drawing without repeats, which gives the same average each time.",
  ),
  problem(
    "stats_ml",
    "medium",
    "chi-square",
    "Do two things depend on each other?",
    "chi-square",
    "Write `chi2(table)`: for a table of counts (rows of numbers), add up `(seen − expected)² / expected`, where expected is `row total × column total / total`. Rounded to 4 places.",
    "def chi2(table):",
    `
def chi2(table):
    rows = [sum(row) for row in table]
    columns = [sum(column) for column in zip(*table)]
    total = sum(rows)
    out = 0.0
    for r, row in enumerate(table):
        for c, seen in enumerate(row):
            expected = rows[r] * columns[c] / total
            if expected:
                out += (seen - expected) ** 2 / expected
    return round(out, 4)
`,
    `
A clear link :: chi2([[30, 10], [10, 30]]) => 20.0
---
No link at all :: chi2([[10, 20], [20, 40]]) => 0.0
Three columns :: chi2([[10, 10, 10], [10, 10, 40]]) => 9.0
`,
    [
      "First the totals of each row and each column.",
      "Expected: what the cell would hold if both had nothing to do with each other.",
      "Skip cells with an expected count of 0.",
    ],
    "Dividing by what was seen and not by what was expected.",
  ),
  problem(
    "stats_ml",
    "hard",
    "sample-size",
    "How many people do you need?",
    "power, experiments",
    "Write `people(base, lift, z=1.96, power=0.84)`: people for each group to notice a change from `base` to `base + lift`: `(z + power)² × (p(1−p) + q(1−q)) / lift²`, rounded up. A lift of 0 raises `ValueError`.",
    "def people(base, lift, z=1.96, power=0.84):",
    `
from math import ceil


def people(base, lift, z=1.96, power=0.84):
    if lift == 0:
        raise ValueError("No difference can't be noticed")
    other = base + lift
    noise = base * (1 - base) + other * (1 - other)
    return ceil((z + power) ** 2 * noise / lift**2)
`,
    `
From 10 to 12% :: people(0.10, 0.02) => 3834
---
Half the lift needs about four times as many :: 3.5 < people(0.10, 0.01) / people(0.10, 0.02) < 4 => True
A drop counts as well :: people(0.12, -0.02) => 3834
`,
    [
      "p is the base, q the base plus the lift.",
      "The lift stands in the square below the line, so half of it needs four times as many.",
      "Round up: half a person is no person.",
    ],
    "Rounding down, so the test is a little too weak.",
  ),
  problem(
    "stats_ml",
    "medium",
    "weighted-mean",
    "An average with weights",
    "weighting",
    "Write `average(values, weights)`: the weighted mean. Raise `ValueError` if the lengths differ or the weights add up to 0.",
    "def average(values, weights):",
    `
def average(values, weights):
    if len(values) != len(weights) or sum(weights) == 0:
        raise ValueError("Every value needs a weight, and they can't add up to 0")
    return sum(v * w for v, w in zip(values, weights)) / sum(weights)
`,
    `
Marks with credits :: average([80, 60], [3, 1]) => 75.0
---
Equal weights are the usual mean :: average([1, 2, 3], [5, 5, 5]) => 2.0
A weight of 0 leaves one out :: average([10, 999], [1, 0]) => 10.0
`,
    [
      "Multiply each value by its weight and add up.",
      "Divide by the sum of the weights and not by how many there are.",
      "Check the lengths first: zip hides a difference.",
    ],
    "Letting zip silently cut the longer list.",
  ),
  problem(
    "stats_ml",
    "easy",
    "z-scores",
    "On the same scale",
    "standardising",
    "Write `scale(values)`: each value minus the mean, divided by the standard deviation (dividing by `n`), rounded to 3 places. If all values are the same, return zeros.",
    "def scale(values):",
    `
from math import sqrt


def scale(values):
    mean = sum(values) / len(values)
    sd = sqrt(sum((v - mean) ** 2 for v in values) / len(values))
    return [round((v - mean) / sd, 3) if sd else 0.0 for v in values]
`,
    `
Three values :: scale([1, 2, 3]) => [-1.225, 0.0, 1.225]
---
No spread :: scale([7, 7]) => [0.0, 0.0]
Large numbers end up on the same scale :: scale([1000, 2000, 3000]) => [-1.225, 0.0, 1.225]
`,
    [
      "Mean and spread come from the whole list, once.",
      "Then change each value.",
      "A spread of 0 needs its own answer.",
    ],
    "Working out the mean inside the loop from a list that's already changed.",
  ),
  problem(
    "stats_ml",
    "hard",
    "permutation-test",
    "Shuffle the groups",
    "hypothesis testing",
    "Write `chance(a, b, rounds=2000, seed=0)`: put both groups in one list, shuffle it with `random.Random(seed)`, cut it at `len(a)` and compare the averages. Return the share of rounds in which the difference (without its sign) is at least as large as the real one.",
    "def chance(a, b, rounds=2000, seed=0):",
    `
import random


def chance(a, b, rounds=2000, seed=0):
    gap = lambda x, y: abs(sum(x) / len(x) - sum(y) / len(y))
    real, pool, rnd = gap(a, b), [*a, *b], random.Random(seed)
    hits = 0
    for _ in range(rounds):
        rnd.shuffle(pool)
        hits += gap(pool[: len(a)], pool[len(a) :]) >= real - 1e-12
    return hits / rounds
`,
    `
A clear difference is rare by chance :: chance([1] * 10, [9] * 10) < 0.01 => True
No difference comes up always :: chance([3, 3], [3, 3]) => 1.0
---
Somewhere between :: 0.3 < chance([1, 2, 3, 4], [2, 3, 4, 3]) < 1 => True
The groups stay as they were :: (lambda a, b: (chance(a, b, 10), a, b)[1:])([1, 2], [3]) => ([1, 2], [3])
`,
    [
      "If the groups don't matter, any shuffle is as good as the real one.",
      "Count how often a shuffle looks at least as extreme.",
      "Compare with a tiny allowance, since averages aren't exact.",
    ],
    "Shuffling each group by itself, which changes nothing.",
  ),
];
