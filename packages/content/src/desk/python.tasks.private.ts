import { formula, p, pyTask, type Built } from "./kit.js";

/** Server only: the tasks of this course, with their hidden checks and solutions. */

const m = (n: number) => `ai-py-${n}`;

export const pythonBuilt: Built[] = [
  pyTask({
    id: "ai-py-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Average marks",
    statement: [
      p("Write `mean(values)` that returns the average of a list of numbers as a float."),
      p("An empty list has no average: return `None` for it instead of crashing."),
    ],
    examples: [
      { input: "mean([82, 67, 91])", output: "80.0" },
      { input: "mean([])", output: "None", explanation: "Nothing to average." },
    ],
    starter: `
def mean(values):
    # Return the average of values, or None for an empty list.
    pass
`,
    visible: [
      ["Three marks average to 80.0", "expect_close(mean([82, 67, 91]), 80.0)"],
      ["An empty list gives None", "check(mean([]) is None, got=shown(mean([])), expected='None')"],
    ],
    hidden: [
      ["One value is its own average", "expect_close(mean([45]), 45.0)"],
      ["Decimals stay exact", "expect_close(mean([0.1, 0.2, 0.3]), 0.2)"],
      [
        "Returns a float, even for whole numbers",
        "check(isinstance(mean([2, 4]), float), got=type(mean([2, 4])).__name__, expected='float')",
      ],
      ["Negative numbers work", "expect_close(mean([-5, 5, 3]), 1.0)"],
    ],
    hints: [
      "The average is the total divided by how many values there are.",
      "Check for the empty list first, before dividing, so you never divide by zero.",
      "sum() gives the total and len() gives the count; dividing two ints with / already gives a float.",
    ],
    solution: `
def mean(values):
    if not values:
        return None
    return sum(values) / len(values)
`,
    mistakes: [
      "Dividing before checking for an empty list, so mean([]) raises ZeroDivisionError.",
      "Using // (floor division), which drops the decimals.",
      "Printing the answer instead of returning it.",
    ],
    tags: ["basics", "aggregation"],
  }),
  pyTask({
    id: "ai-py-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Grade bands",
    statement: [
      p(
        "Write `band(score)` that turns a score from 0 to 100 into a grade band: **A** for 85 and above, **B** for 70 to 84, **C** for 50 to 69 and **F** below 50.",
      ),
      p("A score outside 0 to 100 is a data error: raise `ValueError`."),
    ],
    examples: [
      { input: "band(91)", output: "'A'" },
      { input: "band(70)", output: "'B'", explanation: "70 is the bottom of B." },
      { input: "band(101)", output: "ValueError" },
    ],
    starter: `
def band(score):
    pass
`,
    visible: [
      ["91 is an A", "expect_equal(band(91), 'A')"],
      ["70 is a B, the bottom of the band", "expect_equal(band(70), 'B')"],
      [
        "A score over 100 raises ValueError",
        `
try:
    band(101)
except ValueError:
    pass
else:
    check(False, "band(101) should raise ValueError", expected="ValueError", got="no error")
`,
      ],
    ],
    hidden: [
      ["85 is an A", "expect_equal(band(85), 'A')"],
      ["84 is a B", "expect_equal(band(84), 'B')"],
      ["50 is a C", "expect_equal(band(50), 'C')"],
      ["49 is an F", "expect_equal(band(49), 'F')"],
      ["0 and 100 are valid", "expect_equal([band(0), band(100)], ['F', 'A'])"],
      [
        "A negative score raises ValueError",
        `
try:
    band(-1)
except ValueError:
    pass
else:
    check(False, "band(-1) should raise ValueError", expected="ValueError", got="no error")
`,
      ],
      ["Decimal scores work", "expect_equal(band(69.5), 'C')"],
    ],
    hints: [
      "Check the invalid scores first, then go from the highest band down.",
      "Once you've ruled out 85 and above, the next test only needs to be `score >= 70`.",
      '`raise ValueError("score must be 0 to 100")` stops the function with an error.',
    ],
    solution: `
def band(score):
    if score < 0 or score > 100:
        raise ValueError("score must be between 0 and 100")
    if score >= 85:
        return "A"
    if score >= 70:
        return "B"
    if score >= 50:
        return "C"
    return "F"
`,
    mistakes: [
      "Using > instead of >= so a boundary score lands in the band below.",
      "Checking bands from lowest up, so `score >= 50` catches an 85 first.",
      "Returning a message instead of raising ValueError for bad scores.",
    ],
    tags: ["conditionals", "validation"],
  }),
  pyTask({
    id: "ai-py-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Longest practice streak",
    statement: [
      p(
        "A student logs whether they practised each day as a list of booleans. Write `longest_streak(days)` that returns the length of the longest run of consecutive `True` days.",
      ),
      p(
        "Then write `current_streak(days)`: the run of `True` days ending on the last day (0 if they skipped the last day).",
      ),
    ],
    examples: [
      { input: "longest_streak([True, True, False, True, True, True])", output: "3" },
      { input: "current_streak([True, False, True, True])", output: "2" },
    ],
    starter: `
def longest_streak(days):
    pass


def current_streak(days):
    pass
`,
    visible: [
      [
        "The longest run is 3",
        "expect_equal(longest_streak([True, True, False, True, True, True]), 3)",
      ],
      ["The current run is 2", "expect_equal(current_streak([True, False, True, True]), 2)"],
    ],
    hidden: [
      ["No days, no streak", "expect_equal([longest_streak([]), current_streak([])], [0, 0])"],
      ["All skipped", "expect_equal(longest_streak([False, False]), 0)"],
      [
        "All practised",
        "expect_equal([longest_streak([True] * 5), current_streak([True] * 5)], [5, 5])",
      ],
      [
        "Skipped the last day means no current streak",
        "expect_equal(current_streak([True, True, False]), 0)",
      ],
      [
        "The longest run can come first",
        "expect_equal(longest_streak([True, True, True, False, True]), 3)",
      ],
      [
        "Doesn't change the list it's given",
        "d = [True, False, True]; longest_streak(d); current_streak(d); expect_equal(d, [True, False, True])",
      ],
    ],
    hints: [
      "Walk through the days keeping two numbers: the run you're in now, and the best run so far.",
      "On a True day the current run grows by one; on a False day it goes back to 0. Update the best after each True.",
      "For the current streak, walk backwards from the end and stop at the first False.",
    ],
    solution: `
def longest_streak(days):
    best = current = 0
    for practised in days:
        if practised:
            current += 1
            best = max(best, current)
        else:
            current = 0
    return best


def current_streak(days):
    count = 0
    for practised in reversed(days):
        if not practised:
            break
        count += 1
    return count
`,
    mistakes: [
      "Forgetting to reset the current run to 0 on a skipped day.",
      "Updating the best only at the end of the list, missing a run that finished earlier.",
      "Counting all True days instead of consecutive ones.",
    ],
    tags: ["loops", "accumulators"],
  }),
  pyTask({
    id: "ai-py-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Min-max scaling",
    statement: [
      p(
        "Models learn faster when every feature is on the same scale. Write `minmax(values)` that maps a list of numbers to the range 0 to 1: the smallest becomes 0.0, the largest 1.0, and everything else in proportion.",
      ),
      p(
        "If every value is the same, return a list of 0.0s of the same length (there's no spread to scale).",
      ),
      formula("x′ = (x − min) / (max − min)"),
    ],
    examples: [
      { input: "minmax([10, 20, 30])", output: "[0.0, 0.5, 1.0]" },
      { input: "minmax([5, 5])", output: "[0.0, 0.0]" },
    ],
    starter: `
def minmax(values):
    pass
`,
    visible: [
      ["10, 20, 30 become 0, 0.5 and 1", "expect_close(minmax([10, 20, 30]), [0.0, 0.5, 1.0])"],
      ["Equal values become zeros", "expect_close(minmax([5, 5]), [0.0, 0.0])"],
    ],
    hidden: [
      ["Negative values scale too", "expect_close(minmax([-10, 0, 10]), [0.0, 0.5, 1.0])"],
      ["Order is kept", "expect_close(minmax([3, 1, 2]), [1.0, 0.0, 0.5])"],
      [
        "Returns a list",
        "check(isinstance(minmax([1, 2]), list), got=type(minmax([1, 2])).__name__, expected='list')",
      ],
      ["Doesn't change the list it's given", "v = [4, 8]; minmax(v); expect_equal(v, [4, 8])"],
      ["An empty list gives an empty list", "expect_equal(minmax([]), [])"],
    ],
    hints: [
      "Find the smallest and largest once, before the loop.",
      "Handle the case where the largest equals the smallest before dividing.",
      "A list comprehension builds the scaled list in one line; an empty list needs checking first, since min([]) fails.",
    ],
    solution: `
def minmax(values):
    if not values:
        return []
    low, high = min(values), max(values)
    if high == low:
        return [0.0 for _ in values]
    return [(v - low) / (high - low) for v in values]
`,
    mistakes: [
      "Dividing by max - min when they're equal, which raises ZeroDivisionError.",
      "Calling min() on an empty list.",
      "Changing the input list in place instead of building a new one.",
    ],
    tags: ["functions", "feature scaling"],
  }),
  pyTask({
    id: "ai-py-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Clip outliers safely",
    statement: [
      p(
        "One mistyped reading (a temperature of 4000) can wreck a model. Write `clip(values, low, high)` that returns a **new** list where anything below `low` becomes `low` and anything above `high` becomes `high`.",
      ),
      p("The list you're given must not change, and if `low > high` raise `ValueError`."),
    ],
    examples: [{ input: "clip([12, 4000, -50, 30], 0, 50)", output: "[12, 50, 0, 30]" }],
    starter: `
def clip(values, low, high):
    pass
`,
    visible: [
      [
        "Out-of-range values are pulled in",
        "expect_equal(clip([12, 4000, -50, 30], 0, 50), [12, 50, 0, 30])",
      ],
      ["The original list is unchanged", "v = [1, 99]; clip(v, 0, 10); expect_equal(v, [1, 99])"],
    ],
    hidden: [
      [
        "low greater than high raises ValueError",
        `
try:
    clip([1], 5, 1)
except ValueError:
    pass
else:
    check(False, "clip([1], 5, 1) should raise ValueError", expected="ValueError", got="no error")
`,
      ],
      ["Values on the bounds stay", "expect_equal(clip([0, 50], 0, 50), [0, 50])"],
      ["Decimals work", "expect_close(clip([0.5, 1.5], 0.0, 1.0), [0.5, 1.0])"],
      [
        "Returns a new list, not the same one",
        "v = [1, 2]; check(clip(v, 0, 5) is not v, 'Return a new list')",
      ],
      ["Empty in, empty out", "expect_equal(clip([], 0, 1), [])"],
    ],
    hints: [
      "Build a new list instead of assigning into values[i].",
      "For each value, the clipped value is the bigger of low and the smaller of value and high.",
      "`max(low, min(v, high))` clips one value; check low <= high first.",
    ],
    solution: `
def clip(values, low, high):
    if low > high:
        raise ValueError("low must not be greater than high")
    return [max(low, min(v, high)) for v in values]
`,
    mistakes: [
      "Changing values in place, which silently changes the caller's data.",
      "Swapping min and max, so everything becomes low or high.",
      "Forgetting to validate low and high.",
    ],
    tags: ["functions", "outliers", "immutability"],
  }),
  pyTask({
    id: "ai-py-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Moving average",
    statement: [
      p(
        "Daily sales jump around; a moving average shows the trend. Write `moving_average(values, k)` that returns the average of each window of `k` consecutive values, as floats.",
      ),
      p(
        "There are n − k + 1 windows. If `k` is less than 1 or greater than the number of values, raise `ValueError`.",
      ),
    ],
    examples: [
      { input: "moving_average([10, 20, 30, 40], 3)", output: "[20.0, 30.0]" },
      { input: "moving_average([5, 7], 1)", output: "[5.0, 7.0]" },
    ],
    starter: `
def moving_average(values, k):
    pass
`,
    visible: [
      ["Windows of 3", "expect_close(moving_average([10, 20, 30, 40], 3), [20.0, 30.0])"],
      [
        "A window of 1 is the values themselves",
        "expect_close(moving_average([5, 7], 1), [5.0, 7.0])",
      ],
    ],
    hidden: [
      [
        "A window as long as the list gives one average",
        "expect_close(moving_average([1, 2, 3], 3), [2.0])",
      ],
      [
        "k of 0 raises ValueError",
        `
try:
    moving_average([1, 2], 0)
except ValueError:
    pass
else:
    check(False, "k=0 should raise ValueError", expected="ValueError", got="no error")
`,
      ],
      [
        "k longer than the list raises ValueError",
        `
try:
    moving_average([1, 2], 3)
except ValueError:
    pass
else:
    check(False, "k=3 on two values should raise ValueError", expected="ValueError", got="no error")
`,
      ],
      [
        "Fast on a long list (a sliding sum, not re-adding every window)",
        `
import time
data = list(range(200000))
start = time.perf_counter()
result = moving_average(data, 1000)
check(len(result) == 199001, got=len(result), expected=199001)
check(time.perf_counter() - start < 1.5, "Too slow: keep a running window sum instead of re-adding k values each time")
`,
      ],
      [
        "Values are floats",
        "check(all(isinstance(x, float) for x in moving_average([1, 2, 3], 2)))",
      ],
    ],
    hints: [
      "Count the windows first: with n values and window k there are n - k + 1 of them.",
      "Re-adding k numbers for every window is slow on long lists. Keep a running sum instead.",
      "Start with the sum of the first k values; for each next window add the new value and subtract the one that left.",
    ],
    solution: `
def moving_average(values, k):
    if k < 1 or k > len(values):
        raise ValueError("k must be between 1 and the number of values")
    window = sum(values[:k])
    out = [window / k]
    for i in range(k, len(values)):
        window += values[i] - values[i - k]
        out.append(window / k)
    return out
`,
    mistakes: [
      "An off-by-one in the window count, giving n - k windows.",
      "Summing every window from scratch, which is too slow for long lists.",
      "Not validating k.",
    ],
    tags: ["functions", "sliding window", "time series"],
  }),
  pyTask({
    id: "ai-py-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Word counts",
    statement: [
      p(
        "Write `word_counts(text)` that returns a dict mapping each word to how many times it appears. Words are separated by whitespace, compared in lower case, with the punctuation `.,!?;:` removed from their ends.",
      ),
    ],
    examples: [
      { input: 'word_counts("The model, the DATA!")', output: "{'the': 2, 'model': 1, 'data': 1}" },
    ],
    starter: `
def word_counts(text):
    pass
`,
    visible: [
      [
        "Counts ignore case and punctuation",
        "expect_equal(word_counts('The model, the DATA!'), {'the': 2, 'model': 1, 'data': 1})",
      ],
    ],
    hidden: [
      ["Empty text has no words", "expect_equal(word_counts(''), {})"],
      [
        "Extra spaces and new lines don't make words",
        "expect_equal(word_counts('  ml\\n\\nml  '), {'ml': 2})",
      ],
      [
        "Punctuation only at the ends is removed",
        "expect_equal(word_counts('e.g. nlp; nlp?'), {'e.g': 1, 'nlp': 2})",
      ],
      [
        "A token of only punctuation isn't a word",
        "expect_equal(word_counts('hi ! there'), {'hi': 1, 'there': 1})",
      ],
    ],
    hints: [
      "`text.split()` with no argument splits on any whitespace and drops empty pieces.",
      "`word.strip('.,!?;:')` removes those characters from both ends only.",
      "Lower-case each word, skip it if stripping left nothing, then count with d.get(word, 0) + 1.",
    ],
    solution: `
def word_counts(text):
    counts = {}
    for raw in text.split():
        word = raw.strip(".,!?;:").lower()
        if word:
            counts[word] = counts.get(word, 0) + 1
    return counts
`,
    mistakes: [
      "Splitting on ' ' so double spaces make empty words.",
      "Removing every '.' inside words too, turning e.g. into eg.",
      "Counting a lone '!' as a word.",
    ],
    tags: ["dicts", "text", "nlp basics"],
  }),
  pyTask({
    id: "ai-py-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Group by and total",
    statement: [
      p(
        "Write `group_totals(rows, key, value)` where `rows` is a list of dicts. Return a dict mapping each distinct `row[key]` to the sum of `row[value]` over its rows.",
      ),
      p("Rows missing either field are skipped, not counted."),
    ],
    examples: [
      {
        input:
          'group_totals([{"city": "Pune", "sales": 120}, {"city": "Delhi", "sales": 90}, {"city": "Pune", "sales": 60}], "city", "sales")',
        output: "{'Pune': 180, 'Delhi': 90}",
      },
    ],
    starter: `
def group_totals(rows, key, value):
    pass
`,
    visible: [
      [
        "Sales add up per city",
        `expect_equal(group_totals([{"city": "Pune", "sales": 120}, {"city": "Delhi", "sales": 90}, {"city": "Pune", "sales": 60}], "city", "sales"), {"Pune": 180, "Delhi": 90})`,
      ],
    ],
    hidden: [
      ["No rows, no groups", "expect_equal(group_totals([], 'city', 'sales'), {})"],
      [
        "Rows missing a field are skipped",
        `expect_equal(group_totals([{"city": "Goa"}, {"sales": 5}, {"city": "Goa", "sales": 2}], "city", "sales"), {"Goa": 2})`,
      ],
      [
        "Works for any field names",
        `expect_equal(group_totals([{"team": "a", "pts": 1.5}, {"team": "a", "pts": 2}], "team", "pts"), {"a": 3.5})`,
      ],
      [
        "Doesn't change the rows",
        `r = [{"city": "X", "sales": 1}]; group_totals(r, "city", "sales"); expect_equal(r, [{"city": "X", "sales": 1}])`,
      ],
    ],
    hints: [
      "Start with an empty dict and add each row's value to its group's total.",
      "`totals.get(group, 0) + amount` works whether the group has been seen or not.",
      "Check `key in row and value in row` before using a row.",
    ],
    solution: `
def group_totals(rows, key, value):
    totals = {}
    for row in rows:
        if key not in row or value not in row:
            continue
        group = row[key]
        totals[group] = totals.get(group, 0) + row[value]
    return totals
`,
    mistakes: [
      "Hard-coding 'city' and 'sales' instead of using key and value.",
      "Crashing with KeyError on a row that's missing a field.",
      "Starting each group's total at the first row but forgetting later rows.",
    ],
    tags: ["dicts", "group by", "aggregation"],
  }),
  pyTask({
    id: "ai-py-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Top k most frequent",
    statement: [
      p(
        "Write `top_k(items, k)` that returns the `k` most common items as a list of `(item, count)` tuples, most common first. Ties are broken alphabetically (A before B).",
      ),
      p(
        "If there are fewer than `k` distinct items, return them all. `k` of 0 or less gives an empty list.",
      ),
    ],
    examples: [
      {
        input: 'top_k(["ml", "dl", "ml", "nlp", "dl", "ml"], 2)',
        output: "[('ml', 3), ('dl', 2)]",
      },
      {
        input: 'top_k(["b", "a"], 5)',
        output: "[('a', 1), ('b', 1)]",
        explanation: "A tie, so alphabetical.",
      },
    ],
    starter: `
def top_k(items, k):
    pass
`,
    visible: [
      [
        "The two most common",
        'expect_equal(top_k(["ml", "dl", "ml", "nlp", "dl", "ml"], 2), [("ml", 3), ("dl", 2)])',
      ],
      ["Ties go alphabetically", 'expect_equal(top_k(["b", "a"], 5), [("a", 1), ("b", 1)])'],
    ],
    hidden: [
      ["k of 0 gives nothing", "expect_equal(top_k(['a'], 0), [])"],
      ["Empty input gives nothing", "expect_equal(top_k([], 3), [])"],
      [
        "A tie at the cut is broken alphabetically",
        "expect_equal(top_k(['c', 'b', 'a', 'a'], 2), [('a', 2), ('b', 1)])",
      ],
      [
        "Counts are right",
        "expect_equal(top_k(['x'] * 4 + ['y'] * 4 + ['z'], 3), [('x', 4), ('y', 4), ('z', 1)])",
      ],
      ["Returns tuples", "check(all(isinstance(pair, tuple) for pair in top_k(['a', 'b'], 2)))"],
    ],
    hints: [
      "Count first (a dict or collections.Counter), then sort.",
      "Sort by a key that's a tuple: biggest count first, then the item.",
      "`sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:k]`; guard k <= 0.",
    ],
    solution: `
from collections import Counter


def top_k(items, k):
    if k <= 0:
        return []
    counts = Counter(items)
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:k]
`,
    mistakes: [
      "Using Counter.most_common, whose tie order is insertion order, not alphabetical.",
      "Sorting ascending by count.",
      "Returning lists instead of tuples.",
    ],
    tags: ["counting", "sorting"],
  }),
];
