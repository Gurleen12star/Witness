import { problem } from "./kit.js";

/** Machine learning and neural networks. Server only. */
export const bankTwo = [
  problem(
    "ml",
    "easy",
    "split-data",
    "Split without mixing",
    "train and test",
    "Write `split(rows, share, seed)`: shuffle a **copy** with `random.Random(seed)` and return `(train, test)`, where test holds `round(share × n)` rows from the front of the shuffled list.",
    "def split(rows, share, seed):",
    `
import random


def split(rows, share, seed):
    mixed = list(rows)
    random.Random(seed).shuffle(mixed)
    cut = round(share * len(mixed))
    return mixed[cut:], mixed[:cut]
`,
    `
Sizes :: [len(x) for x in split(list(range(10)), 0.3, 1)] => [7, 3]
---
Nothing lost, nothing twice :: (lambda r: sorted(r[0] + r[1]))(split(list(range(20)), 0.25, 4)) => list(range(20))
The original stays :: (lambda rows: (split(rows, 0.5, 2), rows)[1])([3, 1, 2]) => [3, 1, 2]
The same seed, the same split :: split(list(range(9)), 0.3, 7) == split(list(range(9)), 0.3, 7) => True
`,
    [
      "Copy first, then shuffle the copy.",
      "One cut makes both parts.",
      "Use your own random source with the seed, and not the shared one.",
    ],
    "Shuffling the caller's list.",
  ),
  problem(
    "ml",
    "easy",
    "confusion",
    "Count the four cases",
    "metrics",
    "Write `counts(real, said)` for lists of 0 and 1: returns `(tp, fp, fn, tn)`.",
    "def counts(real, said):",
    `
def counts(real, said):
    pairs = list(zip(real, said))
    return (pairs.count((1, 1)), pairs.count((0, 1)), pairs.count((1, 0)), pairs.count((0, 0)))
`,
    `
All four :: counts([1, 1, 0, 0, 1], [1, 0, 1, 0, 1]) => (2, 1, 1, 1)
---
Nothing :: counts([], []) => (0, 0, 0, 0)
Always yes :: counts([1, 0, 0], [1, 1, 1]) => (1, 2, 0, 0)
`,
    [
      "Look at pairs: what's real and what was said.",
      "fp: said 1, and it's really 0.",
      "Four sums, or count pairs.",
    ],
    "Mixing up false positives and false negatives.",
  ),
  problem(
    "ml",
    "easy",
    "f1",
    "Precision, recall and F1",
    "metrics",
    "Write `scores(tp, fp, fn)`: `(precision, recall, f1)` rounded to 3 places, and 0.0 wherever nothing can be divided.",
    "def scores(tp, fp, fn):",
    `
def scores(tp, fp, fn):
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return round(precision, 3), round(recall, 3), round(f1, 3)
`,
    `
The usual case :: scores(8, 2, 8) => (0.8, 0.5, 0.615)
---
Nothing found :: scores(0, 0, 5) => (0.0, 0.0, 0.0)
Perfect :: scores(4, 0, 0) => (1.0, 1.0, 1.0)
`,
    [
      "Precision: of what was said. Recall: of what's real.",
      "F1 is twice the product over the sum.",
      "Round only at the very end.",
    ],
    "Rounding precision and recall before working out F1.",
  ),
  problem(
    "ml",
    "medium",
    "auc",
    "Rank the bad ones on top",
    "ROC, AUC",
    "Write `auc(real, scores)`: the share of pairs (one real 1, one real 0) in which the 1 has the higher score. Equal scores count half. `None` if one kind is missing.",
    "def auc(real, scores):",
    `
def auc(real, scores):
    ones = [s for r, s in zip(real, scores) if r == 1]
    zeros = [s for r, s in zip(real, scores) if r == 0]
    if not ones or not zeros:
        return None
    wins = sum(1.0 if a > b else 0.5 if a == b else 0.0 for a in ones for b in zeros)
    return wins / (len(ones) * len(zeros))
`,
    `
One pair is wrong :: auc([1, 1, 0, 0], [0.9, 0.4, 0.6, 0.1]) => 0.75
---
Always the same score :: auc([1, 0, 1], [0.5, 0.5, 0.5]) => 0.5
Only one kind :: auc([1, 1], [0.2, 0.3]) => None
Perfect :: auc([0, 1], [0.1, 0.2]) => 1.0
`,
    [
      "Separate the scores of the ones and of the zeros.",
      "Compare each one with each zero.",
      "A win counts 1, a tie a half.",
    ],
    "Working out a share of right answers at 0.5, which is accuracy.",
  ),
  problem(
    "ml",
    "medium",
    "knn-vote",
    "Ask the neighbours",
    "kNN",
    "Write `classify(points, labels, new, k)`: the most frequent label among the `k` nearest points (Euclidean). For a tie in votes, the label whose nearest point is closer wins.",
    "def classify(points, labels, new, k):",
    `
def classify(points, labels, new, k):
    far = lambda p: sum((a - b) ** 2 for a, b in zip(p, new))
    near = sorted(range(len(points)), key=lambda i: far(points[i]))[:k]
    votes = {}
    for i in near:
        votes[labels[i]] = votes.get(labels[i], 0) + 1
    return max(votes, key=votes.get)
`,
    `
Two of three :: classify([[0, 0], [1, 0], [9, 9]], ["a", "a", "b"], [0, 1], 3) => "a"
---
A tie goes to the closer one :: classify([[0], [5]], ["far", "near"], [4], 2) => "near"
One neighbour :: classify([[0], [5]], ["a", "b"], [1], 1) => "a"
`,
    [
      "Sort the points by their distance.",
      "Count the labels of the first k.",
      "A dictionary keeps the order of arrival, and `max` takes the first of equals.",
    ],
    "Sorting the votes by label, which decides ties by the alphabet.",
  ),
  problem(
    "ml",
    "medium",
    "kmeans-step",
    "One round of k-means",
    "clustering",
    "Write `step(points, centres)`: give each point to its nearest centre (the first, if equal), then move each centre to the average of its points. A centre without points stays. Return `(groups, new centres)`, where groups are centre numbers.",
    "def step(points, centres):",
    `
def step(points, centres):
    far = lambda a, b: sum((x - y) ** 2 for x, y in zip(a, b))
    groups = [min(range(len(centres)), key=lambda c: far(p, centres[c])) for p in points]
    new = []
    for c, old in enumerate(centres):
        mine = [p for p, g in zip(points, groups) if g == c]
        new.append([sum(x) / len(mine) for x in zip(*mine)] if mine else old)
    return groups, new
`,
    `
Two groups :: step([[0], [2], [10]], [[1], [9]]) => ([0, 0, 1], [[1.0], [10.0]])
---
A lonely centre stays :: step([[0], [1]], [[0], [99]]) => ([0, 0], [[0.5], [99]])
Two dimensions :: step([[0, 0], [2, 4]], [[1, 1]]) => ([0, 0], [[1.0, 2.0]])
`,
    [
      "First all assignments, then all moves.",
      "`min` over centre numbers with the distance as key.",
      "`zip(*mine)` gives the columns to average.",
    ],
    "Moving a centre while points are still being assigned.",
  ),
  problem(
    "ml",
    "medium",
    "gini-split",
    "The best question to ask",
    "decision trees",
    "Write `best(values, labels)`: try each split `value <= t`, for t halfway between neighbouring different values. Return `(t, impurity)` with the lowest weighted Gini impurity, rounded to 4 places. The smallest t wins a tie. `None` if all values are the same.",
    "def best(values, labels):",
    `
def gini(labels):
    n = len(labels)
    return 1 - sum((labels.count(k) / n) ** 2 for k in set(labels))


def best(values, labels):
    order = sorted(set(values))
    out = None
    for a, b in zip(order, order[1:]):
        t = (a + b) / 2
        left = [l for v, l in zip(values, labels) if v <= t]
        right = [l for v, l in zip(values, labels) if v > t]
        score = (len(left) * gini(left) + len(right) * gini(right)) / len(labels)
        if out is None or score < out[1] - 1e-12:
            out = (t, score)
    return out and (out[0], round(out[1], 4))
`,
    `
A clean cut :: best([1, 2, 8, 9], ["a", "a", "b", "b"]) => (5.0, 0.0)
---
One mistake is left :: best([1, 2, 3], ["a", "b", "a"]) => (1.5, 0.3333)
All the same :: best([4, 4], ["a", "b"]) => None
`,
    [
      "Gini: 1 minus the sum of the squared shares.",
      "Only cuts between different values matter.",
      "Weight each side by how many it holds.",
    ],
    "Averaging both sides without their sizes.",
  ),
  problem(
    "ml",
    "medium",
    "logistic-step",
    "One step of logistic regression",
    "logistic regression, gradient",
    "Write `step(w, b, xs, ys, rate)`: one step of gradient descent on the average cross-entropy, with `p = sigmoid(w · x + b)`. Return `(new w, new b)`, rounded to 4 places.",
    "def step(w, b, xs, ys, rate):",
    `
from math import exp


def step(w, b, xs, ys, rate):
    n = len(xs)
    miss = []
    for x, y in zip(xs, ys):
        z = sum(a * c for a, c in zip(w, x)) + b
        miss.append(1 / (1 + exp(-z)) - y)
    new = [a - rate * sum(m * x[i] for m, x in zip(miss, xs)) / n for i, a in enumerate(w)]
    return [round(a, 4) for a in new], round(b - rate * sum(miss) / n, 4)
`,
    `
From zero :: step([0.0], 0.0, [[1.0], [3.0]], [0, 1], 1.0) => ([0.5], 0.0)
---
Two features :: step([0.0, 0.0], 0.0, [[1.0, 2.0]], [1], 0.1) => ([0.05, 0.1], 0.05)
A rate of 0 changes nothing :: step([1.0], 2.0, [[1.0]], [1], 0) => ([1.0], 2.0)
`,
    [
      "The slope is simply (p − y) times the input.",
      "Work out all misses first, with the old weights.",
      "Average over the examples, then go against the slope.",
    ],
    "Changing the first weight before the second slope is worked out.",
  ),
  problem(
    "ml",
    "medium",
    "one-hot",
    "Categories into columns",
    "encoding",
    "Write a class-free pair: `fit(values)` returns the sorted categories, and `encode(value, known)` a list of 0 and 1. An unknown value gives only zeros. Write both, and `encode_all(train, new)`, which fits on `train` and encodes `new`.",
    "def encode_all(train, new):",
    `
def fit(values):
    return sorted(set(values))


def encode(value, known):
    return [int(value == k) for k in known]


def encode_all(train, new):
    known = fit(train)
    return [encode(value, known) for value in new]
`,
    `
Two categories :: encode_all(["b", "a", "b"], ["a", "b"]) => [[1, 0], [0, 1]]
---
Never seen in training :: encode_all(["a", "b"], ["zz"]) => [[0, 0]]
Only the training decides the columns :: encode_all(["a"], ["a", "c", "d"]) => [[1], [0], [0]]
`,
    [
      "The columns come from the training only.",
      "Sort them, so the order is always the same.",
      "Compare the value with each known category.",
    ],
    "Collecting categories from training and new data together.",
  ),
  problem(
    "ml",
    "medium",
    "kfold",
    "Everyone is the test once",
    "cross-validation",
    "Write `folds(n, k)`: `k` pairs `(train, test)` of row numbers. Row `i` is in the test of fold `i % k`. Both lists are sorted.",
    "def folds(n, k):",
    `
def folds(n, k):
    return [([i for i in range(n) if i % k != f], [i for i in range(n) if i % k == f]) for f in range(k)]
`,
    `
Three folds :: folds(4, 3) => [([1, 2], [0, 3]), ([0, 2, 3], [1]), ([0, 1, 3], [2])]
---
Each row is tested once :: sorted(i for _, test in folds(11, 4) for i in test) => list(range(11))
Train and test never share a row :: all(not set(a) & set(b) for a, b in folds(9, 3)) => True
`,
    [
      "One loop over the folds.",
      "`i % k == f` says whether a row is tested now.",
      "The training is everything else.",
    ],
    "Leaving the last rows out when n can't be divided by k.",
  ),
  problem(
    "ml",
    "hard",
    "stratified",
    "Keep the rare ones in every part",
    "stratified split",
    "Write `split(labels, share)`: row numbers `(train, test)`, both sorted. From each class, in the order of the rows, the **first** `round(share × class size)` rows go to the test, but at least 1 if the class has 2 or more rows.",
    "def split(labels, share):",
    `
def split(labels, share):
    by = {}
    for i, label in enumerate(labels):
        by.setdefault(label, []).append(i)
    test = []
    for rows in by.values():
        take = round(share * len(rows))
        if len(rows) >= 2:
            take = max(1, take)
        test += rows[:take]
    chosen = set(test)
    return [i for i in range(len(labels)) if i not in chosen], sorted(test)
`,
    `
A rare class is tested too :: split(["a"] * 8 + ["b"] * 2, 0.2) => ([2, 3, 4, 5, 6, 7, 9], [0, 1, 8])
---
A single row stays in the training :: split(["a", "a", "z"], 0.3) => ([1, 2], [0])
Half and half :: split(["a", "b", "a", "b"], 0.5) => ([2, 3], [0, 1])
`,
    [
      "Collect the row numbers of each class.",
      "Cut each class by itself.",
      "`max(1, …)` protects small classes.",
    ],
    "Cutting the whole list, so a rare class may be missing from the test.",
  ),
  problem(
    "ml",
    "medium",
    "ridge-1d",
    "A line that holds back",
    "regularisation",
    "Fit `y = w·x` (no start value) with a penalty: minimise `Σ(y − w·x)² + strength · w²`. Write `fit(xs, ys, strength)` that returns `w`, rounded to 4 places.",
    "def fit(xs, ys, strength):",
    `
def fit(xs, ys, strength):
    return round(sum(x * y for x, y in zip(xs, ys)) / (sum(x * x for x in xs) + strength), 4)
`,
    `
Without a penalty :: fit([1, 2, 3], [2, 4, 6], 0) => 2.0
With one, it gets smaller :: fit([1, 2, 3], [2, 4, 6], 14) => 1.0
---
A huge penalty :: fit([1.0], [5.0], 1e9) => 0.0
More data, less effect :: fit([1] * 100, [3] * 100, 1) => 2.9703
`,
    [
      "Set the slope of the whole sum to 0.",
      "−2Σx(y − wx) + 2·strength·w = 0.",
      "Solve for w: Σxy ÷ (Σx² + strength).",
    ],
    "Adding the penalty above the line.",
  ),
  problem(
    "ml",
    "medium",
    "bag-vote",
    "Many weak voters",
    "ensembles",
    "Write `vote(answers, weights=None)`: `answers` holds one list of labels for each model. Return the winning label for each example. With weights, each model counts that much. Ties go to the smallest label.",
    "def vote(answers, weights=None):",
    `
def vote(answers, weights=None):
    weights = weights or [1] * len(answers)
    out = []
    for labels in zip(*answers):
        score = {}
        for label, w in zip(labels, weights):
            score[label] = score.get(label, 0) + w
        out.append(min(score, key=lambda k: (-score[k], k)))
    return out
`,
    `
Two of three :: vote([["a", "b"], ["a", "a"], ["b", "b"]]) => ["a", "b"]
---
Weights decide :: vote([["a"], ["b"], ["b"]], [5, 1, 1]) => ["a"]
A tie :: vote([["z"], ["a"]]) => ["a"]
`,
    [
      "`zip(*answers)` gives all votes for one example.",
      "Add up the weight for each label.",
      "Sort by most weight first, then by label.",
    ],
    "Leaving ties to the order in which the models stand.",
  ),
  problem(
    "ml",
    "hard",
    "naive-bayes",
    "A spam filter from counts",
    "naive bayes",
    "Texts are lists of words. Write `classify(texts, labels, new)`: Naive Bayes with add-one smoothing over all words seen in training. Add logs of the class share and of each word's chance. Unknown words are skipped. Ties go to the smaller label.",
    "def classify(texts, labels, new):",
    `
from math import log


def classify(texts, labels, new):
    vocabulary = {word for text in texts for word in text}
    scores = {}
    for kind in sorted(set(labels)):
        mine = [text for text, label in zip(texts, labels) if label == kind]
        words = [word for text in mine for word in text]
        score = log(len(mine) / len(texts))
        for word in new:
            if word in vocabulary:
                score += log((words.count(word) + 1) / (len(words) + len(vocabulary)))
        scores[kind] = score
    return max(scores, key=lambda k: scores[k])
`,
    `
Words point one way :: classify([["win", "money"], ["see", "you"], ["win", "now"]], ["spam", "ok", "spam"], ["win"]) => "spam"
And the other :: classify([["win", "money"], ["see", "you"]], ["spam", "ok"], ["see", "you"]) => "ok"
---
Only unknown words: the more frequent class :: classify([["a"], ["b"], ["c"]], ["x", "y", "y"], ["zzz"]) => "y"
One unseen word doesn't rule a class out :: classify([["a", "a", "a", "b"], ["c"]], ["x", "y"], ["a", "a", "c"]) => "x"
`,
    [
      "Count words for each class.",
      "Add 1 to each count, and the size of the vocabulary below the line.",
      "Add logs, since many small chances multiplied give 0.",
    ],
    "A word that a class has never seen gives a chance of 0 and kills the class.",
  ),
  problem(
    "ml",
    "medium",
    "pca-first",
    "The direction of most spread",
    "PCA",
    "For points in the plane, write `main_axis(points)`: the angle in degrees, from 0 up to 180, of the direction in which they spread the most: `½ · atan2(2·Sxy, Sxx − Syy)`, with centred sums. Rounded to 1 place.",
    "def main_axis(points):",
    `
from math import atan2, degrees


def main_axis(points):
    n = len(points)
    mx, my = sum(p[0] for p in points) / n, sum(p[1] for p in points) / n
    sxx = sum((p[0] - mx) ** 2 for p in points)
    syy = sum((p[1] - my) ** 2 for p in points)
    sxy = sum((p[0] - mx) * (p[1] - my) for p in points)
    return round(degrees(atan2(2 * sxy, sxx - syy) / 2) % 180, 1)
`,
    `
Along the diagonal :: main_axis([[0, 0], [1, 1], [2, 2]]) => 45.0
---
Straight up :: main_axis([[5, 0], [5, 3], [5, 9]]) => 90.0
Falling :: main_axis([[0, 2], [1, 1], [2, 0]]) => 135.0
Where the middle lies doesn't matter :: main_axis([[100, 100], [101, 101]]) => 45.0
`,
    [
      "Take off the average first.",
      "Three sums: xx, yy and xy.",
      "`% 180` turns a negative angle into the same line.",
    ],
    "Forgetting to centre the points.",
  ),
  problem(
    "ml",
    "easy",
    "baseline",
    "Beat the silliest model",
    "baselines",
    "Write `baseline(train, test)` for lists of labels: always answer the most frequent label of `train` (the smallest, if equal) and return its accuracy on `test`, rounded to 3 places.",
    "def baseline(train, test):",
    `
def baseline(train, test):
    usual = min(set(train), key=lambda k: (-train.count(k), k))
    return round(sum(label == usual for label in test) / len(test), 3)
`,
    `
Two of three :: baseline(["a", "a", "b"], ["a", "b", "a"]) => 0.667
---
The usual one never comes :: baseline(["a", "a"], ["b"]) => 0.0
A tie takes the smaller label :: baseline(["b", "a"], ["a", "a"]) => 1.0
`,
    [
      "Look only at the training labels for the choice.",
      "Then count how often it's right in the test.",
      "Sort by most frequent first, then by label.",
    ],
    "Choosing the most frequent label of the test.",
  ),
  problem(
    "ml",
    "medium",
    "early-features",
    "Which columns say anything?",
    "feature selection",
    "Write `rank(columns, target)`: `columns` maps names to lists of numbers. Sort the names by the size of their correlation with `target`, largest first, ties by name. A column without spread counts 0.",
    "def rank(columns, target):",
    `
from math import sqrt


def correlation(a, b):
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    saa, sbb = sum((x - ma) ** 2 for x in a), sum((y - mb) ** 2 for y in b)
    if saa == 0 or sbb == 0:
        return 0.0
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / sqrt(saa * sbb)


def rank(columns, target):
    return sorted(columns, key=lambda name: (-round(abs(correlation(columns[name], target)), 9), name))
`,
    `
The opposite says just as much :: rank({"noise": [1, 5, 2, 4], "down": [4, 3, 2, 1]}, [1, 2, 3, 4]) => ["down", "noise"]
---
A constant column comes last :: rank({"a": [7, 7, 7], "b": [1, 2, 4]}, [1, 2, 3]) => ["b", "a"]
Equal ones by name :: rank({"z": [1, 2], "a": [2, 4]}, [1, 2]) => ["a", "z"]
`,
    [
      "Take the size without its sign.",
      "Guard against columns without spread.",
      "Round a little before sorting, so equal ones are really equal.",
    ],
    "Sorting by the signed value, which puts strong negative ones last.",
  ),
  problem(
    "ml",
    "hard",
    "boost-stumps",
    "Learn from what's left",
    "boosting",
    "Boosting for one feature: start with the average of `ys`. In each of `rounds`, find the split `x <= t` (t is one of the x values except the largest) that best fits the **residuals** with one average on each side, and add `rate` times it. Write `boost(xs, ys, rounds, rate)`: the final predictions, rounded to 3 places. The smallest t wins a tie.",
    "def boost(xs, ys, rounds, rate):",
    `
def boost(xs, ys, rounds, rate):
    guess = [sum(ys) / len(ys)] * len(ys)
    for _ in range(rounds):
        left = [y - g for y, g in zip(ys, guess)]
        best = None
        for t in sorted(set(xs))[:-1]:
            a = [r for x, r in zip(xs, left) if x <= t]
            b = [r for x, r in zip(xs, left) if x > t]
            ma, mb = sum(a) / len(a), sum(b) / len(b)
            error = sum((r - ma) ** 2 for r in a) + sum((r - mb) ** 2 for r in b)
            if best is None or error < best[0] - 1e-12:
                best = (error, t, ma, mb)
        if best is None:
            break
        _, t, ma, mb = best
        guess = [g + rate * (ma if x <= t else mb) for x, g in zip(xs, guess)]
    return [round(g, 3) for g in guess]
`,
    `
One full step :: boost([1, 2, 3], [0, 0, 6], 1, 1.0) => [0.0, 0.0, 6.0]
Half a step :: boost([1, 2, 3], [0, 0, 6], 1, 0.5) => [1.0, 1.0, 4.0]
---
No rounds: the average :: boost([1, 2], [2, 4], 0, 1.0) => [3.0, 3.0]
Nothing to split :: boost([5, 5], [1, 3], 4, 1.0) => [2.0, 2.0]
Two rounds fit more :: boost([1, 2, 3], [0, 3, 9], 2, 1.0) => [0.0, 2.25, 9.75]
`,
    [
      "Each round fits what the model still gets wrong.",
      "For each split, both sides get their average residual.",
      "Add only a part of it: that's the learning rate.",
    ],
    "Fitting ys again in each round and not the residuals.",
  ),
  problem(
    "ml",
    "easy",
    "mae-rmse",
    "Two ways to be wrong",
    "metrics, regression",
    "Write `errors(real, said)`: `(MAE, RMSE)`, both rounded to 3 places.",
    "def errors(real, said):",
    `
from math import sqrt


def errors(real, said):
    gaps = [a - b for a, b in zip(real, said)]
    mae = sum(abs(g) for g in gaps) / len(gaps)
    return round(mae, 3), round(sqrt(sum(g * g for g in gaps) / len(gaps)), 3)
`,
    `
One large miss :: errors([1, 1, 1, 1], [1, 1, 1, 9]) => (2.0, 4.0)
---
Always off by the same :: errors([5, 5], [3, 7]) => (2.0, 2.0)
Perfect :: errors([1, 2], [1, 2]) => (0.0, 0.0)
`,
    [
      "Gaps first, then two averages.",
      "MAE takes sizes, RMSE squares.",
      "RMSE takes the root after the average.",
    ],
    "Taking the root of each square, which gives the MAE again.",
  ),
  problem(
    "ml",
    "medium",
    "r2",
    "Better than the average?",
    "metrics, regression",
    "Write `r2(real, said)`: 1 minus the squared errors over the squared distances from the average. Rounded to 3 places. If all real values are the same, return 0.0.",
    "def r2(real, said):",
    `
def r2(real, said):
    mean = sum(real) / len(real)
    total = sum((y - mean) ** 2 for y in real)
    if total == 0:
        return 0.0
    return round(1 - sum((y - g) ** 2 for y, g in zip(real, said)) / total, 3)
`,
    `
Close :: r2([1, 2, 3], [1, 2, 4]) => 0.5
Always the average :: r2([1, 2, 3], [2, 2, 2]) => 0.0
---
Worse than the average :: r2([1, 2, 3], [3, 2, 1]) => -3.0
No spread :: r2([4, 4], [4, 5]) => 0.0
`,
    [
      "What would the silliest model do? Always say the average.",
      "Compare your squared errors with its.",
      "It can be negative: then the average would have been better.",
    ],
    "Squaring the correlation, which is never negative.",
  ),
  /* ------------------------------------------------------------------------- Neural networks */
  problem(
    "dl",
    "easy",
    "dense-forward",
    "One layer, by hand",
    "forward pass",
    "Write `layer(x, weights, biases)`: for each neuron, `max(0, w · x + b)`. `weights` holds one list for each neuron.",
    "def layer(x, weights, biases):",
    `
def layer(x, weights, biases):
    return [max(0, sum(w * v for w, v in zip(row, x)) + b) for row, b in zip(weights, biases)]
`,
    `
Two neurons :: layer([1, 2], [[1, 1], [-3, 1]], [0, 0]) => [3, 0]
---
The bias counts :: layer([0], [[5]], [2]) => [2]
Three inputs, one neuron :: layer([1, 1, 1], [[1, 2, 3]], [-1]) => [5]
`,
    [
      "One neuron: multiply, add up, add the bias.",
      "Then cut off below 0.",
      "Go through weights and biases together.",
    ],
    "Cutting off before adding the bias.",
  ),
  problem(
    "dl",
    "easy",
    "softmax-safe",
    "Scores into chances",
    "softmax",
    "Write `softmax(scores)`: chances that add up to 1, rounded to 4 places. It has to work for scores such as 1000.",
    "def softmax(scores):",
    `
from math import exp


def softmax(scores):
    top = max(scores)
    parts = [exp(s - top) for s in scores]
    return [round(p / sum(parts), 4) for p in parts]
`,
    `
Three scores :: softmax([1.0, 2.0, 3.0]) => [0.09, 0.2447, 0.6652]
Large scores :: softmax([1000.0, 1000.0]) => [0.5, 0.5]
---
Adding the same to all changes nothing :: softmax([5.0, 6.0]) == softmax([0.0, 1.0]) => True
One score :: softmax([-3.0]) => [1.0]
`,
    [
      "exp(1000) overflows. What could you take off first?",
      "Subtract the largest score from all.",
      "Then exp, and divide by the sum.",
    ],
    "Using exp on the raw scores.",
  ),
  problem(
    "dl",
    "medium",
    "count-params",
    "How large is this network?",
    "parameters",
    "Write `parameters(sizes)`: the number of weights and biases of a fully connected network with layers of these sizes, input first.",
    "def parameters(sizes):",
    `
def parameters(sizes):
    return sum(a * b + b for a, b in zip(sizes, sizes[1:]))
`,
    `
A small one :: parameters([3, 4, 2]) => 26
---
Digits :: parameters([784, 128, 10]) => 101770
No layer after the input :: parameters([5]) => 0
`,
    [
      "Each neuron has one weight for each input and one bias.",
      "Between a and b neurons: a·b + b.",
      "Go through neighbouring sizes.",
    ],
    "Forgetting the biases.",
  ),
  problem(
    "dl",
    "medium",
    "backprop-neuron",
    "Backwards through one neuron",
    "backpropagation",
    "One neuron: `z = w·x + b`, `a = sigmoid(z)`, `loss = (a − y)²`. Write `slopes(w, b, x, y)`: `(dloss/dw, dloss/db)`, rounded to 5 places.",
    "def slopes(w, b, x, y):",
    `
from math import exp


def slopes(w, b, x, y):
    a = 1 / (1 + exp(-(w * x + b)))
    d = 2 * (a - y) * a * (1 - a)
    return round(d * x, 5), round(d, 5)
`,
    `
From the middle :: slopes(0.0, 0.0, 2.0, 1.0) => (-0.5, -0.25)
---
An input of 0 teaches the weight nothing :: slopes(0.0, 0.0, 0.0, 0.0) => (0.0, 0.25)
Already sure: hardly any slope :: abs(slopes(10.0, 0.0, 1.0, 0.0)[1]) < 0.001 => True
`,
    [
      "Go backwards: loss to a, a to z, z to w and b.",
      "2(a − y), then a(1 − a), then x or 1.",
      "Multiply along the way. The bias has slope 1.",
    ],
    "Leaving out the slope of the sigmoid.",
  ),
  problem(
    "dl",
    "medium",
    "relu-net-grad",
    "Backwards through a ReLU",
    "backpropagation",
    "Write `back(x, w1, w2, y)` for `h = max(0, w1·x)`, `out = w2·h`, `loss = (out − y)²`: `(dloss/dw1, dloss/dw2)`. Where `w1·x` is 0 or less, the ReLU's slope is 0.",
    "def back(x, w1, w2, y):",
    `
def back(x, w1, w2, y):
    h = max(0, w1 * x)
    d = 2 * (w2 * h - y)
    return d * w2 * (x if w1 * x > 0 else 0), d * h
`,
    `
Both learn :: back(2, 1, 3, 4) => (24, 8)
---
Switched off: neither learns :: back(2, -1, 3, 4) => (0, 0)
Already right :: back(1, 2, 3, 6) => (0, 0)
`,
    [
      "Forward first, and keep h.",
      "Backwards: 2(out − y), then through w2 or h.",
      "Through the ReLU only if it was on.",
    ],
    "Letting the gradient through a ReLU that was off.",
  ),
  problem(
    "dl",
    "medium",
    "momentum",
    "A ball with momentum",
    "optimisers",
    "Write `roll(slope, start, rate, momentum, steps)`: `v = momentum · v − rate · slope(x)`, then `x = x + v`, starting with v = 0. Return x after all steps, rounded to 4 places.",
    "def roll(slope, start, rate, momentum, steps):",
    `
def roll(slope, start, rate, momentum, steps):
    x, v = start, 0.0
    for _ in range(steps):
        v = momentum * v - rate * slope(x)
        x += v
    return round(x, 4)
`,
    `
Without momentum :: roll(lambda x: 2 * x, 1.0, 0.1, 0.0, 2) => 0.64
With momentum, it goes further :: roll(lambda x: 2 * x, 1.0, 0.1, 0.5, 2) => 0.54
---
No steps :: roll(lambda x: x, 3.0, 0.1, 0.9, 0) => 3.0
Flat ground: it stands still :: roll(lambda x: 0, 2.0, 0.1, 0.9, 10) => 2.0
`,
    [
      "Two numbers live on from step to step: the place and the speed.",
      "First the new speed, then the new place.",
      "The slope is taken at the old place.",
    ],
    "Resetting the speed in each step.",
  ),
  problem(
    "dl",
    "hard",
    "adam",
    "Adam, one weight",
    "optimisers",
    "Write `adam(slopes, rate=0.1, b1=0.9, b2=0.999, eps=1e-8)`: start at 0.0 and take one step for each slope in the list, with bias correction. Return the place, rounded to 5 places.",
    "def adam(slopes, rate=0.1, b1=0.9, b2=0.999, eps=1e-8):",
    `
from math import sqrt


def adam(slopes, rate=0.1, b1=0.9, b2=0.999, eps=1e-8):
    x = m = v = 0.0
    for t, g in enumerate(slopes, 1):
        m = b1 * m + (1 - b1) * g
        v = b2 * v + (1 - b2) * g * g
        x -= rate * (m / (1 - b1**t)) / (sqrt(v / (1 - b2**t)) + eps)
    return round(x, 5)
`,
    `
The first step has the size of the rate :: adam([5.0]) => -0.1
Whatever the slope's size :: adam([0.001]) => -0.1
---
Three equal slopes :: adam([2.0, 2.0, 2.0]) => -0.3
Back and forth nearly cancels :: abs(adam([1.0, -1.0])) < 0.11 => True
Nothing to do :: adam([]) => 0.0
`,
    [
      "Two running averages: of the slopes, and of their squares.",
      "Both start at 0, so correct them: divide by 1 − bᵗ.",
      "Count the steps from 1.",
    ],
    "Leaving out the correction, which makes the first steps far too small or large.",
  ),
  problem(
    "dl",
    "easy",
    "dropout-mask",
    "Switch some off",
    "dropout",
    "Write `drop(values, chance, seed)`: with `random.Random(seed)`, one `random()` for each value. Below `chance`, it becomes 0.0. The others are divided by `1 − chance`, so the average stays.",
    "def drop(values, chance, seed):",
    `
import random


def drop(values, chance, seed):
    rnd = random.Random(seed)
    return [0.0 if rnd.random() < chance else v / (1 - chance) for v in values]
`,
    `
Nothing dropped :: drop([1.0, 2.0], 0.0, 1) => [1.0, 2.0]
Half off, the rest doubled :: set(drop([1.0] * 50, 0.5, 3)) => {0.0, 2.0}
---
The average stays about the same :: 0.95 < sum(drop([1.0] * 20000, 0.3, 5)) / 20000 < 1.05 => True
Repeatable :: drop([1, 2, 3], 0.5, 9) == drop([1, 2, 3], 0.5, 9) => True
`,
    [
      "Draw one number for each value.",
      "The survivors get larger to make up for the others.",
      "Divide by the share that stays.",
    ],
    "Not scaling, so the network sees smaller numbers in training than later.",
  ),
  problem(
    "dl",
    "medium",
    "batchnorm",
    "Same scale in every batch",
    "normalisation",
    "Write `normalise(batch, scale=1.0, shift=0.0, eps=1e-5)`: for rows of numbers, each **column** minus its mean, over `√(variance + eps)`, then times `scale` plus `shift`. The variance divides by n. Rounded to 3 places.",
    "def normalise(batch, scale=1.0, shift=0.0, eps=1e-5):",
    `
from math import sqrt


def normalise(batch, scale=1.0, shift=0.0, eps=1e-5):
    columns = []
    for column in zip(*batch):
        mean = sum(column) / len(column)
        var = sum((v - mean) ** 2 for v in column) / len(column)
        columns.append([round(scale * (v - mean) / sqrt(var + eps) + shift, 3) + 0.0 for v in column])
    return [list(row) for row in zip(*columns)]
`,
    `
Two columns, one scale :: normalise([[1, 100], [3, 300]]) => [[-1.0, -1.0], [1.0, 1.0]]
---
Scale and shift are learned afterwards :: normalise([[1], [3]], scale=2.0, shift=5.0) => [[3.0], [7.0]]
A column without spread :: normalise([[4], [4]]) => [[0.0], [0.0]]
`,
    [
      "Work column by column: `zip(*batch)`.",
      "The small eps saves you from dividing by 0.",
      "Turn the columns back into rows at the end.",
    ],
    "Normalising each row. That's layer normalisation.",
  ),
  problem(
    "dl",
    "medium",
    "gradient-check",
    "Can you trust your gradient?",
    "debugging",
    "Write `trust(f, grad, x, h=1e-5)`: compare `grad(x)` (a list) with central differences of `f`. Return the largest relative gap: `|a − b| / max(1e-8, |a| + |b|)`, and `True` if it's below 1e-4: `(gap < 1e-4)`.",
    "def trust(f, grad, x, h=1e-5):",
    `
def trust(f, grad, x, h=1e-5):
    worst = 0.0
    for i, a in enumerate(grad(x)):
        up, down = list(x), list(x)
        up[i] += h
        down[i] -= h
        b = (f(up) - f(down)) / (2 * h)
        worst = max(worst, abs(a - b) / max(1e-8, abs(a) + abs(b)))
    return worst < 1e-4
`,
    `
A right one :: trust(lambda p: p[0] ** 2 + p[1], lambda p: [2 * p[0], 1.0], [3.0, 1.0]) => True
A forgotten factor :: trust(lambda p: p[0] ** 2, lambda p: [p[0]], [3.0]) => False
---
A slope of 0 :: trust(lambda p: 5.0, lambda p: [0.0], [1.0]) => True
One wrong among many :: trust(lambda p: sum(p), lambda p: [1.0, 1.0, 2.0], [1.0, 1.0, 1.0]) => False
`,
    [
      "Measure each slope with a tiny step up and down.",
      "Compare in proportion to their size.",
      "The worst one decides, not the average.",
    ],
    "Comparing the absolute gap, which is always small for small gradients.",
  ),
  problem(
    "dl",
    "hard",
    "tiny-autograd",
    "A number that knows its slope",
    "autograd",
    `Write a class \`Num(value)\` with \`+\` and \`*\` (between two \`Num\`) and a method \`back()\`, which fills \`grad\` of everything that led to it. A number that's used twice adds up both slopes.

Then write \`slopes(f, values)\`: call \`f\` with one \`Num\` for each value and return the list of their slopes.`,
    "def slopes(f, values):",
    `
class Num:
    def __init__(self, value, parents=()):
        self.value, self.parents, self.grad = value, parents, 0.0

    def __add__(self, other):
        return Num(self.value + other.value, ((self, 1.0), (other, 1.0)))

    def __mul__(self, other):
        return Num(self.value * other.value, ((self, other.value), (other, self.value)))

    def back(self):
        order, seen = [], set()

        def visit(node):
            if id(node) not in seen:
                seen.add(id(node))
                for parent, _ in node.parents:
                    visit(parent)
                order.append(node)

        visit(self)
        self.grad = 1.0
        for node in reversed(order):
            for parent, slope in node.parents:
                parent.grad += slope * node.grad


def slopes(f, values):
    nums = [Num(v) for v in values]
    f(*nums).back()
    return [n.grad for n in nums]
`,
    `
A product and a sum :: slopes(lambda a, b, c: a * b + c, [2.0, 3.0, 4.0]) => [3.0, 2.0, 1.0]
---
Used twice :: slopes(lambda a: a * a, [5.0]) => [10.0]
A diamond :: slopes(lambda a, b: (a + b) * (a + b), [1.0, 2.0]) => [6.0, 6.0]
Never used :: slopes(lambda a, b: a + a, [1.0, 9.0]) => [2.0, 0.0]
`,
    [
      "Each result remembers its parents, and the slope towards each.",
      "Go backwards from the result: parents only after everything that uses them.",
      "Add to `grad` and don't replace it.",
    ],
    "Setting the slope in place of adding it, so a number used twice gets half.",
  ),
  problem(
    "dl",
    "medium",
    "rnn-step",
    "Read a word at a time",
    "recurrent networks",
    "Write `read(xs, w, u, b)`: a tiny recurrent network with `h = tanh(w·x + u·h + b)`, starting with h = 0. Return all h, rounded to 4 places.",
    "def read(xs, w, u, b):",
    `
from math import tanh


def read(xs, w, u, b):
    h, out = 0.0, []
    for x in xs:
        h = tanh(w * x + u * h + b)
        out.append(round(h, 4))
    return out
`,
    `
It remembers the first word :: read([1.0, 0.0], 1.0, 1.0, 0.0) => [0.7616, 0.642]
---
Without memory :: read([1.0, 0.0], 1.0, 0.0, 0.0) => [0.7616, 0.0]
Nothing to read :: read([], 1.0, 1.0, 0.0) => []
`,
    [
      "One number lives on from word to word.",
      "Use the old h to make the new one.",
      "Round only what you store and not h itself.",
    ],
    "Going on with the rounded h.",
  ),
  problem(
    "dl",
    "medium",
    "cosine-schedule",
    "Up, then gently down",
    "learning rate",
    "Write `rate(step, top, warm, total)`: rises evenly so that step `warm − 1` has `top` (step 0 has `top / warm`), then falls along a half cosine to 0 at `total`. After that 0. Rounded to 5 places.",
    "def rate(step, top, warm, total):",
    `
from math import cos, pi


def rate(step, top, warm, total):
    if step < warm:
        return round(top * (step + 1) / warm, 5)
    if step >= total:
        return 0.0
    return round(top * 0.5 * (1 + cos(pi * (step - warm) / (total - warm))), 5)
`,
    `
Warming up :: [rate(s, 1.0, 4, 10) for s in (0, 1, 3)] => [0.25, 0.5, 1.0]
Halfway down :: rate(7, 1.0, 4, 10) => 0.5
---
At the end and after it :: [rate(s, 1.0, 4, 10) for s in (10, 50)] => [0.0, 0.0]
Without a warm-up :: rate(0, 0.3, 0, 10) => 0.3
`,
    [
      "Three phases, three answers.",
      "In the second: how far along are you, from 0 to 1?",
      "½(1 + cos(π·t)) goes from 1 to 0.",
    ],
    "Dividing by warm when it's 0.",
  ),
  problem(
    "dl",
    "easy",
    "label-smooth",
    "Not quite so sure",
    "label smoothing",
    "Write `smooth(right, classes, amount)`: the target chances for a class number `right`: everyone gets `amount / classes`, and the right one `1 − amount` on top. Rounded to 4 places.",
    "def smooth(right, classes, amount):",
    `
def smooth(right, classes, amount):
    return [round(amount / classes + (1 - amount) * (i == right), 4) for i in range(classes)]
`,
    `
A tenth given away :: smooth(1, 4, 0.1) => [0.025, 0.925, 0.025, 0.025]
---
Nothing given away :: smooth(0, 3, 0.0) => [1.0, 0.0, 0.0]
They add up to 1 :: round(sum(smooth(2, 5, 0.2)), 6) => 1.0
`,
    [
      "Everyone gets the same small part.",
      "The right one gets the large rest as well.",
      "The right one also takes part in the small shares.",
    ],
    "Giving the small part only to the wrong ones, so it doesn't add up.",
  ),
  problem(
    "dl",
    "medium",
    "clip-norm",
    "Cap the wild step",
    "gradient clipping",
    "Write `clip(grads, limit)`: `grads` is a list of lists. If the length of **all** numbers together is above `limit`, scale all by the same factor so that it's exactly `limit`. Rounded to 4 places.",
    "def clip(grads, limit):",
    `
from math import sqrt


def clip(grads, limit):
    size = sqrt(sum(g * g for row in grads for g in row))
    k = min(1.0, limit / size) if size else 1.0
    return [[round(g * k, 4) for g in row] for row in grads]
`,
    `
Too long :: clip([[3.0], [4.0]], 1.0) => [[0.6], [0.8]]
Short enough :: clip([[0.3, 0.4]], 1.0) => [[0.3, 0.4]]
---
All zeros :: clip([[0.0], [0.0]], 1.0) => [[0.0], [0.0]]
The direction stays :: (lambda c: round(c[0][0] / c[0][1], 3))(clip([[30.0, 60.0]], 2.0)) => 0.5
`,
    [
      "One length for everything together.",
      "The factor is limit ÷ length, and never above 1.",
      "Look out for a length of 0.",
    ],
    "Cutting each number by itself, which changes the direction.",
  ),
  problem(
    "dl",
    "hard",
    "layer-shapes",
    "Will the shapes fit?",
    "shapes, debugging",
    'Layers are `("linear", in, out)`, `("flatten",)` or `("conv", channels_in, channels_out, kernel, stride, padding)`. Write `shape(start, layers)`: the final shape as a tuple, starting from `(channels, height, width)` or `(features,)`. If a layer doesn\'t fit, return `"layer 2: got 1568, wanted 2048"` (counted from 1, comparing the features or channels).',
    "def shape(start, layers):",
    `
def shape(start, layers):
    now = tuple(start)
    for i, layer in enumerate(layers, 1):
        if layer[0] == "flatten":
            size = 1
            for n in now:
                size *= n
            now = (size,)
            continue
        got = now[-1] if layer[0] == "linear" else now[0]
        if got != layer[1]:
            return f"layer {i}: got {got}, wanted {layer[1]}"
        if layer[0] == "linear":
            now = (*now[:-1], layer[2])
        else:
            _, _, out, k, s, p = layer
            now = (out, *[(n + 2 * p - k) // s + 1 for n in now[1:]])
    return now
`,
    `
A small network :: shape((1, 28, 28), [("conv", 1, 32, 3, 2, 1), ("flatten",), ("linear", 6272, 10)]) => (10,)
One that doesn't fit :: shape((1, 28, 28), [("conv", 1, 32, 3, 1, 0), ("flatten",), ("linear", 2048, 10)]) => "layer 3: got 21632, wanted 2048"
---
Wrong channels :: shape((3, 8, 8), [("conv", 1, 4, 3, 1, 1)]) => "layer 1: got 3, wanted 1"
Only linear :: shape((4,), [("linear", 4, 8), ("linear", 8, 2)]) => (2,)
No layers :: shape((5,), []) => (5,)
`,
    [
      "Carry one shape along and change it layer by layer.",
      "Check before you change.",
      "For conv: (n + 2p − k) // s + 1, for height and width.",
    ],
    "Checking after the change, so the message names the wrong number.",
  ),
];
