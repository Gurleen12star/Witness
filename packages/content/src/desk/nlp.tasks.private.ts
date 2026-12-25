import { p, pyTask, type Built } from "./kit.js";

/** Server only: the NLP tasks, with their hidden checks and solutions. */

const m = (n: number) => `ai-nlp-${n}`;
const NO_LIBS =
  "check(not ({'sklearn', 'nltk', 'spacy', 'gensim'} & imports), 'Write it yourself: no NLP libraries')";

export const nlpBuilt: Built[] = [
  pyTask({
    id: "ai-nlp-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "A tokeniser you can trust",
    statement: [
      p(
        "Write `tokenize(text)` that lowercases the text, keeps runs of letters a–z, digits and apostrophes, and strips apostrophes from both ends of each token. Tokens that end up empty are dropped.",
      ),
    ],
    examples: [
      { input: `tokenize("'Meh' - Didn't LOVE it!")`, output: `['meh', "didn't", 'love', 'it']` },
    ],
    starter: `
import re


def tokenize(text):
    pass
`,
    visible: [
      [
        "Lowercases and splits",
        `expect_equal(tokenize("Good FOOD, good!"), ["good", "food", "good"])`,
      ],
      ["Keeps inner apostrophes", `expect_equal(tokenize("Didn't"), ["didn't"])`],
    ],
    hidden: [
      ["Strips outer apostrophes", `expect_equal(tokenize("'meh'"), ["meh"])`],
      ["Drops lone apostrophes", `expect_equal(tokenize("' '' rock'n'roll"), ["rock'n'roll"])`],
      ["Keeps digits", `expect_equal(tokenize("2 stars, 10/10"), ["2", "stars", "10", "10"])`],
      ["Empty text", `expect_equal(tokenize(""), [])`],
      ["Write it yourself", NO_LIBS],
    ],
    hints: [
      "re.findall with a character class finds every run of allowed characters.",
      "Lowercase first, so the class only needs a–z.",
      'str.strip("\'") trims apostrophes from both ends; keep a token only if something is left.',
    ],
    solution: `
import re


def tokenize(text):
    tokens = []
    for raw in re.findall(r"[a-z0-9']+", text.lower()):
        token = raw.strip("'")
        if token:
            tokens.append(token)
    return tokens
`,
    mistakes: ["Lowercasing after matching, so capitals are lost", "Keeping empty tokens"],
    tags: ["tokenising", "regex"],
  }),
  pyTask({
    id: "ai-nlp-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Bag of words",
    statement: [
      p(
        "Write `bag_of_words(docs)` for a list of token lists. Return `(vocab, rows)`: `vocab` is the sorted list of distinct tokens, and `rows` has one list per document with the count of each vocabulary word, in vocabulary order.",
      ),
    ],
    examples: [
      {
        input: `bag_of_words([["good", "food", "good"], ["bad", "food"]])`,
        output: "(['bad', 'food', 'good'], [[0, 1, 2], [1, 1, 0]])",
      },
    ],
    starter: `
def bag_of_words(docs):
    pass
`,
    visible: [
      [
        "Two short reviews",
        `expect_equal(bag_of_words([["good", "food", "good"], ["bad", "food"]]), (["bad", "food", "good"], [[0, 1, 2], [1, 1, 0]]))`,
      ],
    ],
    hidden: [
      ["No documents", "expect_equal(bag_of_words([]), ([], []))"],
      ["An empty document", `expect_equal(bag_of_words([[], ["a"]]), (["a"], [[0], [1]]))`],
      [
        "Rows follow the vocabulary",
        `v, r = bag_of_words([["z", "a", "z"], ["m"]]); expect_equal(v, ["a", "m", "z"]); expect_equal(r, [[1, 0, 2], [0, 1, 0]])`,
      ],
      [
        "Doesn't change the input",
        `d = [["b", "a"]]; bag_of_words(d); expect_equal(d, [["b", "a"]])`,
      ],
    ],
    hints: [
      "A set comprehension collects the distinct tokens; sorted() fixes their order.",
      "A dict from word to column number makes counting fast.",
      "Start each row as zeros and add one per token.",
    ],
    solution: `
def bag_of_words(docs):
    vocab = sorted({token for doc in docs for token in doc})
    column = {word: i for i, word in enumerate(vocab)}
    rows = []
    for doc in docs:
        row = [0] * len(vocab)
        for token in doc:
            row[column[token]] += 1
        rows.append(row)
    return vocab, rows
`,
    mistakes: ["Building the vocabulary per document instead of across all of them"],
    tags: ["bag of words", "counting"],
  }),
  pyTask({
    id: "ai-nlp-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "The most common phrases",
    statement: [
      p(
        "Write `ngrams(tokens, n)` returning the list of n-grams as tuples, in order, and `top_ngrams(docs, n, k)` returning the `k` most common n-grams across a list of token lists as `(ngram, count)` pairs. Sort by count, highest first; break ties alphabetically. n-grams never cross from one document into the next.",
      ),
    ],
    examples: [
      {
        input: `ngrams(["not", "good", "at", "all"], 2)`,
        output: "[('not', 'good'), ('good', 'at'), ('at', 'all')]",
      },
    ],
    starter: `
def ngrams(tokens, n):
    pass


def top_ngrams(docs, n, k):
    pass
`,
    visible: [
      [
        "Bigrams in order",
        `expect_equal(ngrams(["not", "good", "at", "all"], 2), [("not", "good"), ("good", "at"), ("at", "all")])`,
      ],
      [
        "Most common bigram",
        `expect_equal(top_ngrams([["not", "good"], ["not", "good", "food"]], 2, 1), [(("not", "good"), 2)])`,
      ],
    ],
    hidden: [
      ["Too short for any n-gram", `expect_equal(ngrams(["a"], 2), [])`],
      ["Unigrams", `expect_equal(ngrams(["a", "b"], 1), [("a",), ("b",)])`],
      [
        "Ties go alphabetically",
        `expect_equal(top_ngrams([["b", "a"], ["a", "c"]], 1, 3), [(("a",), 2), (("b",), 1), (("c",), 1)])`,
      ],
      ["Never crosses documents", `expect_equal(top_ngrams([["x"], ["y"]], 2, 5), [])`],
      ["k larger than what exists", `expect_equal(len(top_ngrams([["a", "b", "c"]], 2, 10)), 2)`],
    ],
    hints: [
      "There are len(tokens) - n + 1 n-grams; slice tokens[i:i + n] and turn it into a tuple.",
      "collections.Counter adds up n-grams from every document.",
      "Sort with a key of (-count, ngram) and take the first k.",
    ],
    solution: `
from collections import Counter


def ngrams(tokens, n):
    return [tuple(tokens[i:i + n]) for i in range(len(tokens) - n + 1)]


def top_ngrams(docs, n, k):
    counts = Counter()
    for doc in docs:
        counts.update(ngrams(doc, n))
    return sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))[:k]
`,
    mistakes: [
      "Joining all documents first, which invents n-grams across them",
      "Sorting ties unpredictably",
    ],
    tags: ["n-grams", "sorting"],
  }),
  pyTask({
    id: "ai-nlp-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Inverse document frequency",
    statement: [
      p(
        "Write `idf(docs)` for a list of token lists. Return a dict from each word to `log(N / df)`, where N is the number of documents and df how many of them contain the word (a word counts once per document). Use the natural log.",
      ),
    ],
    examples: [{ input: `idf([["a", "b"], ["a"]])`, output: "{'a': 0.0, 'b': 0.693...}" }],
    starter: `
import math


def idf(docs):
    pass
`,
    visible: [
      [
        "Common and rare words",
        `r = idf([["a", "b"], ["a"]]); expect_close(r["a"], 0.0); expect_close(r["b"], math.log(2))`,
      ],
    ],
    hidden: [
      [
        "Counts a word once per document",
        `r = idf([["a", "a", "a"], ["b"]]); expect_close(r["a"], math.log(2))`,
      ],
      ["Every word is a key", `expect_equal(sorted(idf([["x"], ["y", "z"]])), ["x", "y", "z"])`],
      ["No documents", "expect_equal(idf([]), {})"],
    ],
    hints: [
      "Turn each document into a set before counting, so repeats count once.",
      "Keep a dict of document frequencies.",
      "math.log(N / df) for each word.",
    ],
    solution: `
import math


def idf(docs):
    df = {}
    for doc in docs:
        for word in set(doc):
            df[word] = df.get(word, 0) + 1
    n = len(docs)
    return {word: math.log(n / count) for word, count in df.items()}
`,
    mistakes: ["Counting every occurrence instead of documents"],
    tags: ["tf-idf"],
  }),
  pyTask({
    id: "ai-nlp-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "TF-IDF vectors",
    statement: [
      p(
        "Write `tfidf(docs)` returning `(vocab, X)`: `vocab` sorted, and `X` a NumPy array with one row per document where each entry is `count / len(doc) * idf(word)`. An empty document is a row of zeros.",
      ),
    ],
    starter: `
import math
import numpy as np


def tfidf(docs):
    pass
`,
    visible: [
      [
        "Two documents",
        `v, X = tfidf([["a", "b"], ["a"]]); expect_equal(v, ["a", "b"]); expect_close(X, [[0.0, 0.5 * math.log(2)], [0.0, 0.0]])`,
      ],
    ],
    hidden: [
      [
        "Shape is documents by words",
        `v, X = tfidf([["a"], ["b"], ["c", "a"]]); expect_equal(shape_of(X), (3, 3))`,
      ],
      [
        "Term frequency is a share of the document",
        `v, X = tfidf([["x", "x", "y"], ["y"]]); expect_close(X[0][0], 2 / 3 * math.log(2))`,
      ],
      ["Empty document", `v, X = tfidf([[], ["a"]]); expect_close(X[0], [0.0])`],
      [
        "Returns a NumPy array",
        `v, X = tfidf([["a"]]); check(isinstance(X, np.ndarray), "X should be a NumPy array")`,
      ],
    ],
    hints: [
      "Build the vocabulary and the idf dict first.",
      "Make X with np.zeros((len(docs), len(vocab))).",
      "For each document, add idf / len(doc) for every token; skip empty documents.",
    ],
    solution: `
import math
import numpy as np


def tfidf(docs):
    vocab = sorted({w for doc in docs for w in doc})
    column = {w: i for i, w in enumerate(vocab)}
    df = {}
    for doc in docs:
        for w in set(doc):
            df[w] = df.get(w, 0) + 1
    n = len(docs)
    X = np.zeros((n, len(vocab)))
    for r, doc in enumerate(docs):
        for w in doc:
            X[r, column[w]] += math.log(n / df[w]) / len(doc)
    return vocab, X
`,
    mistakes: [
      "Dividing by zero on an empty document",
      "Using raw counts without dividing by length",
    ],
    tags: ["tf-idf", "numpy"],
  }),
  pyTask({
    id: "ai-nlp-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "A tiny search engine",
    statement: [
      p(
        "Write `search(query, docs, k)`. `query` is a token list and `docs` a list of token lists. Fit TF-IDF on `docs` only, vectorise the query with the same idf (ignore words not in the vocabulary), and return the indices of the `k` documents with the highest cosine similarity. A zero vector has similarity 0. Ties go to the lower index.",
      ),
    ],
    examples: [
      {
        input: `search(["biryani"], [["great", "service"], ["biryani", "was", "great"], ["slow"]], 1)`,
        output: "[1]",
      },
    ],
    starter: `
import math
import numpy as np


def search(query, docs, k):
    pass
`,
    visible: [
      [
        "Finds the matching review",
        `expect_equal(search(["biryani"], [["great", "service"], ["biryani", "was", "great"], ["slow"]], 1), [1])`,
      ],
    ],
    hidden: [
      [
        "Ranks by cosine, not length",
        `docs = [["dosa", "dosa", "dosa", "chutney", "sambar", "vada"], ["dosa", "idli"], ["coffee"]]; expect_equal(search(["dosa", "idli"], docs, 2), [1, 0])`,
      ],
      [
        "Unknown words score zero; ties by index",
        `expect_equal(search(["pizza"], [["a"], ["b"], ["c"]], 2), [0, 1])`,
      ],
      ["k past the end", `expect_equal(search(["a"], [["a"], ["b"]], 5), [0, 1])`],
      [
        "Query repeats count",
        `docs = [["chai", "x"], ["coffee", "y"], ["z"]]; expect_equal(search(["coffee", "coffee", "chai"], docs, 1), [1])`,
      ],
    ],
    hints: [
      "Reuse your TF-IDF code to get vocab, idf and the document matrix.",
      "Build the query vector with the same columns; skip words not in vocab.",
      "Compute cosines, then sort indices by (-score, index).",
    ],
    solution: `
import math
import numpy as np


def search(query, docs, k):
    vocab = sorted({w for doc in docs for w in doc})
    column = {w: i for i, w in enumerate(vocab)}
    n = len(docs)
    df = {}
    for doc in docs:
        for w in set(doc):
            df[w] = df.get(w, 0) + 1
    idf = {w: math.log(n / c) for w, c in df.items()}

    def vector(tokens):
        v = np.zeros(len(vocab))
        known = [w for w in tokens if w in column]
        for w in known:
            v[column[w]] += idf[w] / len(tokens)
        return v

    q = vector(query) if query else np.zeros(len(vocab))
    scores = []
    for i, doc in enumerate(docs):
        d = vector(doc) if doc else np.zeros(len(vocab))
        norm = np.linalg.norm(q) * np.linalg.norm(d)
        scores.append((float(q @ d / norm) if norm else 0.0, i))
    ranked = sorted(scores, key=lambda pair: (-pair[0], pair[1]))
    return [i for _, i in ranked[:k]]
`,
    mistakes: [
      "Fitting idf on the query too",
      "Ranking by dot product, which favours long documents",
    ],
    tags: ["search", "cosine", "tf-idf"],
  }),
  pyTask({
    id: "ai-nlp-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Cosine similarity, safely",
    statement: [
      p(
        "Write `cosine(a, b)` for two equal-length vectors (lists or arrays). If either has zero length, return 0.0.",
      ),
    ],
    examples: [{ input: "cosine([1, 0], [0, 1])", output: "0.0" }],
    starter: `
import numpy as np


def cosine(a, b):
    pass
`,
    visible: [
      ["Perpendicular", "expect_close(cosine([1, 0], [0, 1]), 0.0)"],
      ["Same direction", "expect_close(cosine([1, 2], [2, 4]), 1.0)"],
    ],
    hidden: [
      ["Opposite", "expect_close(cosine([1, 1], [-1, -1]), -1.0)"],
      ["Zero vector", "expect_close(cosine([0, 0], [1, 2]), 0.0)"],
      ["Returns a plain float", "check(isinstance(cosine([1.0], [1.0]), float), 'return a float')"],
    ],
    hints: [
      "np.asarray turns lists into arrays.",
      "np.linalg.norm gives the length.",
      "Check the product of norms before dividing, and wrap the answer in float().",
    ],
    solution: `
import numpy as np


def cosine(a, b):
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    norm = np.linalg.norm(a) * np.linalg.norm(b)
    return float(a @ b / norm) if norm else 0.0
`,
    mistakes: ["Dividing by zero for a zero vector", "Returning a NumPy scalar"],
    tags: ["embeddings", "cosine"],
  }),
  pyTask({
    id: "ai-nlp-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Nearest words",
    statement: [
      p(
        "Write `most_similar(word, vectors, k)` where `vectors` maps words to NumPy arrays. Return the `k` other words with the highest cosine similarity to `word`, as a list of words, best first; ties go alphabetically. A word not in `vectors` raises `KeyError`.",
      ),
    ],
    starter: `
import numpy as np


def most_similar(word, vectors, k):
    pass
`,
    visible: [
      [
        "Chai is closest to coffee",
        `V = {"chai": np.array([1.0, 0.9]), "coffee": np.array([0.9, 1.0]), "ice": np.array([-1.0, 0.2])}; expect_equal(most_similar("chai", V, 1), ["coffee"])`,
      ],
    ],
    hidden: [
      [
        "Never returns the word itself",
        `V = {"a": np.array([1.0, 0.0]), "b": np.array([0.0, 1.0])}; expect_equal(most_similar("a", V, 5), ["b"])`,
      ],
      [
        "Ties go alphabetically",
        `V = {"q": np.array([1.0, 0.0]), "z": np.array([2.0, 0.0]), "m": np.array([3.0, 0.0])}; expect_equal(most_similar("q", V, 2), ["m", "z"])`,
      ],
      [
        "Unknown word raises KeyError",
        `
try:
    most_similar("nope", {"a": np.array([1.0])}, 1)
except KeyError:
    pass
else:
    check(False, "an unknown word should raise KeyError")
`,
      ],
    ],
    hints: [
      "Look up the target vector first; a missing key raises KeyError by itself.",
      "Score every other word with cosine similarity.",
      "Sort by (-score, word) and take k.",
    ],
    solution: `
import numpy as np


def most_similar(word, vectors, k):
    target = vectors[word]
    scores = []
    for other, vec in vectors.items():
        if other == word:
            continue
        norm = np.linalg.norm(target) * np.linalg.norm(vec)
        score = float(target @ vec / norm) if norm else 0.0
        scores.append((round(score, 12), other))
    scores.sort(key=lambda pair: (-pair[0], pair[1]))
    return [other for _, other in scores[:k]]
`,
    mistakes: ["Including the word itself", "Ranking by Euclidean distance instead of angle"],
    tags: ["embeddings", "ranking"],
  }),
  pyTask({
    id: "ai-nlp-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Analogies by vector arithmetic",
    statement: [
      p(
        'Write `analogy(a, b, c, vectors)`: "a is to b as c is to ?". Compute `vectors[b] - vectors[a] + vectors[c]` and return the word, other than a, b and c, whose vector has the highest cosine similarity to it. Ties go alphabetically. Return `None` if no other word exists.',
      ),
    ],
    examples: [{ input: `analogy("man", "king", "woman", V)`, output: "'queen'" }],
    starter: `
import numpy as np


def analogy(a, b, c, vectors):
    pass
`,
    visible: [
      [
        "King and queen",
        `V = {"king": np.array([0.8, 0.9, 0.1]), "queen": np.array([0.8, 0.1, 0.9]), "man": np.array([0.2, 0.9, 0.1]), "woman": np.array([0.2, 0.1, 0.9]), "apple": np.array([0.1, 0.5, 0.5])}; expect_equal(analogy("man", "king", "woman", V), "queen")`,
      ],
    ],
    hidden: [
      [
        "Never answers with an input word",
        `V = {"a": np.array([1.0, 0.0]), "b": np.array([1.0, 0.1]), "c": np.array([1.0, 0.0]), "d": np.array([0.0, 1.0])}; expect_equal(analogy("a", "b", "c", V), "d")`,
      ],
      [
        "Nothing left",
        `V = {"a": np.array([1.0]), "b": np.array([2.0]), "c": np.array([3.0])}; expect_equal(analogy("a", "b", "c", V), None)`,
      ],
      [
        "Delhi is to India as Paris is to France",
        `V = {"delhi": np.array([1.0, 0.0, 1.0]), "india": np.array([1.0, 0.0, 0.0]), "paris": np.array([0.0, 1.0, 1.0]), "france": np.array([0.0, 1.0, 0.0]), "tokyo": np.array([0.5, 0.5, 1.0])}; expect_equal(analogy("delhi", "india", "paris", V), "france")`,
      ],
    ],
    hints: [
      "Build the target vector first: b − a + c.",
      "Skip a, b and c while scoring.",
      "Keep the best (score, word) pair, preferring the alphabetically smaller word on ties.",
    ],
    solution: `
import numpy as np


def analogy(a, b, c, vectors):
    target = vectors[b] - vectors[a] + vectors[c]
    best = None
    for word in sorted(vectors):
        if word in (a, b, c):
            continue
        vec = vectors[word]
        norm = np.linalg.norm(target) * np.linalg.norm(vec)
        score = float(target @ vec / norm) if norm else 0.0
        if best is None or score > best[0] + 1e-12:
            best = (score, word)
    return best[1] if best else None
`,
    mistakes: ["Returning one of the input words, which is often the nearest"],
    tags: ["embeddings", "analogy"],
  }),
];
