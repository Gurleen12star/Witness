import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import type { Outline } from "./outlines.js";

/**
 * Maths for ML, Foundation: vectors, dot products and matrices. Each idea is felt in a lab first,
 * then written as a formula, then written as code; the tasks build the pieces k-NN, search and
 * neural networks are made of.
 */

export const mathsLessons = [
  lesson("ai-mth-1-l1", "A data point is a vector", 14, [
    p("**Goal:** see a row of data as an arrow in space, and add, scale and measure arrows."),
    p(
      'A flat described by its area (in hundreds of square feet) and its age (in years) is two numbers, say (12, 5). Draw it as an arrow from the origin to that point and you have a **vector**. A model never sees "a flat"; it sees this arrow. With 50 features it\'s an arrow in 50 dimensions, and the maths is exactly the same as in two.',
    ),
    lab(
      "vectors",
      "Drag the two arrows. Watch how their sum is the arrow you get by walking one, then the other.",
      "Vectors add tip to tail; scaling stretches an arrow without turning it.",
    ),
    list([
      "**Adding** two vectors adds them component by component: (12, 5) + (3, 1) = (15, 6).",
      "**Scaling** multiplies every component: 2 × (12, 5) = (24, 10), the same direction, twice as long.",
      "**Length** (the norm) comes from Pythagoras.",
    ]),
    formula(
      "‖v‖ = √(v₁² + v₂² + … + vₙ²)",
      "The length of a vector: square each part, add, take the square root.",
    ),
    py(`
import numpy as np

flat = np.array([12.0, 5.0])
other = np.array([3.0, 1.0])
print(flat + other)            # [15.  6.]
print(2 * flat)                # [24. 10.]
print(np.sqrt(np.sum(flat ** 2)))   # 13.0
`),
    tip(
      "NumPy does arithmetic on whole arrays at once: `flat ** 2` squares every part. You'll never loop over the parts of a vector again.",
    ),
  ]),
  lesson("ai-mth-1-l2", "Distance: how alike are two rows?", 13, [
    p(
      "**Goal:** measure how far apart two data points are, two ways, and use it to find a nearest neighbour.",
    ),
    p(
      'The distance between two points is the length of the arrow from one to the other, ‖a − b‖. This one number powers recommendation ("people like you"), duplicate detection and the k-nearest-neighbours classifier.',
    ),
    formula("d(a, b) = √Σ (aᵢ − bᵢ)²", "Euclidean distance: as the crow flies."),
    formula("d₁(a, b) = Σ |aᵢ − bᵢ|", "Manhattan distance: as a taxi drives on a grid of streets."),
    p(
      "To find the nearest point to a query among many, you don't loop: subtract the query from every row at once (NumPy repeats it down the rows), square, sum along each row, and take the smallest.",
    ),
    cell(
      `
import numpy as np

points = np.array([[1.0, 1.0], [4.0, 5.0], [0.0, 3.0]])
query = np.array([1.0, 2.0])
distances = np.sqrt(((points - query) ** 2).sum(axis=1))
print(distances.round(3))
print("Nearest is row", int(np.argmin(distances)))
`,
      "Move the query to (4, 4) and run it. Which row is nearest now?",
    ),
    warn(
      "Features on different scales distort distance: a salary in rupees swamps an age in years. That's why you scale features before k-NN.",
    ),
    quiz(
      "ai-mth-1-l2-q1",
      "Area in square feet ranges 300 to 3000; bedrooms range 1 to 4. Without scaling, which feature decides the Euclidean distance between two flats?",
      ["Bedrooms", "Area", "Both equally", "Neither"],
      1,
      "Differences in area are in the hundreds, differences in bedrooms at most 3, so area dominates the sum of squares.",
    ),
  ]),
  lesson("ai-mth-2-l1", "The dot product: how much two arrows agree", 15, [
    p(
      "**Goal:** compute a dot product two ways and read what it says about the angle between two vectors.",
    ),
    p(
      "Multiply matching parts and add them up: that's the dot product. It's the single most used operation in machine learning: every neuron, every attention score and every linear model is a dot product.",
    ),
    formula("a · b = a₁b₁ + a₂b₂ + … + aₙbₙ = ‖a‖ ‖b‖ cos θ"),
    lab(
      "dot-product",
      "Turn the second arrow. When is the dot product zero? When is it negative?",
      "The dot product is largest when the arrows point the same way, zero at right angles and negative when they oppose.",
    ),
    list([
      "Same direction: cos θ = 1, the dot product is as big as it can be.",
      "At right angles: cos θ = 0, the dot product is 0. The vectors share nothing.",
      "Opposite: cos θ = −1, it's as negative as it can be.",
    ]),
    py(`
import numpy as np

a = np.array([2.0, 1.0])
b = np.array([1.0, 3.0])
print(sum(x * y for x, y in zip(a, b)))   # 5.0, by hand
print(a @ b)                              # 5.0, the NumPy way
`),
  ]),
  lesson("ai-mth-2-l2", "Cosine similarity and projection: the maths of search", 15, [
    p(
      "**Goal:** compare documents by direction rather than length, and split a vector into the part along another.",
    ),
    p(
      "A long review and a short review about the same phone point the same way but differ in length. Divide the dot product by both lengths and you're left with cos θ alone: the **cosine similarity**, from −1 to 1. Semantic search, recommendation and RAG all rank by it.",
    ),
    formula("cos(a, b) = (a · b) / (‖a‖ ‖b‖)"),
    p(
      "A **projection** answers \"how much of a points along b?\". It's the shadow a casts on the line through b, and it's how PCA squeezes data onto fewer directions.",
    ),
    formula("proj_b(a) = ((a · b) / (b · b)) b"),
    cell(
      `
import numpy as np

query = np.array([1.0, 1.0, 0.0])          # counts of: "battery", "camera", "price"
docs = np.array([[3.0, 2.0, 0.0],          # a long review about battery and camera
                 [0.0, 0.0, 5.0],          # a review only about price
                 [1.0, 0.5, 0.5]])
norms = np.linalg.norm(docs, axis=1) * np.linalg.norm(query)
scores = docs @ query / norms
print(scores.round(3))
print("Best match: document", int(np.argmax(scores)))
`,
      "This is search in five lines. Change the query to care only about price.",
    ),
    tip(
      "A zero vector has no direction, so its cosine similarity is undefined. In code, return 0.0 for it rather than dividing by zero.",
    ),
  ]),
  lesson("ai-mth-3-l1", "A matrix moves space", 15, [
    p(
      "**Goal:** read a 2 × 2 matrix as a movement of the whole plane: where it sends the two unit arrows.",
    ),
    p(
      "Multiply a matrix by a vector and you get a new vector. Do it to every point of the plane and the plane moves: it can stretch, squash, rotate or flip. The trick to reading any matrix: its **columns** are where the unit arrows (1, 0) and (0, 1) land.",
    ),
    lab(
      "matrix-transform",
      "Move the four sliders. Can you make a matrix that rotates by 90 degrees? One that squashes everything onto a line?",
      "The grid shows where every point goes; the coloured arrows are the matrix's columns.",
    ),
    formula("[a b; c d] · (x, y) = (a·x + b·y, c·x + d·y)"),
    steps(
      ["Rotation", "[cos θ −sin θ; sin θ cos θ] turns every point by θ and keeps lengths."],
      ["Scaling", "[s 0; 0 t] stretches x by s and y by t."],
      [
        "Squash",
        "If one column is a multiple of the other, the plane collapses onto a line. Information is lost and can't be undone.",
      ],
    ),
    py(`
import numpy as np

M = np.array([[2.0, 0.0],
              [0.0, 0.5]])       # stretch x, squash y
points = np.array([[1.0, 1.0], [2.0, -1.0]])
print(points @ M.T)              # each row is a moved point
`),
    tip(
      "A layer of a neural network is a matrix followed by a bend (the activation). Stacking layers moves and bends space until the classes come apart.",
    ),
  ]),
  lesson("ai-mth-3-l2", "Multiplying matrices: one movement after another", 14, [
    p("**Goal:** multiply matrices by hand, know when shapes allow it, and see why order matters."),
    p(
      "Doing transformation B and then A is the same as doing the single transformation A·B. Each entry of the product is a dot product: row i of A with column j of B.",
    ),
    formula("(AB)ᵢⱼ = Σₖ Aᵢₖ Bₖⱼ", "Row i of A, dotted with column j of B."),
    list([
      "An (m × n) matrix times an (n × p) matrix gives (m × p). The inner sizes must match.",
      "Order matters: rotating then stretching is not stretching then rotating. In general AB ≠ BA.",
    ]),
    cell(
      `
import numpy as np

rotate = np.array([[0.0, -1.0], [1.0, 0.0]])   # 90 degrees
stretch = np.array([[2.0, 0.0], [0.0, 1.0]])
print("stretch, then rotate:\\n", rotate @ stretch)
print("rotate, then stretch:\\n", stretch @ rotate)
`,
      "Different results: order matters. Try two stretches instead; do they commute?",
    ),
    quiz(
      "ai-mth-3-l2-q1",
      "A batch of 32 images, each flattened to 784 numbers, goes through a layer with weights of shape (784, 128). What shape comes out?",
      ["(784, 128)", "(32, 128)", "(128, 32)", "(32, 784)"],
      1,
      "(32 × 784) times (784 × 128): the inner 784s match and disappear, leaving 32 rows of 128 features.",
    ),
  ]),
];

export const MATHS_OUTLINE: Outline = {
  foundation: [
    [
      "Vectors: data as arrows",
      "Adding, scaling and measuring vectors; distance and nearest neighbours.",
      ["ai-mth-1-l1", "ai-mth-1-l2"],
    ],
    [
      "Dot products and similarity",
      "Angles, cosine similarity and projections: the maths of search.",
      ["ai-mth-2-l1", "ai-mth-2-l2"],
    ],
    [
      "Matrices as transformations",
      "A matrix moves space; multiplying matrices chains movements.",
      ["ai-mth-3-l1", "ai-mth-3-l2"],
    ],
  ],
  intermediate: [
    ["Systems, inverses and rank", "When a linear system has one answer, many, or none."],
    [
      "Eigenvectors and PCA",
      "Directions a matrix only stretches, and how PCA finds the most varied.",
    ],
    [
      "Derivatives as sensitivity",
      "How much the output moves when the input moves: slopes and tangents.",
    ],
  ],
  advanced: [
    [
      "Gradients and the chain rule",
      "Partial derivatives, gradients, and the rule behind backprop.",
    ],
    [
      "Optimisation and gradient descent",
      "Walking downhill on a loss surface; learning rates and momentum.",
      ["ai-mth-8-l1", "ai-mth-8-l2", "ai-mth-8-l3", "ai-mth-8-l4", "ai-mth-8-l5", "ai-mth-8-check"],
    ],
    ["Matrix calculus for ML", "Gradients of losses over weight matrices, done once properly."],
  ],
};
