import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/**
 * NLP, Foundation: text as tokens and counts, TF-IDF search, and word vectors. Everything is plain
 * Python and NumPy, so the student sees every number a library would hide.
 */

export const nlpLessons = [
  lesson("ai-nlp-1-l1", "From a sentence to tokens", 12, [
    p("**Goal:** turn raw text into a clean list of tokens a program can count."),
    p(
      'A model can\'t read. It sees numbers, so the first step of every NLP system is **tokenising**: cutting text into pieces. Before cutting, we **normalise**, so that "Great", "great" and "GREAT!" become the same token.',
    ),
    steps(
      ["Lowercase", '"Great" and "great" should count as one word.'],
      [
        "Find the word pieces",
        "A regular expression keeps runs of letters, digits and apostrophes.",
      ],
      ["Trim stray apostrophes", "A quoted 'hello' shouldn't keep a quote mark on either end."],
    ),
    py(`
import re

text = "The food was GREAT! Delivery? Late, again... 2 stars."
tokens = re.findall(r"[a-z0-9']+", text.lower())
print(tokens)
# ['the', 'food', 'was', 'great', 'delivery', 'late', 'again', '2', 'stars']
`),
    warn(
      'Real text is messier than English textbooks. Indian reviews mix scripts and languages ("khana was ekdum great"). A regex that only knows a–z silently drops Devanagari. Know what your tokeniser throws away.',
    ),
    cell(
      `
import re

reviews = ["Loved it!!", "loved IT", "Didn't love it.", "'Meh' - 3/5"]
for review in reviews:
    print(re.findall(r"[a-z0-9']+", review.lower()))
`,
      "The last review leaves a stray apostrophe on 'meh'. Strip apostrophes from each token's ends.",
    ),
    quiz(
      "ai-nlp-1-l1-q1",
      "Why lowercase before counting words?",
      [
        "So the same word in different cases counts once",
        "Because models only accept lowercase letters",
        "To make the text shorter",
      ],
      0,
      'Counting is the point: "Great" and "great" carry the same meaning, so they should add to one count.',
    ),
  ]),
  lesson("ai-nlp-1-l2", "Bag of words", 14, [
    p(
      "**Goal:** turn a set of documents into a table of word counts, the oldest text model there is.",
    ),
    p(
      "Collect every distinct token across your documents: that's the **vocabulary**. Each document becomes a row with one column per vocabulary word, holding how many times it appears. Order is forgotten, hence the name: a bag, not a sentence.",
    ),
    py(`
docs = ["good food good service", "bad food", "good"]
vocab = sorted({word for doc in docs for word in doc.split()})
rows = [[doc.split().count(word) for word in vocab] for doc in docs]
print(vocab)   # ['bad', 'food', 'good', 'service']
print(rows)    # [[0, 1, 2, 1], [1, 1, 0, 0], [0, 0, 1, 0]]
`),
    list([
      "**Strength:** simple, fast, and often a strong baseline for spam or sentiment.",
      '**Weakness:** "not good" and "good" look almost the same. Word order and negation are lost.',
      "**Fix, partly:** count pairs of neighbouring words (bigrams) as well as single words.",
    ]),
    cell(
      `
def bigrams(tokens):
    return [(tokens[i], tokens[i + 1]) for i in range(len(tokens) - 1)]

print(bigrams("food was not good".split()))
`,
      'Bigrams keep "not good" together. Write trigrams the same way.',
    ),
    tip("Sort the vocabulary. A fixed column order makes results repeatable and tests possible."),
  ]),
  lesson("ai-nlp-2-l1", "Why rare words matter: TF-IDF", 14, [
    p("**Goal:** weight words by how much they tell you about a document."),
    p(
      'In restaurant reviews, "the" and "food" appear everywhere, so they say little. "Biryani" in one review says a lot about that review. **TF-IDF** captures this: term frequency (how much a document uses a word) times inverse document frequency (how rare the word is across documents).',
    ),
    formula(
      "tf(w, d) = count(w in d) / len(d)        idf(w) = log(N / df(w))",
      "N documents; df(w) is how many contain w.",
    ),
    py(`
import math

docs = [["biryani", "was", "great"], ["service", "was", "slow"], ["great", "service"]]
N = len(docs)
df = {}
for doc in docs:
    for word in set(doc):
        df[word] = df.get(word, 0) + 1
idf = {word: math.log(N / count) for word, count in df.items()}
print(round(idf["biryani"], 3), round(idf["was"], 3))   # 1.099 0.405
`),
    p("A word in every document gets idf = log(1) = 0: it's removed from the comparison entirely."),
    quiz(
      "ai-nlp-2-l1-q1",
      "A word appears in every document. What is its TF-IDF weight?",
      ["Zero", "One", "The same as its count"],
      0,
      "idf = log(N/N) = log 1 = 0, and anything times zero is zero.",
    ),
  ]),
  lesson("ai-nlp-2-l2", "Ranking documents for a query", 14, [
    p("**Goal:** build a tiny search engine: score every document against a query and rank them."),
    p(
      "Turn the query and each document into TF-IDF vectors over the same vocabulary, then compare with **cosine similarity**: the cosine of the angle between them. It ignores length, so a long document doesn't win just by being long.",
    ),
    formula("cos(q, d) = (q · d) / (‖q‖ ‖d‖)"),
    lab(
      "dot-product",
      "Keep the lengths fixed and turn the angle. Cosine only cares about direction.",
      "Two documents about the same thing point the same way, however long each one is.",
    ),
    steps(
      ["Fit", "Build the vocabulary and idf from the documents only."],
      ["Vectorise", "TF-IDF vectors for each document, and for the query with the same idf."],
      ["Score", "Cosine between the query and every document; a zero vector scores 0."],
      ["Rank", "Highest score first; ties go to the earlier document so results are stable."],
    ),
    tip(
      "This is how search worked for decades, and it's still the first stage of many modern systems.",
    ),
  ]),
  lesson("ai-nlp-3-l1", "Meaning as a direction", 14, [
    p("**Goal:** see words as vectors whose directions encode meaning."),
    p(
      'Counting treats "tasty" and "delicious" as unrelated columns. **Embeddings** give each word a short dense vector (say 50 numbers) so that words used in similar ways point in similar directions. Similar meaning, small angle.',
    ),
    py(`
import numpy as np

vec = {
    "king":  np.array([0.8, 0.9, 0.1]),
    "queen": np.array([0.8, 0.1, 0.9]),
    "man":   np.array([0.2, 0.9, 0.1]),
    "woman": np.array([0.2, 0.1, 0.9]),
}
guess = vec["king"] - vec["man"] + vec["woman"]
print(guess)   # [0.8 0.1 0.9]: exactly "queen" in this toy space
`),
    p(
      "That arithmetic is the famous analogy test. In real embeddings it works only roughly, and it also reproduces biases in the text the vectors learned from: a reason to test embeddings before trusting them.",
    ),
    quiz(
      "ai-nlp-3-l1-q1",
      "Two word vectors have cosine similarity close to 1. What does that suggest?",
      [
        "The words are used in similar contexts",
        "The words have the same spelling",
        "The words are opposites",
      ],
      0,
      "Embeddings learn from context, so a small angle means the words keep similar company.",
    ),
  ]),
  lesson("ai-nlp-3-l2", "Learning vectors from neighbours", 16, [
    p("**Goal:** build word vectors yourself from co-occurrence counts and an SVD."),
    p(
      '"You shall know a word by the company it keeps." Count how often each pair of words appears near each other, and words with similar rows of counts have similar meanings. An SVD squeezes those long rows into short vectors that keep the strongest patterns.',
    ),
    cell(
      `
import numpy as np

corpus = "chai is hot . coffee is hot . chai is sweet . coffee is sweet . ice is cold".split()
words = sorted(set(corpus))
index = {w: i for i, w in enumerate(words)}
C = np.zeros((len(words), len(words)))
for i, w in enumerate(corpus):
    for j in (i - 1, i + 1):
        if 0 <= j < len(corpus):
            C[index[w], index[corpus[j]]] += 1
U, S, _ = np.linalg.svd(C)
vectors = U[:, :2] * S[:2]

def cos(a, b):
    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))

print("chai~coffee", round(cos(vectors[index["chai"]], vectors[index["coffee"]]), 3))
print("chai~cold  ", round(cos(vectors[index["chai"]], vectors[index["cold"]]), 3))
`,
      'Add "tea is hot" and "tea is sweet" to the corpus. Where does tea land?',
    ),
    p(
      "word2vec and GloVe do the same job at scale, learning from billions of words. Modern language models go further: a word's vector changes with the sentence around it.",
    ),
  ]),
];

export const NLP_OUTLINE: Outline = {
  foundation: [
    ["Text as data", "Tokenising, normalising and bag of words.", ["ai-nlp-1-l1", "ai-nlp-1-l2"]],
    [
      "TF-IDF and search",
      "Weighting words and ranking documents for a query.",
      ["ai-nlp-2-l1", "ai-nlp-2-l2"],
    ],
    [
      "Word embeddings",
      "Meaning as vectors: word2vec ideas and similarity.",
      ["ai-nlp-3-l1", "ai-nlp-3-l2"],
    ],
  ],
  intermediate: OUTLINES.nlp.intermediate,
  advanced: OUTLINES.nlp.advanced,
};
