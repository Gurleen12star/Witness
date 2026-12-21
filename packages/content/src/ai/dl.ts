import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import type { Outline } from "./outlines.js";

/**
 * Deep learning, Foundation: the neuron, multi-layer networks and backpropagation, all in NumPy.
 * By the end the student has written, gradient-checked and trained a network with no library.
 */

export const dlLessons = [
  lesson("ai-dl-1-l1", "One neuron: a weighted vote and a bend", 14, [
    p("**Goal:** compute what a single neuron outputs, and see what its activation function does."),
    p(
      "A neuron takes inputs, multiplies each by a weight, adds them with a bias (a dot product you already know), and passes the total through an **activation function**. Without the activation it's just linear regression; the bend is what lets networks learn curves.",
    ),
    formula("a = f(w · x + b)"),
    lab(
      "neuron",
      "Change the weights and the bias, then switch the activation. Watch which inputs make the neuron fire.",
      "The shaded region is where the neuron's output is high: a straight boundary, bent by the activation.",
    ),
    list([
      "**ReLU**: max(0, z). Zero for negatives, the score itself otherwise. The default in hidden layers.",
      "**Sigmoid**: squashes to 0..1. Used for a yes/no output.",
      "**tanh**: squashes to −1..1, centred on zero.",
    ]),
    py(`
import numpy as np

x = np.array([0.5, -1.0, 2.0])
w = np.array([0.8, 0.2, -0.5])
b = 0.1
z = w @ x + b
print("score:", z)
print("ReLU:", max(0.0, z), " sigmoid:", 1 / (1 + np.exp(-z)), " tanh:", np.tanh(z))
`),
  ]),
  lesson("ai-dl-1-l2", "The perceptron, and the problem it can't solve", 14, [
    p("**Goal:** train a perceptron, and see why one neuron can never learn XOR."),
    p(
      "The perceptron (1958) learns by mistakes: when it gets an example wrong, it nudges the weights towards the right answer. If the classes can be split by a straight line, it's guaranteed to find one.",
    ),
    formula("w ← w + η (y − ŷ) x        b ← b + η (y − ŷ)"),
    cell(
      `
import numpy as np

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
for name, y in [("AND", np.array([0, 0, 0, 1])), ("XOR", np.array([0, 1, 1, 0]))]:
    w, b = np.zeros(2), 0.0
    for epoch in range(20):
        for xi, yi in zip(X, y):
            pred = int(w @ xi + b > 0)
            w += 0.1 * (yi - pred) * xi
            b += 0.1 * (yi - pred)
    print(name, "learned:", [int(w @ xi + b > 0) for xi in X], "wanted:", y.tolist())
`,
      "AND is learned; XOR never is, however many epochs you give it. Try 200.",
    ),
    p(
      "XOR's yes-points sit on opposite corners, so no single straight line separates them. Two neurons each draw a line, and a third combines them: that's a hidden layer, and it's why networks have depth.",
    ),
  ]),
  lesson("ai-dl-2-l1", "Layers: many neurons at once", 15, [
    p("**Goal:** write a layer as one matrix product, and run a forward pass through a network."),
    p(
      "A layer is many neurons reading the same inputs. Stack their weight vectors as columns of a matrix W and the whole layer is one matrix product: for a batch of examples, X @ W + b, then the activation.",
    ),
    formula("H = relu(X W₁ + b₁)        Ŷ = softmax(H W₂ + b₂)"),
    steps(
      ["Input", "X has shape (batch, features)."],
      [
        "Hidden layer",
        "W₁ has shape (features, hidden). H = relu(X W₁ + b₁) has shape (batch, hidden).",
      ],
      [
        "Output layer",
        "W₂ has shape (hidden, classes). The scores Z = H W₂ + b₂ have shape (batch, classes).",
      ],
      ["Probabilities", "softmax turns each row of scores into probabilities that add up to 1."],
    ),
    formula(
      "softmax(z)ⱼ = e^(zⱼ − max z) / Σₖ e^(zₖ − max z)",
      "Subtracting the largest score first gives the same answer and never overflows.",
    ),
    lab(
      "softmax",
      "Move the scores and the temperature. High temperature spreads probability out; low temperature picks a winner.",
      "Softmax keeps the order of the scores but turns them into probabilities.",
    ),
    tip(
      "Track shapes on paper for every layer. If (batch, a) @ (b, c) doesn't have a = b, you've found your bug before running anything.",
    ),
  ]),
  lesson("ai-dl-2-l2", "Cross-entropy: the loss for many classes", 13, [
    p(
      "**Goal:** measure a network's predictions with cross-entropy, and compute it without overflow.",
    ),
    p(
      "For a digit classifier, each example's loss is minus the log of the probability it gave the correct class. Confident and right: near 0. Confident and wrong: huge. Averaged over the batch, that's **cross-entropy**, the loss behind nearly every classifier, including LLMs predicting the next token.",
    ),
    formula("L = −(1/n) Σᵢ log p(yᵢ | xᵢ)"),
    py(`
import numpy as np

scores = np.array([[2.0, 1.0, 0.1], [0.5, 2.5, 0.3]])
labels = np.array([0, 1])
shifted = scores - scores.max(axis=1, keepdims=True)
log_probs = shifted - np.log(np.exp(shifted).sum(axis=1, keepdims=True))
loss = -log_probs[np.arange(len(labels)), labels].mean()
print(round(loss, 4))
`),
    warn(
      "Never compute log(softmax(z)) as two steps on big scores: softmax can round to exactly 0 and log(0) is −∞. Work with the shifted scores directly, as above.",
    ),
  ]),
  lesson("ai-dl-3-l1", "Backpropagation: the chain rule, layer by layer", 17, [
    p(
      "**Goal:** compute the gradient of the loss with respect to every weight, by passing errors backwards.",
    ),
    p(
      "To train, we need ∂L/∂W for every weight. The chain rule says: a weight's effect on the loss is its effect on the next value, times that value's effect on the loss. Backpropagation computes these from the output back to the input, reusing each step's result. It's the same chain rule from school, organised for millions of weights.",
    ),
    formula(
      "∂L/∂Z₂ = (P − Y) / n",
      "Softmax with cross-entropy has a beautifully simple gradient: predicted minus true, one-hot.",
    ),
    formula("∂L/∂W₂ = Hᵀ ∂L/∂Z₂        ∂L/∂H = ∂L/∂Z₂ W₂ᵀ"),
    formula(
      "∂L/∂Z₁ = ∂L/∂H ⊙ [Z₁ > 0]        ∂L/∂W₁ = Xᵀ ∂L/∂Z₁",
      "ReLU passes the gradient through where it was active and blocks it where it wasn't.",
    ),
    steps(
      ["Forward", "Compute and keep Z₁, H, Z₂ and P."],
      ["Output error", "dZ₂ = (P − Y) / n."],
      ["Second layer", "dW₂ = Hᵀ dZ₂, db₂ = sum of dZ₂ down the rows, dH = dZ₂ W₂ᵀ."],
      ["Through ReLU", "dZ₁ = dH where Z₁ > 0, else 0."],
      ["First layer", "dW₁ = Xᵀ dZ₁, db₁ = sum of dZ₁ down the rows."],
    ),
    tip(
      "Every gradient has the same shape as the thing it's the gradient of: dW₁ is shaped like W₁. Use that to check each line.",
    ),
  ]),
  lesson("ai-dl-3-l2", "Gradient checking: proving your backprop is right", 14, [
    p(
      "**Goal:** verify analytic gradients with finite differences, the test every deep learning engineer runs once.",
    ),
    p(
      "A bug in backprop doesn't crash anything: the network just learns badly. So check it. Nudge one weight up by a tiny ε, then down, and see how the loss changes. That slope should match your gradient for that weight.",
    ),
    formula("∂L/∂w ≈ ( L(w + ε) − L(w − ε) ) / 2ε"),
    cell(
      `
import numpy as np

def loss(w):
    return float(np.sum((w ** 2) * np.array([1.0, 3.0])))

def grad(w):
    return 2 * w * np.array([1.0, 3.0])

w = np.array([0.7, -1.2])
eps = 1e-5
numeric = np.array([(loss(w + eps * e) - loss(w - eps * e)) / (2 * eps) for e in np.eye(2)])
print("analytic:", grad(w).round(6))
print("numeric :", numeric.round(6))
print("relative error:", np.abs(numeric - grad(w)).max() / np.abs(grad(w)).max())
`,
      "Break grad() on purpose (change the 2 to 3) and watch the relative error jump.",
    ),
    p(
      "A relative error below about 1e-6 means the gradient is right; above 1e-3 means a bug. Check on a tiny network and a handful of examples: it's slow, so you do it once, then trust the code.",
    ),
    quiz(
      "ai-dl-3-l2-q1",
      "Your network trains but the loss barely moves. Gradient checking shows a relative error of 0.4 for W₁ and 1e-9 for W₂. Where's the bug?",
      [
        "In the softmax",
        "In the gradient for the first layer, likely the ReLU step",
        "In the learning rate",
        "In the data",
      ],
      1,
      "W₂'s gradient is right, so everything from the output back to H is correct. The error appears between H and W₁: the ReLU mask or Xᵀ dZ₁.",
    ),
  ]),
];

export const DL_OUTLINE: Outline = {
  foundation: [
    [
      "The neuron and the perceptron",
      "Weights, bias and activation; what one neuron can't learn.",
      ["ai-dl-1-l1", "ai-dl-1-l2"],
    ],
    [
      "Multi-layer networks",
      "Layers as matrix products, softmax and cross-entropy.",
      ["ai-dl-2-l1", "ai-dl-2-l2"],
    ],
    [
      "Backpropagation by hand",
      "The chain rule through a network, gradient-checked and trained.",
      ["ai-dl-3-l1", "ai-dl-3-l2"],
    ],
  ],
  intermediate: [
    ["Training well", "Initialisation, mini-batches, Adam and learning-rate schedules."],
    ["PyTorch fundamentals", "Tensors, autograd, nn.Module and the training loop."],
    ["Regularising networks", "Dropout, weight decay, batch norm and early stopping."],
    ["Convolutional networks", "Convolution in NumPy, then CNNs in PyTorch."],
  ],
  advanced: [
    ["Sequence models", "RNNs, LSTMs and what they remember."],
    ["Attention and the transformer", "Self-attention and a transformer block from scratch."],
    ["Generative models", "Autoencoders, VAEs and the ideas behind GANs and diffusion."],
    ["Efficient deep learning", "Pruning, quantisation and distillation."],
  ],
};
