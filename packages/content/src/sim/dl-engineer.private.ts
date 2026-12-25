import { formula, h, list, p, py, tip, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the Deep Learning Engineer path: loops that learn, shapes, and gradients by hand. */
export const dlEngineerRounds: BuiltRound[] = [
  brief({
    id: "sim-stuck-training",
    role: "dl_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "The Network That Won't Learn",
    company: "Patta Doctor",
    hook: "A leaf-disease network has sat at 50% for two weeks. Five things are wrong in its training loop. Find all five.",
    skills: ["debugging training", "gradients", "early stopping", "numpy"],
    story: [
      "**Patta Doctor** tells farmers what's wrong with a leaf. A new network was meant to double the number of diseases it knows. After two weeks of training, it still guesses.",
      "The engineer who wrote it has left. The code runs, no error appears, and the loss is a flat line. “It just doesn't learn,” says the team.",
      "The network here is tiny, so that you can see everything. Its loop has **five faults**. You repair `train.py`.",
    ],
    goals: [
      "The loss falls, and the network gets new examples right.",
      "The next person can tell from the output if training is healthy.",
    ],
    must: [
      "`scale(X, stats=None)` returns `(scaled, stats)`. Without stats it learns the mean and spread of each column; with stats it only applies them. A spread of 0 counts as 1.",
      "`batches(n, size, rng)` returns lists of indices that together hold every number from 0 to n−1 exactly once, in a **new** order each time. The last batch may be smaller.",
      "`train(net, X, y, epochs, size, rate, seed)` returns the average loss of each epoch. For each batch: clear old gradients, go forward, go backward, then step.",
      "`net.step(rate)` moves the weights **against** the gradient. The backward pass gives sums, so the step uses the batch's **average**: `train` divides the rate by the number of examples in the batch.",
      "`stop_at(losses, patience)` returns the index of the best loss once `patience` later epochs failed to beat it, or None while it's too early to stop.",
    ],
    theory: [
      h("Four steps, always in this order"),
      list(
        [
          "**Clear** the gradients. They add up otherwise.",
          "**Forward:** guess and measure the loss.",
          "**Backward:** find each weight's share of the blame.",
          "**Step:** move each weight a little, against its slope.",
        ],
        true,
      ),
      h("Signs of each illness"),
      list([
        "**Loss climbs steadily:** stepping uphill, a sign the wrong way round.",
        "**Loss falls and then goes wild:** gradients never cleared.",
        "**Flat from the start:** inputs huge, so the units are stuck at their limits.",
        "**Falls in training, useless in the test:** the examples always come in the same order, or the test was scaled differently.",
      ]),
      tip(
        "Before anything else, try to overfit four examples. A healthy network can learn four by heart. If it can't, the loop is broken, not the data.",
      ),
    ],
    client: [
      [
        "What was tried",
        "tried, already, changed, attempt, two weeks",
        "More layers, more data, a bigger machine. Three weeks of rent for that machine, too.",
      ],
      [
        "What the inputs are",
        "input, data, feature, numbers, pixel",
        "Leaf area in square millimetres, so thousands, and a colour value from 0 to 1.",
      ],
      [
        "When to stop",
        "stop, long, epochs, enough, overnight",
        "It runs overnight and we pay by the hour. If it isn't getting better, I'd like it to stop by itself.",
      ],
      [
        "Who runs it next",
        "next, who, maintain, team, person",
        "An intern in January. She should be able to see if it's healthy.",
      ],
    ],
    data: [
      [
        "data/leaves.json",
        "40 leaves with two measurements.",
        {
          area: "Square mm, from 800 to 4,000.",
          yellow: "Share of yellow, 0 to 1.",
          sick: "1 if the leaf was diseased.",
        },
        [
          ["area", "yellow", "sick"],
          ["1200", "0.72", "1"],
          ["3100", "0.10", "0"],
          ["2050", "0.55", "1"],
        ],
      ],
    ],
    look: ["The sizes of the two columns. One is thousands of times larger."],
    ignore: ["How the network is written. `net.py` is correct."],
    traps: [
      "A test set scaled with its own mean and spread.",
      "The rows are sorted by illness, so batches without shuffling hold only one kind.",
    ],
    examples: [
      [
        "Healthy training",
        "0.69, 0.55, 0.41, 0.30, 0.22 …",
        "It starts near 0.69, which is a coin toss, and falls.",
      ],
      [
        "stop_at([5, 4, 3, 3.5, 3.6], patience=2)",
        "2",
        "Two epochs failed to beat 3, so stop and keep epoch 2.",
      ],
    ],
    bad: [
      "“Let's add two more layers.”",
      "The loop can't train even four examples. A bigger network has the same broken loop and a bigger bill.",
    ],
    given: [
      ["net.forward(X, y)", "Guesses and remembers what backward needs.", "the average loss"],
      ["net.backward()", "Adds this batch's gradient sums to net.grads.", "nothing"],
      ["net.clear()", "Sets net.grads to zero.", "nothing"],
    ],
    play: [
      [
        "As it was left",
        "The loop you inherited",
        [
          ["Epoch 1", "loss 0.69", 0, 30],
          ["Epoch 10", "loss 7.4", 0, 30, true],
          ["Epoch 20", "loss nan", 0, 30, true],
        ],
        "The loss goes up. A network that's only badly designed gets stuck; it doesn't get worse.",
      ],
      [
        "Only the sign repaired",
        "Step against the gradient",
        [
          ["Epoch 1", "loss 0.69", 0, 30],
          ["Epoch 20", "loss 0.68", 0, 30, true],
        ],
        "It no longer explodes, and it doesn't learn: an area of 3,000 pushes every unit to its limit.",
      ],
      [
        "Everything repaired",
        "Scaled, shuffled, cleared, averaged, downhill",
        [
          ["Epoch 1", "loss 0.56", 0, 30],
          ["Epoch 20", "loss 0.01", 0, 30],
          ["Epoch 60", "loss 0.00", 0, 30],
        ],
        "The same small network, the same data.",
      ],
    ],
    needs: [
      ["The training data", ["data"], "", "What it learns from."],
      ["Scaling that's learned once", ["app"], "scal", "And reused for the test."],
      ["The network", ["model"], "", "Forward and backward."],
      [
        "The four steps in order",
        ["app"],
        "clear, forward, step",
        "Clear, forward, backward, step.",
      ],
      ["A rule for stopping", ["check"], "", "Stop when it no longer improves."],
    ],
    board: [
      [
        "data:Leaves",
        "app:Scale once",
        "app:Clear, forward, backward, step",
        "model:Small network",
      ],
      ["check:Stop after 5 bad epochs"],
    ],
    arrows: [["Clear, forward, backward, step", "Stop after 5 bad epochs"]],
    files: {
      "main.py": `
"""Trains on 30 leaves and tests on 10. Press Run."""
import json

import numpy as np

from net import Net
from train import batches, scale, stop_at, train

with open("data/leaves.json", encoding="utf-8") as handle:
    LEAVES = json.load(handle)
X = np.array([[leaf["area"], leaf["yellow"]] for leaf in LEAVES], dtype=float)
Y = np.array([leaf["sick"] for leaf in LEAVES], dtype=float)
TEST = np.arange(len(Y)) % 4 == 0

if __name__ == "__main__":
    scaled, stats = scale(X[~TEST])
    net = Net(2, 6, seed=1)
    losses = train(net, scaled, Y[~TEST], epochs=60, size=8, rate=0.8, seed=0)
    print("losses:", [round(float(v), 2) for v in losses[::10]])
    right = np.mean((net.predict(scale(X[TEST], stats)[0]) > 0.5) == Y[TEST])
    print("right on new leaves:", right)
`,
      "net.py": `
"""A tiny network, written out so nothing is hidden. This file is correct."""
import numpy as np


class Net:
    def __init__(self, inputs, hidden, seed=0):
        rng = np.random.default_rng(seed)
        self.weights = {
            "W1": rng.normal(0, 1 / np.sqrt(inputs), (inputs, hidden)), "b1": np.zeros(hidden),
            "W2": rng.normal(0, 1 / np.sqrt(hidden), hidden), "b2": np.zeros(()),
        }
        self.clear()

    def clear(self):
        self.grads = {name: np.zeros_like(w) for name, w in self.weights.items()}

    def predict(self, X):
        w = self.weights
        self.X, self.h = X, np.tanh(X @ w["W1"] + w["b1"])
        self.p = 1 / (1 + np.exp(-np.clip(self.h @ w["W2"] + w["b2"], -60, 60)))
        return self.p

    def forward(self, X, y):
        p = np.clip(self.predict(X), 1e-9, 1 - 1e-9)
        self.y = y
        return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))

    def backward(self):
        dz = self.p - self.y                                   # one number per example
        dh = np.outer(dz, self.weights["W2"]) * (1 - self.h ** 2)
        self.grads["W2"] = self.grads["W2"] + self.h.T @ dz    # sums over the batch
        self.grads["b2"] = self.grads["b2"] + dz.sum()
        self.grads["W1"] = self.grads["W1"] + self.X.T @ dh
        self.grads["b1"] = self.grads["b1"] + dh.sum(axis=0)

    def step(self, rate):
        for name in self.weights:
            self.weights[name] = self.weights[name] - rate * self.grads[name]
`,
      "train.py": `
"""The training loop you inherited. Five things are wrong in this file."""
import numpy as np


def scale(X, stats=None):
    stats = (X.mean(), X.std())
    return (X - stats[0]) / stats[1], stats


def batches(n, size, rng):
    order = np.arange(n)
    return [list(order[i:i + size]) for i in range(0, n - size, size)]


def train(net, X, y, epochs, size, rate, seed):
    rng = np.random.default_rng(seed)
    losses = []
    for _ in range(epochs):
        total = 0.0
        for index in batches(len(y), size, rng):
            total += net.forward(X[index], y[index])
            net.backward()
            net.step(-rate)
        losses.append(total)
    return losses


def stop_at(losses, patience):
    return None
`,
      "data/leaves.json": JSON.stringify(
        Array.from({ length: 40 }, (_, i) => {
          const sick = i < 20 ? 1 : 0;
          return {
            area: 800 + ((i * 731) % 3200),
            yellow:
              Math.round(
                (sick ? 0.5 + ((i * 37) % 45) / 100 : 0.05 + ((i * 29) % 38) / 100) * 100,
              ) / 100,
            sick,
          };
        }),
      ),
    },
    solution: {
      "train.py": `
"""A training loop that learns, and says so."""
import numpy as np


def scale(X, stats=None):
    if stats is None:
        spread = X.std(axis=0)
        stats = (X.mean(axis=0), np.where(spread == 0, 1.0, spread))
    return (X - stats[0]) / stats[1], stats


def batches(n, size, rng):
    order = rng.permutation(n)
    return [[int(i) for i in order[start:start + size]] for start in range(0, n, size)]


def train(net, X, y, epochs, size, rate, seed):
    rng = np.random.default_rng(seed)
    losses = []
    for _ in range(epochs):
        total = 0.0
        for index in batches(len(y), size, rng):
            net.clear()
            total += net.forward(X[index], y[index]) * len(index)
            net.backward()
            net.step(rate / len(index))
        losses.append(total / len(y))
    return losses


def stop_at(losses, patience):
    if not losses:
        return None
    best = min(range(len(losses)), key=losses.__getitem__)
    return best if len(losses) - 1 - best >= patience else None
`,
    },
    visible: [
      [
        "Each column gets its own scale",
        `
scaled, _ = scale(X)
expect_close(scaled.mean(axis=0), [0, 0], tol=1e-9)
expect_close(scaled.std(axis=0), [1, 1], tol=1e-9)
`,
      ],
      [
        "The loss falls",
        `
losses = train(Net(2, 6, seed=1), scale(X)[0], Y, epochs=40, size=8, rate=0.8, seed=0)
check(losses[-1] < losses[0] / 2, "the loss should at least halve", None, [round(float(v), 3) for v in losses[::8]])
`,
      ],
      [
        "Every leaf is used once in each epoch",
        `
got = batches(10, 4, np.random.default_rng(0))
expect_equal(sorted(i for batch in got for i in batch), list(range(10)))
expect_equal([len(batch) for batch in got], [4, 4, 2])
`,
      ],
    ],
    hidden: [
      [
        "New leaves are scaled with the training numbers",
        `
_, stats = scale(X)
expect_close(scale(X[:1], stats)[0], scale(X)[0][:1])
`,
      ],
      [
        "A constant column doesn't become nan",
        `
scaled, _ = scale(np.array([[1.0, 5.0], [2.0, 5.0]]))
check(np.all(np.isfinite(scaled)), "no nan or infinity")
`,
      ],
      [
        "Each epoch has a new order, and a seed repeats it",
        `
rng = np.random.default_rng(3)
check(batches(20, 5, rng) != batches(20, 5, rng), "shuffle again each epoch")
a = train(Net(2, 4, seed=0), scale(X)[0], Y, 5, 8, 0.5, seed=7); b = train(Net(2, 4, seed=0), scale(X)[0], Y, 5, 8, 0.5, seed=7)
expect_close(a, b, tol=1e-12)
`,
      ],
      [
        "It gets unseen leaves right",
        `
scaled, stats = scale(X[~TEST])
net = Net(2, 6, seed=1)
train(net, scaled, Y[~TEST], 80, 8, 0.8, 0)
right = float(np.mean((net.predict(scale(X[TEST], stats)[0]) > 0.5) == Y[TEST]))
check(right >= 0.9, "at least 90% on new leaves", 0.9, right)
`,
      ],
      [
        "One batch's gradients don't leak into the next, and the step is an average",
        `
class Spy(Net):
    seen = []
    def step(self, rate):
        Spy.seen.append((rate, self.X.shape[0], float(np.abs(self.grads["b2"]))))
        super().step(rate)
Spy.seen = []
train(Spy(2, 3, seed=0), scale(X)[0], Y, 1, 16, 0.5, 0)
for rate, size, _ in Spy.seen:
    expect_close(rate * size, 0.5)
one = Net(2, 3, seed=0); index = batches(40, 40, np.random.default_rng(0))[0]
one.forward(scale(X)[0], Y); one.backward()
whole = Spy(2, 3, seed=0); Spy.seen = []
train(whole, scale(X)[0], Y, 2, 40, 0.0, 0)
expect_close(Spy.seen[1][2], float(np.abs(one.grads["b2"])), tol=1e-9, message="old gradients should be cleared")
`,
      ],
      [
        "The reported loss is an average over leaves",
        `
net = Net(2, 3, seed=0)
expect_close(train(net, scale(X)[0], Y, 1, 7, 0.0, 0)[0], net.forward(scale(X)[0], Y), tol=1e-9)
`,
      ],
      [
        "Stopping waits for the full patience",
        `
expect_equal([stop_at([5, 4, 3, 3.5, 3.6], 2), stop_at([5, 4, 3, 3.5], 2), stop_at([], 2), stop_at([3, 2, 1], 1)], [2, None, None, None])
`,
      ],
    ],
    hints: [
      "Read `scale` first: `X.mean()` without an axis mixes millimetres with shares, and `stats` is overwritten even when it's given.",
      "`rng.permutation(n)` shuffles. Check the range too: `n - size` drops the last leaves.",
      "In the loop: where are old gradients cleared, which way does `-rate` go, and is it a sum or an average?",
    ],
    mistakes: [
      "Repairing the sign and stopping there.",
      "Scaling the test with its own numbers.",
      "Averaging the batch losses when the last batch is smaller.",
    ],
    ask: [
      [
        "scale, mean, stats, axis",
        "`X.mean(axis=0)` gives one mean for each column. If stats are given, use them and learn nothing.",
      ],
      [
        "batch, shuffle, order",
        "`rng.permutation(n)` gives a new order. Step through it from 0 to n, not n - size.",
      ],
      [
        "sign, step, uphill, rate",
        "`net.step(rate)` already subtracts. Passing `-rate` makes it climb.",
      ],
      [
        "clear, gradient, add",
        "`backward` adds to the gradients on purpose. Call `net.clear()` at the start of every batch.",
      ],
      [
        "sum, average, divide",
        "The gradients are sums over the batch, so divide the rate by how many examples it has.",
      ],
    ],
    plan: [
      "Overfit four leaves first, to prove the loop is what's broken.",
      "Repair scaling: each column, learned once.",
      "Repair the batches: shuffled and complete.",
      "Put the four steps in order: clear, forward, backward, step.",
      "Average the step and the reported loss, then add early stopping.",
    ],
    changes: [
      {
        title: "Turn the step around",
        within: "train",
        replaces: ["net.step(-rate)"],
        code: `
            net.step(rate / len(index))
`,
        note: "Steps against the gradient, averaged over the batch.",
      },
      {
        title: "Shuffle the batches",
        within: "batches",
        replaces: [
          "order = np.arange(n)",
          "return [list(order[i:i + size]) for i in range(0, n - size, size)]",
        ],
        code: `
    order = np.random.default_rng(0).permutation(n)
    return [list(order[i:i + size]) for i in range(0, n, size)]
`,
        note: "Uses a shuffled order and keeps the last leaves.",
        flaw: "It makes a new generator with the same seed on every call, so every epoch has exactly the same order. Use the `rng` that's passed in.",
      },
      {
        title: "Scale each column once",
        within: "scale",
        replaces: ["stats = (X.mean(), X.std())", "return (X - stats[0]) / stats[1], stats"],
        code: `
    if stats is None:
        spread = X.std(axis=0)
        stats = (X.mean(axis=0), np.where(spread == 0, 1.0, spread))
    return (X - stats[0]) / stats[1], stats
`,
        note: "One mean and spread for each column, learned from training data only.",
      },
    ],
    defend: [
      [
        "How did you know the loop was broken and not the network's design?",
        [
          [
            "It couldn't learn even a few examples",
            "few examples",
            "four",
            "overfit",
            "by heart",
            "memori*",
            "small set",
          ],
          [
            "The loss went up or stayed exactly flat",
            "went up",
            "climb*",
            "flat",
            "nan",
            "explod*",
            "rises",
          ],
        ],
        "I tried to make it learn four leaves by heart, and it couldn't. Any healthy network can do that. The loss was also climbing, which a bad design doesn't cause: a wrong sign does.",
      ],
      [
        "Why must the test use the training mean and spread?",
        [
          [
            "In use there may be only one leaf",
            "one leaf",
            "single",
            "one at a time",
            "in use",
            "production",
            "real use",
          ],
          [
            "The network learned with those numbers",
            "learned with",
            "same scale",
            "same numbers",
            "consistent",
            "trained",
            "means something different",
          ],
        ],
        "The network learned what a value of 1.2 means on the training scale, so new leaves need the same scale. And in real use there's one leaf at a time, which has no spread of its own.",
      ],
      [
        "What would you print so the intern can see that training is healthy?",
        [
          ["Training and validation loss", "validation", "both losses", "training loss", "loss"],
          [
            "Gradient sizes, or accuracy on a few examples",
            "gradient*",
            "accuracy",
            "norm",
            "examples",
            "weights",
            "speed",
          ],
        ],
        "Training and validation loss side by side for each epoch, plus the size of the gradients. If the first starts near 0.69 and both fall, it's healthy. If the gradients are 0 or enormous, something's broken.",
      ],
    ],
  }),
  brief({
    id: "sim-window-shopping",
    role: "dl_engineer",
    difficulty: "medium",
    minutes: 75,
    title: "Shapes, Strides and Silent Errors",
    company: "Rangoli AI",
    hook: "Write the convolution and pooling layers of a pattern finder, and a checker that catches shape mistakes before training starts.",
    skills: ["convolution", "output shapes", "parameter counts", "vectorised numpy"],
    story: [
      "**Rangoli AI** recognises regional textile patterns for a museum. The network trains for nine hours, and twice it crashed at the last layer with “mat1 and mat2 shapes cannot be multiplied”.",
      "Someone “fixed” it by resizing everything to 224 pixels. Now it runs, and the fine Ikat patterns are gone. A silent error is worse than a loud one.",
      "You write `layers.py`: the two layers themselves, and a planner that says every shape and every weight count **before** a single hour is spent.",
    ],
    goals: [
      "Shape mistakes are found in a second, with the layer's name.",
      "The layers give exactly what the formula says, for any stride and padding.",
    ],
    must: [
      "`out_size(n, kernel, stride=1, padding=0)` returns the output length. It raises `ValueError` when the window doesn't fit or the stride is below 1.",
      "`conv2d(images, kernels, bias, stride=1, padding=0)`: images are `(batch, channels, height, width)`, kernels `(filters, channels, k, k)`, bias `(filters,)`. The result is `(batch, filters, h, w)`. Kernels aren't flipped.",
      "`max_pool(images, k)` takes the largest value of each `k × k` block, with stride `k`; leftover edges are dropped.",
      '`plan(input_shape, layers)` takes `(channels, height, width)` and returns one row for each layer: `{"name", "shape", "weights"}`. Layers are `("conv", filters, k, stride, padding)`, `("pool", k)`, `("flat",)` and `("dense", units)`. Biases count as weights.',
      "A mistake in the plan raises `ValueError` whose message holds the layer's number and kind, such as `layer 3 (pool)`.",
    ],
    theory: [
      h("How big is the result?"),
      formula("out = ⌊(n + 2·padding − kernel) / stride⌋ + 1"),
      p(
        "A 28-pixel row with a window of 5: the window can start in 24 places. With padding 2 it's 28 again.",
      ),
      h("One filter, all channels"),
      p(
        "A colour image has 3 channels, so a 3×3 filter really has 3×3×3 = 27 weights and one bias. It adds up all three channels into **one** new map. 16 filters make 16 maps and 16 × 28 = 448 weights.",
      ),
      h("Fast without tricks"),
      py(
        "windows = np.lib.stride_tricks.sliding_window_view(x, (k, k), axis=(2, 3))",
        "All windows at once, without copying: (batch, channels, h, w, k, k)",
      ),
      warn(
        "Libraries call this convolution, but they don't flip the kernel as mathematicians do. If yours is flipped, every edge detector points the wrong way.",
      ),
    ],
    client: [
      [
        "What the crash cost",
        "crash, cost, nine hours, money, lost",
        "Nine hours of rented GPU, twice. And a weekend.",
      ],
      [
        "Why resizing hurt",
        "resize, 224, ikat, fine, detail, pattern",
        "Ikat threads are two pixels wide in our photos. Shrink the photo and they disappear.",
      ],
      [
        "Image sizes",
        "size, height, width, square, shape",
        "Saris are long. Many photos are 96 by 240, so please don't assume squares.",
      ],
      [
        "What you want before training",
        "before, check, plan, table, know",
        "A table: each layer, what comes out, how many weights. Then I can argue with it.",
      ],
    ],
    data: [
      [
        "data/network.json",
        "The network that crashed.",
        { layers: "In order, with their settings.", input: "Channels, height, width." },
        [
          ["layer", "settings", "comes out as"],
          ["conv", "16 filters, 3×3, stride 1, padding 1", "16 × 96 × 240"],
          ["pool", "2", "16 × 48 × 120"],
          ["flat", "", "92160"],
        ],
      ],
    ],
    look: ["Height and width separately.", "What the last pooling layer leaves for the dense one."],
    ignore: ["The number of images in a batch: it changes no weight."],
    traps: [
      "`out_size` rounds down, and `int()` of a negative number rounds towards zero.",
      "A dense layer straight after a picture, without `flat`.",
    ],
    examples: [
      ["out_size(28, 5)", "24", "(28 − 5) / 1 + 1."],
      [
        'plan((3, 32, 32), [("conv", 8, 3, 1, 1), ("pool", 2)])',
        "conv: (8, 32, 32), 224 weights. pool: (8, 16, 16), 0 weights",
        "8 × (3×3×3 + 1) = 224. Pooling learns nothing.",
      ],
    ],
    bad: [
      "Resize until it runs",
      "The error went away and so did the pattern. The network now learns from pictures without the thing it's looking for.",
    ],
    play: [
      [
        "Find out by training",
        "Start the nine-hour job",
        [
          ["Hour 0", "epoch 1 running", 0, 1],
          ["Hour 9", "shapes cannot be multiplied (32x5760 and 4096x10)", 0, 1, true],
        ],
        "The mistake was there in the first second.",
      ],
      [
        "Plan first",
        "plan(input, layers)",
        [["0.001 s", "layer 5 (dense): expected a flat input", 0, 1]],
        "The same mistake, found before the kettle boiled.",
      ],
    ],
    needs: [
      ["The photo that goes in", ["data", "user"], "", "With its true height and width."],
      ["Convolution layers", ["app", "model"], "conv", "They find patterns."],
      ["Pooling", ["app", "model"], "pool", "It shrinks the maps."],
      ["A plan of shapes and weights first", ["check"], "plan, shape", "Before any hour is spent."],
      [
        "The final decision layer",
        ["model", "app"],
        "dense, class, decision",
        "Which textile is it?",
      ],
    ],
    board: [
      [
        "data:Sari photo 96×240",
        "check:Plan every shape",
        "app:conv, 16 filters",
        "app:pool 2×2",
        "model:dense, 10 classes",
      ],
    ],
    files: {
      "main.py": `
"""Plans the museum's network, then runs one edge filter. Press Run."""
import json

import numpy as np

from layers import conv2d, max_pool, out_size, plan

with open("data/network.json", encoding="utf-8") as handle:
    NETWORK = json.load(handle)

if __name__ == "__main__":
    for row in plan(tuple(NETWORK["input"]), [tuple(layer) for layer in NETWORK["layers"]]):
        print(f"{row['name']:<6} {row['shape']!s:<16} {row['weights']:>10,} weights")
    stripes = np.zeros((1, 1, 5, 6))
    stripes[..., 3:] = 1
    edge = np.array([[[[-1, 0, 1]] * 3]], dtype=float).reshape(1, 1, 3, 3)
    print(conv2d(stripes, edge, np.zeros(1))[0, 0])
`,
      "layers.py": `
"""Convolution, pooling, and a plan of every shape before training."""
import numpy as np


def out_size(n, kernel, stride=1, padding=0):
    # Your turn: the formula, and a ValueError when the window doesn't fit.
    return n


def conv2d(images, kernels, bias, stride=1, padding=0):
    return images


def max_pool(images, k):
    return images


def plan(input_shape, layers):
    return []
`,
      "data/network.json": `
{
  "input": [3, 96, 240],
  "layers": [["conv", 16, 3, 1, 1], ["pool", 2], ["conv", 32, 3, 1, 1], ["pool", 2], ["flat"], ["dense", 10]]
}
`,
    },
    solution: {
      "layers.py": `
"""Convolution, pooling, and a plan of every shape before training."""
import numpy as np


def out_size(n, kernel, stride=1, padding=0):
    room = n + 2 * padding - kernel
    if kernel < 1 or stride < 1 or padding < 0 or room < 0:
        raise ValueError(f"a window of {kernel} (stride {stride}, padding {padding}) doesn't fit {n}")
    return room // stride + 1


def conv2d(images, kernels, bias, stride=1, padding=0):
    k = kernels.shape[-1]
    out_size(images.shape[2], k, stride, padding)  # says clearly when it can't fit
    out_size(images.shape[3], k, stride, padding)
    padded = np.pad(images, ((0, 0), (0, 0), (padding, padding), (padding, padding)))
    windows = np.lib.stride_tricks.sliding_window_view(padded, (k, k), axis=(2, 3))
    windows = windows[:, :, ::stride, ::stride]
    # b batch, c channel, h and w places, i and j inside the window, f filter
    return np.einsum("bchwij,fcij->bfhw", windows, kernels) + bias[None, :, None, None]


def max_pool(images, k):
    b, c, height, width = images.shape
    h, w = out_size(height, k, k), out_size(width, k, k)
    return images[:, :, : h * k, : w * k].reshape(b, c, h, k, w, k).max(axis=(3, 5))


def plan(input_shape, layers):
    shape, rows = tuple(input_shape), []
    for number, (kind, *settings) in enumerate(layers, start=1):
        try:
            weights = 0
            if kind in ("conv", "pool") and len(shape) != 3:
                raise ValueError("expected a picture, but the input is flat")
            if kind == "conv":
                filters, k, stride, padding = settings
                weights = filters * (shape[0] * k * k + 1)
                shape = (filters, *(out_size(n, k, stride, padding) for n in shape[1:]))
            elif kind == "pool":
                shape = (shape[0], *(out_size(n, settings[0], settings[0]) for n in shape[1:]))
            elif kind == "flat":
                shape = (int(np.prod(shape)),)
            elif kind == "dense":
                if len(shape) != 1:
                    raise ValueError("expected a flat input, so add a flat layer first")
                weights = settings[0] * (shape[0] + 1)
                shape = (settings[0],)
            else:
                raise ValueError("unknown kind of layer")
        except ValueError as error:
            raise ValueError(f"layer {number} ({kind}): {error}") from None
        rows.append({"name": kind, "shape": shape, "weights": weights})
    return rows
`,
    },
    visible: [
      [
        "The size formula",
        `
expect_equal([out_size(28, 5), out_size(28, 5, padding=2), out_size(7, 3, stride=2), out_size(8, 3, stride=2)], [24, 28, 3, 3])
`,
      ],
      [
        "An edge filter lights up on the edge",
        `
image = np.zeros((1, 1, 4, 5)); image[..., 2:] = 1
kernel = np.array([[-1, 0, 1]] * 3, dtype=float).reshape(1, 1, 3, 3)
expect_close(conv2d(image, kernel, np.zeros(1))[0, 0], [[3, 3, 0], [3, 3, 0]])
`,
      ],
      [
        "A small plan with its weights",
        `
rows = plan((3, 32, 32), [("conv", 8, 3, 1, 1), ("pool", 2)])
expect_equal([(r["shape"], r["weights"]) for r in rows], [((8, 32, 32), 224), ((8, 16, 16), 0)])
`,
      ],
    ],
    hidden: [
      [
        "All channels are added up, for every filter, stride and padding",
        `
rng = np.random.default_rng(0)
x, k, b = rng.normal(size=(2, 3, 7, 9)), rng.normal(size=(4, 3, 3, 3)), rng.normal(size=4)
for stride, padding in ((1, 0), (2, 1), (3, 2)):
    got = conv2d(x, k, b, stride, padding)
    pad = np.pad(x, ((0, 0), (0, 0), (padding,) * 2, (padding,) * 2))
    h, w = (pad.shape[2] - 3) // stride + 1, (pad.shape[3] - 3) // stride + 1
    expect_equal(got.shape, (2, 4, h, w))
    want = float(np.sum(pad[1, :, (h - 1) * stride:(h - 1) * stride + 3, (w - 1) * stride:(w - 1) * stride + 3] * k[2]) + b[2])
    expect_close(float(got[1, 2, h - 1, w - 1]), want, tol=1e-9)
`,
      ],
      [
        "Pooling drops leftover edges and keeps negatives",
        `
x = -np.arange(1.0, 26).reshape(1, 1, 5, 5)
expect_close(max_pool(x, 2)[0, 0], [[-1, -3], [-11, -13]])
`,
      ],
      [
        "A window that doesn't fit is refused",
        `
for args in ((2, 3), (5, 3, 0), (5, 0)):
    try:
        out_size(*args); check(False, f"should refuse {args}")
    except ValueError:
        pass
`,
      ],
      [
        "Mistakes name the layer",
        `
cases = [([("conv", 4, 3, 1, 1), ("dense", 10)], "layer 2 (dense)"), ([("pool", 2), ("pool", 2), ("pool", 9)], "layer 3 (pool)"), ([("magic", 1)], "layer 1 (magic)"), ([("flat",), ("conv", 4, 3, 1, 1)], "layer 2 (conv)")]
for layers, wanted in cases:
    try:
        plan((3, 8, 8), layers); check(False, "should raise ValueError for " + wanted)
    except ValueError as error:
        check(wanted in str(error), "name the layer", wanted, str(error))
`,
      ],
      [
        "Height and width can differ, and the whole network adds up",
        `
rows = plan(tuple(NETWORK["input"]), [tuple(l) for l in NETWORK["layers"]])
expect_equal([r["shape"] for r in rows], [(16, 96, 240), (16, 48, 120), (32, 48, 120), (32, 24, 60), (46080,), (10,)])
expect_equal(sum(r["weights"] for r in rows), 448 + 4640 + 460810)
`,
      ],
      [
        "The input isn't changed",
        `
x = np.ones((1, 1, 4, 4)); before = x.copy()
conv2d(x, np.ones((1, 1, 3, 3)), np.zeros(1), padding=1); max_pool(x, 2)
expect_close(x, before)
`,
      ],
    ],
    hints: [
      "Work out the room first: `n + 2*padding - kernel`. If it's negative, the window doesn't fit.",
      "`sliding_window_view` gives every window; `[::stride]` keeps some. Then `einsum` multiplies and adds up over channels and the window.",
      "In `plan`, carry the shape along, and wrap each layer in `try` so the error can say which one it was.",
    ],
    mistakes: [
      "Assuming square images.",
      "Forgetting that a filter has a slice for each channel.",
      "Rounding up instead of down.",
      "Pooling with zeros around the edge, which spoils negative values.",
    ],
    ask: [
      [
        "size, formula, stride, padding",
        "`(n + 2*padding - kernel) // stride + 1`, and refuse when the first part is negative.",
      ],
      [
        "channel, filter, kernel, einsum",
        "Each filter has one k×k slice for every channel, and the results are added into one map.",
      ],
      [
        "pool, max, reshape",
        "Cut off the leftover edge, reshape into blocks and take the max over the two block axes.",
      ],
      [
        "weights, count, bias",
        "A conv layer has `filters * (channels * k * k + 1)` weights, a dense one `units * (inputs + 1)`.",
      ],
      [
        "error, layer, name",
        "Catch ValueError for each layer and raise it again with the number and kind in front.",
      ],
    ],
    plan: [
      "Write `out_size` with its refusals and use it everywhere.",
      "Write `conv2d` with windows and einsum, and check it against one window by hand.",
      "Write `max_pool` with a reshape.",
      "Write `plan`, carrying the shape along and counting weights.",
      "Put the layer's number and kind into every error.",
    ],
    changes: [
      {
        title: "Write the size formula",
        within: "out_size",
        replaces: [
          "# Your turn: the formula, and a ValueError when the window doesn't fit.",
          "return n",
        ],
        code: `
    room = n + 2 * padding - kernel
    if kernel < 1 or stride < 1 or padding < 0 or room < 0:
        raise ValueError(f"a window of {kernel} (stride {stride}, padding {padding}) doesn't fit {n}")
    return room // stride + 1
`,
        note: "Uses the formula and refuses a window that doesn't fit.",
      },
      {
        title: "Add max pooling",
        within: "max_pool",
        replaces: ["return images"],
        code: `
    b, c, n, _ = images.shape
    size = n // k
    return images[:, :, :size * k, :size * k].reshape(b, c, size, k, size, k).max(axis=(3, 5))
`,
        note: "Cuts the picture into blocks and keeps the largest value of each.",
        flaw: "It takes the height for the width as well, so a 96 × 240 sari loses more than half of its picture, without any error.",
      },
    ],
    defend: [
      [
        "The museum's photos are 96 by 240. Someone suggests resizing to 224 by 224. What do you say?",
        [
          [
            "It would squash or blur the threads",
            "threads",
            "blur*",
            "squash*",
            "distort*",
            "detail*",
            "stretch*",
            "ikat",
          ],
          [
            "Another way: crops, padding or pooling that takes any size",
            "crop*",
            "pad*",
            "global average",
            "any size",
            "patches",
            "tiles",
            "adaptive",
          ],
        ],
        "Resizing squashes the long photo and blurs threads that are two pixels wide, which are the very thing we look for. I'd take several square crops at full detail, or end with global average pooling, which accepts any size.",
      ],
      [
        "Almost all of the network's weights are in the last layer. Is that a problem?",
        [
          [
            "It overfits and uses memory",
            "overfit*",
            "memory",
            "memori*",
            "large",
            "slow",
            "many weights",
            "460",
          ],
          [
            "Replace it with global average pooling or pool more",
            "global average",
            "pool*",
            "average pooling",
            "fewer",
            "smaller",
          ],
        ],
        "Yes: 460,000 of about 466,000 weights sit there, so it will memorise the training photos. I'd replace the flat layer with global average pooling, which leaves 32 numbers instead of 46,080.",
      ],
      [
        "How would you prove your conv2d is right without trusting it?",
        [
          [
            "Compare with a slow, simple loop or a library",
            "loop*",
            "library",
            "pytorch",
            "compare",
            "slow version",
            "simple version",
          ],
          [
            "Try cases you can work out by hand",
            "by hand",
            "small",
            "edge filter",
            "identity",
            "known answer",
            "ones",
          ],
        ],
        "I'd compare it with a slow version made of plain loops on random inputs, for several strides and paddings, and with PyTorch. I'd also try a tiny edge image whose answer I can work out by hand.",
      ],
    ],
  }),
  brief({
    id: "sim-blame-by-hand",
    role: "dl_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "Build the Engine Behind .backward()",
    company: "Ganit Labs",
    hook: "Write a tiny automatic differentiation engine: numbers that remember where they came from, and can say who's to blame.",
    skills: ["autograd", "chain rule", "topological order", "gradient checking"],
    story: [
      "**Ganit Labs** builds teaching tools. Its students call `.backward()` and gradients appear. Asked how, most of them say “PyTorch does it”.",
      "The company wants a tiny engine in plain Python, small enough to read in one evening, and exactly right. An earlier attempt gave wrong answers whenever a number was used **twice**, and nobody noticed for a month.",
      "You write `engine.py`: a `Value` that does arithmetic, remembers its parents, and sends blame back through all of them.",
    ],
    goals: [
      "A student can read it from top to bottom.",
      "Its gradients match a numerical check, always.",
      "It can train a small network.",
    ],
    must: [
      "`Value(data)` supports `+`, `*`, `-`, `/`, unary minus and `**` with a plain number as the power. Plain numbers work on **either** side: `2 * v`, `1 - v`, `3 / v`.",
      "`.tanh()`, `.exp()` and `.relu()` exist. The slope of relu at exactly 0 is 0.",
      "`.backward()` sets the output's `grad` to 1 and fills `grad` for every value that led to it. A value used several times gets the **sum** of its blame.",
      "Calling `.backward()` twice on the same output adds up, as in PyTorch. `zero_grad(values)` sets `grad` to 0.",
      "A chain of 5,000 steps works: no recursion error.",
      "`check_gradient(f, xs, h=1e-6)` returns the largest difference between your gradients and `(f(x+h) − f(x−h)) / 2h`.",
    ],
    theory: [
      h("A number with a memory"),
      p(
        "When you write `c = a * b`, a normal number keeps only the result. Ours also keeps who made it (a and b) and how to share the blame: if c is blamed by g, then a gets `g × b` and b gets `g × a`.",
      ),
      h("The order matters"),
      p(
        "A value may pass blame on only when it has received **all** of its own. If `a` feeds both `b` and `c`, it must wait for both. So list the values with parents before children, then walk the list backwards. That's a topological order.",
      ),
      h("Add, don't replace"),
      py(
        "a = Value(3)\nb = a + a     # a is used twice\nb.backward()\na.grad        # must be 2, not 1",
        "The bug that nobody noticed for a month",
      ),
      formula("d(xⁿ)/dx = n·xⁿ⁻¹      d(tanh x)/dx = 1 − tanh²x      d(eˣ)/dx = eˣ"),
      warn("Division needs no new rule: `a / b` is `a * b**-1`. Fewer rules, fewer mistakes."),
    ],
    client: [
      [
        "The old bug",
        "bug, wrong, month, twice, old, before",
        "Anything used twice was wrong. `a + a` gave 1. We need a test for that, please, a loud one.",
      ],
      [
        "Who reads it",
        "read, students, who, simple, code",
        "Second-year students. If a line needs a comment to be believed, write the comment.",
      ],
      [
        "How large it gets",
        "large, long, deep, size, slow, recursion",
        "Someone will feed it a loop of thousands of steps. Python gives up at about a thousand nested calls.",
      ],
      [
        "How you'll prove it",
        "prove, right, check, trust, test",
        "Nudge each number and see what happens. If the two answers agree, I believe you.",
      ],
    ],
    data: [
      [
        "data/cases.json",
        "Expressions with their true gradients, worked out by hand.",
        { expr: "What's computed.", grads: "The slope for each input." },
        [
          ["expr", "a", "b", "grad a", "grad b"],
          ["a*b + a", "2", "3", "4", "2"],
          ["a + a", "3", "", "2", ""],
          ["(a-b)**2", "5", "2", "6", "-6"],
        ],
      ],
    ],
    look: ["Inputs that appear twice in an expression."],
    ignore: ["Speed. Being right and readable comes first."],
    traps: [
      "`2 * v` calls `v.__rmul__`, not `__mul__`.",
      "`1 - v` isn't `v - 1`.",
      "A diamond: a feeds b and c, and both feed d.",
    ],
    examples: [
      [
        "a = 2, b = 3, a*b + a",
        "output 8, a.grad 4, b.grad 2",
        "a is blamed through both paths: 3 from the product and 1 from the sum.",
      ],
      ["(a - b)**2 with 5 and 2", "9, 6, −6", "Twice the difference, with opposite signs."],
    ],
    bad: [
      "self.grad = other.data * out.grad",
      "`=` instead of `+=`. Right for every expression where each input appears once, so simple tests pass. Weight sharing breaks it.",
    ],
    play: [
      [
        "Blame replaced",
        "grad = …",
        [
          ["a + a", "a.grad = 1", 0, 1, true],
          ["a * b", "a.grad = b", 0, 1],
        ],
        "Half of the tests pass. That's what makes it dangerous.",
      ],
      [
        "Blame added, wrong order",
        "+=, but children before all blame arrived",
        [["Diamond a→b,c→d", "a.grad = 7, should be 12", 0, 1, true]],
        "b passed its blame on before all of it had come in.",
      ],
      [
        "Added, in the right order",
        "+=, in reversed topological order",
        [
          ["Diamond", "a.grad = 12", 0, 1],
          ["Nudge check", "difference 1e-9", 0, 1],
        ],
        "Both rules together are the whole secret of autograd.",
      ],
    ],
    needs: [
      [
        "A value that remembers its parents",
        ["app", "memory", "data"],
        "parent, remember, value",
        "The graph is made as you compute.",
      ],
      [
        "A rule for each operation",
        ["app", "tool"],
        "rule, slope, operation",
        "How to share the blame.",
      ],
      ["The right order", ["check", "app"], "order, topolog", "Nobody passes blame on too early."],
      [
        "A check by nudging",
        ["check"],
        "nudge, check, numer",
        "Proof that doesn't trust the code.",
      ],
    ],
    board: [
      [
        "data:Input values",
        "memory:Values remember their parents",
        "app:A rule for each operation",
        "check:Reversed topological order",
        "check:Nudge check",
      ],
    ],
    files: {
      "main.py": `
"""Works out two gradients and trains one neuron. Press Run."""
from engine import Value, check_gradient, zero_grad

a, b = Value(2.0), Value(3.0)
out = a * b + a
out.backward()
print("a*b + a =", out.data, " grads:", a.grad, b.grad, " (should be 4 and 2)")

w, bias = Value(0.1), Value(0.0)
for step in range(60):
    zero_grad([w, bias])
    loss = sum(((w * x + bias).tanh() - y) ** 2 for x, y in ((1.0, 0.8), (-1.0, -0.8), (0.5, 0.5)))
    loss.backward()
    for v in (w, bias):
        v.data -= 0.2 * v.grad
print("loss after 60 steps:", round(loss.data, 5))
`,
      "engine.py": `
"""Numbers that remember where they came from, and can say who's to blame."""
import math


class Value:
    def __init__(self, data, parents=()):
        self.data = float(data)
        self.grad = 0.0
        self._parents = parents
        self._share = lambda: None      # passes this value's blame to its parents

    def __repr__(self):
        return f"Value({self.data:.4g}, grad={self.grad:.4g})"

    def __add__(self, other):
        # Your turn: compute, remember the parents, and say how blame is shared.
        return Value(self.data + other.data)

    def backward(self):
        self.grad = 1.0


def zero_grad(values):
    pass


def check_gradient(f, xs, h=1e-6):
    return 0.0
`,
      "data/cases.json": `
[
  {"expr": "a*b + a", "a": 2, "b": 3, "grads": [4, 2]},
  {"expr": "a + a", "a": 3, "b": 0, "grads": [2, 0]},
  {"expr": "(a-b)**2", "a": 5, "b": 2, "grads": [6, -6]}
]
`,
    },
    solution: {
      "engine.py": `
"""Numbers that remember where they came from, and can say who's to blame."""
import math


class Value:
    def __init__(self, data, parents=()):
        self.data = float(data)
        self.grad = 0.0
        self._parents = parents
        self._share = lambda: None      # passes this value's blame to its parents

    def __repr__(self):
        return f"Value({self.data:.4g}, grad={self.grad:.4g})"

    @staticmethod
    def of(x):
        return x if isinstance(x, Value) else Value(x)

    # Two real rules for two values. Everything else is made from them.
    def __add__(self, other):
        other = Value.of(other)
        out = Value(self.data + other.data, (self, other))

        def share():
            self._blame += out._blame          # += because a value may be used many times
            other._blame += out._blame

        out._share = share
        return out

    def __mul__(self, other):
        other = Value.of(other)
        out = Value(self.data * other.data, (self, other))

        def share():
            self._blame += other.data * out._blame
            other._blame += self.data * out._blame

        out._share = share
        return out

    def _through(self, data, slope):
        """The result of a function of one value, with its slope there."""
        out = Value(data, (self,))

        def share():
            self._blame += slope * out._blame

        out._share = share
        return out

    def __pow__(self, n):
        return self._through(self.data ** n, n * self.data ** (n - 1) if n else 0.0)

    def tanh(self):
        t = math.tanh(self.data)
        return self._through(t, 1 - t * t)

    def exp(self):
        e = math.exp(self.data)
        return self._through(e, e)

    def relu(self):
        return self._through(max(0.0, self.data), 1.0 if self.data > 0 else 0.0)

    def __neg__(self):
        return self * -1

    def __sub__(self, other):
        return self + -Value.of(other)

    def __truediv__(self, other):
        return self * Value.of(other) ** -1

    # A plain number on the left: 2 + v, 2 * v, 2 - v, 2 / v.
    __radd__ = __add__
    __rmul__ = __mul__

    def __rsub__(self, other):
        return Value.of(other) - self

    def __rtruediv__(self, other):
        return Value.of(other) / self

    def _order(self):
        """Every value behind this one, parents before children. No recursion, so depth is no limit."""
        order, seen, stack = [], set(), [(self, False)]
        while stack:
            value, ready = stack.pop()
            if ready:
                order.append(value)
            elif id(value) not in seen:
                seen.add(id(value))
                stack.append((value, True))
                stack.extend((parent, False) for parent in value._parents)
        return order

    def backward(self):
        order = self._order()
        for value in order:
            value._blame = 0.0                 # this pass's own blame, kept apart from grad
        self._blame = 1.0
        for value in reversed(order):
            value._share()
        for value in order:
            value.grad += value._blame


def zero_grad(values):
    for value in values:
        value.grad = 0.0


def check_gradient(f, xs, h=1e-6):
    inputs = [Value(x) for x in xs]
    f(*inputs).backward()
    worst = 0.0
    for i, value in enumerate(inputs):
        up, down = ([Value(x + (d if j == i else 0)) for j, x in enumerate(xs)] for d in (h, -h))
        slope = (f(*up).data - f(*down).data) / (2 * h)
        worst = max(worst, abs(slope - value.grad))
    return worst
`,
    },
    visible: [
      [
        "A product and a sum",
        `
a, b = Value(2.0), Value(3.0)
out = a * b + a
out.backward()
expect_close([out.data, a.grad, b.grad, out.grad], [8, 4, 2, 1])
`,
      ],
      [
        "A value used twice gets both shares",
        `
a = Value(3.0)
(a + a).backward()
expect_close(a.grad, 2.0)
b = Value(3.0); (b * b).backward()
expect_close(b.grad, 6.0)
`,
      ],
      [
        "Plain numbers work on both sides",
        `
v = Value(4.0)
expect_close([(2 * v).data, (v * 2).data, (1 - v).data, (v - 1).data, (8 / v).data, (v / 8).data, (3 + v).data, (-v).data], [8, 8, -3, 3, 2, 0.5, 7, -4])
`,
      ],
    ],
    hidden: [
      [
        "A diamond waits for all of its blame",
        `
a = Value(2.0); b = a * 3; c = a * a; d = b * c + b
d.backward()
expect_close(a.grad, 3 * 3 * 4 + 3, message="b*c + b with b = 3a and c = a*a")
`,
      ],
      [
        "Every operation agrees with a nudge",
        `
f = lambda x, y: ((x * y).tanh() + (x / y) ** 2 - (y - x).exp() + (x + 1).relu() * 0.5 + 2 / x)
check(check_gradient(f, [0.7, -1.3]) < 1e-5, "gradients should match the nudges", "< 1e-5", check_gradient(f, [0.7, -1.3]))
`,
      ],
      [
        "The check itself notices a wrong gradient",
        `
class Wrong(Value):
    pass
def bad(x):
    out = x * x
    out._share = lambda: None
    return out
check(check_gradient(bad, [3.0]) > 1, "a wrong gradient should give a large difference")
`,
      ],
      [
        "relu is flat at zero and below",
        `
for x, slope in ((-2.0, 0.0), (0.0, 0.0), (2.0, 1.0)):
    v = Value(x); v.relu().backward()
    expect_close(v.grad, slope, message=f"relu at {x}")
`,
      ],
      [
        "Two passes add up, and zero_grad clears",
        `
a = Value(3.0); out = a * a
out.backward(); out.backward()
expect_close(a.grad, 12.0)
zero_grad([a]); expect_close(a.grad, 0.0)
`,
      ],
      [
        "Five thousand steps are no problem",
        `
v = Value(1.0); total = v
for _ in range(5000): total = total + v * 0.001
total.backward()
expect_close(v.grad, 6.0, tol=1e-6)
`,
      ],
      [
        "sum() works, and a power of zero is flat",
        `
xs = [Value(1.0), Value(2.0)]
expect_close(sum(xs).data, 3.0)
v = Value(0.0); (v ** 0 + v ** 1).backward()
expect_close(v.grad, 1.0)
`,
      ],
    ],
    hints: [
      "Start with `+` and `*` only. Turn plain numbers into `Value` first, then `__radd__ = __add__` covers `2 + v`.",
      "For the order, use your own stack instead of recursion: push a value, push its parents, and add it to the list when you meet it the second time.",
      "For two passes to add up correctly, keep each pass's blame apart and add it to `grad` at the end.",
    ],
    mistakes: [
      "`=` instead of `+=` when sharing blame.",
      "Walking the graph with recursion.",
      "Sharing from `grad` itself, so a second `.backward()` counts the first pass again.",
      "`__rsub__ = __sub__`, which turns `1 - v` into `v - 1`.",
    ],
    ask: [
      ["twice, sum, blame, grad", "Each use of a value brings its own share. Add them with `+=`."],
      [
        "order, topological, diamond",
        "List parents before children, then walk backwards. A value then has all of its blame before it passes any on.",
      ],
      [
        "recursion, deep, stack",
        "Keep your own list as a stack. Python's own limit is about 1,000 nested calls.",
      ],
      [
        "rsub, left, number, plain",
        "`1 - v` calls `v.__rsub__(1)`, which should be `Value(1) - v`.",
      ],
      [
        "second pass, backward twice",
        "If you share from `grad`, the second pass includes the first. Use a separate number for each pass.",
      ],
    ],
    plan: [
      "Turn plain numbers into values, and write `+` and `*` with their sharing.",
      "Add a helper for functions of one value: power, tanh, exp, relu.",
      "Build minus and division from what exists.",
      "Order the graph with a stack, then share blame backwards.",
      "Write the nudge check and try it on an expression that uses everything.",
    ],
    changes: [
      {
        title: "Teach it to add and multiply",
        within: "__add__",
        replaces: [
          "# Your turn: compute, remember the parents, and say how blame is shared.",
          "return Value(self.data + other.data)",
        ],
        code: `
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other))

        def share():
            self.grad = out.grad
            other.grad = out.grad

        out._share = share
        return out
`,
        note: "Adds two values, remembers both parents and passes the blame to each.",
        flaw: "It replaces the blame instead of adding to it, so `a + a` gives a gradient of 1. This is the very bug the client lost a month to.",
      },
      {
        title: "Check by nudging",
        within: "check_gradient",
        replaces: ["return 0.0"],
        code: `
    inputs = [Value(x) for x in xs]
    f(*inputs).backward()
    worst = 0.0
    for i, value in enumerate(inputs):
        up, down = ([Value(x + (d if j == i else 0)) for j, x in enumerate(xs)] for d in (h, -h))
        slope = (f(*up).data - f(*down).data) / (2 * h)
        worst = max(worst, abs(slope - value.grad))
    return worst
`,
        note: "Moves each input a little both ways and compares the slope with ours.",
      },
    ],
    defend: [
      [
        "Why go backwards from the loss? You could also work out slopes going forwards.",
        [
          [
            "One backward pass gives every weight's gradient",
            "one pass",
            "single pass",
            "all weights",
            "every weight",
            "all at once",
            "every gradient",
          ],
          [
            "Forwards needs one pass for each input",
            "one pass for each",
            "each input",
            "each weight",
            "millions",
            "per weight",
            "every input",
          ],
        ],
        "A network has millions of weights and one loss. One backward pass gives every weight's gradient at once. Going forwards needs one pass for each weight, which would be millions of passes.",
      ],
      [
        "Why nudge both ways, x+h and x−h, instead of only one?",
        [
          [
            "It's far more accurate",
            "accurate",
            "error",
            "closer",
            "h squared",
            "h²",
            "precise",
            "cancel*",
          ],
          [
            "The curve's bend cancels out",
            "bend",
            "cancel*",
            "symmetric",
            "both sides",
            "curve",
            "second",
          ],
        ],
        "With one side, the curve's bend adds an error about the size of h. With both sides, that error cancels and what's left is about h squared, so it's far more accurate.",
      ],
      [
        "What would you change to make this fast enough for real training?",
        [
          [
            "Whole arrays, not single numbers",
            "array*",
            "matrix",
            "matrices",
            "tensor*",
            "numpy",
            "vector*",
          ],
          [
            "A GPU, or freeing memory after the pass",
            "gpu",
            "free",
            "memory",
            "c++",
            "compiled",
            "batch*",
          ],
        ],
        "I'd let each value hold a whole array instead of one number, so one rule handles thousands of weights and numpy or a GPU does the work. I'd also free the graph after each pass, because it keeps everything in memory.",
      ],
    ],
  }),
];
