import { cell, formula, h, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import type { Outline } from "./outlines.js";

/**
 * Machine learning, Foundation: what learning from data means, linear regression from scratch,
 * and logistic regression. Every model is written by hand in NumPy before any library appears,
 * and graded on data the student never sees.
 */

export const mlLessons = [
  lesson("ai-ml-1-l1", "What it means to learn from data", 15, [
    p(
      "**Goal:** name the parts of every supervised learning problem, and say why a model must be tested on data it never saw.",
    ),
    p(
      "A food delivery app wants to promise accurate delivery times. It has 50,000 past orders, each with the distance, the time of day, the restaurant's prep time and the actual minutes taken. Learning means finding a rule that turns the first three into a good guess of the fourth, for orders that haven't happened yet.",
    ),
    list([
      "**Features** (X): what you know in advance. Distance, hour, prep time.",
      "**Label** (y): what you want to predict. Minutes taken.",
      "**Model**: a rule with adjustable numbers (its **parameters**) that maps features to a prediction ŷ.",
      "**Loss**: one number for how wrong the predictions are. Learning is choosing the parameters that make it small.",
    ]),
    formula(
      "MSE = (1/n) Σ (yᵢ − ŷᵢ)²",
      "Mean squared error: big misses cost far more than small ones.",
    ),
    h("Why we hold data back"),
    p(
      "A model can memorise its training data and still be useless, like a student who learned last year's answers by heart. So we split the data: train on most of it, and measure the loss on a **test set** the model never touched. That test score is the only honest estimate of how it will do on tomorrow's orders.",
    ),
    steps(
      ["Shuffle", "Mix the rows, so the test set isn't just the newest or oldest data."],
      ["Split", "Typically 80% to train and 20% to test."],
      ["Train", "Fit the parameters on the training rows only."],
      ["Test once", "Measure on the test rows at the very end."],
    ),
    warn(
      "If you tune your model while looking at the test score, the test set has quietly become training data. Later you'll add a separate validation set for tuning.",
    ),
  ]),
  lesson("ai-ml-1-l2", "Baselines and metrics: is the model any good?", 13, [
    p("**Goal:** judge a model against a baseline, with MSE, MAE and R²."),
    p(
      "An MSE of 40 means nothing on its own. Compare it with the dumbest sensible model, the **baseline**: always predict the average of the training labels. A real model must beat it clearly, or it isn't learning anything.",
    ),
    formula(
      "R² = 1 − Σ(yᵢ − ŷᵢ)² / Σ(yᵢ − ȳ)²",
      "1 is perfect; 0 is no better than predicting the mean; below 0 is worse than the mean.",
    ),
    list([
      '**MAE**, the mean absolute error, is in the label\'s own units: "off by 4.2 minutes on average".',
      "**RMSE**, the square root of MSE, is also in those units but punishes big misses.",
      "**R²** says what share of the variation the model explains.",
    ]),
    cell(
      `
import numpy as np

y_true = np.array([30, 42, 25, 50, 38], dtype=float)
y_pred = np.array([32, 40, 28, 45, 37], dtype=float)
baseline = np.full_like(y_true, y_true.mean())

mse = lambda a, b: ((a - b) ** 2).mean()
print("model MSE   :", mse(y_true, y_pred))
print("baseline MSE:", mse(y_true, baseline))
print("R²:", 1 - ((y_true - y_pred) ** 2).sum() / ((y_true - y_true.mean()) ** 2).sum())
`,
      "Make the predictions worse until R² goes negative.",
    ),
  ]),
  lesson("ai-ml-2-l1", "Fitting a line: the least squares idea", 15, [
    p(
      "**Goal:** find, by feel and then by formula, the line that makes the squared error smallest.",
    ),
    p(
      "A linear model predicts with a weighted sum of the features plus a bias. With one feature that's a line: ŷ = w·x + b. Training means finding the w and b with the lowest MSE.",
    ),
    lab(
      "linear-fit",
      "Drag the slope and the intercept to make the error as small as you can. Then press Fit and compare.",
      "The shaded squares are the squared errors: least squares makes their total area as small as possible.",
    ),
    formula("ŷ = Xw + b"),
    p(
      "For linear regression there's an exact answer. Add a column of ones to X so the bias becomes just another weight, then solve the **normal equations**:",
    ),
    formula("(XᵀX) w = Xᵀy"),
    py(`
import numpy as np

X = np.array([[1.0], [2.0], [3.0], [4.0]])        # distance in km
y = np.array([12.0, 17.0, 21.0, 27.0])            # minutes
Xb = np.hstack([X, np.ones((len(X), 1))])         # add the column of ones
w = np.linalg.solve(Xb.T @ Xb, Xb.T @ y)
print("slope, bias:", w.round(3))                 # about 4.9 minutes per km, plus 7
`),
    tip(
      "np.linalg.solve is more accurate than computing an inverse with np.linalg.inv. When features are nearly duplicates, np.linalg.lstsq is safer still.",
    ),
  ]),
  lesson("ai-ml-2-l2", "Gradient descent: learning one small step at a time", 16, [
    p(
      "**Goal:** train the same model by walking downhill on the loss, and choose a learning rate that converges.",
    ),
    p(
      "The exact formula stops working for huge datasets and for every model more complex than a line. The universal method is **gradient descent**: start with any weights, work out which direction makes the loss rise fastest (the gradient), and take a small step the other way. Repeat.",
    ),
    formula("w ← w − α · ∂L/∂w        b ← b − α · ∂L/∂b"),
    formula("∂MSE/∂w = (2/n) Xᵀ(ŷ − y)        ∂MSE/∂b = (2/n) Σ(ŷ − y)"),
    lab(
      "gradient-descent",
      "Change the learning rate α. Find one that crawls, one that converges in a few steps, and one that overshoots and blows up.",
      "Each dot is one step. Too small and it crawls; too big and it bounces out of the valley.",
    ),
    steps(
      ["Predict", "ŷ = Xw + b with the current weights."],
      ["Measure", "Compute the loss, and its gradient with respect to w and b."],
      ["Step", "Move the weights a little against the gradient."],
      ["Repeat", "Until the loss stops falling."],
    ),
    warn(
      "Scale your features first. If one feature is in metres and another in rupees, the loss valley is a long thin canyon and gradient descent zigzags across it.",
    ),
    quiz(
      "ai-ml-2-l2-q1",
      "The training loss goes up every step and soon becomes NaN. What's the most likely fix?",
      [
        "Train for more steps",
        "Use a smaller learning rate",
        "Add more features",
        "Use a bigger learning rate",
      ],
      1,
      "A rising, exploding loss means each step overshoots the valley. A smaller learning rate takes smaller steps.",
    ),
  ]),
  lesson("ai-ml-3-l1", "From a line to a probability: logistic regression", 15, [
    p(
      "**Goal:** turn a linear score into a probability, and draw the boundary where a model changes its mind.",
    ),
    p(
      "Will a customer churn, yes or no? A line can output anything from −∞ to ∞, but a probability lives between 0 and 1. The **sigmoid** squashes any score into that range: big positive scores near 1, big negative near 0, and a score of 0 exactly 0.5.",
    ),
    formula("σ(z) = 1 / (1 + e⁻ᶻ)        p = σ(w·x + b)"),
    lab(
      "logistic",
      "Move the weight and the bias. Watch the curve steepen and slide, and see which points flip class at 0.5.",
      "The decision boundary is where w·x + b = 0, so where p = 0.5.",
    ),
    p(
      "Squared error is a poor loss for probabilities. Instead we use **log loss** (cross-entropy): it barely punishes a confident correct answer and punishes a confident wrong one enormously.",
    ),
    formula("L = −(1/n) Σ [ yᵢ log pᵢ + (1 − yᵢ) log(1 − pᵢ) ]"),
    tip(
      "e⁻ᶻ overflows for very negative z. A stable sigmoid uses a different but equal formula for negative scores: e^z / (1 + e^z).",
    ),
  ]),
  lesson("ai-ml-3-l2", "Training a classifier and reading its errors", 14, [
    p(
      "**Goal:** train logistic regression with gradient descent and check it with accuracy and a confusion matrix.",
    ),
    p(
      "Log loss has a beautifully simple gradient: the same shape as linear regression's, with probabilities in place of predictions.",
    ),
    formula("∂L/∂w = (1/n) Xᵀ(p − y)        ∂L/∂b = (1/n) Σ(p − y)"),
    cell(
      `
import numpy as np

rng = np.random.default_rng(0)
X = np.vstack([rng.normal([-1, -1], 0.8, size=(100, 2)), rng.normal([1.5, 1.5], 0.8, size=(100, 2))])
y = np.array([0] * 100 + [1] * 100)

w, b, lr = np.zeros(2), 0.0, 0.5
for step in range(300):
    p = 1 / (1 + np.exp(-(X @ w + b)))
    w -= lr * X.T @ (p - y) / len(y)
    b -= lr * (p - y).mean()

pred = (1 / (1 + np.exp(-(X @ w + b))) >= 0.5).astype(int)
print("accuracy:", (pred == y).mean())
print("confusion [[TN FP] [FN TP]]:", [[int(((pred == 0) & (y == 0)).sum()), int(((pred == 1) & (y == 0)).sum())],
                                       [int(((pred == 0) & (y == 1)).sum()), int(((pred == 1) & (y == 1)).sum())]])
`,
      "Move the two clouds closer together (change 1.5 to 0.3) and watch accuracy fall.",
    ),
    p(
      "Accuracy hides which mistakes a model makes. A confusion matrix splits them: false positives (flagged but fine) and false negatives (missed). Which matters more depends on the job: a missed fraud costs more than a false alarm.",
    ),
  ]),
];

export const ML_OUTLINE: Outline = {
  foundation: [
    [
      "What learning from data means",
      "Features, labels, losses, baselines and honest test sets.",
      ["ai-ml-1-l1", "ai-ml-1-l2"],
    ],
    [
      "Linear regression from scratch",
      "Least squares by formula and by gradient descent.",
      ["ai-ml-2-l1", "ai-ml-2-l2"],
    ],
    [
      "Classification and logistic regression",
      "The sigmoid, log loss, training and the confusion matrix.",
      ["ai-ml-3-l1", "ai-ml-3-l2"],
    ],
  ],
  intermediate: [
    ["Evaluating models honestly", "Accuracy, precision, recall, ROC-AUC and cross-validation."],
    [
      "Overfitting and regularisation",
      "Bias, variance, ridge and lasso, and choosing by validation.",
    ],
    ["Trees and ensembles", "Decision trees, random forests and gradient boosting."],
    ["Neighbours and kernels", "k-NN, support vector machines and the kernel trick."],
  ],
  advanced: [
    ["Unsupervised learning", "k-means, hierarchical clustering and PCA."],
    [
      "Pipelines and model selection",
      "scikit-learn pipelines, grid search and leakage-proof workflows.",
    ],
    [
      "Imbalanced data and calibration",
      "Class weights, resampling, thresholds and calibrated probabilities.",
    ],
    ["Interpreting models", "Feature importance, partial dependence and SHAP ideas."],
  ],
};
