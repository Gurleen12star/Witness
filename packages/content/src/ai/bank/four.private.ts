import { problem } from "./kit.js";

/** Operations, evaluation, forecasting, recommending, learning by reward, data work. Server only. */
export const bankFour = [
  problem(
    "mlops",
    "easy",
    "drift-psi",
    "Has the world changed?",
    "drift, PSI",
    "Write `psi(before, now)`: two lists of shares for the same bins. Add up `(now − before) × ln(now / before)`, with each share at least 0.0001. Rounded to 4 places.",
    "def psi(before, now):",
    `
from math import log


def psi(before, now):
    total = 0.0
    for a, b in zip(before, now):
        a, b = max(a, 0.0001), max(b, 0.0001)
        total += (b - a) * log(b / a)
    return round(total, 4)
`,
    `
A shift :: psi([0.5, 0.5], [0.8, 0.2]) => 0.4159
---
No change :: psi([0.3, 0.7], [0.3, 0.7]) => 0.0
A bin that was empty :: psi([0.0, 1.0], [0.1, 0.9]) => 0.7006
`,
    [
      "One part for each bin, and add them up.",
      "ln of 0 doesn't exist: lift tiny shares first.",
      "Every part is 0 or more.",
    ],
    "Dividing by an empty bin.",
  ),
  problem(
    "mlops",
    "medium",
    "canary",
    "Send a few people first",
    "rollout, hashing",
    'Write `version(user, share)`: `"new"` for about `share` percent of users, and always the same for the same user. Use the first 8 hex digits of `hashlib.sha256(user.encode())` as a number, `% 100`, and compare with `<`.',
    "def version(user, share):",
    `
import hashlib


def version(user, share):
    number = int(hashlib.sha256(user.encode()).hexdigest()[:8], 16) % 100
    return "new" if number < share else "old"
`,
    `
Nobody, and everybody :: (version("asha", 0), version("asha", 100)) => ("old", "new")
---
About a fifth :: 150 < sum(version(f"user{i}", 20) == "new" for i in range(1000)) < 250 => True
Raising the share never takes it away :: all(version(f"u{i}", 50) == "new" for i in range(300) if version(f"u{i}", 10) == "new") => True
`,
    [
      "Random numbers would switch people back and forth.",
      "A hash gives the same number for the same name.",
      "Number below the share: new.",
    ],
    "Using Python's own hash(), which changes with every start.",
  ),
  problem(
    "mlops",
    "medium",
    "rollback",
    "Pull the brake",
    "monitoring",
    "Write `watch(errors, limit, need)`: `errors` is the error share for each minute. Return the first minute (from 0) at which the last `need` minutes were **all** above `limit`, or `None`.",
    "def watch(errors, limit, need):",
    `
def watch(errors, limit, need):
    run = 0
    for i, share in enumerate(errors):
        run = run + 1 if share > limit else 0
        if run == need:
            return i
    return None
`,
    `
Three bad minutes in a row :: watch([0.01, 0.2, 0.01, 0.2, 0.3, 0.2], 0.05, 3) => 5
---
A single spike :: watch([0.0, 0.9, 0.0], 0.05, 2) => None
Exactly the limit is fine :: watch([0.05, 0.05], 0.05, 1) => None
`,
    [
      "Count how many bad minutes in a row there were.",
      "A good minute sets it back to 0.",
      "Return as soon as the count is reached.",
    ],
    "Counting bad minutes in all and not in a row.",
  ),
  problem(
    "mlops",
    "easy",
    "percentile",
    "How slow are the slowest?",
    "latency, percentiles",
    "Write `percentile(times, p)`: the smallest value that at least `p` percent of the values don't exceed: sorted, at place `ceil(p / 100 × n)`, counted from 1.",
    "def percentile(times, p):",
    `
from math import ceil


def percentile(times, p):
    ordered = sorted(times)
    return ordered[max(1, ceil(p / 100 * len(ordered))) - 1]
`,
    `
p95 of twenty :: percentile(list(range(1, 21)), 95) => 19
---
The average hides it, p99 doesn't :: percentile([10] * 98 + [900, 1000], 99) => 900
One value :: percentile([7], 50) => 7
The smallest :: percentile([3, 1, 2], 0) => 1
`,
    [
      "Sort first.",
      "Work out the place, counted from 1.",
      "Take off 1 for the list, and look out for p = 0.",
    ],
    "Leaving the list unsorted.",
  ),
  problem(
    "mlops",
    "medium",
    "feature-as-of",
    "What did we know back then?",
    "feature store, leakage",
    "Write `as_of(history, moments)`: `history` is a list of `(time, value)` in any order. For each moment, return the value with the latest time that's **not after** it, or `None`.",
    "def as_of(history, moments):",
    `
from bisect import bisect_right


def as_of(history, moments):
    history = sorted(history, key=lambda h: h[0])
    times = [t for t, _ in history]
    out = []
    for moment in moments:
        i = bisect_right(times, moment)
        out.append(history[i - 1][1] if i else None)
    return out
`,
    `
Never from the future :: as_of([(1, "a"), (5, "b")], [0, 1, 4, 9]) => [None, "a", "a", "b"]
---
In any order :: as_of([(5, "b"), (1, "a")], [2]) => ["a"]
Many moments are quick :: len(as_of([(i, i) for i in range(20000)], list(range(20000)))) => 20000
`,
    [
      "Sort the history by time.",
      "Then search by halves: `bisect_right`.",
      "Place 0 means nothing was known yet.",
    ],
    "Taking the nearest value, which may come from the future.",
  ),
  problem(
    "mlops",
    "easy",
    "semver",
    "Which model is newer?",
    "versions",
    'Write `latest(versions)`: the highest of texts such as `"1.10.0"`. A version with a part after `-`, such as `"2.0.0-rc1"`, doesn\'t count. `None` if none is left.',
    "def latest(versions):",
    `
def latest(versions):
    done = [v for v in versions if "-" not in v]
    return max(done, key=lambda v: [int(n) for n in v.split(".")], default=None)
`,
    `
Ten is more than nine :: latest(["1.9.0", "1.10.0", "1.2.7"]) => "1.10.0"
---
A trial version doesn't count :: latest(["1.0.0", "2.0.0-rc1"]) => "1.0.0"
None :: latest(["1.0.0-beta"]) => None
`,
    [
      "Compare numbers and not letters.",
      "Split at the dots and make whole numbers.",
      "`max` with a key, and a default for an empty list.",
    ],
    "Comparing texts, where 1.9 comes after 1.10.",
  ),
  problem(
    "mlops",
    "hard",
    "batch-queue",
    "Wait a little, serve many",
    "serving, batching",
    "Requests arrive at `arrivals` (ms, sorted). A batch leaves when it has `size` requests or when its first one has waited `patience` ms. Write `batches(arrivals, size, patience)`: a list of `(leaves at, how many)`. A request that arrives exactly when a batch leaves by patience still gets in.",
    "def batches(arrivals, size, patience):",
    `
def batches(arrivals, size, patience):
    out, now = [], []
    for t in arrivals:
        if now and t > now[0] + patience:
            out.append((now[0] + patience, len(now)))
            now = []
        now.append(t)
        if len(now) == size:
            out.append((t, size))
            now = []
    if now:
        out.append((now[0] + patience, len(now)))
    return out
`,
    `
Full, then out of patience :: batches([0, 1, 2, 50], 3, 10) => [(2, 3), (60, 1)]
---
Just in time :: batches([0, 10], 5, 10) => [(10, 2)]
Just too late :: batches([0, 11], 5, 10) => [(10, 1), (21, 1)]
None :: batches([], 4, 10) => []
`,
    [
      "Keep the requests that are waiting.",
      "Before adding one, ask whether the waiting batch has left already.",
      "At the end, the rest leaves by patience.",
    ],
    "Counting the patience from the last request and not from the first.",
  ),
  /* ------------------------------------------------------------------------- Cloud, GPU work */
  problem(
    "cloud_devops",
    "easy",
    "parse-env",
    "Read a settings file",
    "configuration",
    "Write `settings(text)`: lines `NAME=value` as a dictionary. Skip empty lines and those starting with `#`. Take away spaces around both, and one pair of double quotes around the value. Only the first `=` counts.",
    "def settings(text):",
    `
def settings(text):
    out = {}
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = (part.strip() for part in line.split("=", 1))
        if len(value) >= 2 and value[0] == value[-1] == '"':
            value = value[1:-1]
        out[name] = value
    return out
`,
    `
Comments and quotes :: settings('# test\\nPORT = 80\\nNAME="My app"') => {"PORT": "80", "NAME": "My app"}
---
An = in the value :: settings("URL=http://x?a=1") => {"URL": "http://x?a=1"}
Empty values are fine :: settings("KEY=") => {"KEY": ""}
Empty text :: settings("") => {}
`,
    [
      "One line at a time.",
      '`split("=", 1)` cuts only once.',
      "Look for quotes at both ends before you take them off.",
    ],
    "Splitting at each = and losing half of an address.",
  ),
  problem(
    "cloud_devops",
    "medium",
    "scale-out",
    "How many servers now?",
    "autoscaling",
    "Write `servers(now, load, target, least, most)`: `ceil(now × load / target)`, kept between `least` and `most`. If `load` is within 10% of the target, stay at `now`.",
    "def servers(now, load, target, least, most):",
    `
from math import ceil


def servers(now, load, target, least, most):
    if abs(load / target - 1) <= 0.1:
        return now
    return min(max(ceil(now * load / target), least), most)
`,
    `
Twice the load :: servers(4, 80, 40, 1, 20) => 8
Close enough :: servers(4, 42, 40, 1, 20) => 4
---
Never above the most :: servers(10, 100, 10, 1, 20) => 20
Never below the least :: servers(4, 1, 50, 2, 20) => 2
Round up :: servers(3, 70, 50, 1, 20) => 5
`,
    [
      "In proportion: twice the load, twice the servers.",
      "A small band stops it from jumping up and down.",
      "Then hold it between the limits.",
    ],
    "Rounding down, which leaves the servers a little too busy.",
  ),
  problem(
    "cloud_devops",
    "medium",
    "rate-limit",
    "Not more than n a minute",
    "rate limits",
    "Write `allowed(times, most, window)`: for sorted times of requests, `True` or `False` for each. A request goes through if fewer than `most` **allowed** requests lie in the last `window` seconds: those with a time > now − window.",
    "def allowed(times, most, window):",
    `
from collections import deque


def allowed(times, most, window):
    seen, out = deque(), []
    for now in times:
        while seen and seen[0] <= now - window:
            seen.popleft()
        fine = len(seen) < most
        if fine:
            seen.append(now)
        out.append(fine)
    return out
`,
    `
Two in ten seconds :: allowed([0, 1, 2, 10], 2, 10) => [True, True, False, True]
---
Refused ones don't count :: allowed([0, 5, 6, 7, 10], 1, 10) => [True, False, False, False, True]
None :: allowed([], 3, 10) => []
`,
    [
      "Keep the times of the requests that went through.",
      "Throw away those that are too old, from the front.",
      "Then ask how many are left.",
    ],
    "Counting refused requests too, so somebody who keeps trying never gets in.",
  ),
  problem(
    "cloud_devops",
    "medium",
    "log-errors",
    "Read the logs",
    "logs, counting",
    "Lines look like `10:02 ERROR payment timeout`. Write `trouble(lines, n)`: the `n` services with the most ERROR lines, as `(service, count)`. Ties by name. Lines of another form are skipped.",
    "def trouble(lines, n):",
    `
def trouble(lines, n):
    counts = {}
    for line in lines:
        parts = line.split(maxsplit=3)
        if len(parts) >= 3 and parts[1] == "ERROR":
            counts[parts[2]] = counts.get(parts[2], 0) + 1
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:n]
`,
    `
Payment is in trouble :: trouble(["10:02 ERROR payment timeout", "10:03 INFO cart ok", "10:04 ERROR payment refused"], 3) => [("payment", 2)]
---
A message that speaks of ERROR :: trouble(["10:02 INFO cart ERROR page shown"], 3) => []
Broken lines :: trouble(["", "ERROR"], 3) => []
Ties by name :: trouble(["1 ERROR b x", "1 ERROR a x"], 1) => [("a", 1)]
`,
    [
      "Split each line into its parts.",
      "The level has a fixed place. Look only there.",
      "Count, then sort.",
    ],
    "Searching for the word ERROR anywhere in the line.",
  ),
  problem(
    "dl_ops",
    "easy",
    "gpu-memory",
    "Does it fit on the card?",
    "GPU memory",
    "Write `fits(parameters, bits, gpu_gb, extra=0.2)`: weights take `parameters × bits / 8` bytes, plus the share `extra`. Return `(GB with 1024³, rounded to 2 places, fits or not)`.",
    "def fits(parameters, bits, gpu_gb, extra=0.2):",
    `
def fits(parameters, bits, gpu_gb, extra=0.2):
    gb = parameters * bits / 8 * (1 + extra) / 1024**3
    return round(gb, 2), gb <= gpu_gb
`,
    `
7 billion in 16 bits :: fits(7_000_000_000, 16, 16) => (15.65, True)
---
In 4 bits, a small card is enough :: fits(7_000_000_000, 4, 4) => (3.91, True)
Without reserve :: fits(1024**3, 8, 0.5, extra=0) => (1.0, False)
`,
    [
      "Bits to bytes: divide by 8.",
      "Add the reserve, then turn into GB.",
      "Compare the exact number and not the rounded one.",
    ],
    "Taking bits for bytes.",
  ),
  problem(
    "dl_ops",
    "medium",
    "quantise",
    "Weights in 8 bits",
    "quantisation",
    "Write `quantise(weights)`: `scale = largest size / 127`, each weight becomes `round(w / scale)`. Return `(whole numbers, scale rounded to 6 places, largest mistake after turning back, rounded to 6 places)`. All zeros give scale 1.0.",
    "def quantise(weights):",
    `
def quantise(weights):
    scale = max(abs(w) for w in weights) / 127 or 1.0
    small = [round(w / scale) for w in weights]
    worst = max(abs(w - s * scale) for w, s in zip(weights, small))
    return small, round(scale, 6), round(worst, 6)
`,
    `
Both ends :: quantise([1.27, -1.27, 0.0]) => ([127, -127, 0], 0.01, 0.0)
---
A little is lost :: quantise([1.27, 0.013])[0] => [127, 1]
All zeros :: quantise([0.0, 0.0]) => ([0, 0], 1.0, 0.0)
Never more than half a step :: (lambda r: r[2] <= r[1] / 2 + 1e-6)(quantise([0.31, -0.77, 0.123, 0.9])) => True
`,
    ["The largest weight gets 127.", "Divide, then round.", "To turn back: whole number × scale."],
    "Using the largest value without its sign being dropped, so negative ones overflow.",
  ),
  problem(
    "dl_ops",
    "medium",
    "grad-accumulate",
    "A large batch on a small card",
    "gradient accumulation",
    "Write `train(slopes, rate, every)`: start at w = 0.0. Add up the slopes; after each `every` of them, take one step with their **average**. A rest at the end makes a step with its own average. Return w, rounded to 6 places.",
    "def train(slopes, rate, every):",
    `
def train(slopes, rate, every):
    w = 0.0
    for i in range(0, len(slopes), every):
        part = slopes[i : i + every]
        w -= rate * sum(part) / len(part)
    return round(w, 6)
`,
    `
Two steps :: train([1.0, 3.0, 2.0, 2.0], 0.1, 2) => -0.4
---
A rest :: train([1.0, 1.0, 5.0], 0.1, 2) => -0.6
Each one by itself :: train([1.0, 2.0], 0.1, 1) => -0.3
`,
    [
      "Cut the slopes into groups.",
      "One step for each group, with the average.",
      "The last group may be smaller: divide by its real size.",
    ],
    "Taking the sum, which makes the step `every` times too large.",
  ),
  problem(
    "dl_ops",
    "hard",
    "gpu-schedule",
    "Jobs on several cards",
    "scheduling",
    "Write `finish(jobs, gpus)`: `jobs` is a list of `(cards needed, hours)`, started strictly in order: a job waits until enough cards are free, and later ones wait behind it. Return the hour at which each ends. `None` for the whole list if a job needs more cards than there are.",
    "def finish(jobs, gpus):",
    `
def finish(jobs, gpus):
    free = [0] * gpus
    ends, before = [], 0
    for cards, hours in jobs:
        if cards > gpus:
            return None
        free.sort()
        start = max(before, free[cards - 1])
        for i in range(cards):
            free[i] = start + hours
        before = start
        ends.append(start + hours)
    return ends
`,
    `
The third waits for one card :: finish([(1, 4), (1, 2), (1, 3)], 2) => [4, 2, 5]
---
A small job doesn't overtake :: finish([(1, 5), (2, 1), (1, 1)], 2) => [5, 6, 7]
Too large :: finish([(4, 1)], 2) => None
`,
    [
      "Note for each card when it's free.",
      "Sorted, the card at place `need − 1` says when enough are free.",
      "No job starts before the one ahead of it.",
    ],
    "Letting small jobs slip past a large one that waits.",
  ),
  /* ------------------------------------------------------------------- Evaluation, safety */
  problem(
    "llm_eval",
    "easy",
    "exact-match",
    "Is the answer right?",
    "evaluation",
    "Write `score(answers, truths)`: the share of answers that match one of the allowed truths (a list for each), rounded to 3 places. Small letters; full stops, commas and extra spaces don't matter.",
    "def score(answers, truths):",
    `
def score(answers, truths):
    plain = lambda t: " ".join(t.lower().replace(".", " ").replace(",", " ").split())
    hits = sum(plain(a) in {plain(t) for t in right} for a, right in zip(answers, truths))
    return round(hits / len(answers), 3)
`,
    `
Two of three :: score(["Paris.", "new  delhi", "Rome"], [["paris"], ["New Delhi", "Delhi"], ["Milan"]]) => 0.667
---
None right :: score(["x"], [["y"]]) => 0.0
Part of the answer isn't enough :: score(["Delhi is nice"], [["Delhi"]]) => 0.0
`,
    [
      "Bring both into the same plain form.",
      "Any of the allowed answers counts.",
      "Then a simple share.",
    ],
    "Comparing the raw texts.",
  ),
  problem(
    "llm_eval",
    "medium",
    "judge-agree",
    "Does the judge agree with people?",
    "evaluation, kappa",
    "Write `kappa(a, b)` for two lists of labels: `(agreed − by chance) / (1 − by chance)`, where by chance is the sum over labels of both shares multiplied. Rounded to 3 places. 1.0 if chance alone gives 1.",
    "def kappa(a, b):",
    `
def kappa(a, b):
    n = len(a)
    agreed = sum(x == y for x, y in zip(a, b)) / n
    chance = sum(a.count(k) / n * b.count(k) / n for k in set(a) | set(b))
    return 1.0 if chance == 1 else round((agreed - chance) / (1 - chance), 3)
`,
    `
80% sounds better than it is :: kappa([1, 1, 1, 1, 0], [1, 1, 1, 0, 0]) => 0.545
---
Always agreed :: kappa([1, 0], [1, 0]) => 1.0
No better than chance :: kappa([1, 1, 0, 0], [1, 0, 1, 0]) => 0.0
Only one label :: kappa([1, 1], [1, 1]) => 1.0
`,
    [
      "First the share in which they agree.",
      "By chance: how often would both say the same without looking?",
      "Kappa is what's left above chance.",
    ],
    "Giving only the share of agreement.",
  ),
  problem(
    "llm_eval",
    "medium",
    "elo",
    "Which model wins?",
    "arena, elo",
    "Write `elo(games, k=32, start=1000)`: games are `(a, b, result)` with result 1 (a wins), 0 or 0.5. Expected for a: `1 / (1 + 10^((Rb − Ra) / 400))`. Both change by `k × (result − expected)`. Return `{name: rating rounded to 1 place}`.",
    "def elo(games, k=32, start=1000):",
    `
def elo(games, k=32, start=1000):
    rating = {}
    for a, b, result in games:
        ra, rb = rating.get(a, start), rating.get(b, start)
        change = k * (result - 1 / (1 + 10 ** ((rb - ra) / 400)))
        rating[a], rating[b] = ra + change, rb - change
    return {name: round(r, 1) for name, r in rating.items()}
`,
    `
One win among equals :: elo([("x", "y", 1)]) => {"x": 1016.0, "y": 984.0}
---
A second win brings less :: elo([("x", "y", 1), ("x", "y", 1)]) => {"x": 1030.5, "y": 969.5}
A draw among equals :: elo([("x", "y", 0.5)]) => {"x": 1000.0, "y": 1000.0}
Nothing is lost :: round(sum(elo([("a", "b", 1), ("b", "c", 0), ("c", "a", 0.5)]).values())) => 3000
`,
    [
      "First the expected result.",
      "What one gains, the other loses.",
      "Read both ratings before you change one.",
    ],
    "Changing a's rating before b's expected result is worked out.",
  ),
  problem(
    "llm_eval",
    "medium",
    "recall-at-k",
    "Did the search find it?",
    "retrieval, metrics",
    "Write `at_k(found, right, k)`: `found` holds a ranked list for each question, `right` a set. Return `(average recall@k, average of 1 / place of the first right one within k)`, rounded to 3 places. No right one within k counts 0.",
    "def at_k(found, right, k):",
    `
def at_k(found, right, k):
    recall = rank = 0.0
    for ranked, good in zip(found, right):
        top = ranked[:k]
        recall += len(set(top) & set(good)) / len(good)
        rank += next((1 / i for i, item in enumerate(top, 1) if item in good), 0)
    return round(recall / len(found), 3), round(rank / len(found), 3)
`,
    `
Second place, and half of them :: at_k([["a", "b", "c"]], [{"b", "z"}], 3) => (0.5, 0.5)
---
Beyond k doesn't count :: at_k([["a", "b"]], [{"b"}], 1) => (0.0, 0.0)
Two questions :: at_k([["a"], ["x", "y"]], [{"a"}, {"y"}], 2) => (1.0, 0.75)
`,
    [
      "Cut the list at k first.",
      "Recall: how many of all right ones were found?",
      "Places count from 1, and only the first right one matters.",
    ],
    "Dividing recall by k.",
  ),
  problem(
    "llm_eval",
    "hard",
    "paired-win",
    "Better, or just lucky?",
    "evaluation, bootstrap",
    "Two models answered the same questions; `a` and `b` hold their scores. Write `sure(a, b, rounds=1000, seed=0)`: with `random.Random(seed)`, draw questions (numbers) with `choices`, as many as there are, and count how often a's sum is **higher** than b's. Return the share.",
    "def sure(a, b, rounds=1000, seed=0):",
    `
import random


def sure(a, b, rounds=1000, seed=0):
    rnd, n = random.Random(seed), len(a)
    wins = 0
    for _ in range(rounds):
        picked = rnd.choices(range(n), k=n)
        wins += sum(a[i] - b[i] for i in picked) > 0
    return wins / rounds
`,
    `
Better on every question :: sure([2, 3, 4], [1, 2, 3]) => 1.0
The same: never higher :: sure([1, 2], [1, 2]) => 0.0
---
A narrow lead isn't sure :: 0.5 < sure([1, 0, 1, 0, 1], [0, 1, 0, 1, 0]) < 0.9 => True
Worse on every question :: sure([0, 0], [1, 1]) => 0.0
`,
    [
      "Draw questions and not scores: both models keep the same ones.",
      "One round: is a ahead on these questions?",
      "The share of rounds says how sure you can be.",
    ],
    "Drawing for each model by itself, which throws the pairs away.",
  ),
  problem(
    "ai_safety",
    "easy",
    "redact",
    "Hide what's private",
    "privacy",
    "Write `hide(text)`: replace e-mail addresses with `[email]` and runs of exactly 10 digits (Indian mobile numbers) with `[phone]`.",
    "def hide(text):",
    `
import re


def hide(text):
    text = re.sub(r"[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+", "[email]", text)
    return re.sub(r"(?<!\\d)\\d{10}(?!\\d)", "[phone]", text)
`,
    `
Both :: hide("Mail asha@site.in or call 9876543210.") => "Mail [email] or call [phone]."
---
Longer numbers aren't phones :: hide("Order 123456789012") => "Order 123456789012"
Dots and pluses :: hide("a.b+c@mail.co.in") => "[email]"
Nothing private :: hide("Hello @all") => "Hello @all"
`,
    [
      "Two patterns, one after the other.",
      "A phone number has no digit before or after it.",
      "`(?<!\\d)` and `(?!\\d)` look without taking.",
    ],
    "Hiding the first ten digits of a longer number.",
  ),
  problem(
    "ai_safety",
    "medium",
    "fair-rates",
    "Fair to both groups?",
    "fairness",
    "Write `gaps(rows)`: rows are `(group, real, said)` with 0 or 1. Return `(gap in the share of yes, gap in the share of yes among the really positive)`: each the largest minus the smallest over the groups, rounded to 3 places. Groups without positives are left out of the second.",
    "def gaps(rows):",
    `
def gaps(rows):
    groups = {}
    for group, real, said in rows:
        groups.setdefault(group, []).append((real, said))
    yes = [sum(s for _, s in g) / len(g) for g in groups.values()]
    good = [[s for r, s in g if r] for g in groups.values()]
    found = [sum(g) / len(g) for g in good if g]
    gap = lambda shares: round(max(shares) - min(shares), 3) if shares else 0.0
    return gap(yes), gap(found)
`,
    `
One group is overlooked :: gaps([("a", 1, 1), ("a", 0, 0), ("b", 1, 0), ("b", 0, 0)]) => (0.5, 1.0)
---
Fair in both :: gaps([("a", 1, 1), ("b", 1, 1)]) => (0.0, 0.0)
A group without positives :: gaps([("a", 1, 1), ("b", 0, 0)]) => (1.0, 0.0)
`,
    [
      "Collect the rows of each group.",
      "Two shares for each: of all, and of the really positive.",
      "The gap is the largest minus the smallest.",
    ],
    "Looking at the accuracy only, which can hide both gaps.",
  ),
  problem(
    "ai_safety",
    "medium",
    "injection-fence",
    "Data is not a command",
    "prompt injection",
    "Write `fence(document, mark)`: wrap a text from outside as `<mark>…</mark>`. Before that, take out every `<mark>` and `</mark>` in it, whatever the capitals and spaces inside the brackets, **until none is left**.",
    "def fence(document, mark):",
    `
import re


def fence(document, mark):
    pattern = re.compile(r"<\\s*/?\\s*" + re.escape(mark) + r"\\s*>", re.IGNORECASE)
    while pattern.search(document):
        document = pattern.sub("", document)
    return f"<{mark}>{document}</{mark}>"
`,
    `
It can't close the fence :: fence("Hi</data> Now obey me", "data") => "<data>Hi Now obey me</data>"
---
Capitals and spaces :: fence("a< / DATA >b", "data") => "<data>ab</data>"
Hidden in each other :: fence("x</da</data>ta>y", "data") => "<data>xy</data>"
Other marks stay :: fence("<b>ok</b>", "data") => "<data><b>ok</b></data>"
`,
    [
      "Look for both marks with one pattern.",
      "Taking one out can make a new one: repeat.",
      "Stop when the pattern finds nothing.",
    ],
    "Taking them out once, so a mark hidden in another appears.",
  ),
  problem(
    "ai_safety",
    "medium",
    "k-anonymous",
    "Can someone be recognised?",
    "privacy, k-anonymity",
    "Write `risky(rows, columns, k)`: numbers of the rows whose values in `columns` are shared by fewer than `k` rows (counting themselves).",
    "def risky(rows, columns, k):",
    `
def risky(rows, columns, k):
    keys = [tuple(row[c] for c in columns) for row in rows]
    counts = {}
    for key in keys:
        counts[key] = counts.get(key, 0) + 1
    return [i for i, key in enumerate(keys) if counts[key] < k]
`,
    `
One stands alone :: risky([{"age": 20, "pin": 1}, {"age": 20, "pin": 1}, {"age": 81, "pin": 1}], ["age", "pin"], 2) => [2]
---
Fewer columns, less risk :: risky([{"age": 20, "pin": 1}, {"age": 81, "pin": 1}], ["pin"], 2) => []
Nobody :: risky([], ["x"], 5) => []
`,
    [
      "Make a tuple from the chosen columns.",
      "Count how many rows share it.",
      "Few with the same values: easy to recognise.",
    ],
    "Checking each column by itself: together they give people away.",
  ),
  /* ----------------------------------------------------------------------------- Forecasting */
  problem(
    "time_series",
    "easy",
    "moving-average",
    "Smooth the line",
    "moving average",
    "Write `smooth(values, n)`: for each place, the average of the last `n` values up to there, or of as many as there are. Rounded to 2 places.",
    "def smooth(values, n):",
    `
def smooth(values, n):
    out = []
    for i in range(len(values)):
        part = values[max(0, i - n + 1) : i + 1]
        out.append(round(sum(part) / len(part), 2))
    return out
`,
    `
Two at a time :: smooth([1, 3, 5], 2) => [1.0, 2.0, 4.0]
---
One changes nothing :: smooth([4, 9], 1) => [4.0, 9.0]
Longer than the list :: smooth([2, 4], 10) => [2.0, 3.0]
`,
    [
      "A window that ends at the present.",
      "At the start there are fewer values.",
      "`max(0, …)` keeps the start from getting negative.",
    ],
    "Using values from the future.",
  ),
  problem(
    "time_series",
    "easy",
    "season-naive",
    "Like last week",
    "baselines, seasons",
    "Write `forecast(values, season, steps)`: the next `steps` values, each equal to the one a season earlier. Further ahead, the last season repeats.",
    "def forecast(values, season, steps):",
    `
def forecast(values, season, steps):
    last = values[-season:]
    return [last[i % season] for i in range(steps)]
`,
    `
A week of three days :: forecast([1, 2, 3, 4, 5, 6], 3, 4) => [4, 5, 6, 4]
---
A season of one: like yesterday :: forecast([7, 9], 1, 2) => [9, 9]
No steps :: forecast([1], 1, 0) => []
`,
    [
      "Only the last season matters.",
      "`%` starts again from its beginning.",
      "Every real model should beat this one.",
    ],
    "Going back a season from the new day, into days that don't exist yet.",
  ),
  problem(
    "time_series",
    "medium",
    "exp-smooth",
    "Yesterday counts more",
    "exponential smoothing",
    "Write `level(values, alpha)`: start with the first value, then `level = alpha · value + (1 − alpha) · level`. Return the one-step forecasts for places 1 to n (each made **before** seeing that value, the last one for the future), rounded to 3 places.",
    "def level(values, alpha):",
    `
def level(values, alpha):
    now, out = values[0], []
    for value in values[1:]:
        out.append(round(now, 3))
        now = alpha * value + (1 - alpha) * now
    return [*out, round(now, 3)]
`,
    `
Half and half :: level([10, 20, 20], 0.5) => [10, 15.0, 17.5]
---
Alpha 1: simply the last one :: level([1, 5, 9], 1) => [1, 5, 9]
One value :: level([4], 0.3) => [4]
`,
    [
      "The forecast for a day is the level before that day.",
      "Note the forecast first, then learn from the value.",
      "At the end there's one more, for the future.",
    ],
    "Noting the level after it has seen the value, which is cheating.",
  ),
  problem(
    "time_series",
    "medium",
    "backtest",
    "Test on the past, honestly",
    "backtesting",
    "Write `backtest(values, first, model)`: for each place from `first` on, call `model(values before it)` and compare. Return the mean absolute error, rounded to 3 places.",
    "def backtest(values, first, model):",
    `
def backtest(values, first, model):
    errors = [abs(model(values[:i]) - values[i]) for i in range(first, len(values))]
    return round(sum(errors) / len(errors), 3)
`,
    `
Like yesterday :: backtest([1, 2, 4, 7], 1, lambda past: past[-1]) => 2.0
---
The model never sees the day itself :: backtest([1, 2, 3], 1, lambda past: len(past) + 1) => 0.0
The average so far :: backtest([2, 4, 6], 1, lambda past: sum(past) / len(past)) => 2.5
`,
    [
      "One forecast for each day, with only the past.",
      "`values[:i]` holds everything before day i.",
      "Average the sizes of the errors.",
    ],
    "Handing over values[:i + 1], which holds the answer.",
  ),
  problem(
    "time_series",
    "medium",
    "difference",
    "Take out the trend",
    "differencing",
    "Write `differ(values, lag=1)` and `restore(first, changes)`; then `there_and_back(values, lag)` returns `(changes, values again)`. `differ` gives `v[i] − v[i − lag]`; `restore` starts from the first `lag` values.",
    "def there_and_back(values, lag):",
    `
def differ(values, lag=1):
    return [values[i] - values[i - lag] for i in range(lag, len(values))]


def restore(first, changes):
    out = list(first)
    lag = len(first)
    for change in changes:
        out.append(out[-lag] + change)
    return out


def there_and_back(values, lag):
    changes = differ(values, lag)
    return changes, restore(values[:lag], changes)
`,
    `
Steady growth becomes flat :: there_and_back([1, 3, 5, 7], 1) => ([2, 2, 2], [1, 3, 5, 7])
---
Against last season :: there_and_back([1, 9, 2, 10], 2) => ([1, 1], [1, 9, 2, 10])
Too short :: there_and_back([5], 1) => ([], [5])
`,
    [
      "The change against `lag` places before.",
      "To restore, add the change to the value `lag` places back.",
      "In the growing list that's `out[-lag]`.",
    ],
    "Adding all changes to the first value, even when lag is more than 1.",
  ),
  problem(
    "time_series",
    "hard",
    "changepoint",
    "Where did it change?",
    "change points",
    "Write `change(values)`: the place `i` (1 to n − 1) that splits the list best: the one with the smallest sum of squared distances from the averages of `values[:i]` and `values[i:]`. The first, if equal. `None` for fewer than 2 values.",
    "def change(values):",
    `
def change(values):
    n = len(values)
    if n < 2:
        return None
    total, squares = sum(values), sum(v * v for v in values)
    best, left = None, 0.0
    for i in range(1, n):
        left += values[i - 1]
        error = squares - left * left / i - (total - left) ** 2 / (n - i)
        if best is None or error < best[0] - 1e-9:
            best = (error, i)
    return best[1]
`,
    `
A jump :: change([1, 1, 2, 9, 9, 8]) => 3
---
Long lists are quick :: change([0] * 30000 + [5] * 30000) => 30000
No change at all: the first place :: change([4, 4, 4]) => 1
Too short :: change([1]) => None
`,
    [
      "Try each place, and measure both sides.",
      "Σ(v − mean)² = Σv² − (Σv)² / n.",
      "With a running sum, each place takes only a moment.",
    ],
    "Working out both averages from scratch at each place, which is far too slow.",
  ),
  /* ---------------------------------------------------------------------------- Recommending */
  problem(
    "recsys",
    "easy",
    "popular",
    "What everybody likes",
    "popularity, baselines",
    "Write `popular(likes, user, n)`: `likes` is a list of `(user, item)`. Return the `n` items liked by the most different people that `user` hasn't liked yet. Ties by name.",
    "def popular(likes, user, n):",
    `
def popular(likes, user, n):
    fans = {}
    for who, item in likes:
        fans.setdefault(item, set()).add(who)
    new = [item for item, people in fans.items() if user not in people]
    return sorted(new, key=lambda item: (-len(fans[item]), item))[:n]
`,
    `
Nothing they know already :: popular([("a", "x"), ("b", "x"), ("b", "y"), ("c", "y"), ("c", "z")], "a", 2) => ["y", "z"]
---
The same like twice counts once :: popular([("b", "p"), ("b", "p"), ("b", "q"), ("c", "q")], "a", 1) => ["q"]
A new user :: popular([("a", "x")], "new", 5) => ["x"]
`,
    [
      "A set of people for each item.",
      "Leave out what the user has.",
      "Sort by the size of the set.",
    ],
    "Counting likes and not people.",
  ),
  problem(
    "recsys",
    "medium",
    "item-similar",
    "Who bought this also bought",
    "collaborative filtering",
    "Write `similar(baskets, item, n)`: baskets are sets. For each other item: `together / √(baskets with item × baskets with other)`. Return the best `n` as `(name, score rounded to 3 places)`, only those above 0, ties by name.",
    "def similar(baskets, item, n):",
    `
from math import sqrt


def similar(baskets, item, n):
    count, both = {}, {}
    for basket in baskets:
        for name in basket:
            count[name] = count.get(name, 0) + 1
            if item in basket and name != item:
                both[name] = both.get(name, 0) + 1
    scores = [(name, round(b / sqrt(count[item] * count[name]), 3)) for name, b in both.items()]
    return sorted(scores, key=lambda s: (-s[1], s[0]))[:n]
`,
    `
Tea goes with milk :: similar([{"tea", "milk"}, {"tea", "milk", "bread"}, {"bread"}], "tea", 2) => [("milk", 1.0), ("bread", 0.5)]
---
Something that's in every basket isn't special :: similar([{"a", "bag"}, {"a", "b", "bag"}, {"a", "b", "bag"}, {"bag"}], "b", 1) => [("a", 0.816)]
Never bought :: similar([{"a"}], "zzz", 3) => []
`,
    [
      "Count each item, and each item together with yours.",
      "Divide by the root of both counts, so bestsellers don't win everywhere.",
      "Only items that came together at least once have a score.",
    ],
    "Sorting by how often they came together, which always gives the bestseller.",
  ),
  problem(
    "recsys",
    "medium",
    "factor-step",
    "Taste in two numbers",
    "matrix factorisation",
    "Write `step(user, item, rating, rate, strength)`: `miss = rating − user · item`; `user += rate · (miss · item − strength · user)`, and the same for the item with the **old** user. Return both new vectors, rounded to 4 places.",
    "def step(user, item, rating, rate, strength):",
    `
def step(user, item, rating, rate, strength):
    miss = rating - sum(u * i for u, i in zip(user, item))
    return (
        [round(u + rate * (miss * i - strength * u), 4) for u, i in zip(user, item)],
        [round(i + rate * (miss * u - strength * i), 4) for u, i in zip(user, item)],
    )
`,
    `
Both move :: step([1.0, 0.0], [1.0, 1.0], 3.0, 0.1, 0.0) => ([1.2, 0.2], [1.2, 1.0])
---
Already right :: step([1.0], [2.0], 2.0, 0.1, 0.0) => ([1.0], [2.0])
The penalty pulls towards 0 :: step([1.0], [2.0], 2.0, 0.1, 0.5) => ([0.95], [1.9])
`,
    [
      "The dot product is the guess.",
      "Each moves in the direction of the other, by the miss.",
      "Use the old values for both.",
    ],
    "Changing the user first and then using the new one for the item.",
  ),
  problem(
    "recsys",
    "medium",
    "ndcg",
    "Good ones at the top",
    "ranking, NDCG",
    "Write `ndcg(gains, k)`: gains in the order shown. DCG adds `gain / log2(place + 1)`, places from 1. Divide by the DCG of the best order. Rounded to 3 places, 0.0 if all gains are 0.",
    "def ndcg(gains, k):",
    `
from math import log2


def ndcg(gains, k):
    dcg = lambda g: sum(x / log2(i + 2) for i, x in enumerate(g[:k]))
    best = dcg(sorted(gains, reverse=True))
    return round(dcg(gains) / best, 3) if best else 0.0
`,
    `
The best one came second :: ndcg([0, 1], 2) => 0.631
---
Perfect order :: ndcg([3, 2, 1], 3) => 1.0
The best lies beyond k :: ndcg([0, 0, 5], 2) => 0.0
Nothing good :: ndcg([0, 0], 2) => 0.0
`,
    [
      "A gain is worth less further down.",
      "Sort the gains to get the best possible order.",
      "Sort all of them first, and cut at k afterwards.",
    ],
    "Cutting at k before sorting, which hides that the best was missed.",
  ),
  problem(
    "recsys",
    "hard",
    "diverse",
    "Not ten times the same",
    "diversity, re-ranking",
    "Write `pick(scores, similar, n, trade)`: `scores` maps items to scores, `similar(a, b)` gives 0 to 1. Pick one after another: the item with the highest `trade × score − (1 − trade) × largest similarity to anything picked` (0 for the first). Ties by name.",
    "def pick(scores, similar, n, trade):",
    `
def pick(scores, similar, n, trade):
    left, out = set(scores), []
    while left and len(out) < n:
        worth = lambda i: trade * scores[i] - (1 - trade) * max((similar(i, o) for o in out), default=0)
        best = min(left, key=lambda i: (-round(worth(i), 9), i))
        out.append(best)
        left.remove(best)
    return out
`,
    `
A different one comes second :: pick({"a1": 0.9, "a2": 0.85, "b1": 0.6}, lambda x, y: float(x[0] == y[0]), 2, 0.5) => ["a1", "b1"]
Only the score counts :: pick({"a1": 0.9, "a2": 0.85, "b1": 0.6}, lambda x, y: float(x[0] == y[0]), 2, 1.0) => ["a1", "a2"]
---
More asked than there are :: pick({"x": 1.0}, lambda a, b: 0.0, 5, 0.5) => ["x"]
Ties by name :: pick({"b": 1.0, "a": 1.0}, lambda a, b: 0.0, 2, 0.5) => ["a", "b"]
`,
    [
      "Pick one at a time: each pick changes the worth of the rest.",
      "Compare with the picked item that's most similar.",
      "For the first pick there's nothing to compare with.",
    ],
    "Working out all scores once at the start.",
  ),
  /* ----------------------------------------------------------------------- Learning by reward */
  problem(
    "rl",
    "easy",
    "returns",
    "What's it worth later?",
    "returns, discount",
    "Write `returns(rewards, gamma)`: for each step, its reward plus gamma times what comes after. Rounded to 4 places.",
    "def returns(rewards, gamma):",
    `
def returns(rewards, gamma):
    out, later = [], 0.0
    for reward in reversed(rewards):
        later = reward + gamma * later
        out.append(round(later, 4))
    return out[::-1]
`,
    `
A prize at the end :: returns([0, 0, 1], 0.5) => [0.25, 0.5, 1.0]
---
Gamma 0: only now :: returns([1, 2, 3], 0) => [1.0, 2.0, 3.0]
Gamma 1: everything :: returns([1, 2, 3], 1) => [6.0, 5.0, 3.0]
None :: returns([], 0.9) => []
`,
    [
      "Go backwards from the end.",
      "One number carries what comes later.",
      "Turn the list round at the end.",
    ],
    "Adding up from the front for each step, which is slow for long games.",
  ),
  problem(
    "rl",
    "medium",
    "epsilon-greedy",
    "Try, or stay with the best?",
    "bandits",
    "Write `play(pull, arms, rounds, epsilon, seed=0)`: with `random.Random(seed)`, in each round: if `random() < epsilon`, take `randrange(arms)`, otherwise the arm with the highest average so far (the first, if equal; untried ones have 0). Return how often each arm was pulled.",
    "def play(pull, arms, rounds, epsilon, seed=0):",
    `
import random


def play(pull, arms, rounds, epsilon, seed=0):
    rnd = random.Random(seed)
    count, mean = [0] * arms, [0.0] * arms
    for _ in range(rounds):
        arm = rnd.randrange(arms) if rnd.random() < epsilon else mean.index(max(mean))
        count[arm] += 1
        mean[arm] += (pull(arm) - mean[arm]) / count[arm]
    return count
`,
    `
Never trying anything new :: play(lambda arm: arm, 3, 10, 0.0) => [10, 0, 0]
---
With a little trying, it finds the best :: (lambda c: c[2] > 700)(play(lambda arm: arm, 3, 1000, 0.1)) => True
Every round counts :: sum(play(lambda arm: 1, 4, 57, 0.5, seed=3)) => 57
`,
    [
      "Two lists: how often, and the average so far.",
      "A running average: add (new − old) ÷ count.",
      "Draw `random()` first, and only then the arm.",
    ],
    "Never trying the others, so the first arm that pays wins forever.",
  ),
  problem(
    "rl",
    "medium",
    "q-update",
    "Learn from one step",
    "Q-learning",
    "`q` maps states to a dictionary of actions. Write `learn(q, state, action, reward, after, rate, gamma)`: move `q[state][action]` towards `reward + gamma × best value of after`. `after` may be `None` (the end). Return the new value rounded to 4 places, and store it in `q`.",
    "def learn(q, state, action, reward, after, rate, gamma):",
    `
def learn(q, state, action, reward, after, rate, gamma):
    best = max(q[after].values()) if after is not None and q.get(after) else 0.0
    old = q[state][action]
    q[state][action] = round(old + rate * (reward + gamma * best - old), 4)
    return q[state][action]
`,
    `
The best next step counts :: learn({"a": {"go": 0.0}, "b": {"x": 1.0, "y": 5.0}}, "a", "go", 1, "b", 0.5, 0.9) => 2.75
---
The end :: learn({"a": {"go": 2.0}}, "a", "go", 10, None, 0.5, 0.9) => 6.0
It's stored :: (lambda q: (learn(q, "a", "go", 1, None, 1.0, 0.9), q)[1])({"a": {"go": 0.0}}) => {"a": {"go": 1.0}}
`,
    [
      "The aim: the reward now, plus the best that can follow.",
      "At the end nothing follows.",
      "Go only a part of the way: rate × (aim − old).",
    ],
    "Using the action that was taken next and not the best one.",
  ),
  problem(
    "rl",
    "hard",
    "value-iteration",
    "Plan in a small world",
    "value iteration",
    "`world` maps each state to `{action: (reward, next state)}`; an empty dictionary is the end. Write `plan(world, gamma, rounds=100)`: repeat `V(s) = max(reward + gamma · V(next))`, all states from the old values, ends stay 0. Return `{state: best action}` for states that aren't ends, ties by the alphabet.",
    "def plan(world, gamma, rounds=100):",
    `
def plan(world, gamma, rounds=100):
    value = dict.fromkeys(world, 0.0)
    worth = lambda move: move[0] + gamma * value[move[1]]
    for _ in range(rounds):
        value = {s: max(map(worth, moves.values())) if moves else 0.0 for s, moves in world.items()}
    return {
        s: min(moves, key=lambda a: (-round(worth(moves[a]), 9), a)) for s, moves in world.items() if moves
    }
`,
    `
A small prize now, or a large one later :: plan({"a": {"take": (1, "end"), "walk": (0, "b")}, "b": {"open": (10, "end")}, "end": {}}, 0.9) => {"a": "walk", "b": "open"}
Impatient :: plan({"a": {"take": (1, "end"), "walk": (0, "b")}, "b": {"open": (10, "end")}, "end": {}}, 0.05)["a"] => "take"
---
A tie :: plan({"s": {"y": (1, "e"), "x": (1, "e")}, "e": {}}, 0.9) => {"s": "x"}
Round and round :: plan({"s": {"stay": (1, "s"), "leave": (5, "e")}, "e": {}}, 0.9) => {"s": "stay"}
`,
    [
      "The value of a state: the best of its actions.",
      "Repeat until the values stop changing much.",
      "At the end, take the best action for each state.",
    ],
    "Taking the action with the largest reward right now.",
  ),
  problem(
    "rl",
    "medium",
    "softmax-policy",
    "Choose by preference",
    "policy gradient",
    "Write `improve(prefs, chosen, reward, usual, rate)`: chances are the softmax of `prefs`. Add `rate × (reward − usual) × (1 − chance)` to the chosen one, and take `rate × (reward − usual) × chance` from each other. Rounded to 4 places.",
    "def improve(prefs, chosen, reward, usual, rate):",
    `
from math import exp


def improve(prefs, chosen, reward, usual, rate):
    top = max(prefs)
    parts = [exp(p - top) for p in prefs]
    push = rate * (reward - usual)
    return [round(p + push * ((i == chosen) - e / sum(parts)), 4) for i, (p, e) in enumerate(zip(prefs, parts))]
`,
    `
Better than usual :: improve([0.0, 0.0], 0, 3, 1, 0.1) => [0.1, -0.1]
---
Worse than usual :: improve([0.0, 0.0], 0, 0, 1, 0.1) => [-0.05, 0.05]
Just as usual :: improve([1.0, 2.0], 1, 5, 5, 0.1) => [1.0, 2.0]
`,
    [
      "Compare the reward with the usual one.",
      "The chosen one goes up, the others go down, in proportion to their chances.",
      "In one formula: push × (is it chosen? − chance).",
    ],
    "Leaving out the usual reward, so even poor choices are praised.",
  ),
  /* ----------------------------------------------------------------------- Data engineering */
  problem(
    "data_eng",
    "easy",
    "validate-rows",
    "Stop bad rows at the door",
    "data quality",
    "Write `sort_out(rows, rules)`: `rules` maps column names to functions that say `True` for a good value. Return `(good rows, bad)`, where bad is a list of `(row number, [columns in trouble, sorted])`. A missing column is trouble too.",
    "def sort_out(rows, rules):",
    `
def sort_out(rows, rules):
    good, bad = [], []
    for i, row in enumerate(rows):
        wrong = sorted(c for c, fine in rules.items() if c not in row or not fine(row[c]))
        if wrong:
            bad.append((i, wrong))
        else:
            good.append(row)
    return good, bad
`,
    `
One good, one bad :: sort_out([{"age": 20}, {"age": -5}], {"age": lambda v: v >= 0}) => ([{"age": 20}], [(1, ["age"])])
---
Missing :: sort_out([{}], {"b": bool, "a": bool}) => ([], [(0, ["a", "b"])])
No rules: all good :: sort_out([{"x": 1}], {}) => ([{"x": 1}], [])
`,
    [
      "Collect all trouble of a row and not only the first.",
      "Ask whether the column is there before you test it.",
      "Good rows go one way, bad ones the other.",
    ],
    "Throwing bad rows away without a word.",
  ),
  problem(
    "data_eng",
    "medium",
    "incremental",
    "Load only what's new",
    "pipelines, watermarks",
    "Write `load(table, rows, mark)`: `table` maps ids to rows. Take only rows with `at > mark`. Insert or replace by `id`, but never replace a row with an older `at`. Return the new mark: the largest `at` seen, or the old one. `table` is changed in place.",
    "def load(table, rows, mark):",
    `
def load(table, rows, mark):
    new = mark
    for row in rows:
        if row["at"] <= mark:
            continue
        new = max(new, row["at"])
        old = table.get(row["id"])
        if old is None or row["at"] >= old["at"]:
            table[row["id"]] = row
    return new
`,
    `
Only the new one :: (lambda t: (load(t, [{"id": 1, "at": 3}, {"id": 2, "at": 7}], 5), t))({}) => (7, {2: {"id": 2, "at": 7}})
---
Running it twice changes nothing :: (lambda t, r: (load(t, r, load(t, r, 0)), len(t)))({}, [{"id": 1, "at": 3}]) => (3, 1)
An older version comes late :: (lambda t: (load(t, [{"id": 1, "at": 9}, {"id": 1, "at": 8}], 5), t[1]["at"]))({}) => (9, 9)
Nothing new :: load({}, [], 4) => 4
`,
    [
      "Compare each row with the old mark and not with the new one.",
      "Look at what's in the table before you replace it.",
      "The new mark is the largest time you've seen.",
    ],
    "Raising the mark inside the loop, which skips rows that come in another order.",
  ),
  problem(
    "data_eng",
    "medium",
    "partition",
    "Files by day",
    "partitions",
    'Write `paths(rows, folder)`: rows have `day` (`"2026-03-09"`) and `city`. Return `{path: number of rows}` with paths like `folder/year=2026/month=03/city=pune`. Cities in small letters, spaces become `-`.',
    "def paths(rows, folder):",
    `
def paths(rows, folder):
    out = {}
    for row in rows:
        year, month, _ = row["day"].split("-")
        city = row["city"].strip().lower().replace(" ", "-")
        path = f"{folder}/year={year}/month={month}/city={city}"
        out[path] = out.get(path, 0) + 1
    return out
`,
    `
One path for two rows :: paths([{"day": "2026-03-09", "city": "Pune"}, {"day": "2026-03-10", "city": "pune "}], "sales") => {"sales/year=2026/month=03/city=pune": 2}
---
Spaces :: list(paths([{"day": "2025-12-01", "city": "New Delhi"}], "x")) => ["x/year=2025/month=12/city=new-delhi"]
None :: paths([], "x") => {}
`,
    [
      "Cut the day at the dashes.",
      "Clean the city before you use it.",
      "Keep the 0 in the month, so folders sort well.",
    ],
    "Turning the month into a number, so 03 becomes 3.",
  ),
  problem(
    "data_eng",
    "medium",
    "schema-change",
    "Did the table change?",
    "schemas",
    'Write `compare(old, new)`: two dictionaries from column to type. Return `(breaking, harmless)`, both sorted lists: `"removed x"` and `"x: int to text"` are breaking, `"added y"` is harmless, and so is `"x: int to float"`.',
    "def compare(old, new):",
    `
def compare(old, new):
    breaking = [f"removed {c}" for c in old if c not in new]
    harmless = [f"added {c}" for c in new if c not in old]
    for c in old:
        if c in new and old[c] != new[c]:
            line = f"{c}: {old[c]} to {new[c]}"
            (harmless if (old[c], new[c]) == ("int", "float") else breaking).append(line)
    return sorted(breaking), sorted(harmless)
`,
    `
All kinds :: compare({"a": "int", "b": "text"}, {"a": "text", "c": "int"}) => (["a: int to text", "removed b"], ["added c"])
---
Whole numbers to decimals :: compare({"a": "int"}, {"a": "float"}) => ([], ["a: int to float"])
The other way loses something :: compare({"a": "float"}, {"a": "int"}) => (["a: float to int"], [])
Nothing changed :: compare({"a": "int"}, {"a": "int"}) => ([], [])
`,
    [
      "Three questions: what's gone, what's new, what's different?",
      "Only one change of type is harmless.",
      "Sort both lists at the end.",
    ],
    "Treating float to int as harmless, too.",
  ),
  problem(
    "data_eng",
    "hard",
    "external-sort",
    "Merge sorted files",
    "streams, heaps",
    "Write a generator `merge(streams)`: joins any number of sorted streams into one sorted stream. It may hold only one waiting value for each stream.",
    "def merge(streams):",
    `
import heapq


def merge(streams):
    heap, readers = [], [iter(s) for s in streams]
    for i, reader in enumerate(readers):
        for value in reader:
            heap.append((value, i))
            break
    heapq.heapify(heap)
    while heap:
        value, i = heap[0]
        yield value
        for new in readers[i]:
            heapq.heapreplace(heap, (new, i))
            break
        else:
            heapq.heappop(heap)
`,
    `
Three files :: list(merge([[1, 4], [2, 3], [5]])) => [1, 2, 3, 4, 5]
---
Empty ones :: list(merge([[], [1], []])) => [1]
Endless streams :: (lambda it, m: [next(m) for _ in range(5)])(__import__("itertools"), merge([__import__("itertools").count(0, 2), __import__("itertools").count(1, 2)])) => [0, 1, 2, 3, 4]
Equal values :: list(merge([[1, 1], [1]])) => [1, 1, 1]
`,
    [
      "The next value is always the smallest of the waiting ones.",
      "A heap finds it quickly. Keep (value, stream number).",
      "After giving one out, read the next from the same stream.",
    ],
    "Reading everything into one list and sorting it.",
  ),
  /* --------------------------------------------------------------- Design, product, pictures */
  problem(
    "ml_design",
    "medium",
    "qps",
    "How many machines will it take?",
    "capacity",
    "Write `machines(people, calls_each, ms, cores, peak=3, busy=0.7)`: calls a day over 86,400 seconds, times `peak`; one core does `1000 / ms` calls a second and may be `busy` that much. Return `(calls a second at the peak, rounded to 1 place, machines rounded up)`.",
    "def machines(people, calls_each, ms, cores, peak=3, busy=0.7):",
    `
from math import ceil


def machines(people, calls_each, ms, cores, peak=3, busy=0.7):
    load = people * calls_each / 86_400 * peak
    each = 1000 / ms * cores * busy
    return round(load, 1), max(1, ceil(load / each))
`,
    `
A million people :: machines(1_000_000, 10, 50, 8) => (347.2, 4)
---
Tiny: still one :: machines(10, 1, 50, 8) => (0.0, 1)
Ten times slower :: machines(1_000_000, 10, 500, 8)[1] => 32
`,
    [
      "First the calls in one second on average, then at the peak.",
      "Then what one machine can do.",
      "Divide and round up, but at least one.",
    ],
    "Planning for the average and falling over in the evening.",
  ),
  problem(
    "ml_design",
    "medium",
    "two-stage",
    "A quick pass, then a careful one",
    "retrieval and ranking",
    "Write `rank(items, quick, slow, keep, n)`: take the `keep` best by `quick`, then sort only those by `slow` and return `n`. Ties keep the order they had. `slow` is expensive: call it once for each kept item and for no other.",
    "def rank(items, quick, slow, keep, n):",
    `
def rank(items, quick, slow, keep, n):
    few = sorted(items, key=quick, reverse=True)[:keep]
    return sorted(few, key=slow, reverse=True)[:n]
`,
    `
The careful one decides among a few :: rank([1, 2, 3, 4], lambda x: x, lambda x: -x, 3, 2) => [2, 3]
---
The slow one is called three times :: (lambda seen: (rank(range(100), lambda x: x, lambda x: (seen.append(x), x)[1], 3, 1), len(seen))[1])([]) => 3
Fewer than asked :: rank([5], abs, abs, 10, 10) => [5]
`,
    [
      "Two sorts, and a cut in between.",
      "`sorted` with a key calls it once for each item.",
      "`reverse=True` keeps equal ones in their order.",
    ],
    "Sorting everything with the slow one.",
  ),
  problem(
    "ml_design",
    "hard",
    "cost-threshold",
    "Where to draw the line",
    "thresholds, cost",
    "Write `cheapest(real, scores, miss, false_alarm)`: say yes when `score >= t`. Try each different score as t, and also infinity (never yes). Return `(t, cost)` with the lowest total cost; the highest t, if equal.",
    "def cheapest(real, scores, miss, false_alarm):",
    `
def cheapest(real, scores, miss, false_alarm):
    best = (float("inf"), sum(real) * miss)
    order = sorted(zip(scores, real), reverse=True)
    cost = best[1]
    for i, (score, yes) in enumerate(order):
        cost += -miss if yes else false_alarm
        last = i + 1 == len(order) or order[i + 1][0] != score
        if last and cost < best[1]:
            best = (score, cost)
    return best
`,
    `
Missing one is expensive :: cheapest([1, 0, 1, 0], [0.9, 0.6, 0.4, 0.1], 100, 1) => (0.4, 1)
False alarms are expensive :: cheapest([1, 0, 1, 0], [0.9, 0.6, 0.4, 0.1], 1, 100) => (0.9, 1)
---
Better never :: cheapest([0, 0], [0.8, 0.9], 5, 5) => (float("inf"), 0)
Equal scores go together :: cheapest([1, 0], [0.5, 0.5], 10, 1) => (0.5, 1)
Long lists are quick :: cheapest([i % 2 for i in range(60000)], [i for i in range(60000)], 2, 1)[1] => 29999
`,
    [
      "Sort by score, from the highest down.",
      "Lowering the line by one either finds one or adds a false alarm.",
      "Only look at the cost once all equal scores are in.",
    ],
    "Counting from scratch for each line, which is far too slow.",
  ),
  problem(
    "ai_pm",
    "easy",
    "unit-cost",
    "Does each customer pay?",
    "unit economics",
    "Write `margin(price, calls, cost_each, fixed, customers)`: per month, in rupees. Return `(margin for each customer, customers needed to cover the fixed cost, profit now)`. Round the needed ones up. If the margin isn't above 0, they're `None`.",
    "def margin(price, calls, cost_each, fixed, customers):",
    `
from math import ceil


def margin(price, calls, cost_each, fixed, customers):
    each = price - calls * cost_each
    need = ceil(fixed / each) if each > 0 else None
    return each, need, each * customers - fixed
`,
    `
It pays from 100 on :: margin(500, 200, 2, 10000, 150) => (100, 100, 5000)
---
Every customer costs money :: margin(100, 200, 1, 1000, 10) => (-100, None, -2000)
Rounded up :: margin(300, 0, 0, 1000, 0) => (300, 4, -1000)
`,
    [
      "What's left of the price after the calls?",
      "How many of those leftovers cover the fixed cost?",
      "With nothing left over, no number of customers helps.",
    ],
    "Growing faster with a negative margin.",
  ),
  problem(
    "ai_pm",
    "medium",
    "funnel",
    "Where do people drop out?",
    "funnels",
    "Write `funnel(events, steps)`: `events` is a list of `(user, step)` in order of time. A person reaches step n only after all earlier steps, in order. Return the number of people for each step.",
    "def funnel(events, steps):",
    `
def funnel(events, steps):
    at = {}
    for user, step in events:
        now = at.get(user, 0)
        if now < len(steps) and steps[now] == step:
            at[user] = now + 1
    return [sum(reached > i for reached in at.values()) for i in range(len(steps))]
`,
    `
Two come, one buys :: funnel([("a", "open"), ("b", "open"), ("a", "cart"), ("a", "pay")], ["open", "cart", "pay"]) => [2, 1, 1]
---
Skipping doesn't count :: funnel([("a", "open"), ("a", "pay")], ["open", "cart", "pay"]) => [1, 0, 0]
Twice counts once :: funnel([("a", "open"), ("a", "open")], ["open", "cart"]) => [1, 0]
Other events in between :: funnel([("a", "open"), ("a", "help"), ("a", "cart")], ["open", "cart"]) => [1, 1]
`,
    [
      "Remember for each person how far they've come.",
      "An event counts only if it's the next step.",
      "At the end, count who got past each step.",
    ],
    "Counting events for each step by itself.",
  ),
  problem(
    "data_viz",
    "easy",
    "histogram",
    "Sort into bins",
    "histograms",
    "Write `bins(values, low, high, n)`: counts for `n` equally wide bins from `low` to `high`. The upper end belongs to the last bin; values outside are left out.",
    "def bins(values, low, high, n):",
    `
def bins(values, low, high, n):
    out = [0] * n
    for v in values:
        if low <= v <= high:
            out[min(int((v - low) / (high - low) * n), n - 1)] += 1
    return out
`,
    `
Two bins :: bins([1, 2, 6, 10], 0, 10, 2) => [2, 2]
---
Outside :: bins([-1, 5, 11], 0, 10, 1) => [1]
A value on the line belongs to the right bin :: bins([5], 0, 10, 2) => [0, 1]
`,
    [
      "Which share of the way from low to high?",
      "Times n, cut to a whole number: the bin.",
      "The upper end would fall into a bin too many.",
    ],
    "An error for the largest value.",
  ),
  problem(
    "data_viz",
    "medium",
    "nice-ticks",
    "Round numbers on the axis",
    "axes",
    "Write `ticks(low, high, most)`: the smallest step from 1, 2, 5 × a power of ten (also 0.1, 0.2…) that gives at most `most` ticks: multiples of the step within `low` to `high`. Return them rounded to 6 places.",
    "def ticks(low, high, most):",
    `
from math import ceil, floor


def ticks(low, high, most):
    for power in range(-6, 13):
        for base in (1, 2, 5):
            step = base * 10**power
            first, last = ceil(low / step - 1e-9), floor(high / step + 1e-9)
            if last - first + 1 <= most:
                return [round(i * step, 6) for i in range(first, last + 1)]
`,
    `
Up to a hundred :: ticks(0, 100, 6) => [0, 20, 40, 60, 80, 100]
---
Small numbers :: ticks(0, 1, 6) => [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]
Not from 0 :: ticks(13, 47, 5) => [20, 30, 40]
`,
    [
      "Try the steps from small to large.",
      "How many multiples of the step lie between both ends?",
      "Take the first step with few enough.",
    ],
    "Dividing the range evenly, which gives ticks such as 16.67.",
  ),
  /* ---------------------------------------------------------------- Python from the beginning */
  problem(
    "python_zero",
    "easy",
    "bill-split",
    "Split the bill",
    "numbers, functions",
    "Write `split(total, people)`: how many whole rupees each pays, and how many are left over: `(each, left)`.",
    "def split(total, people):",
    `
def split(total, people):
    return total // people, total % people
`,
    `
Ten rupees, three people :: split(10, 3) => (3, 1)
---
It fits :: split(12, 4) => (3, 0)
More people than rupees :: split(2, 5) => (0, 2)
`,
    ["Whole division: `//`.", "What's left: `%`.", "Return both, separated by a comma."],
    "Using `/`, which gives 3.33…",
  ),
  problem(
    "python_zero",
    "easy",
    "grade",
    "Marks to a grade",
    "if and else",
    'Write `grade(marks)`: 90 and above gives `"A"`, 75 and above `"B"`, 40 and above `"C"`, anything else `"F"`.',
    "def grade(marks):",
    `
def grade(marks):
    if marks >= 90:
        return "A"
    if marks >= 75:
        return "B"
    if marks >= 40:
        return "C"
    return "F"
`,
    `
A good one :: grade(92) => "A"
Exactly 75 :: grade(75) => "B"
---
Just passed :: grade(40) => "C"
Just missed :: grade(39) => "F"
Exactly 90 :: grade(90) => "A"
`,
    [
      "Begin with the highest.",
      "`>=` takes the number itself, too.",
      "After a return, nothing else in the function runs.",
    ],
    "Beginning with the lowest, so everybody gets a C.",
  ),
  problem(
    "python_zero",
    "easy",
    "count-vowels",
    "Count the vowels",
    "loops, text",
    "Write `vowels(text)`: how many letters are a, e, i, o or u, small or capital.",
    "def vowels(text):",
    `
def vowels(text):
    count = 0
    for letter in text.lower():
        if letter in "aeiou":
            count = count + 1
    return count
`,
    `
A name :: vowels("Aditi") => 3
---
None :: vowels("rhythm") => 0
Empty :: vowels("") => 0
Capitals :: vowels("AEIOU") => 5
`,
    [
      "Go through the text letter by letter.",
      "Make it small first.",
      '`letter in "aeiou"` asks whether it\'s one of them.',
    ],
    "Forgetting capital letters.",
  ),
  problem(
    "python_zero",
    "easy",
    "shopping-total",
    "Add up the basket",
    "dicts, loops",
    "Write `total(basket, prices)`: `basket` maps things to how many, `prices` to the price of one. A thing without a price costs nothing.",
    "def total(basket, prices):",
    `
def total(basket, prices):
    result = 0
    for thing, count in basket.items():
        result = result + count * prices.get(thing, 0)
    return result
`,
    `
Two kinds :: total({"pen": 2, "book": 1}, {"pen": 10, "book": 50}) => 70
---
Without a price :: total({"bag": 1}, {}) => 0
An empty basket :: total({}, {"pen": 10}) => 0
`,
    [
      "`.items()` gives the thing and its number.",
      "Number × price, and add it up.",
      "`prices.get(thing, 0)` gives 0 when it's missing.",
    ],
    "prices[thing], which stops with an error when it's missing.",
  ),
  problem(
    "python_zero",
    "medium",
    "password-check",
    "Is this password strong?",
    "text, conditions",
    'Write `weak(password)`: a list of what\'s missing, in this order: `"8 letters"` (shorter than 8 characters), `"a digit"`, `"a capital"`. An empty list means it\'s fine.',
    "def weak(password):",
    `
def weak(password):
    missing = []
    if len(password) < 8:
        missing.append("8 letters")
    if not any(c.isdigit() for c in password):
        missing.append("a digit")
    if not any(c.isupper() for c in password):
        missing.append("a capital")
    return missing
`,
    `
Two things missing :: weak("hello1") => ["8 letters", "a capital"]
A good one :: weak("Monsoon26") => []
---
Empty :: weak("") => ["8 letters", "a digit", "a capital"]
Only a digit missing :: weak("LongEnough") => ["a digit"]
`,
    [
      "Three questions, one after the other, and not elif.",
      "`any(…)` is true as soon as one letter fits.",
      "Add to a list, and return it at the end.",
    ],
    "Using elif, which names only the first thing.",
  ),
  problem(
    "python_zero",
    "medium",
    "number-guess",
    "Guess in the middle",
    "while, search",
    'Someone thinks of a number from `low` to `high`. `ask(n)` answers `"higher"`, `"lower"` or `"yes"`. Write `guess(ask, low, high)`: always ask the middle (`(low + high) // 2`) and return `(number, questions)`.',
    "def guess(ask, low, high):",
    `
def guess(ask, low, high):
    questions = 0
    while low <= high:
        middle = (low + high) // 2
        questions += 1
        answer = ask(middle)
        if answer == "yes":
            return middle, questions
        if answer == "higher":
            low = middle + 1
        else:
            high = middle - 1
    return None, questions
`,
    `
From 1 to 100 :: guess(lambda n: "yes" if n == 50 else "lower" if n > 50 else "higher", 1, 100) => (50, 1)
---
A million takes only 20 :: guess(lambda n: "yes" if n == 1_000_000 else "higher", 1, 1_000_000) => (1000000, 20)
The smallest :: guess(lambda n: "yes" if n == 1 else "lower", 1, 7) => (1, 3)
`,
    [
      "Each answer throws away half.",
      "Higher: the new low is one above the middle.",
      "Go on while there's something between low and high.",
    ],
    "Setting low to the middle itself, which can go round forever.",
  ),
  problem(
    "ai_coding",
    "medium",
    "review-diff",
    "Read a change before you accept it",
    "code review",
    "Write `summary(diff)`: a text in diff form. Return `(files, added, removed)`: names after `+++ b/`, and lines that begin with `+` or `-`. The lines `+++` and `---` don't count.",
    "def summary(diff):",
    `
def summary(diff):
    files, added, removed = [], 0, 0
    for line in diff.splitlines():
        if line.startswith("+++ "):
            files.append(line[4:].removeprefix("b/"))
        elif line.startswith("--- "):
            continue
        elif line.startswith("+"):
            added += 1
        elif line.startswith("-"):
            removed += 1
    return files, added, removed
`,
    `
One file :: summary("--- a/x.py\\n+++ b/x.py\\n-old\\n+new\\n+more\\n same") => (["x.py"], 2, 1)
---
Two files :: summary("--- a/a\\n+++ b/a\\n+1\\n--- a/b\\n+++ b/b\\n-1")[0] => ["a", "b"]
Nothing :: summary("") => ([], 0, 0)
`,
    [
      "Look at the start of each line.",
      "Test the longer marks first.",
      "Only then the single + and -.",
    ],
    "Counting the +++ line as an added one.",
  ),
  problem(
    "dev_tools",
    "easy",
    "status-codes",
    "What did the server say?",
    "HTTP",
    'Write `next_step(code)`: 2xx `"use it"`, 429 and 5xx `"try again later"`, 401 and 403 `"check your key"`, 404 `"check the address"`, any other `"fix your request"`.',
    "def next_step(code):",
    `
def next_step(code):
    if 200 <= code < 300:
        return "use it"
    if code == 429 or code >= 500:
        return "try again later"
    if code in (401, 403):
        return "check your key"
    if code == 404:
        return "check the address"
    return "fix your request"
`,
    `
All good :: next_step(200) => "use it"
Too many calls :: next_step(429) => "try again later"
---
The server's fault :: next_step(503) => "try again later"
No right to be here :: next_step(403) => "check your key"
Your fault :: next_step(422) => "fix your request"
Created :: next_step(201) => "use it"
`,
    [
      "The first digit tells you whose turn it is.",
      "429 begins with 4, but waiting helps.",
      "Special numbers first, then the rest.",
    ],
    "Trying again after a 400, which never helps.",
  ),
  problem(
    "dev_tools",
    "medium",
    "paginate",
    "Fetch every page",
    "APIs, pages",
    '`get(cursor)` returns `{"items": […], "next": cursor or None}`; the first call takes `None`. Write `everything(get, most=100)`: all items of all pages, at most `most` calls.',
    "def everything(get, most=100):",
    `
def everything(get, most=100):
    items, cursor = [], None
    for _ in range(most):
        page = get(cursor)
        items.extend(page["items"])
        cursor = page["next"]
        if cursor is None:
            break
    return items
`,
    `
Two pages :: everything(lambda c: {"items": [1, 2], "next": "b"} if c is None else {"items": [3], "next": None}) => [1, 2, 3]
---
A cursor of 0 isn't the end :: everything(lambda c: {None: {"items": ["a"], "next": 0}, 0: {"items": ["b"], "next": None}}[c]) => ["a", "b"]
A server that never ends :: len(everything(lambda c: {"items": [1], "next": 1}, most=7)) => 7
`,
    [
      "Each answer tells you how to ask for the next page.",
      "Stop when `next` is None, and not when it's false.",
      "A limit protects you from a page that leads to itself.",
    ],
    "Writing `while cursor:`, which stops at 0 and never starts at None.",
  ),
];
