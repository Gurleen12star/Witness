import { formula, list, p, pyTask, type Built } from "./kit.js";

/** Server only: Tasks 2 to 4 of the first modules in starts.ts. */

export const startBuilt: Built[] = [
  pyTask({
    id: "ai-tools-1-easy",
    moduleId: "ai-tools-1",
    difficulty: "easy",
    title: "Task 2: resolve a path",
    statement: [
      p(
        "Write `resolve(here, path)`: the absolute path that `path` means when you stand in `here` (always absolute). `..` goes up and stops at the top, `.` and double slashes do nothing, and there's no slash at the end, except for `/` itself. `~` alone or `~/…` means `/home/me`.",
      ),
    ],
    examples: [
      { input: 'resolve("/home/me/app", "../data/./x.csv")', output: '"/home/me/data/x.csv"' },
    ],
    starter: `
def resolve(here, path):
    return here
`,
    visible: [
      [
        "Up and down",
        `expect_equal(resolve("/home/me/app", "../data/./x.csv"), "/home/me/data/x.csv")`,
      ],
      [
        "Absolute paths ignore where you are",
        `expect_equal(resolve("/home/me", "/etc/hosts"), "/etc/hosts")`,
      ],
    ],
    hidden: [
      [
        "The top has no way up",
        `expect_equal((resolve("/", "../../a"), resolve("/a", "..")), ("/a", "/"))`,
      ],
      [
        "Home",
        `expect_equal((resolve("/tmp", "~"), resolve("/tmp", "~/x"), resolve("/tmp", "~x")), ("/home/me", "/home/me/x", "/tmp/~x"))`,
      ],
      [
        "Slashes too many, and an empty path",
        `expect_equal((resolve("/a", "b//c/"), resolve("/a/b", ""), resolve("/", "")), ("/a/b/c", "/a/b", "/"))`,
      ],
      ["Three dots are a name", `expect_equal(resolve("/a", "..."), "/a/...")`],
    ],
    hints: [
      "Choose the start: nothing for `/…`, home for `~`, otherwise `here`.",
      "Split at `/` and walk through the parts with a list.",
      "`if parts: parts.pop()` for `..`, so the top stays the top.",
    ],
    solution: `
HOME = "/home/me"


def resolve(here, path):
    if path == "~" or path.startswith("~/"):
        path = HOME + path[1:]
    whole = path if path.startswith("/") else here + "/" + path
    parts = []
    for part in whole.split("/"):
        if part == "..":
            if parts:
                parts.pop()
        elif part not in ("", "."):
            parts.append(part)
    return "/" + "/".join(parts)
`,
    mistakes: ["Popping from an empty list at the top.", "Treating `~x` as home."],
    tags: ["paths", "strings"],
  }),
  pyTask({
    id: "ai-tools-1-medium",
    moduleId: "ai-tools-1",
    difficulty: "medium",
    title: "Task 3: pipes",
    statement: [
      p(
        "Write `pipe(command, text)`: run commands joined by `|` on a text, as a terminal would, and return the text that comes out (lines joined by a newline, none at the end). Support:",
      ),
      list([
        "`grep WORD` and `grep -v WORD` (lines with / without it), and `grep -i WORD` (capitals don't matter)",
        "`head -N`, `tail -N`, `sort`, `sort -r`, `uniq` (only neighbours!), `wc -l`",
      ]),
      p(
        "An unknown command raises `ValueError` with its name. Words may be in double quotes and contain spaces or `|`.",
      ),
    ],
    starter: `
def pipe(command, text):
    return text
`,
    visible: [
      ["Two joined", `expect_equal(pipe("grep ERROR | wc -l", "ok\\nERROR a\\nERROR b"), "2")`],
      ["uniq only looks at neighbours", `expect_equal(pipe("uniq", "a\\na\\nb\\na"), "a\\nb\\na")`],
    ],
    hidden: [
      [
        "Flags of grep",
        `t = "Red\\nblue\\nred"; expect_equal((pipe("grep -v red", t), pipe("grep -i RED", t)), ("Red\\nblue", "Red\\nred"))`,
      ],
      [
        "Quotes keep spaces and pipes",
        `expect_equal(pipe('grep "a | b" | head -1', "x\\na | b\\na | b c"), "a | b")`,
      ],
      [
        "Heads and tails",
        `t = "1\\n2\\n3"; expect_equal((pipe("tail -2", t), pipe("head -9", t), pipe("sort -r | head -1", t), pipe("head -0", t), pipe("tail -0", t)), ("2\\n3", t, "3", "", ""))`,
      ],
      ["Nothing in", `expect_equal((pipe("wc -l", ""), pipe("grep x | wc -l", "a")), ("0", "0"))`],
      [
        "Unknown commands",
        `
try:
    pipe("sort | fly", "a"); check(False, "should raise ValueError")
except ValueError as error:
    check("fly" in str(error), "name the command")
`,
      ],
    ],
    hints: [
      '`shlex.split` understands quotes. Its `shlex.shlex(command, posix=True, punctuation_chars="|")` also cuts at pipes outside of quotes.',
      "Work with a list of lines. An empty text is an empty list.",
      "`lines[-0:]` is the whole list: treat 0 apart.",
    ],
    solution: `
import shlex


def _stages(command):
    lexer = shlex.shlex(command, posix=True, punctuation_chars="|")
    lexer.whitespace_split = True
    stages, quoted = [[]], command
    word, inside, started = "", False, False
    for sign in quoted + " ":
        if sign == '"':
            inside, started = not inside, True
        elif not inside and sign in " |":
            if started:
                stages[-1].append(word)
            word, started = "", False
            if sign == "|":
                stages.append([])
        else:
            word, started = word + sign, True
    return stages


def _run(words, lines):
    name, rest = (words[0] if words else ""), words[1:]
    if name == "grep":
        flag = rest[0] if len(rest) > 1 else ""
        word = rest[-1]
        fold = str.lower if flag == "-i" else str
        return [line for line in lines if (fold(word) in fold(line)) != (flag == "-v")]
    if name in ("head", "tail"):
        n = int(rest[0][1:]) if rest else 10
        return lines[:n] if name == "head" else lines[max(0, len(lines) - n) :]
    if name == "sort":
        return sorted(lines, reverse="-r" in rest)
    if name == "uniq":
        return [line for i, line in enumerate(lines) if i == 0 or line != lines[i - 1]]
    if name == "wc":
        return [str(len(lines))]
    raise ValueError(f"unknown command: {name}")


def pipe(command, text):
    lines = text.split("\\n") if text else []
    for words in _stages(command):
        lines = _run(words, lines)
    return "\\n".join(lines)
`,
    mistakes: [
      '`command.split("|")` cuts inside quotes.',
      '`"".split("\\n")` gives one empty line, not none.',
    ],
    tags: ["shell", "parsing"],
  }),
  pyTask({
    id: "ai-tools-1-hard",
    moduleId: "ai-tools-1",
    difficulty: "hard",
    title: "Task 4: a file system in memory",
    statement: [
      p(
        "Write a class `Files` with `mkdir(path)` (also makes the folders above), `write(path, text)`, `read(path)`, `ls(path)` (sorted names; for a file its own name), `mv(a, b)`, `rm(path, all=False)` and `du(path)` (the total length of all texts below).",
      ),
      list([
        "All paths are absolute. `write` needs an existing folder, and replaces a file.",
        "`mv` into an existing folder puts it **inside**. A folder can't be moved into itself.",
        "`rm` refuses a folder with something in it unless `all=True`, and always refuses `/`.",
        "Whatever isn't possible raises `OSError`, and nothing has changed.",
      ]),
    ],
    starter: `
class Files:
    def mkdir(self, path): ...

    def write(self, path, text): ...

    def read(self, path): ...

    def ls(self, path): ...

    def mv(self, a, b): ...

    def rm(self, path, all=False): ...

    def du(self, path): ...
`,
    visible: [
      [
        "Write, read, list",
        `
f = Files(); f.mkdir("/a/b"); f.write("/a/x.txt", "hello")
expect_equal((f.ls("/a"), f.read("/a/x.txt"), f.ls("/a/x.txt"), f.ls("/"), f.du("/")), (["b", "x.txt"], "hello", ["x.txt"], ["a"], 5))
`,
      ],
      [
        "Move into a folder, and rename",
        `
f = Files(); f.mkdir("/a/b"); f.write("/x", "1"); f.mv("/x", "/a"); f.mv("/a/x", "/a/b/y")
expect_equal((f.ls("/"), f.ls("/a"), f.read("/a/b/y")), (["a"], ["b"], "1"))
`,
      ],
    ],
    hidden: [
      [
        "What isn't possible raises OSError",
        `
f = Files(); f.mkdir("/a/b"); f.write("/a/x", "1")
for name, args in (("write", ("/no/x", "1")), ("read", ("/a",)), ("read", ("/zz",)), ("ls", ("/zz",)), ("write", ("/a", "1")), ("mkdir", ("/a/x/c",)), ("mv", ("/a", "/a/b")), ("mv", ("/zz", "/q")), ("mv", ("/a/x", "/no/x")), ("rm", ("/a",)), ("rm", ("/zz",)), ("rm", ("/", True))):
    try:
        getattr(f, name)(*args); check(False, f"{name}{args} should raise OSError")
    except OSError:
        pass
expect_equal((f.ls("/"), f.ls("/a"), f.read("/a/x")), (["a"], ["b", "x"], "1"))
`,
      ],
      [
        "mkdir twice is fine",
        `f = Files(); f.mkdir("/a"); f.write("/a/x", "1"); f.mkdir("/a"); expect_equal(f.ls("/a"), ["x"])`,
      ],
      [
        "Remove",
        `f = Files(); f.mkdir("/a/b/c"); f.rm("/a/b/c"); f.rm("/a", all=True); expect_equal(f.ls("/"), [])`,
      ],
      [
        "Move a whole folder, replace a file",
        `
f = Files(); f.mkdir("/a/b"); f.write("/a/b/x", "123"); f.write("/y", "9"); f.write("/z", "77"); f.mv("/a", "/q"); f.mv("/y", "/z")
expect_equal((f.ls("/"), f.read("/q/b/x"), f.du("/q"), f.read("/z")), (["q", "z"], "123", 3, "9"))
`,
      ],
      [
        "A similar name isn't inside",
        `f = Files(); f.mkdir("/a"); f.mkdir("/ab"); f.mv("/a", "/ab"); expect_equal(f.ls("/ab"), ["a"])`,
      ],
      [
        "Not a folder over a file",
        `
f = Files(); f.mkdir("/a"); f.write("/x", "1")
try:
    f.mv("/a", "/x"); check(False, "should raise OSError")
except OSError:
    expect_equal(f.ls("/"), ["a", "x"])
`,
      ],
    ],
    hints: [
      "A folder is a dictionary, a file a string: `isinstance(node, dict)`.",
      "Write one helper that finds the folder above and the last name. All others use it.",
      "Check everything first, then change. For “into itself”, compare lists of parts, not texts: `/ab` isn't inside `/a`.",
    ],
    solution: `
class Files:
    def __init__(self):
        self.root = {}

    @staticmethod
    def _parts(path):
        return [part for part in path.split("/") if part]

    def _find(self, parts):
        node = self.root
        for part in parts:
            if not isinstance(node, dict) or part not in node:
                raise OSError("no such file or folder: /" + "/".join(parts))
            node = node[part]
        return node

    def _above(self, path):
        parts = self._parts(path)
        if not parts:
            raise OSError("not possible for /")
        folder = self._find(parts[:-1])
        if not isinstance(folder, dict):
            raise OSError(f"not inside a folder: {path}")
        return folder, parts[-1]

    def mkdir(self, path):
        node, missing = self.root, self._parts(path)
        while missing and isinstance(node, dict) and missing[0] in node:
            node, missing = node[missing[0]], missing[1:]
        if not isinstance(node, dict):
            raise OSError(f"a file is in the way: {path}")
        for part in missing:
            node = node.setdefault(part, {})

    def write(self, path, text):
        folder, name = self._above(path)
        if isinstance(folder.get(name), dict):
            raise OSError(f"is a folder: {path}")
        folder[name] = text

    def read(self, path):
        node = self._find(self._parts(path))
        if isinstance(node, dict):
            raise OSError(f"is a folder: {path}")
        return node

    def ls(self, path):
        parts = self._parts(path)
        node = self._find(parts)
        return sorted(node) if isinstance(node, dict) else [parts[-1]]

    def mv(self, a, b):
        source, name = self._above(a)
        if name not in source:
            raise OSError(f"no such file or folder: {a}")
        node, start, goal = source[name], self._parts(a), self._parts(b)
        if isinstance(node, dict) and goal[: len(start)] == start:
            raise OSError("a folder can't be moved into itself")
        try:
            there = self._find(goal)
        except OSError:
            there = None
        folder, new = (there, name) if isinstance(there, dict) else self._above(b)
        if new in folder and isinstance(folder[new], dict) != isinstance(node, dict):
            raise OSError(f"can't replace {b}")
        if isinstance(node, dict) and folder.get(new):
            raise OSError(f"not empty: {b}")
        if folder is source and new == name:
            return
        del source[name]
        folder[new] = node

    def rm(self, path, all=False):
        folder, name = self._above(path)
        if name not in folder:
            raise OSError(f"no such file or folder: {path}")
        if isinstance(folder[name], dict) and folder[name] and not all:
            raise OSError(f"not empty: {path}")
        del folder[name]

    def du(self, path):
        def size(node):
            return sum(map(size, node.values())) if isinstance(node, dict) else len(node)

        return size(self._find(self._parts(path)))
`,
    mistakes: [
      "`b.startswith(a)` says that /ab is inside /a.",
      "Deleting the source before knowing that the goal is possible.",
    ],
    tags: ["trees", "machine coding"],
  }),

  pyTask({
    id: "ai-ts-1-easy",
    moduleId: "ai-ts-1",
    difficulty: "easy",
    title: "Task 2: fill the gaps in time",
    statement: [
      p(
        'Write `every_day(sales)`: `sales` is a dictionary from dates (`"2026-08-14"`) to numbers, with days missing. Return a list of `(date, value)` for every day from the first to the last, in order, with `None` where nothing was recorded. An empty dictionary gives an empty list.',
      ),
    ],
    examples: [
      {
        input: 'every_day({"2026-02-27": 5, "2026-03-01": 7})',
        output: "[('2026-02-27', 5), ('2026-02-28', None), ('2026-03-01', 7)]",
      },
    ],
    starter: `
def every_day(sales):
    return []
`,
    visible: [
      [
        "Over the end of February",
        `expect_equal(every_day({"2026-02-27": 5, "2026-03-01": 7}), [("2026-02-27", 5), ("2026-02-28", None), ("2026-03-01", 7)])`,
      ],
    ],
    hidden: [
      ["A leap year", `expect_equal(len(every_day({"2028-02-28": 1, "2028-03-01": 1})), 3)`],
      [
        "Any order, and 0 isn't missing",
        `expect_equal(every_day({"2026-01-02": 0, "2026-01-01": 3}), [("2026-01-01", 3), ("2026-01-02", 0)])`,
      ],
      [
        "None and one day",
        `expect_equal((every_day({}), every_day({"2026-01-31": 4})), ([], [("2026-01-31", 4)]))`,
      ],
      [
        "A whole year",
        `out = every_day({"2026-01-01": 1, "2026-12-31": 2}); expect_equal((len(out), out[180][0]), (365, "2026-06-30"))`,
      ],
    ],
    hints: [
      "`datetime.date.fromisoformat(text)` makes a real date.",
      "Add `datetime.timedelta(days=1)` until you're past the last day.",
      "`sales.get(text)` gives None for missing days.",
    ],
    solution: `
import datetime


def every_day(sales):
    if not sales:
        return []
    day, last = (datetime.date.fromisoformat(pick(sales)) for pick in (min, max))
    out = []
    while day <= last:
        out.append((day.isoformat(), sales.get(day.isoformat())))
        day += datetime.timedelta(days=1)
    return out
`,
    mistakes: [
      "Counting days of a month by hand.",
      "`sales.get(day) or None` turns 0 into missing.",
    ],
    tags: ["dates"],
  }),
  pyTask({
    id: "ai-ts-1-medium",
    moduleId: "ai-ts-1",
    difficulty: "medium",
    title: "Task 3: trend, season, rest",
    statement: [
      p(
        "Write `decompose(values, length)` that returns `(trend, season, rest)` as NumPy arrays, all as long as `values`.",
      ),
      list([
        "Trend: the centred moving average over one season, `nan` where the window doesn't fit. For an **even** length, average two windows: use length + 1 values, and the two outer ones count half.",
        "Season: for each place in the season, the average of value − trend, shifted so that one season adds up to 0. Repeated over the whole series.",
        "Rest: what remains.",
      ]),
      p("Fewer than two whole seasons raise `ValueError`."),
    ],
    starter: `
import numpy as np


def decompose(values, length):
    values = np.asarray(values, float)
    return values, values * 0, values * 0
`,
    visible: [
      [
        "A clean week comes back exactly",
        `
t = np.arange(35); s = np.array([14, 6, 4, 5, 9, -16, -22.0])
trend, season, rest = decompose(10 + 2 * t + s[t % 7], 7)
expect_close(season[:7], s); expect_close(trend[3:-3], (10 + 2 * t)[3:-3]); expect_close(rest[3:-3], np.zeros(29))
`,
      ],
    ],
    hidden: [
      [
        "Even lengths, such as quarters",
        `
t = np.arange(24); s = np.array([3, -1, -5, 3.0])
trend, season, rest = decompose(5 + 0.5 * t + s[t % 4], 4)
expect_close(season[:4], s); expect_equal(int(np.isnan(trend).sum()), 4); expect_close(trend[2:-2], (5 + 0.5 * t)[2:-2])
`,
      ],
      [
        "Season adds up to 0 with noise",
        `
rng = np.random.default_rng(1); trend, season, rest = decompose(rng.normal(50, 5, 60), 7)
expect_close(season[:7].sum(), 0); expect_close(season[:7], season[7:14])
`,
      ],
      [
        "The parts add up to the whole",
        `
rng = np.random.default_rng(2); v = rng.normal(0, 1, 40); a, b, c = decompose(v, 5); ok = ~np.isnan(a)
expect_close((a + b + c)[ok], v[ok]); expect_equal(int((~ok).sum()), 4)
`,
      ],
      [
        "Too short",
        `
try:
    decompose([1, 2, 3], 2); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
      [
        "The input isn't changed",
        `v = np.arange(20.0); decompose(v, 4); expect_close(v, np.arange(20.0))`,
      ],
    ],
    hints: [
      "Weights: `np.ones(length)` for odd lengths; for even ones length + 1 values with 0.5 at both ends. Divide by length.",
      '`np.convolve(values, weights, "valid")` gives the trend without its ends.',
      "`np.nanmean(rest[place::length])` for each place, then subtract the average of all places.",
    ],
    solution: `
import numpy as np


def decompose(values, length):
    values = np.asarray(values, float)
    if len(values) < 2 * length:
        raise ValueError("needs at least two whole seasons")
    weights = np.ones(length + (length % 2 == 0))
    if length % 2 == 0:
        weights[[0, -1]] = 0.5
    half = len(weights) // 2
    trend = np.full(len(values), np.nan)
    trend[half : len(values) - half] = np.convolve(values, weights / length, "valid")
    left = values - trend
    one = np.array([np.nanmean(left[place::length]) for place in range(length)])
    season = (one - one.mean())[np.arange(len(values)) % length]
    return trend, season, left - season
`,
    mistakes: [
      "A window of even length that isn't centred: the trend is half a step late.",
      "Forgetting to shift the season to a sum of 0.",
    ],
    tags: ["decomposition", "numpy"],
  }),
  pyTask({
    id: "ai-ts-1-hard",
    moduleId: "ai-ts-1",
    difficulty: "hard",
    title: "Task 4: find the season, then the strange days",
    statement: [
      p(
        "Write `season_length(values, longest)`: remove a straight-line trend, then return the shift from 2 to `longest` at which the series is most like itself (the highest autocorrelation). Return `None` if the highest is below 0.3. If a multiple of a shift is nearly as good (within 0.05), take the shorter one.",
      ),
      formula("r(k) = Σ (xₜ − m)(xₜ₊ₖ − m) ÷ Σ (xₜ − m)²"),
      p(
        "Then `strange_days(values, length, limit=4.0)`: compare each day with the **median** of all days at the same place in the season, after removing the line. A day is strange if its difference is more than `limit` × 1.4826 × the median of all absolute differences. Return their positions. If that median is 0, every day with a difference is strange.",
      ),
    ],
    starter: `
import numpy as np


def season_length(values, longest):
    return None


def strange_days(values, length, limit=4.0):
    return []
`,
    visible: [
      [
        "A week in noise",
        `
rng = np.random.default_rng(0); t = np.arange(140); s = np.array([14, 6, 4, 5, 9, -16, -22.0])
expect_equal(season_length(200 + t + s[t % 7] + rng.normal(0, 3, 140), 30), 7)
`,
      ],
      [
        "One festival",
        `
rng = np.random.default_rng(0); t = np.arange(140); s = np.array([14, 6, 4, 5, 9, -16, -22.0])
v = 200 + t + s[t % 7] + rng.normal(0, 3, 140); v[60] += 60
expect_equal(list(map(int, strange_days(v, 7, 6))), [60])
`,
      ],
    ],
    hidden: [
      [
        "No season in pure noise",
        `expect_equal(season_length(np.random.default_rng(3).normal(0, 1, 300), 40), None)`,
      ],
      [
        "A trend alone isn't a season",
        `expect_equal(season_length(np.arange(100) * 3.0 + np.random.default_rng(1).normal(0, 1, 100), 20), None)`,
      ],
      [
        "The shorter of 12 and 24",
        `
t = np.arange(240); v = 10 * np.sin(2 * np.pi * t / 12) + np.random.default_rng(5).normal(0, 1, 240)
expect_equal(season_length(v, 36), 12)
`,
      ],
      [
        "Strange low days, and two at once",
        `
rng = np.random.default_rng(8); t = np.arange(120); v = 50 + 5 * (t % 4) + rng.normal(0, 1, 120); v[10] -= 30; v[77] += 25
expect_equal(list(map(int, strange_days(v, 4, 7))), [10, 77])
`,
      ],
      [
        "Perfectly regular, and one odd day",
        `
v = np.tile([1.0, 5, 9], 20); expect_equal(list(strange_days(v - 0, 3)), [])
`,
      ],
      [
        "A flat series",
        `expect_equal((season_length(np.ones(50), 10), list(strange_days(np.ones(50), 7))), (None, []))`,
      ],
    ],
    hints: [
      "`np.polyfit(t, values, 1)` gives the line. Subtract `np.polyval(…)`.",
      "Compute r for each shift with `np.sum(x[k:] * x[:-k]) / np.sum(x * x)`. Go through the shifts in order and take the first that's within 0.05 of the best and at least as high as its neighbours.",
      "Floating point leaves tiny differences on a perfect series: count anything below 1e-9 as 0.",
    ],
    solution: `
import numpy as np


def _flat(values):
    values = np.asarray(values, float)
    t = np.arange(len(values))
    left = values - np.polyval(np.polyfit(t, values, 1), t)
    left[np.abs(left) < 1e-9] = 0
    return left


def season_length(values, longest):
    x = _flat(values)
    x = x - x.mean()
    power = float(np.sum(x * x))
    if power < 1e-12:
        return None
    r = {k: float(np.sum(x[k:] * x[:-k])) / power for k in range(1, min(longest, len(x) - 1) + 1)}
    best = max((r[k] for k in r if k >= 2), default=0.0)
    if best < 0.3:
        return None
    # A slow wave is also like itself one step later, so the shift must be a peak. The sum has
    # fewer terms for longer shifts, which is why a multiple is only nearly as good.
    peaks = [k for k in r if k >= 2 and r[k] >= r[k - 1] and r[k] >= r.get(k + 1, -1)]
    near = [k for k in peaks if r[k] >= max(r[j] for j in peaks) - 0.05]
    return min(near) if near and r[min(near)] >= 0.3 else None


def strange_days(values, length, limit=4.0):
    x = _flat(values)
    usual = np.array([np.median(x[place::length]) for place in range(min(length, len(x)))])
    apart = np.abs(x - usual[np.arange(len(x)) % length])
    apart[apart < 1e-9] = 0
    spread = float(np.median(apart))
    return [int(i) for i in np.flatnonzero(apart > limit * 1.4826 * spread)]
`,
    mistakes: [
      "Using the mean and the standard deviation: the strange day itself makes them large and hides behind them.",
      "Taking 24 where 12 is the real season.",
    ],
    tags: ["autocorrelation", "anomalies"],
  }),

  pyTask({
    id: "ai-rec-1-easy",
    moduleId: "ai-rec-1",
    difficulty: "easy",
    title: "Task 2: fair popularity",
    statement: [
      p(
        "One course has a single 5-star rating, another has 200 ratings with an average of 4.6. Plain averages put the first one on top. Write `top(ratings, n, trust=5)`: `ratings` is a dictionary from item to its list of ratings. Rank by",
      ),
      formula(
        "score = (sum of its ratings + trust × average of all ratings) ÷ (number of its ratings + trust)",
      ),
      p(
        "Return the best `n` names; ties go in alphabetical order. Items without ratings count too. Without any rating at all, return names in alphabetical order.",
      ),
    ],
    starter: `
def top(ratings, n, trust=5):
    return []
`,
    visible: [
      [
        "One rating doesn't win",
        `expect_equal(top({"lucky": [5], "loved": [5, 5, 4, 5, 4, 5, 5, 4], "poor": [2, 1, 2]}, 2), ["loved", "lucky"])`,
      ],
    ],
    hidden: [
      [
        "No trust needed: the plain average",
        `expect_equal(top({"a": [5], "b": [4, 5]}, 2, trust=0.000001), ["a", "b"])`,
      ],
      [
        "A new item stands in the middle",
        `expect_equal(top({"good": [5, 5, 5], "new": [], "bad": [1, 1, 1]}, 3), ["good", "new", "bad"])`,
      ],
      [
        "Ties and nothing at all",
        `expect_equal((top({"b": [3], "a": [3]}, 5), top({"b": [], "a": []}, 1), top({}, 3)), (["a", "b"], ["a"], []))`,
      ],
      [
        "All ratings count for the average, not the averages of items",
        `expect_equal(top({"a": [1] * 20, "b": [5], "c": []}, 3), ["b", "c", "a"])`,
      ],
    ],
    hints: [
      "Put all ratings into one list for the overall average.",
      "Take care of an empty list before you divide.",
      "`sorted(ratings, key=lambda item: (-score(item), item))`.",
    ],
    solution: `
def top(ratings, n, trust=5):
    every = [rating for one in ratings.values() for rating in one]
    middle = sum(every) / len(every) if every else 0.0

    def score(item):
        return (sum(ratings[item]) + trust * middle) / (len(ratings[item]) + trust)

    return sorted(ratings, key=lambda item: (-round(score(item), 12), item))[:n]
`,
    mistakes: [
      "Averaging the averages of the items.",
      "Leaving out new items: then nobody will ever see them.",
    ],
    tags: ["ranking", "shrinkage"],
  }),
  pyTask({
    id: "ai-rec-1-medium",
    moduleId: "ai-rec-1",
    difficulty: "medium",
    title: "Task 3: from events to preferences",
    statement: [
      p(
        "An app records events `(user, item, kind, day)` with kinds `shown`, `click`, `finish` and `dislike`. Write `preferences(events, today, half_life=30)` that returns `{(user, item): score}`:",
      ),
      list([
        "`click` is worth 1, `finish` 3, `dislike` −4, `shown` nothing.",
        "An event counts half after `half_life` days: weight 0.5 ** (age ÷ half_life).",
        "Several events of the same kind on the same day count once.",
        "Shown at least 3 times (on any days) and never anything else: score −0.5. Shown less often: leave the pair out.",
        "Events after today are ignored.",
      ]),
      p(
        "Then `click_rate(events, item)`: the share of **users** who saw it and clicked at least once, or `None` if nobody saw it. A click without `shown` counts as seen.",
      ),
    ],
    starter: `
def preferences(events, today, half_life=30):
    return {}


def click_rate(events, item):
    return None
`,
    visible: [
      [
        "Old love counts less",
        `
got = preferences([("a", "x", "finish", 70), ("a", "x", "click", 100)], 100)
expect_close(got["a", "x"], 1 + 3 * 0.5)
`,
      ],
      [
        "Click rate",
        `expect_close(click_rate([("a", "x", "shown", 1), ("b", "x", "shown", 1), ("a", "x", "click", 1), ("a", "x", "click", 2)], "x"), 0.5)`,
      ],
    ],
    hidden: [
      [
        "Ignored three times is a weak no",
        `
e = [("a", "x", "shown", d) for d in (1, 2, 3)] + [("b", "x", "shown", 1)]
expect_equal(preferences(e, 5), {("a", "x"): -0.5})
`,
      ],
      [
        "Double clicks count once a day",
        `expect_close(preferences([("a", "x", "click", 9)] * 5 + [("a", "x", "click", 10)], 10, 10**9)["a", "x"], 2)`,
      ],
      [
        "Dislike outweighs a finish of the same day",
        `expect_close(preferences([("a", "x", "finish", 5), ("a", "x", "dislike", 5)], 5)["a", "x"], -1)`,
      ],
      [
        "The future is ignored",
        `expect_equal(preferences([("a", "x", "click", 11)] + [("a", "y", "shown", d) for d in (9, 10, 11)], 10), {})`,
      ],
      [
        "Three shows on one day count as three",
        `expect_equal(preferences([("a", "x", "shown", 1)] * 3, 1), {("a", "x"): -0.5})`,
      ],
      [
        "Clicks without shown, and never seen",
        `expect_equal((click_rate([("a", "x", "click", 1)], "x"), click_rate([], "x"), click_rate([("a", "x", "dislike", 1), ("a", "x", "shown", 1)], "x")), (1.0, None, 0.0))`,
      ],
    ],
    hints: [
      "Collect non-shown events in a set of (user, item, kind, day): then doubles vanish by themselves.",
      "Count shown events apart, with their full number.",
      "For the rate, make two sets of users: those who clicked, and those who saw it (or clicked).",
    ],
    solution: `
from collections import Counter, defaultdict

WORTH = {"click": 1, "finish": 3, "dislike": -4}


def preferences(events, today, half_life=30):
    past = [event for event in events if event[3] <= today]
    shown = Counter((user, item) for user, item, kind, _ in past if kind == "shown")
    scores = defaultdict(float)
    for user, item, kind, day in {event for event in past if event[2] in WORTH}:
        scores[user, item] += WORTH[kind] * 0.5 ** ((today - day) / half_life)
    for pair, times in shown.items():
        if pair not in scores and times >= 3:
            scores[pair] = -0.5
    return dict(scores)


def click_rate(events, item):
    clicked = {user for user, what, kind, _ in events if what == item and kind == "click"}
    seen = clicked | {user for user, what, kind, _ in events if what == item and kind == "shown"}
    return len(clicked) / len(seen) if seen else None
`,
    mistakes: [
      "Treating “not clicked” as a dislike although it was never shown.",
      "Dividing clicks by shows: one eager user can push it above 100%.",
    ],
    tags: ["implicit feedback", "events"],
  }),
  pyTask({
    id: "ai-rec-1-hard",
    moduleId: "ai-rec-1",
    difficulty: "hard",
    title: "Task 4: a feed that works for everyone",
    statement: [
      p(
        'Write `feed(user, ratings, info, n, fresh=1)`. `ratings` is `{user: {item: 1 to 5}}`, `info` is `{item: {"topic": …, "age": days}}`. Return `n` items (or fewer), never one that the user already rated.',
      ),
      list([
        "**How alike** are two users? Over the items both rated: 1 ÷ (1 + average difference) × min(1, common ÷ 3).",
        "**Guess** for an item: the average of others' ratings weighted by likeness. If the weights add up to less than 0.2, use the item's average over all users instead, or 3.0 without ratings.",
        "Sort by guess, ties by name. **At most 2 in a row** from one topic: take the next item from another topic, if there is one.",
        "Of the `n` places, the **last** `fresh` go to new items (fewer than 3 ratings and at most 14 days old), the newest first, then by name. If there aren't enough, normal ones fill the places. New items only appear there.",
      ]),
      p(
        "The rule for topics holds for the first part. A user nobody knows gets the best averages.",
      ),
    ],
    starter: `
def feed(user, ratings, info, n, fresh=1):
    return []
`,
    visible: [
      [
        "People like you decide",
        `
R = {"me": {"a": 5, "b": 5, "c": 1}, "twin": {"a": 5, "b": 5, "c": 1, "x": 5, "y": 1}, "other": {"a": 1, "b": 1, "c": 5, "x": 1, "y": 5}}
info = {i: {"topic": i, "age": 99} for i in "abcxy"}
expect_equal(feed("me", R, info, 2, fresh=0), ["x", "y"])
`,
      ],
      [
        "A place for something new",
        `
R = {"u": {"a": 5}, "v": {"a": 5, "b": 4, "c": 4}, "w": {"b": 4, "c": 3}, "z": {"b": 4, "c": 4}}
info = {"a": {"topic": "t", "age": 90}, "b": {"topic": "t", "age": 90}, "c": {"topic": "q", "age": 90}, "new": {"topic": "t", "age": 2}}
expect_equal(feed("u", R, info, 2), ["b", "new"])
`,
      ],
    ],
    hidden: [
      [
        "At most two in a row from one topic",
        `
R = {"p%d" % i: {"a": 5, "b": 5, "c": 5, "d": 5, "z": 2} for i in range(3)}
info = {i: {"topic": "web" if i != "z" else "data", "age": 99} for i in "abcdz"}
expect_equal(feed("someone", R, info, 5, fresh=0), ["a", "b", "z", "c", "d"])
`,
      ],
      [
        "No other topic left: go on",
        `
R = {"p%d" % i: {"a": 5, "b": 5, "c": 5} for i in range(3)}; info = {i: {"topic": "web", "age": 99} for i in "abc"}
expect_equal(feed("someone", R, info, 3, fresh=0), ["a", "b", "c"])
`,
      ],
      [
        "A single common item isn't much of a proof",
        `
R = {"me": {"a": 5}, "one": {"a": 5, "x": 1}, "b1": {"x": 5}, "b2": {"x": 5}, "b3": {"x": 5}, "b4": {"y": 3}, "b5": {"y": 3}, "b6": {"y": 3}}
info = {i: {"topic": i, "age": 99} for i in "axy"}
expect_equal(feed("me", R, info, 1, fresh=0), ["y"])
`,
      ],
      [
        "Nothing new: normal ones fill the place",
        `
R = {"p%d" % i: {"a": 5, "b": 4} for i in range(3)}; info = {i: {"topic": i, "age": 99} for i in "ab"}
expect_equal(feed("x", R, info, 2, fresh=1), ["a", "b"])
`,
      ],
      [
        "Newest first, and new ones only at the end",
        `
R = {"p%d" % i: {"a": 2} for i in range(3)}; info = {"a": {"topic": "a", "age": 99}, "n1": {"topic": "b", "age": 9}, "n2": {"topic": "b", "age": 1}, "old": {"topic": "c", "age": 50}}
expect_equal(feed("x", R, info, 3, fresh=2), ["old", "n2", "n1"]); expect_equal(feed("x", R, info, 9, fresh=0), ["old", "a"])
`,
      ],
      [
        "Everything seen, and nothing asked for",
        `
R = {"me": {"a": 5}}; info = {"a": {"topic": "a", "age": 99}}
expect_equal((feed("me", R, info, 3), feed("zz", R, info, 0)), ([], []))
`,
      ],
    ],
    hints: [
      "Split it: `alike(u, v)`, `guess(item)`, `is_new(item)`, then a function that arranges by topic.",
      "First take the new ones (at most `fresh`). The rest of the places, n minus those, go to normal items.",
      "For the topics: look at the last two you placed. If they share a topic, take the first remaining item from another one, or simply the first.",
    ],
    solution: `
def feed(user, ratings, info, n, fresh=1):
    mine = ratings.get(user, {})
    given = {item: [r[item] for r in ratings.values() if item in r] for item in info}

    def alike(other):
        common = [item for item in mine if item in other]
        if not common:
            return 0.0
        apart = sum(abs(mine[item] - other[item]) for item in common) / len(common)
        return min(1, len(common) / 3) / (1 + apart)

    close = {name: alike(r) for name, r in ratings.items() if name != user}

    def guess(item):
        votes = [(close[name], r[item]) for name, r in ratings.items() if name != user and item in r]
        weight = sum(w for w, _ in votes)
        if weight >= 0.2:
            return sum(w * rating for w, rating in votes) / weight
        return sum(given[item]) / len(given[item]) if given[item] else 3.0

    open_items = [item for item in info if item not in mine]
    new = [item for item in open_items if len(given[item]) < 3 and info[item]["age"] <= 14]
    normal = sorted((i for i in open_items if i not in new), key=lambda i: (-round(guess(i), 9), i))
    new = sorted(new, key=lambda i: (info[i]["age"], i))[: max(0, min(fresh, n))]

    out = []
    while normal and len(out) < n - len(new):
        last = [info[item]["topic"] for item in out[-2:]]
        full = last[0] if len(last) == 2 and last[0] == last[1] else None
        pick = next((item for item in normal if info[item]["topic"] != full), normal[0])
        normal.remove(pick)
        out.append(pick)
    return out + new
`,
    mistakes: [
      "Trusting a neighbour with one common item.",
      "Putting the rule for topics before the sorting, so good items vanish.",
      "New items that compete with their average of nothing.",
    ],
    tags: ["collaborative filtering", "diversity", "cold start"],
  }),

  pyTask({
    id: "ai-rl-1-easy",
    moduleId: "ai-rl-1",
    difficulty: "easy",
    title: "Task 2: the return",
    statement: [
      p(
        "Write `returns(rewards, gamma)`: a list with the return from **each** step on: `G[i] = rewards[i] + gamma × G[i + 1]`. Go through the list once. For 100,000 rewards it must be quick.",
      ),
    ],
    examples: [{ input: "returns([0, 0, 10], 0.9)", output: "[8.1, 9.0, 10.0]" }],
    starter: `
def returns(rewards, gamma):
    return []
`,
    visible: [["The patient path", "expect_close(returns([0, 0, 10], 0.9), [8.1, 9.0, 10.0])"]],
    hidden: [
      [
        "gamma 0 and 1",
        "expect_close([returns([1, 2, 3], 0), returns([1, 2, 3], 1)], [[1, 2, 3], [6, 5, 3]])",
      ],
      [
        "Empty, and not changed",
        "r = [1, 2]; returns(r, 0.5); expect_equal((returns([], 0.9), r), ([], [1, 2]))",
      ],
      [
        "Long episodes are quick",
        "import time; s = time.time(); out = returns([1.0] * 100_000, 0.99); expect_close(out[0], 100.0, tol=1e-6); check(time.time() - s < 1, 'one walk from the back should be enough')",
      ],
    ],
    hints: [
      "Start at the end, where nothing follows.",
      "Keep one number: `value = reward + gamma * value`.",
      "Collect them and turn the list round at the end.",
    ],
    solution: `
def returns(rewards, gamma):
    out, value = [], 0.0
    for reward in reversed(rewards):
        value = reward + gamma * value
        out.append(value)
    return out[::-1]
`,
    mistakes: ["A sum inside a loop: 100,000² steps."],
    tags: ["returns"],
  }),
  pyTask({
    id: "ai-rl-1-medium",
    moduleId: "ai-rl-1",
    difficulty: "medium",
    title: "Task 3: a world to live in",
    statement: [
      p(
        "Write a class `World(rows, slip=0.0, rng=None, limit=100)`. `rows` are texts: `S` start, `G` goal (+20), `H` hole (−20), `#` wall, `.` free. `reset()` returns the start `(row, column)`. `step(action)` with `up`, `down`, `left`, `right` returns `(state, reward, done)`.",
      ),
      list([
        "Each step costs 1, and the goal or the hole come on top of that. Both end the episode.",
        "Walls and the border keep you where you are; the step still costs.",
        'With `slip`, first draw `rng.random()`: if it\'s below `slip`, the action is replaced by `rng.choice(["up", "down", "left", "right"])`. Without slip, nothing is drawn.',
        "After `limit` steps the episode ends as well.",
        "`step` before `reset` or after the end raises `RuntimeError`, an unknown action `ValueError`.",
      ]),
    ],
    starter: `
class World:
    def __init__(self, rows, slip=0.0, rng=None, limit=100):
        self.rows = rows

    def reset(self):
        return (0, 0)

    def step(self, action):
        return (0, 0), -1, False
`,
    visible: [
      [
        "A walk to the goal",
        `
w = World(["S.", "#G"]); expect_equal(w.reset(), (0, 0))
expect_equal([w.step("right"), w.step("down")], [((0, 1), -1, False), ((1, 1), 19, True)])
`,
      ],
      [
        "Walls and borders",
        `
w = World(["S.", "#G"]); w.reset(); expect_equal([w.step("down"), w.step("up")], [((0, 0), -1, False)] * 2)
`,
      ],
    ],
    hidden: [
      [
        "The hole",
        `w = World(["SH", "..", ".G"]); w.reset(); expect_equal(w.step("right"), ((0, 1), -21, True))`,
      ],
      [
        "Not before the start, not after the end",
        `
w = World(["SG"])
for prepare in (lambda: None, lambda: (w.reset(), w.step("right"))):
    prepare()
    try:
        w.step("left"); check(False, "should raise RuntimeError")
    except RuntimeError:
        pass
expect_equal(w.reset(), (0, 0))
`,
      ],
      [
        "Unknown actions",
        `
w = World(["SG"]); w.reset()
try:
    w.step("jump"); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
      [
        "The limit ends it, and reset starts to count again",
        `
w = World(["S.G"], limit=2); w.reset(); a = w.step("left"); b = w.step("left"); w.reset(); c = w.step("left")
expect_equal((a[2], b[2], c[2]), (False, True, False))
`,
      ],
      [
        "Slipping uses the given dice",
        `
import random
class Dice:
    def __init__(self): self.asked = 0
    def random(self): self.asked += 1; return [0.1, 0.9][self.asked - 1]
    def choice(self, options): return options[1]
w = World(["S.", "..", ".G"], slip=0.5, rng=Dice()); w.reset()
expect_equal([w.step("right")[0], w.step("right")[0]], [(1, 0), (1, 1)])
w = World(["S.", ".G"], slip=0.0, rng=None); w.reset(); expect_equal(w.step("right")[0], (0, 1))
`,
      ],
      [
        "Negative places aren't the other side",
        `w = World([".S", "G."]); w.reset(); w.step("left"); expect_equal(w.step("left")[0], (0, 0))`,
      ],
    ],
    hints: [
      "Keep the place, the number of steps and whether it's over.",
      "Python takes `rows[-1]` as the last row: check `0 <= row < len(rows)`.",
      "Reward: −1, plus 20 or −20 for the sign on the new place.",
    ],
    solution: `
import random

MOVES = {"up": (-1, 0), "down": (1, 0), "left": (0, -1), "right": (0, 1)}


class World:
    def __init__(self, rows, slip=0.0, rng=None, limit=100):
        self.rows, self.slip, self.limit = rows, slip, limit
        self.rng = rng or random.Random()
        self.start = next((r, row.index("S")) for r, row in enumerate(rows) if "S" in row)
        self.at, self.steps, self.over = None, 0, True

    def reset(self):
        self.at, self.steps, self.over = self.start, 0, False
        return self.at

    def step(self, action):
        if self.over:
            raise RuntimeError("call reset() first")
        if action not in MOVES:
            raise ValueError(f"unknown action: {action}")
        if self.slip and self.rng.random() < self.slip:
            action = self.rng.choice(list(MOVES))
        row, column = (a + b for a, b in zip(self.at, MOVES[action]))
        if 0 <= row < len(self.rows) and 0 <= column < len(self.rows[row]) and self.rows[row][column] != "#":
            self.at = (row, column)
        sign = self.rows[self.at[0]][self.at[1]]
        self.steps += 1
        self.over = sign in "GH" or self.steps >= self.limit
        return self.at, -1 + {"G": 20, "H": -20}.get(sign, 0), self.over
`,
    mistakes: [
      "Walking through the left border to the right side.",
      "Not setting the step counter back in `reset`.",
    ],
    tags: ["environment", "machine coding"],
  }),
  pyTask({
    id: "ai-rl-1-hard",
    moduleId: "ai-rl-1",
    difficulty: "hard",
    title: "Task 4: judge a policy, then improve it",
    statement: [
      p(
        "The rules are known: `rules[state][action]` is a list of `(chance, next_state, reward)`. A state without actions is an end, with value 0.",
      ),
      p(
        "Write `value_of(policy, rules, gamma, close=1e-9)`: the value of each state if one follows `policy` (`{state: action}`). Repeat for all states until no value changes by more than `close`:",
      ),
      formula("V(s) = Σ chance × (reward + gamma × V(next))"),
      p(
        "Then `improve(rules, gamma)`: start with the first action of each state, work out its values, and pick the best action in each state. Go on until nothing changes. Return `(policy, values)`. Keep the present action unless another is better by more than 1e-6; among equal new ones take the first.",
      ),
    ],
    starter: `
def value_of(policy, rules, gamma, close=1e-9):
    return {}


def improve(rules, gamma):
    return {}, {}
`,
    visible: [
      [
        "The value of a path",
        `
rules = {"a": {"go": [(1.0, "b", 1)]}, "b": {"go": [(1.0, "end", 10)]}, "end": {}}
expect_close(value_of({"a": "go", "b": "go"}, rules, 0.5)["a"], 6)
`,
      ],
      [
        "Patience pays",
        `
rules = {"a": {"now": [(1.0, "end", 5)], "wait": [(1.0, "b", 0)]}, "b": {"take": [(1.0, "end", 10)]}, "end": {}}
expect_equal([improve(rules, g)[0]["a"] for g in (0.9, 0.3)], ["wait", "now"])
`,
      ],
    ],
    hidden: [
      [
        "Chance",
        `
rules = {"a": {"safe": [(1.0, "end", 4)], "risk": [(0.5, "end", 10), (0.5, "end", -1)]}, "end": {}}
p, v = improve(rules, 0.9); expect_equal(p, {"a": "risk"}); expect_close([v["a"], v["end"]], [4.5, 0])
`,
      ],
      [
        "Circles",
        `
rules = {"a": {"stay": [(1.0, "a", 1)], "leave": [(1.0, "end", 5)]}, "end": {}}
p, v = improve(rules, 0.9); expect_equal(p["a"], "stay"); expect_close(v["a"], 10, tol=1e-6)
p, v = improve(rules, 0.5); expect_equal(p["a"], "leave"); expect_close(v["a"], 5, tol=1e-6)
`,
      ],
      [
        "Equal actions don't go round for ever",
        `
rules = {"a": {"x": [(1.0, "end", 1)], "y": [(1.0, "end", 1)]}, "end": {}}
expect_equal(improve(rules, 0.9)[0], {"a": "x"})
`,
      ],
      [
        "No policy does better, in 20 random worlds",
        `
import itertools, random
rng = random.Random(3)
for _ in range(20):
    S = ["s0", "s1", "s2"]
    rules = {s: {a: [(0.6, rng.choice(S + ["end"]), rng.randint(-5, 5)), (0.4, rng.choice(S + ["end"]), rng.randint(-5, 5))] for a in "xy"} for s in S} | {"end": {}}
    _, v = improve(rules, 0.8)
    for actions in itertools.product("xy", repeat=3):
        w = value_of(dict(zip(S, actions)), rules, 0.8)
        for s in S:
            check(v[s] >= w[s] - 1e-5, "another policy is better", w[s], v[s])
`,
      ],
      [
        "Ends have a value but no action",
        `p, v = improve({"end": {}}, 0.9); expect_equal((p, v), ({}, {"end": 0}))`,
      ],
    ],
    hints: [
      "Write `worth(state, action, values)` first: the sum over all outcomes. Both functions use it.",
      "Update the values in place: it converges as well, and faster.",
      "The loop of `improve`: values of the policy, best action for each state, stop if no action changed.",
    ],
    solution: `
def _worth(outcomes, values, gamma):
    return sum(chance * (reward + gamma * values[after]) for chance, after, reward in outcomes)


def value_of(policy, rules, gamma, close=1e-9):
    values = dict.fromkeys(rules, 0)
    while True:
        moved = 0.0
        for state, action in policy.items():
            new = _worth(rules[state][action], values, gamma)
            moved = max(moved, abs(new - values[state]))
            values[state] = new
        if moved <= close:
            return values


def improve(rules, gamma):
    policy = {state: next(iter(actions)) for state, actions in rules.items() if actions}
    while True:
        values = value_of(policy, rules, gamma)
        changed = False
        for state, now in policy.items():
            worth = {action: _worth(way, values, gamma) for action, way in rules[state].items()}
            best = max(worth, key=worth.get)
            if worth[best] > worth[now] + 1e-6:
                policy[state], changed = best, True
        if not changed:
            return policy, values
`,
    mistakes: [
      "Changing back and forth between two equal actions for ever.",
      "Leaving out the chance of each outcome.",
    ],
    tags: ["policy iteration", "dynamic programming"],
  }),
];
