import { formula, p, pyTask, type Built } from "./kit.js";

/** Server only: Tasks 2 to 4 of Maths for ML, module 8. */

export const descentBuilt: Built[] = [
  pyTask({
    id: "ai-mth-8-easy",
    moduleId: "ai-mth-8",
    difficulty: "easy",
    title: "Task 2: walk down one valley",
    statement: [
      p(
        "Write `descend(slope, start, rate, steps)`. `slope` is a function that gives the slope at a point. Return the **list of all positions**, the start included, so it has `steps + 1` numbers.",
      ),
      p(
        "Then write `is_exploding(path)`: True when the last move is longer than the first one. A path with fewer than 3 positions isn't exploding.",
      ),
    ],
    examples: [
      {
        input: "descend(lambda w: 2 * (w - 3), 0, 0.1, 2)",
        output: "[0, 0.6, 1.08]",
        explanation: "The slope at 0 is −6, so the first step is +0.6.",
      },
    ],
    starter: `
def descend(slope, start, rate, steps):
    pass


def is_exploding(path):
    pass
`,
    visible: [
      [
        "Two steps down the valley at 3",
        "expect_close(descend(lambda w: 2 * (w - 3), 0, 0.1, 2), [0, 0.6, 1.08])",
      ],
      [
        "A rate of 1.1 explodes, 0.1 doesn't",
        `
f = lambda w: 2 * (w - 3)
expect_equal([is_exploding(descend(f, 0, r, 10)) for r in (0.1, 1.1)], [False, True])
`,
      ],
    ],
    hidden: [
      ["No steps means only the start", "expect_equal(descend(lambda w: 1, 5, 0.1, 0), [5])"],
      [
        "It arrives after many steps",
        "expect_close(descend(lambda w: 2 * (w - 3), 50, 0.1, 200)[-1], 3, tol=1e-6)",
      ],
      [
        "A rate of 0.5 is there after one step",
        "expect_close(descend(lambda w: 2 * (w - 3), 0, 0.5, 2), [0, 3, 3])",
      ],
      [
        "Jumping from side to side, but closer, isn't exploding",
        "expect_equal(is_exploding(descend(lambda w: 2 * (w - 3), 0, 0.9, 10)), False)",
      ],
      [
        "Short paths and standing still aren't exploding",
        "expect_equal([is_exploding([1]), is_exploding([1, 9]), is_exploding([2, 2, 2])], [False, False, False])",
      ],
      [
        "The slope is asked once for each step",
        `
calls = []
def f(w):
    calls.append(w)
    return 1
descend(f, 0, 1, 7)
expect_equal(len(calls), 7)
`,
      ],
    ],
    hints: [
      "Start with a list that holds the start. The current position is always its last entry.",
      "One step: `path.append(path[-1] - rate * slope(path[-1]))`. Do it `steps` times.",
      "For `is_exploding`, compare `abs(path[-1] - path[-2])` with `abs(path[1] - path[0])`.",
    ],
    solution: `
def descend(slope, start, rate, steps):
    path = [start]
    for _ in range(steps):
        path.append(path[-1] - rate * slope(path[-1]))
    return path


def is_exploding(path):
    if len(path) < 3:
        return False
    return abs(path[-1] - path[-2]) > abs(path[1] - path[0])
`,
    mistakes: [
      "Adding instead of subtracting, which walks uphill.",
      "Leaving the start out of the list.",
      "Calling a path exploding because it changes sides. Changing sides is fine while the jumps get shorter.",
    ],
    tags: ["gradient descent", "optimisation"],
  }),
  pyTask({
    id: "ai-mth-8-medium",
    moduleId: "ai-mth-8",
    difficulty: "medium",
    title: "Task 3: linear regression with mini-batches",
    statement: [
      p(
        "Write `gradients(X, y, w, b)` that returns `(slope_w, slope_b)` of the mean squared error for rows `X` (n, d), and `fit(X, y, rate, epochs, batch, seed)` that returns `(w, b, losses)`.",
      ),
      formula("∂L/∂w = (2/n) Xᵀ(Xw + b − y)        ∂L/∂b = (2/n) Σ (Xw + b − y)"),
      p(
        "`fit` starts at zeros. In each epoch it shuffles the rows with `rng = np.random.default_rng(seed)` made **once** (use `rng.permutation(n)`), then steps through batches of `batch` rows. The last batch may be smaller. After each epoch, add the loss over **all** rows to `losses`.",
      ),
      p("Never change `X` or `y`."),
    ],
    examples: [
      {
        input: "gradients([[2],[5],[1]], [14,26,11], [0], 0)",
        output: "([-112.67], -34.0)",
        explanation: "The step you did by hand in lesson 2.",
      },
    ],
    starter: `
import numpy as np


def gradients(X, y, w, b):
    pass


def fit(X, y, rate, epochs, batch, seed=0):
    pass
`,
    visible: [
      [
        "The step you worked out by hand",
        `
gw, gb = gradients(np.array([[2.0], [5.0], [1.0]]), np.array([14.0, 26.0, 11.0]), np.zeros(1), 0.0)
expect_close([float(gw[0]), float(gb)], [-112.6667, -34.0], tol=1e-3)
`,
      ],
      [
        "It finds the line behind the data",
        `
rng = np.random.default_rng(1); X = rng.uniform(-1, 1, (200, 2)); y = X @ np.array([3.0, -2.0]) + 5
w, b, losses = fit(X, y, 0.1, 60, 32)
expect_close(w, [3, -2], tol=1e-2); expect_close(b, 5, tol=1e-2)
`,
      ],
    ],
    hidden: [
      [
        "The slopes agree with a tiny change of each weight",
        `
rng = np.random.default_rng(3); X = rng.normal(size=(30, 4)); y = rng.normal(size=30); w = rng.normal(size=4); b = 0.7
loss = lambda w, b: np.mean((X @ w + b - y) ** 2)
gw, gb = gradients(X, y, w, b); e = 1e-6
for i in range(4):
    d = np.zeros(4); d[i] = e
    expect_close(gw[i], (loss(w + d, b) - loss(w - d, b)) / (2 * e), tol=1e-4)
expect_close(gb, (loss(w, b + e) - loss(w, b - e)) / (2 * e), tol=1e-4)
`,
      ],
      [
        "One loss for each epoch, and it falls",
        `
rng = np.random.default_rng(1); X = rng.uniform(-1, 1, (50, 2)); y = X @ np.array([1.0, 2.0])
_, _, losses = fit(X, y, 0.05, 12, 16)
expect_equal(len(losses), 12)
check(losses[-1] < losses[0] / 5, "the loss should fall")
`,
      ],
      [
        "The same seed gives the same result, another seed another path",
        `
rng = np.random.default_rng(1); X = rng.normal(size=(40, 3)); y = rng.normal(size=40)
a, b, c = (fit(X, y, 0.05, 3, 8, seed=s)[0] for s in (5, 5, 6))
expect_close(a, b); check(not np.allclose(a, c), "another seed should shuffle differently")
`,
      ],
      [
        "A smaller last batch counts too",
        `
X = np.array([[1.0], [1.0], [1.0]]); y = np.array([1.0, 1.0, 1.0])
w, b, _ = fit(X, y, 0.1, 1, 2)
e1 = -1.0; w1 = 0.2; e2 = 2 * w1 - 1
expect_close(b, w1 - 0.1 * 2 * e2, tol=1e-9)
`,
      ],
      [
        "The data isn't changed",
        `
X = np.arange(12.0).reshape(6, 2) / 10; y = np.arange(6.0); X0, y0 = X.copy(), y.copy()
fit(X, y, 0.01, 3, 4); expect_close(X, X0); expect_close(y, y0)
`,
      ],
    ],
    hints: [
      "Work out `error = X @ w + b - y` once. Both slopes come from it: `2 / n * X.T @ error` and `2 * error.mean()`.",
      "One epoch: `order = rng.permutation(n)`, then `for start in range(0, n, batch): rows = order[start:start + batch]`.",
      "Slices past the end are fine in Python, so the last, smaller batch needs no special case. Work out the loss after the inner loop, over all rows.",
    ],
    solution: `
import numpy as np


def gradients(X, y, w, b):
    X, y = np.asarray(X, dtype=float), np.asarray(y, dtype=float)
    error = X @ w + b - y
    return 2 / len(y) * X.T @ error, 2 * error.mean()


def fit(X, y, rate, epochs, batch, seed=0):
    X, y = np.asarray(X, dtype=float), np.asarray(y, dtype=float)
    n, d = X.shape
    rng = np.random.default_rng(seed)
    w, b, losses = np.zeros(d), 0.0, []
    for _ in range(epochs):
        order = rng.permutation(n)
        for start in range(0, n, batch):
            rows = order[start : start + batch]
            slope_w, slope_b = gradients(X[rows], y[rows], w, b)
            w, b = w - rate * slope_w, b - rate * slope_b
        losses.append(float(np.mean((X @ w + b - y) ** 2)))
    return w, b, losses
`,
    mistakes: [
      "Dividing by the size of the whole data instead of the batch.",
      "Making a new random generator in every epoch, so each epoch has the same order.",
      "Shuffling X and y separately, which pairs each row with a wrong answer.",
    ],
    tags: ["gradient descent", "mini-batch", "linear regression"],
  }),
  pyTask({
    id: "ai-mth-8-hard",
    moduleId: "ai-mth-8",
    difficulty: "hard",
    title: "Task 4: write Adam and clip the gradient",
    statement: [
      p(
        "Write a class `Adam(size, rate=0.001, b1=0.9, b2=0.999, eps=1e-8, clip=None)` with one method, `step(w, g)`. It returns the **new** weights and changes neither input.",
      ),
      formula(
        "m ← b1·m + (1−b1)·g      s ← b2·s + (1−b2)·g²\nm̂ = m / (1 − b1ᵗ)      ŝ = s / (1 − b2ᵗ)\nw ← w − rate · m̂ / (√ŝ + eps)",
        "t counts the steps, starting from 1",
      ),
      p(
        "With `clip`, a gradient whose length (√ of the sum of squares) is above `clip` is first scaled down to exactly that length. Its direction stays.",
      ),
      p(
        "A gradient that holds `nan` or infinity must not poison the memory: `step` then returns the weights unchanged, counts it in `self.skipped`, and leaves m, s and t as they were.",
      ),
    ],
    examples: [
      {
        input: "Adam(2, rate=0.1).step([1, 1], [5, -0.001])",
        output: "[0.9, 1.1]",
        explanation:
          "The first step is as long as the rate for every weight, whatever the size of its slope.",
      },
    ],
    starter: `
import numpy as np


class Adam:
    def __init__(self, size, rate=0.001, b1=0.9, b2=0.999, eps=1e-8, clip=None):
        self.skipped = 0

    def step(self, w, g):
        return w
`,
    visible: [
      [
        "The first step has the length of the rate",
        "expect_close(Adam(2, rate=0.1).step(np.array([1.0, 1.0]), np.array([5.0, -0.001])), [0.9, 1.1], tol=1e-4)",
      ],
      [
        "It finds the bottom of a very narrow valley",
        `
opt, w = Adam(2, rate=0.05), np.array([4.0, 4.0])
for _ in range(1500):
    w = opt.step(w, np.array([w[0], 1000 * w[1]]))
expect_close(w, [0, 0], tol=1e-2)
`,
      ],
    ],
    hidden: [
      [
        "Three steps, checked against the formula",
        `
opt, w = Adam(1, rate=0.1, b1=0.5, b2=0.5), np.array([0.0])
m = s = 0.0; e = 0.0
for t, g in enumerate((1.0, 3.0, -2.0), start=1):
    w = opt.step(w, np.array([g]))
    m, s = 0.5 * m + 0.5 * g, 0.5 * s + 0.5 * g * g
    e -= 0.1 * (m / (1 - 0.5 ** t)) / ((s / (1 - 0.5 ** t)) ** 0.5 + 1e-8)
    expect_close(w, [e], tol=1e-9)
`,
      ],
      [
        "Clipping keeps the direction",
        `
a, b = Adam(2, b1=0.0, b2=0.0, rate=1.0, clip=5.0), Adam(2, b1=0.5, rate=1.0, clip=5.0)
b.step(np.zeros(2), np.array([30.0, 40.0]))
c = Adam(2, b1=0.5, rate=1.0); c.step(np.zeros(2), np.array([3.0, 4.0]))
expect_close(b.step(np.zeros(2), np.array([0.3, 0.1])), c.step(np.zeros(2), np.array([0.3, 0.1])), tol=1e-9)
`,
      ],
      [
        "Short gradients aren't touched by clip",
        `
a, b = Adam(2, clip=5.0), Adam(2)
for g in ([1.0, 2.0], [0.0, 0.0], [3.0, 4.0]):
    expect_close(a.step(np.ones(2), np.array(g)), b.step(np.ones(2), np.array(g)), tol=1e-12)
`,
      ],
      [
        "A broken gradient leaves no trace",
        `
a, b = Adam(2), Adam(2)
a.step(np.ones(2), np.array([1.0, 2.0])); b.step(np.ones(2), np.array([1.0, 2.0]))
for bad in ([np.nan, 1.0], [np.inf, 0.0]):
    expect_close(a.step(np.ones(2), np.array(bad)), [1, 1])
expect_equal(a.skipped, 2)
expect_close(a.step(np.ones(2), np.array([1.0, 1.0])), b.step(np.ones(2), np.array([1.0, 1.0])), tol=1e-12)
`,
      ],
      [
        "Inputs stay as they were",
        `
w, g = np.ones(2), np.array([30.0, 40.0]); Adam(2, clip=1.0).step(w, g)
expect_close(w, [1, 1]); expect_close(g, [30, 40])
`,
      ],
    ],
    hints: [
      "Keep `self.m`, `self.s` (both zeros) and `self.t = 0`. Check for broken numbers with `np.isfinite(g).all()` before you touch any of them.",
      "For clipping: `length = np.linalg.norm(g)`, and if it's above the limit, `g = g * (clip / length)`. That makes a new array.",
      "Raise t first, then update m and s, then divide by `1 - b1 ** t` and `1 - b2 ** t`. Without that division the first steps are ten times too short.",
    ],
    solution: `
import numpy as np


class Adam:
    def __init__(self, size, rate=0.001, b1=0.9, b2=0.999, eps=1e-8, clip=None):
        self.rate, self.b1, self.b2, self.eps, self.clip = rate, b1, b2, eps, clip
        self.m, self.s = np.zeros(size), np.zeros(size)
        self.t = 0
        self.skipped = 0

    def step(self, w, g):
        w, g = np.asarray(w, dtype=float), np.asarray(g, dtype=float)
        if not np.isfinite(g).all():
            self.skipped += 1
            return w.copy()
        if self.clip is not None:
            length = np.linalg.norm(g)
            if length > self.clip:
                g = g * (self.clip / length)
        self.t += 1
        self.m = self.b1 * self.m + (1 - self.b1) * g
        self.s = self.b2 * self.s + (1 - self.b2) * g**2
        m_hat = self.m / (1 - self.b1**self.t)
        s_hat = self.s / (1 - self.b2**self.t)
        return w - self.rate * m_hat / (np.sqrt(s_hat) + self.eps)
`,
    mistakes: [
      "Forgetting the correction for the first steps.",
      "Clipping each number by itself, which changes the direction.",
      "Updating the memory before checking for nan. One bad batch then ruins every later step.",
    ],
    tags: ["adam", "optimisation", "gradient clipping"],
  }),
];
