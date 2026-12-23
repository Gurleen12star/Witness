import { problem } from "./kit.js";

/** One problem for each of the later modules that had none. Server only. */
export const bankFive = [
  problem(
    "ai_coding",
    "easy",
    "squeeze-text",
    "Squeeze a text",
    "strings, two pointers",
    'Write `squeeze(text)`: each run of the same letter becomes the letter and its length, and a single letter stays alone: `"aaabcc"` gives `"a3bc2"`.',
    "def squeeze(text):",
    `
def squeeze(text):
    out, i = [], 0
    while i < len(text):
        j = i
        while j < len(text) and text[j] == text[i]:
            j += 1
        out.append(text[i] + (str(j - i) if j - i > 1 else ""))
        i = j
    return "".join(out)
`,
    `
Three runs :: squeeze("aaabcc") => "a3bc2"
---
Nothing :: squeeze("") => ""
One long run :: squeeze("a" * 12) => "a12"
The same letter comes back :: squeeze("aba") => "aba"
`,
    [
      "Two fingers: the start of the run, and one that goes ahead.",
      "The length is the distance between them.",
      "Collect the parts in a list and join them at the end.",
    ],
    "Forgetting to write out the last run.",
  ),
  problem(
    "ai_coding",
    "medium",
    "day-streak",
    "Days in a row",
    "gaps and islands, sorting",
    "Write `streak(days)`: the longest run of days in a row in a list of day numbers, which may hold repeats in any order. Return `(first day, length)`, the earliest if equal, or `None` for an empty list.",
    "def streak(days):",
    `
def streak(days):
    best, start, before = None, None, None
    for day in sorted(set(days)):
        if before is None or day != before + 1:
            start = day
        before = day
        length = day - start + 1
        if best is None or length > best[1]:
            best = (start, length)
    return best
`,
    `
Three in a row :: streak([7, 1, 2, 3, 9]) => (1, 3)
---
Repeats don't count twice :: streak([5, 5, 6]) => (5, 2)
The earliest of two :: streak([10, 11, 1, 2]) => (1, 2)
None :: streak([]) => None
`,
    [
      "Take each day once, in order.",
      "A new run begins when the day isn't the last one plus 1.",
      "Remember where the run began: that gives its length.",
    ],
    "Counting the same day twice.",
  ),
  problem(
    "ai_coding",
    "medium",
    "stop-mark",
    "Stop at the mark",
    "streams, generators",
    "Write a generator `until(stream, stop)`: gives out the text of a stream of pieces up to the mark `stop`, which may be cut across pieces. Never give out any part of the mark, give out everything else as early as possible, and no empty texts.",
    "def until(stream, stop):",
    `
def until(stream, stop):
    held = ""
    for piece in stream:
        held += piece
        at = held.find(stop)
        if at != -1:
            if at:
                yield held[:at]
            return
        keep = 0
        for n in range(min(len(stop) - 1, len(held)), 0, -1):
            if held.endswith(stop[:n]):
                keep = n
                break
        if len(held) > keep:
            yield held[: len(held) - keep]
            held = held[len(held) - keep :]
    if held:
        yield held
`,
    `
The mark is cut in two :: list(until(["Hel", "lo E", "ND more"], "END")) => ["Hel", "lo "]
---
It only looked like the mark :: list(until(["The E", "nd"], "END")) => ["The ", "End"]
Without a mark, nothing is lost :: "".join(until(["a", "E", "N"], "END")) => "aEN"
At the very start :: list(until(["END", "x"], "END")) => []
As early as possible :: next(until(iter(["abc", "never reached"]), "END")) => "abc"
`,
    [
      "Hold back only what could be the beginning of the mark.",
      "Look for the longest end of the text that begins the mark.",
      "At the end of the stream, give out what was held back.",
    ],
    "Looking for the mark in each piece by itself.",
  ),
  problem(
    "time_series",
    "medium",
    "pinball",
    "A range you can bake for",
    "quantiles, loss",
    "Write `best_quantile(sold, q)`: the value among `sold` with the smallest average pinball loss: `q × miss` if `sold` is above the guess, `(1 − q) × |miss|` if below. The smallest value wins a tie.",
    "def best_quantile(sold, q):",
    `
def best_quantile(sold, q):
    def loss(guess):
        total = sum(q * (s - guess) if s > guess else (1 - q) * (guess - s) for s in sold)
        return round(total, 9)

    return min(sorted(set(sold)), key=loss)
`,
    `
The middle :: best_quantile([1, 2, 3, 4, 100], 0.5) => 3
Running out is expensive :: best_quantile(list(range(1, 11)), 0.85) => 9
---
Throwing away is expensive :: best_quantile(list(range(1, 11)), 0.15) => 2
One day :: best_quantile([7], 0.9) => 7
`,
    [
      "Too low costs q for each piece, too high 1 − q.",
      "Try each value that was sold as a guess.",
      "Go through them in order, so `min` keeps the smallest of equals.",
    ],
    "Using the same cost on both sides, which always gives the median.",
  ),
  problem(
    "time_series",
    "medium",
    "lag-table",
    "A table out of time",
    "features, leakage",
    "Write `rows(values, lags, ahead=1)`: for each place `i` with enough past, `([values[i − ahead + 1 − lag] for each lag], values[i])`. With `ahead=1`, lag 1 is the day before. Nothing newer than `i − ahead` may be used.",
    "def rows(values, lags, ahead=1):",
    `
def rows(values, lags, ahead=1):
    first = max(lags) + ahead - 1
    return [([values[i - ahead + 1 - lag] for lag in lags], values[i]) for i in range(first, len(values))]
`,
    `
Yesterday and the day before :: rows([1, 2, 3, 4], [1, 2]) => [([2, 1], 3), ([3, 2], 4)]
---
Two days ahead :: rows([1, 2, 3, 4], [1], ahead=2) => [([1], 3), ([2], 4)]
Too short :: rows([1, 2], [5]) => []
`,
    [
      "The first place needs the largest lag behind it.",
      "Looking further ahead moves the whole window back.",
      "Build one row for each place, in order.",
    ],
    "Using yesterday's value for a forecast two days ahead.",
  ),
  problem(
    "time_series",
    "easy",
    "order-up-to",
    "How much to order?",
    "stock, forecasting",
    "Write `order(daily, spread, days, stock, z=1.64)`: demand for `days` days plus a reserve of `z × spread × √days`, minus the stock, rounded up and never below 0.",
    "def order(daily, spread, days, stock, z=1.64):",
    `
from math import ceil, sqrt


def order(daily, spread, days, stock, z=1.64):
    return max(0, ceil(daily * days + z * spread * sqrt(days) - stock))
`,
    `
Four days :: order(20, 6, 4, 35) => 65
---
Enough in stock :: order(5, 1, 2, 100) => 0
Without a reserve :: order(10, 3, 9, 0, z=0) => 90
`,
    [
      "Good and bad days partly cancel: hence the root.",
      "Demand plus reserve minus stock.",
      "Round up at the very end.",
    ],
    "Multiplying the spread by the days and not by their root.",
  ),
  problem(
    "rl",
    "hard",
    "gae",
    "How much better than expected?",
    "advantage, actor-critic",
    "Write `advantages(rewards, values, gamma, lam)`: `values` has one more entry than `rewards` (the value after the last step). `delta = r + gamma · next value − value`, and `A = delta + gamma · lam · A of the next step`. Rounded to 4 places.",
    "def advantages(rewards, values, gamma, lam):",
    `
def advantages(rewards, values, gamma, lam):
    out, later = [], 0.0
    for t in reversed(range(len(rewards))):
        delta = rewards[t] + gamma * values[t + 1] - values[t]
        later = delta + gamma * lam * later
        out.append(round(later, 4))
    return out[::-1]
`,
    `
One step at a time :: advantages([0, 1], [0.5, 0.5, 0.0], 1.0, 0.0) => [0.0, 0.5]
The whole game :: advantages([0, 1], [0.5, 0.5, 0.0], 1.0, 1.0) => [0.5, 0.5]
---
In between :: advantages([1, 1], [0, 0, 0], 0.5, 0.5) => [1.25, 1.0]
Exactly as expected :: advantages([1], [1, 0], 0.9, 0.9) => [0.0]
`,
    [
      "Go backwards: each step needs the advantage after it.",
      "The delta is what surprised the critic.",
      "λ = 0 looks one step ahead, λ = 1 to the end.",
    ],
    "Forgetting the value after the last step.",
  ),
  problem(
    "rl",
    "easy",
    "ppo-clip",
    "On a short leash",
    "PPO",
    "Write `objective(new, old, advantages, eps=0.2)`: lists of chances for the chosen actions. For each, `ratio = new / old`, and the smaller of `ratio × A` and `ratio held within 1 ± eps × A`. Return the average, rounded to 4 places.",
    "def objective(new, old, advantages, eps=0.2):",
    `
def objective(new, old, advantages, eps=0.2):
    total = 0.0
    for p, q, a in zip(new, old, advantages):
        ratio = p / q
        held = min(max(ratio, 1 - eps), 1 + eps)
        total += min(ratio * a, held * a)
    return round(total / len(new), 4)
`,
    `
Too far: no more gain :: objective([0.9], [0.3], [1.0]) => 1.2
---
A bad action made likelier is punished in full :: objective([0.9], [0.3], [-1.0]) => -3.0
Nothing changed :: objective([0.5, 0.5], [0.5, 0.5], [2.0, 4.0]) => 3.0
`,
    [
      "First the ratio, then hold it between 0.8 and 1.2.",
      "Take the smaller of the two products.",
      "With a negative advantage, the smaller one is the worse one.",
    ],
    "Only using the held ratio, which hides that a bad action got likelier.",
  ),
  problem(
    "llm_scratch",
    "medium",
    "dpo-loss",
    "The better of two",
    "DPO, preferences",
    "Pairs are `(better, worse, better before, worse before)` in log-chances. Write `dpo(pairs, beta=0.1)`: the average of `−ln σ(beta × ((better − before) − (worse − before)))`, rounded to 4 places. It mustn't overflow.",
    "def dpo(pairs, beta=0.1):",
    `
from math import exp, log1p


def dpo(pairs, beta=0.1):
    total = 0.0
    for better, worse, better_before, worse_before in pairs:
        x = beta * ((better - better_before) - (worse - worse_before))
        total += log1p(exp(-x)) if x > 0 else -x + log1p(exp(x))
    return round(total / len(pairs), 4)
`,
    `
Nothing learned yet :: dpo([(-20, -22, -20, -22)]) => 0.6931
---
Prefers the better one :: dpo([(-15, -40, -20, -22)]) => 0.0955
Very wrong, without an overflow :: dpo([(-99999, 0, 0, 0)]) => 9999.9
`,
    [
      "Work out x first: how much has the gap grown?",
      "−ln σ(x) = ln(1 + e^(−x)).",
      "For negative x, use −x + ln(1 + e^x), so nothing explodes.",
    ],
    "exp of a huge number, which overflows.",
  ),
  problem(
    "llm_scratch",
    "medium",
    "rotary",
    "Turn by position",
    "positions, RoPE",
    "Write `turn(v, place, base=10000)`: `v` has an even length; pair number `i` is `(v[2i], v[2i+1])`. Turn it by the angle `place / base^(2i / len(v))`: `(a·cos − b·sin, a·sin + b·cos)`. Rounded to 4 places.",
    "def turn(v, place, base=10000):",
    `
from math import cos, sin


def turn(v, place, base=10000):
    out = []
    for i in range(0, len(v), 2):
        angle = place / base ** (i / len(v))
        a, b = v[i], v[i + 1]
        out += [round(a * cos(angle) - b * sin(angle), 4), round(a * sin(angle) + b * cos(angle), 4)]
    return out
`,
    `
Place 0 changes nothing :: turn([1.0, 2.0], 0) => [1.0, 2.0]
One pair :: turn([1.0, 0.0], 1) => [0.5403, 0.8415]
---
The second pair turns more slowly :: turn([1.0, 0.0, 1.0, 0.0], 1) => [0.5403, 0.8415, 1.0, 0.01]
Only the distance counts :: (lambda d, a, b: abs(d(turn(a, 5), turn(b, 3)) - d(turn(a, 25), turn(b, 23))) < 0.001)(lambda x, y: sum(p * q for p, q in zip(x, y)), [1.0, 2.0, 0.5, -1.0], [0.3, 1.0, 2.0, 0.1]) => True
`,
    [
      "Take the numbers two at a time.",
      "Each pair has its own speed: the first is the quickest.",
      "It's the usual turn in the plane.",
    ],
    "Turning all pairs by the same angle.",
  ),
  problem(
    "llm_eval",
    "easy",
    "made-up-numbers",
    "Numbers out of thin air",
    "grounding, regex",
    "Write `made_up(answer, source)`: the numbers in `answer` that don't stand in `source`, in order, each once. A number is digits with an optional decimal part; commas inside are ignored: `1,200` is `1200`.",
    "def made_up(answer, source):",
    `
import re


def made_up(answer, source):
    find = lambda text: re.findall(r"\\d+(?:\\.\\d+)?", re.sub(r"(?<=\\d),(?=\\d)", "", text))
    known, out = set(find(source)), []
    for number in find(answer):
        if number not in known and number not in out:
            out.append(number)
    return out
`,
    `
One is invented :: made_up("It takes 5 days and costs 80.", "Delivery: 3 to 5 days, 40 rupees.") => ["80"]
---
Written with a comma :: made_up("Rs 1,200", "1200 rupees") => []
Decimals :: made_up("4.5 stars, 4.5 again", "4 stars") => ["4.5"]
No numbers :: made_up("Soon.", "") => []
`,
    [
      "Find the numbers in both texts in the same way.",
      "Take out commas between digits first.",
      "Keep the order, and each number only once.",
    ],
    "Asking whether the text of the number is in the source: 5 is also in 15.",
  ),
  problem(
    "llm_eval",
    "easy",
    "pass-every-time",
    "Able, or reliable?",
    "agents, evaluation",
    "`runs` maps tasks to lists of True and False. Write `able_and_reliable(runs)`: the share of tasks solved at least once, and the share solved in **every** run, both rounded to 3 places.",
    "def able_and_reliable(runs):",
    `
def able_and_reliable(runs):
    n = len(runs)
    return round(sum(any(r) for r in runs.values()) / n, 3), round(sum(all(r) for r in runs.values()) / n, 3)
`,
    `
Three tasks :: able_and_reliable({"a": [True, True], "b": [True, False], "c": [False, False]}) => (0.667, 0.333)
---
Always :: able_and_reliable({"a": [True]}) => (1.0, 1.0)
Never :: able_and_reliable({"a": [False, False]}) => (0.0, 0.0)
`,
    [
      "`any` asks for one success, `all` for no failure.",
      "Count tasks and not runs.",
      "Divide by the number of tasks.",
    ],
    "Averaging over all runs, which gives neither of the two.",
  ),
  problem(
    "llm_eval",
    "medium",
    "best-buys",
    "Which versions can go?",
    "cost, trade-offs",
    "`versions` maps names to `(cost, quality)`. Write `worth_keeping(versions)`: the names of those for which no other is at least as good **and** at least as cheap, with one of the two strictly better. Sorted by cost, then name.",
    "def worth_keeping(versions):",
    `
def worth_keeping(versions):
    keep = []
    for name, (cost, quality) in versions.items():
        beaten = any(
            c <= cost and q >= quality and (c < cost or q > quality) for c, q in versions.values()
        )
        if not beaten:
            keep.append(name)
    return sorted(keep, key=lambda n: (versions[n][0], n))
`,
    `
C costs more and is worse :: worth_keeping({"a": (1, 70), "b": (5, 90), "c": (6, 80)}) => ["a", "b"]
---
Two equal ones both stay :: worth_keeping({"x": (1, 1), "y": (1, 1)}) => ["x", "y"]
The same price, better :: worth_keeping({"x": (1, 1), "y": (1, 2)}) => ["y"]
`,
    [
      "Compare each with every other.",
      "Beaten: at least as good in both, and better in one.",
      "Equal ones don't beat each other.",
    ],
    "Dropping both of two equal versions.",
  ),
  problem(
    "data_eng",
    "medium",
    "run-rounds",
    "What can run side by side?",
    "DAG, orchestration",
    "`needs` maps each step to the steps it needs. Write `rounds(needs)`: a list of rounds, each a sorted list of the steps that can run once all earlier rounds are done, as early as possible. A circle gives `None`.",
    "def rounds(needs):",
    `
def rounds(needs):
    done, out = set(), []
    while len(done) < len(needs):
        ready = sorted(s for s in needs if s not in done and set(needs[s]) <= done)
        if not ready:
            return None
        out.append(ready)
        done |= set(ready)
    return out
`,
    `
Loads run side by side :: rounds({"join": ["a", "b"], "a": [], "b": [], "mail": ["join"]}) => [["a", "b"], ["join"], ["mail"]]
A circle :: rounds({"a": ["b"], "b": ["a"]}) => None
---
Nothing :: rounds({}) => []
All at once :: rounds({"b": [], "a": []}) => [["a", "b"]]
`,
    [
      "Keep a set of what's done.",
      "Ready is whatever needs only things that are done.",
      "Nothing ready, and something left: a circle.",
    ],
    "Adding a step to `done` in the middle of its round, so the next one starts too early.",
  ),
  problem(
    "data_eng",
    "easy",
    "combine-sums",
    "Sum first, send later",
    "map reduce, shuffles",
    "Each machine holds a list of `(key, amount)`. Write `total(machines)`: first sum up on each machine, then join. Return `(totals, rows sent)`, where rows sent is the number of keys that all machines send together.",
    "def total(machines):",
    `
def total(machines):
    sent, out = 0, {}
    for rows in machines:
        own = {}
        for key, amount in rows:
            own[key] = own.get(key, 0) + amount
        sent += len(own)
        for key, amount in own.items():
            out[key] = out.get(key, 0) + amount
    return out, sent
`,
    `
Five rows, three sent :: total([[("a", 1), ("a", 2)], [("a", 3), ("b", 4), ("b", 1)]]) => ({"a": 6, "b": 5}, 3)
---
An empty machine :: total([[], [("x", 1)]]) => ({"x": 1}, 1)
No machines :: total([]) => ({}, 0)
`,
    [
      "One small dictionary for each machine.",
      "It sends one row for each of its keys.",
      "Then add the small ones up.",
    ],
    "Counting the rows before the first sum.",
  ),
  problem(
    "data_eng",
    "easy",
    "doc-changes",
    "Only what changed",
    "RAG, pipelines",
    "Both arguments map documents to fingerprints. Write `plan(stored, now)`: `(to embed, to remove)`, both sorted. A changed document is in **both** lists, since its old pieces have to go first.",
    "def plan(stored, now):",
    `
def plan(stored, now):
    changed = {d for d in now if d in stored and stored[d] != now[d]}
    new = {d for d in now if d not in stored}
    gone = {d for d in stored if d not in now}
    return sorted(new | changed), sorted(gone | changed)
`,
    `
One of each kind :: plan({"a": 1, "b": 2, "c": 3}, {"a": 1, "b": 9, "d": 4}) => (["b", "d"], ["b", "c"])
---
Nothing changed :: plan({"a": 1}, {"a": 1}) => ([], [])
The first time :: plan({}, {"x": 1}) => (["x"], [])
`,
    [
      "Three groups: new, changed and gone.",
      "A changed one is removed and embedded again.",
      "Compare the fingerprints and not only the names.",
    ],
    "Forgetting what's gone, so old answers live on.",
  ),
  problem(
    "dl_ops",
    "medium",
    "continuous-batching",
    "Never an empty seat",
    "serving, batching",
    "Answers have `lengths` in words; `seats` can be written at once, one word each per step. As soon as one is finished, the next takes its seat at the following step. Write `steps(lengths, seats)`: `(steps with fixed batches in order, steps with continuous batching)`.",
    "def steps(lengths, seats):",
    `
import heapq


def steps(lengths, seats):
    fixed = sum(max(lengths[i : i + seats]) for i in range(0, len(lengths), seats))
    free = [0] * seats
    for length in lengths:
        heapq.heappush(free, heapq.heappop(free) + length)
    return fixed, max(free)
`,
    `
One long answer holds up the rest :: steps([10, 1, 1, 1], 2) => (11, 10)
---
One seat: no difference :: steps([3, 4], 1) => (7, 7)
Nothing to do :: steps([], 4) => (0, 0)
Many answers are quick :: steps([5] * 100000, 10) => (50000, 50000)
`,
    [
      "Fixed: each batch lasts as long as its longest answer.",
      "Continuous: the next one takes the seat that gets free first.",
      "A heap of “free from step …” finds that seat.",
    ],
    "Sorting the answers by length, though they come in a fixed order.",
  ),
  problem(
    "dl_ops",
    "easy",
    "save-interval",
    "How often to save?",
    "checkpoints",
    "Write `lost(every, save, failure, hours)`: over a run of `hours`, minutes lost by saving (`save` minutes, every `every` minutes) plus minutes of work repeated (`every / 2` for each failure, one failure in `failure` hours). Rounded to 1 place.",
    "def lost(every, save, failure, hours):",
    `
def lost(every, save, failure, hours):
    saving = hours * 60 / every * save
    repeated = hours / failure * every / 2
    return round(saving + repeated, 1)
`,
    `
Once an hour for a day :: lost(60, 1, 24, 24) => 54.0
---
Too often :: lost(5, 1, 24, 24) => 290.5
Near the best of all :: lost(53.7, 1, 24, 24) < min(lost(30, 1, 24, 24), lost(90, 1, 24, 24)) => True
`,
    [
      "Two prices: saving, and doing work again.",
      "On average, half an interval is lost for each failure.",
      "Turn hours into minutes once.",
    ],
    "Counting the whole interval as lost at each failure.",
  ),
  problem(
    "dl_ops",
    "medium",
    "loss-scaler",
    "Scale, skip, grow",
    "mixed precision",
    "Write `scales(steps, start, grow_after)`: `steps` says for each step whether a number overflowed. After an overflow, the scale halves; after `grow_after` good steps in a row, it doubles, and the count begins again. Return the scale **used** in each step.",
    "def scales(steps, start, grow_after):",
    `
def scales(steps, start, grow_after):
    scale, good, out = start, 0, []
    for overflow in steps:
        out.append(scale)
        if overflow:
            scale, good = scale / 2, 0
        else:
            good += 1
            if good == grow_after:
                scale, good = scale * 2, 0
    return out
`,
    `
Grows, then backs off :: scales([False, False, True, False], 8.0, 2) => [8.0, 8.0, 16.0, 8.0]
---
An overflow starts the count again :: scales([False, True, False, False, False], 4.0, 2) => [4.0, 4.0, 2.0, 2.0, 4.0]
None :: scales([], 1.0, 2) => []
`,
    [
      "Note the scale first, then change it for the next step.",
      "Any overflow sets the count of good steps to 0.",
      "After growing, the count begins again, too.",
    ],
    "Changing the scale before noting which one was used.",
  ),
  problem(
    "cloud_devops",
    "easy",
    "reconcile",
    "Make it so",
    "kubernetes, control loops",
    'Write `actions(wanted, running)`: `wanted` maps services to numbers of copies, `running` is a list of `(service, id)`. Return sorted actions: `("start", service, how many)` or `("stop", service, [ids])`, stopping the largest ids first (list them sorted). Unknown services are stopped altogether.',
    "def actions(wanted, running):",
    `
def actions(wanted, running):
    have = {}
    for service, id_ in running:
        have.setdefault(service, []).append(id_)
    out = []
    for service in set(wanted) | set(have):
        ids, need = sorted(have.get(service, [])), wanted.get(service, 0)
        if len(ids) < need:
            out.append(("start", service, need - len(ids)))
        elif len(ids) > need:
            out.append(("stop", service, ids[need:]))
    return sorted(out, key=lambda a: a[:2])
`,
    `
One is missing, one too many :: actions({"api": 2, "db": 1}, [("api", 1), ("db", 5), ("db", 6)]) => [("start", "api", 1), ("stop", "db", [6])]
---
All is well :: actions({"api": 1}, [("api", 3)]) => []
Nobody asked for it :: actions({}, [("old", 1), ("old", 2)]) => [("stop", "old", [1, 2])]
`,
    [
      "Compare what is with what should be, service by service.",
      "Look at both sides: some are only wanted, some only running.",
      "Keep the smallest ids.",
    ],
    "Only going through the wanted ones, so forgotten services run forever.",
  ),
  problem(
    "cloud_devops",
    "medium",
    "infra-plan",
    "What would change?",
    "terraform, diffs",
    'Write `plan(wanted, real, rebuild)`: both map names to settings. Return sorted lines: `"+ name"` to create, `"- name"` to destroy, `"~ name: a, b"` for changed settings (sorted), and `"! name"` if one of them is in the set `rebuild`, since it has to be replaced. Sort by name.',
    "def plan(wanted, real, rebuild):",
    `
def plan(wanted, real, rebuild):
    out = []
    for name in sorted(set(wanted) | set(real)):
        if name not in real:
            out.append(f"+ {name}")
        elif name not in wanted:
            out.append(f"- {name}")
        else:
            a, b = wanted[name], real[name]
            changed = sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k))
            if set(changed) & set(rebuild):
                out.append(f"! {name}")
            elif changed:
                out.append(f"~ {name}: {', '.join(changed)}")
    return out
`,
    `
Create, change, destroy :: plan({"a": {}, "db": {"size": 50}}, {"db": {"size": 20}, "old": {}}, set()) => ["+ a", "~ db: size", "- old"]
---
A new engine means a new database :: plan({"db": {"engine": "b", "size": 2}}, {"db": {"engine": "a", "size": 1}}, {"engine"}) => ["! db"]
Nothing to do :: plan({"a": {"x": 1}}, {"a": {"x": 1}}, set()) => []
`,
    [
      "Go through all names of both sides in order.",
      "Compare setting by setting, also those that only one side has.",
      "The dangerous case comes before the harmless one.",
    ],
    "Not marking a change that throws the data away.",
  ),
  problem(
    "ml_design",
    "medium",
    "three-ways",
    "Let through, ask, or block?",
    "decisions, cost",
    'Write `decide(chance, amount, ask=8, block=300, caught=0.9)`: costs: let through `chance × amount`, ask for a code `ask + chance × amount × (1 − caught)`, block `(1 − chance) × block`. Return the cheapest of `"allow"`, `"ask"`, `"block"`; for a tie, the first in this order.',
    "def decide(chance, amount, ask=8, block=300, caught=0.9):",
    `
def decide(chance, amount, ask=8, block=300, caught=0.9):
    cost = {
        "allow": chance * amount,
        "ask": ask + chance * amount * (1 - caught),
        "block": (1 - chance) * block,
    }
    return min(cost, key=cost.get)
`,
    `
A little doubt, a lot of money :: decide(0.02, 5000) => "ask"
Nearly certain :: decide(0.95, 5000) => "block"
---
Small amounts pass :: decide(0.02, 100) => "allow"
Asking is free: ask :: decide(0.5, 100, ask=0) => "ask"
`,
    [
      "Work out all three costs.",
      "A dictionary and `min` with `key=cost.get` do the rest.",
      "`min` keeps the first of equal ones.",
    ],
    "Comparing the chance with a fixed threshold, whatever the amount.",
  ),
  problem(
    "ml_design",
    "easy",
    "read-query",
    "Understand the search",
    "search, parsing",
    "Write `understand(query, colours)`: a dictionary with `words` (the rest, in order), and, if found, `most` for `under 800` or `below 800`, `least` for `above 800` or `over 800` (whole numbers), and `colour` (the first word that's in `colours`). Small letters.",
    "def understand(query, colours):",
    `
import re


def understand(query, colours):
    query, out = query.lower(), {}
    for words, key in (("under|below", "most"), ("above|over", "least")):
        found = re.search(rf"\\b(?:{words})\\s+(\\d+)", query)
        if found:
            out[key] = int(found[1])
            query = query.replace(found[0], " ")
    rest = []
    for word in query.split():
        if word in colours and "colour" not in out:
            out["colour"] = word
        else:
            rest.append(word)
    return {"words": rest, **out}
`,
    `
A whole wish :: understand("Red cotton kurta under 800", {"red", "blue"}) => {"words": ["cotton", "kurta"], "most": 800, "colour": "red"}
---
Both limits :: understand("shoes above 500 below 900", set()) => {"words": ["shoes"], "most": 900, "least": 500}
Only words :: understand("gift for dad", {"red"}) => {"words": ["gift", "for", "dad"]}
`,
    [
      "Take the price out first, with a pattern.",
      "Then look at the words that are left.",
      "Only the first colour is a filter.",
    ],
    "Leaving the price in the words, where it means nothing.",
  ),
  problem(
    "ml",
    "medium",
    "permutation-importance",
    "Which column does it need?",
    "interpretation",
    "Write `importance(predict, rows, target, column, seed=0)`: the mean absolute error with the values of `column` shuffled among the rows by `random.Random(seed).shuffle`, minus the error without. `predict` takes one row (a list). The rows must stay unchanged. Rounded to 4 places.",
    "def importance(predict, rows, target, column, seed=0):",
    `
import random


def importance(predict, rows, target, column, seed=0):
    error = lambda data: sum(abs(predict(r) - t) for r, t in zip(data, target)) / len(target)
    values = [row[column] for row in rows]
    random.Random(seed).shuffle(values)
    mixed = [[*row[:column], v, *row[column + 1 :]] for row, v in zip(rows, values)]
    return round(error(mixed) - error(rows), 4)
`,
    `
A column that isn't used :: importance(lambda r: r[0], [[1, 5], [2, 9], [3, 7]], [1, 2, 3], 1) => 0.0
One that decides everything :: importance(lambda r: r[0], [[i, 0] for i in range(20)], list(range(20)), 0) > 3 => True
---
The rows stay as they were :: (lambda rows: (importance(lambda r: r[0], rows, [1, 2], 0), rows)[1])([[1, 2], [3, 4]]) => [[1, 2], [3, 4]]
`,
    [
      "Shuffle the values of one column and leave the rest.",
      "Build new rows, and don't change the old ones.",
      "How much worse did it get? That's the importance.",
    ],
    "Shuffling whole rows, which changes nothing.",
  ),
  problem(
    "cv",
    "easy",
    "patches",
    "Cut a picture into words",
    "vision transformers",
    "Write `patches(image, size)`: cut an image (rows of numbers) into `size × size` squares, from left to right and top to bottom, each as one flat list. If it doesn't divide evenly, return `None`.",
    "def patches(image, size):",
    `
def patches(image, size):
    h, w = len(image), len(image[0])
    if h % size or w % size:
        return None
    return [
        [image[r + a][c + b] for a in range(size) for b in range(size)]
        for r in range(0, h, size)
        for c in range(0, w, size)
    ]
`,
    `
Two squares :: patches([[1, 2, 3, 4], [5, 6, 7, 8]], 2) => [[1, 2, 5, 6], [3, 4, 7, 8]]
It doesn't divide :: patches([[1, 2, 3]], 2) => None
---
Pixels as words :: patches([[1, 2], [3, 4]], 1) => [[1], [2], [3], [4]]
`,
    [
      "Check whether it divides first.",
      "Two loops for the corner of the square, two inside it.",
      "Inside, row by row.",
    ],
    "Cutting the flat list of all pixels into pieces, which mixes up the rows.",
  ),
  problem(
    "dev_tools",
    "easy",
    "version-fits",
    "Does this version fit?",
    "packages, versions",
    'Write `fits(version, wish)`: `wish` is a text such as `">=2.1,<3"` with `>=`, `<=`, `<`, `>` or `==`. Missing parts of a version count as 0, so `3` equals `3.0.0`.',
    "def fits(version, wish):",
    `
import operator
import re


def fits(version, wish):
    signs = {
        ">=": operator.ge,
        "<=": operator.le,
        "==": operator.eq,
        "<": operator.lt,
        ">": operator.gt,
    }
    parts = lambda text: ([int(n) for n in text.split(".")] + [0, 0, 0])[:3]
    for one in wish.split(","):
        sign, number = re.match(r"\\s*(>=|<=|==|<|>)\\s*([\\d.]+)", one).groups()
        if not signs[sign](parts(version), parts(number)):
            return False
    return True
`,
    `
In between :: fits("2.10.0", ">=2.9,<3") => True
Too new :: fits("3.0.1", ">=2.1,<3") => False
---
Short and long :: fits("3", "==3.0.0") => True
Just below :: fits("2.99.9", "<3") => True
`,
    [
      "Compare lists of numbers and not texts.",
      "Fill up short versions with zeros.",
      "Every part of the wish has to be true.",
    ],
    "Comparing texts, where 2.10 comes before 2.9.",
  ),
  problem(
    "mlops",
    "easy",
    "docker-cache",
    "What's built again?",
    "docker, caching",
    "Steps of a build are `(name, files it uses)`. Write `rebuilt(steps, changed)`: the names of all steps that have to run again: the first that uses a changed file, and **everything after it**.",
    "def rebuilt(steps, changed):",
    `
def rebuilt(steps, changed):
    for i, (_, files) in enumerate(steps):
        if set(files) & set(changed):
            return [name for name, _ in steps[i:]]
    return []
`,
    `
Code comes last: quick :: rebuilt([("packages", ["requirements.txt"]), ("code", ["app.py"])], ["app.py"]) => ["code"]
Code comes first: slow :: rebuilt([("code", ["app.py"]), ("packages", [])], ["app.py"]) => ["code", "packages"]
---
Nothing changed :: rebuilt([("a", ["x"])], ["y"]) => []
`,
    [
      "Look for the first step that's touched.",
      "All later layers lie on top of it.",
      "Return the rest of the list from there.",
    ],
    "Naming only the steps that use the file themselves.",
  ),
];
