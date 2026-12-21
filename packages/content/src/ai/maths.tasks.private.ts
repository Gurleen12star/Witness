import { formula, p, pyTask, type Built } from "./kit.js";

/** Server only: the tasks of this course, with their hidden checks and solutions. */

const m = (n: number) => `ai-mth-${n}`;
const NO_LINALG =
  "check('linalg' not in source and 'norm(' not in source.replace('def norm(', ''), 'Write it with arithmetic, without np.linalg')";

export const mathsBuilt: Built[] = [
  pyTask({
    id: "ai-mth-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "The length of a vector",
    statement: [
      p(
        "Write `norm(v)` that returns the Euclidean length of a vector (a list or NumPy array) as a float, using arithmetic rather than `np.linalg`.",
      ),
      formula("‖v‖ = √(v₁² + … + vₙ²)"),
    ],
    examples: [{ input: "norm([3, 4])", output: "5.0" }],
    starter: `
import numpy as np


def norm(v):
    pass
`,
    visible: [
      ["(3, 4) has length 5", "expect_close(norm([3, 4]), 5.0)"],
      ["Written with arithmetic", NO_LINALG],
    ],
    hidden: [
      ["Works in many dimensions", "expect_close(norm([1, 2, 2, 4]), 5.0)"],
      ["The zero vector has length 0", "expect_close(norm([0, 0, 0]), 0.0)"],
      ["Takes a NumPy array", "expect_close(norm(np.array([6.0, 8.0])), 10.0)"],
      ["Negative parts count", "expect_close(norm([-3, -4]), 5.0)"],
    ],
    hints: [
      "Square each part, add the squares, then take the square root.",
      "np.asarray(v, dtype=float) lets you treat lists and arrays the same way.",
      "float(np.sqrt(np.sum(x ** 2))) once x is an array.",
    ],
    solution: `
import numpy as np


def norm(v):
    x = np.asarray(v, dtype=float)
    return float(np.sqrt(np.sum(x ** 2)))
`,
    mistakes: [
      "Forgetting the square root.",
      "Adding absolute values (that's the Manhattan length).",
      "Using np.linalg.norm when asked to write it.",
    ],
    tags: ["vectors", "norms"],
  }),
  pyTask({
    id: "ai-mth-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Two ways to measure distance",
    statement: [
      p(
        "Write `euclidean(a, b)` and `manhattan(a, b)` for two vectors of the same length. If the lengths differ, both raise `ValueError`.",
      ),
      formula("euclidean = √Σ(aᵢ − bᵢ)²     manhattan = Σ|aᵢ − bᵢ|"),
    ],
    examples: [
      { input: "euclidean([1, 2], [4, 6])", output: "5.0" },
      { input: "manhattan([1, 2], [4, 6])", output: "7.0" },
    ],
    starter: `
import numpy as np


def euclidean(a, b):
    pass


def manhattan(a, b):
    pass
`,
    visible: [
      ["Euclidean distance is 5", "expect_close(euclidean([1, 2], [4, 6]), 5.0)"],
      ["Manhattan distance is 7", "expect_close(manhattan([1, 2], [4, 6]), 7.0)"],
    ],
    hidden: [
      [
        "Different lengths raise ValueError",
        `
for f in (euclidean, manhattan):
    try:
        f([1, 2], [1, 2, 3])
    except ValueError:
        continue
    check(False, f"{f.__name__} should raise ValueError for different lengths", expected="ValueError", got="no error")
`,
      ],
      [
        "A point is 0 from itself",
        "expect_close([euclidean([5, 5], [5, 5]), manhattan([5, 5], [5, 5])], [0.0, 0.0])",
      ],
      [
        "Distance is symmetric",
        "expect_close(euclidean([0, 3], [4, 0]), euclidean([4, 0], [0, 3]))",
      ],
      [
        "Three dimensions",
        "expect_close([euclidean([1, 1, 1], [2, 3, 3]), manhattan([1, 1, 1], [2, 3, 3])], [3.0, 5.0])",
      ],
    ],
    hints: [
      "Both start the same way: the difference a - b, part by part.",
      "Compare len(a) and len(b) first, and raise if they differ.",
      "Euclidean: sqrt of the sum of squared differences. Manhattan: sum of absolute differences.",
    ],
    solution: `
import numpy as np


def _diff(a, b):
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    if a.shape != b.shape:
        raise ValueError("vectors must have the same length")
    return a - b


def euclidean(a, b):
    return float(np.sqrt(np.sum(_diff(a, b) ** 2)))


def manhattan(a, b):
    return float(np.sum(np.abs(_diff(a, b))))
`,
    mistakes: [
      "Forgetting abs in the Manhattan distance, so differences cancel.",
      "Not checking the lengths, so NumPy broadcasting gives a wrong answer silently.",
    ],
    tags: ["vectors", "distance"],
  }),
  pyTask({
    id: "ai-mth-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Nearest neighbour, without a loop",
    statement: [
      p(
        "Write `nearest(query, points)` where `points` is an (n × d) array and `query` has d parts. Return the **index** of the row closest to the query by Euclidean distance; on a tie, the smallest index.",
      ),
      p(
        "Then write `k_nearest(query, points, k)` returning the indices of the k closest rows, closest first (ties by smallest index). Use NumPy on whole arrays: no Python loop over the rows.",
      ),
    ],
    examples: [
      {
        input: "nearest([1, 2], [[1, 1], [4, 5], [0, 3]])",
        output: "0",
        explanation: "Row 0 is 1 away; row 2 is √2 away.",
      },
    ],
    starter: `
import numpy as np


def nearest(query, points):
    pass


def k_nearest(query, points, k):
    pass
`,
    visible: [
      ["Finds the closest row", "expect_equal(nearest([1, 2], [[1, 1], [4, 5], [0, 3]]), 0)"],
      [
        "The three closest, in order",
        "expect_equal(list(k_nearest([0, 0], [[3, 3], [1, 0], [0, 2], [5, 5]], 3)), [1, 2, 0])",
      ],
    ],
    hidden: [
      ["A tie goes to the smallest index", "expect_equal(nearest([0, 0], [[1, 0], [0, 1]]), 0)"],
      [
        "Ties in k_nearest go by index",
        "expect_equal(list(k_nearest([0, 0], [[0, 1], [1, 0], [2, 2]], 2)), [0, 1])",
      ],
      [
        "Returns plain ints",
        "check(isinstance(nearest([0, 0], [[1, 1]]), int), got=type(nearest([0, 0], [[1, 1]])).__name__, expected='int')",
      ],
      [
        "Fast on 200,000 points",
        `
import time
rng = np.random.default_rng(1)
pts = rng.normal(size=(200000, 8))
q = pts[12345] + 1e-9
start = time.perf_counter()
found = nearest(q, pts)
check(found == 12345, got=found, expected=12345)
check(time.perf_counter() - start < 1.0, 'Too slow: compute every distance at once with NumPy, no loop')
`,
      ],
      [
        "k larger than n gives every row",
        "expect_equal(sorted(k_nearest([0, 0], [[1, 1], [2, 2]], 5)), [0, 1])",
      ],
    ],
    hints: [
      "points - query subtracts the query from every row at once.",
      "Square, then sum along axis=1 to get one squared distance per row. (No need for the square root to compare.)",
      "np.argmin gives the first smallest; np.argsort(d, kind='stable')[:k] keeps ties in index order.",
    ],
    solution: `
import numpy as np


def _sq_distances(query, points):
    pts = np.asarray(points, dtype=float)
    q = np.asarray(query, dtype=float)
    return ((pts - q) ** 2).sum(axis=1)


def nearest(query, points):
    return int(np.argmin(_sq_distances(query, points)))


def k_nearest(query, points, k):
    d = _sq_distances(query, points)
    return [int(i) for i in np.argsort(d, kind="stable")[:k]]
`,
    mistakes: [
      "Looping over rows in Python, which is far too slow for large n.",
      "Summing along the wrong axis, giving one number per feature instead of per row.",
      "Using an unstable sort so ties come back in random order.",
    ],
    tags: ["vectors", "broadcasting", "knn"],
  }),
  pyTask({
    id: "ai-mth-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Dot product by hand",
    statement: [
      p(
        "Write `dot(a, b)`: multiply matching parts and add them, without `np.dot`, `@` or `np.inner`. Different lengths raise `ValueError`.",
      ),
    ],
    examples: [{ input: "dot([2, 1], [1, 3])", output: "5.0" }],
    starter: `
def dot(a, b):
    pass
`,
    visible: [
      ["(2, 1) · (1, 3) = 5", "expect_close(dot([2, 1], [1, 3]), 5.0)"],
      [
        "Written by hand",
        "check('@' not in source and 'np.dot' not in source and 'inner' not in source, 'Multiply and add yourself')",
      ],
    ],
    hidden: [
      ["Perpendicular vectors give 0", "expect_close(dot([1, 0], [0, 7]), 0.0)"],
      [
        "Opposite vectors are negative",
        "check(dot([1, 1], [-1, -1]) < 0, got=dot([1, 1], [-1, -1]))",
      ],
      [
        "Different lengths raise ValueError",
        `
try:
    dot([1], [1, 2])
except ValueError:
    pass
else:
    check(False, 'dot([1], [1, 2]) should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      ["Many dimensions", "expect_close(dot([1, 2, 3, 4], [4, 3, 2, 1]), 20.0)"],
    ],
    hints: [
      "Walk both lists together with zip.",
      "Multiply each pair and keep a running total.",
      "sum(x * y for x, y in zip(a, b)), after checking the lengths match.",
    ],
    solution: `
def dot(a, b):
    if len(a) != len(b):
        raise ValueError("vectors must have the same length")
    return float(sum(x * y for x, y in zip(a, b)))
`,
    mistakes: [
      "Not checking lengths: zip silently stops at the shorter list.",
      "Multiplying the sums instead of summing the products.",
    ],
    tags: ["vectors", "dot product"],
  }),
  pyTask({
    id: "ai-mth-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Cosine similarity",
    statement: [
      p(
        "Write `cosine(a, b)`: the dot product divided by both lengths, a number from −1 to 1. If either vector is all zeros, return `0.0`.",
      ),
      formula("cos(a, b) = (a · b) / (‖a‖ ‖b‖)"),
    ],
    examples: [
      {
        input: "cosine([1, 0], [5, 0])",
        output: "1.0",
        explanation: "Same direction, whatever the length.",
      },
      { input: "cosine([1, 0], [0, 2])", output: "0.0" },
    ],
    starter: `
import numpy as np


def cosine(a, b):
    pass
`,
    visible: [
      ["Same direction gives 1", "expect_close(cosine([1, 0], [5, 0]), 1.0)"],
      ["Right angle gives 0", "expect_close(cosine([1, 0], [0, 2]), 0.0)"],
    ],
    hidden: [
      ["Opposite gives -1", "expect_close(cosine([1, 2], [-2, -4]), -1.0)"],
      ["A zero vector gives 0.0, not an error", "expect_close(cosine([0, 0], [1, 2]), 0.0)"],
      ["Length doesn't matter", "expect_close(cosine([1, 2, 3], [10, 20, 30]), 1.0)"],
      ["A real value", "expect_close(cosine([1, 1], [1, 0]), 2 ** -0.5)"],
      ["Returns a float", "check(isinstance(cosine([1, 0], [1, 1]), float))"],
    ],
    hints: [
      "You need three numbers: a · b, the length of a, the length of b.",
      "If either length is 0, return 0.0 before dividing.",
      "With arrays: float(a @ b / (np.sqrt(a @ a) * np.sqrt(b @ b))).",
    ],
    solution: `
import numpy as np


def cosine(a, b):
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    na, nb = np.sqrt(a @ a), np.sqrt(b @ b)
    if na == 0 or nb == 0:
        return 0.0
    return float(a @ b / (na * nb))
`,
    mistakes: [
      "Dividing by zero for a zero vector.",
      "Dividing by the product of the squared lengths (forgetting the square roots).",
    ],
    tags: ["vectors", "similarity", "search"],
  }),
  pyTask({
    id: "ai-mth-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Rank documents for a query",
    statement: [
      p(
        "You have a query vector and a matrix of document vectors, one row each. Write `rank(query, docs, k)` returning the indices of the `k` most similar documents by cosine similarity, most similar first; ties by smallest index. Rows that are all zeros score 0.",
      ),
      p(
        "Also write `project(a, b)`: the projection of a onto b (raise `ValueError` if b is all zeros).",
      ),
      formula("proj_b(a) = ((a · b) / (b · b)) b"),
    ],
    examples: [
      { input: "rank([1, 1, 0], [[3, 2, 0], [0, 0, 5], [1, 0.5, 0.5]], 2)", output: "[0, 2]" },
      { input: "project([2, 2], [1, 0])", output: "[2.0, 0.0]" },
    ],
    starter: `
import numpy as np


def rank(query, docs, k):
    pass


def project(a, b):
    pass
`,
    visible: [
      [
        "Ranks the two best documents",
        "expect_equal(list(rank([1, 1, 0], [[3, 2, 0], [0, 0, 5], [1, 0.5, 0.5]], 2)), [0, 2])",
      ],
      ["Projects onto the x axis", "expect_close(project([2, 2], [1, 0]), [2.0, 0.0])"],
    ],
    hidden: [
      [
        "A zero document doesn't break ranking",
        "expect_equal(list(rank([1, 0], [[0, 0], [1, 1]], 2)), [1, 0])",
      ],
      ["Ties go by index", "expect_equal(list(rank([1, 0], [[2, 0], [5, 0], [0, 1]], 2)), [0, 1])"],
      [
        "Length doesn't change a document's rank",
        "expect_equal(list(rank([1, 2], [[1, 2], [100, 200.5]], 1)), [0])",
      ],
      [
        "Projection onto a zero vector raises ValueError",
        `
try:
    project([1, 1], [0, 0])
except ValueError:
    pass
else:
    check(False, 'project onto zero should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      ["Projection of a onto itself is a", "expect_close(project([3, 4], [3, 4]), [3.0, 4.0])"],
      [
        "The leftover is at right angles to b",
        "a = np.array([3.0, 1.0]); b = np.array([1.0, 2.0]); r = a - np.asarray(project(a, b)); expect_close(float(r @ b), 0.0)",
      ],
    ],
    hints: [
      "Score every document at once: docs @ query gives all the dot products.",
      "Divide by the row lengths times the query's length, putting 0 where a row length is 0 (np.where helps).",
      "Sort the negated scores with kind='stable' so ties keep index order; projection is (a·b)/(b·b) times b.",
    ],
    solution: `
import numpy as np


def rank(query, docs, k):
    d = np.asarray(docs, dtype=float)
    q = np.asarray(query, dtype=float)
    lengths = np.sqrt((d ** 2).sum(axis=1)) * np.sqrt(q @ q)
    dots = d @ q
    scores = np.where(lengths > 0, dots / np.where(lengths > 0, lengths, 1.0), 0.0)
    return [int(i) for i in np.argsort(-scores, kind="stable")[:k]]


def project(a, b):
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    bb = b @ b
    if bb == 0:
        raise ValueError("cannot project onto a zero vector")
    return (a @ b / bb) * b
`,
    mistakes: [
      "Ranking by dot product instead of cosine, which favours long documents.",
      "Dividing by zero for empty documents.",
      "Sorting ascending, so the worst match comes first.",
    ],
    tags: ["similarity", "search", "projection"],
  }),
  pyTask({
    id: "ai-mth-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Move a set of points",
    statement: [
      p(
        "Write `transform(M, points)` where `M` is a 2 × 2 matrix and `points` is an (n × 2) array, one point per row. Return the (n × 2) array of moved points: each point p becomes M·p.",
      ),
    ],
    examples: [
      {
        input: "transform([[2, 0], [0, 0.5]], [[1, 1], [2, -1]])",
        output: "[[2.0, 0.5], [4.0, -0.5]]",
      },
    ],
    starter: `
import numpy as np


def transform(M, points):
    pass
`,
    visible: [
      [
        "Stretch x and squash y",
        "expect_close(transform([[2, 0], [0, 0.5]], [[1, 1], [2, -1]]), [[2.0, 0.5], [4.0, -0.5]])",
      ],
    ],
    hidden: [
      [
        "The identity changes nothing",
        "expect_close(transform([[1, 0], [0, 1]], [[3, 4]]), [[3.0, 4.0]])",
      ],
      [
        "A 90 degree turn",
        "expect_close(transform([[0, -1], [1, 0]], [[1, 0], [0, 1]]), [[0.0, 1.0], [-1.0, 0.0]])",
      ],
      [
        "Keeps the shape (n x 2)",
        "expect_equal(shape_of(transform([[1, 0], [0, 1]], np.zeros((5, 2)))), (5, 2))",
      ],
      ["A shear", "expect_close(transform([[1, 1], [0, 1]], [[0, 2]]), [[2.0, 2.0]])"],
    ],
    hints: [
      "M·p for one point p is M @ p. You want that for every row.",
      "Rows times a matrix: points @ M.T does every point at once.",
      "np.asarray both, then return np.asarray(points) @ np.asarray(M).T.",
    ],
    solution: `
import numpy as np


def transform(M, points):
    M = np.asarray(M, dtype=float)
    P = np.asarray(points, dtype=float)
    return P @ M.T
`,
    mistakes: [
      "Writing points @ M, which applies the transpose of M.",
      "Looping over points instead of one matrix product.",
    ],
    tags: ["matrices", "transformations"],
  }),
  pyTask({
    id: "ai-mth-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Rotation matrices",
    statement: [
      p(
        "Write `rotation(degrees)` returning the 2 × 2 matrix that turns points anticlockwise by that angle. Then write `turn(points, degrees)` that rotates an (n × 2) array of points.",
      ),
      formula("R(θ) = [cos θ  −sin θ;  sin θ  cos θ]"),
    ],
    examples: [{ input: "turn([[1, 0]], 90)", output: "[[0.0, 1.0]]" }],
    starter: `
import numpy as np


def rotation(degrees):
    pass


def turn(points, degrees):
    pass
`,
    visible: [
      [
        "A quarter turn sends (1, 0) to (0, 1)",
        "expect_close(turn([[1, 0]], 90), [[0.0, 1.0]], tol=1e-9)",
      ],
      ["rotation(0) is the identity", "expect_close(rotation(0), [[1.0, 0.0], [0.0, 1.0]])"],
    ],
    hidden: [
      [
        "A half turn flips the point",
        "expect_close(turn([[2, 3]], 180), [[-2.0, -3.0]], tol=1e-9)",
      ],
      [
        "Rotation keeps lengths",
        "p = turn([[3, 4]], 37); expect_close(float(np.sqrt((np.asarray(p) ** 2).sum())), 5.0)",
      ],
      [
        "Two turns add up",
        "expect_close(np.asarray(rotation(30)) @ np.asarray(rotation(60)), rotation(90), tol=1e-9)",
      ],
      [
        "Negative angles turn clockwise",
        "expect_close(turn([[0, 1]], -90), [[1.0, 0.0]], tol=1e-9)",
      ],
    ],
    hints: [
      "np.cos and np.sin take radians: convert with np.radians(degrees).",
      "Build the matrix row by row from cos and sin.",
      "turn is just your transform from the easy task, with rotation(degrees) as M.",
    ],
    solution: `
import numpy as np


def rotation(degrees):
    t = np.radians(degrees)
    return np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])


def turn(points, degrees):
    return np.asarray(points, dtype=float) @ rotation(degrees).T
`,
    mistakes: [
      "Passing degrees straight to np.cos.",
      "Putting the minus sign on the wrong sine, which rotates clockwise.",
    ],
    tags: ["matrices", "rotation"],
  }),
  pyTask({
    id: "ai-mth-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Matrix multiplication by hand",
    statement: [
      p(
        "Write `matmul(A, B)` for lists of lists, without NumPy's `@`, `dot` or `matmul`: each entry is row i of A dotted with column j of B. If the inner sizes don't match, raise `ValueError`.",
      ),
      formula("(AB)ᵢⱼ = Σₖ Aᵢₖ Bₖⱼ"),
    ],
    examples: [
      { input: "matmul([[1, 2], [3, 4]], [[5, 6], [7, 8]])", output: "[[19, 22], [43, 50]]" },
    ],
    starter: `
def matmul(A, B):
    pass
`,
    visible: [
      [
        "A 2 x 2 product",
        "expect_close(matmul([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]])",
      ],
      [
        "Written by hand",
        "check('@' not in source and 'dot' not in source and 'matmul(' not in source.replace('def matmul(', ''), 'Multiply with loops or comprehensions')",
      ],
    ],
    hidden: [
      [
        "Shapes (2x3)(3x1) give (2x1)",
        "expect_close(matmul([[1, 2, 3], [4, 5, 6]], [[1], [0], [2]]), [[7], [16]])",
      ],
      [
        "Mismatched sizes raise ValueError",
        `
try:
    matmul([[1, 2]], [[1, 2]])
except ValueError:
    pass
else:
    check(False, '(1x2)(1x2) should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      [
        "Matches NumPy on random matrices",
        `
import numpy as np
rng = np.random.default_rng(3)
A = rng.integers(-5, 5, size=(4, 3)).tolist()
B = rng.integers(-5, 5, size=(3, 5)).tolist()
expect_close(matmul(A, B), (np.array(A) @ np.array(B)).tolist())
`,
      ],
      [
        "Order matters",
        "check(matmul([[0, 1], [0, 0]], [[0, 0], [1, 0]]) != matmul([[0, 0], [1, 0]], [[0, 1], [0, 0]]))",
      ],
    ],
    hints: [
      "The result has as many rows as A and as many columns as B.",
      "Column j of B is [row[j] for row in B].",
      "Check len(A[0]) == len(B); then each entry is sum(A[i][k] * B[k][j] for k in range(len(B))).",
    ],
    solution: `
def matmul(A, B):
    if not A or not B or len(A[0]) != len(B):
        raise ValueError("inner sizes must match")
    cols = len(B[0])
    return [[sum(A[i][k] * B[k][j] for k in range(len(B))) for j in range(cols)] for i in range(len(A))]
`,
    mistakes: [
      "Dotting rows of A with rows of B.",
      "Getting the result's shape backwards.",
      "Not checking the inner sizes.",
    ],
    tags: ["matrices", "multiplication"],
  }),
];
