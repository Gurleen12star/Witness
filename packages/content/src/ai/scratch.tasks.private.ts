import { formula, list, p, pyTask, type Built } from "./kit.js";

/** Server only: Tasks 2 to 4 of LLMs from scratch, modules 1 to 3. */

export const scratchBuilt: Built[] = [
  pyTask({
    id: "ai-llm-1-easy",
    moduleId: "ai-llm-1",
    difficulty: "easy",
    title: "Task 2: count the pairs",
    statement: [
      p(
        "Write `bigrams(words)` that returns `{(a, b): count}` over all words, with `.` as the start and end sign. Then `chances(counts, before)` that returns `{letter: chance}` for what follows `before`. It's empty if `before` was never seen.",
      ),
    ],
    examples: [
      { input: 'bigrams(["ab"])', output: "{('.', 'a'): 1, ('a', 'b'): 1, ('b', '.'): 1}" },
    ],
    starter: `
def bigrams(words):
    return {}


def chances(counts, before):
    return {}
`,
    visible: [
      [
        "One word",
        `expect_equal(dict(bigrams(["ab"])), {(".", "a"): 1, ("a", "b"): 1, ("b", "."): 1})`,
      ],
      [
        "After an a",
        `
got = chances(bigrams(["asha", "usha", "sana"]), "a")
expect_close([got["s"], got["n"], got["."]], [0.2, 0.2, 0.6])
`,
      ],
    ],
    hidden: [
      [
        "Chances add up to 1 for every letter",
        `
c = bigrams("anita ravi sita nisha tara".split())
for a in {pair[0] for pair in c}:
    expect_close(sum(chances(c, a).values()), 1.0)
`,
      ],
      [
        "Never seen, no words, and an empty word",
        `expect_equal((chances(bigrams(["a"]), "z"), dict(bigrams([])), dict(bigrams([""]))), ({}, {}, {(".", "."): 1}))`,
      ],
      ["Other scripts work", `expect_equal(bigrams(["मी"])[("म", "ी")], 1)`],
      [
        "Looking up adds nothing to the counts",
        `c = bigrams(["ab"]); n = len(c); chances(c, "q"); expect_equal(len(c), n)`,
      ],
    ],
    hints: [
      'Put the sign around the word: `padded = "." + word + "."`.',
      "`zip(padded, padded[1:])` gives all neighbours.",
      "For the chances, collect the pairs that begin with `before`, add them up, and divide each by the sum.",
    ],
    solution: `
def bigrams(words):
    counts = {}
    for word in words:
        padded = "." + word + "."
        for pair in zip(padded, padded[1:]):
            counts[pair] = counts.get(pair, 0) + 1
    return counts


def chances(counts, before):
    row = {b: n for (a, b), n in counts.items() if a == before}
    total = sum(row.values())
    return {b: n / total for b, n in row.items()}
`,
    mistakes: [
      "Forgetting the end sign, so the model never learns to stop.",
      "Dividing by all pairs instead of those that begin with the letter.",
    ],
    tags: ["bigram", "language model"],
  }),
  pyTask({
    id: "ai-llm-1-medium",
    moduleId: "ai-llm-1",
    difficulty: "medium",
    title: "Task 3: smoothing and the loss",
    statement: [
      p(
        "Write a class `Bigram(words, add=1.0)`. Its `letters` are `.` and all letters of the words, sorted. `chance(a, b)` uses smoothing:",
      ),
      formula(
        "P(b | a) = (count(a, b) + add) / (count of all pairs from a + add × number of letters)",
      ),
      p(
        '`loss(words)` is the average of −log P over all pairs of these words. A letter the model doesn\'t know raises `ValueError`. With `add = 0` and an unseen pair, the loss is infinite (`float("inf")`), without an error. No words raise `ValueError`.',
      ),
    ],
    starter: `
import math


class Bigram:
    def __init__(self, words, add=1.0):
        self.letters = []

    def chance(self, a, b):
        return 0.0

    def loss(self, words):
        return 0.0
`,
    visible: [
      [
        "The letters and one chance",
        `
m = Bigram(["asha", "usha", "sana"], add=1)
expect_equal(m.letters, [".", "a", "h", "n", "s", "u"])
expect_close(m.chance("a", "n"), 2 / 11)
`,
      ],
      [
        "The loss of a name",
        `
m = Bigram(["ab"], add=0)
expect_close(m.loss(["ab"]), 0.0)
`,
      ],
    ],
    hidden: [
      [
        "Every row adds up to 1, for any add",
        `
for add in (0.1, 1, 50):
    m = Bigram("anita ravi sita".split(), add)
    for a in m.letters:
        expect_close(sum(m.chance(a, b) for b in m.letters), 1.0)
`,
      ],
      [
        "A huge add knows nothing",
        `
m = Bigram("anita ravi sita".split(), add=1e9)
expect_close(m.loss(["tara"]), math.log(len(m.letters)), tol=1e-4)
`,
      ],
      [
        "Unseen pairs: infinite without smoothing, finite with it",
        `
words = ["ab", "ba"]
expect_equal(Bigram(words, 0).loss(["aa"]), float("inf"))
check(math.isfinite(Bigram(words, 1).loss(["aa"])), "with add 1 it should be finite")
`,
      ],
      [
        "Unknown letters and no words are refused",
        `
for words in (["xyz"], []):
    try:
        Bigram(["ab"]).loss(words); check(False, f"should refuse {words}")
    except ValueError:
        pass
`,
      ],
      [
        "Averaged over pairs, not over words",
        `
m = Bigram(["ab", "a"], 1)
pairs = [(".", "a"), ("a", "b"), ("b", "."), (".", "a"), ("a", ".")]
expect_close(m.loss(["ab", "a"]), -sum(math.log(m.chance(a, b)) for a, b in pairs) / 5)
`,
      ],
    ],
    hints: [
      "Count pairs and also how many begin with each letter, both in the constructor.",
      "In `loss`, go through all pairs, check that both letters are known, and add up the logs.",
      '`math.log(0)` raises an error, so return `float("inf")` yourself when a chance is 0.',
    ],
    solution: `
import math


class Bigram:
    def __init__(self, words, add=1.0):
        self.add, self.pairs, self.starts = add, {}, {}
        self.letters = sorted({"."} | set("".join(words)))
        for word in words:
            for a, b in self._pairs(word):
                self.pairs[a, b] = self.pairs.get((a, b), 0) + 1
                self.starts[a] = self.starts.get(a, 0) + 1

    @staticmethod
    def _pairs(word):
        padded = "." + word + "."
        return list(zip(padded, padded[1:]))

    def chance(self, a, b):
        for letter in (a, b):
            if letter not in self.letters:
                raise ValueError(f"the model doesn't know {letter!r}")
        below = self.starts.get(a, 0) + self.add * len(self.letters)
        return (self.pairs.get((a, b), 0) + self.add) / below if below else 0.0

    def loss(self, words):
        found = [self.chance(a, b) for word in words for a, b in self._pairs(word)]
        if not found:
            raise ValueError("there are no words")
        if min(found) == 0:
            return float("inf")
        return -sum(math.log(chance) for chance in found) / len(found)
`,
    mistakes: [
      "Adding `add` above but not `add × letters` below, so a row no longer adds up to 1.",
      "Averaging the losses of the words, so short names count more.",
    ],
    tags: ["smoothing", "cross-entropy"],
  }),
  pyTask({
    id: "ai-llm-1-hard",
    moduleId: "ai-llm-1",
    difficulty: "hard",
    title: "Task 4: train it with gradient descent",
    statement: [
      p(
        "Write `train(xs, ys, size, rate, steps, decay=0.0)`: `xs` and `ys` are arrays of numbers from 0 to size − 1, the piece before and after. Start with a W of zeros (size × size) and return `(W, losses)`, with the loss **before** each step.",
      ),
      formula("loss = mean of −log softmax(W[x])[y]  +  decay × mean of W²"),
      p(
        "Then `sample(W, draws, start=0)`: from `start`, use one number of `draws` (0 to 1) for each piece, choose the first piece where the running sum of the chances is above it, and stop after piece 0 or when the draws are used up. Return the pieces without the final 0.",
      ),
      p(
        "Use NumPy without a loop over the pairs. Scores can be large, so softmax must not overflow.",
      ),
    ],
    starter: `
import numpy as np


def train(xs, ys, size, rate, steps, decay=0.0):
    W = np.zeros((size, size))
    return W, []


def sample(W, draws, start=0):
    return []
`,
    visible: [
      [
        "It starts at log(size) and falls",
        `
xs, ys = np.array([0, 1, 2, 0, 1]), np.array([1, 2, 0, 1, 0])
W, losses = train(xs, ys, 3, 5.0, 200)
expect_close(losses[0], np.log(3)); check(losses[-1] < 0.35, "it should learn", "< 0.35", losses[-1])
`,
      ],
      [
        "It finds the counted chances",
        `
xs, ys = np.array([0, 0, 0, 0]), np.array([1, 1, 1, 2])
W, _ = train(xs, ys, 3, 2.0, 3000)
p = np.exp(W[0]) / np.exp(W[0]).sum()
expect_close(p, [0, 0.75, 0.25], tol=1e-2)
`,
      ],
    ],
    hidden: [
      [
        "The slope agrees with a tiny nudge, decay included",
        `
rng = np.random.default_rng(0); xs, ys = rng.integers(0, 4, 30), rng.integers(0, 4, 30)
W1, _ = train(xs, ys, 4, 0.3, 5, decay=0.2)
W2, _ = train(xs, ys, 4, 0.3, 6, decay=0.2)
def loss(W):
    z = W[xs]; z = z - z.max(1, keepdims=True); lp = z - np.log(np.exp(z).sum(1, keepdims=True))
    return -lp[np.arange(30), ys].mean() + 0.2 * (W ** 2).mean()
grad = (W1 - W2) / 0.3
for i, j in ((0, 0), (1, 2), (3, 3)):
    d = np.zeros((4, 4)); d[i, j] = 1e-5
    expect_close(grad[i, j], (loss(W1 + d) - loss(W1 - d)) / 2e-5, tol=1e-4)
`,
      ],
      [
        "Strong decay keeps it modest",
        `
xs, ys = np.array([0, 0]), np.array([1, 1])
a, b = train(xs, ys, 2, 0.2, 500)[0], train(xs, ys, 2, 0.2, 500, decay=5.0)[0]
check(abs(b).max() < abs(a).max() / 5, "decay should keep the weights small")
`,
      ],
      [
        "Pieces never seen before keep equal chances",
        `
W, _ = train(np.array([0]), np.array([1]), 3, 1.0, 50)
expect_close(W[2], [0, 0, 0])
`,
      ],
      [
        "Sampling follows the draws and stops",
        `
W = np.log(np.array([[0.1, 0.6, 0.3], [0.5, 0.25, 0.25], [0.2, 0.2, 0.6]]))
expect_equal(list(map(int, sample(W, [0.05]))), [])
expect_equal(list(map(int, sample(W, [0.3, 0.6, 0.0, 0.9]))), [1, 1])
expect_equal(list(map(int, sample(W, [0.95, 0.95]))), [2, 2])
`,
      ],
      [
        "Huge scores don't overflow",
        `
W = np.array([[0.0, 5000.0], [5000.0, 0.0]])
expect_equal(list(map(int, sample(W, [0.5, 0.5]))), [1])
`,
      ],
    ],
    hints: [
      "Softmax of rows: subtract each row's largest value, take `np.exp`, divide by the row's sum.",
      "The slope for the scores is the chances, minus 1 at `[arange(n), ys]`, all divided by n. `np.add.at(grad, xs, slope)` collects them into the rows of W.",
      "The decay's slope is `2 * decay * W / W.size`. For sampling, `np.cumsum(chances)` and the first place where it's above the draw: `int(np.argmax(total > draw))`.",
    ],
    solution: `
import numpy as np


def _softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)


def train(xs, ys, size, rate, steps, decay=0.0):
    xs, ys = np.asarray(xs), np.asarray(ys)
    W, losses, rows = np.zeros((size, size)), [], np.arange(len(xs))
    for _ in range(steps):
        z = W[xs]
        z = z - z.max(axis=1, keepdims=True)
        logs = z - np.log(np.exp(z).sum(axis=1, keepdims=True))
        losses.append(float(-logs[rows, ys].mean() + decay * (W**2).mean()))
        slope = np.exp(logs)
        slope[rows, ys] -= 1
        grad = 2 * decay * W / W.size
        np.add.at(grad, xs, slope / len(xs))
        W = W - rate * grad
    return W, losses


def sample(W, draws, start=0):
    piece, out = start, []
    for draw in draws:
        total = np.cumsum(_softmax(W[piece]))
        piece = int(np.argmax(total > draw)) if draw < total[-1] else len(total) - 1
        if piece == 0:
            break
        out.append(piece)
    return out
`,
    mistakes: [
      "`grad[xs] += slope` counts a repeated row only once. Use `np.add.at`.",
      "Taking the log of a chance that has become 0.",
    ],
    tags: ["softmax", "gradient descent", "sampling"],
  }),
  pyTask({
    id: "ai-llm-2-easy",
    moduleId: "ai-llm-2",
    difficulty: "easy",
    title: "Task 2: slopes by nudging",
    statement: [
      p(
        "Write `slopes(f, values, tiny=1e-5)`: `f` takes a **list** of numbers and returns one. Return the list of slopes, each from the middle: (f(x + tiny) − f(x − tiny)) ÷ (2 × tiny). The given list must not change.",
      ),
      p(
        "Then `agrees(got, wanted, within=1e-4)`: True if the two lists are equally long and every pair differs by at most `within × max(1, |wanted|)`.",
      ),
    ],
    examples: [{ input: "slopes(lambda v: v[0] * v[1], [2, 5])", output: "[5.0, 2.0]" }],
    starter: `
def slopes(f, values, tiny=1e-5):
    return []


def agrees(got, wanted, within=1e-4):
    return True
`,
    visible: [
      ["A product", "expect_close(slopes(lambda v: v[0] * v[1], [2, 5]), [5, 2], tol=1e-6)"],
      [
        "The example of the lesson",
        "expect_close(slopes(lambda v: (v[0] * v[1] + v[2]) ** 2, [2, -3, 10]), [-24, 16, 8], tol=1e-5)",
      ],
    ],
    hidden: [
      [
        "The list stays as it was",
        "v = [1.0, 2.0]; slopes(lambda x: sum(x), v); expect_equal(v, [1.0, 2.0])",
      ],
      ["Used twice", "expect_close(slopes(lambda v: v[0] * v[0], [3]), [6], tol=1e-6)"],
      [
        "Two runs for each value, no more",
        `
calls = []
slopes(lambda v: calls.append(1) or 0.0, [1, 2, 3]); check(len(calls) <= 7, "at most two for each, and one more", "6", len(calls))
`,
      ],
      [
        "Agreeing",
        "expect_equal([agrees([1.00005], [1]), agrees([1.01], [1]), agrees([1000.05], [1000]), agrees([1], [1, 2]), agrees([], [])], [True, False, True, False, True])",
      ],
    ],
    hints: [
      "Copy the list for each nudge: `up = list(values)`, then `up[i] += tiny`.",
      "One slope for each place, so one loop over `range(len(values))`.",
      "`all(... for a, b in zip(got, wanted))`, and check the lengths first.",
    ],
    solution: `
def slopes(f, values, tiny=1e-5):
    out = []
    for i in range(len(values)):
        up, down = list(values), list(values)
        up[i] += tiny
        down[i] -= tiny
        out.append((f(up) - f(down)) / (2 * tiny))
    return out


def agrees(got, wanted, within=1e-4):
    return len(got) == len(wanted) and all(abs(a - b) <= within * max(1, abs(b)) for a, b in zip(got, wanted))
`,
    mistakes: [
      "Nudging all values at once.",
      "`zip` stops at the shorter list, so different lengths go unnoticed.",
    ],
    tags: ["gradient check"],
  }),
  pyTask({
    id: "ai-llm-2-medium",
    moduleId: "ai-llm-2",
    difficulty: "medium",
    title: "Task 3: the engine",
    statement: [
      p("Write the class `Value` with `data` and `grad`, and:"),
      list([
        "`+`, `-`, `*` with other Values **and** plain numbers, from both sides (`2 * a` and `1 - a`)",
        "`** n` for a plain number n, and `relu()`",
        "`backward()` that sets `grad` on everything it was made from",
      ]),
      p(
        "Calling `backward()` a second time without zeroing adds to the slopes, as in PyTorch. But within one call, nothing may be counted twice.",
      ),
    ],
    starter: `
class Value:
    def __init__(self, data):
        self.data = data
        self.grad = 0.0

    def backward(self):
        pass
`,
    visible: [
      [
        "The example of the lesson",
        `
a, b, c = Value(2.0), Value(-3.0), Value(10.0)
L = (a * b + c) ** 2
L.backward()
expect_close([L.data, a.grad, b.grad, c.grad], [16, -24, 16, 8])
`,
      ],
      ["Used twice", "x = Value(3.0); y = x * x + x; y.backward(); expect_close(x.grad, 7)"],
    ],
    hidden: [
      [
        "Plain numbers from both sides",
        `
a = Value(3.0); y = 2 * a + 1 - a * 5 + (1 - a) - (a - 1); y.backward()
expect_close([y.data, a.grad], [-12, -5])
`,
      ],
      [
        "A diamond: b and c both come from a",
        `
a = Value(2.0); b = a * 3; c = a * a; L = b * c + b
L.backward(); expect_close([L.data, a.grad], [30, 39])
`,
      ],
      [
        "relu on both sides of 0",
        `
out = []
for v in (2.0, -2.0):
    x = Value(v); (x * 3).relu().backward(); out.append(x.grad)
expect_close(out, [3, 0])
`,
      ],
      [
        "A second call adds, as in PyTorch",
        "x = Value(2.0); (x * x).backward(); (x * x).backward(); expect_close(x.grad, 8)",
      ],
      [
        "Random formulas agree with nudging",
        `
import random
rng = random.Random(1)
def f(v):
    a, b, c = v
    return ((a * b + c) ** 2 * 0.1 + (a - c).relu() * b - b ** 3) * a
for _ in range(20):
    nums = [rng.uniform(-2, 2) for _ in range(3)]
    if abs(nums[0] - nums[2]) < 1e-3: continue
    vals = [Value(n) for n in nums]; f(vals).backward()
    for i in range(3):
        hi, lo = list(nums), list(nums); hi[i] += 1e-6; lo[i] -= 1e-6
        want = (f([Value(n) for n in hi]).data - f([Value(n) for n in lo]).data) / 2e-6
        expect_close(vals[i].grad, want, tol=1e-3)
`,
      ],
      [
        "Long chains don't break it",
        `
x = Value(1.0); y = x
for _ in range(5000):
    y = y + 1
y.backward(); expect_close(x.grad, 1)
`,
      ],
    ],
    hints: [
      "Give the result the two makers and a function that adds to their `grad`. Turn plain numbers into `Value` first.",
      "`__radd__`, `__rmul__` and `__rsub__` are called for `2 * a` and `1 - a`. Subtracting is adding times −1.",
      "Recursion stops at a depth of 1,000. Walk with a list of your own instead: put `(value, ready)` on a stack, and append a value to the order when it comes up for the second time.",
    ],
    solution: `
class Value:
    def __init__(self, data, makers=()):
        self.data, self.grad = data, 0.0
        self._makers = makers  # pairs of (value, slope of the result for it)

    @staticmethod
    def _of(other):
        return other if isinstance(other, Value) else Value(other)

    def __add__(self, other):
        other = self._of(other)
        return Value(self.data + other.data, ((self, 1.0), (other, 1.0)))

    def __mul__(self, other):
        other = self._of(other)
        return Value(self.data * other.data, ((self, other.data), (other, self.data)))

    def __pow__(self, n):
        return Value(self.data**n, ((self, n * self.data ** (n - 1)),))

    def relu(self):
        return Value(max(0.0, self.data), ((self, 1.0 if self.data > 0 else 0.0),))

    def __neg__(self):
        return self * -1

    def __sub__(self, other):
        return self + self._of(other) * -1

    def __rsub__(self, other):
        return self._of(other) - self

    __radd__ = __add__
    __rmul__ = __mul__

    def backward(self):
        order, seen, stack = [], set(), [(self, False)]
        while stack:
            value, ready = stack.pop()
            if ready:
                order.append(value)
            elif id(value) not in seen:
                seen.add(id(value))
                stack.append((value, True))
                stack += [(maker, False) for maker, _ in value._makers]
        # Kept apart from grad, so a second call adds this walk's blame and not the old one's again.
        blame = {id(self): 1.0}
        for value in reversed(order):
            for maker, slope in value._makers:
                blame[id(maker)] = blame.get(id(maker), 0.0) + slope * blame[id(value)]
        for value in order:
            value.grad += blame[id(value)]
`,
    mistakes: [
      "`=` instead of `+=`.",
      "Passing blame on before all of it has arrived.",
      "A recursive walk that breaks on deep networks.",
    ],
    tags: ["autograd", "backpropagation", "interview"],
  }),
  pyTask({
    id: "ai-llm-2-hard",
    moduleId: "ai-llm-2",
    difficulty: "hard",
    title: "Task 4: backpropagation with tables",
    statement: [
      p(
        "Real engines work with whole tables. Write `forward(X, params)` and `backward(X, y, params)` for a network with one hidden layer:",
      ),
      formula("H = tanh(X·W1 + b1)      Z = H·W2 + b2      loss = mean of −log softmax(Z)[y]"),
      p(
        "`params` is a dictionary with `W1` (d, h), `b1` (h), `W2` (h, k), `b2` (k). `forward` returns Z. `backward` returns `(loss, grads)`, with `grads` in the same shapes. No loops over rows, and nothing in `params` changes.",
      ),
      p("Then `train_step(X, y, params, rate)` returns `(loss, new_params)`."),
    ],
    starter: `
import numpy as np


def forward(X, params):
    return None


def backward(X, y, params):
    return 0.0, {}


def train_step(X, y, params, rate):
    return 0.0, params
`,
    visible: [
      [
        "Shapes fit",
        `
rng = np.random.default_rng(0)
P = {"W1": rng.normal(size=(3, 5)), "b1": np.zeros(5), "W2": rng.normal(size=(5, 4)), "b2": np.zeros(4)}
X, y = rng.normal(size=(7, 3)), rng.integers(0, 4, 7)
loss, g = backward(X, y, P)
expect_equal(forward(X, P).shape, (7, 4)); expect_equal({k: v.shape for k, v in g.items()}, {k: v.shape for k, v in P.items()})
`,
      ],
      [
        "It learns XOR, which no straight line can",
        `
rng = np.random.default_rng(1)
P = {"W1": rng.normal(size=(2, 8)), "b1": np.zeros(8), "W2": rng.normal(size=(8, 2)), "b2": np.zeros(2)}
X, y = np.array([[0, 0], [0, 1], [1, 0], [1, 1.0]]), np.array([0, 1, 1, 0])
for _ in range(1500):
    loss, P = train_step(X, y, P, 0.5)
expect_equal(list(forward(X, P).argmax(1)), [0, 1, 1, 0]); check(loss < 0.05, "the loss should be small", "< 0.05", loss)
`,
      ],
    ],
    hidden: [
      [
        "Every slope agrees with a nudge",
        `
rng = np.random.default_rng(3)
P = {"W1": rng.normal(size=(3, 4)), "b1": rng.normal(size=4), "W2": rng.normal(size=(4, 3)), "b2": rng.normal(size=3)}
X, y = rng.normal(size=(6, 3)), rng.integers(0, 3, 6)
_, g = backward(X, y, P)
for name in P:
    for index in np.ndindex(P[name].shape):
        d = {k: v.copy() for k, v in P.items()}; d[name][index] += 1e-6; up = backward(X, y, d)[0]
        d[name][index] -= 2e-6; down = backward(X, y, d)[0]
        expect_close(g[name][index], (up - down) / 2e-6, tol=1e-4, message=f"{name}{index}")
`,
      ],
      [
        "Nothing knows anything: log(k)",
        `
P = {"W1": np.zeros((2, 3)), "b1": np.zeros(3), "W2": np.zeros((3, 5)), "b2": np.zeros(5)}
expect_close(backward(np.ones((4, 2)), np.array([0, 1, 2, 3]), P)[0], np.log(5))
`,
      ],
      [
        "Parameters aren't changed",
        `
rng = np.random.default_rng(5); P = {"W1": rng.normal(size=(2, 3)), "b1": np.zeros(3), "W2": rng.normal(size=(3, 2)), "b2": np.zeros(2)}
old = {k: v.copy() for k, v in P.items()}; train_step(np.ones((2, 2)), np.array([0, 1]), P, 1.0)
for k in P: expect_close(P[k], old[k])
`,
      ],
      [
        "Huge scores stay finite",
        `
P = {"W1": np.ones((1, 1)) * 9, "b1": np.zeros(1), "W2": np.array([[4000.0, -4000.0]]), "b2": np.zeros(2)}
loss, g = backward(np.array([[5.0]]), np.array([1]), P)
check(np.isfinite(loss) and all(np.isfinite(v).all() for v in g.values()), "should stay finite", None, loss)
`,
      ],
    ],
    hints: [
      "Keep H from the forward pass. The slope for Z is (chances − 1 at the right class) ÷ n.",
      "Backwards: `W2` gets `H.T @ dZ`, `b2` gets `dZ.sum(0)`. H gets `dZ @ W2.T`, and through tanh that's times `(1 - H ** 2)`.",
      "Check each shape: the slope of W1 (d, h) is `X.T` (d, n) times dH (n, h). For the loss, use log-softmax with the largest score subtracted.",
    ],
    solution: `
import numpy as np


def _hidden(X, params):
    return np.tanh(X @ params["W1"] + params["b1"])


def forward(X, params):
    return _hidden(X, params) @ params["W2"] + params["b2"]


def backward(X, y, params):
    n, H = len(X), _hidden(X, params)
    Z = H @ params["W2"] + params["b2"]
    Z = Z - Z.max(axis=1, keepdims=True)
    logs = Z - np.log(np.exp(Z).sum(axis=1, keepdims=True))
    loss = float(-logs[np.arange(n), y].mean())
    dZ = np.exp(logs)
    dZ[np.arange(n), y] -= 1
    dZ /= n
    dH = (dZ @ params["W2"].T) * (1 - H**2)
    return loss, {"W1": X.T @ dH, "b1": dH.sum(axis=0), "W2": H.T @ dZ, "b2": dZ.sum(axis=0)}


def train_step(X, y, params, rate):
    loss, grads = backward(X, y, params)
    return loss, {name: value - rate * grads[name] for name, value in params.items()}
`,
    mistakes: [
      "Averaging the slopes of b instead of adding them (the ÷ n is already in dZ).",
      "Forgetting the bend: `1 - H ** 2`.",
    ],
    tags: ["backpropagation", "numpy"],
  }),
  pyTask({
    id: "ai-llm-3-easy",
    moduleId: "ai-llm-3",
    difficulty: "easy",
    title: "Task 2: merge a pair",
    statement: [
      p(
        "Write `top_pair(ids)`: the most frequent pair of neighbours in a list of numbers, as a tuple. For equal counts, the smaller pair. For fewer than two numbers, `None`. Count every neighbouring pair, also overlapping ones.",
      ),
      p(
        "And `merge(ids, pair, new)`: a new list in which every `pair`, from the left and without overlaps, is replaced by `new`.",
      ),
    ],
    examples: [{ input: "merge([1, 2, 1, 2, 3], (1, 2), 9)", output: "[9, 9, 3]" }],
    starter: `
def top_pair(ids):
    return None


def merge(ids, pair, new):
    return ids
`,
    visible: [
      ["The most frequent pair", "expect_equal(top_pair([1, 2, 1, 2, 3]), (1, 2))"],
      ["Merged", "expect_equal(merge([1, 2, 1, 2, 3], (1, 2), 9), [9, 9, 3])"],
    ],
    hidden: [
      [
        "Overlaps go from the left",
        "expect_equal([merge([5] * n, (5, 5), 6) for n in (1, 2, 3, 4)], [[5], [6], [6, 5], [6, 6]])",
      ],
      ["Ties go to the smaller pair", "expect_equal(top_pair([9, 8, 1, 2]), (1, 2))"],
      [
        "Too short, and not found",
        "expect_equal((top_pair([]), top_pair([4]), merge([1, 3], (1, 2), 9), merge([], (1, 2), 9)), (None, None, [1, 3], []))",
      ],
      ["The list isn't changed", "x = [1, 2]; merge(x, (1, 2), 9); expect_equal(x, [1, 2])"],
      ["A half pair at the end stays", "expect_equal(merge([1, 2, 1], (1, 2), 9), [9, 1])"],
    ],
    hints: [
      "`Counter(zip(ids, ids[1:]))` counts all neighbours.",
      "`min(counts, key=lambda pair: (-counts[pair], pair))` takes the most frequent, then the smaller.",
      "Merge with an index `i`: move on by 2 after a match, otherwise by 1.",
    ],
    solution: `
from collections import Counter


def top_pair(ids):
    counts = Counter(zip(ids, ids[1:]))
    return min(counts, key=lambda pair: (-counts[pair], pair)) if counts else None


def merge(ids, pair, new):
    out, i = [], 0
    while i < len(ids):
        if tuple(ids[i : i + 2]) == tuple(pair):
            out.append(new)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return out
`,
    mistakes: [
      "`ids[i + 1]` at the end of the list: an IndexError.",
      "Removing things from the list while walking through it.",
    ],
    tags: ["bpe", "tokenizer"],
  }),
  pyTask({
    id: "ai-llm-3-medium",
    moduleId: "ai-llm-3",
    difficulty: "medium",
    title: "Task 3: encode and decode",
    statement: [
      p(
        "You're given merges `[((a, b), new), …]` in the order they were learned. Write a class `Tokenizer(merges)` with `encode(text)` and `decode(ids)`. It starts from UTF-8 bytes.",
      ),
      p(
        "`decode` turns bytes that aren't valid text into `�` and raises `ValueError` for a number it doesn't know. `encode` must be quick for long texts with many merges: always apply the merge that was learned earliest among the pairs that are there, and stop when none is.",
      ),
    ],
    starter: `
class Tokenizer:
    def __init__(self, merges):
        pass

    def encode(self, text):
        return []

    def decode(self, ids):
        return ""
`,
    visible: [
      [
        "low, built from lo",
        `
t = Tokenizer([((108, 111), 256), ((256, 119), 257)])
expect_equal(t.encode("low lot"), [257, 32, 256, 116])
expect_equal(t.decode([257, 32, 256, 116]), "low lot")
`,
      ],
      [
        "Any script, there and back",
        `
t = Tokenizer([((224, 164), 256)])
expect_equal(t.decode(t.encode("नमस्ते 👋 ok")), "नमस्ते 👋 ok")
`,
      ],
    ],
    hidden: [
      [
        "The order of learning decides",
        `
t = Tokenizer([((98, 99), 256), ((97, 98), 257)])
expect_equal(t.encode("abc"), [97, 256])
`,
      ],
      ["Half a sign", 'expect_equal(Tokenizer([]).decode([224, 164]), "\\ufffd")'],
      [
        "Unknown numbers are refused",
        `
try:
    Tokenizer([]).decode([300]); check(False, "should raise ValueError")
except ValueError:
    pass
`,
      ],
      [
        "Nothing in, nothing out",
        'expect_equal((Tokenizer([]).encode(""), Tokenizer([]).decode([])), ([], ""))',
      ],
      [
        "Many merges that aren't needed cost nothing",
        `
import time
merges = [((97 + i % 20, 200 + i // 20), 256 + i) for i in range(1000)] 
t = Tokenizer(merges); started = time.time(); out = t.encode("hello there " * 800)
check(time.time() - started < 1.5, "should take well under a second", None, f"{time.time() - started:.1f} s"); expect_equal(len(out), 9600)
`,
      ],
    ],
    hints: [
      "Keep a dictionary from pair to its place in the list and its new number.",
      "In `encode`: among the pairs that are there, find the one with the smallest place. Merge it everywhere, and look again.",
      "For `decode`, build a dictionary from number to bytes: 256 single ones, then each merge from its two parts.",
    ],
    solution: `
class Tokenizer:
    def __init__(self, merges):
        self.place = {tuple(pair): (i, new) for i, (pair, new) in enumerate(merges)}
        self.bytes = {i: bytes([i]) for i in range(256)}
        for (a, b), new in merges:
            self.bytes[new] = self.bytes[a] + self.bytes[b] if a in self.bytes and b in self.bytes else b""

    def encode(self, text):
        ids = list(text.encode("utf-8"))
        while len(ids) > 1:
            known = [pair for pair in set(zip(ids, ids[1:])) if pair in self.place]
            if not known:
                break
            pair = min(known, key=lambda p: self.place[p][0])
            new, out, i = self.place[pair][1], [], 0
            while i < len(ids):
                if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:
                    out.append(new)
                    i += 2
                else:
                    out.append(ids[i])
                    i += 1
            ids = out
        return ids

    def decode(self, ids):
        unknown = [i for i in ids if i not in self.bytes]
        if unknown:
            raise ValueError(f"the tokenizer doesn't know {unknown[0]}")
        return b"".join(self.bytes[i] for i in ids).decode("utf-8", errors="replace")
`,
    mistakes: [
      "Going through all merges for every text, also those whose pair isn't there.",
      "Decoding each number to text by itself.",
    ],
    tags: ["bpe", "unicode"],
  }),
  pyTask({
    id: "ai-llm-3-hard",
    moduleId: "ai-llm-3",
    difficulty: "hard",
    title: "Task 4: a tokenizer with special pieces",
    statement: [
      p(
        "Write `train(texts, size, special=())` that returns a `Tokenizer`, and give it `encode(text, allow=())`, `decode(ids)` and `stream(ids)`.",
      ),
      list([
        'Texts are first cut into words: a word keeps the space in front of it (`"low lower"` → `"low"`, `" lower"`). Use `re.findall(r" ?[^\\s]+|\\s+", text)`. Merges never cross two words, and count each word as often as it appears.',
        "Merge until there are `size` pieces in all: 256 bytes, the merges, then the special ones with the **last** numbers. Most frequent pair first, ties to the smaller. Stop early when no pair appears twice.",
        "`encode` turns a special piece into its number only if it's in `allow`. Otherwise it's ordinary text.",
        "`stream(ids)` is a generator that yields text piece by piece, and holds back bytes that aren't a complete sign yet. What's left at the end comes as `�`.",
      ]),
    ],
    starter: `
import re


class Tokenizer:
    def encode(self, text, allow=()):
        return []

    def decode(self, ids):
        return ""

    def stream(self, ids):
        yield ""


def train(texts, size, special=()):
    return Tokenizer()
`,
    visible: [
      [
        "There and back",
        `
t = train(["low low lower", "नदी नदी"], 270)
for text in ("low lower नदी", "never seen 🎉", "  two  spaces\\nline"):
    expect_equal(t.decode(t.encode(text)), text)
check(len(t.encode("low low low")) <= 4, "low should be one or two pieces", None, t.encode("low low low"))
`,
      ],
      [
        "Special pieces only when allowed",
        `
t = train(["aa aa"], 258, special=("<end>",))
expect_equal(t.encode("<end>", allow=("<end>",)), [t.encode("<end>", allow=("<end>",))[0]])
check(len(t.encode("<end>")) == 5, "as text it's five letters", 5, len(t.encode("<end>")))
`,
      ],
    ],
    hidden: [
      [
        "Numbers: bytes, merges, then special",
        `
t = train(["ab ab ab"], 259, special=("<s>", "<e>"))
expect_equal((t.encode("ab"), t.encode("<s>x<e>", allow=("<s>", "<e>"))), ([256], [257, 120, 258]))
`,
      ],
      [
        "Stops early when nothing repeats",
        `
t = train(["abc"], 400, special=("<s>",))
expect_equal(t.encode("<s>", allow=("<s>",)), [256])
`,
      ],
      [
        "Merges don't cross words",
        `
t = train(["a b " * 10], 300)
expect_equal(t.decode([max(t.encode("a b a b"))]).strip() in ("a", "b"), True)
`,
      ],
      [
        "Decoding knows special pieces",
        `
t = train(["ab ab"], 258, special=("<e>",))
expect_equal(t.decode(t.encode("ab<e>", allow=("<e>",))), "ab<e>")
`,
      ],
      [
        "Streaming holds back half signs",
        `
t = train([""], 256)
parts = list(t.stream(t.encode("aनb")))
expect_equal("".join(parts), "aनb"); check(all("\\ufffd" not in part for part in parts), "no broken signs", None, parts)
expect_equal("".join(t.stream([97, 224, 164])), "a\\ufffd")
check(len([part for part in t.stream(t.encode("abc")) if part]) == 3, "text should come as soon as it's complete")
`,
      ],
      [
        "Two texts, several specials and nothing",
        `
t = train(["x"], 300, special=("<a>", "<ab>"))
ids = t.encode("<ab><a>", allow=("<a>", "<ab>")); expect_equal((len(ids), t.decode(ids)), (2, "<ab><a>"))
expect_equal((t.encode(""), t.decode([]), "".join(t.stream([]))), ([], "", ""))
`,
      ],
    ],
    hints: [
      "Keep a dictionary from each different word (as a tuple of numbers) to how often it appears. Count pairs over it, and merge inside each word.",
      'For allowed special pieces, cut the text with `re.split("(" + "|".join(map(re.escape, …)) + ")", text)`, the longest first.',
      'For `stream`, use `codecs.getincrementaldecoder("utf-8")(errors="replace")`: it keeps half signs until the rest arrives, and `decode(b"", final=True)` empties it.',
    ],
    solution: `
import codecs
import re
from collections import Counter

WORDS = re.compile(r" ?[^\\s]+|\\s+")


def _merge(ids, pair, new):
    out, i = [], 0
    while i < len(ids):
        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:
            out.append(new)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return tuple(out)


class Tokenizer:
    def __init__(self, merges=(), special=()):
        self.merges = list(merges)
        self.bytes = [bytes([i]) for i in range(256)]
        for a, b in self.merges:
            self.bytes.append(self.bytes[a] + self.bytes[b])
        self.special = {text: len(self.bytes) + i for i, text in enumerate(special)}
        self.bytes += [text.encode("utf-8") for text in special]

    def _plain(self, text):
        out = []
        for word in WORDS.findall(text):
            ids = tuple(word.encode("utf-8"))
            for i, pair in enumerate(self.merges):
                if len(ids) < 2:
                    break
                ids = _merge(ids, pair, 256 + i)
            out += ids
        return out

    def encode(self, text, allow=()):
        known = sorted((s for s in allow if s in self.special), key=len, reverse=True)
        if not known:
            return self._plain(text)
        out = []
        for part in re.split("(" + "|".join(map(re.escape, known)) + ")", text):
            out += [self.special[part]] if part in known else self._plain(part)
        return out

    def decode(self, ids):
        return b"".join(self.bytes[i] for i in ids).decode("utf-8", errors="replace")

    def stream(self, ids):
        decoder = codecs.getincrementaldecoder("utf-8")(errors="replace")
        for i in ids:
            text = decoder.decode(self.bytes[i])
            if text:
                yield text
        rest = decoder.decode(b"", final=True)
        if rest:
            yield rest


def train(texts, size, special=()):
    words = Counter(tuple(word.encode("utf-8")) for text in texts for word in WORDS.findall(text))
    merges = []
    while 256 + len(merges) + len(special) < size:
        counts = Counter()
        for ids, times in words.items():
            for pair in zip(ids, ids[1:]):
                counts[pair] += times
        if not counts:
            break
        best = min(counts, key=lambda pair: (-counts[pair], pair))
        if counts[best] < 2:
            break
        new = 256 + len(merges)
        merged = Counter()
        for ids, times in words.items():
            merged[_merge(ids, best, new)] += times
        words = merged
        merges.append(best)
    return Tokenizer(merges, special)
`,
    mistakes: [
      "Letting users type special pieces. That's a real security hole.",
      "Counting a word once although it appears a thousand times.",
      "Checking `<a>` before `<ab>`, so the longer one is never found.",
    ],
    tags: ["bpe", "streaming", "security"],
  }),
];
