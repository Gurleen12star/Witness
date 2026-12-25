import { formula, p, pyTask, type Built } from "./kit.js";

/** Server only: the tasks of this course, with their hidden checks and solutions. */

const m = (n: number) => `ai-ml-${n}`;
const NO_SKLEARN = "check('sklearn' not in imports, 'Write it yourself, without scikit-learn')";

export const mlBuilt: Built[] = [
  pyTask({
    id: "ai-ml-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "A reproducible train/test split",
    statement: [
      p(
        "Write `split(X, y, test_ratio, seed)` returning `X_train, X_test, y_train, y_test` as NumPy arrays. Shuffle the row positions with `np.random.default_rng(seed).permutation(n)`; the first `round(n × test_ratio)` shuffled positions go to the test set, the rest to training. Rows stay paired with their labels.",
      ),
    ],
    examples: [
      { input: "split(X, y, 0.25, 0) with 8 rows", output: "6 training rows and 2 test rows" },
    ],
    starter: `
import numpy as np


def split(X, y, test_ratio, seed):
    pass
`,
    visible: [
      [
        "Sizes are right",
        "X = np.arange(20).reshape(10, 2); y = np.arange(10); a, b, c, d = split(X, y, 0.3, 0); expect_equal([len(a), len(b), len(c), len(d)], [7, 3, 7, 3])",
      ],
      ["Without scikit-learn", NO_SKLEARN],
    ],
    hidden: [
      [
        "Rows stay with their labels",
        "X = np.arange(10).reshape(10, 1) * 10; y = np.arange(10); a, b, c, d = split(X, y, 0.4, 3); expect_close(a[:, 0], c * 10); expect_close(b[:, 0], d * 10)",
      ],
      [
        "Same seed, same split",
        "X = np.arange(30).reshape(15, 2); y = np.arange(15); r1 = split(X, y, 0.2, 7); r2 = split(X, y, 0.2, 7); expect_close(r1[1], r2[1])",
      ],
      [
        "Every row is used exactly once",
        "X = np.arange(12).reshape(12, 1); y = np.arange(12); a, b, c, d = split(X, y, 0.25, 1); expect_equal(sorted(np.concatenate([c, d]).tolist()), list(range(12)))",
      ],
      [
        "Follows the permutation exactly",
        "X = np.arange(10).reshape(10, 1); y = np.arange(10); a, b, c, d = split(X, y, 0.3, 5); expect_close(d, np.random.default_rng(5).permutation(10)[:3])",
      ],
      [
        "Works with lists too",
        "a, b, c, d = split([[1], [2], [3], [4]], [0, 1, 0, 1], 0.5, 0); check(isinstance(a, np.ndarray) and len(b) == 2)",
      ],
    ],
    hints: [
      "Convert X and y with np.asarray so lists work too.",
      "order = rng.permutation(n) is a shuffled list of row positions; the test count is round(n * test_ratio).",
      "X[order[:k]] picks the test rows; use the same positions for y so pairs stay together.",
    ],
    solution: `
import numpy as np


def split(X, y, test_ratio, seed):
    X = np.asarray(X)
    y = np.asarray(y)
    n = len(X)
    order = np.random.default_rng(seed).permutation(n)
    k = round(n * test_ratio)
    test, train = order[:k], order[k:]
    return X[train], X[test], y[train], y[test]
`,
    mistakes: [
      "Shuffling X and y with separate permutations, breaking the pairs.",
      "Taking the last rows as the test set without shuffling.",
      "Using int() instead of round(), so the test set is one row short.",
    ],
    tags: ["evaluation", "data splitting"],
  }),
  pyTask({
    id: "ai-ml-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Regression metrics",
    statement: [
      p(
        "Write `mse(y, y_hat)`, `mae(y, y_hat)` and `r2(y, y_hat)`. For R², if every true value is the same (no variance), return 1.0 when the predictions are perfect and 0.0 otherwise.",
      ),
      formula("R² = 1 − Σ(y − ŷ)² / Σ(y − ȳ)²"),
    ],
    examples: [{ input: "r2([1, 2, 3], [1, 2, 3])", output: "1.0" }],
    starter: `
import numpy as np


def mse(y, y_hat):
    pass


def mae(y, y_hat):
    pass


def r2(y, y_hat):
    pass
`,
    visible: [
      [
        "MSE and MAE of a small example",
        "expect_close([mse([3, 5], [4, 7]), mae([3, 5], [4, 7])], [2.5, 1.5])",
      ],
      ["Perfect predictions give R² of 1", "expect_close(r2([1, 2, 3], [1, 2, 3]), 1.0)"],
    ],
    hidden: [
      ["Predicting the mean gives R² of 0", "expect_close(r2([1, 2, 3, 4], [2.5] * 4), 0.0)"],
      [
        "Worse than the mean is negative",
        "check(r2([1, 2, 3], [3, 2, 1]) < 0, got=r2([1, 2, 3], [3, 2, 1]))",
      ],
      ["Constant truth, perfect prediction", "expect_close(r2([5, 5], [5, 5]), 1.0)"],
      ["Constant truth, imperfect prediction", "expect_close(r2([5, 5], [4, 6]), 0.0)"],
      [
        "Matches the definition on random data",
        "rng = np.random.default_rng(0); y = rng.normal(size=50); p = y + rng.normal(scale=0.3, size=50); expect_close(r2(y, p), 1 - ((y - p) ** 2).sum() / ((y - y.mean()) ** 2).sum())",
      ],
    ],
    hints: [
      "Convert both to float arrays; the errors are y - y_hat.",
      "MSE averages the squared errors, MAE the absolute errors.",
      "For R², compute the total sum of squares Σ(y - ȳ)² first and handle 0 before dividing.",
    ],
    solution: `
import numpy as np


def _pair(y, y_hat):
    return np.asarray(y, dtype=float), np.asarray(y_hat, dtype=float)


def mse(y, y_hat):
    y, y_hat = _pair(y, y_hat)
    return float(((y - y_hat) ** 2).mean())


def mae(y, y_hat):
    y, y_hat = _pair(y, y_hat)
    return float(np.abs(y - y_hat).mean())


def r2(y, y_hat):
    y, y_hat = _pair(y, y_hat)
    ss_res = ((y - y_hat) ** 2).sum()
    ss_tot = ((y - y.mean()) ** 2).sum()
    if ss_tot == 0:
        return 1.0 if ss_res == 0 else 0.0
    return float(1 - ss_res / ss_tot)
`,
    mistakes: [
      "Forgetting abs in MAE so errors cancel out.",
      "Dividing by zero when every true value is equal.",
      "Swapping the residual and total sums in R².",
    ],
    tags: ["evaluation", "regression metrics"],
  }),
  pyTask({
    id: "ai-ml-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "k-fold cross-validation indices",
    statement: [
      p(
        "One test split is noisy. **k-fold cross-validation** splits the rows into k folds; each fold takes a turn as the test set while the others train. Write `kfold(n, k, seed)` returning a list of k `(train_idx, test_idx)` pairs of NumPy integer arrays.",
      ),
      p(
        "Shuffle positions with `np.random.default_rng(seed).permutation(n)`, then cut them into k consecutive folds whose sizes differ by at most one (the first `n % k` folds get the extra row, like `np.array_split`). k outside 2..n raises `ValueError`.",
      ),
    ],
    examples: [{ input: "kfold(10, 3, 0)", output: "test folds of sizes 4, 3, 3" }],
    starter: `
import numpy as np


def kfold(n, k, seed):
    pass
`,
    visible: [
      ["Fold sizes 4, 3, 3", "expect_equal([len(test) for _, test in kfold(10, 3, 0)], [4, 3, 3])"],
      ["Without scikit-learn", NO_SKLEARN],
    ],
    hidden: [
      [
        "Every row is tested exactly once",
        "tests = np.concatenate([t for _, t in kfold(23, 5, 1)]); expect_equal(sorted(tests.tolist()), list(range(23)))",
      ],
      [
        "Train and test never overlap",
        "check(all(len(set(a) & set(b)) == 0 and len(a) + len(b) == 17 for a, b in kfold(17, 4, 2)))",
      ],
      [
        "Follows the permutation",
        "order = np.random.default_rng(9).permutation(9); expect_equal(kfold(9, 3, 9)[0][1].tolist(), order[:3].tolist())",
      ],
      [
        "k of 1 raises ValueError",
        `
try:
    kfold(5, 1, 0)
except ValueError:
    pass
else:
    check(False, 'k=1 should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      [
        "k more than n raises ValueError",
        `
try:
    kfold(3, 4, 0)
except ValueError:
    pass
else:
    check(False, 'k > n should raise ValueError', expected='ValueError', got='no error')
`,
      ],
    ],
    hints: [
      "Shuffle once, then split the shuffled positions into k chunks.",
      "np.array_split(order, k) makes chunks whose sizes differ by at most one, bigger ones first.",
      "For fold i, test = chunks[i] and train = np.concatenate of the other chunks.",
    ],
    solution: `
import numpy as np


def kfold(n, k, seed):
    if k < 2 or k > n:
        raise ValueError("k must be between 2 and n")
    order = np.random.default_rng(seed).permutation(n)
    folds = np.array_split(order, k)
    return [
        (np.concatenate([f for j, f in enumerate(folds) if j != i]), folds[i])
        for i in range(k)
    ]
`,
    mistakes: [
      "Folds of unequal sizes that drop the last few rows.",
      "Reshuffling for every fold, so some rows are never tested.",
      "Letting a row appear in both train and test.",
    ],
    tags: ["evaluation", "cross-validation"],
  }),
  pyTask({
    id: "ai-ml-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Predict with a linear model",
    statement: [
      p(
        "Write `predict(X, w, b)` returning ŷ = Xw + b for an (n × d) feature matrix, a weight vector of length d and a bias. If the number of features doesn't match the number of weights, raise `ValueError`.",
      ),
    ],
    examples: [{ input: "predict([[1, 2], [3, 4]], [0.5, 1], 2)", output: "[4.5, 7.5]" }],
    starter: `
import numpy as np


def predict(X, w, b):
    pass
`,
    visible: [
      [
        "Two rows, two features",
        "expect_close(predict([[1, 2], [3, 4]], [0.5, 1], 2), [4.5, 7.5])",
      ],
    ],
    hidden: [
      [
        "Mismatched sizes raise ValueError",
        `
try:
    predict([[1, 2, 3]], [1, 2], 0)
except ValueError:
    pass
else:
    check(False, 'a shape mismatch should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      [
        "Zero weights predict the bias",
        "expect_close(predict(np.ones((3, 4)), np.zeros(4), 7), [7, 7, 7])",
      ],
      [
        "Returns one prediction per row",
        "expect_equal(shape_of(predict(np.ones((5, 2)), [1, 1], 0)), (5,))",
      ],
      ["Negative weights", "expect_close(predict([[2, 1]], [-1, 3], 0.5), [1.5])"],
    ],
    hints: [
      "X @ w gives one weighted sum per row.",
      "Check X.shape[1] == len(w) first.",
      "Add the bias to every prediction: X @ w + b.",
    ],
    solution: `
import numpy as np


def predict(X, w, b):
    X = np.asarray(X, dtype=float)
    w = np.asarray(w, dtype=float)
    if X.shape[1] != w.shape[0]:
        raise ValueError("number of features must equal number of weights")
    return X @ w + b
`,
    mistakes: ["Computing w @ X, which fails or transposes.", "Forgetting the bias."],
    tags: ["linear regression"],
  }),
  pyTask({
    id: "ai-ml-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Least squares in closed form",
    statement: [
      p(
        "Write `fit_linear(X, y)` returning `(w, b)`: the weights and bias that minimise squared error, by solving the normal equations with a column of ones for the bias. Use `np.linalg.lstsq` or `np.linalg.solve`, not scikit-learn.",
      ),
      formula("(XᵀX) w = Xᵀy"),
    ],
    examples: [{ input: "fit_linear([[1], [2], [3]], [3, 5, 7])", output: "w = [2.0], b = 1.0" }],
    starter: `
import numpy as np


def fit_linear(X, y):
    pass
`,
    visible: [
      [
        "Recovers y = 2x + 1",
        "w, b = fit_linear([[1], [2], [3]], [3, 5, 7]); expect_close(w, [2.0]); expect_close(b, 1.0)",
      ],
      ["Without scikit-learn", NO_SKLEARN],
    ],
    hidden: [
      [
        "Recovers several weights from noisy data",
        `
rng = np.random.default_rng(0)
X = rng.normal(size=(500, 3))
y = X @ np.array([1.5, -2.0, 0.5]) + 4.0 + rng.normal(scale=0.05, size=500)
w, b = fit_linear(X, y)
expect_close(w, [1.5, -2.0, 0.5], tol=0.02)
expect_close(b, 4.0, tol=0.02)
`,
      ],
      [
        "Beats predicting the mean on held-out data",
        `
rng = np.random.default_rng(1)
X = rng.uniform(0, 10, size=(300, 2)); y = 3 * X[:, 0] - X[:, 1] + rng.normal(size=300)
w, b = fit_linear(X[:200], y[:200])
pred = X[200:] @ np.asarray(w) + b
check(((y[200:] - pred) ** 2).mean() < 0.2 * ((y[200:] - y[:200].mean()) ** 2).mean(), 'Test error should be far below the baseline')
`,
      ],
      [
        "w has one weight per feature",
        "w, b = fit_linear(np.random.default_rng(2).normal(size=(20, 4)), np.arange(20)); expect_equal(shape_of(w), (4,))",
      ],
      [
        "b is a plain number",
        "w, b = fit_linear([[0], [1]], [1, 3]); check(isinstance(b, float), got=type(b).__name__, expected='float')",
      ],
    ],
    hints: [
      "Append a column of ones: Xb = np.hstack([X, np.ones((n, 1))]).",
      "np.linalg.lstsq(Xb, y, rcond=None)[0] returns all the weights, the bias last.",
      "Split the result: w = coef[:-1], b = float(coef[-1]).",
    ],
    solution: `
import numpy as np


def fit_linear(X, y):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    Xb = np.hstack([X, np.ones((len(X), 1))])
    coef = np.linalg.lstsq(Xb, y, rcond=None)[0]
    return coef[:-1], float(coef[-1])
`,
    mistakes: [
      "Forgetting the column of ones, forcing the line through the origin.",
      "Inverting XᵀX with np.linalg.inv, which is less stable.",
      "Returning the bias inside w.",
    ],
    tags: ["linear regression", "least squares"],
  }),
  pyTask({
    id: "ai-ml-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Linear regression by gradient descent",
    statement: [
      p(
        "Write `train(X, y, lr, epochs)` that starts from zero weights and bias and runs full-batch gradient descent on MSE for `epochs` steps. Return `(w, b, losses)` where `losses[i]` is the MSE **before** step i.",
      ),
      formula("∂MSE/∂w = (2/n) Xᵀ(ŷ − y)        ∂MSE/∂b = (2/n) Σ(ŷ − y)"),
    ],
    examples: [
      {
        input: "train(X, y, 0.1, 500) on y = 2x + 1",
        output: "w ≈ [2.0], b ≈ 1.0, losses falling",
      },
    ],
    starter: `
import numpy as np


def train(X, y, lr, epochs):
    pass
`,
    visible: [
      [
        "Learns y = 2x + 1",
        "X = np.linspace(0, 1, 50).reshape(-1, 1); y = 2 * X[:, 0] + 1; w, b, L = train(X, y, 0.5, 2000); expect_close(w, [2.0], tol=1e-3); expect_close(b, 1.0, tol=1e-3)",
      ],
      ["Without scikit-learn", NO_SKLEARN],
    ],
    hidden: [
      [
        "The loss falls at every step with a small learning rate",
        "X = np.random.default_rng(0).normal(size=(80, 3)); y = X @ [1, -1, 2]; w, b, L = train(X, y, 0.05, 200); check(all(L[i + 1] <= L[i] + 1e-12 for i in range(len(L) - 1)), 'The loss went up')",
      ],
      [
        "The first loss is the MSE of predicting 0",
        "X = np.ones((4, 1)); y = np.array([1.0, 2.0, 3.0, 4.0]); w, b, L = train(X, y, 0.1, 3); expect_close(L[0], (y ** 2).mean())",
      ],
      [
        "One loss per epoch",
        "w, b, L = train(np.ones((3, 2)), [1, 2, 3], 0.01, 17); expect_equal(len(L), 17)",
      ],
      [
        "Agrees with the exact answer",
        `
rng = np.random.default_rng(4)
X = rng.normal(size=(200, 2)); y = X @ np.array([0.7, -1.3]) + 2.5 + rng.normal(scale=0.1, size=200)
w, b, L = train(X, y, 0.1, 3000)
Xb = np.hstack([X, np.ones((200, 1))]); exact = np.linalg.lstsq(Xb, y, rcond=None)[0]
expect_close(np.append(w, b), exact, tol=1e-4)
`,
      ],
      [
        "Vectorised: no loop over rows",
        "check(source.count('for ') <= 1, 'Use one loop over epochs and matrix maths inside it')",
      ],
    ],
    hints: [
      "Start from w = np.zeros(d) and b = 0.0, and record the loss before each update.",
      "Each step: y_hat = X @ w + b; error = y_hat - y; then the two gradients from the formula.",
      "Update both with w -= lr * grad_w and b -= lr * grad_b. One loop over epochs; no loop over rows.",
    ],
    solution: `
import numpy as np


def train(X, y, lr, epochs):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    n, d = X.shape
    w = np.zeros(d)
    b = 0.0
    losses = []
    for _ in range(epochs):
        error = X @ w + b - y
        losses.append(float((error ** 2).mean()))
        w -= lr * (2 / n) * (X.T @ error)
        b -= lr * (2 / n) * error.sum()
    return w, b, losses
`,
    mistakes: [
      "Recording the loss after the update, so it's one step out.",
      "Forgetting the 2/n factor and taking steps of the wrong size.",
      "Looping over rows to compute the gradient.",
    ],
    tags: ["gradient descent", "linear regression", "optimisation"],
  }),
  pyTask({
    id: "ai-ml-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "A sigmoid that never overflows",
    statement: [
      p(
        "Write `sigmoid(z)` for a number or a NumPy array. It must not overflow or return NaN for huge positive or negative scores: use 1/(1 + e⁻ᶻ) for z ≥ 0 and eᶻ/(1 + eᶻ) for z < 0.",
      ),
      formula("σ(z) = 1 / (1 + e⁻ᶻ)"),
    ],
    examples: [{ input: "sigmoid(0)", output: "0.5" }],
    starter: `
import numpy as np


def sigmoid(z):
    pass
`,
    visible: [
      ["σ(0) = 0.5", "expect_close(sigmoid(0.0), 0.5)"],
      [
        "Huge scores don't overflow",
        `
import warnings
with warnings.catch_warnings():
    warnings.simplefilter('error')
    r = sigmoid(np.array([-1000.0, 1000.0]))
expect_close(r, [0.0, 1.0])
`,
      ],
    ],
    hidden: [
      [
        "Symmetric: σ(−z) = 1 − σ(z)",
        "z = np.linspace(-20, 20, 41); expect_close(sigmoid(-z), 1 - sigmoid(z), tol=1e-12)",
      ],
      ["A known value", "expect_close(sigmoid(2.0), 0.8807970779778823)"],
      ["Keeps the array's shape", "expect_equal(shape_of(sigmoid(np.zeros((3, 4)))), (3, 4))"],
      ["Works on a plain number", "check(abs(float(sigmoid(-1.0)) - 0.2689414213699951) < 1e-12)"],
    ],
    hints: [
      "Work on z = np.asarray(z, dtype=float) so numbers and arrays behave the same.",
      "np.exp(-np.abs(z)) is always between 0 and 1, so it never overflows.",
      "With e = np.exp(-np.abs(z)): np.where(z >= 0, 1 / (1 + e), e / (1 + e)).",
    ],
    solution: `
import numpy as np


def sigmoid(z):
    z = np.asarray(z, dtype=float)
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1 / (1 + e), e / (1 + e))
`,
    mistakes: [
      "np.exp(-z) for very negative z overflows to inf.",
      "Using np.where with both formulas computed directly, which still overflows inside the unused branch.",
    ],
    tags: ["logistic regression", "numerical stability"],
  }),
  pyTask({
    id: "ai-ml-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Log loss and a confusion matrix",
    statement: [
      p(
        "Write `log_loss(y, p)`: the mean binary cross-entropy, with probabilities clipped to [1e-15, 1 − 1e-15] so a confident mistake gives a large but finite loss. Then write `confusion(y, y_pred)` returning `[[TN, FP], [FN, TP]]` as plain ints.",
      ),
      formula("L = −(1/n) Σ [ y log p + (1 − y) log(1 − p) ]"),
    ],
    examples: [
      { input: "log_loss([1, 0], [0.9, 0.1])", output: "0.1054" },
      { input: "confusion([1, 0, 1, 0], [1, 1, 0, 0])", output: "[[1, 1], [1, 1]]" },
    ],
    starter: `
import numpy as np


def log_loss(y, p):
    pass


def confusion(y, y_pred):
    pass
`,
    visible: [
      [
        "Confident and right: a small loss",
        "expect_close(log_loss([1, 0], [0.9, 0.1]), 0.105360516)",
      ],
      [
        "Counts each kind of mistake",
        "expect_equal(confusion([1, 0, 1, 0], [1, 1, 0, 0]), [[1, 1], [1, 1]])",
      ],
    ],
    hidden: [
      [
        "Certain and wrong is finite",
        "v = log_loss([1], [0.0]); check(np.isfinite(v) and v > 30, got=v)",
      ],
      [
        "A coin-flip model scores log 2",
        "expect_close(log_loss([0, 1, 1, 0], [0.5] * 4), np.log(2))",
      ],
      ["Perfect predictions", "expect_equal(confusion([0, 1, 1], [0, 1, 1]), [[1, 0], [0, 2]])"],
      [
        "Returns plain ints",
        "c = confusion([1, 0], [1, 0]); check(all(type(v) is int for row in c for v in row), got=shown(c))",
      ],
    ],
    hints: [
      "np.clip(p, 1e-15, 1 - 1e-15) keeps log away from log(0).",
      "Compute both log terms for every row, then take the negative mean.",
      "For the matrix, count with boolean masks such as ((y == 0) & (y_pred == 1)).sum().",
    ],
    solution: `
import numpy as np


def log_loss(y, p):
    y = np.asarray(y, dtype=float)
    p = np.clip(np.asarray(p, dtype=float), 1e-15, 1 - 1e-15)
    return float(-(y * np.log(p) + (1 - y) * np.log(1 - p)).mean())


def confusion(y, y_pred):
    y = np.asarray(y)
    q = np.asarray(y_pred)
    count = lambda a, b: int(((y == a) & (q == b)).sum())
    return [[count(0, 0), count(0, 1)], [count(1, 0), count(1, 1)]]
`,
    mistakes: [
      "Not clipping, so a single wrong certainty gives infinity.",
      "Swapping FP and FN in the matrix.",
      "Using the sum instead of the mean.",
    ],
    tags: ["classification metrics", "logistic regression"],
  }),
  pyTask({
    id: "ai-ml-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Train a logistic regression classifier",
    statement: [
      p(
        "Write `fit_logistic(X, y, lr, epochs)` that learns `(w, b)` by full-batch gradient descent on log loss from zero weights, and `predict_proba(X, w, b)` and `predict(X, w, b)` (class 1 when the probability is at least 0.5).",
      ),
      p(
        "It's graded on a held-out test set you don't see: it must beat 90% accuracy on two overlapping clouds of points.",
      ),
      formula("∂L/∂w = (1/n) Xᵀ(p − y)        ∂L/∂b = (1/n) Σ(p − y)"),
    ],
    examples: [
      { input: "fit_logistic(X, y, 0.5, 500)", output: "a boundary between the two clouds" },
    ],
    starter: `
import numpy as np


def fit_logistic(X, y, lr, epochs):
    pass


def predict_proba(X, w, b):
    pass


def predict(X, w, b):
    pass
`,
    visible: [
      [
        "Separates two clear clouds",
        `
rng = np.random.default_rng(0)
X = np.vstack([rng.normal(-2, 0.5, size=(50, 2)), rng.normal(2, 0.5, size=(50, 2))]); y = np.array([0] * 50 + [1] * 50)
w, b = fit_logistic(X, y, 0.5, 300)
expect_equal(float((predict(X, w, b) == y).mean()), 1.0)
`,
      ],
      ["Without scikit-learn", NO_SKLEARN],
    ],
    hidden: [
      [
        "Over 90% on held-out data from overlapping clouds",
        `
rng = np.random.default_rng(11)
def cloud(n):
    X = np.vstack([rng.normal([-1, -0.5], 1.0, size=(n, 2)), rng.normal([1.6, 1.2], 1.0, size=(n, 2))])
    return X, np.array([0] * n + [1] * n)
Xtr, ytr = cloud(400); Xte, yte = cloud(400)
w, b = fit_logistic(Xtr, ytr, 0.3, 1000)
acc = float((predict(Xte, w, b) == yte).mean())
check(acc > 0.9, f'Test accuracy {acc:.3f} is not above 0.9', expected='> 0.9', got=round(acc, 3))
`,
      ],
      [
        "Probabilities stay between 0 and 1",
        "w = np.array([50.0, -50.0]); P = predict_proba(np.array([[100.0, -100.0], [-100.0, 100.0]]), w, 0.0); check(np.all((P >= 0) & (P <= 1)) and np.all(np.isfinite(P)), got=shown(P))",
      ],
      [
        "Predictions are 0 or 1",
        "p = predict(np.zeros((3, 2)), np.zeros(2), 0.0); check(set(np.asarray(p).tolist()) <= {0, 1}, got=shown(p))",
      ],
      [
        "A probability of exactly 0.5 is class 1",
        "expect_equal(int(np.asarray(predict(np.zeros((1, 2)), np.zeros(2), 0.0))[0]), 1)",
      ],
      [
        "The learned weights point the right way",
        "rng = np.random.default_rng(5); X = rng.normal(size=(300, 1)); y = (X[:, 0] > 0).astype(int); w, b = fit_logistic(X, y, 0.5, 500); check(np.asarray(w)[0] > 0, got=shown(w))",
      ],
    ],
    hints: [
      "Start from zeros. Each epoch: p = sigmoid(X @ w + b), then the gradients from the formula.",
      "Use a stable sigmoid (like the easy task) so big scores don't overflow.",
      "predict is (predict_proba(...) >= 0.5).astype(int).",
    ],
    solution: `
import numpy as np


def _sigmoid(z):
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1 / (1 + e), e / (1 + e))


def fit_logistic(X, y, lr, epochs):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    w = np.zeros(X.shape[1])
    b = 0.0
    for _ in range(epochs):
        p = _sigmoid(X @ w + b)
        w -= lr * X.T @ (p - y) / len(y)
        b -= lr * float((p - y).mean())
    return w, b


def predict_proba(X, w, b):
    return _sigmoid(np.asarray(X, dtype=float) @ np.asarray(w, dtype=float) + b)


def predict(X, w, b):
    return (predict_proba(X, w, b) >= 0.5).astype(int)
`,
    mistakes: [
      "Using the squared-error gradient with an extra p(1 - p) factor, which learns slowly.",
      "An unstable sigmoid that overflows for large scores.",
      "Using > 0.5 so a probability of exactly 0.5 is class 0.",
    ],
    tags: ["logistic regression", "classification", "gradient descent"],
  }),
];
