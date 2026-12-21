import { p, pyTask, type Built } from "./kit.js";

/** Server only: computer vision tasks, all in NumPy. */

const m = (n: number) => `ai-cv-${n}`;
const NO_CV =
  "check(not ({'cv2', 'PIL', 'skimage', 'scipy', 'torch'} & imports), 'Use NumPy only')";

export const cvBuilt: Built[] = [
  pyTask({
    id: "ai-cv-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Colour to grayscale",
    statement: [
      p(
        "Write `to_gray(img)` for an H×W×3 array. Return an H×W float array using 0.299 R + 0.587 G + 0.114 B.",
      ),
    ],
    starter: `
import numpy as np


def to_gray(img):
    pass
`,
    visible: [
      [
        "A pure red pixel",
        "expect_close(to_gray(np.array([[[255, 0, 0]]], dtype=np.uint8)), [[76.245]])",
      ],
    ],
    hidden: [
      [
        "White stays 255",
        "expect_close(to_gray(np.full((2, 2, 3), 255, dtype=np.uint8)), np.full((2, 2), 255.0))",
      ],
      ["Shape drops the channel", "expect_equal(shape_of(to_gray(np.zeros((4, 7, 3)))), (4, 7))"],
      [
        "No uint8 overflow",
        "expect_close(to_gray(np.array([[[200, 200, 200]]], dtype=np.uint8)), [[200.0]])",
      ],
      ["NumPy only", NO_CV],
    ],
    hints: [
      "Convert to float first.",
      "img @ np.array([0.299, 0.587, 0.114]) weights the last axis.",
      "The result has one less dimension.",
    ],
    solution: `
import numpy as np


def to_gray(img):
    return np.asarray(img, dtype=float) @ np.array([0.299, 0.587, 0.114])
`,
    mistakes: ["Averaging the channels equally", "Doing maths in uint8"],
    tags: ["images", "numpy"],
  }),
  pyTask({
    id: "ai-cv-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Centre crop",
    statement: [
      p(
        "Write `center_crop(img, h, w)` returning the h×w window at the centre of a 2-D or 3-D image. When the margin is odd, put the extra pixel at the bottom and right. Raise `ValueError` if the crop is bigger than the image.",
      ),
    ],
    starter: `
import numpy as np


def center_crop(img, h, w):
    pass
`,
    visible: [
      [
        "A 4×4 to 2×2",
        "img = np.arange(16).reshape(4, 4); expect_equal(center_crop(img, 2, 2).tolist(), [[5, 6], [9, 10]])",
      ],
    ],
    hidden: [
      [
        "Odd margin",
        "img = np.arange(15).reshape(3, 5); expect_equal(center_crop(img, 2, 2).tolist(), [[1, 2], [6, 7]])",
      ],
      [
        "Keeps channels",
        "expect_equal(shape_of(center_crop(np.zeros((10, 10, 3)), 4, 6)), (4, 6, 3))",
      ],
      [
        "Too big",
        `
try:
    center_crop(np.zeros((2, 2)), 3, 1)
except ValueError:
    pass
else:
    check(False, "a crop bigger than the image should raise ValueError")
`,
      ],
    ],
    hints: [
      "top = (H - h) // 2 puts any extra pixel below.",
      "Same for left with widths.",
      "img[top:top + h, left:left + w] keeps any channel axis.",
    ],
    solution: `
import numpy as np


def center_crop(img, h, w):
    H, W = img.shape[:2]
    if h > H or w > W:
        raise ValueError("crop is bigger than the image")
    top = (H - h) // 2
    left = (W - w) // 2
    return img[top:top + h, left:left + w]
`,
    mistakes: ["Rounding the margin up, shifting the crop"],
    tags: ["images", "slicing"],
  }),
  pyTask({
    id: "ai-cv-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Nearest-neighbour resize",
    statement: [
      p(
        "Write `resize_nearest(img, h, w)` for 2-D or 3-D images. Output pixel (r, c) copies input pixel (floor(r · H / h), floor(c · W / w)). Use NumPy indexing, not Python loops over pixels.",
      ),
    ],
    starter: `
import numpy as np


def resize_nearest(img, h, w):
    pass
`,
    visible: [
      [
        "Double a 2×2",
        "img = np.array([[1, 2], [3, 4]]); expect_equal(resize_nearest(img, 4, 4).tolist(), [[1, 1, 2, 2], [1, 1, 2, 2], [3, 3, 4, 4], [3, 3, 4, 4]])",
      ],
    ],
    hidden: [
      [
        "Shrink",
        "img = np.arange(16).reshape(4, 4); expect_equal(resize_nearest(img, 2, 2).tolist(), [[0, 2], [8, 10]])",
      ],
      [
        "Colour images",
        "expect_equal(shape_of(resize_nearest(np.zeros((5, 5, 3)), 3, 7)), (3, 7, 3))",
      ],
      [
        "No pixel loops",
        "check(source.count('for ') == 0, 'Index with arrays of rows and columns instead of looping')",
      ],
    ],
    hints: [
      "rows = (np.arange(h) * H) // h.",
      "cols = (np.arange(w) * W) // w.",
      "img[rows[:, None], cols] picks every pixel at once.",
    ],
    solution: `
import numpy as np


def resize_nearest(img, h, w):
    H, W = img.shape[:2]
    rows = (np.arange(h) * H) // h
    cols = (np.arange(w) * W) // w
    return img[rows[:, None], cols]
`,
    mistakes: ["Rounding instead of flooring, which can index past the end"],
    tags: ["images", "indexing"],
  }),
  pyTask({
    id: "ai-cv-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "2-D convolution, valid",
    statement: [
      p(
        "Write `conv2d(img, kernel)` for 2-D arrays: slide the kernel over every position where it fits completely and return the array of weighted sums (no kernel flip, no padding).",
      ),
    ],
    starter: `
import numpy as np


def conv2d(img, kernel):
    pass
`,
    visible: [
      ["A box sum", "expect_close(conv2d(np.ones((3, 3)), np.ones((2, 2))), np.full((2, 2), 4.0))"],
    ],
    hidden: [
      [
        "Output shape",
        "expect_equal(shape_of(conv2d(np.zeros((6, 5)), np.zeros((3, 3)))), (4, 3))",
      ],
      [
        "No flip",
        "img = np.arange(9).reshape(3, 3); k = np.array([[1, 0], [0, 0]]); expect_close(conv2d(img, k), [[0, 1], [3, 4]])",
      ],
      [
        "Edge kernel",
        "img = np.zeros((3, 4)); img[:, 2:] = 1; k = np.array([[-1, 1]] * 3); expect_close(conv2d(img, k), [[0, 3, 0]])",
      ],
    ],
    hints: [
      "The output is (H − kh + 1) × (W − kw + 1).",
      "Loop over output positions.",
      "np.sum(img[r:r + kh, c:c + kw] * kernel).",
    ],
    solution: `
import numpy as np


def conv2d(img, kernel):
    img = np.asarray(img, dtype=float)
    kernel = np.asarray(kernel, dtype=float)
    kh, kw = kernel.shape
    out = np.zeros((img.shape[0] - kh + 1, img.shape[1] - kw + 1))
    for r in range(out.shape[0]):
        for c in range(out.shape[1]):
            out[r, c] = np.sum(img[r:r + kh, c:c + kw] * kernel)
    return out
`,
    mistakes: ["Off-by-one output size"],
    tags: ["convolution"],
  }),
  pyTask({
    id: "ai-cv-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Sobel edge strength",
    statement: [
      p(
        "Write `edges(img)` returning the Sobel gradient magnitude √(gx² + gy²) of a 2-D image (valid positions only), where gx uses [[-1,0,1],[-2,0,2],[-1,0,1]] and gy is its transpose.",
      ),
    ],
    starter: `
import numpy as np


def edges(img):
    pass
`,
    visible: [
      [
        "A vertical edge",
        "img = np.zeros((3, 4)); img[:, 2:] = 1; expect_close(edges(img), [[4.0, 4.0]])",
      ],
    ],
    hidden: [
      ["Flat image has no edges", "expect_close(edges(np.full((5, 5), 7.0)), np.zeros((3, 3)))"],
      [
        "Diagonal step",
        "img = np.triu(np.ones((4, 4))); r = edges(img); check(r.max() > 0, 'a diagonal edge should respond')",
      ],
      ["Shape", "expect_equal(shape_of(edges(np.zeros((8, 6)))), (6, 4))"],
    ],
    hints: [
      "Write or reuse a valid 2-D convolution.",
      "Apply gx and gy separately.",
      "np.sqrt(gx**2 + gy**2).",
    ],
    solution: `
import numpy as np

GX = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=float)


def conv(img, k):
    h, w = img.shape[0] - 2, img.shape[1] - 2
    return np.array([[np.sum(img[r:r + 3, c:c + 3] * k) for c in range(w)] for r in range(h)]).reshape(h, w)


def edges(img):
    img = np.asarray(img, dtype=float)
    gx = conv(img, GX)
    gy = conv(img, GX.T)
    return np.sqrt(gx ** 2 + gy ** 2)
`,
    mistakes: ["Adding gx and gy instead of combining their squares"],
    tags: ["edges", "convolution"],
  }),
  pyTask({
    id: "ai-cv-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Max pooling",
    statement: [
      p(
        "Write `max_pool(img, size)` for a 2-D array: split it into non-overlapping size×size blocks (drop rows and columns that don't fill a block) and return each block's maximum. No Python loops over blocks.",
      ),
    ],
    starter: `
import numpy as np


def max_pool(img, size):
    pass
`,
    visible: [
      [
        "2×2 pooling",
        "img = np.array([[1, 3, 2, 0], [4, 2, 1, 5], [0, 1, 9, 2], [3, 2, 1, 1]]); expect_equal(max_pool(img, 2).tolist(), [[4, 5], [3, 9]])",
      ],
    ],
    hidden: [
      ["Drops the remainder", "expect_equal(shape_of(max_pool(np.zeros((5, 7)), 2)), (2, 3))"],
      [
        "Size 3",
        "img = np.arange(36).reshape(6, 6); expect_equal(max_pool(img, 3).tolist(), [[14, 17], [32, 35]])",
      ],
      ["No loops", "check('for ' not in source, 'Reshape into blocks and take max over two axes')"],
    ],
    hints: [
      "Trim to H − H % size rows and W − W % size columns.",
      "reshape(h, size, w, size) groups each block.",
      ".max(axis=(1, 3)).",
    ],
    solution: `
import numpy as np


def max_pool(img, size):
    img = np.asarray(img)
    h, w = img.shape[0] // size, img.shape[1] // size
    trimmed = img[: h * size, : w * size]
    return trimmed.reshape(h, size, w, size).max(axis=(1, 3))
`,
    mistakes: ["reshape(h, w, size, size), which mixes up blocks"],
    tags: ["pooling", "numpy"],
  }),
  pyTask({
    id: "ai-cv-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "One-hot labels",
    statement: [
      p(
        "Write `one_hot(labels, n)` returning an array of shape (len(labels), n) with a 1 in each row's label column. Labels outside 0..n−1 raise `ValueError`.",
      ),
    ],
    starter: `
import numpy as np


def one_hot(labels, n):
    pass
`,
    visible: [
      [
        "Three labels",
        "expect_equal(one_hot([0, 2, 1], 3).tolist(), [[1, 0, 0], [0, 0, 1], [0, 1, 0]])",
      ],
    ],
    hidden: [
      ["Empty", "expect_equal(shape_of(one_hot([], 4)), (0, 4))"],
      [
        "Bad label",
        `
try:
    one_hot([3], 3)
except ValueError:
    pass
else:
    check(False, "label 3 with n=3 should raise ValueError")
`,
      ],
    ],
    hints: [
      "np.zeros((len(labels), n)).",
      "out[np.arange(len(labels)), labels] = 1.",
      "Check the labels' range first.",
    ],
    solution: `
import numpy as np


def one_hot(labels, n):
    labels = np.asarray(labels, dtype=int)
    if labels.size and (labels.min() < 0 or labels.max() >= n):
        raise ValueError("label out of range")
    out = np.zeros((len(labels), n))
    out[np.arange(len(labels)), labels] = 1
    return out
`,
    mistakes: ["Negative labels silently wrapping to the last column"],
    tags: ["labels"],
  }),
  pyTask({
    id: "ai-cv-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Confusion matrix",
    statement: [
      p(
        "Write `confusion(y_true, y_pred, n)` returning an n×n integer array where entry [i, j] counts images of class i predicted as class j, and `accuracy(y_true, y_pred)`.",
      ),
    ],
    starter: `
import numpy as np


def confusion(y_true, y_pred, n):
    pass


def accuracy(y_true, y_pred):
    pass
`,
    visible: [
      [
        "Small example",
        "expect_equal(confusion([0, 1, 1, 2], [0, 1, 2, 2], 3).tolist(), [[1, 0, 0], [0, 1, 1], [0, 0, 1]])",
      ],
    ],
    hidden: [
      ["Accuracy", "expect_close(accuracy([0, 1, 1, 2], [0, 1, 2, 2]), 0.75)"],
      [
        "Diagonal sums to correct",
        "c = confusion([1, 1, 0], [1, 1, 0], 2); expect_equal(int(np.trace(c)), 3)",
      ],
      [
        "Unused classes are zero rows",
        "expect_equal(confusion([0], [0], 3).sum(axis=1).tolist(), [1, 0, 0])",
      ],
    ],
    hints: [
      "Start from np.zeros((n, n), dtype=int).",
      "Add 1 at [true, pred] for each pair; np.add.at does it without a loop.",
      "Accuracy is the mean of y_true == y_pred.",
    ],
    solution: `
import numpy as np


def confusion(y_true, y_pred, n):
    out = np.zeros((n, n), dtype=int)
    np.add.at(out, (np.asarray(y_true), np.asarray(y_pred)), 1)
    return out


def accuracy(y_true, y_pred):
    return float(np.mean(np.asarray(y_true) == np.asarray(y_pred)))
`,
    mistakes: ["Swapping rows and columns"],
    tags: ["evaluation"],
  }),
  pyTask({
    id: "ai-cv-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "A nearest-centroid image classifier",
    statement: [
      p(
        "Write `fit(images, labels)` returning a dict from class to its mean flattened image, and `predict(model, images)` returning the class whose centroid is nearest (Euclidean) for each image, ties to the smaller class.",
      ),
    ],
    starter: `
import numpy as np


def fit(images, labels):
    pass


def predict(model, images):
    pass
`,
    visible: [
      [
        "Bars",
        "v = np.zeros((3, 3)); v[:, 1] = 1; h = v.T; m = fit(np.array([v, v, h]), [0, 0, 1]); expect_equal(predict(m, np.array([h, v])), [1, 0])",
      ],
    ],
    hidden: [
      [
        "Centroid is the mean",
        "m = fit(np.array([np.zeros((2, 2)), np.ones((2, 2))]), [5, 5]); expect_close(m[5], np.full(4, 0.5))",
      ],
      [
        "Ties go to the smaller class",
        "m = {0: np.zeros(1), 1: np.full(1, 2.0)}; expect_equal(predict(m, np.ones((1, 1))), [0])",
      ],
      [
        "Returns plain ints",
        "m = {3: np.zeros(1)}; r = predict(m, np.zeros((2, 1))); check(all(type(x) is int for x in r), 'return Python ints')",
      ],
    ],
    hints: [
      "Flatten with images.reshape(len(images), -1).",
      "Group by label and take the mean.",
      "For prediction, compare distances to every centroid in sorted class order.",
    ],
    solution: `
import numpy as np


def fit(images, labels):
    X = np.asarray(images, dtype=float).reshape(len(images), -1)
    labels = np.asarray(labels)
    return {int(k): X[labels == k].mean(axis=0) for k in np.unique(labels)}


def predict(model, images):
    X = np.asarray(images, dtype=float).reshape(len(images), -1)
    classes = sorted(model)
    C = np.array([model[k] for k in classes])
    d = ((X[:, None, :] - C[None, :, :]) ** 2).sum(axis=2)
    return [int(classes[i]) for i in d.argmin(axis=1)]
`,
    mistakes: ["Comparing images without flattening"],
    tags: ["classification"],
  }),
];
