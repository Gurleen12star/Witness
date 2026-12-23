import { problem } from "./kit.js";

/** One problem for each module that still had none, first half. Server only. */
export const bankSix = [
  problem(
    "dev_tools",
    "easy",
    "stale-cells",
    "Cells That Only Worked by Luck",
    "sets, notebooks",
    "A notebook is a list of cells, top to bottom. Each cell is a pair: the names it needs and the names it makes. Write `broken(cells)`: the positions of the cells that need a name no cell above them makes. Those cells ran only because someone clicked in another order.",
    "def broken(cells):",
    `
def broken(cells):
    known, out = set(), []
    for at, (needs, makes) in enumerate(cells):
        if not set(needs) <= known:
            out.append(at)
        known |= set(makes)
    return out
`,
    `
The second cell needs a later name :: broken([([], ["df"]), (["model"], []), (["df"], ["model"])]) => [1]
---
A name made in the same cell comes too late for it :: broken([(["x"], ["x"]), (["x"], [])]) => [0]
All in order :: broken([([], ["a"]), (["a"], ["b"]), (["a", "b"], [])]) => []
No cells :: broken([]) => []
`,
    [
      "Walk from the top and keep a set of the names made so far.",
      "A cell is broken if any name it needs isn't in the set.",
      "Add the cell's own names after you've judged it.",
    ],
    "Adding a cell's names before judging the cell, so it can feed itself.",
  ),
  problem(
    "dev_tools",
    "medium",
    "commits-behind",
    "What the Other Branch Has",
    "graphs, git",
    "`parents` maps each commit to the list of commits it was made from. Write `behind(parents, mine, theirs)`: the commits you can reach from `theirs` and can't reach from `mine`, sorted. It's what `git log mine..theirs` shows.",
    "def behind(parents, mine, theirs):",
    `
def behind(parents, mine, theirs):
    def reach(start):
        seen, stack = set(), [start]
        while stack:
            commit = stack.pop()
            if commit not in seen:
                seen.add(commit)
                stack.extend(parents.get(commit, []))
        return seen
    return sorted(reach(theirs) - reach(mine))
`,
    `
Two new commits :: behind({"b": ["a"], "c": ["b"], "x": ["a"]}, "x", "c") => ["b", "c"]
---
Up to date :: behind({"b": ["a"]}, "b", "a") => []
A merge brings both sides :: behind({"b": ["a"], "c": ["a"], "m": ["b", "c"]}, "b", "m") => ["c", "m"]
The same commit :: behind({}, "a", "a") => []
`,
    [
      "First write a helper: every commit reachable from one commit.",
      "A merge has two parents, so use a stack or a queue.",
      "The answer is one set minus the other.",
    ],
    "Following only the first parent, which loses one side of every merge.",
  ),
  problem(
    "dev_tools",
    "medium",
    "run-cases",
    "A Tiny Test Runner",
    "functions, exceptions",
    "Write `failures(fn, cases)`. Each case is `(arguments, expected)`, where `arguments` is a tuple. If `expected` is an exception class, the call should raise it. Return the positions of the cases that fail. A call that raises something unexpected is a failure too, and must not stop the run.",
    "def failures(fn, cases):",
    `
def failures(fn, cases):
    out = []
    for at, (args, expected) in enumerate(cases):
        wants_error = isinstance(expected, type) and issubclass(expected, Exception)
        try:
            answer = fn(*args)
            good = not wants_error and answer == expected
        except Exception as error:
            good = wants_error and isinstance(error, expected)
        if not good:
            out.append(at)
    return out
`,
    `
One wrong answer :: failures(lambda a, b: a + b, [((1, 2), 3), ((1, 1), 5)]) => [1]
---
An error we asked for :: failures(lambda a, b: a / b, [((1, 0), ZeroDivisionError), ((4, 2), 2)]) => []
An error we didn't ask for :: failures(lambda a: a["x"], [(({},), 1), (({"x": 1},), 1)]) => [0]
No error where one was due :: failures(lambda a: a, [((1,), ValueError)]) => [0]
`,
    [
      "Call with `fn(*args)` inside a `try`.",
      "Find out first whether the case waits for an exception.",
      "In the `except`, the case is good only if this is the exception it waited for.",
    ],
    "Counting a case that should raise as passed when nothing was raised.",
  ),
  problem(
    "dev_tools",
    "medium",
    "who-breaks",
    "Who Breaks If I Change This?",
    "graphs, reading code",
    "`calls` maps each function to the functions it calls. Write `affected(calls, changed)`: every function that calls `changed`, directly or through others, sorted. The changed function itself isn't in the list.",
    "def affected(calls, changed):",
    `
def affected(calls, changed):
    found, todo = set(), [changed]
    while todo:
        now = todo.pop()
        for name, used in calls.items():
            if now in used and name not in found:
                found.add(name)
                todo.append(name)
    return sorted(found - {changed})
`,
    `
Through another function :: affected({"main": ["report"], "report": ["clean"], "plot": []}, "clean") => ["main", "report"]
---
Nobody calls it :: affected({"main": ["report"]}, "main") => []
Two that call each other :: affected({"a": ["b"], "b": ["a"]}, "a") => ["b"]
`,
    [
      "You need the arrows the other way round: from a function to its callers.",
      "Each caller you find may have callers of its own.",
      "Remember whom you've seen, or two functions that call each other never end.",
    ],
    "Looking at direct callers only.",
  ),
  problem(
    "dev_tools",
    "medium",
    "match-route",
    "Which Address Is This?",
    "strings, web",
    'Write `match(route, path)`. A part of the route in braces takes any text: `match("/users/{id}", "/users/7")` gives `{"id": "7"}`. Return an empty dict if the route has no braces and fits, and `None` if it doesn\'t fit. A slash at the end makes no difference, and a braced part can\'t be empty.',
    "def match(route, path):",
    `
def match(route, path):
    want, got = route.strip("/").split("/"), path.strip("/").split("/")
    if len(want) != len(got):
        return None
    found = {}
    for a, b in zip(want, got):
        if a.startswith("{") and a.endswith("}"):
            if not b:
                return None
            found[a[1:-1]] = b
        elif a != b:
            return None
    return found
`,
    `
One name :: match("/users/{id}", "/users/7") => {"id": "7"}
---
Too long :: match("/users/{id}", "/users/7/posts") => None
Two names and a slash at the end :: match("/u/{a}/p/{b}", "/u/1/p/2/") => {"a": "1", "b": "2"}
No braces :: match("/health", "/health") => {}
Another word :: match("/health", "/help") => None
Nothing in the braced place :: match("/{id}", "/") => None
`,
    [
      "Split both by the slash and compare part by part.",
      "A different number of parts can never fit.",
      "An empty dict and `None` mean two different things here.",
    ],
    "Returning `None` for a route that fits and has no names.",
  ),
  problem(
    "stats_ml",
    "easy",
    "diff-in-diff",
    "The Change Beyond the Trend",
    "means, causes",
    "One city got free delivery, another didn't. Write `effect(city_before, city_after, other_before, other_after)`, each a list of daily orders: the change in the city's average, minus the change in the other's.",
    "def effect(city_before, city_after, other_before, other_after):",
    `
def effect(city_before, city_after, other_before, other_after):
    def mean(xs):
        return sum(xs) / len(xs)
    return (mean(city_after) - mean(city_before)) - (mean(other_after) - mean(other_before))
`,
    `
Both grew, one grew more :: effect([10, 12], [20, 22], [10], [14]) ~> 6
---
All of it was the trend :: effect([5, 5], [8, 8], [1], [4]) ~> 0
It did harm :: effect([10], [10], [10], [15]) ~> -5
`,
    [
      "Without the other city you'd call the season a success.",
      "Two changes: one for each city.",
      "Subtract the other city's change from yours.",
    ],
    "Comparing only the two averages after, and forgetting where each city began.",
  ),
  problem(
    "sql_ds",
    "medium",
    "rank-in-group",
    "RANK and DENSE_RANK by Hand",
    "window functions, sorting",
    "Write `ranks(rows)` for rows `(group, score)`: a list of `(group, score, rank, dense_rank)` in the order of the rows given. The highest score of a group is number 1. Equal scores share a number; after two firsts, `rank` goes on with 3 and `dense_rank` with 2.",
    "def ranks(rows):",
    `
def ranks(rows):
    groups = {}
    for group, score in rows:
        groups.setdefault(group, []).append(score)
    out = []
    for group, score in rows:
        higher = [s for s in groups[group] if s > score]
        out.append((group, score, len(higher) + 1, len(set(higher)) + 1))
    return out
`,
    `
A tie at the top :: ranks([("a", 9), ("a", 9), ("a", 5)]) => [("a", 9, 1, 1), ("a", 9, 1, 1), ("a", 5, 3, 2)]
---
Groups don't mix :: ranks([("a", 1), ("b", 7), ("a", 4)]) => [("a", 1, 2, 2), ("b", 7, 1, 1), ("a", 4, 1, 1)]
No rows :: ranks([]) => []
`,
    [
      "Collect the scores of each group first.",
      "The rank is 1 plus how many rows of the group are higher.",
      "The dense rank counts different higher scores, not rows.",
    ],
    "Numbering across all rows and not inside each group.",
  ),
  problem(
    "sql_ds",
    "medium",
    "weekly-return",
    "Do They Come Back?",
    "cohorts, sets",
    "Write `retention(visits, weeks)` for visits `(user, week)`. A user's week 0 is the first week they came. Return a list of `weeks` shares: the part of all users seen in their week 0, week 1 and so on, each rounded to 2 places. No visits gives an empty list.",
    "def retention(visits, weeks):",
    `
def retention(visits, weeks):
    seen = {}
    for user, week in visits:
        seen.setdefault(user, set()).add(week)
    if not seen:
        return []
    return [
        round(sum(min(w) + k in w for w in seen.values()) / len(seen), 2) for k in range(weeks)
    ]
`,
    `
One of two comes back :: retention([("a", 3), ("a", 4), ("b", 3)], 2) => [1.0, 0.5]
---
Each starts in a week of their own :: retention([("a", 1), ("a", 3), ("b", 5), ("b", 7)], 3) => [1.0, 0.0, 1.0]
Two visits in one week count once :: retention([("a", 1), ("a", 1)], 2) => [1.0, 0.0]
Nobody :: retention([], 3) => []
`,
    [
      "For each user, keep the set of weeks they came.",
      "Their week 0 is the smallest number in the set.",
      "For week k, count the users whose set holds their first week plus k.",
    ],
    "Counting from the first week of the calendar and not from each user's own first week.",
  ),
  problem(
    "sql_ds",
    "medium",
    "index-prefix",
    "How Much of the Index Helps?",
    "indexes, queries",
    "An index on several columns is sorted by the first, then the second, and so on. Write `used(index, equals, ranges)`: the columns of the index that a query can use. Go from the left: a column tested with `=` is used and we go on; a column tested with a range is used and we stop; any other column stops us at once.",
    "def used(index, equals, ranges):",
    `
def used(index, equals, ranges):
    out = []
    for column in index:
        if column in equals:
            out.append(column)
        elif column in ranges:
            out.append(column)
            break
        else:
            break
    return out
`,
    `
A range is the last one used :: used(["city", "day", "user"], ["city", "user"], ["day"]) => ["city", "day"]
---
The first column is missing :: used(["city", "day"], ["day"], []) => []
All equal :: used(["a", "b"], ["b", "a"], []) => ["a", "b"]
Only a range :: used(["a", "b"], ["b"], ["a"]) => ["a"]
`,
    [
      "Think of a phone book: sorted by last name, then first name.",
      "A first name alone doesn't help you find a page.",
      "Inside a range the next column isn't in order any more, so stop there.",
    ],
    "Using every column of the index that the query mentions, wherever it stands.",
  ),
  problem(
    "sql_ds",
    "medium",
    "true-back-then",
    "What Was True That Day?",
    "history, dates",
    "A table keeps each value with the days it was true: rows `(key, value, first_day, end_day)`. The row holds from `first_day` up to, and without, `end_day`; `None` means it still holds. Write `as_of(rows, key, day)`: the value on that day, or `None`.",
    "def as_of(rows, key, day):",
    `
def as_of(rows, key, day):
    for name, value, first, end in rows:
        if name == key and first <= day and (end is None or day < end):
            return value
    return None
`,
    `
The old price :: as_of([("tea", 10, 1, 5), ("tea", 12, 5, None)], "tea", 4) => 10
---
The day of the change has the new one :: as_of([("tea", 10, 1, 5), ("tea", 12, 5, None)], "tea", 5) => 12
Before it was sold :: as_of([("tea", 10, 1, 5)], "tea", 0) => None
A gap :: as_of([("tea", 10, 1, 3), ("tea", 12, 6, None)], "tea", 4) => None
Another key :: as_of([("tea", 10, 1, None)], "milk", 2) => None
`,
    [
      "Three conditions: the key, the start and the end.",
      "The first day counts and the end day doesn't.",
      "`None` as the end can't be compared with a number: ask for it first.",
    ],
    "Letting both the old and the new row hold on the day of the change.",
  ),
  problem(
    "data_viz",
    "easy",
    "tile-change",
    "The Arrow on a Number",
    "percentages, dashboards",
    'A dashboard shows a number with its change. Write `change(now, before, more_is_good)`: a pair of the change in percent, rounded to 1 place, and a word: `good`, `bad`, or `same` when the rounded change is 0. If `before` is 0 there\'s no percentage: return `(None, "new")`.',
    "def change(now, before, more_is_good):",
    `
def change(now, before, more_is_good):
    if before == 0:
        return (None, "new")
    percent = round((now - before) / before * 100, 1)
    if percent == 0:
        return (0.0, "same")
    return (percent, "good" if (percent > 0) == more_is_good else "bad")
`,
    `
More sales :: change(120, 100, True) => (20.0, "good")
---
More returns :: change(120, 100, False) => (20.0, "bad")
Fewer returns :: change(90, 100, False) => (-10.0, "good")
Hardly moved :: change(100.01, 100, True) => (0.0, "same")
From nothing :: change(5, 0, True) => (None, "new")
`,
    [
      "Up isn't always good: think of returns or waiting time.",
      "Deal with 0 before you divide.",
      "The word follows the rounded number, so the two never disagree.",
    ],
    "Colouring every rise green.",
  ),
  problem(
    "data_viz",
    "medium",
    "one-to-colour",
    "Which Bar Gets the Colour?",
    "median, storytelling",
    "A chart with one message colours one bar. Write `highlight(values)` for a dict of name to number: the name furthest from the median, or `None` if even that one is less than 20% of the median away. If two are equally far, take the first in the dict. The median of an even count is the mean of the middle two; it's never 0 here.",
    "def highlight(values):",
    `
def highlight(values):
    ordered = sorted(values.values())
    n = len(ordered)
    middle = (ordered[(n - 1) // 2] + ordered[n // 2]) / 2
    name = max(values, key=lambda key: abs(values[key] - middle))
    return name if abs(values[name] - middle) >= 0.2 * abs(middle) else None
`,
    `
One stands out :: highlight({"Pune": 10, "Delhi": 11, "Agra": 30}) => "Agra"
---
All about the same :: highlight({"a": 100, "b": 105, "c": 98}) => None
The low one can be the story :: highlight({"a": 50, "b": 52, "c": 5, "d": 51}) => "c"
Even count, equally far :: highlight({"a": 10, "b": 30}) => "a"
`,
    [
      "Use the median: the bar that stands out pulls the mean towards itself.",
      "Compare distances, so a very low bar counts as well.",
      "`max` with a key keeps the first of equals.",
    ],
    "Always colouring the highest bar.",
  ),
  problem(
    "data_viz",
    "medium",
    "thin-line",
    "A Million Points on 800 Pixels",
    "buckets, downsampling",
    "Write `thin(values, size)`: cut the list into pieces of `size` (the last may be shorter) and keep only the lowest and the highest value of each piece, in the order they came. A piece whose values are all equal, or with one value, keeps one. So no peak gets lost.",
    "def thin(values, size):",
    `
def thin(values, size):
    out = []
    for start in range(0, len(values), size):
        piece = values[start : start + size]
        low, high = piece.index(min(piece)), piece.index(max(piece))
        out.extend(piece[at] for at in sorted({low, high}))
    return out
`,
    `
The peak stays :: thin([1, 2, 99, 3, 4, 5, 6, 7], 4) => [1, 99, 4, 7]
---
The high one came first :: thin([9, 5, 1], 3) => [9, 1]
All equal :: thin([2, 2, 2, 2], 2) => [2, 2]
A short last piece :: thin([1, 2, 3], 2) => [1, 2, 3]
Nothing :: thin([], 5) => []
`,
    [
      "Work with the places of the lowest and highest value, not only the values.",
      "Sort the two places, so the line keeps its order.",
      "A set of the two places takes care of equal values.",
    ],
    "Taking the average of each piece, which flattens exactly the peaks people look for.",
  ),
  problem(
    "data_viz",
    "medium",
    "doubt-band",
    "A Line with Its Doubt",
    "mean, standard error",
    "The same training was run several times. Write `band(runs)` for a list of equally long lists: for each step, `(low, mean, high)`, where low and high are 2 standard errors away from the mean. The standard error is the sample standard deviation (divide by n − 1) over the root of n. Round all to 2 places. There are at least two runs.",
    "def band(runs):",
    `
def band(runs):
    out, n = [], len(runs)
    for step in zip(*runs):
        mean = sum(step) / n
        sd = (sum((x - mean) ** 2 for x in step) / (n - 1)) ** 0.5
        gap = 2 * sd / n ** 0.5
        out.append((round(mean - gap, 2), round(mean, 2), round(mean + gap, 2)))
    return out
`,
    `
Two runs :: band([[1, 5], [3, 5]]) => [(0.0, 2.0, 4.0), (5.0, 5.0, 5.0)]
---
Four runs are surer :: band([[1], [3], [1], [3]]) => [(0.85, 2.0, 3.15)]
No steps :: band([[], []]) => []
`,
    [
      "`zip(*runs)` gives you one step of all the runs at a time.",
      "Divide by n − 1 for the spread, then by the root of n.",
      "More runs make the band thinner, not the training steadier.",
    ],
    "Drawing the standard deviation and calling it the doubt about the mean.",
  ),
  problem(
    "data_viz",
    "easy",
    "lie-factor",
    "How Much Does the Chart Lie?",
    "bars, ratios",
    "Two bars show `a` and `b`, with `b` larger, and the axis begins at `start` and not at 0. Write `lie(a, b, start)`: how many times larger the growth looks than it is. That's the growth of the drawn heights over the growth of the numbers, where growth is `(b - a) / a`. Return `None` if the first bar would have no height.",
    "def lie(a, b, start):",
    `
def lie(a, b, start):
    if a <= start:
        return None
    seen = (b - a) / (a - start)
    real = (b - a) / a
    return seen / real
`,
    `
An honest axis :: lie(50, 60, 0) ~> 1
---
Cut at 45 :: lie(50, 60, 45) ~> 10
Cut at half :: lie(100, 110, 50) ~> 2
The first bar is gone :: lie(50, 60, 50) => None
`,
    [
      "The drawn height of a bar is its number minus the start of the axis.",
      "Work out the growth twice: as drawn, and as it is.",
      "The difference between the bars is the same in both.",
    ],
    "Comparing the two heights and forgetting that the numbers differ too.",
  ),
  problem(
    "ml",
    "hard",
    "bell-bayes",
    "Naive Bayes with Bell Curves",
    "probability, logs",
    "Write `classify(x, groups)`: `groups` maps a label to the numbers seen for it. For each label take the log of its share of all numbers plus the log of the normal density at `x`, with that label's mean and variance (divide by n, and add 1e-9). Return the label with the highest sum; if equal, the first.",
    "def classify(x, groups):",
    `
import math

def classify(x, groups):
    total = sum(len(v) for v in groups.values())
    best, best_score = None, -math.inf
    for label, values in groups.items():
        n = len(values)
        mean = sum(values) / n
        var = sum((v - mean) ** 2 for v in values) / n + 1e-9
        score = math.log(n / total) - 0.5 * math.log(2 * math.pi * var) - (x - mean) ** 2 / (2 * var)
        if score > best_score:
            best, best_score = label, score
    return best
`,
    `
Close to the tall ones :: classify(181, {"short": [150, 155, 160], "tall": [178, 182, 186]}) => "tall"
---
A wide group reaches further :: classify(20, {"narrow": [9, 10, 11], "wide": [0, 30, 60]}) => "wide"
The more common one wins in the middle :: classify(5, {"rare": [0, 2], "often": [8, 10, 8, 10, 8, 10]}) => "often"
Far away from both still gives an answer :: classify(1000, {"a": [0, 1], "b": [5, 9]}) => "b"
`,
    [
      "Work with logs: densities far away become 0 as plain numbers.",
      "The log of the density has two parts: one for the width, one for the distance.",
      "Don't forget the share of each label.",
    ],
    "Leaving out the width part, so a wide group and a narrow one look the same.",
  ),
  problem(
    "dl",
    "medium",
    "noise-left",
    "How Much Picture Is Left?",
    "diffusion, products",
    "Diffusion adds a little noise at each step: step `t` keeps the part `1 - beta` of the signal's strength. Write `noisy(x, betas, t, noise)`: the number `x` after steps 0 to `t` in one jump, `sqrt(keep) * x + sqrt(1 - keep) * noise`, where `keep` is the product of `1 - beta` over those steps.",
    "def noisy(x, betas, t, noise):",
    `
def noisy(x, betas, t, noise):
    keep = 1.0
    for beta in betas[: t + 1]:
        keep *= 1 - beta
    return keep ** 0.5 * x + (1 - keep) ** 0.5 * noise
`,
    `
One step :: noisy(2.0, [0.19, 0.5], 0, 0.0) ~> 1.8
---
Both steps :: noisy(1.0, [0.5, 0.5], 1, 0.0) ~> 0.5
Only noise is left :: noisy(5.0, [1.0], 0, 0.7) ~> 0.7
Signal and noise :: noisy(1.0, [0.36], 0, 1.0) ~> 1.4
`,
    [
      "You don't have to go step by step: the kept parts multiply.",
      "Step t is included, so take t + 1 betas.",
      "The two weights are roots whose squares add up to 1.",
    ],
    "Using the beta of step t alone and not the product of all steps before.",
  ),
  problem(
    "genai",
    "medium",
    "teach-answers",
    "Learn Only From the Answers",
    "fine-tuning, masks",
    "In fine-tuning, the model should learn the assistant's words and not the user's. Write `labels(tokens, start, end)`: a copy of the tokens in which everything is −100, apart from the tokens after each `start` up to and with the next `end`. The `end` is taught, so the model learns to stop; the `start` isn't.",
    "def labels(tokens, start, end):",
    `
def labels(tokens, start, end):
    out, teaching = [], False
    for token in tokens:
        out.append(token if teaching else -100)
        if token == start:
            teaching = True
        elif token == end:
            teaching = False
    return out
`,
    `
One answer :: labels([5, 1, 7, 8, 2], 1, 2) => [-100, -100, 7, 8, 2]
---
Two answers :: labels([1, 7, 2, 5, 2, 1, 9, 2], 1, 2) => [-100, 7, 2, -100, -100, -100, 9, 2]
Cut off in the middle :: labels([1, 7, 8], 1, 2) => [-100, 7, 8]
No answer :: labels([4, 5], 1, 2) => [-100, -100]
`,
    [
      "Keep one flag: are we inside an answer?",
      "Write the label first, then change the flag.",
      "That order leaves the start out and keeps the end in.",
    ],
    "Hiding the end token too: the model then never learns to stop.",
  ),
  problem(
    "genai",
    "medium",
    "picture-tokens",
    "What Does a Picture Cost?",
    "multimodal, arithmetic",
    "A model reads a picture in tiles. Write `tokens(width, height, longest, tile, base, each)`: if the longer side is over `longest`, scale both sides down so that it fits, rounding each down to whole pixels. Then count the tiles of `tile` × `tile` needed to cover it, and return `base + each * tiles`.",
    "def tokens(width, height, longest, tile, base, each):",
    `
def tokens(width, height, longest, tile, base, each):
    longer = max(width, height)
    if longer > longest:
        width, height = width * longest // longer, height * longest // longer
    across = (width + tile - 1) // tile
    down = (height + tile - 1) // tile
    return base + each * across * down
`,
    `
Two tiles wide, two high :: tokens(1024, 600, 2048, 512, 85, 170) => 765
---
Scaled down first :: tokens(4096, 2048, 2048, 512, 0, 1) => 8
A small one still needs a tile :: tokens(10, 10, 2048, 512, 85, 170) => 255
One pixel too many :: tokens(513, 512, 2048, 512, 0, 1) => 2
`,
    [
      "Scale only if it's too large; never scale up.",
      "Covering means rounding the number of tiles up.",
      "Rounding up with whole numbers: `(a + b - 1) // b`.",
    ],
    "Dividing the area by the area of a tile, which misses the half-used tiles at the edge.",
  ),
  problem(
    "genai",
    "medium",
    "preference-loss",
    "Which Answer Did People Prefer?",
    "alignment, sigmoid",
    "A reward model gives a score to the answer people liked and to the one they didn't. Write `loss(pairs)`: the mean of `-log(sigmoid(liked - other))` over all pairs. It must stay right for differences of 1000 and of −1000.",
    "def loss(pairs):",
    `
import math

def loss(pairs):
    total = 0.0
    for liked, other in pairs:
        gap = liked - other
        total += max(0.0, -gap) + math.log1p(math.exp(-abs(gap)))
    return total / len(pairs)
`,
    `
No opinion yet :: loss([(0, 0)]) ~> 0.693147
---
Right and sure :: loss([(1000, 0)]) ~> 0
Wrong and sure :: loss([(0, 1000)]) ~> 1000
Two pairs :: loss([(2, 0), (0, 2)]) ~> 1.126928
`,
    [
      "`-log(sigmoid(g))` is the same as `log(1 + e^-g)`.",
      "For a large negative gap, `e^-g` is too large for a number: take `-g` out first.",
      "`max(0, -g) + log1p(exp(-|g|))` works on both sides.",
    ],
    "Working out the sigmoid first: it becomes 0, and the log of 0 fails.",
  ),
  problem(
    "agents",
    "medium",
    "agent-rounds",
    "Who Can Work at the Same Time?",
    "graphs, planning",
    "Several agents share a job. `needs` maps each task to the tasks that must be done before it. Write `rounds(needs)`: a list of rounds, each a sorted list of the tasks whose needs are all done. Return `None` if some tasks wait for each other forever.",
    "def rounds(needs):",
    `
def rounds(needs):
    done, left, out = set(), dict(needs), []
    while left:
        ready = sorted(task for task, before in left.items() if set(before) <= done)
        if not ready:
            return None
        out.append(ready)
        done |= set(ready)
        for task in ready:
            del left[task]
    return out
`,
    `
Two readers, then a writer :: rounds({"write": ["web", "docs"], "web": [], "docs": []}) => [["docs", "web"], ["write"]]
---
One after another :: rounds({"a": [], "b": ["a"], "c": ["b"]}) => [["a"], ["b"], ["c"]]
They wait for each other :: rounds({"a": ["b"], "b": ["a"]}) => None
Nothing to do :: rounds({}) => []
`,
    [
      "Ask again and again: which tasks have all they need?",
      "All of those form one round, so mark them done together.",
      "If nobody is ready and tasks are left, they wait in a circle.",
    ],
    "Marking tasks done while you still collect the round, so later ones slip in too early.",
  ),
  problem(
    "agents",
    "easy",
    "apply-edit",
    "One Safe Edit",
    "strings, coding agents",
    'A coding agent changes a file by naming the old text and the new one. Write `apply_edit(text, old, new)`, which returns `(text, error)`. If `old` is there exactly once, return the changed text and `None`. Otherwise leave the text alone, with the error `"not found"` or, for several places, `"found 3 times"`. An empty `old` is `"not found"`.',
    "def apply_edit(text, old, new):",
    `
def apply_edit(text, old, new):
    times = text.count(old) if old else 0
    if times == 0:
        return (text, "not found")
    if times > 1:
        return (text, f"found {times} times")
    return (text.replace(old, new), None)
`,
    `
One place :: apply_edit("x = 1; y = 2", "y = 2", "y = 3") => ("x = 1; y = 3", None)
---
Two places :: apply_edit("a a", "a", "b") => ("a a", "found 2 times")
Not there :: apply_edit("a", "z", "b") => ("a", "not found")
Empty text to look for :: apply_edit("abc", "", "b") => ("abc", "not found")
Taking something out :: apply_edit("a, b", ", b", "") => ("a", None)
`,
    [
      "Count first, change after.",
      "`count` of an empty text isn't 0: look at that case yourself.",
      "A clear error lets the agent try again with more of the surrounding text.",
    ],
    "Changing the first of several places and saying nothing.",
  ),
  problem(
    "agents",
    "medium",
    "earn-trust",
    "How Much May It Do Alone?",
    "rules, launches",
    "An agent has one of three levels: `watch`, `suggest`, `act`. Write `next_level(level, results)` for its latest results, `True` for right. With at least 20 results and 95% or more right it goes up one level. With at least 5 results and less than 80% right it goes down one. Otherwise it stays. It can't leave the three levels.",
    "def next_level(level, results):",
    `
def next_level(level, results):
    levels = ["watch", "suggest", "act"]
    at, n = levels.index(level), len(results)
    right = sum(results)
    if n >= 20 and right >= 0.95 * n:
        at += 1
    elif n >= 5 and right < 0.8 * n:
        at -= 1
    return levels[max(0, min(at, 2))]
`,
    `
Good for long enough :: next_level("watch", [True] * 20) => "suggest"
---
Good, but too few :: next_level("watch", [True] * 19) => "watch"
Bad news needs less proof :: next_level("act", [True, True, True, False, False]) => "suggest"
Already at the top :: next_level("act", [True] * 30) => "act"
Already at the bottom :: next_level("watch", [False] * 9) => "watch"
Exactly 80% :: next_level("suggest", [True] * 4 + [False]) => "suggest"
`,
    [
      "Turn the level into a number and move it.",
      "Going down asks for less proof than going up.",
      "Keep the number between 0 and 2 at the end.",
    ],
    "Moving up on a perfect score of three results.",
  ),
  problem(
    "mlops",
    "medium",
    "answer-cache",
    "Answers You've Paid For",
    "caching, cost",
    "Write `paid(calls, keep)` for calls `(minute, question)` in order of time: how many go to the model. A question is answered from the cache if the same one was sent to the model at most `keep` minutes ago. Two questions are the same if they differ only in capital letters and in spaces. An answer from the cache doesn't make it fresher.",
    "def paid(calls, keep):",
    `
def paid(calls, keep):
    asked, count = {}, 0
    for minute, question in calls:
        key = " ".join(question.lower().split())
        if key not in asked or minute - asked[key] > keep:
            asked[key] = minute
            count += 1
    return count
`,
    `
The same question, typed differently :: paid([(0, "What is RAG?"), (5, " what  is rag?")], 10) => 1
---
Too old :: paid([(0, "a"), (11, "a")], 10) => 2
A hit doesn't make it fresher :: paid([(0, "a"), (8, "a"), (16, "a")], 10) => 2
Exactly at the limit :: paid([(0, "a"), (10, "a")], 10) => 1
None :: paid([], 10) => 0
`,
    [
      "Bring each question into one form before you compare.",
      "Remember the minute the model was asked, not the last time it was read.",
      "`split` without arguments takes care of all the spaces.",
    ],
    "Renewing the time at each hit, so an old answer lives forever.",
  ),
  problem(
    "mlops",
    "easy",
    "suspect-change",
    "What Changed Just Before?",
    "incidents, timelines",
    "An alarm rang. Write `suspect(events, alarm, window)` for events `(minute, kind, what)` in any order: the `what` of the latest event of kind `deploy`, `config` or `data` that came before the alarm or in the same minute, and at most `window` minutes earlier. `None` if there is none.",
    "def suspect(events, alarm, window):",
    `
def suspect(events, alarm, window):
    changes = [
        (minute, what)
        for minute, kind, what in events
        if kind in ("deploy", "config", "data") and alarm - window <= minute <= alarm
    ]
    return max(changes, key=lambda change: change[0])[1] if changes else None
`,
    `
The last change before it :: suspect([(10, "deploy", "v7"), (50, "config", "timeout 2s"), (70, "deploy", "v8")], 60, 60) => "timeout 2s"
---
A person isn't a change :: suspect([(55, "note", "lunch"), (40, "data", "new file")], 60, 30) => "new file"
Too long ago :: suspect([(1, "deploy", "v1")], 100, 30) => None
The same minute counts :: suspect([(60, "deploy", "v9")], 60, 5) => "v9"
`,
    [
      "First keep only the changes inside the window.",
      "What came after the alarm can't be its cause.",
      "Of those left, take the latest.",
    ],
    "Taking the last event in the list, although the list isn't in order.",
  ),
  problem(
    "time_series",
    "medium",
    "split-total",
    "From the Total to Each Shop",
    "shares, rounding",
    "The forecast for all shops together is `total` pieces. Write `split(total, history)`, where `history` maps a shop to its past sales: whole pieces for each shop by its share, which add up to exactly `total`. Round every share down, then give the pieces left over one by one to the shops with the largest remainder; if equal, by name.",
    "def split(total, history):",
    `
def split(total, history):
    everything = sum(history.values())
    out = {shop: total * sold // everything for shop, sold in history.items()}
    rest = {shop: total * sold % everything for shop, sold in history.items()}
    left = total - sum(out.values())
    for shop in sorted(history, key=lambda s: (-rest[s], s))[:left]:
        out[shop] += 1
    return out
`,
    `
It adds up :: split(10, {"a": 1, "b": 1, "c": 1}) => {"a": 4, "b": 3, "c": 3}
---
The largest remainder first :: split(10, {"a": 55, "b": 45}) => {"a": 6, "b": 4}
Clean shares :: split(100, {"x": 3, "y": 1}) => {"x": 75, "y": 25}
A shop that never sold :: split(5, {"a": 0, "b": 2}) => {"a": 0, "b": 5}
`,
    [
      "Plain rounding can give one piece too many or too few.",
      "Whole-number division gives the share, `%` gives the remainder.",
      "The pieces left over are always fewer than the shops.",
    ],
    "Rounding each shop alone, so that the shops no longer add up to the total.",
  ),
  problem(
    "time_series",
    "easy",
    "windows",
    "Windows to Learn From",
    "windows, leakage",
    "A network that forecasts learns from windows. Write `pairs(series, look, ahead)`: a list of `(inputs, target)`, where `inputs` are `look` values in a row and `target` is the value `ahead` steps after the last of them. Only complete pairs.",
    "def pairs(series, look, ahead):",
    `
def pairs(series, look, ahead):
    last = len(series) - look - ahead + 1
    return [(series[i : i + look], series[i + look + ahead - 1]) for i in range(max(0, last))]
`,
    `
One step ahead :: pairs([1, 2, 3, 4], 2, 1) => [([1, 2], 3), ([2, 3], 4)]
---
Two steps ahead :: pairs([1, 2, 3, 4], 2, 2) => [([1, 2], 4)]
Too short :: pairs([1, 2], 2, 1) => []
A look of one :: pairs([5, 6, 7], 1, 1) => [([5], 6), ([6], 7)]
`,
    [
      "The last input stands at `i + look - 1`.",
      "The target is `ahead` places after that.",
      "How far can `i` go before the target falls off the end?",
    ],
    "Being one place off, so that the target is already among the inputs.",
  ),
  problem(
    "recsys",
    "medium",
    "warm-or-cold",
    "Something for Everyone",
    "recommendations, cold start",
    "Write `recommend(history, similar, popular, k)`. `history` is what the person watched, newest last; `similar` maps an item to similar ones, best first; `popular` is a list for everybody. Go through the history from the newest and take its similar items, then fill up with popular ones, until there are `k`. Nothing they've seen, and nothing twice.",
    "def recommend(history, similar, popular, k):",
    `
def recommend(history, similar, popular, k):
    out, used = [], set(history)
    wanted = [item for seen in reversed(history) for item in similar.get(seen, [])]
    for item in wanted + list(popular):
        if len(out) == k:
            break
        if item not in used:
            used.add(item)
            out.append(item)
    return out
`,
    `
The newest counts first :: recommend(["a", "b"], {"a": ["x"], "b": ["y", "a"]}, ["p"], 3) => ["y", "x", "p"]
---
Somebody new :: recommend([], {"a": ["x"]}, ["p", "q", "r"], 2) => ["p", "q"]
Nothing twice :: recommend(["a"], {"a": ["p"]}, ["p", "q"], 5) => ["p", "q"]
Seen already :: recommend(["p"], {}, ["p", "q"], 2) => ["q"]
None wanted :: recommend(["a"], {"a": ["x"]}, [], 0) => []
`,
    [
      "Put all candidates in one line: similar ones first, popular ones after.",
      "One set holds what was seen and what's already chosen.",
      "With an empty history the same code gives the popular ones.",
    ],
    "Showing people what they've just watched.",
  ),
  problem(
    "rl",
    "medium",
    "dqn-target",
    "What Should the Network Aim For?",
    "Q-learning, batches",
    "Write `targets(batch, frozen, gamma)` for a deep Q-network. Each row of the batch is `(reward, next_state, done)`, and `frozen` maps a state to the list of values the frozen copy gives its actions. The target is the reward plus `gamma` times the best value of the next state; if the game is over, only the reward. Round to 3 places.",
    "def targets(batch, frozen, gamma):",
    `
def targets(batch, frozen, gamma):
    return [
        round(reward + (0 if done else gamma * max(frozen[state])), 3)
        for reward, state, done in batch
    ]
`,
    `
The best next action :: targets([(1, "s", False)], {"s": [2.0, 5.0]}, 0.9) => [5.5]
---
The game is over :: targets([(-1, "end", True)], {}, 0.9) => [-1]
All values negative :: targets([(0, "s", False)], {"s": [-4.0, -2.0]}, 0.5) => [-1.0]
`,
    [
      "The state after the end has no future: don't look it up.",
      "The frozen copy keeps the goal still while the network learns.",
      "`max` over the actions, also when all are negative.",
    ],
    "Adding a future after the last move, which teaches that losing isn't so bad.",
  ),
  problem(
    "rl",
    "medium",
    "group-advantage",
    "Better Than the Others?",
    "RL for LLMs, mean and spread",
    "A model writes several answers to each question, and each gets a reward. Write `advantages(groups)`: for each group, each reward minus the group's mean, over the group's standard deviation (divide by n). If all rewards in a group are equal, all are 0. Round to 2 places.",
    "def advantages(groups):",
    `
def advantages(groups):
    out = []
    for rewards in groups:
        mean = sum(rewards) / len(rewards)
        sd = (sum((r - mean) ** 2 for r in rewards) / len(rewards)) ** 0.5
        out.append([round((r - mean) / sd, 2) if sd > 1e-12 else 0.0 for r in rewards])
    return out
`,
    `
One right, one wrong :: advantages([[1, 0]]) => [[1.0, -1.0]]
---
All right teaches nothing :: advantages([[1, 1, 1]]) => [[0.0, 0.0, 0.0]]
A rare right answer counts more :: advantages([[1, 0, 0, 0]]) => [[1.73, -0.58, -0.58, -0.58]]
Each question alone :: advantages([[1, 0], [10, 8]]) => [[1.0, -1.0], [1.0, -1.0]]
`,
    [
      "Compare an answer only with answers to the same question.",
      "An easy question must not look like a success of the model.",
      "Look for a spread of 0 before you divide.",
    ],
    "Taking one mean over all questions, which rewards easy questions and not good answers.",
  ),
];
