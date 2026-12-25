import { p, pyTask, type Built } from "./kit.js";

/** Server only: MLOps tasks. */

const m = (n: number) => `ai-ops-${n}`;

export const mlopsBuilt: Built[] = [
  pyTask({
    id: "ai-ops-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Seed everything",
    statement: [
      p(
        "Write `seed_everything(seed)` that seeds Python's `random` and NumPy's global generator, and `sample(seed)` that seeds everything then returns `[random.random(), float(np.random.rand())]`.",
      ),
    ],
    starter: `
import random
import numpy as np


def seed_everything(seed):
    pass


def sample(seed):
    pass
`,
    visible: [
      ["Repeatable", "expect_equal(len(sample(3)), 2); expect_equal(sample(3), sample(3))"],
    ],
    hidden: [
      [
        "Different seeds differ",
        "check(sample(1) != sample(2), 'different seeds should give different draws')",
      ],
      [
        "Seeds NumPy too",
        "seed_everything(5); a = np.random.rand(); seed_everything(5); expect_equal(np.random.rand(), a)",
      ],
      [
        "Seeds random too",
        "seed_everything(5); a = random.random(); seed_everything(5); expect_equal(random.random(), a)",
      ],
    ],
    hints: [
      "random.seed(seed).",
      "np.random.seed(seed).",
      "Call seed_everything first inside sample.",
    ],
    solution: `
import random
import numpy as np


def seed_everything(seed):
    random.seed(seed)
    np.random.seed(seed)


def sample(seed):
    seed_everything(seed)
    return [random.random(), float(np.random.rand())]
`,
    mistakes: ["Seeding only one library"],
    tags: ["reproducibility"],
  }),
  pyTask({
    id: "ai-ops-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "A stable run id",
    statement: [
      p(
        "Write `run_id(config)` returning the first 12 hex characters of the SHA-256 of the config as JSON with sorted keys and no spaces (`separators=(',', ':')`). Key order in the dict must not matter.",
      ),
    ],
    starter: `
import hashlib
import json


def run_id(config):
    pass
`,
    visible: [
      [
        "Order doesn't matter",
        "r = run_id({'lr': 0.1, 'epochs': 3}); check(isinstance(r, str), 'return the id as a string'); expect_equal(r, run_id({'epochs': 3, 'lr': 0.1}))",
      ],
    ],
    hidden: [
      [
        "Twelve hex characters",
        "r = run_id({'a': 1}); check(len(r) == 12 and all(c in '0123456789abcdef' for c in r), 'twelve lowercase hex characters')",
      ],
      [
        "Exact value",
        "expect_equal(run_id({'b': [1, 2], 'a': 'x'}), hashlib.sha256(b'{\"a\":\"x\",\"b\":[1,2]}').hexdigest()[:12])",
      ],
      [
        "Values matter",
        "check(run_id({'lr': 0.1}) != run_id({'lr': 0.2}), 'different settings need different ids')",
      ],
    ],
    hints: [
      "json.dumps(config, sort_keys=True, separators=(',', ':')).",
      "hashlib.sha256(text.encode()).hexdigest().",
      "Slice the first 12 characters.",
    ],
    solution: `
import hashlib
import json


def run_id(config):
    text = json.dumps(config, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(text.encode()).hexdigest()[:12]
`,
    mistakes: ["Hashing str(config), which depends on key order"],
    tags: ["experiment tracking"],
  }),
  pyTask({
    id: "ai-ops-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Pick the best run",
    statement: [
      p(
        'Write `best_run(runs, metric, higher_is_better=True)` for a list of dicts like `{"id": "a", "metrics": {"f1": 0.8}}`. Ignore runs missing the metric. Return the id of the best run; ties go to the earlier run. Return `None` if no run has the metric.',
      ),
    ],
    starter: `
def best_run(runs, metric, higher_is_better=True):
    pass
`,
    visible: [
      [
        "Highest f1",
        "R = [{'id': 'a', 'metrics': {'f1': 0.7}}, {'id': 'b', 'metrics': {'f1': 0.9}}]; expect_equal(best_run(R, 'f1'), 'b')",
      ],
    ],
    hidden: [
      [
        "Lowest loss",
        "R = [{'id': 'a', 'metrics': {'loss': 0.3}}, {'id': 'b', 'metrics': {'loss': 0.2}}]; expect_equal(best_run(R, 'loss', False), 'b')",
      ],
      [
        "Ties go first",
        "R = [{'id': 'a', 'metrics': {'f1': 0.9}}, {'id': 'b', 'metrics': {'f1': 0.9}}]; expect_equal(best_run(R, 'f1'), 'a')",
      ],
      [
        "Missing metrics skipped",
        "R = [{'id': 'a', 'metrics': {}}, {'id': 'b', 'metrics': {'f1': 0.1}}]; expect_equal(best_run(R, 'f1'), 'b')",
      ],
      ["None at all", "expect_equal(best_run([{'id': 'a', 'metrics': {}}], 'f1'), None)"],
    ],
    hints: [
      "Loop and keep the best so far.",
      "Replace only on strictly better, so ties keep the earlier run.",
      "Flip the comparison when lower is better.",
    ],
    solution: `
def best_run(runs, metric, higher_is_better=True):
    best_id, best_value = None, None
    for run in runs:
        value = run.get("metrics", {}).get(metric)
        if value is None:
            continue
        better = best_value is None or (value > best_value if higher_is_better else value < best_value)
        if better:
            best_id, best_value = run["id"], value
    return best_id
`,
    mistakes: ["max() with a key, which breaks on missing metrics"],
    tags: ["experiment tracking"],
  }),
  pyTask({
    id: "ai-ops-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Fingerprint a dataset",
    statement: [
      p(
        "Write `fingerprint(rows)` for a list of row dicts: the SHA-256 hex digest of the rows as JSON with sorted keys, one row per line, rows in the given order.",
      ),
    ],
    starter: `
import hashlib
import json


def fingerprint(rows):
    pass
`,
    visible: [
      [
        "Same data, same hash",
        "f = fingerprint([{'a': 1, 'b': 2}]); check(isinstance(f, str) and len(f) == 64, 'return a 64-character hex digest'); expect_equal(f, fingerprint([{'b': 2, 'a': 1}]))",
      ],
    ],
    hidden: [
      [
        "Any change shows",
        "check(fingerprint([{'a': 1}]) != fingerprint([{'a': 2}]), 'a changed value must change the hash')",
      ],
      [
        "Order matters",
        "check(fingerprint([{'a': 1}, {'a': 2}]) != fingerprint([{'a': 2}, {'a': 1}]), 'row order is part of the data')",
      ],
      [
        "Exact value",
        "expect_equal(fingerprint([{'x': 1}, {'y': 2}]), hashlib.sha256(b'{\"x\": 1}\\n{\"y\": 2}').hexdigest())",
      ],
    ],
    hints: [
      "json.dumps(row, sort_keys=True) for each row.",
      "Join the lines with '\\n'.",
      "Hash the encoded text.",
    ],
    solution: `
import hashlib
import json


def fingerprint(rows):
    text = "\\n".join(json.dumps(row, sort_keys=True) for row in rows)
    return hashlib.sha256(text.encode()).hexdigest()
`,
    mistakes: ["Hashing a set of rows, which loses order and duplicates"],
    tags: ["data versioning"],
  }),
  pyTask({
    id: "ai-ops-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "What changed between versions?",
    statement: [
      p(
        'Write `diff_versions(old, new, key)` for two lists of row dicts with a unique `key` column. Return `{"added": [...], "removed": [...], "changed": [...]}`, each a sorted list of key values.',
      ),
    ],
    starter: `
def diff_versions(old, new, key):
    pass
`,
    visible: [
      [
        "One of each",
        "o = [{'id': 1, 'x': 1}, {'id': 2, 'x': 2}]; n = [{'id': 2, 'x': 5}, {'id': 3, 'x': 3}]; expect_equal(diff_versions(o, n, 'id'), {'added': [3], 'removed': [1], 'changed': [2]})",
      ],
    ],
    hidden: [
      [
        "Nothing changed",
        "r = [{'id': 1, 'x': 1}]; expect_equal(diff_versions(r, r, 'id'), {'added': [], 'removed': [], 'changed': []})",
      ],
      [
        "New column counts as changed",
        "expect_equal(diff_versions([{'id': 1}], [{'id': 1, 'y': 0}], 'id')['changed'], [1])",
      ],
      ["Sorted", "expect_equal(diff_versions([], [{'id': 9}, {'id': 2}], 'id')['added'], [2, 9])"],
    ],
    hints: [
      "Index each version by key with a dict comprehension.",
      "Set differences give added and removed.",
      "For keys in both, compare the row dicts.",
    ],
    solution: `
def diff_versions(old, new, key):
    a = {row[key]: row for row in old}
    b = {row[key]: row for row in new}
    return {
        "added": sorted(b.keys() - a.keys()),
        "removed": sorted(a.keys() - b.keys()),
        "changed": sorted(k for k in a.keys() & b.keys() if a[k] != b[k]),
    }
`,
    mistakes: ["Comparing rows by position instead of by key"],
    tags: ["data versioning"],
  }),
  pyTask({
    id: "ai-ops-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Population stability index",
    statement: [
      p(
        "Write `psi(expected, actual, bins=10)`. Make bin edges from the expected data's quantiles (0, 1/bins, …, 1), count both samples into those bins (values outside the range go to the first or last bin), turn counts into shares, replace zero shares with 1e-4, and return Σ (a − e) · ln(a / e).",
      ),
    ],
    starter: `
import numpy as np


def psi(expected, actual, bins=10):
    pass
`,
    visible: [
      [
        "Same data, no drift",
        "x = np.linspace(0, 1, 1000); expect_close(psi(x, x), 0.0, tol=1e-9)",
      ],
    ],
    hidden: [
      [
        "A shift is drift",
        "rng = np.random.default_rng(0); e = rng.normal(0, 1, 5000); a = rng.normal(1, 1, 5000); check(psi(e, a) > 0.25, 'a one-sigma shift should be large drift')",
      ],
      [
        "A small wobble is stable",
        "rng = np.random.default_rng(1); e = rng.normal(0, 1, 5000); a = rng.normal(0.02, 1, 5000); check(psi(e, a) < 0.1, 'a tiny shift is stable')",
      ],
      [
        "Out-of-range values count",
        "e = np.linspace(0, 1, 100); a = np.full(100, 5.0); check(psi(e, a, 4) > 1, 'values beyond the range land in the last bin')",
      ],
    ],
    hints: [
      "edges = np.quantile(expected, np.linspace(0, 1, bins + 1)).",
      "np.clip(np.searchsorted(edges, x, side='right') - 1, 0, bins - 1) gives each value's bin.",
      "np.bincount(..., minlength=bins) / len(x), then np.where(share == 0, 1e-4, share).",
    ],
    solution: `
import numpy as np


def psi(expected, actual, bins=10):
    expected = np.asarray(expected, dtype=float)
    actual = np.asarray(actual, dtype=float)
    edges = np.quantile(expected, np.linspace(0, 1, bins + 1))

    def shares(x):
        idx = np.clip(np.searchsorted(edges, x, side="right") - 1, 0, bins - 1)
        s = np.bincount(idx, minlength=bins) / len(x)
        return np.where(s == 0, 1e-4, s)

    e, a = shares(expected), shares(actual)
    return float(np.sum((a - e) * np.log(a / e)))
`,
    mistakes: ["Fixed equal-width bins, which leave most bins empty for skewed data"],
    tags: ["monitoring", "drift"],
  }),
  pyTask({
    id: "ai-ops-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Save and load a linear model",
    statement: [
      p(
        'Write `save(model)` returning a JSON string of the model dict, and `load(text)` returning the dict. `load` raises `ValueError` if the `"version"` isn\'t 1 or any of `"features"`, `"weights"`, `"bias"` is missing.',
      ),
    ],
    starter: `
import json


def save(model):
    pass


def load(text):
    pass
`,
    visible: [
      [
        "Round trip",
        "M = {'version': 1, 'features': ['a'], 'weights': [2.0], 'bias': 1.0}; expect_equal(load(save(M)), M)",
      ],
    ],
    hidden: [
      [
        "Wrong version",
        `
try:
    load('{"version": 2, "features": [], "weights": [], "bias": 0}')
except ValueError:
    pass
else:
    check(False, "version 2 should raise ValueError")
`,
      ],
      [
        "Missing field",
        `
try:
    load('{"version": 1, "features": []}')
except ValueError:
    pass
else:
    check(False, "a missing field should raise ValueError")
`,
      ],
    ],
    hints: [
      "json.dumps and json.loads.",
      "Check data.get('version') == 1.",
      "Check each required key is in the dict.",
    ],
    solution: `
import json


def save(model):
    return json.dumps(model)


def load(text):
    data = json.loads(text)
    if data.get("version") != 1:
        raise ValueError("unsupported model version")
    for field in ("features", "weights", "bias"):
        if field not in data:
            raise ValueError(f"missing {field}")
    return data
`,
    mistakes: ["Loading any file and failing later with a confusing error"],
    tags: ["packaging"],
  }),
  pyTask({
    id: "ai-ops-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "A prediction endpoint",
    statement: [
      p(
        'Write `predict(model, payload)` for a model like `{"version": 1, "features": [...], "weights": [...], "bias": b}`. If `payload` is a dict with every feature as a number (not a bool), return `{"prediction": value, "version": 1}`. Otherwise return `{"error": ...}`: `"payload must be an object"`, `"missing: a, b"` (sorted) or `"not a number: x"` (first bad feature in model order).',
      ),
    ],
    starter: `
def predict(model, payload):
    pass
`,
    visible: [
      [
        "A prediction",
        "M = {'version': 1, 'features': ['h', 'a'], 'weights': [5.0, 0.5], 'bias': 30.0}; expect_equal(predict(M, {'a': 80, 'h': 6}), {'prediction': 100.0, 'version': 1})",
      ],
    ],
    hidden: [
      [
        "Missing features",
        "M = {'version': 1, 'features': ['h', 'a'], 'weights': [1, 1], 'bias': 0}; expect_equal(predict(M, {}), {'error': 'missing: a, h'})",
      ],
      [
        "Not a number",
        "M = {'version': 1, 'features': ['h', 'a'], 'weights': [1, 1], 'bias': 0}; expect_equal(predict(M, {'h': 'six', 'a': True}), {'error': 'not a number: h'})",
      ],
      [
        "A bool isn't a number",
        "M = {'version': 1, 'features': ['a'], 'weights': [1], 'bias': 0}; expect_equal(predict(M, {'a': True}), {'error': 'not a number: a'})",
      ],
      [
        "Not an object",
        "M = {'version': 1, 'features': [], 'weights': [], 'bias': 0}; expect_equal(predict(M, [1]), {'error': 'payload must be an object'})",
      ],
    ],
    hints: [
      "Check isinstance(payload, dict) first.",
      "Find missing features with a set difference.",
      "isinstance(v, bool) is checked before (int, float).",
    ],
    solution: `
def predict(model, payload):
    if not isinstance(payload, dict):
        return {"error": "payload must be an object"}
    missing = sorted(set(model["features"]) - set(payload))
    if missing:
        return {"error": "missing: " + ", ".join(missing)}
    for name in model["features"]:
        value = payload[name]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return {"error": f"not a number: {name}"}
    value = sum(w * payload[f] for w, f in zip(model["weights"], model["features"])) + model["bias"]
    return {"prediction": float(value), "version": model["version"]}
`,
    mistakes: ["Trusting the payload's key order instead of the model's feature order"],
    tags: ["serving", "validation"],
  }),
  pyTask({
    id: "ai-ops-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Batch scoring with a report",
    statement: [
      p(
        'Write `score_batch(model, rows)` (same model shape as before) returning `{"predictions": [...], "errors": {index: message}, "ok": n_ok}`. Each row that passes the same validation gets a prediction rounded to 4 places; failed rows get `None` in `predictions` and their error message (as from the previous task) under their index.',
      ),
    ],
    starter: `
def score_batch(model, rows):
    pass
`,
    visible: [
      [
        "Mixed batch",
        "M = {'version': 1, 'features': ['x'], 'weights': [2.0], 'bias': 1.0}; expect_equal(score_batch(M, [{'x': 1}, {}, {'x': 'a'}]), {'predictions': [3.0, None, None], 'errors': {1: 'missing: x', 2: 'not a number: x'}, 'ok': 1})",
      ],
    ],
    hidden: [
      [
        "Empty batch",
        "M = {'version': 1, 'features': ['x'], 'weights': [1.0], 'bias': 0.0}; expect_equal(score_batch(M, []), {'predictions': [], 'errors': {}, 'ok': 0})",
      ],
      [
        "Rounded",
        "M = {'version': 1, 'features': ['x'], 'weights': [1 / 3], 'bias': 0.0}; expect_equal(score_batch(M, [{'x': 1}])['predictions'], [0.3333])",
      ],
      [
        "Non-dict rows",
        "M = {'version': 1, 'features': ['x'], 'weights': [1.0], 'bias': 0.0}; expect_equal(score_batch(M, ['bad'])['errors'], {0: 'payload must be an object'})",
      ],
    ],
    hints: [
      "Write a validate-and-predict helper first (your previous task).",
      "Loop with enumerate(rows).",
      "Count the successes as you go.",
    ],
    solution: `
def one(model, payload):
    if not isinstance(payload, dict):
        return None, "payload must be an object"
    missing = sorted(set(model["features"]) - set(payload))
    if missing:
        return None, "missing: " + ", ".join(missing)
    for name in model["features"]:
        value = payload[name]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return None, f"not a number: {name}"
    value = sum(w * payload[f] for w, f in zip(model["weights"], model["features"])) + model["bias"]
    return round(float(value), 4), None


def score_batch(model, rows):
    predictions, errors = [], {}
    for i, row in enumerate(rows):
        value, error = one(model, row)
        predictions.append(value)
        if error:
            errors[i] = error
    return {"predictions": predictions, "errors": errors, "ok": len(rows) - len(errors)}
`,
    mistakes: ["One bad row failing the whole batch"],
    tags: ["serving", "batch"],
  }),
];
