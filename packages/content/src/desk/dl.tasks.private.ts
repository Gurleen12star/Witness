import { formula, p, pyTask, type Built } from "./kit.js";

/** Server only: the tasks of this course, with their hidden checks and solutions. */

const m = (n: number) => `ai-dl-${n}`;
const NO_FRAMEWORK =
  "check(not ({'torch', 'tensorflow', 'keras', 'sklearn', 'jax'} & imports), 'Use NumPy only')";

export const dlBuilt: Built[] = [
  pyTask({
    id: "ai-dl-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Activation functions",
    statement: [
      p(
        'Write `relu(z)`, `tanh(z)` and `neuron(x, w, b, activation)` where `activation` is `"relu"`, `"sigmoid"` or `"tanh"`. Each works on numbers and NumPy arrays; an unknown activation raises `ValueError`.',
      ),
    ],
    examples: [{ input: 'neuron([0.5, -1, 2], [0.8, 0.2, -0.5], 0.1, "relu")', output: "0.0" }],
    starter: `
import numpy as np


def relu(z):
    pass


def tanh(z):
    pass


def neuron(x, w, b, activation):
    pass
`,
    visible: [
      ["ReLU zeroes negatives", "expect_close(relu(np.array([-2.0, 0.0, 3.0])), [0.0, 0.0, 3.0])"],
      [
        "A neuron with ReLU",
        'expect_close(neuron([0.5, -1, 2], [0.8, 0.2, -0.5], 0.1, "relu"), 0.0)',
      ],
    ],
    hidden: [
      ["tanh matches NumPy", "z = np.linspace(-3, 3, 13); expect_close(tanh(z), np.tanh(z))"],
      [
        "A sigmoid neuron",
        'expect_close(neuron([1.0, 1.0], [1.0, 1.0], 0.0, "sigmoid"), 1 / (1 + np.exp(-2.0)))',
      ],
      ["A tanh neuron", 'expect_close(neuron([2.0], [0.5], -1.0, "tanh"), 0.0)'],
      [
        "Unknown activation raises ValueError",
        `
try:
    neuron([1.0], [1.0], 0.0, "swish")
except ValueError:
    pass
else:
    check(False, 'an unknown activation should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      ["ReLU keeps shape", "expect_equal(shape_of(relu(np.zeros((2, 3)))), (2, 3))"],
    ],
    hints: [
      "np.maximum(0, z) is ReLU for numbers and arrays alike.",
      "The neuron first computes z = np.dot(w, x) + b.",
      "Pick the activation with an if/elif chain and raise ValueError in the else.",
    ],
    solution: `
import numpy as np


def relu(z):
    return np.maximum(0.0, np.asarray(z, dtype=float))


def tanh(z):
    return np.tanh(np.asarray(z, dtype=float))


def _sigmoid(z):
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1 / (1 + e), e / (1 + e))


def neuron(x, w, b, activation):
    z = float(np.dot(np.asarray(w, dtype=float), np.asarray(x, dtype=float)) + b)
    if activation == "relu":
        return float(relu(z))
    if activation == "sigmoid":
        return float(_sigmoid(np.asarray(z)))
    if activation == "tanh":
        return float(np.tanh(z))
    raise ValueError(f"unknown activation: {activation}")
`,
    mistakes: [
      "Using max(0, z), which fails on arrays.",
      "Applying the activation before adding the bias.",
    ],
    tags: ["neurons", "activations"],
  }),
  pyTask({
    id: "ai-dl-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Train a perceptron",
    statement: [
      p(
        "Write `perceptron(X, y, epochs, lr)`: start from zero weights and bias, and for each epoch go through the rows in order; predict 1 when w·x + b > 0, else 0, and update w ← w + lr (y − ŷ) x, b ← b + lr (y − ŷ). Return `(w, b)`.",
      ),
      p(
        "Then write `separable(X, y)` that returns True if a perceptron trained for 100 epochs with lr = 0.1 classifies every row correctly.",
      ),
    ],
    examples: [{ input: "separable(corners, AND)", output: "True; for XOR, False" }],
    starter: `
import numpy as np


def perceptron(X, y, epochs, lr):
    pass


def separable(X, y):
    pass
`,
    visible: [
      [
        "Learns AND",
        "X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); w, b = perceptron(X, np.array([0, 0, 0, 1]), 20, 0.1); expect_equal([int(np.dot(w, x) + b > 0) for x in X], [0, 0, 0, 1])",
      ],
      [
        "Can't learn XOR",
        "X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); check(separable(X, np.array([0, 1, 1, 0])) is False, got=separable(X, np.array([0, 1, 1, 0])))",
      ],
    ],
    hidden: [
      [
        "Learns OR",
        "X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); check(separable(X, np.array([0, 1, 1, 1])) is True)",
      ],
      [
        "Follows the exact update rule",
        "w, b = perceptron(np.array([[1.0, 0.0]]), np.array([1]), 1, 0.5); expect_close(np.append(w, b), [0.5, 0.0, 0.5])",
      ],
      [
        "No mistakes, no change",
        "w, b = perceptron(np.array([[1.0, 1.0]]), np.array([0]), 5, 1.0); expect_close(np.append(w, b), [0.0, 0.0, 0.0])",
      ],
      [
        "Separates two clouds",
        "rng = np.random.default_rng(0); X = np.vstack([rng.normal(-3, 0.5, (30, 2)), rng.normal(3, 0.5, (30, 2))]); y = np.array([0] * 30 + [1] * 30); check(separable(X, y))",
      ],
      ["Uses NumPy only", NO_FRAMEWORK],
    ],
    hints: [
      "Two loops: epochs outside, rows inside, in order.",
      "The prediction is int(np.dot(w, x) + b > 0); the update only changes anything when it's wrong.",
      "separable trains with 100 epochs and lr 0.1, then checks every prediction equals y.",
    ],
    solution: `
import numpy as np


def perceptron(X, y, epochs, lr):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    w = np.zeros(X.shape[1])
    b = 0.0
    for _ in range(epochs):
        for xi, yi in zip(X, y):
            pred = int(np.dot(w, xi) + b > 0)
            w += lr * (yi - pred) * xi
            b += lr * (yi - pred)
    return w, b


def separable(X, y):
    X = np.asarray(X, dtype=float)
    w, b = perceptron(X, y, 100, 0.1)
    preds = (X @ w + b > 0).astype(int)
    return bool(np.all(preds == np.asarray(y)))
`,
    mistakes: [
      "Using >= 0 for the prediction, which changes how ties update.",
      "Updating even when the prediction is right (it's zero then, but forgetting the sign flips everything).",
    ],
    tags: ["perceptron", "linear separability"],
  }),
  pyTask({
    id: "ai-dl-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Solve XOR with a hidden layer",
    statement: [
      p(
        "One neuron can't do XOR; two layers can. Write `xor_network()` returning `(W1, b1, W2, b2)` for a network with 2 inputs, 2 hidden ReLU units and 1 output with a step: output 1 when the final score is above 0. Find the weights yourself; no training needed.",
      ),
      p("Also write `forward(X, W1, b1, W2, b2)` returning the 0/1 outputs for a batch."),
    ],
    examples: [{ input: "forward(corners, *xor_network())", output: "[0, 1, 1, 0]" }],
    starter: `
import numpy as np


def xor_network():
    # W1: shape (2, 2), b1: (2,), W2: (2,), b2: a number
    pass


def forward(X, W1, b1, W2, b2):
    pass
`,
    visible: [
      [
        "Computes XOR",
        "X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); expect_equal(list(np.asarray(forward(X, *xor_network()))), [0, 1, 1, 0])",
      ],
    ],
    hidden: [
      [
        "Shapes are right",
        "W1, b1, W2, b2 = xor_network(); expect_equal([shape_of(W1), shape_of(b1), shape_of(W2)], [(2, 2), (2,), (2,)])",
      ],
      [
        "The hidden layer uses ReLU",
        "check('maximum' in source or 'relu' in source.lower() or '> 0' in source, 'Apply ReLU to the hidden layer')",
      ],
      [
        "forward works for any weights",
        "out = forward(np.array([[1.0, 2.0]]), np.eye(2), np.zeros(2), np.array([1.0, -1.0]), 0.5); expect_equal(list(np.asarray(out)), [0])",
      ],
      [
        "Outputs are ints 0 or 1",
        "X = np.array([[0, 0], [1, 1]]); out = np.asarray(forward(X, *xor_network())); check(out.dtype.kind in 'iu' and set(out.tolist()) <= {0, 1}, got=shown(out))",
      ],
      ["Uses NumPy only", NO_FRAMEWORK],
    ],
    hints: [
      "Let one hidden unit fire for x1 + x2 (the sum), and the other only when both are on (x1 + x2 - 1).",
      "With h1 = relu(x1 + x2) and h2 = relu(x1 + x2 - 1), XOR is h1 - 2·h2: it's 0, 1, 1, 0.",
      "Then a threshold: output 1 when h1 - 2·h2 - 0.5 > 0. So W2 = [1, -2], b2 = -0.5.",
    ],
    solution: `
import numpy as np


def xor_network():
    W1 = np.array([[1.0, 1.0], [1.0, 1.0]])
    b1 = np.array([0.0, -1.0])
    W2 = np.array([1.0, -2.0])
    b2 = -0.5
    return W1, b1, W2, b2


def forward(X, W1, b1, W2, b2):
    H = np.maximum(0.0, np.asarray(X, dtype=float) @ W1 + b1)
    return (H @ W2 + b2 > 0).astype(int)
`,
    mistakes: [
      "Forgetting the activation, which makes two layers collapse into one linear map.",
      "Mixing up the shape of W1 so inputs multiply the wrong way.",
    ],
    tags: ["multi-layer networks", "xor"],
  }),
  pyTask({
    id: "ai-dl-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "A stable softmax",
    statement: [
      p(
        "Write `softmax(Z)` for a 2-D array of scores (one row per example): return probabilities along each row that add up to 1. Subtract each row's maximum first so huge scores never overflow.",
      ),
      formula("softmax(z)ⱼ = e^(zⱼ − max z) / Σₖ e^(zₖ − max z)"),
    ],
    examples: [{ input: "softmax([[1, 2, 3]])", output: "[[0.0900, 0.2447, 0.6652]]" }],
    starter: `
import numpy as np


def softmax(Z):
    pass
`,
    visible: [
      [
        "A known row",
        "expect_close(softmax(np.array([[1.0, 2.0, 3.0]])), [[0.09003057, 0.24472847, 0.66524096]])",
      ],
      [
        "Huge scores don't overflow",
        "P = softmax(np.array([[1000.0, 1000.0]])); expect_close(P, [[0.5, 0.5]])",
      ],
    ],
    hidden: [
      [
        "Each row adds to 1",
        "P = softmax(np.random.default_rng(0).normal(size=(6, 10)) * 30); expect_close(P.sum(axis=1), np.ones(6))",
      ],
      [
        "Rows are independent",
        "P = softmax(np.array([[0.0, 0.0], [10.0, 0.0]])); expect_close(P[0], [0.5, 0.5])",
      ],
      [
        "Order is kept",
        "P = softmax(np.array([[3.0, 1.0, 2.0]])); expect_equal(list(np.argsort(P[0])), [1, 2, 0])",
      ],
      [
        "Very negative scores are fine",
        "P = softmax(np.array([[-1000.0, 0.0]])); check(np.all(np.isfinite(P)), got=shown(P))",
      ],
    ],
    hints: [
      "Z.max(axis=1, keepdims=True) keeps a (n, 1) column that broadcasts back over each row.",
      "Exponentiate the shifted scores, then divide by their row sums (also with keepdims=True).",
      "Forgetting keepdims gives shape (n,), which broadcasts across columns instead of rows.",
    ],
    solution: `
import numpy as np


def softmax(Z):
    Z = np.asarray(Z, dtype=float)
    E = np.exp(Z - Z.max(axis=1, keepdims=True))
    return E / E.sum(axis=1, keepdims=True)
`,
    mistakes: [
      "Skipping the max subtraction, so exp overflows.",
      "Normalising over the whole array instead of each row.",
      "Missing keepdims, so shapes broadcast the wrong way.",
    ],
    tags: ["softmax", "numerical stability"],
  }),
  pyTask({
    id: "ai-dl-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Forward pass and cross-entropy",
    statement: [
      p(
        "Write `forward(X, W1, b1, W2, b2)` for a two-layer network (ReLU hidden layer, softmax output) returning the probabilities P, and `cross_entropy(P, y)`: the mean of −log P[i, yᵢ], with probabilities clipped below at 1e-12.",
      ),
    ],
    examples: [{ input: "cross_entropy([[0.7, 0.3], [0.2, 0.8]], [0, 1])", output: "0.2899" }],
    starter: `
import numpy as np


def forward(X, W1, b1, W2, b2):
    pass


def cross_entropy(P, y):
    pass
`,
    visible: [
      [
        "Cross-entropy of two predictions",
        "expect_close(cross_entropy(np.array([[0.7, 0.3], [0.2, 0.8]]), np.array([0, 1])), 0.289909848)",
      ],
      [
        "Probabilities have the right shape and add to 1",
        "rng = np.random.default_rng(0); P = forward(rng.normal(size=(5, 4)), rng.normal(size=(4, 8)), np.zeros(8), rng.normal(size=(8, 3)), np.zeros(3)); expect_equal(shape_of(P), (5, 3)); expect_close(np.asarray(P).sum(axis=1), np.ones(5))",
      ],
    ],
    hidden: [
      [
        "The hidden layer is ReLU",
        "P = forward(np.array([[1.0]]), np.array([[-1.0]]), np.array([0.0]), np.array([[5.0, 0.0]]), np.zeros(2)); expect_close(P, [[0.5, 0.5]])",
      ],
      [
        "Matches a step-by-step computation",
        `
rng = np.random.default_rng(1)
X, W1, b1, W2, b2 = rng.normal(size=(4, 3)), rng.normal(size=(3, 5)), rng.normal(size=5), rng.normal(size=(5, 2)), rng.normal(size=2)
Z = np.maximum(0, X @ W1 + b1) @ W2 + b2
E = np.exp(Z - Z.max(axis=1, keepdims=True))
expect_close(forward(X, W1, b1, W2, b2), E / E.sum(axis=1, keepdims=True))
`,
      ],
      [
        "A zero probability gives a finite loss",
        "v = cross_entropy(np.array([[0.0, 1.0]]), np.array([0])); check(np.isfinite(v) and v > 20, got=v)",
      ],
      [
        "Perfect predictions cost almost nothing",
        "expect_close(cross_entropy(np.eye(3), np.array([0, 1, 2])), 0.0, tol=1e-9)",
      ],
      ["Uses NumPy only", NO_FRAMEWORK],
    ],
    hints: [
      "H = np.maximum(0, X @ W1 + b1); Z = H @ W2 + b2; then a stable softmax over each row.",
      "P[np.arange(n), y] picks each row's probability for its true class.",
      "Clip with np.maximum(..., 1e-12) before the log, then take the negative mean.",
    ],
    solution: `
import numpy as np


def forward(X, W1, b1, W2, b2):
    H = np.maximum(0.0, np.asarray(X, dtype=float) @ W1 + b1)
    Z = H @ W2 + b2
    E = np.exp(Z - Z.max(axis=1, keepdims=True))
    return E / E.sum(axis=1, keepdims=True)


def cross_entropy(P, y):
    P = np.asarray(P, dtype=float)
    y = np.asarray(y)
    picked = np.maximum(P[np.arange(len(y)), y], 1e-12)
    return float(-np.log(picked).mean())
`,
    mistakes: [
      "Applying ReLU to the output scores too.",
      "Averaging log probabilities of every class instead of the true one.",
      "log(0) giving infinity.",
    ],
    tags: ["forward pass", "cross-entropy"],
  }),
  pyTask({
    id: "ai-dl-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Initialise a network properly",
    statement: [
      p(
        "Bad starting weights stall training: too big and activations explode, too small and they vanish. Write `he_init(sizes, seed)` taking layer sizes like `[784, 128, 10]` and returning a list of `(W, b)` pairs: W drawn from a normal distribution with mean 0 and standard deviation √(2 / fan_in) using `np.random.default_rng(seed).normal`, and b all zeros.",
      ),
      p(
        "Then write `activation_scale(sizes, seed, n)`: push `n` standard-normal inputs (from the same generator, after initialising) through the ReLU layers (every layer but the last) and return the standard deviation of each hidden layer's activations as a list.",
      ),
    ],
    examples: [
      { input: "[W.shape for W, b in he_init([4, 3, 2], 0)]", output: "[(4, 3), (3, 2)]" },
    ],
    starter: `
import numpy as np


def he_init(sizes, seed):
    pass


def activation_scale(sizes, seed, n):
    pass
`,
    visible: [
      [
        "Shapes follow the layer sizes",
        "expect_equal([shape_of(W) for W, b in he_init([4, 3, 2], 0)], [(4, 3), (3, 2)])",
      ],
      ["Biases start at zero", "expect_close(he_init([5, 2], 0)[0][1], [0.0, 0.0])"],
    ],
    hidden: [
      [
        "Weights have the He spread",
        "W = he_init([1000, 500], 1)[0][0]; expect_close(float(W.std()), np.sqrt(2 / 1000), tol=0.03)",
      ],
      [
        "Same seed, same weights",
        "expect_close(he_init([6, 4], 9)[0][0], he_init([6, 4], 9)[0][0])",
      ],
      [
        "Follows the generator exactly",
        "rng = np.random.default_rng(3); expect_close(he_init([2, 2], 3)[0][0], rng.normal(0, 1.0, size=(2, 2)))",
      ],
      [
        "Activations keep a steady scale through deep layers",
        "s = activation_scale([256] * 12 + [10], 0, 2000); check(0.3 < s[-1] < 3.0, f'The last hidden layer has std {s[-1]:.3f}: it exploded or vanished', got=round(s[-1], 3))",
      ],
      ["One scale per hidden layer", "expect_equal(len(activation_scale([8, 8, 8, 2], 0, 50)), 2)"],
    ],
    hints: [
      "Use one generator for everything, made once from the seed.",
      "For each consecutive pair (fan_in, fan_out): rng.normal(0, np.sqrt(2 / fan_in), size=(fan_in, fan_out)).",
      "For activation_scale: initialise, then X = rng.normal(size=(n, sizes[0])); for each (W, b) except the last, X = relu(X @ W + b) and record X.std().",
    ],
    solution: `
import numpy as np


def he_init(sizes, seed, rng=None):
    rng = rng if rng is not None else np.random.default_rng(seed)
    layers = []
    for fan_in, fan_out in zip(sizes[:-1], sizes[1:]):
        W = rng.normal(0.0, np.sqrt(2.0 / fan_in), size=(fan_in, fan_out))
        layers.append((W, np.zeros(fan_out)))
    return layers


def activation_scale(sizes, seed, n):
    rng = np.random.default_rng(seed)
    layers = he_init(sizes, seed, rng)
    X = rng.normal(size=(n, sizes[0]))
    scales = []
    for W, b in layers[:-1]:
        X = np.maximum(0.0, X @ W + b)
        scales.append(float(X.std()))
    return scales
`,
    mistakes: [
      "Dividing by fan_out instead of fan_in.",
      "Using a new generator per layer, so all layers share the same weights.",
      "Applying ReLU to the output layer.",
    ],
    tags: ["initialisation", "training stability"],
  }),
  pyTask({
    id: "ai-dl-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Numerical gradients",
    statement: [
      p(
        "Write `numeric_grad(f, w, eps=1e-5)` returning the gradient of a function `f` (which takes a NumPy array and returns a number) at `w`, by central differences for each entry. `w` may have any shape; the result has the same shape, and `w` must be unchanged afterwards.",
      ),
      formula("∂f/∂wᵢ ≈ ( f(w + εeᵢ) − f(w − εeᵢ) ) / 2ε"),
    ],
    examples: [
      {
        input: "numeric_grad(lambda w: (w ** 2).sum(), np.array([1.0, -2.0]))",
        output: "[2.0, -4.0]",
      },
    ],
    starter: `
import numpy as np


def numeric_grad(f, w, eps=1e-5):
    pass
`,
    visible: [
      [
        "The gradient of a sum of squares",
        "expect_close(numeric_grad(lambda w: float((w ** 2).sum()), np.array([1.0, -2.0])), [2.0, -4.0], tol=1e-6)",
      ],
    ],
    hidden: [
      [
        "Works for matrices",
        "W = np.arange(6.0).reshape(2, 3); expect_close(numeric_grad(lambda m: float((m ** 3).sum()), W), 3 * W ** 2, tol=1e-4)",
      ],
      [
        "Leaves w unchanged",
        "w = np.array([0.5, 1.5]); numeric_grad(lambda v: float(v.sum()), w); expect_close(w, [0.5, 1.5])",
      ],
      [
        "Same shape as w",
        "expect_equal(shape_of(numeric_grad(lambda v: float(v.sum()), np.zeros((3, 2)))), (3, 2))",
      ],
      [
        "A non-linear function",
        "expect_close(numeric_grad(lambda v: float(np.sin(v).sum()), np.array([0.3, 1.1])), np.cos([0.3, 1.1]), tol=1e-6)",
      ],
    ],
    hints: [
      "Make a float copy of w to nudge, so the caller's array never changes.",
      "Loop over every position with np.ndindex(w.shape).",
      "At each position: add eps, evaluate, subtract 2·eps, evaluate, put it back; the gradient is the difference over 2·eps.",
    ],
    solution: `
import numpy as np


def numeric_grad(f, w, eps=1e-5):
    x = np.array(w, dtype=float, copy=True)
    grad = np.zeros_like(x)
    for idx in np.ndindex(x.shape):
        old = x[idx]
        x[idx] = old + eps
        up = f(x)
        x[idx] = old - eps
        down = f(x)
        x[idx] = old
        grad[idx] = (up - down) / (2 * eps)
    return grad
`,
    mistakes: [
      "Nudging the caller's array and forgetting to restore it.",
      "One-sided differences, which are much less accurate.",
      "Only handling 1-D arrays.",
    ],
    tags: ["gradient checking", "backpropagation"],
  }),
  pyTask({
    id: "ai-dl-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Backprop through a two-layer network",
    statement: [
      p(
        "Write `gradients(X, y, W1, b1, W2, b2)` for a ReLU hidden layer and softmax with cross-entropy output. Return `(loss, dW1, db1, dW2, db2)`: the mean cross-entropy and the exact gradient of each parameter. It's checked against numerical gradients.",
      ),
      formula("dZ₂ = (P − Y)/n   dW₂ = Hᵀ dZ₂   dH = dZ₂ W₂ᵀ   dZ₁ = dH ⊙ [Z₁ > 0]   dW₁ = Xᵀ dZ₁"),
    ],
    examples: [
      {
        input: "gradients(X, y, W1, b1, W2, b2)",
        output: "(loss, dW1, db1, dW2, db2), shapes like the parameters",
      },
    ],
    starter: `
import numpy as np


def gradients(X, y, W1, b1, W2, b2):
    pass
`,
    visible: [
      [
        "Gradients have the parameters' shapes",
        `
rng = np.random.default_rng(0)
X, y = rng.normal(size=(6, 3)), np.array([0, 1, 2, 0, 1, 2])
W1, b1, W2, b2 = rng.normal(size=(3, 4)), np.zeros(4), rng.normal(size=(4, 3)), np.zeros(3)
out = gradients(X, y, W1, b1, W2, b2)
expect_equal([shape_of(g) for g in out[1:]], [(3, 4), (4,), (4, 3), (3,)])
`,
      ],
    ],
    hidden: [
      [
        "dW2 matches numerical gradients",
        `
rng = np.random.default_rng(1)
X, y = rng.normal(size=(5, 3)), np.array([0, 2, 1, 1, 0])
W1, b1, W2, b2 = rng.normal(size=(3, 4)), rng.normal(size=4) * 0.1, rng.normal(size=(4, 3)), rng.normal(size=3) * 0.1
def L(W):
    return gradients(X, y, W1, b1, W, b2)[0]
num = np.zeros_like(W2)
for idx in np.ndindex(W2.shape):
    e = np.zeros_like(W2); e[idx] = 1e-6
    num[idx] = (L(W2 + e) - L(W2 - e)) / 2e-6
expect_close(gradients(X, y, W1, b1, W2, b2)[3], num, tol=1e-5)
`,
      ],
      [
        "dW1 and db1 match numerical gradients",
        `
rng = np.random.default_rng(2)
X, y = rng.normal(size=(7, 2)), np.array([0, 1, 1, 0, 1, 0, 0])
W1, b1, W2, b2 = rng.normal(size=(2, 5)), rng.normal(size=5) * 0.1, rng.normal(size=(5, 2)), rng.normal(size=2) * 0.1
def L1(W): return gradients(X, y, W, b1, W2, b2)[0]
def Lb(b): return gradients(X, y, W1, b, W2, b2)[0]
def num(f, p):
    g = np.zeros_like(p)
    for idx in np.ndindex(p.shape):
        e = np.zeros_like(p); e[idx] = 1e-6
        g[idx] = (f(p + e) - f(p - e)) / 2e-6
    return g
out = gradients(X, y, W1, b1, W2, b2)
expect_close(out[1], num(L1, W1), tol=1e-5)
expect_close(out[2], num(Lb, b1), tol=1e-5)
`,
      ],
      [
        "The loss is the mean cross-entropy",
        `
X = np.zeros((2, 1)); y = np.array([0, 1])
loss = gradients(X, y, np.zeros((1, 2)), np.zeros(2), np.zeros((2, 2)), np.zeros(2))[0]
expect_close(loss, np.log(2))
`,
      ],
      ["Uses NumPy only", NO_FRAMEWORK],
    ],
    hints: [
      "Do the forward pass and keep Z1, H, Z2 and P. Make Y one-hot: Y = np.eye(k)[y].",
      "Go backwards exactly as the formula line says; each gradient has its parameter's shape.",
      "Bias gradients sum their layer's dZ down the rows: db2 = dZ2.sum(axis=0).",
    ],
    solution: `
import numpy as np


def gradients(X, y, W1, b1, W2, b2):
    X = np.asarray(X, dtype=float)
    n = len(y)
    Z1 = X @ W1 + b1
    H = np.maximum(0.0, Z1)
    Z2 = H @ W2 + b2
    E = np.exp(Z2 - Z2.max(axis=1, keepdims=True))
    P = E / E.sum(axis=1, keepdims=True)
    loss = float(-np.log(np.maximum(P[np.arange(n), y], 1e-12)).mean())
    Y = np.eye(W2.shape[1])[y]
    dZ2 = (P - Y) / n
    dW2 = H.T @ dZ2
    db2 = dZ2.sum(axis=0)
    dH = dZ2 @ W2.T
    dZ1 = dH * (Z1 > 0)
    dW1 = X.T @ dZ1
    db1 = dZ1.sum(axis=0)
    return loss, dW1, db1, dW2, db2
`,
    mistakes: [
      "Forgetting to divide dZ2 by n, so gradients are n times too big.",
      "Masking with H > 0 after the fact (equivalent) but then using Z2 instead of Z1.",
      "Transposes in the wrong place: dW1 = dZ1 @ X.",
    ],
    tags: ["backpropagation", "chain rule"],
  }),
  pyTask({
    id: "ai-dl-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Train a network on a spiral",
    statement: [
      p(
        "Put it all together. Write `train(X, y, hidden, lr, epochs, seed)` that builds a two-layer ReLU network (He initialisation from `np.random.default_rng(seed)`, zero biases), trains it with full-batch gradient descent on cross-entropy, and returns `(W1, b1, W2, b2, losses)`. Then `predict(X, W1, b1, W2, b2)` returns the class with the highest score.",
      ),
      p(
        "The data is a three-armed spiral that no straight line can split. On held-out points from the same spiral, your network must beat 85% accuracy.",
      ),
    ],
    examples: [{ input: "train(X, y, 64, 1.0, 2000, 0)", output: "losses falling from about 1.1" }],
    starter: `
import numpy as np


def train(X, y, hidden, lr, epochs, seed):
    pass


def predict(X, W1, b1, W2, b2):
    pass
`,
    visible: [
      [
        "The loss falls a lot",
        `
rng = np.random.default_rng(0)
X = rng.normal(size=(60, 2)); y = (X[:, 0] * X[:, 1] > 0).astype(int)
*_, losses = train(X, y, 16, 0.5, 300, 0)
check(losses[-1] < 0.6 * losses[0], f'loss went from {losses[0]:.3f} to {losses[-1]:.3f}')
`,
      ],
    ],
    hidden: [
      [
        "Over 85% on held-out spiral points",
        `
def spiral(n, seed):
    r = np.random.default_rng(seed)
    X, y = [], []
    for c in range(3):
        t = np.linspace(0.0, 1.0, n)
        angle = c * 4.0 + t * 4.0 + r.normal(scale=0.2, size=n)
        X.append(np.c_[t * np.sin(angle), t * np.cos(angle)]); y += [c] * n
    return np.vstack(X), np.array(y)
Xtr, ytr = spiral(150, 1); Xte, yte = spiral(150, 2)
W1, b1, W2, b2, losses = train(Xtr, ytr, 100, 1.0, 3000, 0)
acc = float((np.asarray(predict(Xte, W1, b1, W2, b2)) == yte).mean())
check(acc > 0.85, f'Held-out accuracy {acc:.3f} is not above 0.85', expected='> 0.85', got=round(acc, 3))
`,
      ],
      [
        "One loss per epoch, starting near log(classes)",
        "X = np.random.default_rng(1).normal(size=(30, 2)); y = np.arange(30) % 3; *_, L = train(X, y, 8, 0.1, 25, 0); expect_equal(len(L), 25); check(0.5 < L[0] < 3.0, got=L[0])",
      ],
      [
        "Same seed, same network",
        "X = np.random.default_rng(2).normal(size=(20, 2)); y = np.arange(20) % 2; a = train(X, y, 6, 0.1, 10, 4); b = train(X, y, 6, 0.1, 10, 4); expect_close(a[0], b[0])",
      ],
      [
        "Predictions are class numbers",
        "X = np.zeros((4, 2)); y = np.array([0, 1, 2, 0]); W1, b1, W2, b2, _ = train(X, y, 4, 0.1, 2, 0); p = np.asarray(predict(X, W1, b1, W2, b2)); check(p.dtype.kind in 'iu' and set(p.tolist()) <= {0, 1, 2}, got=shown(p))",
      ],
      ["Uses NumPy only", NO_FRAMEWORK],
    ],
    hints: [
      "Reuse your pieces: He init for W1 (2 → hidden) and W2 (hidden → classes), the forward pass, and backprop from the medium task.",
      "Each epoch: forward, record the loss, backward, then subtract lr times each gradient.",
      "The number of classes is y.max() + 1. predict is np.argmax of the output scores along axis 1.",
    ],
    solution: `
import numpy as np


def _grads(X, y, W1, b1, W2, b2):
    n = len(y)
    Z1 = X @ W1 + b1
    H = np.maximum(0.0, Z1)
    Z2 = H @ W2 + b2
    E = np.exp(Z2 - Z2.max(axis=1, keepdims=True))
    P = E / E.sum(axis=1, keepdims=True)
    loss = float(-np.log(np.maximum(P[np.arange(n), y], 1e-12)).mean())
    dZ2 = (P - np.eye(W2.shape[1])[y]) / n
    dH = dZ2 @ W2.T
    dZ1 = dH * (Z1 > 0)
    return loss, X.T @ dZ1, dZ1.sum(axis=0), H.T @ dZ2, dZ2.sum(axis=0)


def train(X, y, hidden, lr, epochs, seed):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    rng = np.random.default_rng(seed)
    k = int(y.max()) + 1
    W1 = rng.normal(0.0, np.sqrt(2.0 / X.shape[1]), size=(X.shape[1], hidden))
    b1 = np.zeros(hidden)
    W2 = rng.normal(0.0, np.sqrt(2.0 / hidden), size=(hidden, k))
    b2 = np.zeros(k)
    losses = []
    for _ in range(epochs):
        loss, dW1, db1, dW2, db2 = _grads(X, y, W1, b1, W2, b2)
        losses.append(loss)
        W1 -= lr * dW1
        b1 -= lr * db1
        W2 -= lr * dW2
        b2 -= lr * db2
    return W1, b1, W2, b2, losses


def predict(X, W1, b1, W2, b2):
    H = np.maximum(0.0, np.asarray(X, dtype=float) @ W1 + b1)
    return np.argmax(H @ W2 + b2, axis=1)
`,
    mistakes: [
      "Initialising every weight to zero, so all hidden units stay identical.",
      "A learning rate so high the loss explodes to NaN.",
      "Using too few hidden units for a spiral.",
    ],
    tags: ["training", "backpropagation", "neural networks"],
  }),
];
