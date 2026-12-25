import { cell, formula, lab, lesson, list, p, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/** Computer vision, Foundation: images as arrays, filters, and a first classifier, in NumPy. */

export const cvLessons = [
  lesson("ai-cv-1-l1", "An image is an array", 12, [
    p("**Goal:** see a photo as numbers you can slice, average and change."),
    p(
      "A colour image is a 3-D array: height × width × 3 channels (red, green, blue), each usually 0–255. A grayscale image is 2-D. Every computer vision model starts from these numbers.",
    ),
    cell(
      `
import numpy as np
import matplotlib.pyplot as plt

img = np.zeros((6, 8, 3), dtype=np.uint8)
img[:, :4] = [255, 120, 0]      # orange left half
img[2:4, 5:7] = [30, 60, 200]   # a blue square
print(img.shape, img.dtype, img[0, 0])
plt.imshow(img)
`,
      "Make the bottom row white. Which index does that?",
    ),
    quiz(
      "ai-cv-1-l1-q1",
      "What shape is a 224×224 colour image in NumPy (channels last)?",
      ["(224, 224, 3)", "(3, 224)", "(224, 3)"],
      0,
      "Height, width, then the three colour channels.",
    ),
  ]),
  lesson("ai-cv-1-l2", "Grayscale, crops and resizing", 13, [
    p("**Goal:** do the three preprocessing steps every vision pipeline needs."),
    formula(
      "gray = 0.299 R + 0.587 G + 0.114 B",
      "Green counts most because human eyes are most sensitive to it.",
    ),
    list([
      "**Crop** with slicing: `img[top:top + h, left:left + w]`.",
      "**Resize** by sampling rows and columns, or averaging blocks.",
      "**Normalise** to 0–1 floats before a model sees them.",
    ]),
    warn("uint8 arithmetic wraps around: 200 + 100 becomes 44. Convert to float before maths."),
  ]),
  lesson("ai-cv-2-l1", "Convolution: a sliding weighted sum", 15, [
    p("**Goal:** understand the operation every CNN layer is built from."),
    lab(
      "convolution",
      "Slide the kernel to the diagonal bar's edge and compare the edge kernels' responses.",
      "Each output cell is the kernel times the 3×3 patch under it, summed.",
    ),
    steps(
      ["Place", "Put the kernel over a patch of the image."],
      ["Multiply and sum", "Multiply matching numbers and add them up."],
      ["Slide", "Move one pixel and repeat; the outputs form a new image."],
    ),
    tip(
      "Deep learning libraries compute cross-correlation (no kernel flip) and still call it convolution. So do we.",
    ),
  ]),
  lesson("ai-cv-2-l2", "Edges and pooling", 14, [
    p("**Goal:** find edges with Sobel kernels, and shrink feature maps with pooling."),
    cell(
      `
import numpy as np

img = np.zeros((6, 6)); img[:, 3:] = 1.0
kx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]])
out = np.array([[np.sum(img[r:r + 3, c:c + 3] * kx) for c in range(4)] for r in range(4)])
print(out)
`,
      "Rotate the kernel (kx.T). What does it detect now?",
    ),
    p(
      "**Max pooling** keeps the largest value in each 2×2 block, halving height and width while keeping the strongest responses.",
    ),
  ]),
  lesson("ai-cv-3-l1", "From pixels to a prediction", 14, [
    p("**Goal:** build the simplest image classifier and know why CNNs beat it."),
    p(
      "Flatten each image to a vector and compare it to the average image of each class: the nearest average wins. It works on tidy digits and fails when the object moves, because a shifted image is a very different vector. Convolutions fix that by looking for local patterns anywhere.",
    ),
    cell(
      `
import numpy as np

rng = np.random.default_rng(0)
vertical = np.zeros((5, 5)); vertical[:, 2] = 1
horizontal = vertical.T
X = np.array([v + rng.normal(0, 0.2, (5, 5)) for v in [vertical] * 20 + [horizontal] * 20])
y = np.array([0] * 20 + [1] * 20)
centroids = np.array([X[y == k].mean(axis=0).ravel() for k in (0, 1)])
test = horizontal + rng.normal(0, 0.2, (5, 5))
print("predicted class:", np.argmin(((centroids - test.ravel()) ** 2).sum(axis=1)))
`,
      "Shift the test bar one column with np.roll. Does it still work for vertical bars?",
    ),
  ]),
  lesson("ai-cv-3-l2", "Training a CNN on a free GPU", 14, [
    p(
      "**Goal:** know the real workflow: a small CNN in PyTorch, trained on free Colab or Kaggle GPUs.",
    ),
    steps(
      [
        "Data",
        "Load an image dataset, split train/validation, add flips and crops as augmentation.",
      ],
      [
        "Model",
        "Conv → ReLU → pool, twice, then a linear layer; or fine-tune a pretrained ResNet.",
      ],
      ["Train", "Cross-entropy loss, Adam, a few epochs; watch validation accuracy."],
      [
        "Prove it",
        "Save predictions for our held-out images as a CSV and upload it; Witness scores it.",
      ],
    ),
    tip(
      "Colab and Kaggle both give free GPU hours each week. Turn on the GPU in the notebook settings before training.",
    ),
  ]),
];

export const CV_OUTLINE: Outline = {
  foundation: [
    [
      "Images as arrays",
      "Pixels, channels and simple image operations in NumPy.",
      ["ai-cv-1-l1", "ai-cv-1-l2"],
    ],
    [
      "Filters and convolutions",
      "Blur, edges and the kernels CNNs learn.",
      ["ai-cv-2-l1", "ai-cv-2-l2"],
    ],
    [
      "Image classification",
      "A CNN classifier trained on a free GPU.",
      ["ai-cv-3-l1", "ai-cv-3-l2"],
    ],
  ],
  intermediate: OUTLINES.cv.intermediate,
  advanced: OUTLINES.cv.advanced,
};
