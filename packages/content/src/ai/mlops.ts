import { cell, formula, lesson, list, p, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/** MLOps, Foundation: reproducible experiments, versioned data and models, and a model packaged
 * behind a function. Everything uses the standard library and NumPy, the way the free tools
 * (MLflow, DVC, GitHub Actions) do underneath. */

export const mlopsLessons = [
  lesson("ai-ops-1-l1", "Same code, same result", 13, [
    p("**Goal:** make a training run repeatable, so a result can be trusted and debugged."),
    list([
      "**Seeds:** fix Python's, NumPy's and your framework's random seeds.",
      "**Config:** every setting in one dict or file, never scattered constants.",
      "**Environment:** pin package versions in requirements.txt.",
      "**Data:** record exactly which data version trained the model.",
    ]),
    cell(
      `
import random
import numpy as np

def run(seed):
    random.seed(seed); np.random.seed(seed)
    return round(random.random() + np.random.rand(), 6)

print(run(42), run(42), run(7))
`,
      "Remove the NumPy seed. Do two runs still match?",
    ),
  ]),
  lesson("ai-ops-1-l2", "Tracking experiments", 13, [
    p(
      '**Goal:** record every run so you can answer "which settings gave our best model?" months later.',
    ),
    steps(
      ["Name the run", "A stable id from its config: the same settings, the same id."],
      ["Log", "Parameters, metrics and the artefact's path."],
      ["Compare", "Sort runs by the metric that matters, and break ties predictably."],
    ),
    tip("MLflow does exactly this, free and locally: `mlflow ui` shows every run in a browser."),
  ]),
  lesson("ai-ops-2-l1", "Versioning data like code", 13, [
    p("**Goal:** know when the data changed, and how."),
    p(
      "Git is bad at large files, so tools like DVC store a **fingerprint** (a hash) of each data file in Git and the file itself elsewhere. Any change to the data changes the hash. Comparing two versions row by row tells you what was added, removed or changed.",
    ),
    quiz(
      "ai-ops-2-l1-q1",
      "Why hash a dataset?",
      ["To detect any change with a short id", "To compress it", "To encrypt it"],
      0,
      "Identical bytes give identical hashes; one changed byte gives a different one.",
    ),
  ]),
  lesson("ai-ops-2-l2", "Drift: when the world moves", 14, [
    p("**Goal:** notice when live data stops looking like the training data."),
    formula(
      "PSI = Σ (aᵢ − eᵢ) · ln(aᵢ / eᵢ)",
      "e and a are the shares of each bin in the expected (training) and actual (live) data.",
    ),
    list([
      "PSI below 0.1: stable.",
      "0.1 to 0.25: watch it.",
      "Above 0.25: investigate, and probably retrain.",
    ]),
    warn(
      "Accuracy alone can't warn you: labels for live data often arrive weeks late. Input drift is the early signal.",
    ),
  ]),
  lesson("ai-ops-3-l1", "Saving and loading a model", 12, [
    p("**Goal:** ship a model as a file plus the code that knows how to read it."),
    p(
      "Save the weights, the feature order and a version together. Loading must refuse a file whose version it doesn't understand, rather than predicting nonsense.",
    ),
    cell(
      `
import json

model = {"version": 1, "features": ["hours", "attendance"], "weights": [4.8, 0.3], "bias": 35.0}
text = json.dumps(model)
loaded = json.loads(text)
row = {"hours": 6, "attendance": 80}
print(sum(w * row[f] for w, f in zip(loaded["weights"], loaded["features"])) + loaded["bias"])
`,
      "Swap the order of features in the row dict. Does the prediction change? Why not?",
    ),
  ]),
  lesson("ai-ops-3-l2", "A model behind an API", 14, [
    p("**Goal:** wrap prediction in a function that validates input and reports errors clearly."),
    steps(
      [
        "Validate",
        "Every required feature present and numeric; reject anything else with a clear error.",
      ],
      ["Predict", "Same feature order as training."],
      ["Report", "Return the prediction and the model version, so logs show which model answered."],
      [
        "Deploy free",
        "Hugging Face Spaces runs a small app for free; GitHub Actions runs your tests on every push.",
      ],
    ),
    quiz(
      "ai-ops-3-l2-q1",
      "A request is missing a feature. What should the endpoint do?",
      [
        "Return a clear error naming the feature",
        "Predict with 0 for the missing value",
        "Crash, so someone notices",
      ],
      0,
      "Silent defaults give confident wrong answers. A clear error is fixable by the caller.",
    ),
    tip(
      "Return the model version with every prediction. When a complaint arrives, the logs tell you which model answered.",
    ),
  ]),
];

export const MLOPS_OUTLINE: Outline = {
  foundation: [
    [
      "Reproducible experiments",
      "Seeds, environments, configs and experiment tracking.",
      ["ai-ops-1-l1", "ai-ops-1-l2"],
    ],
    [
      "Data and model versioning",
      "Version datasets and models like code.",
      ["ai-ops-2-l1", "ai-ops-2-l2"],
    ],
    [
      "Packaging a model",
      "Save, load and wrap a model behind a function.",
      ["ai-ops-3-l1", "ai-ops-3-l2"],
    ],
  ],
  intermediate: OUTLINES.mlops.intermediate,
  advanced: OUTLINES.mlops.advanced,
};
