import { p, pyTask, type Built } from "./kit.js";

/** Server only: the generative AI tasks, with their hidden checks and solutions. */

const m = (n: number) => `ai-gen-${n}`;

export const genaiBuilt: Built[] = [
  pyTask({
    id: "ai-gen-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Softmax with temperature",
    statement: [
      p(
        "Write `softmax(logits, temperature=1.0)` returning a NumPy array of probabilities. Divide the logits by the temperature, subtract the largest before `exp` so huge logits don't overflow, and normalise. A temperature of 0 or less raises `ValueError`.",
      ),
    ],
    examples: [{ input: "softmax([0.0, 0.0])", output: "array([0.5, 0.5])" }],
    starter: `
import numpy as np


def softmax(logits, temperature=1.0):
    pass
`,
    visible: [
      ["Equal logits, equal chances", "expect_close(softmax([0.0, 0.0]), [0.5, 0.5])"],
      ["Adds to one", "expect_close(float(np.sum(softmax([3.0, 1.0, -2.0]))), 1.0)"],
    ],
    hidden: [
      ["Huge logits don't overflow", "r = softmax([1000.0, 1000.0]); expect_close(r, [0.5, 0.5])"],
      [
        "Low temperature sharpens",
        "check(softmax([2.0, 1.0], 0.5)[0] > softmax([2.0, 1.0], 1.0)[0], 'a lower temperature should favour the top logit more')",
      ],
      [
        "Matches the formula",
        "z = np.array([1.0, 2.0, 3.0]); e = np.exp(z / 2); expect_close(softmax(z, 2.0), e / e.sum())",
      ],
      [
        "Temperature 0 raises ValueError",
        `
try:
    softmax([1.0, 2.0], 0)
except ValueError:
    pass
else:
    check(False, "temperature 0 should raise ValueError")
`,
      ],
    ],
    hints: [
      "np.asarray(logits, dtype=float) / temperature gives the scaled scores.",
      "Subtract z.max() before np.exp.",
      "Divide by the sum to normalise; check the temperature first.",
    ],
    solution: `
import numpy as np


def softmax(logits, temperature=1.0):
    if temperature <= 0:
        raise ValueError("temperature must be positive")
    z = np.asarray(logits, dtype=float) / temperature
    e = np.exp(z - z.max())
    return e / e.sum()
`,
    mistakes: ["Forgetting the max-subtraction, so exp(1000) overflows"],
    tags: ["softmax", "sampling"],
  }),
  pyTask({
    id: "ai-gen-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Top-k filtering",
    statement: [
      p(
        "Write `top_k(probs, k)` that keeps the `k` largest probabilities, sets the rest to 0 and renormalises so they add to 1. When values tie at the cut-off, keep the lower indices. Return a NumPy array the same length as `probs`.",
      ),
    ],
    examples: [{ input: "top_k([0.5, 0.3, 0.2], 2)", output: "array([0.625, 0.375, 0.   ])" }],
    starter: `
import numpy as np


def top_k(probs, k):
    pass
`,
    visible: [
      ["Keeps the two largest", "expect_close(top_k([0.5, 0.3, 0.2], 2), [0.625, 0.375, 0.0])"],
    ],
    hidden: [
      ["k of 1 is greedy", "expect_close(top_k([0.1, 0.7, 0.2], 1), [0.0, 1.0, 0.0])"],
      [
        "Ties keep lower indices",
        "expect_close(top_k([0.25, 0.25, 0.25, 0.25], 2), [0.5, 0.5, 0.0, 0.0])",
      ],
      ["k past the end keeps everything", "expect_close(top_k([0.6, 0.4], 9), [0.6, 0.4])"],
      [
        "Doesn't change the input",
        "a = np.array([0.5, 0.5]); top_k(a, 1); expect_close(a, [0.5, 0.5])",
      ],
    ],
    hints: [
      "np.argsort(-probs, kind='stable') orders indices from largest, ties by index.",
      "Make a zeros array and copy over the kept entries.",
      "Divide by the kept sum.",
    ],
    solution: `
import numpy as np


def top_k(probs, k):
    probs = np.asarray(probs, dtype=float)
    keep = np.argsort(-probs, kind="stable")[:k]
    out = np.zeros_like(probs)
    out[keep] = probs[keep]
    return out / out.sum()
`,
    mistakes: ["Sorting the probabilities themselves and losing which token is which"],
    tags: ["sampling", "numpy"],
  }),
  pyTask({
    id: "ai-gen-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Nucleus (top-p) filtering",
    statement: [
      p(
        "Write `top_p(probs, p)`: sort tokens from most to least likely (ties by lower index), keep the smallest prefix whose probabilities add to at least `p`, zero the rest and renormalise. Always keep at least one token. Return an array the same length as `probs`. Allow for floating-point error: a sum within 1e-9 of `p` counts as reaching it.",
      ),
    ],
    examples: [
      { input: "top_p([0.5, 0.25, 0.15, 0.1], 0.75)", output: "array([0.667, 0.333, 0., 0.])" },
    ],
    starter: `
import numpy as np


def top_p(probs, p):
    pass
`,
    visible: [
      [
        "Keeps just enough",
        "expect_close(top_p([0.5, 0.25, 0.15, 0.1], 0.75), [2 / 3, 1 / 3, 0.0, 0.0])",
      ],
    ],
    hidden: [
      ["Unsorted input", "expect_close(top_p([0.1, 0.6, 0.3], 0.8), [0.0, 2 / 3, 1 / 3])"],
      ["Tiny p keeps one token", "expect_close(top_p([0.2, 0.8], 0.01), [0.0, 1.0])"],
      ["p of 1 keeps everything", "expect_close(top_p([0.7, 0.2, 0.1], 1.0), [0.7, 0.2, 0.1])"],
      [
        "Exact boundary counts",
        "expect_close(top_p([0.1, 0.2, 0.7], 0.9), [0.0, 0.2 / 0.9, 0.7 / 0.9])",
      ],
    ],
    hints: [
      "Order indices with np.argsort(-probs, kind='stable').",
      "np.cumsum over the sorted probabilities shows where p is reached.",
      "Keep everything up to and including the first position where the sum ≥ p − 1e-9.",
    ],
    solution: `
import numpy as np


def top_p(probs, p):
    probs = np.asarray(probs, dtype=float)
    order = np.argsort(-probs, kind="stable")
    total = 0.0
    keep = []
    for i in order:
        keep.append(i)
        total += probs[i]
        if total >= p - 1e-9:
            break
    out = np.zeros_like(probs)
    out[keep] = probs[keep]
    return out / out.sum()
`,
    mistakes: ["Keeping tokens until the sum passes p, one too many", "Forgetting to renormalise"],
    tags: ["sampling", "nucleus"],
  }),
  pyTask({
    id: "ai-gen-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "A few-shot prompt builder",
    statement: [
      p(
        "Write `few_shot(instruction, examples, query)`. `examples` is a list of `(input, output)` pairs. Return the instruction, a blank line, then for each example `Input: …` and `Output: …` on their own lines followed by a blank line, and finally `Input: <query>` and `Output:` with nothing after the colon.",
      ),
    ],
    examples: [
      {
        input: `few_shot("Label it.", [("great", "positive")], "awful")`,
        output: `'Label it.\\n\\nInput: great\\nOutput: positive\\n\\nInput: awful\\nOutput:'`,
      },
    ],
    starter: `
def few_shot(instruction, examples, query):
    pass
`,
    visible: [
      [
        "One example",
        `expect_equal(few_shot("Label it.", [("great", "positive")], "awful"), "Label it.\\n\\nInput: great\\nOutput: positive\\n\\nInput: awful\\nOutput:")`,
      ],
    ],
    hidden: [
      [
        "No examples",
        `expect_equal(few_shot("Translate.", [], "chai"), "Translate.\\n\\nInput: chai\\nOutput:")`,
      ],
      [
        "Two examples in order",
        `expect_equal(few_shot("X", [("a", "1"), ("b", "2")], "c"), "X\\n\\nInput: a\\nOutput: 1\\n\\nInput: b\\nOutput: 2\\n\\nInput: c\\nOutput:")`,
      ],
      [
        "No trailing space after the last colon",
        `check(not few_shot("X", [], "q").endswith(" "), "nothing should follow the final 'Output:'")`,
      ],
    ],
    hints: [
      "Build a list of parts and join them with newlines.",
      "Each example adds three lines: Input, Output, and an empty one.",
      "Finish with the query's Input line and a bare 'Output:'.",
    ],
    solution: `
def few_shot(instruction, examples, query):
    lines = [instruction, ""]
    for given, wanted in examples:
        lines += [f"Input: {given}", f"Output: {wanted}", ""]
    lines += [f"Input: {query}", "Output:"]
    return "\\n".join(lines)
`,
    mistakes: ["Leaving a space after the final 'Output:'"],
    tags: ["prompting"],
  }),
  pyTask({
    id: "ai-gen-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Pull JSON out of a chatty reply",
    statement: [
      p(
        "Write `extract_json(reply)` that finds the first JSON object in a model's reply and returns it as a dict. The object may sit inside prose or a ```json code fence, and may contain nested objects. Return `None` if there's no valid object.",
      ),
    ],
    examples: [
      {
        input: `extract_json('Sure! {"label": "mixed"} Hope that helps.')`,
        output: "{'label': 'mixed'}",
      },
    ],
    starter: `
import json


def extract_json(reply):
    pass
`,
    visible: [
      [
        "Inside prose",
        `expect_equal(extract_json('Sure! {"label": "mixed"} Hope that helps.'), {"label": "mixed"})`,
      ],
      ["Inside a code fence", 'expect_equal(extract_json(\'```json\\n{"a": 1}\\n```\'), {"a": 1})'],
    ],
    hidden: [
      [
        "Nested objects",
        `expect_equal(extract_json('x {"a": {"b": [1, 2]}} y'), {"a": {"b": [1, 2]}})`,
      ],
      [
        "Braces inside strings",
        `expect_equal(extract_json('{"text": "use {curly} braces"}'), {"text": "use {curly} braces"})`,
      ],
      ["No JSON at all", "expect_equal(extract_json('I cannot help with that.'), None)"],
      ["Broken JSON", `expect_equal(extract_json('{"a": 1,'), None)`],
      [
        "Skips a broken object for a later good one",
        `expect_equal(extract_json('{oops} then {"ok": true}'), {"ok": True})`,
      ],
      ["Never uses eval", "check('eval(' not in source, 'Parse with json, never eval')"],
    ],
    hints: [
      "json.JSONDecoder().raw_decode(text, i) parses one value starting at position i and tells you where it ended.",
      "Try it at every '{' in the reply, in order.",
      "Catch json.JSONDecodeError and move on; return the first dict that parses.",
    ],
    solution: `
import json


def extract_json(reply):
    decoder = json.JSONDecoder()
    start = reply.find("{")
    while start != -1:
        try:
            value, _ = decoder.raw_decode(reply, start)
            if isinstance(value, dict):
                return value
        except json.JSONDecodeError:
            pass
        start = reply.find("{", start + 1)
    return None
`,
    mistakes: ["A greedy regex that swallows two objects", "Using eval on model output"],
    tags: ["structured output", "parsing"],
  }),
  pyTask({
    id: "ai-gen-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Validate before you trust",
    statement: [
      p(
        'Write `validate(data, schema)`. `schema` maps field names to a type name: `"str"`, `"int"`, `"float"`, `"bool"` or `"list"`. Return a sorted list of problems, empty when `data` is valid: `"missing: <field>"` for absent fields and `"wrong type: <field>"` for present ones of the wrong type. Booleans are not ints, an int is fine where a float is expected, and fields not in the schema are ignored. If `data` isn\'t a dict, return `["not an object"]`.',
      ),
    ],
    starter: `
def validate(data, schema):
    pass
`,
    visible: [
      [
        "Valid data",
        `expect_equal(validate({"label": "mixed", "score": 0.6}, {"label": "str", "score": "float"}), [])`,
      ],
      [
        "A missing field",
        `expect_equal(validate({"label": "mixed"}, {"label": "str", "score": "float"}), ["missing: score"])`,
      ],
    ],
    hidden: [
      [
        "Wrong type",
        `expect_equal(validate({"score": "high"}, {"score": "float"}), ["wrong type: score"])`,
      ],
      ["An int is a float", `expect_equal(validate({"score": 1}, {"score": "float"}), [])`],
      [
        "A bool is not an int",
        `expect_equal(validate({"n": True}, {"n": "int"}), ["wrong type: n"])`,
      ],
      [
        "A bool is not a float",
        `expect_equal(validate({"n": False}, {"n": "float"}), ["wrong type: n"])`,
      ],
      [
        "Sorted problems",
        `expect_equal(validate({"b": 1}, {"c": "str", "b": "str", "a": "list"}), ["missing: a", "missing: c", "wrong type: b"])`,
      ],
      ["Not an object", `expect_equal(validate([1, 2], {"a": "int"}), ["not an object"])`],
      ["Extra fields are fine", `expect_equal(validate({"a": [], "z": 0}, {"a": "list"}), [])`],
    ],
    hints: [
      "A dict from type name to a checking function keeps this tidy.",
      "isinstance(True, int) is True in Python, so test for bool first.",
      "Collect problems in a list and return sorted(problems).",
    ],
    solution: `
def validate(data, schema):
    if not isinstance(data, dict):
        return ["not an object"]

    def is_number(value, allow_float):
        if isinstance(value, bool):
            return False
        return isinstance(value, int) or (allow_float and isinstance(value, float))

    checks = {
        "str": lambda v: isinstance(v, str),
        "int": lambda v: is_number(v, False),
        "float": lambda v: is_number(v, True),
        "bool": lambda v: isinstance(v, bool),
        "list": lambda v: isinstance(v, list),
    }
    problems = []
    for field, kind in schema.items():
        if field not in data:
            problems.append(f"missing: {field}")
        elif not checks[kind](data[field]):
            problems.append(f"wrong type: {field}")
    return sorted(problems)
`,
    mistakes: ["Treating True as a valid int", "Rejecting 1 where a float is expected"],
    tags: ["structured output", "validation"],
  }),
  pyTask({
    id: "ai-gen-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Chunk with overlap",
    statement: [
      p(
        "Write `chunk(words, size, overlap)` that splits a list of words into windows of `size` words, each starting `size - overlap` words after the previous one. Stop once a window reaches the end. Return a list of word lists. An empty input gives `[]`; `overlap` must be less than `size`, or raise `ValueError`.",
      ),
    ],
    examples: [
      {
        input: "chunk(list('abcdefg'), 3, 1)",
        output: "[['a','b','c'], ['c','d','e'], ['e','f','g']]",
      },
    ],
    starter: `
def chunk(words, size, overlap):
    pass
`,
    visible: [
      [
        "Three windows",
        "expect_equal(chunk(list('abcdefg'), 3, 1), [list('abc'), list('cde'), list('efg')])",
      ],
    ],
    hidden: [
      ["Shorter than one window", "expect_equal(chunk(['a', 'b'], 5, 1), [['a', 'b']])"],
      [
        "A short last window",
        "expect_equal(chunk(list('abcde'), 3, 0), [list('abc'), list('de')])",
      ],
      ["Empty input", "expect_equal(chunk([], 3, 1), [])"],
      [
        "No window repeats the end",
        "expect_equal(chunk(list('abcd'), 2, 1), [list('ab'), list('bc'), list('cd')])",
      ],
      [
        "Overlap too big",
        `
try:
    chunk(['a'], 2, 2)
except ValueError:
    pass
else:
    check(False, "overlap >= size should raise ValueError")
`,
      ],
    ],
    hints: [
      "The step between window starts is size − overlap.",
      "Slice words[start:start + size] for each start.",
      "Break as soon as start + size reaches len(words).",
    ],
    solution: `
def chunk(words, size, overlap):
    if overlap >= size:
        raise ValueError("overlap must be smaller than size")
    step = size - overlap
    out = []
    start = 0
    while start < len(words):
        out.append(words[start:start + size])
        if start + size >= len(words):
            break
        start += step
    return out
`,
    mistakes: ["Adding a last window that only repeats the overlap"],
    tags: ["rag", "chunking"],
  }),
  pyTask({
    id: "ai-gen-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Vector search",
    statement: [
      p(
        "Write `retrieve(query, chunks, k)`. `query` is a 1-D NumPy vector and `chunks` a 2-D array with one embedding per row. Return the row indices of the `k` most cosine-similar chunks, best first, ties by lower index. Rows of all zeros score 0. Do it without a Python loop over rows.",
      ),
    ],
    starter: `
import numpy as np


def retrieve(query, chunks, k):
    pass
`,
    visible: [
      [
        "Best match first",
        "expect_equal(retrieve(np.array([1.0, 0.0]), np.array([[0.0, 1.0], [2.0, 0.1], [1.0, 1.0]]), 2), [1, 2])",
      ],
    ],
    hidden: [
      [
        "Zero rows score zero",
        "expect_equal(retrieve(np.array([1.0, 0.0]), np.array([[0.0, 0.0], [-1.0, 0.0]]), 2), [0, 1])",
      ],
      [
        "Ties by index",
        "expect_equal(retrieve(np.array([1.0, 1.0]), np.array([[2.0, 2.0], [1.0, 1.0], [3.0, 3.0]]), 3), [0, 1, 2])",
      ],
      [
        "k past the end",
        "expect_equal(len(retrieve(np.array([1.0]), np.array([[1.0], [2.0]]), 9)), 2)",
      ],
      [
        "Returns plain ints",
        "r = retrieve(np.array([1.0]), np.array([[1.0]]), 1); check(type(r[0]) is int, 'return Python ints')",
      ],
      [
        "No loop over rows",
        "check('for ' not in source.split('def retrieve')[1], 'Use NumPy instead of a loop')",
      ],
    ],
    hints: [
      "chunks @ query gives every dot product at once.",
      "np.linalg.norm(chunks, axis=1) gives every row's length; guard zeros with np.where.",
      "Round scores slightly, then np.argsort(-scores, kind='stable').",
    ],
    solution: `
import numpy as np


def retrieve(query, chunks, k):
    dots = chunks @ query
    norms = np.linalg.norm(chunks, axis=1) * np.linalg.norm(query)
    scores = np.where(norms > 0, dots / np.where(norms > 0, norms, 1.0), 0.0)
    order = np.argsort(-np.round(scores, 12), kind="stable")[:k]
    return order.tolist()
`,
    mistakes: ["Dividing by a zero norm", "Returning NumPy integers"],
    tags: ["rag", "embeddings", "numpy"],
  }),
  pyTask({
    id: "ai-gen-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Diverse results with MMR",
    statement: [
      p(
        "Plain retrieval can return five copies of the same fact. Write `mmr(query, chunks, k, lam)` using **maximal marginal relevance**: pick chunks one at a time; each pick maximises `lam * sim(query, c) - (1 - lam) * max sim(c, already picked)` (the second term is 0 for the first pick). Use cosine similarity, ties by lower index, and return the picked indices in order.",
      ),
    ],
    starter: `
import numpy as np


def mmr(query, chunks, k, lam):
    pass
`,
    visible: [
      [
        "Skips the near-duplicate",
        "C = np.array([[1.0, 0.0], [0.99, -0.01], [0.7, 0.7]]); expect_equal(mmr(np.array([1.0, 0.1]), C, 2, 0.5), [0, 2])",
      ],
    ],
    hidden: [
      [
        "lam of 1 is plain retrieval",
        "C = np.array([[1.0, 0.0], [0.99, -0.01], [0.7, 0.7]]); expect_equal(mmr(np.array([1.0, 0.1]), C, 2, 1.0), [0, 1])",
      ],
      [
        "k past the end",
        "expect_equal(sorted(mmr(np.array([1.0, 0.0]), np.eye(2), 5, 0.7)), [0, 1])",
      ],
      [
        "First pick is the most relevant",
        "expect_equal(mmr(np.array([0.0, 1.0]), np.eye(2), 1, 0.3), [1])",
      ],
    ],
    hints: [
      "Precompute cosine similarities: query to each chunk, and chunk to chunk.",
      "Keep a list of picked indices and a set of the rest.",
      "For each candidate, the penalty is the max similarity to anything picked so far.",
    ],
    solution: `
import numpy as np


def mmr(query, chunks, k, lam):
    def unit(m):
        norms = np.linalg.norm(m, axis=-1, keepdims=True)
        return m / np.where(norms > 0, norms, 1.0)

    q = unit(query)
    c = unit(chunks)
    relevance = c @ q
    between = c @ c.T
    picked = []
    left = list(range(len(chunks)))
    while left and len(picked) < k:
        best, best_score = None, None
        for i in left:
            penalty = max(between[i, j] for j in picked) if picked else 0.0
            score = round(lam * relevance[i] - (1 - lam) * penalty, 12)
            if best_score is None or score > best_score:
                best, best_score = i, score
        picked.append(best)
        left.remove(best)
    return [int(i) for i in picked]
`,
    mistakes: ["Penalising by the average similarity instead of the maximum"],
    tags: ["rag", "diversity"],
  }),
];
