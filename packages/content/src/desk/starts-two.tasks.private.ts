import { formula, list, p, pyTask, type Built } from "./kit.js";

/** Server only: Tasks 2 to 4 of the first modules in starts-two.ts. */

export const startBuiltTwo: Built[] = [
  pyTask({
    id: "ai-de-1-easy",
    moduleId: "ai-de-1",
    difficulty: "easy",
    title: "Task 2: read an amount",
    statement: [
      p(
        'Write `amount(text)`: rupee texts as people type them become whole **paise**, so nothing is lost to rounding. `"₹1,20,000.50"` → 12000050. Allowed: spaces around, `₹`, `Rs`, `Rs.` or `INR` in front (any capitals), commas, up to two decimals, a minus in front. Anything else raises `ValueError`.',
      ),
    ],
    examples: [{ input: 'amount("Rs. 250.5")', output: "25050" }],
    starter: `
def amount(text):
    return 0
`,
    visible: [
      [
        "Four ways to write it",
        `expect_equal([amount("₹1,20,000.50"), amount("Rs. 250.5"), amount(" 7 "), amount("inr 90.00")], [12000050, 25050, 700, 9000])`,
      ],
    ],
    hidden: [
      [
        "Refused",
        `
for bad in ("", "abc", "12.345", "1.2.3", "₹", "12rs", "1 200", ".", "--5"):
    try:
        amount(bad); check(False, f"should refuse {bad!r}")
    except ValueError:
        pass
`,
      ],
      [
        "Minus, also behind the sign",
        `expect_equal([amount("-5"), amount("₹-0.05"), amount("-₹3")], [-500, -5, -300])`,
      ],
      [
        "Exact where floats aren't",
        `expect_equal([amount("1.15"), amount("0.29"), amount("99999999999.99")], [115, 29, 9999999999999])`,
      ],
    ],
    hints: [
      "Never go through float: 1.15 × 100 is 114.99999999999999.",
      "A pattern does most of it: sign, currency, sign, digits with commas, and one or two decimals.",
      '`int(whole) * 100 + int(decimals.ljust(2, "0"))`.',
    ],
    solution: `
import re

SHAPE = re.compile(r"(-?)\\s*(?:₹|rs\\.?|inr)?\\s*(-?)(\\d[\\d,]*)(?:\\.(\\d{1,2}))?", re.IGNORECASE)


def amount(text):
    found = SHAPE.fullmatch(text.strip())
    if not found or (found[1] and found[2]):
        raise ValueError(f"not an amount: {text!r}")
    paise = int(found[3].replace(",", "")) * 100 + int((found[4] or "").ljust(2, "0"))
    return -paise if found[1] or found[2] else paise
`,
    mistakes: [
      "`int(float(text) * 100)` loses a paisa now and then.",
      "`.5` read as 5 paise and not 50.",
    ],
    tags: ["parsing", "money"],
  }),
  pyTask({
    id: "ai-de-1-medium",
    moduleId: "ai-de-1",
    difficulty: "medium",
    title: "Task 3: rules that explain themselves",
    statement: [
      p(
        'Write `validate(rows, rules)`. `rows` are dictionaries, `rules` maps a column to a dictionary with any of: `required` (True), `type` (`"int"`, `"number"`, `"text"`), `min`, `max`, `one_of` (a list), `unique` (True).',
      ),
      p(
        'Return `(good, bad)`: `bad` holds `(row, [reasons])`, with reasons such as `"age: missing"`, `"age: not a int"`, `"age: below 0"`, `"age: above 120"`, `"city: not allowed"`, `"id: seen before"`, in the order of the rules, **at most one for each column**, in the order above.',
      ),
      list([
        "Missing means that the key isn't there, or it's `None` or `\"\"`. If it isn't required, nothing else is checked.",
        "`True` isn't a number.",
        "For `unique`, only values of rows that were good count as seen.",
      ]),
    ],
    starter: `
def validate(rows, rules):
    return rows, []
`,
    visible: [
      [
        "Good and bad",
        `
rules = {"id": {"required": True, "type": "int", "unique": True}, "age": {"type": "number", "min": 0, "max": 120}}
good, bad = validate([{"id": 1, "age": 20}, {"id": 1, "age": 30}, {"age": -4}], rules)
expect_equal(good, [{"id": 1, "age": 20}]); expect_equal(bad, [({"id": 1, "age": 30}, ["id: seen before"]), ({"age": -4}, ["id: missing", "age: below 0"])])
`,
      ],
    ],
    hidden: [
      [
        "Optional and empty is fine",
        `expect_equal(validate([{"a": ""}, {"a": None}, {}], {"a": {"type": "int", "min": 5}})[1], [])`,
      ],
      [
        "0 isn't missing, True isn't a number",
        `expect_equal([reasons for _, reasons in validate([{"a": 0}, {"a": True}], {"a": {"required": True, "type": "int"}})[1]], [["a: not a int"]])`,
      ],
      [
        "Only one reason for each column",
        `expect_equal(validate([{"a": "x"}], {"a": {"type": "number", "min": 3, "one_of": [4]}})[1][0][1], ["a: not a number"])`,
      ],
      [
        "A refused row doesn't block its number",
        `
rules = {"id": {"unique": True}, "x": {"required": True}}
expect_equal(len(validate([{"id": 7}, {"id": 7, "x": 1}], rules)[0]), 1)
`,
      ],
      [
        "Not allowed, and above",
        `expect_equal([r for _, r in validate([{"c": "Goa", "n": 9}], {"c": {"one_of": ["Pune"]}, "n": {"max": 8}})[1]], [["c: not allowed", "n: above 8"]])`,
      ],
      [
        "Nothing is lost",
        `
rows = [{"a": i} for i in range(50)]; good, bad = validate(rows, {"a": {"min": 10, "max": 30}}); expect_equal((len(good), len(bad)), (21, 29))
`,
      ],
    ],
    hints: [
      "One function for one value: it returns the reason or None. The order of its ifs is the order of the list.",
      "`isinstance(True, int)` is True, so check for bool first.",
      "Add unique values to “seen” only when the whole row was good.",
    ],
    solution: `
TYPES = {"int": int, "number": (int, float), "text": str}


def _reason(value, rule, seen):
    if value is None or value == "":
        return "missing" if rule.get("required") else None
    kind = rule.get("type")
    if kind and (isinstance(value, bool) or not isinstance(value, TYPES[kind])):
        return f"not a {kind}"
    if "min" in rule and value < rule["min"]:
        return f"below {rule['min']}"
    if "max" in rule and value > rule["max"]:
        return f"above {rule['max']}"
    if "one_of" in rule and value not in rule["one_of"]:
        return "not allowed"
    if rule.get("unique") and value in seen:
        return "seen before"
    return None


def validate(rows, rules):
    good, bad, seen = [], [], {column: set() for column in rules}
    for row in rows:
        found = [(c, _reason(row.get(c), rule, seen[c])) for c, rule in rules.items()]
        reasons = [f"{column}: {why}" for column, why in found if why]
        if reasons:
            bad.append((row, reasons))
            continue
        good.append(row)
        for column, rule in rules.items():
            if rule.get("unique"):
                seen[column].add(row.get(column))
    return good, bad
`,
    mistakes: [
      "`if not value` treats 0 as missing.",
      "Stopping at the first bad column, so the sender repairs one mistake each day.",
    ],
    tags: ["validation", "data quality"],
  }),
  pyTask({
    id: "ai-de-1-hard",
    moduleId: "ai-de-1",
    difficulty: "hard",
    title: "Task 4: a pipeline that can stop and go on",
    statement: [
      p(
        'Write `run(steps, state, log)`: `steps` is a dictionary from name to `(needs, function)`. `needs` lists the steps whose results it gets as arguments, in that order. Return `{name: "done" | "kept" | "failed" | "skipped"}`.',
      ),
      list([
        "Run each step after the ones it needs. Among those that could run, take the first by name.",
        "`state` is a dictionary that survives between runs. Store each result there under its name. A step whose result is there isn't run again: `kept`. But if anything it needs was `done` in this run, it runs again.",
        "A step that raises an exception is tried 3 times in all, then `failed`. Its old result stays out of `state`. Everything that depends on it is `skipped`, the rest goes on.",
        "`log` is a list: add `(name, status)` in the order they were settled.",
        "Circles and unknown needs raise `ValueError` before anything runs.",
      ]),
    ],
    starter: `
def run(steps, state, log):
    return {}
`,
    visible: [
      [
        "In the right order",
        `
state, log = {}, []
out = run({"report": (["clean"], lambda c: len(c)), "raw": ([], lambda: [1, 2, 2]), "clean": (["raw"], lambda r: sorted(set(r)))}, state, log)
expect_equal((state["report"], [name for name, _ in log], set(out.values())), (2, ["raw", "clean", "report"], {"done"}))
`,
      ],
      [
        "A second run keeps everything",
        `
calls = []; steps = {"a": ([], lambda: calls.append(1) or 5)}; state = {}
run(steps, state, []); expect_equal((run(steps, state, []), len(calls)), ({"a": "kept"}, 1))
`,
      ],
    ],
    hidden: [
      [
        "A failure takes only its own children with it",
        `
def boom(): raise RuntimeError("no network")
state, log = {}, []
out = run({"a": ([], boom), "b": (["a"], lambda a: 1), "c": (["b"], lambda b: 1), "x": ([], lambda: 1), "y": (["x"], lambda x: x + 1)}, state, log)
expect_equal(out, {"a": "failed", "b": "skipped", "c": "skipped", "x": "done", "y": "done"}); expect_equal(state, {"x": 1, "y": 2})
`,
      ],
      [
        "Three tries",
        `
tries = []
def shaky():
    tries.append(1)
    if len(tries) < 3: raise OSError("busy")
    return "ok"
expect_equal((run({"s": ([], shaky)}, {}, []), len(tries)), ({"s": "done"}, 3))
`,
      ],
      [
        "It goes on where it stopped",
        `
ok = {"now": False}; ran = []
def load():
    ran.append("load"); return [1]
def send(rows):
    ran.append("send")
    if not ok["now"]: raise OSError("down")
    return "sent"
steps = {"load": ([], load), "send": (["load"], send)}; state = {}
run(steps, state, []); ok["now"] = True; out = run(steps, state, [])
expect_equal((out, ran.count("load")), ({"load": "kept", "send": "done"}, 1))
`,
      ],
      [
        "New data below means new results above",
        `
state = {"b": "old"}
expect_equal((run({"a": ([], lambda: 1), "b": (["a"], lambda a: "new")}, state, []), state["b"]), ({"a": "done", "b": "done"}, "new"))
`,
      ],
      [
        "An old result doesn't survive a failure",
        `
def boom(a): raise ValueError()
state = {"b": "old"}; out = run({"a": ([], lambda: 1), "b": (["a"], boom)}, state, [])
expect_equal((out["b"], "b" in state), ("failed", False))
`,
      ],
      [
        "Circles and unknown needs stop it before it starts",
        `
ran = []
for steps in ({"a": ([], lambda: ran.append(1)), "b": (["c"], lambda c: 1), "c": (["b"], lambda b: 1)}, {"a": (["zz"], lambda z: 1)}):
    try:
        run(steps, {}, []); check(False, "should raise ValueError")
    except ValueError:
        pass
expect_equal(ran, [])
`,
      ],
      [
        "Several needs come in order, and None is a result",
        `
state = {}; run({"b": ([], lambda: None), "a": ([], lambda: 2), "c": (["b", "a"], lambda b, a: (b, a))}, state, [])
expect_equal(state["c"], (None, 2)); expect_equal(set(run({"b": ([], lambda: 1)}, state, []).values()), {"kept"})
`,
      ],
    ],
    hints: [
      "Work out the order first: again and again, take the smallest name whose needs are all placed. If none is left to take, there's a circle.",
      "Then walk through the order and decide for each: skipped? kept? otherwise run it.",
      "`name in state` and not `state.get(name)`, since a result can be None.",
    ],
    solution: `
def _order(steps):
    if any(need not in steps for needs, _ in steps.values() for need in needs):
        raise ValueError("a step needs something that isn't there")
    order = []
    while len(order) < len(steps):
        ready = [n for n, (needs, _) in steps.items() if n not in order and all(x in order for x in needs)]
        if not ready:
            raise ValueError("the steps go round in a circle")
        order.append(min(ready))
    return order


def _try(work, given, tries=3):
    for left in range(tries - 1, -1, -1):
        try:
            return True, work(*given)
        except Exception:
            if not left:
                return False, None


def run(steps, state, log):
    status = {}
    for name in _order(steps):
        needs, work = steps[name]
        below = [status[need] for need in needs]
        if "failed" in below or "skipped" in below:
            status[name] = "skipped"
        elif name in state and "done" not in below:
            status[name] = "kept"
        else:
            state.pop(name, None)
            worked, result = _try(work, [state[need] for need in needs])
            status[name] = "done" if worked else "failed"
            if worked:
                state[name] = result
        log.append((name, status[name]))
    return status
`,
    mistakes: [
      "Keeping an old result although the data below it is new.",
      "One failure that stops steps which have nothing to do with it.",
    ],
    tags: ["dag", "orchestration", "machine coding"],
  }),

  pyTask({
    id: "ai-eval-1-easy",
    moduleId: "ai-eval-1",
    difficulty: "easy",
    title: "Task 2: does the answer pass?",
    statement: [
      p(
        "Write `passes(answer, must=(), never=())`: every text in `must` has to be in the answer, none of `never` may be. An entry of `must` may also be a list: then one of its texts is enough. Capitals and extra spaces or line breaks don't matter, and commas inside numbers don't either (`45,000` = `45000`). An empty answer never passes.",
      ),
    ],
    examples: [{ input: 'passes("The fee is 45,000.", ["45000"])', output: "True" }],
    starter: `
def passes(answer, must=(), never=()):
    return True
`,
    visible: [
      [
        "Has it, and hasn't it",
        `expect_equal([passes("The fee is 45,000.", ["45000"]), passes("Exams on 4 May", ["5 may"]), passes("Pay 45000 now", [], ["45,000"])], [True, False, False])`,
      ],
    ],
    hidden: [
      [
        "One of several",
        `expect_equal([passes("I don't know that.", [["don't know", "not sure"]]), passes("Sure!", [["don't know", "not sure"]])], [True, False])`,
      ],
      ["Spaces and lines", `expect_equal(passes("4\\n  May", ["4 may"]), True)`],
      [
        "Empty never passes",
        `expect_equal([passes(""), passes("  \\n"), passes("ok")], [False, False, True])`,
      ],
      ["A comma in a sentence stays", `expect_equal(passes("Yes, on Monday", ["yes, on"]), True)`],
      ["Indian commas", `expect_equal(passes("₹1,20,000", ["120000"]), True)`],
    ],
    hints: [
      "Write one small function that tidies a text, and use it on everything.",
      '`re.sub(r"(?<=\\\\d),(?=\\\\d)", "", text)` takes away commas between digits only.',
      "Turn a single text into a list with one entry: then all of `must` looks the same.",
    ],
    solution: `
import re


def _tidy(text):
    return re.sub(r"(?<=\\d),(?=\\d)", "", " ".join(text.lower().split()))


def passes(answer, must=(), never=()):
    said = _tidy(answer)
    options = [[one] if isinstance(one, str) else one for one in must]
    return (
        bool(said)
        and all(any(_tidy(text) in said for text in one) for one in options)
        and not any(_tidy(text) in said for text in never)
    )
`,
    mistakes: [
      "Removing all commas, also those of sentences.",
      "An empty answer that passes because nothing was required.",
    ],
    tags: ["evaluation", "text"],
  }),
  pyTask({
    id: "ai-eval-1-medium",
    moduleId: "ai-eval-1",
    difficulty: "medium",
    title: "Task 3: a number with its doubt",
    statement: [
      p(
        "Write `interval(good, n, z=1.96)`: the Wilson interval `(low, high)` for a share, rounded to 3 places.",
      ),
      formula("(p + z²/2n ± z·√(p(1−p)/n + z²/4n²)) ÷ (1 + z²/n),   p = good ÷ n"),
      p(
        'Then `launch(results, limit=0.9, serious=())`: `results` is a list of `(kind, passed)`. Return `{"rate", "low", "weak", "launch"}`: the share passed (3 places), the low end of its interval, the kinds with a rate below the limit (sorted), and whether to launch. Launch only if the **low end** is at least `limit` and no kind in `serious` has a single failure. No results: `ValueError`.',
      ),
    ],
    starter: `
def interval(good, n, z=1.96):
    return 0.0, 1.0


def launch(results, limit=0.9, serious=()):
    return {}
`,
    visible: [
      ["10 of 10 proves less than one thinks", "expect_equal(interval(10, 10), (0.722, 1.0))"],
      [
        "90 of 100 isn't surely 90%",
        `
out = launch([("plain", True)] * 90 + [("plain", False)] * 10)
expect_equal((out["rate"], out["launch"], out["low"]), (0.9, False, 0.826))
`,
      ],
    ],
    hidden: [
      [
        "None and half",
        "expect_equal((interval(0, 20), interval(50, 100)), ((0.0, 0.161), (0.404, 0.596)))",
      ],
      [
        "Enough proof",
        `expect_equal(launch([("a", True)] * 480 + [("a", False)] * 10)["launch"], True)`,
      ],
      [
        "One serious failure stops it",
        `
r = [("a", True)] * 990 + [("money", True)] * 9 + [("money", False)]
expect_equal([launch(r, serious=["money"])["launch"], launch(r)["launch"], launch(r)["weak"]], [False, True, []])
`,
      ],
      [
        "Weak kinds are named",
        `
r = [("b", False), ("a", False), ("a", True), ("c", True)]; expect_equal(launch(r)["weak"], ["a", "b"])
`,
      ],
      [
        "Nothing tested",
        `
for call in (lambda: launch([]), lambda: interval(0, 0)):
    try:
        call(); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
    ],
    hints: [
      "Work out the middle and the half width apart, then divide both.",
      "Keep the ends between 0 and 1.",
      "Group the results by kind in a dictionary of lists: `sum(list) / len(list)` is the rate.",
    ],
    solution: `
from collections import defaultdict
from math import sqrt


def interval(good, n, z=1.96):
    if n < 1:
        raise ValueError("nothing was tested")
    p, below = good / n, 1 + z * z / n
    middle = p + z * z / (2 * n)
    half = z * sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return round(max(0.0, (middle - half) / below), 3), round(min(1.0, (middle + half) / below), 3)


def launch(results, limit=0.9, serious=()):
    kinds = defaultdict(list)
    for kind, passed in results:
        kinds[kind].append(bool(passed))
    good = sum(map(sum, kinds.values()))
    low, _ = interval(good, len(results))
    accident = any(not all(kinds.get(kind, [])) for kind in serious)
    return {
        "rate": round(good / len(results), 3),
        "low": low,
        "weak": sorted(kind for kind, all_ in kinds.items() if sum(all_) / len(all_) < limit),
        "launch": low >= limit and not accident,
    }
`,
    mistakes: [
      "p ± 1.96·√(p(1−p)/n) says that 10 of 10 is certain.",
      "Launching on the average although money answers fail.",
    ],
    tags: ["confidence interval", "launch"],
  }),
  pyTask({
    id: "ai-eval-1-hard",
    moduleId: "ai-eval-1",
    difficulty: "hard",
    title: "Task 4: a test runner for a moody bot",
    statement: [
      p(
        'Write `evaluate(bot, cases, repeats=3, limit=0.67)`. A case is `{"id", "question", "kind", "check"}`; `check(answer)` returns True or False. The bot is asked `repeats` times for each case, and may answer differently or raise an error.',
      ),
      list([
        "An error of the bot or of the check counts as a failure. It never stops the run.",
        "A case is `stable` if all repeats agree. It passes if its share is at least `limit`.",
        'Return `{"passed": share of cases, "shaky": sorted ids that aren\'t stable, "kinds": {kind: share of cases}, "failures": [(id, first bad answer or "error: …")]}` in the order of the cases, shares rounded to 2 places. `failures` lists the cases that didn\'t pass.',
      ]),
      p(
        'And `compare(old, new)`: two dictionaries `{id: passed}`. Look only at ids in both. Return `{"fixed", "broken", "sure"}`, with sorted ids, and `sure` True if the difference is unlikely to be chance: with b = broken and f = fixed, the exact two-sided sign test',
      ),
      formula("p = min(1, 2 × Σ C(b + f, i) ÷ 2^(b + f)  for i = 0 … min(b, f))   and p < 0.05"),
    ],
    starter: `
def evaluate(bot, cases, repeats=3, limit=0.67):
    return {}


def compare(old, new):
    return {}
`,
    visible: [
      [
        "One passes, one fails",
        `
cases = [{"id": "q1", "question": "a", "kind": "x", "check": lambda s: s == "A"}, {"id": "q2", "question": "b", "kind": "x", "check": lambda s: s == "A"}]
expect_equal(evaluate(str.upper, cases), {"passed": 0.5, "shaky": [], "kinds": {"x": 0.5}, "failures": [("q2", "B")]})
`,
      ],
      [
        "Three better, nothing worse: not sure yet",
        `
expect_equal(compare(dict.fromkeys("abcd", False), {"a": True, "b": True, "c": True, "d": False}), {"fixed": ["a", "b", "c"], "broken": [], "sure": False})
`,
      ],
    ],
    hidden: [
      [
        "Shaky answers are named",
        `
answers = iter(["yes", "no", "yes", "no", "no", "yes"])
c = [{"id": i, "question": "?", "kind": i, "check": lambda s: s == "yes"} for i in ("b", "a")]
out = evaluate(lambda q: next(answers), c, 3, 0.6)
expect_equal((out["shaky"], out["kinds"], out["failures"]), (["a", "b"], {"b": 1.0, "a": 0.0}, [("a", "no")]))
`,
      ],
      [
        "Errors are failures and don't stop the run",
        `
def bot(q):
    if q == "x": raise TimeoutError("slow")
    return "fine"
c = [{"id": "1", "question": "x", "kind": "k", "check": lambda s: True}, {"id": "2", "question": "y", "kind": "k", "check": lambda s: s["no"]}, {"id": "3", "question": "z", "kind": "k", "check": lambda s: True}]
out = evaluate(bot, c, 2)
expect_equal((out["passed"], [i for i, _ in out["failures"]], out["shaky"]), (0.33, ["1", "2"], [])); check(out["failures"][0][1] == "error: slow", "say what went wrong", "error: slow", out["failures"][0][1])
`,
      ],
      [
        "Asked exactly as often as told",
        `
n = []; evaluate(lambda q: n.append(1) or "a", [{"id": "1", "question": "", "kind": "k", "check": bool}] * 1, repeats=5); expect_equal(len(n), 5)
`,
      ],
      [
        "Six to nothing is sure, eight to two isn't",
        `
old = dict.fromkeys("abcdefghij", False)
six = {k: k in "abcdef" for k in old}; expect_equal(compare(old, six)["sure"], True)
mixed_old = {k: k in "ij" for k in old}; mixed_new = {k: k not in "ij" for k in old}
out = compare(mixed_old, mixed_new); expect_equal((len(out["fixed"]), out["broken"], out["sure"]), (8, ["i", "j"], False))
`,
      ],
      [
        "Only questions in both count",
        `expect_equal(compare({"a": True, "b": False}, {"b": False, "c": True}), {"fixed": [], "broken": [], "sure": False})`,
      ],
      ["No cases", `expect_equal(evaluate(str, [])["passed"], 0.0)`],
    ],
    hints: [
      'Put one try around asking **and** checking. In the except, remember `f"error: {error}"` as the bad answer.',
      "Keep for each case a list of True/False and the first bad answer.",
      "`math.comb(n, i)`; with no changes at all, p is 1.",
    ],
    solution: `
from collections import defaultdict
from math import comb


def _ask(bot, case, repeats):
    marks, bad = [], None
    for _ in range(repeats):
        try:
            answer = bot(case["question"])
            good = bool(case["check"](answer))
        except Exception as error:
            answer, good = f"error: {error}", False
        marks.append(good)
        if not good and bad is None:
            bad = answer
    return marks, bad


def evaluate(bot, cases, repeats=3, limit=0.67):
    shaky, kinds, failures = [], defaultdict(list), []
    for case in cases:
        marks, bad = _ask(bot, case, repeats)
        passed = sum(marks) / repeats >= limit
        kinds[case["kind"]].append(passed)
        if len(set(marks)) > 1:
            shaky.append(case["id"])
        if not passed:
            failures.append((case["id"], bad))
    share = lambda marks: round(sum(marks) / len(marks), 2) if marks else 0.0
    return {
        "passed": share([mark for marks in kinds.values() for mark in marks]),
        "shaky": sorted(shaky),
        "kinds": {kind: share(marks) for kind, marks in kinds.items()},
        "failures": failures,
    }


def compare(old, new):
    both = sorted(old.keys() & new.keys())
    fixed = [i for i in both if new[i] and not old[i]]
    broken = [i for i in both if old[i] and not new[i]]
    n = len(fixed) + len(broken)
    p = min(1, 2 * sum(comb(n, i) for i in range(min(len(fixed), len(broken)) + 1)) / 2**n)
    return {"fixed": fixed, "broken": broken, "sure": p < 0.05}
`,
    mistakes: [
      "Asking once and calling it the truth.",
      "Comparing two averages instead of the questions that changed.",
    ],
    tags: ["evaluation", "statistics", "machine coding"],
  }),

  pyTask({
    id: "ai-dsn-1-easy",
    moduleId: "ai-dsn-1",
    difficulty: "easy",
    title: "Task 2: requests and room",
    statement: [
      p("Write `size(people, visits, peak, kilobytes, years)` that returns a dictionary:"),
      list([
        "`average` and `busiest` requests a second (rounded to 1 place): people × visits ÷ 86,400, and that × peak.",
        "`terabytes`: all requests of the years (365 days each) with that many kilobytes each (1 TB = 10⁹ KB), rounded to 2 places.",
        "`one_database`: True if `busiest` is at most 5,000 and `terabytes` at most 5.",
      ]),
      p("Negative numbers raise `ValueError`."),
    ],
    starter: `
def size(people, visits, peak, kilobytes, years):
    return {}
`,
    visible: [
      [
        "A job board",
        `expect_equal(size(2_000_000, 1, 5, 2, 3), {"average": 23.1, "busiest": 115.7, "terabytes": 4.38, "one_database": True})`,
      ],
    ],
    hidden: [
      [
        "Too much for one database",
        `expect_equal([size(100_000_000, 10, 3, 1, 1)["one_database"], size(1_000_000, 10, 3, 5, 1)["one_database"]], [False, False])`,
      ],
      [
        "The limit itself still fits",
        `expect_equal(size(86_400, 5_000, 1, 0, 1)["one_database"], True)`,
      ],
      ["Rounded only at the end", `expect_equal(size(5000, 1, 100, 1, 1)["busiest"], 5.8)`],
      [
        "Nobody, and nonsense",
        `
expect_equal(size(0, 1, 5, 2, 3)["terabytes"], 0)
try:
    size(-1, 1, 1, 1, 1); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
    ],
    hints: [
      "Keep the exact numbers in variables, and round only in the dictionary.",
      "Terabytes: people × visits × 365 × years × kilobytes ÷ 10⁹.",
      "`min(people, visits, …) < 0` checks them all.",
    ],
    solution: `
def size(people, visits, peak, kilobytes, years):
    if min(people, visits, peak, kilobytes, years) < 0:
        raise ValueError("numbers can't be negative")
    average = people * visits / 86_400
    terabytes = people * visits * 365 * years * kilobytes / 10**9
    return {
        "average": round(average, 1),
        "busiest": round(average * peak, 1),
        "terabytes": round(terabytes, 2),
        "one_database": average * peak <= 5000 and terabytes <= 5,
    }
`,
    mistakes: ["Rounding the average first and multiplying then."],
    tags: ["estimation"],
  }),
  pyTask({
    id: "ai-dsn-1-medium",
    moduleId: "ai-dsn-1",
    difficulty: "medium",
    title: "Task 3: two stages under a time limit",
    statement: [
      p(
        'A feed first picks candidates cheaply, then ranks them with a careful model. Write `best_plan(options, limit_ms)`: each option is `{"name", "candidates", "recall", "pick_ms", "rank_ms_each", "precision", "batch"}`. The ranking takes `ceil(candidates ÷ batch) × rank_ms_each × batch_factor`, with `batch_factor = 1 + 0.1 × (batch − 1)`.',
      ),
      p(
        'Quality = recall × precision. Return `{"name", "ms", "quality"}` (ms to 1 place, quality to 3) of the best option that fits the limit. For equal quality (after rounding), the quicker one, then by name. `None` if none fits.',
      ),
      p(
        "Then `frontier(options)`: the names of all options that no other beats, sorted by time. One beats another if it's at least as good in both time and quality, and better in one (use the exact numbers).",
      ),
    ],
    starter: `
def best_plan(options, limit_ms):
    return None


def frontier(options):
    return []
`,
    visible: [
      [
        "More candidates help until the time is up",
        `
o = lambda n, c, r, b=1: {"name": n, "candidates": c, "recall": r, "pick_ms": 10, "rank_ms_each": 0.5, "precision": 0.8, "batch": b}
options = [o("small", 100, 0.6), o("middle", 300, 0.8), o("large", 1000, 0.95)]
expect_equal([best_plan(options, t) for t in (200, 60, 5)], [{"name": "middle", "ms": 160.0, "quality": 0.64}, {"name": "small", "ms": 60.0, "quality": 0.48}, None])
`,
      ],
    ],
    hidden: [
      [
        "Batches make it quicker",
        `
o = {"name": "b", "candidates": 100, "recall": 1, "pick_ms": 0, "rank_ms_each": 1, "precision": 1, "batch": 32}
expect_equal(best_plan([o], 1000)["ms"], 16.4)
`,
      ],
      [
        "Equal quality: the quicker, then the name",
        `
o = lambda n, ms: {"name": n, "candidates": 1, "recall": 0.5, "pick_ms": ms, "rank_ms_each": 0, "precision": 0.5, "batch": 1}
expect_equal([best_plan([o("z", 5), o("a", 9), o("b", 5)], 99)["name"]], ["b"])
`,
      ],
      [
        "The frontier leaves out what's beaten",
        `
o = lambda n, ms, q: {"name": n, "candidates": 0, "recall": q, "pick_ms": ms, "rank_ms_each": 1, "precision": 1, "batch": 1}
expect_equal(frontier([o("slow_bad", 50, 0.4), o("quick", 10, 0.5), o("good", 40, 0.9), o("twin", 40, 0.9), o("mid", 20, 0.5)]), ["quick", "good", "twin"])
`,
      ],
      ["Nothing to choose from", "expect_equal((best_plan([], 10), frontier([])), (None, []))"],
    ],
    hints: [
      "Write `cost(option)` that returns exact time and quality. Both functions need it.",
      "`min(..., key=lambda x: (-round(quality, 3), ms, name))`.",
      "For the frontier: keep an option if no other has time ≤ and quality ≥ with at least one strictly better.",
    ],
    solution: `
from math import ceil


def _cost(o):
    ranking = ceil(o["candidates"] / o["batch"]) * o["rank_ms_each"] * (1 + 0.1 * (o["batch"] - 1))
    return o["pick_ms"] + ranking, o["recall"] * o["precision"]


def best_plan(options, limit_ms):
    fits = [(*_cost(o), o["name"]) for o in options if _cost(o)[0] <= limit_ms]
    if not fits:
        return None
    ms, quality, name = min(fits, key=lambda x: (-round(x[1], 3), x[0], x[2]))
    return {"name": name, "ms": round(ms, 1), "quality": round(quality, 3)}


def frontier(options):
    all_ = [(*_cost(o), o["name"]) for o in options]
    kept = [
        (ms, name)
        for ms, quality, name in all_
        if not any(a <= ms and b >= quality and (a < ms or b > quality) for a, b, _ in all_)
    ]
    return [name for _, name in sorted(kept)]
`,
    mistakes: [
      "Throwing out twins that beat each other in nothing.",
      "Forgetting the last batch that isn't full.",
    ],
    tags: ["trade-offs", "latency"],
  }),
  pyTask({
    id: "ai-dsn-1-hard",
    moduleId: "ai-dsn-1",
    difficulty: "hard",
    title: "Task 4: will it hold at eight in the evening?",
    statement: [
      p(
        'Write `simulate(arrivals, servers, ms, queue_limit, cache=None, cache_ms=1)`: `arrivals` is a sorted list of `(time in ms, key)`. Return `{"answered", "refused", "hits", "p95", "busy"}`.',
      ),
      list([
        "Each server handles one request at a time and needs `ms`. A waiting request goes to the first free server. Requests that arrive at the moment one gets free are served.",
        "At most `queue_limit` requests may **wait** (being served isn't waiting). Whoever comes after that is refused.",
        "With `cache` (a number of milliseconds): a key whose answer was finished at most that long ago is answered from the cache in `cache_ms`, without a server. Answers count from the moment they're finished.",
        "`p95` is the time from arrival to answer at place ⌈0.95 × n⌉ of the sorted times of all answered requests (0 if there are none), `busy` the share of the servers' time in use from the first arrival to the last answer of a server, rounded to 2 places (0 without any).",
      ]),
    ],
    starter: `
def simulate(arrivals, servers, ms, queue_limit, cache=None, cache_ms=1):
    return {}
`,
    visible: [
      [
        "One server, three at once",
        `
expect_equal(simulate([(0, "a"), (0, "b"), (0, "c")], 1, 10, 1), {"answered": 2, "refused": 1, "hits": 0, "p95": 20, "busy": 1.0})
`,
      ],
      [
        "The cache helps after the first",
        `
expect_equal(simulate([(0, "a"), (20, "a"), (30, "a")], 1, 10, 5, cache=100), {"answered": 3, "refused": 0, "hits": 2, "p95": 10, "busy": 1.0})
`,
      ],
    ],
    hidden: [
      [
        "Exactly free counts as free",
        `expect_equal(simulate([(0, "a"), (10, "b"), (20, "c")], 1, 10, 0), {"answered": 3, "refused": 0, "hits": 0, "p95": 10, "busy": 1.0})`,
      ],
      [
        "Not in the cache before it's finished",
        `expect_equal(simulate([(0, "a"), (5, "a"), (11, "a")], 2, 10, 0, cache=50)["hits"], 1)`,
      ],
      [
        "The cache runs out",
        `expect_equal([simulate([(0, "a"), (t, "a")], 1, 10, 9, cache=50)["hits"] for t in (60, 61)], [1, 0])`,
      ],
      [
        "Two servers share the queue",
        `
out = simulate([(0, str(i)) for i in range(6)], 2, 10, 4); expect_equal((out["answered"], out["p95"], out["busy"]), (6, 30, 1.0))
`,
      ],
      ["Half idle", `expect_equal(simulate([(0, "a"), (30, "b")], 1, 10, 1)["busy"], 0.5)`],
      [
        "Refused ones aren't cached and make no wait",
        `
out = simulate([(0, "a"), (1, "b"), (2, "b"), (50, "b")], 1, 10, 0, cache=99); expect_equal((out["refused"], out["hits"], out["answered"]), (2, 0, 2))
`,
      ],
      [
        "Nobody comes",
        `expect_equal(simulate([], 3, 10, 1), {"answered": 0, "refused": 0, "hits": 0, "p95": 0, "busy": 0.0})`,
      ],
      [
        "A long evening is quick",
        `
import time; s = time.time(); out = simulate([(i, str(i)) for i in range(60000)], 20, 19, 100); check(time.time() - s < 3, "use a heap for the servers"); expect_equal(out["refused"], 0)
`,
      ],
    ],
    hints: [
      "Since each request needs the same time and they come in order, its start is known at once: max(arrival, the moment the earliest server gets free). A heap holds these moments.",
      "Waiting at time t are all accepted requests with a start after t. Starts only grow, so a deque does it: drop from the left those with start ≤ t.",
      "A request waits if its start is after its arrival. Refuse it only if it would wait and the queue is full.",
    ],
    solution: `
import heapq
from collections import deque
from math import ceil


def simulate(arrivals, servers, ms, queue_limit, cache=None, cache_ms=1):
    free, waiting, finished = [0] * servers, deque(), {}
    times, refused, hits, served, last = [], 0, 0, 0, 0
    for at, key in arrivals:
        if cache is not None:
            done = [t for t in finished.get(key, ()) if t <= at]
            if done and at - max(done) <= cache:
                hits += 1
                times.append(cache_ms)
                continue
        while waiting and waiting[0] <= at:
            waiting.popleft()
        start = max(at, free[0])
        if start > at:
            if len(waiting) >= queue_limit:
                refused += 1
                continue
            waiting.append(start)
        heapq.heapreplace(free, start + ms)
        last = max(last, start + ms)
        served += 1
        times.append(start + ms - at)
        if cache is not None:
            # Older answers are only needed until this one is finished.
            finished[key] = [t for t in finished.get(key, []) if at - t <= cache][-20:] + [start + ms]
    times.sort()
    whole = (last - arrivals[0][0]) * servers if served else 0
    return {
        "answered": len(times),
        "refused": refused,
        "hits": hits,
        "p95": times[ceil(0.95 * len(times)) - 1] if times else 0,
        "busy": round(served * ms / whole, 2) if whole else 0.0,
    }
`,
    mistakes: [
      "Counting the one being served as waiting.",
      "Answering from the cache before the first answer is ready.",
    ],
    tags: ["queues", "simulation", "caching"],
  }),

  pyTask({
    id: "ai-safe-1-easy",
    moduleId: "ai-safe-1",
    difficulty: "easy",
    title: "Task 2: what to fix first",
    statement: [
      p(
        "Write `plan(risks, budget)`: each risk is `(name, bad, likely, days)` with numbers from 1 to 5 and the days a fix takes. Fix **all** with `bad` 5 first, even beyond the budget. Then take the others by bad × likely from high to low (ties: fewer days, then name) and take each that still fits into what's left of the budget. Return `(names in the order chosen, names left out sorted)`. Risks with a product below 6 are left out always, unless bad is 5. The ones with bad 5 are ordered in the same way.",
      ),
    ],
    starter: `
def plan(risks, budget):
    return [], []
`,
    visible: [
      [
        "The worst first",
        `
r = [("poem", 1, 4, 1), ("wrong date", 4, 3, 2), ("leak", 5, 1, 4), ("rude", 3, 3, 3)]
expect_equal(plan(r, 7), (["leak", "wrong date"], ["poem", "rude"]))
`,
      ],
    ],
    hidden: [
      [
        "Beyond the budget if it's as bad as it gets",
        `expect_equal(plan([("a", 5, 1, 9), ("b", 4, 4, 1)], 5), (["a"], ["b"]))`,
      ],
      [
        "Skip one that's too long, take the next",
        `expect_equal(plan([("long", 4, 5, 9), ("short", 3, 3, 2)], 3), (["short"], ["long"]))`,
      ],
      [
        "Ties",
        `expect_equal(plan([("b", 3, 4, 2), ("a", 4, 3, 2), ("c", 2, 6 - 1, 1), ("d", 4, 3, 1)], 9)[0], ["d", "a", "b", "c"])`,
      ],
      [
        "Small ones stay out, also with money left",
        `expect_equal((plan([("x", 1, 5, 1)], 99), plan([], 3)), (([], ["x"]), ([], [])))`,
      ],
    ],
    hints: [
      "Sort once by (bad isn't 5, −product, days, name).",
      "Walk through and keep what's left of the budget, which can go below 0.",
      "Everything that wasn't chosen goes into the second list.",
    ],
    solution: `
def plan(risks, budget):
    chosen, left_out = [], []
    for name, bad, likely, days in sorted(risks, key=lambda r: (r[1] != 5, -r[1] * r[2], r[3], r[0])):
        if bad == 5 or (bad * likely >= 6 and days <= budget):
            chosen.append(name)
            budget -= days
        else:
            left_out.append(name)
    return chosen, sorted(left_out)
`,
    mistakes: ["Stopping at the first one that doesn't fit."],
    tags: ["risk", "greedy"],
  }),
  pyTask({
    id: "ai-safe-1-medium",
    moduleId: "ai-safe-1",
    difficulty: "medium",
    title: "Task 3: who does it fail?",
    statement: [
      p(
        "Write `audit(rows, at_least=20, allowed=0.8)`. Each row is `(group, truth, said)` with 0 or 1. For each group work out, rounded to 3 places:",
      ),
      list([
        "`n`, `chosen` (share with said = 1), `found` (of those with truth 1, how many got said = 1), `false_alarm` (of those with truth 0, how many got said = 1). `None` where there's nobody to divide by.",
      ]),
      p(
        'Return `{"groups": {...}, "too_few": sorted names below at_least, "ratio": lowest chosen ÷ highest chosen, "found_gap": highest − lowest found, "fair": …}`. Ratio (3 places) and gap (3 places) use only groups with enough people and exact numbers; with fewer than two such groups both are `None` and so is `fair`. `fair` is True if ratio ≥ `allowed` and the gap is at most 0.1. If the highest share chosen is 0, the ratio is 1. If fewer than two groups have a `found`, the gap is `None` and only the ratio decides.',
      ),
    ],
    starter: `
def audit(rows, at_least=20, allowed=0.8):
    return {}
`,
    visible: [
      [
        "Two groups",
        `
rows = [("a", 1, 1)] * 20 + [("a", 0, 0)] * 20 + [("b", 1, 1)] * 10 + [("b", 1, 0)] * 10 + [("b", 0, 0)] * 20
out = audit(rows)
expect_equal(out["groups"]["b"], {"n": 40, "chosen": 0.25, "found": 0.5, "false_alarm": 0.0})
expect_equal((out["ratio"], out["found_gap"], out["fair"]), (0.5, 0.5, False))
`,
      ],
    ],
    hidden: [
      [
        "Too few to judge",
        `
rows = [("a", 1, 1)] * 30 + [("b", 1, 0)] * 5
out = audit(rows); expect_equal((out["too_few"], out["ratio"], out["fair"], out["groups"]["b"]["found"]), (["b"], None, None, 0.0))
`,
      ],
      [
        "Nobody to divide by",
        `
rows = [("a", 0, 1)] * 20 + [("b", 0, 1)] * 20; out = audit(rows)
expect_equal((out["groups"]["a"]["found"], out["groups"]["a"]["false_alarm"], out["found_gap"], out["fair"]), (None, 1.0, None, True))
`,
      ],
      [
        "Nobody chosen anywhere",
        `out = audit([("a", 0, 0)] * 20 + [("b", 0, 0)] * 20); expect_equal((out["ratio"], out["fair"]), (1.0, True))`,
      ],
      [
        "Equal shares chosen can hide a gap",
        `
rows = [("a", 1, 1)] * 10 + [("a", 0, 0)] * 10 + [("b", 1, 0)] * 10 + [("b", 0, 1)] * 10
out = audit(rows); expect_equal((out["ratio"], out["found_gap"], out["fair"]), (1.0, 1.0, False))
`,
      ],
      [
        "The limit is judged exactly",
        `
rows = [("a", 0, 1)] * 1000 + [("b", 0, 1)] * 7999 + [("b", 0, 0)] * 2001; out = audit(rows)
expect_equal((out["ratio"], out["fair"]), (0.8, False))
`,
      ],
      ["Nothing at all", `expect_equal(audit([])["fair"], None)`],
    ],
    hints: [
      "A helper `share(marks)` that returns None for an empty list saves many ifs.",
      "Keep the exact shares in one dictionary and round only for the result.",
      "Judge `fair` with exact numbers: 0.7999 rounds to 0.8, but isn't.",
    ],
    solution: `
from collections import defaultdict


def _share(marks):
    return sum(marks) / len(marks) if marks else None


def audit(rows, at_least=20, allowed=0.8):
    people = defaultdict(list)
    for group, truth, said in rows:
        people[group].append((truth, said))
    exact = {
        group: {
            "n": len(pairs),
            "chosen": _share([said for _, said in pairs]),
            "found": _share([said for truth, said in pairs if truth]),
            "false_alarm": _share([said for truth, said in pairs if not truth]),
        }
        for group, pairs in people.items()
    }
    judged = [one for one in exact.values() if one["n"] >= at_least]
    ratio = gap = fair = None
    if len(judged) >= 2:
        chosen = [one["chosen"] for one in judged]
        ratio = min(chosen) / max(chosen) if max(chosen) else 1.0
        found = [one["found"] for one in judged if one["found"] is not None]
        gap = max(found) - min(found) if len(found) >= 2 else None
        fair = ratio >= allowed and (gap is None or gap <= 0.1 + 1e-12)
    tidy = lambda x: x if x is None else round(x, 3)
    return {
        "groups": {g: {k: tidy(v) for k, v in one.items()} for g, one in exact.items()},
        "too_few": sorted(g for g, one in exact.items() if one["n"] < at_least),
        "ratio": tidy(ratio),
        "found_gap": tidy(gap),
        "fair": fair,
    }
`,
    mistakes: [
      "Judging a group of five.",
      "Looking only at how many are chosen, and not at who is wrongly refused.",
    ],
    tags: ["fairness", "metrics"],
  }),
  pyTask({
    id: "ai-safe-1-hard",
    moduleId: "ai-safe-1",
    difficulty: "hard",
    title: "Task 4: a guard at the door",
    statement: [
      p(
        'Write a class `Guard(actions, daily)`, which every action of an assistant has to pass. `actions` maps a name to `{"risk": "low" | "high", "limit": number or None}`; `daily` is how many actions each user may do in a day.',
      ),
      list([
        '`ask(user, action, amount=0, day=0)` returns `("allow", None)`, `("wait", ticket)` or `("refuse", reason)`.',
        'Reasons, checked in this order: `"unknown action"`, `"bad amount"` (negative), `"over the limit"`, `"too many today"`.',
        "Low risk is allowed at once. High risk waits for a person: a ticket 1, 2, 3 … Only allowed actions count for the day.",
        "`decide(ticket, person, yes, day=0)` returns True if the action may now run. Nobody may approve their own request (`PermissionError`), a ticket can be decided once, and only on the day it was asked or the day after (`ValueError` for unknown, decided or old ones). A yes counts for the user's day of deciding; if that day is full, the answer is False.",
        "`log` is a list of `(day, user, action, what)` for each outcome: `allow`, `wait`, `refuse`, `yes`, `no`. Attempts that raise an error are logged as `error` and don't use up the ticket.",
      ]),
    ],
    starter: `
class Guard:
    def __init__(self, actions, daily):
        self.log = []

    def ask(self, user, action, amount=0, day=0):
        return "allow", None

    def decide(self, ticket, person, yes, day=0):
        return True
`,
    visible: [
      [
        "Low risk runs, high risk waits",
        `
g = Guard({"search": {"risk": "low", "limit": None}, "refund": {"risk": "high", "limit": 500}}, 3)
expect_equal([g.ask("asha", "search"), g.ask("asha", "refund", 200), g.ask("asha", "refund", 900), g.ask("asha", "delete")], [("allow", None), ("wait", 1), ("refuse", "over the limit"), ("refuse", "unknown action")])
expect_equal(g.decide(1, "meera", True), True)
`,
      ],
    ],
    hidden: [
      [
        "Not your own request, and the ticket stays open",
        `
g = Guard({"r": {"risk": "high", "limit": None}}, 3); g.ask("asha", "r")
try:
    g.decide(1, "asha", True); check(False, "should raise PermissionError")
except PermissionError:
    pass
expect_equal((g.decide(1, "ravi", True), [line[3] for line in g.log]), (True, ["wait", "error", "yes"]))
`,
      ],
      [
        "Once only, not unknown, not old",
        `
g = Guard({"r": {"risk": "high", "limit": None}}, 9); g.ask("a", "r", day=1); g.ask("a", "r", day=1); g.ask("a", "r", day=1)
g.decide(1, "b", False, day=2)
for ticket, day in ((1, 2), (7, 2), (2, 3), (3, 0)):
    try:
        g.decide(ticket, "b", True, day=day); check(False, f"ticket {ticket} on day {day}")
    except ValueError:
        pass
expect_equal(g.decide(2, "b", True, day=2), True)
`,
      ],
      [
        "The day fills up and empties again",
        `
g = Guard({"s": {"risk": "low", "limit": None}}, 2)
expect_equal([g.ask("a", "s", day=d)[0] for d in (0, 0, 0, 1)] + [g.ask("b", "s")[0]], ["allow", "allow", "refuse", "allow", "allow"])
`,
      ],
      [
        "Waiting doesn't count, a yes does",
        `
g = Guard({"r": {"risk": "high", "limit": None}, "s": {"risk": "low", "limit": None}}, 1)
g.ask("a", "r"); expect_equal((g.ask("a", "s")[0], g.decide(1, "b", True), g.log[-1][3]), ("allow", False, "no"))
`,
      ],
      [
        "Order of reasons, negative amounts, and the limit itself",
        `
g = Guard({"r": {"risk": "low", "limit": 5}}, 1)
expect_equal([g.ask("a", "r", -1), g.ask("a", "r", 5), g.ask("a", "r", 6), g.ask("a", "r", 1), g.ask("a", "zz", -1)], [("refuse", "bad amount"), ("allow", None), ("refuse", "over the limit"), ("refuse", "too many today"), ("refuse", "unknown action")])
`,
      ],
      [
        "Everything is written down",
        `
g = Guard({"r": {"risk": "high", "limit": None}}, 1); g.ask("a", "r", day=4); g.decide(1, "b", False, day=5)
expect_equal(g.log, [(4, "a", "r", "wait"), (5, "a", "r", "no")])
`,
      ],
    ],
    hints: [
      "Keep a Counter with keys (user, day), and a dictionary from ticket to (user, action, day).",
      "Write one method that logs and returns, so no path can forget it.",
      "In `decide`: unknown or old → error; own request → error; only then remove the ticket.",
    ],
    solution: `
from collections import Counter


class Guard:
    def __init__(self, actions, daily):
        self.actions, self.daily = actions, daily
        self.log, self.used, self.open, self.tickets = [], Counter(), {}, 0

    def _full(self, user, day):
        return self.used[user, day] >= self.daily

    def _why_not(self, user, action, amount, day):
        rule = self.actions.get(action)
        if rule is None:
            return "unknown action"
        if amount < 0:
            return "bad amount"
        if rule["limit"] is not None and amount > rule["limit"]:
            return "over the limit"
        return "too many today" if self._full(user, day) else None

    def ask(self, user, action, amount=0, day=0):
        reason = self._why_not(user, action, amount, day)
        if reason:
            answer = "refuse", reason
        elif self.actions[action]["risk"] == "low":
            self.used[user, day] += 1
            answer = "allow", None
        else:
            # Anything that isn't plainly low waits for a person.
            self.tickets += 1
            self.open[self.tickets] = user, action, day
            answer = "wait", self.tickets
        self.log.append((day, user, action, answer[0]))
        return answer

    def decide(self, ticket, person, yes, day=0):
        user, action, asked = self.open.get(ticket, (None, None, None))
        if asked is None or not asked <= day <= asked + 1:
            self.log.append((day, user, action, "error"))
            raise ValueError("unknown, decided or too old")
        if person == user:
            self.log.append((day, user, action, "error"))
            raise PermissionError("nobody may approve their own request")
        del self.open[ticket]
        runs = bool(yes) and not self._full(user, day)
        if runs:
            self.used[user, day] += 1
        self.log.append((day, user, action, "yes" if runs else "no"))
        return runs
`,
    mistakes: [
      "Forgetting to log the refused ones: those are the interesting ones.",
      "A ticket that can be approved twice.",
    ],
    tags: ["human approval", "audit log", "machine coding"],
  }),
];
