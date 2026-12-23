import { formula, list, p, pyTask, type Built } from "./kit.js";

/** Server only: Tasks 2 to 4 for servers, GPUs, AI products and coding interviews. */

export const startBuiltThree: Built[] = [
  pyTask({
    id: "ai-cld-1-easy",
    moduleId: "ai-cld-1",
    difficulty: "easy",
    title: "Task 2: permissions both ways",
    statement: [
      p(
        'Write `to_number(text)`: `"rwxr-x---"` → `"750"`, and `to_text(number)`: `"644"` → `"rw-r--r--"`. Then `may(text, who, what)`: `who` is `"owner"`, `"group"` or `"other"`, `what` one of `r`, `w`, `x`. Wrong lengths or signs in the wrong place raise `ValueError` in all three.',
      ),
    ],
    starter: `
def to_number(text):
    return ""


def to_text(number):
    return ""


def may(text, who, what):
    return False
`,
    visible: [
      [
        "There and back",
        `expect_equal((to_number("rwxr-x---"), to_text("644"), may("rw-r-----", "group", "r"), may("rw-r-----", "other", "r")), ("750", "rw-r--r--", True, False))`,
      ],
    ],
    hidden: [
      [
        "All 512",
        `expect_equal([to_number(to_text(f"{i:03o}")) for i in range(512)], [f"{i:03o}" for i in range(512)])`,
      ],
      [
        "Refused",
        `
for call in (lambda: to_number("rwx"), lambda: to_number("wrxr-x---"), lambda: to_text("888"), lambda: to_text("75"), lambda: to_number("rwxr-x--?"), lambda: may("rwx", "owner", "r"), lambda: may("rwxrwxrwx", "me", "r"), lambda: may("rwxrwxrwx", "owner", "q")):
    try:
        call(); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
    ],
    hints: [
      "Each group of three is a number: 4 for r, 2 for w, 1 for x.",
      "Compare each sign with the pattern `rwxrwxrwx`: it's either that sign or `-`.",
      "The place for `may` is 3 × (owner 0, group 1, other 2) + (r 0, w 1, x 2).",
    ],
    solution: `
WHOLE = "rwxrwxrwx"


def to_number(text):
    if len(text) != 9 or any(sign not in (full, "-") for sign, full in zip(text, WHOLE)):
        raise ValueError(f"not a permission: {text!r}")
    bits = "".join("0" if sign == "-" else "1" for sign in text)
    return "".join(str(int(bits[i : i + 3], 2)) for i in (0, 3, 6))


def to_text(number):
    if len(number) != 3 or any(digit not in "01234567" for digit in number):
        raise ValueError(f"not a permission: {number!r}")
    bits = "".join(f"{int(digit):03b}" for digit in number)
    return "".join(full if bit == "1" else "-" for bit, full in zip(bits, WHOLE))


def may(text, who, what):
    to_number(text)
    if who not in ("owner", "group", "other") or what not in ("r", "w", "x"):
        raise ValueError("ask for owner, group or other, and r, w or x")
    return text[("owner", "group", "other").index(who) * 3 + "rwx".index(what)] == what
`,
    mistakes: ["Accepting `wrx`: the order is fixed."],
    tags: ["linux", "bits"],
  }),
  pyTask({
    id: "ai-cld-1-medium",
    moduleId: "ai-cld-1",
    difficulty: "medium",
    title: "Task 3: what does the log say?",
    statement: [
      p(
        "Write `incidents(lines, gap=5, at_least=3)`. A line looks like `2026-08-14 03:02:10 ERROR db: timeout after 5000 ms`. Join ERROR lines to one incident if each comes at most `gap` minutes after the one before (over midnight too). Report incidents with at least `at_least` errors:",
      ),
      list([
        '`start` and `end` (`"2026-08-14 03:02:10"`), `errors`, and `cause`: the message of its **first** error, `most`: the most frequent message (ties: the one that came first).',
        "In messages, every run of digits becomes `N`.",
        "Lines that don't have this shape belong to the message before them (a stack trace, for example) and are ignored. Lines may be out of order: sort by time first, equal times keep their order.",
      ]),
    ],
    starter: `
def incidents(lines, gap=5, at_least=3):
    return []
`,
    visible: [
      [
        "One bad night",
        `
lines = ["2026-08-14 02:58:00 ERROR disk full", "2026-08-14 02:59:00 ERROR db: timeout after 5000 ms", "2026-08-14 03:00:10 ERROR db: timeout after 5003 ms", "2026-08-14 03:01:00 INFO ok", "2026-08-14 04:00:00 ERROR alone"]
expect_equal(incidents(lines), [{"start": "2026-08-14 02:58:00", "end": "2026-08-14 03:00:10", "errors": 3, "cause": "disk full", "most": "db: timeout after N ms"}])
`,
      ],
    ],
    hidden: [
      [
        "Exactly the gap still belongs to it",
        `
t = lambda m, s=0: f"2026-01-01 00:{m:02}:{s:02} ERROR x"
expect_equal([len(incidents([t(0), t(5), t(10)])), len(incidents([t(0), t(5), t(10, 1)]))], [1, 0])
`,
      ],
      [
        "Over midnight",
        `expect_equal(incidents(["2026-12-31 23:58:00 ERROR a", "2027-01-01 00:01:00 ERROR a", "2027-01-01 00:02:00 ERROR a"])[0]["end"], "2027-01-01 00:02:00")`,
      ],
      [
        "Stack traces and nonsense",
        `
lines = ["  File x.py ERROR", "2026-01-01 00:00:00 ERROR a", "Traceback ERROR 1", "2026-01-01 00:01:00 ERROR b", "2026-99-01 00:01:00 ERROR c", ""]
expect_equal(incidents(lines, at_least=2)[0]["errors"], 2)
`,
      ],
      [
        "Out of order",
        `
lines = ["2026-01-01 00:02:00 ERROR late", "2026-01-01 00:00:00 ERROR first", "2026-01-01 00:01:00 ERROR late"]
expect_equal((incidents(lines)[0]["cause"], incidents(lines)[0]["most"]), ("first", "late"))
`,
      ],
      [
        "Two incidents, and none",
        `
t = lambda h, m: f"2026-01-01 {h:02}:{m:02}:00 ERROR e{h}"
expect_equal([i["cause"] for i in incidents([t(1, 0), t(1, 1), t(1, 2), t(9, 0), t(9, 1), t(9, 2)])], ["eN", "eN"]); expect_equal(incidents([]), [])
`,
      ],
    ],
    hints: [
      "A pattern with three groups: time, level, message. `datetime.strptime` refuses month 99 with a ValueError.",
      "After sorting, walk once and start a new group whenever the difference is larger than the gap.",
      "`Counter(messages).most_common(1)` keeps the first one on ties.",
    ],
    solution: `
import re
from collections import Counter
from datetime import datetime, timedelta

SHAPE = re.compile(r"(\\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d:\\d\\d) ([A-Z]+) (.*)")


def _errors(lines):
    for line in lines:
        found = SHAPE.fullmatch(line)
        if not found or found[2] != "ERROR":
            continue
        try:
            at = datetime.strptime(found[1], "%Y-%m-%d %H:%M:%S")
        except ValueError:
            continue
        yield at, re.sub(r"\\d+", "N", found[3])


def incidents(lines, gap=5, at_least=3):
    groups = []
    for at, message in sorted(_errors(lines), key=lambda error: error[0]):
        if not groups or at - groups[-1][-1][0] > timedelta(minutes=gap):
            groups.append([])
        groups[-1].append((at, message))
    return [
        {
            "start": str(group[0][0]),
            "end": str(group[-1][0]),
            "errors": len(group),
            "cause": group[0][1],
            "most": Counter(message for _, message in group).most_common(1)[0][0],
        }
        for group in groups
        if len(group) >= at_least
    ]
`,
    mistakes: [
      "Comparing times as texts over midnight.",
      "`5000 ms` and `5003 ms` counted as two different errors.",
    ],
    tags: ["logs", "regex"],
  }),
  pyTask({
    id: "ai-cld-1-hard",
    moduleId: "ai-cld-1",
    difficulty: "hard",
    title: "Task 4: a keeper of processes",
    statement: [
      p(
        'Servers have a program that keeps others alive. Write `Keeper(services)`: `services` maps a name to `{"needs": [names], "retries": number}`. Time comes from outside as whole seconds.',
      ),
      list([
        "`start(now)` starts everything, needs before those that need them, ties by name. It returns the names in that order. A circle or an unknown need raises `ValueError`.",
        "`exited(name, code, now)`: code 0 → `stopped`. Otherwise the service waits 1, 2, 4, 8 … seconds (at most 60) and is started again, until it has failed `retries` + 1 times in a row: then `failed`.",
        "A service that ran for at least 30 seconds before it ended has its failures forgotten first.",
        "If a service isn't running, everything that needs it, also indirectly, is `blocked`, unless it's already `stopped` or `failed`. It starts again (same tick) when all its needs run.",
        "`tick(now)` starts whatever is due and returns the names started, in the order of `start`.",
        '`status()` gives `{name: "running" | "waiting" | "blocked" | "stopped" | "failed"}`. `exited` for a service that isn\'t running raises `ValueError`.',
      ]),
      p(
        "A service that's blocked while running is taken down at once; that isn't a failure of its own and doesn't change its count.",
      ),
    ],
    starter: `
class Keeper:
    def __init__(self, services):
        self.services = services

    def start(self, now):
        return []

    def exited(self, name, code, now): ...

    def tick(self, now):
        return []

    def status(self):
        return {}
`,
    visible: [
      [
        "The database first",
        `
k = Keeper({"web": {"needs": ["db"], "retries": 2}, "db": {"needs": [], "retries": 2}})
expect_equal((k.start(0), k.status()), (["db", "web"], {"web": "running", "db": "running"}))
`,
      ],
      [
        "Down, wait, up again",
        `
k = Keeper({"web": {"needs": ["db"], "retries": 2}, "db": {"needs": [], "retries": 2}}); k.start(0); k.exited("db", 1, 5)
expect_equal(k.status(), {"web": "blocked", "db": "waiting"}); expect_equal((k.tick(5), k.tick(6)), ([], ["db", "web"]))
`,
      ],
    ],
    hidden: [
      [
        "Waits double, then it gives up",
        `
k = Keeper({"a": {"needs": [], "retries": 2}}); k.start(0); seen = []
now = 0
for wait in (1, 2):
    k.exited("a", 1, now); seen.append((k.tick(now + wait - 1), k.tick(now + wait))); now += wait
k.exited("a", 1, now); expect_equal((seen, k.status(), k.tick(now + 500)), ([([], ["a"]), ([], ["a"])], {"a": "failed"}, []))
`,
      ],
      [
        "Thirty good seconds and all is forgotten",
        `
k = Keeper({"a": {"needs": [], "retries": 1}}); k.start(0); k.exited("a", 1, 1); k.tick(2); k.exited("a", 1, 32)
expect_equal((k.status(), k.tick(33)), ({"a": "waiting"}, ["a"])); k.exited("a", 1, 40); expect_equal(k.status(), {"a": "failed"})
`,
      ],
      [
        "Ended on purpose stays down, and blocks",
        `
k = Keeper({"a": {"needs": [], "retries": 1}, "b": {"needs": ["a"], "retries": 1}, "c": {"needs": ["b"], "retries": 1}}); k.start(0); k.exited("a", 0, 1)
expect_equal((k.status(), k.tick(99)), ({"a": "stopped", "b": "blocked", "c": "blocked"}, []))
`,
      ],
      [
        "Failed stays failed while its need is away",
        `
k = Keeper({"a": {"needs": [], "retries": 5}, "b": {"needs": ["a"], "retries": 0}}); k.start(0); k.exited("b", 1, 1); k.exited("a", 1, 2)
expect_equal((k.status(), k.tick(3)), ({"a": "waiting", "b": "failed"}, ["a"]))
`,
      ],
      [
        "Waiting and then blocked: up when the need is back",
        `
k = Keeper({"a": {"needs": [], "retries": 5}, "b": {"needs": ["a"], "retries": 5}}); k.start(0); k.exited("b", 1, 1); k.exited("a", 1, 1)
expect_equal((k.status()["b"], k.tick(2)), ("blocked", ["a", "b"]))
`,
      ],
      [
        "At most 60 seconds",
        `
k = Keeper({"a": {"needs": [], "retries": 99}}); k.start(0); now = 0
for i in range(8):
    k.exited("a", 1, now); now += min(60, 2 ** i); expect_equal(k.tick(now), ["a"])
`,
      ],
      [
        "Circles, unknown needs and wrong exits",
        `
for bad in ({"a": {"needs": ["b"], "retries": 1}, "b": {"needs": ["a"], "retries": 1}}, {"a": {"needs": ["zz"], "retries": 1}}):
    try:
        Keeper(bad).start(0); check(False, "should raise ValueError")
    except ValueError:
        pass
k = Keeper({"a": {"needs": [], "retries": 1}}); k.start(0); k.exited("a", 0, 1)
try:
    k.exited("a", 1, 2); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
    ],
    hints: [
      "Work out the order once in `start` and keep it. All lists you return follow it.",
      "Keep for each: state, started at, failures, due at. After an exit, walk through the order: whoever has a need that isn't running becomes blocked.",
      "In `tick`, walk through the order once: start it if it's waiting and due, or blocked, and all its needs run. Since needs come first, a whole chain comes up in one tick.",
    ],
    solution: `
class Keeper:
    def __init__(self, services):
        self.services, self.order = services, []
        self.state, self.since = {}, {}
        self.failures, self.due = dict.fromkeys(services, 0), {}

    def _sorted(self):
        order = []
        if any(need not in self.services for one in self.services.values() for need in one["needs"]):
            raise ValueError("a need isn't there")
        while len(order) < len(self.services):
            ready = [
                name for name, one in self.services.items()
                if name not in order and all(need in order for need in one["needs"])
            ]
            if not ready:
                raise ValueError("the needs go round in a circle")
            order.append(min(ready))
        return order

    def _needs_run(self, name):
        return all(self.state.get(need) == "running" for need in self.services[name]["needs"])

    def _up(self, name, now):
        self.state[name], self.since[name] = "running", now

    def start(self, now):
        self.order = self._sorted()
        for name in self.order:
            self._up(name, now)
        return list(self.order)

    def exited(self, name, code, now):
        if self.state.get(name) != "running":
            raise ValueError(f"{name} isn't running")
        if code == 0:
            self.state[name] = "stopped"
        else:
            if now - self.since[name] >= 30:
                self.failures[name] = 0
            self.failures[name] += 1
            if self.failures[name] > self.services[name]["retries"]:
                self.state[name] = "failed"
            else:
                self.state[name] = "waiting"
                self.due[name] = now + min(60, 2 ** (self.failures[name] - 1))
        for other in self.order:
            if self.state[other] in ("running", "waiting") and not self._needs_run(other):
                self.state[other] = "blocked"

    def tick(self, now):
        started = []
        for name in self.order:
            waited = self.state[name] == "waiting" and now >= self.due[name]
            if (waited or self.state[name] == "blocked") and self._needs_run(name):
                self._up(name, now)
                started.append(name)
        return started

    def status(self):
        return dict(self.state)
`,
    mistakes: [
      "Restarting a broken service at once, a thousand times a minute.",
      "Punishing a service because its database was away.",
    ],
    tags: ["supervisor", "backoff", "machine coding"],
  }),

  pyTask({
    id: "ai-dlo-1-easy",
    moduleId: "ai-dlo-1",
    difficulty: "easy",
    title: "Task 2: work or waiting?",
    statement: [
      p(
        "Write `matmul(rows, middle, columns, bytes_each=4, tflops=100, gb_per_s=1000)`: multiplying a (rows × middle) table with a (middle × columns) one takes 2 × rows × middle × columns operations and touches all three tables.",
      ),
      p(
        'Return `{"work_ms", "fetch_ms", "held_back_by", "use"}`: both times rounded to 4 places, `"work"` or `"memory"` (work on a tie), and the share of the total time (the larger of the two) in which the card calculates, rounded to 2 places. 1 TFLOPS = 10¹² operations a second, 1 GB = 10⁹ bytes.',
      ),
    ],
    starter: `
def matmul(rows, middle, columns, bytes_each=4, tflops=100, gb_per_s=1000):
    return {}
`,
    visible: [
      [
        "The large one from the lesson",
        `expect_equal(matmul(4000, 4000, 4000), {"work_ms": 1.28, "fetch_ms": 0.192, "held_back_by": "work", "use": 1.0})`,
      ],
    ],
    hidden: [
      [
        "A single column mostly waits",
        `
out = matmul(4000, 4000, 1); expect_equal((out["held_back_by"], out["work_ms"], out["use"]), ("memory", 0.0003, 0.0))
`,
      ],
      [
        "Half precision halves the fetching",
        `expect_equal(matmul(4000, 4000, 1, bytes_each=2)["fetch_ms"], 0.032)`,
      ],
      [
        "Rows, middle and columns aren't the same",
        `expect_equal(matmul(10**4, 100, 1000)["fetch_ms"], 0.0444)`,
      ],
      ["A share in between", `expect_equal(matmul(400, 400, 400)["use"], 0.67)`],
    ],
    hints: [
      "Numbers touched: rows × middle + middle × columns + rows × columns.",
      "Milliseconds = operations ÷ (tflops × 10¹²) × 1000.",
      "The share is work ÷ max(work, fetch), from the exact numbers.",
    ],
    solution: `
def matmul(rows, middle, columns, bytes_each=4, tflops=100, gb_per_s=1000):
    touched = rows * middle + middle * columns + rows * columns
    work = 2 * rows * middle * columns / (tflops * 1e12) * 1000
    fetch = touched * bytes_each / (gb_per_s * 1e9) * 1000
    return {
        "work_ms": round(work, 4),
        "fetch_ms": round(fetch, 4),
        "held_back_by": "work" if work >= fetch else "memory",
        "use": round(work / max(work, fetch), 2),
    }
`,
    mistakes: ["Forgetting the result table: it has to be written as well."],
    tags: ["gpu", "roofline"],
  }),
  pyTask({
    id: "ai-dlo-1-medium",
    moduleId: "ai-dlo-1",
    difficulty: "medium",
    title: "Task 3: the largest batch that fits",
    statement: [
      p(
        'Write `memory(model, batch, precision="fp32", optimizer="adam", checkpoint=False)`: the gigabytes (10⁹ bytes) that training needs, rounded to 2 places. `model` is `{"parameters", "activations"}`: numbers in all, and numbers kept for **each** example.',
      ),
      list([
        "Weights and gradients: parameters × bytes each. Bytes: `fp32` 4, `fp16` and `bf16` 2.",
        "Optimiser: `adam` keeps 2 extra numbers for each parameter, `momentum` 1, `sgd` none. Always 4 bytes. With half precision there's also a 4-byte master copy of the weights.",
        "Activations: batch × activations × bytes. With `checkpoint`, only a third of them is kept.",
        "0.8 GB for the system on top.",
      ]),
      p(
        'Then `largest(model, card_gb, …same options)`: the largest batch from 1 on that fits, **exact** and not rounded, or 0. And `advice(model, card_gb, wanted)`: the first of these that reaches `wanted`: `"as it is"` (fp32), `"bf16"`, `"bf16 + checkpoint"`, otherwise `("smaller batches", steps)` with the number of steps to add up to reach `wanted` with bf16 + checkpoint, or `"more cards"` if not even one example fits. All with adam.',
      ),
    ],
    starter: `
def memory(model, batch, precision="fp32", optimizer="adam", checkpoint=False):
    return 0.0


def largest(model, card_gb, precision="fp32", optimizer="adam", checkpoint=False):
    return 0


def advice(model, card_gb, wanted):
    return "as it is"
`,
    visible: [
      [
        "100 million parameters",
        `
m = {"parameters": 100_000_000, "activations": 50_000_000}
expect_equal((memory(m, 8), memory(m, 8, "bf16"), largest(m, 16), largest(m, 16, "bf16")), (4.0, 3.2, 68, 136))
`,
      ],
    ],
    hidden: [
      [
        "Optimisers",
        `m = {"parameters": 10**9, "activations": 0}; expect_equal([memory(m, 1, optimizer=o) for o in ("sgd", "momentum", "adam")], [8.8, 12.8, 16.8])`,
      ],
      [
        "Checkpointing keeps a third",
        `m = {"parameters": 0, "activations": 3 * 10**8}; expect_equal((memory(m, 10), memory(m, 10, checkpoint=True)), (12.8, 4.8))`,
      ],
      [
        "It doesn't fit at all",
        `m = {"parameters": 10**10, "activations": 1}; expect_equal((largest(m, 24), advice(m, 24, 8)), (0, "more cards"))`,
      ],
      [
        "Exactly full still fits",
        `m = {"parameters": 0, "activations": 25 * 10**7}; expect_equal(largest(m, 8.8), 8)`,
      ],
      [
        "Advice goes step by step",
        `
m = {"parameters": 10**8, "activations": 5 * 10**7}
expect_equal([advice(m, 16, w) for w in (60, 100, 400, 1000)], ["as it is", "bf16", "bf16 + checkpoint", ("smaller batches", 3)])
`,
      ],
    ],
    hints: [
      "Write one function for the part that doesn't depend on the batch and one for each example. Then `largest` is a division.",
      "Floats: 8.8 − 0.8 can be 7.999…. Work in whole bytes, or add a tiny 1e-9 before you round down.",
      "Steps = wanted ÷ largest, rounded up.",
    ],
    solution: `
from math import ceil, floor

BYTES = {"fp32": 4, "fp16": 2, "bf16": 2}
EXTRA = {"adam": 2, "momentum": 1, "sgd": 0}


def _parts(model, precision, optimizer, checkpoint):
    """(GB that are always there, GB for each example)"""
    each = BYTES[precision]
    per_parameter = 2 * each + 4 * EXTRA[optimizer] + (4 if each < 4 else 0)
    example = model["activations"] * each * (1 / 3 if checkpoint else 1)
    return 0.8 + model["parameters"] * per_parameter / 1e9, example / 1e9


def memory(model, batch, precision="fp32", optimizer="adam", checkpoint=False):
    fixed, example = _parts(model, precision, optimizer, checkpoint)
    return round(fixed + batch * example, 2)


def largest(model, card_gb, precision="fp32", optimizer="adam", checkpoint=False):
    fixed, example = _parts(model, precision, optimizer, checkpoint)
    return max(0, floor((card_gb - fixed) / example + 1e-9))


def advice(model, card_gb, wanted):
    ways = (("as it is", {}), ("bf16", {"precision": "bf16"}),
            ("bf16 + checkpoint", {"precision": "bf16", "checkpoint": True}))
    for name, options in ways:
        fits = largest(model, card_gb, **options)
        if fits >= wanted:
            return name
    return ("smaller batches", ceil(wanted / fits)) if fits else "more cards"
`,
    mistakes: [
      "Forgetting the optimiser: with Adam it's as large as weights and gradients together.",
      "Half precision doesn't halve everything.",
    ],
    tags: ["gpu memory", "mixed precision"],
  }),
  pyTask({
    id: "ai-dlo-1-hard",
    moduleId: "ai-dlo-1",
    difficulty: "hard",
    title: "Task 4: find the bottleneck in a trace",
    statement: [
      p(
        'A profiler writes events `(name, lane, start, end)` in ms, with lanes `"cpu"`, `"bridge"` and `"gpu"`. Events of one lane may overlap (several loaders). Write `report(events)`:',
      ),
      list([
        "`length`: from the first start to the last end. `busy`: for each of the three lanes, the share of the length in which **at least one** event runs (2 places).",
        '`gpu_waits`: for each stretch without a gpu event, find whose fault it is: the lane with the most busy time inside that stretch (`cpu` before `bridge` on a tie, `"nobody"` if both are idle). Return `{lane: ms}` with the sums, without zeros.',
        "`top`: the three names with the most total time (their events simply added up), as `(name, ms)`, ties by name.",
        "`limit`: how many times as fast it could be at best if the gpu never waited: length ÷ gpu busy time (2 places), or `None` without gpu time.",
      ]),
      p("No events: `ValueError`. An event that ends before it starts too."),
    ],
    starter: `
def report(events):
    return {}
`,
    visible: [
      [
        "The card waits for the loader",
        `
out = report([("load", "cpu", 0, 60), ("copy", "bridge", 60, 70), ("train", "gpu", 70, 100)])
expect_equal(out, {"length": 100, "busy": {"cpu": 0.6, "bridge": 0.1, "gpu": 0.3}, "gpu_waits": {"cpu": 70}, "top": [("load", 60), ("train", 30), ("copy", 10)], "limit": 3.33})
`,
      ],
    ],
    hidden: [
      [
        "Overlaps count once",
        `expect_equal(report([("a", "cpu", 0, 60), ("b", "cpu", 30, 80), ("g", "gpu", 80, 100)])["busy"], {"cpu": 0.8, "bridge": 0.0, "gpu": 0.2})`,
      ],
      [
        "Each gap has its own reason",
        `
out = report([("g", "gpu", 0, 10), ("c", "bridge", 10, 30), ("g", "gpu", 30, 40), ("l", "cpu", 40, 90), ("g", "gpu", 90, 100), ("x", "cpu", 105, 105), ("g", "gpu", 110, 120)])
expect_equal(out["gpu_waits"], {"bridge": 20, "cpu": 50, "nobody": 10})
`,
      ],
      [
        "A tie, and gaps at both ends",
        `
out = report([("l", "cpu", 0, 10), ("c", "bridge", 10, 20), ("g", "gpu", 20, 30), ("s", "cpu", 30, 45)]); expect_equal(out["gpu_waits"], {"cpu": 35})
`,
      ],
      [
        "It doesn't have to begin at 0, nor in order",
        `
out = report([("g", "gpu", 150, 200), ("l", "cpu", 100, 150)]); expect_equal((out["length"], out["busy"]["gpu"], out["limit"]), (100, 0.5, 2.0))
`,
      ],
      [
        "No card at all",
        `out = report([("l", "cpu", 0, 10)]); expect_equal((out["limit"], out["gpu_waits"], out["busy"]["gpu"]), (None, {"cpu": 10}, 0.0))`,
      ],
      [
        "Three names, added up, ties by name",
        `
out = report([(n, "cpu", i, i + 5) for i, n in enumerate("dcbad")] + [("e", "gpu", 0, 1)]); expect_equal(out["top"], [("d", 10), ("a", 5), ("b", 5)])
`,
      ],
      [
        "Refused",
        `
for bad in ([], [("a", "cpu", 5, 4)]):
    try:
        report(bad); check(False, "should raise ValueError")
    except ValueError:
        pass
`,
      ],
      [
        "A long trace is quick",
        `
import time; s = time.time(); n = 30000
out = report([("g", "gpu", 10 * i, 10 * i + 5) for i in range(n)] + [("l", "cpu", 10 * i + 5, 10 * i + 9) for i in range(n)])
check(time.time() - s < 3, "don't compare every gap with every event"); expect_equal(out["gpu_waits"]["cpu"], 5 * (n - 1) + 4)
`,
      ],
    ],
    hints: [
      "Join the overlapping events of each lane first: sort by start, and lengthen the last one or begin a new one.",
      "Gaps of the gpu lie between its joined events, plus one before and one after.",
      "Both lists are sorted, so walk along with an index: skip events that end before the gap starts. That way it takes one walk.",
    ],
    solution: `
from collections import Counter, defaultdict

LANES = ("cpu", "bridge", "gpu")


def _join(spans):
    out = []
    for start, end in sorted(spans):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        elif end > start:
            out.append([start, end])
    return out


def _inside(gaps, spans):
    """For each gap, how much of it these spans cover. Both sorted, so one walk is enough."""
    out, i = [], 0
    for start, end in gaps:
        while i < len(spans) and spans[i][1] <= start:
            i += 1
        covered, j = 0, i
        while j < len(spans) and spans[j][0] < end:
            covered += min(end, spans[j][1]) - max(start, spans[j][0])
            j += 1
        out.append(covered)
    return out


def report(events):
    if not events or any(end < start for _, _, start, end in events):
        raise ValueError("no events, or one that ends before it starts")
    first, last = min(e[2] for e in events), max(e[3] for e in events)
    lanes, names = defaultdict(list), Counter()
    for name, lane, start, end in events:
        lanes[lane].append((start, end))
        names[name] += end - start
    joined = {lane: _join(lanes[lane]) for lane in LANES}
    time = {lane: sum(end - start for start, end in joined[lane]) for lane in LANES}

    edges = [first, *(x for span in joined["gpu"] for x in span), last]
    gaps = [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b > a]
    waits = Counter()
    for (start, end), cpu, bridge in zip(gaps, _inside(gaps, joined["cpu"]), _inside(gaps, joined["bridge"])):
        who = "nobody" if not cpu and not bridge else "cpu" if cpu >= bridge else "bridge"
        waits[who] += end - start
    length = last - first
    return {
        "length": length,
        "busy": {lane: round(time[lane] / length, 2) if length else 0.0 for lane in LANES},
        "gpu_waits": dict(waits),
        "top": sorted(names.items(), key=lambda one: (-one[1], one[0]))[:3],
        "limit": round(length / time["gpu"], 2) if time["gpu"] else None,
    }
`,
    mistakes: [
      "Adding up overlapping loaders: more than 100% busy.",
      "Forgetting the wait before the first step.",
    ],
    tags: ["profiling", "intervals"],
  }),

  pyTask({
    id: "ai-pm-1-easy",
    moduleId: "ai-pm-1",
    difficulty: "easy",
    title: "Task 2: which step of the ladder?",
    statement: [
      p(
        "Write `suggest(idea)`: `idea` is a dictionary with True/False for `can_avoid`, `fields`, `rule`, `examples`, `free_text`, `must_be_right`, `can_undo`. Missing ones count as False. Return the first that fits:",
      ),
      list([
        '`can_avoid` → `"change the process"`',
        '`fields` → `"a form"`',
        '`rule` → `"a rule"`',
        '`must_be_right` and not `can_undo` → `"a person, with help"`',
        '`examples` → `"a classical model"`, `free_text` → `"a language model"`',
        'otherwise `"find out more"`',
      ]),
      p(
        "If the answer is one of the two models and mistakes can't be undone, add `\" with a check\"`. An unknown key raises `ValueError`, so a typing mistake doesn't go unnoticed.",
      ),
    ],
    starter: `
def suggest(idea):
    return "a language model"
`,
    visible: [
      [
        "Climb only if you must",
        `
expect_equal([suggest({"rule": True, "free_text": True}), suggest({"examples": True, "can_undo": True}), suggest({"free_text": True})], ["a rule", "a classical model", "a language model with a check"])
`,
      ],
    ],
    hidden: [
      [
        "The dangerous one",
        `expect_equal([suggest({"examples": True, "must_be_right": True}), suggest({"examples": True, "must_be_right": True, "can_undo": True})], ["a person, with help", "a classical model"])`,
      ],
      [
        "Everything True, and nothing",
        `expect_equal((suggest(dict.fromkeys(["can_avoid", "fields", "rule", "examples", "free_text", "must_be_right", "can_undo"], True)), suggest({})), ("change the process", "find out more"))`,
      ],
      [
        "A rule that must be right is fine",
        `expect_equal(suggest({"rule": True, "must_be_right": True}), "a rule")`,
      ],
      [
        "Typing mistakes",
        `
try:
    suggest({"exampels": True}); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
    ],
    hints: [
      "Check the keys first: `set(idea) - KNOWN`.",
      "The order of the ifs is the ladder.",
      "Add the check at the end, in one place.",
    ],
    solution: `
KNOWN = {"can_avoid", "fields", "rule", "examples", "free_text", "must_be_right", "can_undo"}


def suggest(idea):
    if set(idea) - KNOWN:
        raise ValueError(f"unknown: {sorted(set(idea) - KNOWN)}")
    is_ = lambda key: bool(idea.get(key))
    if is_("can_avoid"):
        return "change the process"
    if is_("fields"):
        return "a form"
    if is_("rule"):
        return "a rule"
    if is_("must_be_right") and not is_("can_undo"):
        return "a person, with help"
    model = "a classical model" if is_("examples") else "a language model" if is_("free_text") else ""
    if not model:
        return "find out more"
    return model if is_("can_undo") else model + " with a check"
`,
    mistakes: ["Asking about models before rules."],
    tags: ["product", "decisions"],
  }),
  pyTask({
    id: "ai-pm-1-medium",
    moduleId: "ai-pm-1",
    difficulty: "medium",
    title: "Task 3: when should a person look?",
    statement: [
      p(
        "A model gives each case a confidence. Above a limit it acts alone, below it a person decides (always right). `cases` is a list of `(confidence, was the model right?)`. Write `best_limit(cases, gain, damage, person_cost)`: for each limit, cases with confidence **≥ limit** are done by the model.",
      ),
      list([
        "The model right: + gain. Wrong: − damage. A person: + gain − person_cost.",
        "Try each confidence that occurs, and `None` for “a person does all”. Return the limit with the highest total, and among equals the one with **less** work for people.",
      ]),
      p(
        'Return `{"limit", "total", "alone", "errors"}`: `alone` is the share the model does alone (2 places), `errors` its mistakes. No cases: `ValueError`.',
      ),
    ],
    starter: `
def best_limit(cases, gain, damage, person_cost):
    return {}
`,
    visible: [
      [
        "The unsure ones go to a person",
        `
cases = [(0.9, True), (0.8, True), (0.7, True), (0.6, False), (0.5, False)]
expect_equal(best_limit(cases, 10, 50, 4), {"limit": 0.7, "total": 42, "alone": 0.6, "errors": 0})
`,
      ],
    ],
    hidden: [
      [
        "If mistakes are cheap, the model does it all",
        `
cases = [(0.9, True), (0.5, True), (0.4, False), (0.3, True)]
expect_equal(best_limit(cases, 10, 1, 9)["limit"], 0.3)
`,
      ],
      [
        "If it's never right, people do it",
        `expect_equal(best_limit([(0.9, False), (0.8, False)], 10, 50, 4), {"limit": None, "total": 12, "alone": 0.0, "errors": 0})`,
      ],
      [
        "Equal confidences stay together",
        `
cases = [(0.8, True), (0.8, False), (0.8, True)]
expect_equal(best_limit(cases, 10, 1, 5), {"limit": 0.8, "total": 19, "alone": 1.0, "errors": 1})
`,
      ],
      [
        "Equal totals: less work for people",
        `expect_equal(best_limit([(0.9, True), (0.5, True)], 10, 5, 0)["limit"], 0.5)`,
      ],
      [
        "100,000 cases are quick",
        `
import random, time
rng = random.Random(1); cases = []
for _ in range(100_000):
    c = rng.random(); cases.append((c, rng.random() < c))
s = time.time(); out = best_limit(cases, 10, 40, 6); check(time.time() - s < 2, "sort once, then walk"); check(0.8 < out["limit"] < 0.96, "it should trust the model above about 0.88", None, out["limit"])
`,
      ],
      [
        "Nothing to go by",
        `
try:
    best_limit([], 1, 1, 1); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
    ],
    hints: [
      "Begin with “a person does all”: n × (gain − person_cost).",
      "Sort by confidence from high to low and hand one case after another to the model: the total changes by person_cost if it's right, and by person_cost − gain − damage if it's wrong.",
      "Only look at the total after the last case of equal confidence. With `>=` instead of `>`, the later limit wins on a tie.",
    ],
    solution: `
def best_limit(cases, gain, damage, person_cost):
    if not cases:
        raise ValueError("no cases to learn from")
    ordered = sorted(cases, key=lambda case: -case[0])
    total, errors = len(cases) * (gain - person_cost), 0
    best = (total, None, 0, 0)
    for i, (confidence, right) in enumerate(ordered, 1):
        total += person_cost if right else person_cost - gain - damage
        errors += not right
        last = i == len(ordered) or ordered[i][0] != confidence
        if last and total >= best[0]:
            best = (total, confidence, i, errors)
    total, limit, alone, errors = best
    return {"limit": limit, "total": total, "alone": round(alone / len(cases), 2), "errors": errors}
`,
    mistakes: [
      "Cutting between two cases with the same confidence.",
      "Working out each limit from the start: n² steps.",
    ],
    tags: ["thresholds", "human in the loop"],
  }),
  pyTask({
    id: "ai-pm-1-hard",
    moduleId: "ai-pm-1",
    difficulty: "hard",
    title: "Task 4: simulate the business case",
    statement: [
      p(
        "A business case with single numbers hides its doubt. Write `simulate(case, runs, rng)`: each entry of `case` is a number or a `(low, high)` pair. For each run, draw every pair with `rng.uniform(low, high)`, in the **alphabetical order of the names**, then work out the result after 12 months:",
      ),
      formula(
        "12 × (cases × right × gain − cases × (1 − right) × damage − cases × each − monthly) − build",
      ),
      p(
        'Return `{"low", "middle", "high", "loss"}`: the 10th, 50th and 90th percentile, rounded to whole rupees, and the share of runs below 0 (2 places). Percentile q of sorted values: place ⌈q × n⌉, counted from 1.',
      ),
      p(
        "Then `what_matters(case)`: for each pair, set it to low and to high while all others are at their middle. Return `(name, difference)` with the absolute difference of the results (rounded), the largest first, ties by name. That's the number to find out first.",
      ),
      p(
        "Names: `cases`, `right`, `gain`, `damage`, `each`, `monthly`, `build`. A missing or unknown one, low above high, or a `right` outside 0 to 1 raises `ValueError`, in both functions.",
      ),
    ],
    starter: `
def simulate(case, runs, rng):
    return {}


def what_matters(case):
    return []
`,
    visible: [
      [
        "Without doubt, all three are the same",
        `
import random
case = {"cases": 1000, "right": 0.9, "gain": 20, "damage": 50, "each": 1, "monthly": 2000, "build": 60000}
expect_equal(simulate(case, 10, random.Random(1)), {"low": 60000, "middle": 60000, "high": 60000, "loss": 0.0})
`,
      ],
      [
        "What to find out first",
        `
case = {"cases": (900, 1100), "right": (0.8, 1.0), "gain": 20, "damage": 50, "each": 1, "monthly": 2000, "build": 60000}
expect_equal(what_matters(case), [("right", 168000), ("cases", 28800)])
`,
      ],
    ],
    hidden: [
      [
        "Drawn in alphabetical order",
        `
class Dice:
    def __init__(self): self.asked = []
    def uniform(self, a, b): self.asked.append((a, b)); return b
d = Dice(); case = {"right": (0.5, 0.9), "cases": (1, 1000), "gain": 20, "damage": 50, "each": 1, "monthly": 2000, "build": 60000}
out = simulate(case, 2, d); expect_equal((d.asked, out["middle"]), ([(1, 1000), (0.5, 0.9)] * 2, 60000))
`,
      ],
      [
        "Percentiles and the share of losses",
        `
class Row:
    def __init__(self): self.values = iter(range(10, 110, 10))
    def uniform(self, a, b): return next(self.values)
case = {"cases": 0, "right": 1, "gain": 0, "damage": 0, "each": 0, "monthly": 0, "build": (0, 999)}
expect_equal(simulate(case, 10, Row()), {"low": -100, "middle": -60, "high": -20, "loss": 1.0})
`,
      ],
      [
        "Real doubt has a wide range",
        `
import random
case = {"cases": (5000, 9000), "right": (0.75, 0.95), "gain": 15, "damage": 60, "each": 0.5, "monthly": 20000, "build": 300000}
out = simulate(case, 4000, random.Random(7)); check(out["low"] < 0 < out["high"] and 0.6 < out["loss"] < 0.85, "it loses money about three times in four", None, out)
`,
      ],
      [
        "Refused",
        `
import random
good = {"cases": 1, "right": 0.5, "gain": 1, "damage": 1, "each": 1, "monthly": 1, "build": 1}
bads = [{k: v for k, v in good.items() if k != "gain"}, good | {"extra": 1}, good | {"gain": (5, 2)}, good | {"right": (0.5, 1.2)}, good | {"right": -1}]
for bad in bads:
    for call in (lambda: simulate(bad, 5, random.Random(0)), lambda: what_matters(bad)):
        try:
            call(); check(False, f"should refuse {bad}")
        except ValueError:
            pass
`,
      ],
      [
        "Nothing in doubt",
        `expect_equal(what_matters({"cases": 1, "right": 0.5, "gain": 1, "damage": 1, "each": 1, "monthly": 1, "build": 1}), [])`,
      ],
    ],
    hints: [
      "Turn each entry into a pair first and check it: a plain number is (x, x), but remember that it wasn't a pair, so nothing is drawn for it.",
      "One function `result(values)` for the formula, used by both.",
      "Percentile: `values[ceil(q * n) - 1]`. Take care of floats: `ceil(0.9 * 10)` is 9, but `0.1 * 30` is 3.0000000000000004. Subtract 1e-9 first.",
    ],
    solution: `
from math import ceil

NAMES = {"cases", "right", "gain", "damage", "each", "monthly", "build"}


def _pairs(case):
    if set(case) != NAMES:
        raise ValueError(f"needs exactly {sorted(NAMES)}")
    pairs = {name: value if isinstance(value, tuple) else (value, value) for name, value in case.items()}
    if any(low > high for low, high in pairs.values()):
        raise ValueError("low is above high")
    if pairs["right"][0] < 0 or pairs["right"][1] > 1:
        raise ValueError("right must be from 0 to 1")
    return pairs


def _result(v):
    month = v["cases"] * (v["right"] * v["gain"] - (1 - v["right"]) * v["damage"] - v["each"])
    return 12 * (month - v["monthly"]) - v["build"]


def simulate(case, runs, rng):
    pairs = _pairs(case)
    results = []
    for _ in range(runs):
        results.append(_result({
            name: rng.uniform(*pairs[name]) if isinstance(case[name], tuple) else case[name]
            for name in sorted(pairs)
        }))
    results.sort()
    at = lambda q: round(results[ceil(q * runs - 1e-9) - 1])
    return {
        "low": at(0.1), "middle": at(0.5), "high": at(0.9),
        "loss": round(sum(result < 0 for result in results) / runs, 2),
    }


def what_matters(case):
    pairs = _pairs(case)
    middle = {name: (low + high) / 2 for name, (low, high) in pairs.items()}
    out = []
    for name, value in case.items():
        if isinstance(value, tuple):
            low, high = (_result(middle | {name: end}) for end in value)
            out.append((name, round(abs(high - low))))
    return sorted(out, key=lambda one: (-one[1], one[0]))
`,
    mistakes: [
      "Showing one number where there's a range.",
      "Drawing in the order of the dictionary, so two people get different results.",
    ],
    tags: ["monte carlo", "business case"],
  }),

  pyTask({
    id: "ai-code-1-easy",
    moduleId: "ai-code-1",
    difficulty: "easy",
    title: "Task 2: the first one that's alone",
    statement: [
      p(
        "Write `first_alone(items)`: the place of the first item that appears exactly once, or −1. Items can be anything that can be a dictionary key. Then `first_twice(items)`: the item whose **second** appearance comes earliest, or `None`. Both in n steps.",
      ),
    ],
    examples: [
      { input: 'first_alone("aabbcd")', output: "4" },
      { input: "first_twice([5, 1, 3, 1, 5])", output: "1" },
    ],
    starter: `
def first_alone(items):
    return -1


def first_twice(items):
    return None
`,
    visible: [
      ["Both", `expect_equal((first_alone("aabbcd"), first_twice([5, 1, 3, 1, 5])), (4, 1))`],
    ],
    hidden: [
      [
        "Nobody alone, nobody twice, nothing",
        `expect_equal((first_alone("abab"), first_twice([1, 2]), first_alone([]), first_twice([])), (-1, None, -1, None))`,
      ],
      [
        "0, None and tuples are items too",
        `expect_equal((first_alone([0, None, 0]), first_twice([(1, 2), 0, 0, (1, 2)])), (1, 0))`,
      ],
      [
        "Quick for 200,000",
        `
import time; s = time.time(); n = 200_000; expect_equal(first_alone(list(range(n)) + list(range(n - 1))), n - 1); check(time.time() - s < 1.5, "one look for each item")
`,
      ],
    ],
    hints: [
      "`Counter(items)` first, then a second walk.",
      "For `first_twice`, a set and one walk are enough.",
      "`items.count(x)` inside a loop is n² steps.",
    ],
    solution: `
from collections import Counter


def first_alone(items):
    counts = Counter(items)
    return next((i for i, item in enumerate(items) if counts[item] == 1), -1)


def first_twice(items):
    seen = set()
    for item in items:
        if item in seen:
            return item
        seen.add(item)
    return None
`,
    mistakes: ["`items.count` in a loop."],
    tags: ["hashing", "warm-up"],
  }),
  pyTask({
    id: "ai-code-1-medium",
    moduleId: "ai-code-1",
    difficulty: "medium",
    title: "Task 3: stretches with a given sum",
    statement: [
      p(
        "Write `count_stretches(numbers, goal)`: how many stretches of neighbours add up to `goal`? Numbers can be negative. Then `longest_stretch(numbers, goal)`: `(start, end)` of the longest one (end not included), the first one on ties, or `None`. Both in n steps.",
      ),
    ],
    examples: [
      {
        input: "count_stretches([1, 2, 3, -3, 3], 3)",
        output: "5",
        explanation: "[1, 2], [3], [3, -3, 3], [3], and [1, 2, 3, -3]",
      },
    ],
    starter: `
def count_stretches(numbers, goal):
    return 0


def longest_stretch(numbers, goal):
    return None
`,
    visible: [
      [
        "The example",
        `expect_equal((count_stretches([1, 2, 3, -3, 3], 3), longest_stretch([1, 2, 3, -3, 3], 3)), (5, (0, 4)))`,
      ],
    ],
    hidden: [
      [
        "Zeros",
        `expect_equal((count_stretches([0, 0, 0], 0), longest_stretch([0, 0, 0], 0)), (6, (0, 3)))`,
      ],
      [
        "None at all",
        `expect_equal((count_stretches([1, 2], 9), longest_stretch([1, 2], 9), count_stretches([], 0), longest_stretch([], 0)), (0, None, 0, None))`,
      ],
      [
        "Agrees with the slow way",
        `
import random
rng = random.Random(2)
for _ in range(150):
    a = [rng.randint(-3, 3) for _ in range(rng.randint(0, 9))]; g = rng.randint(-4, 4)
    all_ = [(i, j) for i in range(len(a)) for j in range(i + 1, len(a) + 1) if sum(a[i:j]) == g]
    best = min(all_, key=lambda s: (s[0] - s[1], s[0]), default=None)
    expect_equal((count_stretches(a, g), longest_stretch(a, g)), (len(all_), best), message=str((a, g)))
`,
      ],
      [
        "Quick for 200,000",
        `
import time; s = time.time(); expect_equal(count_stretches([1, -1] * 100_000, 0), 100_000 * 100_001 // 2 + 100_000 * 99_999 // 2); check(time.time() - s < 2, "one walk with a dictionary")
`,
      ],
    ],
    hints: [
      "Let S be the running sum. A stretch from i to j adds up to S[j] − S[i]. So at each j, you look for an earlier sum of S[j] − goal.",
      "Count how often each running sum has come up, and begin with `{0: 1}` for the empty start.",
      "For the longest, remember only the **first** place of each running sum.",
    ],
    solution: `
from collections import Counter


def count_stretches(numbers, goal):
    seen, running, found = Counter({0: 1}), 0, 0
    for number in numbers:
        running += number
        found += seen[running - goal]
        seen[running] += 1
    return found


def longest_stretch(numbers, goal):
    first, running, best = {0: 0}, 0, None
    for end, number in enumerate(numbers, 1):
        running += number
        start = first.get(running - goal)
        if start is not None and (best is None or end - start > best[1] - best[0]):
            best = (start, end)
        first.setdefault(running, end)
    return best
`,
    mistakes: [
      "Two pointers: they only work without negative numbers.",
      "Adding the running sum before looking: with goal 0 it finds itself.",
    ],
    tags: ["prefix sums", "hashing"],
  }),
  pyTask({
    id: "ai-code-1-hard",
    moduleId: "ai-code-1",
    difficulty: "hard",
    title: "Task 4: near-doubles in a million lines",
    statement: [
      p(
        "Before training, texts that are nearly the same are thrown out. Two texts are near-doubles if their sets of word triples (three words in a row, in lower case, split at spaces) have a likeness of at least `limit`:",
      ),
      formula("likeness(A, B) = |A ∩ B| ÷ |A ∪ B|"),
      p(
        "Texts with fewer than three words have one entry: the whole text in lower case with single spaces. Write `keep(texts, limit=0.6)`: go through them in order and keep a text unless it's a near-double of one **already kept**. Return the places kept.",
      ),
      p(
        "Comparing all pairs is too slow. Use an index from each triple to the kept texts that hold it, and only look at texts that share enough. An empty text is never kept.",
      ),
    ],
    starter: `
def keep(texts, limit=0.6):
    return list(range(len(texts)))
`,
    visible: [
      [
        "One word more is a near-double",
        `
a = "the quick brown fox jumps over the lazy dog near the river"
expect_equal(keep([a, a.upper() + " today", "something else entirely in this line"]), [0, 2])
`,
      ],
    ],
    hidden: [
      [
        "Short and empty texts",
        `expect_equal(keep(["hi there", "Hi   there", "hi", "", "  ", "hi there you"]), [0, 2, 5])`,
      ],
      [
        "Compared with kept ones only",
        `
w = "a b c d e f g h i j k l".split()
t = [" ".join(w[i : i + 8]) for i in (0, 1, 2, 3)]
expect_equal(keep(t, 0.7), [0, 2])
`,
      ],
      [
        "Agrees with the slow way",
        `
import random
rng = random.Random(4)
def triples(t):
    w = t.lower().split(); return {tuple(w[i:i+3]) for i in range(len(w) - 2)} if len(w) >= 3 else {tuple(w)}
for _ in range(40):
    texts = [" ".join(rng.choice("abc") for _ in range(rng.randint(1, 9))) for _ in range(25)]; limit = rng.choice([0.3, 0.5, 0.8, 1.0]); want = []
    for i, t in enumerate(texts):
        A = triples(t)
        if all(len(A & triples(texts[j])) / len(A | triples(texts[j])) < limit for j in want): want.append(i)
    expect_equal(keep(texts, limit), want)
`,
      ],
      [
        "Quick for 20,000 texts",
        `
import random, time
rng = random.Random(5); words = [f"w{i}" for i in range(3000)]
texts = [" ".join(rng.choice(words) for _ in range(20)) for _ in range(10_000)]; texts += [t + " end" for t in texts]
s = time.time(); out = keep(texts); took = time.time() - s
expect_equal(out, list(range(10_000))); check(took < 5, "use an index", None, f"{took:.1f} s")
`,
      ],
      ["A repeated triple counts once", `expect_equal(keep(["a a a a a a", "a a a"], 1.0), [0])`],
    ],
    hints: [
      "`Counter()` over the index gives for each kept text how many triples it shares with this one.",
      "Then the union is |A| + |B| − shared, so you need only the size of B, not B itself.",
      "Put a text into the index only when you keep it.",
    ],
    solution: `
from collections import Counter, defaultdict


def _triples(text):
    words = text.lower().split()
    if len(words) < 3:
        return {tuple(words)} if words else set()
    return set(zip(words, words[1:], words[2:]))


def keep(texts, limit=0.6):
    index, sizes, kept = defaultdict(list), {}, []
    for place, text in enumerate(texts):
        mine = _triples(text)
        if not mine:
            continue
        shared = Counter(other for triple in mine for other in index.get(triple, ()))
        if any(n / (len(mine) + sizes[other] - n) >= limit for other, n in shared.items()):
            continue
        kept.append(place)
        sizes[place] = len(mine)
        for triple in mine:
            index[triple].append(place)
    return kept
`,
    mistakes: [
      "Comparing with texts that were thrown out themselves.",
      "Building the union as a set for each pair.",
    ],
    tags: ["deduplication", "inverted index", "jaccard"],
  }),
];
