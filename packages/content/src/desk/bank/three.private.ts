import { problem } from "./kit.js";

/** Language, vision, language models, retrieval and agents. Server only. */
export const bankThree = [
  problem(
    "nlp",
    "easy",
    "clean-text",
    "Tidy a text for counting",
    "tokens, cleaning",
    "Write `tokens(text)`: small letters, and only runs of letters and digits. An apostrophe inside a word stays: `don't` is one token.",
    "def tokens(text):",
    `
import re


def tokens(text):
    return re.findall(r"[a-z0-9]+(?:'[a-z0-9]+)*", text.lower())
`,
    `
Marks go, apostrophes stay :: tokens("Don't stop, ok?") => ["don't", "stop", "ok"]
---
Numbers are tokens :: tokens("GPT 4!") => ["gpt", "4"]
Quotes around a word don't count :: tokens("'hello' said") => ["hello", "said"]
Nothing but marks :: tokens("... !") => []
`,
    [
      "A pattern for a word is easier than a list of marks to remove.",
      "`re.findall` gives all matches in order.",
      "Letters and digits, then maybe an apostrophe with more after it.",
    ],
    "Splitting at spaces, which leaves the comma on the word.",
  ),
  problem(
    "nlp",
    "easy",
    "ngrams",
    "Words in pairs",
    "n-grams",
    "Write `ngrams(words, n)`: all runs of `n` neighbouring words as tuples.",
    "def ngrams(words, n):",
    `
def ngrams(words, n):
    return [tuple(words[i : i + n]) for i in range(len(words) - n + 1)]
`,
    `
Pairs :: ngrams(["to", "be", "or"], 2) => [("to", "be"), ("be", "or")]
---
Longer than the text :: ngrams(["a"], 2) => []
Single words :: ngrams(["a", "b"], 1) => [("a",), ("b",)]
`,
    [
      "Slide a window over the list.",
      "There are `len − n + 1` places to start.",
      "`range` of a negative number is simply empty.",
    ],
    "Stopping one start too early.",
  ),
  problem(
    "nlp",
    "medium",
    "tfidf",
    "Words that make a text special",
    "TF-IDF",
    "Texts are lists of words. Write `tfidf(texts, i)`: for each word of text `i`, `count / length × ln(N / texts with the word)`, rounded to 4 places, as a dictionary.",
    "def tfidf(texts, i):",
    `
from math import log


def tfidf(texts, i):
    mine = texts[i]
    out = {}
    for word in set(mine):
        seen = sum(word in text for text in texts)
        out[word] = round(mine.count(word) / len(mine) * log(len(texts) / seen), 4)
    return out
`,
    `
A word in every text counts nothing :: tfidf([["the", "cat"], ["the", "dog"]], 0) => {"the": 0.0, "cat": 0.3466}
---
Frequent here, rare elsewhere :: tfidf([["a", "a", "b"], ["b"], ["c"]], 0) => {"a": 0.7324, "b": 0.1352}
A single text :: tfidf([["x"]], 0) => {"x": 0.0}
`,
    [
      "Two parts: how frequent here, how rare elsewhere.",
      "Count texts that hold the word, and not how often it comes.",
      "Use the natural logarithm.",
    ],
    "Counting all appearances and not texts.",
  ),
  problem(
    "nlp",
    "medium",
    "edit-distance",
    "How many typos apart?",
    "edit distance, dynamic programming",
    "Write `distance(a, b)`: the fewest letters to put in, take out or change to turn `a` into `b`.",
    "def distance(a, b):",
    `
def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(row[j] + 1, new[-1] + 1, row[j - 1] + (x != y)))
        row = new
    return row[-1]
`,
    `
Three changes :: distance("kitten", "sitting") => 3
---
Same word :: distance("abc", "abc") => 0
From nothing :: distance("", "abc") => 3
One left out :: distance("model", "modl") => 1
Long words are quick :: distance("a" * 400, "b" * 400) => 400
`,
    [
      "Ask the same question about the beginnings of both words.",
      "Each cell has three ways to get there: take out, put in, change.",
      "Only the last row is needed for the next.",
    ],
    "Plain recursion, which takes forever for longer words.",
  ),
  problem(
    "nlp",
    "hard",
    "bpe-merge",
    "Learn a token pair",
    "tokenisation, BPE",
    'Words are tuples of pieces with a count: `{("l", "o", "w"): 5}`. Write `learn(words, rounds)`: in each round, join the most frequent neighbouring pair everywhere (ties: the smaller pair) and note it. Return `(merges, words)`. Stop early if no pair is left.',
    "def learn(words, rounds):",
    `
def learn(words, rounds):
    words, merges = dict(words), []
    for _ in range(rounds):
        counts = {}
        for word, n in words.items():
            for pair in zip(word, word[1:]):
                counts[pair] = counts.get(pair, 0) + n
        if not counts:
            break
        pair = min(counts, key=lambda p: (-counts[p], p))
        merges.append(pair)
        new = {}
        for word, n in words.items():
            out, i = [], 0
            while i < len(word):
                if word[i : i + 2] == pair:
                    out.append(word[i] + word[i + 1])
                    i += 2
                else:
                    out.append(word[i])
                    i += 1
            new[tuple(out)] = new.get(tuple(out), 0) + n
        words = new
    return merges, words
`,
    `
Two rounds :: learn({("l", "o", "w"): 5, ("l", "o", "t"): 2}, 2) => ([("l", "o"), ("lo", "w")], {("low",): 5, ("lo", "t"): 2})
---
Three of the same letter: joined from the left :: learn({("a", "a", "a"): 1}, 1) => ([("a", "a")], {("aa", "a"): 1})
Nothing left to join :: learn({("x",): 3}, 5) => ([], {("x",): 3})
A tie takes the smaller pair :: learn({("b", "c"): 1, ("a", "b"): 1}, 1)[0] => [("a", "b")]
`,
    [
      "Count pairs with the count of their word.",
      "Join from left to right, and step over both pieces.",
      "Go on with the new words in the next round.",
    ],
    "Counting pairs again in the old words.",
  ),
  problem(
    "nlp",
    "medium",
    "bigram-model",
    "Guess the next word",
    "language models",
    "Write `next_word(texts, word)`: from lists of words, the word that most often follows `word` (ties by the alphabet), with its chance rounded to 3 places: `(next, chance)`. `None` if nothing ever follows it.",
    "def next_word(texts, word):",
    `
def next_word(texts, word):
    after = {}
    for text in texts:
        for a, b in zip(text, text[1:]):
            if a == word:
                after[b] = after.get(b, 0) + 1
    if not after:
        return None
    best = min(after, key=lambda w: (-after[w], w))
    return best, round(after[best] / sum(after.values()), 3)
`,
    `
Two of three times :: next_word([["i", "am"], ["i", "am"], ["i", "was"]], "i") => ("am", 0.667)
---
At the end only :: next_word([["so", "am"]], "am") => None
A tie :: next_word([["a", "z"], ["a", "b"]], "a") => ("b", 0.5)
Texts don't run into each other :: next_word([["x"], ["y"]], "x") => None
`,
    [
      "Look at neighbours in each text.",
      "Count what follows the word.",
      "The chance is its count over all that followed.",
    ],
    "Joining all texts into one, which makes up pairs.",
  ),
  problem(
    "nlp",
    "medium",
    "bleu-precision",
    "How much of the translation is right?",
    "metrics, BLEU",
    "Write `precision(said, right, n)`: the share of n-grams in `said` that are also in `right`. Each may be matched only as often as it's in `right`. Lists of words, rounded to 3 places, 0.0 for no n-grams.",
    "def precision(said, right, n):",
    `
def precision(said, right, n):
    grams = lambda words: [tuple(words[i : i + n]) for i in range(len(words) - n + 1)]
    left, mine, hits = grams(right), grams(said), 0
    for gram in mine:
        if gram in left:
            left.remove(gram)
            hits += 1
    return round(hits / len(mine), 3) if mine else 0.0
`,
    `
Saying "the" again and again doesn't help :: precision(["the", "the", "the"], ["the", "cat"], 1) => 0.333
---
Pairs :: precision(["a", "b", "c"], ["a", "b", "d"], 2) => 0.5
Too short :: precision(["a"], ["a"], 2) => 0.0
The same text :: precision(["a", "b"], ["a", "b"], 1) => 1.0
`,
    [
      "Make the n-grams of both.",
      "Cross each match off, so it can't be used twice.",
      "Divide by the number in what was said.",
    ],
    "Counting every repeat as a match.",
  ),
  problem(
    "nlp",
    "easy",
    "pad-batch",
    "Sentences of the same length",
    "batches, padding",
    "Write `pad(rows, fill=0)`: rows of token numbers filled up at the end to the length of the longest. Also give the masks, 1 for real and 0 for filled: `(rows, masks)`.",
    "def pad(rows, fill=0):",
    `
def pad(rows, fill=0):
    size = max((len(r) for r in rows), default=0)
    return (
        [list(r) + [fill] * (size - len(r)) for r in rows],
        [[1] * len(r) + [0] * (size - len(r)) for r in rows],
    )
`,
    `
Two lengths :: pad([[5, 6, 7], [8]]) => ([[5, 6, 7], [8, 0, 0]], [[1, 1, 1], [1, 0, 0]])
---
A real 0 isn't filling :: pad([[0, 1], [2]], fill=9)[1] => [[1, 1], [1, 0]]
Nothing :: pad([]) => ([], [])
`,
    [
      "Find the longest first.",
      "`[fill] * missing` makes the filling.",
      "Make the mask from the lengths and not from the values.",
    ],
    "Building the mask by comparing with the fill value.",
  ),
  problem(
    "nlp",
    "medium",
    "tag-spans",
    "Names in a sentence",
    "NER, spans",
    "Tags look like `B-PER`, `I-PER` and `O`. Write `spans(tags)`: `(kind, first, last)` for each name. An `I-` that doesn't continue the same kind starts a new one.",
    "def spans(tags):",
    `
def spans(tags):
    out = []
    going = None
    for i, tag in enumerate(tags):
        if tag == "O":
            going = None
            continue
        place, kind = tag.split("-", 1)
        if place == "I" and going == kind:
            out[-1] = (kind, out[-1][1], i)
        else:
            out.append((kind, i, i))
        going = kind
    return out
`,
    `
Two names :: spans(["B-PER", "I-PER", "O", "B-ORG"]) => [("PER", 0, 1), ("ORG", 3, 3)]
---
Two names side by side :: spans(["B-PER", "B-PER"]) => [("PER", 0, 0), ("PER", 1, 1)]
An I- out of nowhere :: spans(["O", "I-LOC", "I-PER"]) => [("LOC", 1, 1), ("PER", 2, 2)]
None :: spans(["O", "O"]) => []
`,
    [
      "Remember which kind is going on right now.",
      "B always begins. I goes on only if the kind fits.",
      "O ends whatever was going on.",
    ],
    "Letting I-PER continue an ORG.",
  ),
  /* -------------------------------------------------------------------------------- Vision */
  problem(
    "cv",
    "easy",
    "grey",
    "Colour to grey",
    "pixels",
    "Pixels are `(r, g, b)` from 0 to 255. Write `grey(image)` for rows of pixels: `0.299 r + 0.587 g + 0.114 b`, rounded to a whole number.",
    "def grey(image):",
    `
def grey(image):
    return [[round(0.299 * r + 0.587 * g + 0.114 * b) for r, g, b in row] for row in image]
`,
    `
Pure colours :: grey([[(255, 0, 0), (0, 255, 0), (0, 0, 255)]]) => [[76, 150, 29]]
---
White and black :: grey([[(255, 255, 255)], [(0, 0, 0)]]) => [[255], [0]]
`,
    [
      "One number for each pixel.",
      "Our eyes see green the brightest, so it weighs most.",
      "Two loops: rows, then pixels.",
    ],
    "Averaging the three, which makes blue far too bright.",
  ),
  problem(
    "cv",
    "medium",
    "convolve",
    "Slide a filter",
    "convolution",
    "Write `convolve(image, kernel)`: slide the kernel over the image without padding, multiply and add up (without turning the kernel round, as networks do).",
    "def convolve(image, kernel):",
    `
def convolve(image, kernel):
    kh, kw = len(kernel), len(kernel[0])
    return [
        [
            sum(kernel[a][b] * image[r + a][c + b] for a in range(kh) for b in range(kw))
            for c in range(len(image[0]) - kw + 1)
        ]
        for r in range(len(image) - kh + 1)
    ]
`,
    `
An edge :: convolve([[0, 0, 9], [0, 0, 9]], [[-1, 1]]) => [[0, 9], [0, 9]]
---
The kernel isn't turned :: convolve([[1, 2], [3, 4]], [[1, 0], [0, 0]]) => [[1]]
One pixel at a time :: convolve([[1, 2]], [[2]]) => [[2, 4]]
`,
    [
      "The result is smaller: height − kernel + 1.",
      "Four loops: two for the place, two for the kernel.",
      "Multiply what lies on top of each other.",
    ],
    "Making the result as large as the image and falling off the edge.",
  ),
  problem(
    "cv",
    "easy",
    "max-pool",
    "Keep the strongest",
    "pooling",
    "Write `pool(image, size)`: the largest value of each `size × size` block. Rows and columns left over at the edge are dropped.",
    "def pool(image, size):",
    `
def pool(image, size):
    return [
        [
            max(image[r + a][c + b] for a in range(size) for b in range(size))
            for c in range(0, len(image[0]) - size + 1, size)
        ]
        for r in range(0, len(image) - size + 1, size)
    ]
`,
    `
Two by two :: pool([[1, 2, 5, 0], [3, 4, 1, 1]], 2) => [[4, 5]]
---
A column left over :: pool([[1, 2, 9], [3, 4, 9]], 2) => [[4]]
All negative :: pool([[-5, -2], [-3, -4]], 2) => [[-2]]
`,
    [
      "Step by `size` and not by 1.",
      "`range(0, height − size + 1, size)` drops what's left over.",
      "The largest of the block.",
    ],
    "Starting the largest at 0.",
  ),
  problem(
    "cv",
    "medium",
    "iou",
    "How well do the boxes fit?",
    "IoU, detection",
    "Boxes are `(x1, y1, x2, y2)`. Write `iou(a, b)`: the shared area over the area of both together. Boxes that don't touch give 0.0.",
    "def iou(a, b):",
    `
def iou(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    both = area(a) + area(b) - w * h
    return w * h / both if both else 0.0
`,
    `
Half over each other :: iou((0, 0, 2, 2), (1, 0, 3, 2)) ~> 0.33333
Far apart :: iou((0, 0, 1, 1), (5, 5, 6, 6)) => 0.0
---
The same :: iou((1, 1, 4, 4), (1, 1, 4, 4)) => 1.0
Apart in both directions :: iou((0, 0, 1, 1), (3, 3, 4, 4)) => 0.0
One inside another :: iou((0, 0, 4, 4), (0, 0, 2, 2)) => 0.25
`,
    [
      "The shared box: the larger of the starts, the smaller of the ends.",
      "Width and height can't be below 0.",
      "Both together: area + area − shared.",
    ],
    "Two negative sides multiplied, which gives a shared area where there's none.",
  ),
  problem(
    "cv",
    "hard",
    "nms",
    "One box for each thing",
    "NMS, detection",
    "Write `keep(boxes, scores, limit)`: go through boxes from the highest score down (ties: the smaller number first). Keep a box if its IoU with every kept box is **at most** `limit`. Return the numbers of the kept boxes in that order.",
    "def keep(boxes, scores, limit):",
    `
def iou(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    both = area(a) + area(b) - w * h
    return w * h / both if both else 0.0


def keep(boxes, scores, limit):
    out = []
    for i in sorted(range(len(boxes)), key=lambda i: (-scores[i], i)):
        if all(iou(boxes[i], boxes[j]) <= limit for j in out):
            out.append(i)
    return out
`,
    `
Twice the same thing :: keep([(0, 0, 10, 10), (1, 0, 11, 10), (50, 50, 60, 60)], [0.8, 0.9, 0.7], 0.5) => [1, 2]
---
A box that was dropped drops nobody :: keep([(0, 0, 10, 10), (4, 0, 14, 10), (8, 0, 18, 10)], [0.9, 0.8, 0.7], 0.4) => [0, 2]
None :: keep([], [], 0.5) => []
`,
    [
      "Sort the numbers of the boxes by score.",
      "Compare only with boxes you've kept.",
      "You need IoU as a helper.",
    ],
    "Comparing with dropped boxes too, which loses real things.",
  ),
  problem(
    "cv",
    "medium",
    "conv-params",
    "What does this layer cost?",
    "parameters, convolution",
    "Write `cost(height, width, channels, filters, kernel, stride=1, padding=0)`: `(parameters with biases, output height, output width, multiplications)`.",
    "def cost(height, width, channels, filters, kernel, stride=1, padding=0):",
    `
def cost(height, width, channels, filters, kernel, stride=1, padding=0):
    h = (height + 2 * padding - kernel) // stride + 1
    w = (width + 2 * padding - kernel) // stride + 1
    weights = kernel * kernel * channels * filters
    return weights + filters, h, w, weights * h * w
`,
    `
A first layer :: cost(28, 28, 1, 32, 3) => (320, 26, 26, 194688)
---
Same size with padding :: cost(32, 32, 3, 8, 3, 1, 1)[1:3] => (32, 32)
Half the size :: cost(224, 224, 3, 64, 7, 2, 3) => (9472, 112, 112, 118013952)
`,
    [
      "One filter: kernel × kernel × channels, plus one bias.",
      "The size: (n + 2p − k) // s + 1.",
      "Each weight is used once for each place of the output.",
    ],
    "Multiplying the parameters by the size of the image.",
  ),
  problem(
    "cv",
    "easy",
    "flip-crop",
    "More pictures from one",
    "augmentation",
    "Write `variants(image)`: the image itself, flipped left to right, and turned by 90° clockwise, as new lists.",
    "def variants(image):",
    `
def variants(image):
    return [
        [list(row) for row in image],
        [row[::-1] for row in image],
        [list(row) for row in zip(*image[::-1])],
    ]
`,
    `
Three versions :: variants([[1, 2], [3, 4]]) => [[[1, 2], [3, 4]], [[2, 1], [4, 3]], [[3, 1], [4, 2]]]
---
Not square :: variants([[1, 2, 3]])[2] => [[1], [2], [3]]
New lists :: (lambda im: variants(im)[0] is not im)([[1]]) => True
`,
    [
      "Flipping: turn each row round.",
      "Turning by 90°: columns become rows.",
      "`zip(*image[::-1])` gives the columns from bottom to top.",
    ],
    "Turning the wrong way.",
  ),
  /* ------------------------------------------------------------ Language models, retrieval */
  problem(
    "genai",
    "easy",
    "temperature",
    "Bold or careful?",
    "sampling, temperature",
    "Write `chances(scores, temperature)`: softmax of `scores / temperature`, rounded to 4 places. At temperature 0, the highest score gets everything (the first, if equal).",
    "def chances(scores, temperature):",
    `
from math import exp


def chances(scores, temperature):
    top = max(scores)
    if temperature == 0:
        best = scores.index(top)
        return [float(i == best) for i in range(len(scores))]
    parts = [exp((s - top) / temperature) for s in scores]
    return [round(p / sum(parts), 4) for p in parts]
`,
    `
As it is :: chances([1.0, 2.0], 1.0) => [0.2689, 0.7311]
Always the best :: chances([1.0, 2.0], 0) => [0.0, 1.0]
---
Hot: nearly equal :: chances([1.0, 2.0], 100) => [0.4975, 0.5025]
Cold: nearly certain :: chances([1.0, 2.0], 0.1) => [0.0, 1.0]
A tie at 0 :: chances([3.0, 3.0], 0) => [1.0, 0.0]
`,
    [
      "Divide the scores first.",
      "Take off the largest, so nothing overflows.",
      "Temperature 0 needs its own answer.",
    ],
    "Dividing the chances and not the scores.",
  ),
  problem(
    "genai",
    "medium",
    "top-p",
    "Only the likely words",
    "sampling, top-p",
    "Write `nucleus(chances, p)`: `chances` maps words to chances. Keep the most likely words until they reach at least `p` together (ties by the alphabet). Return them with chances that add up to 1, rounded to 4 places.",
    "def nucleus(chances, p):",
    `
def nucleus(chances, p):
    kept, total = {}, 0.0
    for word in sorted(chances, key=lambda w: (-chances[w], w)):
        kept[word] = chances[word]
        total += chances[word]
        if total >= p - 1e-12:
            break
    return {word: round(c / total, 4) for word, c in kept.items()}
`,
    `
Two are enough :: nucleus({"a": 0.5, "b": 0.3, "c": 0.2}, 0.8) => {"a": 0.625, "b": 0.375}
---
Always at least one :: nucleus({"a": 0.5, "b": 0.5}, 0.0) => {"a": 1.0}
Everything :: nucleus({"x": 0.4, "y": 0.6}, 1.0) => {"y": 0.6, "x": 0.4}
`,
    [
      "Sort from the most likely down.",
      "Stop after the word with which you reach p.",
      "Divide what's left by its sum.",
    ],
    "Leaving out the word that crosses the line.",
  ),
  problem(
    "genai",
    "medium",
    "chunk-overlap",
    "Cut a long text",
    "RAG, chunking",
    "Write `chunks(words, size, overlap)`: pieces of `size` words, where each starts with the last `overlap` words of the one before. The last piece may be shorter, but there's never a piece that adds no new word. Raise `ValueError` if `overlap >= size`.",
    "def chunks(words, size, overlap):",
    `
def chunks(words, size, overlap):
    if overlap >= size:
        raise ValueError("The overlap has to be smaller than the piece")
    out, at = [], 0
    while at < len(words):
        out.append(words[at : at + size])
        if at + size >= len(words):
            break
        at += size - overlap
    return out
`,
    `
Overlap of one :: chunks([1, 2, 3, 4, 5], 3, 1) => [[1, 2, 3], [3, 4, 5]]
---
A shorter last piece :: chunks([1, 2, 3, 4], 3, 1) => [[1, 2, 3], [3, 4]]
Nothing that's only repeated :: chunks([1, 2, 3], 3, 2) => [[1, 2, 3]]
No words :: chunks([], 3, 1) => []
`,
    [
      "Each piece starts `size − overlap` further on.",
      "Stop as soon as a piece has reached the end.",
      "An overlap as large as the piece would never move on.",
    ],
    "A last piece that holds only words that were there already.",
  ),
  problem(
    "genai",
    "medium",
    "vector-search",
    "Find the closest texts",
    "RAG, embeddings",
    "Write `search(index, query, k, least=0.0)`: `index` maps names to vectors. Return the `k` best as `(name, similarity)`, by cosine, rounded to 3 places, only those of at least `least`. Ties by name.",
    "def search(index, query, k, least=0.0):",
    `
from math import sqrt


def search(index, query, k, least=0.0):
    size = lambda v: sqrt(sum(x * x for x in v))
    found = []
    for name, v in index.items():
        both = size(v) * size(query)
        score = sum(a * b for a, b in zip(v, query)) / both if both else 0.0
        if score >= least:
            found.append((name, round(score, 3)))
    return sorted(found, key=lambda f: (-f[1], f[0]))[:k]
`,
    `
The best two :: search({"a": [1, 0], "b": [1, 1], "c": [0, 1]}, [1, 0], 2) => [("a", 1.0), ("b", 0.707)]
---
Better nothing than something poor :: search({"a": [0, 1]}, [1, 0], 3, least=0.5) => []
Length doesn't count :: search({"long": [100, 60], "short": [1, 0]}, [1, 0], 1) => [("short", 1.0)]
`,
    [
      "Cosine: the dot product over both lengths.",
      "Drop the poor ones before you cut to k.",
      "Look out for vectors of length 0.",
    ],
    "Sorting by the plain dot product, which prefers long vectors.",
  ),
  problem(
    "genai",
    "medium",
    "fuse-ranks",
    "Two searches, one list",
    "hybrid search",
    "Write `fuse(lists, k=60)`: join several ranked lists: each item gets `1 / (k + place)` from each list it's in, with places from 1. Return the items from best to worst, ties by the alphabet.",
    "def fuse(lists, k=60):",
    `
def fuse(lists, k=60):
    score = {}
    for ranked in lists:
        for place, item in enumerate(ranked, 1):
            score[item] = score.get(item, 0) + 1 / (k + place)
    return sorted(score, key=lambda item: (-round(score[item], 12), item))
`,
    `
In both lists beats first in one :: fuse([["a", "b"], ["c", "b"]]) => ["b", "a", "c"]
---
One list stays as it is :: fuse([["z", "y", "x"]]) => ["z", "y", "x"]
Nothing :: fuse([[], []]) => []
`,
    [
      "Scores of different searches can't be compared, but places can.",
      "Add up for each item.",
      "Places start at 1.",
    ],
    "Adding the raw scores of both searches.",
  ),
  problem(
    "genai",
    "easy",
    "fit-budget",
    "What fits in the window?",
    "context window",
    "Write `fit(messages, budget)`: messages are `(role, tokens)`. Always keep the first (the system message). Then keep as many of the **latest** as fit, in their old order, without a gap.",
    "def fit(messages, budget):",
    `
def fit(messages, budget):
    first, rest = messages[0], messages[1:]
    left, kept = budget - first[1], []
    for message in reversed(rest):
        if message[1] > left:
            break
        left -= message[1]
        kept.append(message)
    return [first, *reversed(kept)]
`,
    `
The oldest goes :: fit([("system", 10), ("user", 50), ("ai", 20), ("user", 10)], 45) => [("system", 10), ("ai", 20), ("user", 10)]
---
No gaps :: fit([("system", 1), ("user", 2), ("ai", 90), ("user", 5)], 20) => [("system", 1), ("user", 5)]
Everything fits :: len(fit([("system", 1), ("user", 1), ("ai", 1)], 99)) => 3
`,
    [
      "Set aside the system message first.",
      "Go backwards from the newest.",
      "Stop at the first that doesn't fit, and don't skip it.",
    ],
    "Skipping a long one and going on, which leaves a hole in the talk.",
  ),
  problem(
    "genai",
    "medium",
    "json-answer",
    "Get JSON out of an answer",
    "structured output, parsing",
    "Models like to talk around their JSON. Write `extract(text)`: the first complete JSON **object** in the text, as a dictionary, or `None`. Curly brackets inside texts mustn't confuse you.",
    "def extract(text):",
    `
import json


def extract(text):
    reader = json.JSONDecoder()
    at = text.find("{")
    while at != -1:
        try:
            found, _ = reader.raw_decode(text, at)
            return found
        except json.JSONDecodeError:
            at = text.find("{", at + 1)
    return None
`,
    `
With talk around it :: extract('Sure! {"a": 1} Hope that helps.') => {"a": 1}
None in there :: extract("I can't do that.") => None
---
Brackets inside a text :: extract('{"code": "if (x) { y }"} {"b": 2}') => {"code": "if (x) { y }"}
Nested :: extract('x {"a": {"b": [1, 2]}} y') => {"a": {"b": [1, 2]}}
A false start :: extract('use {name} like {"name": "Asha"}') => {"name": "Asha"}
`,
    [
      "Try to read JSON from each opening bracket.",
      "`JSONDecoder().raw_decode(text, at)` reads one value and stops.",
      "If it fails, go on to the next bracket.",
    ],
    "Cutting from the first to the last bracket, which breaks when there are two.",
  ),
  problem(
    "genai",
    "medium",
    "token-cost",
    "What does this chat cost?",
    "cost, caching",
    "Write `cost(calls, price_in, price_out, cached=0.1)`: calls are `(new input, cached input, output)` in tokens, prices per million. Cached input costs `cached` times the price. Return the total, rounded to 6 places.",
    "def cost(calls, price_in, price_out, cached=0.1):",
    `
def cost(calls, price_in, price_out, cached=0.1):
    total = sum((new + old * cached) * price_in + out * price_out for new, old, out in calls)
    return round(total / 1_000_000, 6)
`,
    `
One call :: cost([(1000, 0, 500)], 2.0, 8.0) => 0.006
---
The cache saves nine tenths :: cost([(0, 1_000_000, 0)], 2.0, 8.0) => 0.2
Several :: cost([(100, 0, 0), (100, 0, 0)], 10.0, 1.0) => 0.002
No calls :: cost([], 1, 1) => 0.0
`,
    [
      "Three kinds of tokens, three prices.",
      "Prices are per million: divide once at the end.",
      "Cached input is input, only cheaper.",
    ],
    "Counting cached tokens at the full price.",
  ),
  problem(
    "genai",
    "hard",
    "attention",
    "Look back at what matters",
    "attention",
    "Write `attend(q, k, v)` for lists of vectors: `softmax(q · k / √d)` over the keys, then the weighted sum of `v`. With **causal** masking: place i sees only places up to i. `d` is the length of a key. Rounded to 4 places.",
    "def attend(q, k, v):",
    `
from math import exp, sqrt


def attend(q, k, v):
    root, out = sqrt(len(k[0])), []
    for i, query in enumerate(q):
        scores = [sum(a * b for a, b in zip(query, key)) / root for key in k[: i + 1]]
        top = max(scores)
        parts = [exp(s - top) for s in scores]
        weights = [p / sum(parts) for p in parts]
        out.append([round(sum(w * row[c] for w, row in zip(weights, v)), 4) for c in range(len(v[0]))])
    return out
`,
    `
The first sees only itself :: attend([[1.0], [0.0]], [[1.0], [1.0]], [[10.0], [20.0]]) => [[10.0], [15.0]]
---
A strong match takes nearly all :: attend([[0.0], [50.0]], [[1.0], [0.0]], [[1.0], [2.0]]) => [[1.0], [1.0]]
Divided by the root :: attend([[0, 0, 0, 0], [2, 0, 0, 0]], [[1, 0, 0, 0], [0, 0, 0, 0]], [[1.0], [0.0]]) => [[1.0], [0.7311]]
`,
    [
      "Each place asks its own question of all places it may see.",
      "Cut the keys at i + 1: that's the mask.",
      "Softmax the scores, then mix the values.",
    ],
    "Masking after the softmax, so the weights don't add up to 1.",
  ),
  problem(
    "genai",
    "medium",
    "cite-check",
    "Is it really in the source?",
    "RAG, grounding",
    "Write `unsupported(claims, sources)`: `claims` is a list of `(quote, source name)`, `sources` maps names to texts. Return the numbers of claims whose quote isn't in that source. Capital letters and extra spaces don't matter.",
    "def unsupported(claims, sources):",
    `
def unsupported(claims, sources):
    plain = lambda text: " ".join(text.lower().split())
    known = {name: plain(text) for name, text in sources.items()}
    return [i for i, (quote, name) in enumerate(claims) if plain(quote) not in known.get(name, "\\0")]
`,
    `
One is made up :: unsupported([("Refunds take  5 days", "faq"), ("Refunds are instant", "faq")], {"faq": "Note: refunds take 5 days."}) => [1]
---
A source that doesn't exist :: unsupported([("x", "nowhere")], {}) => [0]
The right words in the wrong source :: unsupported([("open at 9", "a")], {"a": "closed", "b": "open at 9"}) => [0]
`,
    [
      "Bring both texts into the same form first.",
      "`split()` without arguments eats all kinds of spaces.",
      "A missing source supports nothing.",
    ],
    "Searching in all sources together.",
  ),
  /* ----------------------------------------------------------------------- LLMs from scratch */
  problem(
    "llm_scratch",
    "easy",
    "char-tokens",
    "Letters to numbers and back",
    "tokenisation",
    "Write `roundtrip(train, text)`: make a vocabulary from the sorted different letters of `train`, with numbers from 0. Return `(numbers, text again)`. Letters that aren't in it are skipped.",
    "def roundtrip(train, text):",
    `
def roundtrip(train, text):
    letters = sorted(set(train))
    number = {letter: i for i, letter in enumerate(letters)}
    ids = [number[c] for c in text if c in number]
    return ids, "".join(letters[i] for i in ids)
`,
    `
There and back :: roundtrip("banana", "nab") => ([2, 0, 1], "nab")
---
An unknown letter :: roundtrip("ab", "axb") => ([0, 1], "ab")
Nothing :: roundtrip("abc", "") => ([], "")
`,
    [
      "Sort the different letters: the place is the number.",
      "One dictionary for there, the list itself for back.",
      "Skip what the dictionary doesn't know.",
    ],
    "Numbering letters in the order in which a set happens to give them.",
  ),
  problem(
    "llm_scratch",
    "medium",
    "loss-perplexity",
    "How surprised is the model?",
    "cross-entropy, perplexity",
    "Write `surprise(chances)`: the chances a model gave to each word that really came. Return `(average −ln, perplexity)`, rounded to 4 places.",
    "def surprise(chances):",
    `
from math import exp, log


def surprise(chances):
    loss = -sum(log(max(p, 1e-12)) for p in chances) / len(chances)
    return round(loss, 4) + 0.0, round(exp(loss), 4)
`,
    `
One of four, each time :: surprise([0.25, 0.25]) => (1.3863, 4.0)
---
Always sure and right :: surprise([1.0, 1.0]) => (0.0, 1.0)
Mixed :: surprise([0.5, 0.125]) => (1.3863, 4.0)
`,
    [
      "−ln of a small chance is large: a big surprise.",
      "Average first, then exp.",
      "Perplexity: between how many words was it choosing?",
    ],
    "Averaging the chances and then taking the log.",
  ),
  problem(
    "llm_scratch",
    "medium",
    "lora-count",
    "Train a little of a large model",
    "LoRA",
    "A layer has `rows × columns` weights. LoRA leaves them alone and trains `A (rows × r)` and `B (r × columns)`. Write `lora(layers, r)`: `(all weights, trained weights, trained share in % rounded to 2 places)`.",
    "def lora(layers, r):",
    `
def lora(layers, r):
    full = sum(a * b for a, b in layers)
    small = sum(r * (a + b) for a, b in layers)
    return full, small, round(100 * small / full, 2)
`,
    `
One layer :: lora([(1000, 1000)], 8) => (1000000, 16000, 1.6)
---
Several :: lora([(100, 200), (300, 100)], 2) => (50000, 1400, 2.8)
`,
    [
      "A has rows × r, B has r × columns.",
      "Together: r × (rows + columns).",
      "The share is out of the full layer.",
    ],
    "Multiplying rows and columns in the small part as well.",
  ),
  problem(
    "llm_scratch",
    "medium",
    "kv-memory",
    "Memory for a long chat",
    "inference, memory",
    "Write `cache_mb(layers, heads, head_size, tokens, batch=1, bytes_each=2)`: MB (1024²) for the keys **and** values of all layers, rounded to 1 place.",
    "def cache_mb(layers, heads, head_size, tokens, batch=1, bytes_each=2):",
    `
def cache_mb(layers, heads, head_size, tokens, batch=1, bytes_each=2):
    return round(2 * layers * heads * head_size * tokens * batch * bytes_each / 1024**2, 1)
`,
    `
A mid-size model :: cache_mb(32, 32, 128, 4096) => 2048.0
---
Shared keys save a lot :: cache_mb(32, 8, 128, 4096) => 512.0
Twice the people :: cache_mb(1, 1, 1024, 1024, batch=2) => 8.0
`,
    [
      "For each token and layer, one key and one value.",
      "Each has heads × head size numbers.",
      "Don't forget the factor 2 for both.",
    ],
    "Counting only the keys.",
  ),
  problem(
    "llm_scratch",
    "hard",
    "beam",
    "Keep several ideas alive",
    "decoding, beam search",
    '`following(words)` gives a dictionary of next words with their chances; `"<end>"` ends a text. Write `beam(following, width, most)`: start with an empty tuple, keep the `width` best unfinished texts (by the product of chances, ties by the text), up to `most` words. Return the best **finished** text without `<end>`, or `None`.',
    "def beam(following, width, most):",
    `
from math import log


def beam(following, width, most):
    alive, done = [(0.0, ())], []
    for _ in range(most):
        new = []
        for score, text in alive:
            for word, chance in following(text).items():
                if chance > 0:
                    item = (score + log(chance), text + (word,))
                    (done if word == "<end>" else new).append(item)
        alive = sorted(new, key=lambda x: (-x[0], x[1]))[:width]
        if not alive:
            break
    if not done:
        return None
    return min(done, key=lambda x: (-x[0], x[1]))[1][:-1]
`,
    `
The best first word isn't the best text :: beam(lambda t: {(): {"a": 0.6, "b": 0.4}, ("a",): {"x": 0.5, "<end>": 0.3}, ("b",): {"<end>": 0.9}}.get(t, {"<end>": 0.1}), 2, 3) => ("b",)
---
A width of one is greedy :: beam(lambda t: {(): {"a": 0.6, "b": 0.4}, ("a",): {"<end>": 0.3}}.get(t, {"<end>": 1.0}), 1, 3) => ("a",)
Never finished :: beam(lambda t: {"a": 1.0}, 2, 3) => None
`,
    [
      "Keep pairs of score and text.",
      "Add logs in place of multiplying chances.",
      "Finished texts go into a list of their own and take no place in the beam.",
    ],
    "Ending as soon as one text is finished.",
  ),
  /* -------------------------------------------------------------------------------- Agents */
  problem(
    "agents",
    "easy",
    "tool-call",
    "Do what the model asks",
    "tools",
    'Write `run(call, tools)`: `call` is `{"name": …, "args": {…}}`, `tools` maps names to functions. Return `{"ok": True, "result": …}` or `{"ok": False, "error": …}`: `"unknown tool: x"` for a missing one, otherwise the text of the exception. Never let an exception through.',
    "def run(call, tools):",
    `
def run(call, tools):
    name = call.get("name")
    if name not in tools:
        return {"ok": False, "error": f"unknown tool: {name}"}
    try:
        return {"ok": True, "result": tools[name](**call.get("args", {}))}
    except Exception as error:
        return {"ok": False, "error": str(error)}
`,
    `
A good call :: run({"name": "add", "args": {"a": 1, "b": 2}}, {"add": lambda a, b: a + b}) => {"ok": True, "result": 3}
A tool that doesn't exist :: run({"name": "fly"}, {}) => {"ok": False, "error": "unknown tool: fly"}
---
A tool that breaks :: run({"name": "f", "args": {"x": "a"}}, {"f": lambda x: int(x)})["ok"] => False
Wrong arguments :: run({"name": "f", "args": {"y": 1}}, {"f": lambda x: x})["ok"] => False
No arguments :: run({"name": "now"}, {"now": lambda: 5}) => {"ok": True, "result": 5}
`,
    [
      "Look the tool up first.",
      "`tools[name](**args)` passes the arguments by name.",
      "Catch everything a tool may throw, so the agent can read it.",
    ],
    "Letting the exception end the whole agent.",
  ),
  problem(
    "agents",
    "medium",
    "agent-loop",
    "Think, act, look",
    "agent loop",
    '`model(history)` returns `("tool", name, argument)` or `("answer", text)`. Write `solve(model, tools, question, most=5)`: start with `[("user", question)]`, and add `("tool", name, result)` after each tool. Return the answer, or `"gave up"` after `most` model calls.',
    "def solve(model, tools, question, most=5):",
    `
def solve(model, tools, question, most=5):
    history = [("user", question)]
    for _ in range(most):
        step = model(list(history))
        if step[0] == "answer":
            return step[1]
        _, name, argument = step
        history.append(("tool", name, tools[name](argument)))
    return "gave up"
`,
    `
One tool, then an answer :: solve(lambda h: ("tool", "len", h[0][1]) if len(h) == 1 else ("answer", h[1][2]), {"len": len}, "hello") => 5
Never an answer :: solve(lambda h: ("tool", "len", "x"), {"len": len}, "hi", most=3) => "gave up"
---
An answer at once :: solve(lambda h: ("answer", "yes"), {}, "?") => "yes"
It's called at most that often :: (lambda seen: (solve(lambda h: (seen.append(1), ("tool", "len", "x"))[1], {"len": len}, "q", most=4), len(seen))[1])([]) => 4
`,
    [
      "A loop with a limit, never `while True`.",
      "The history is the agent's memory: add each result.",
      "After the loop there was no answer.",
    ],
    "No limit, so a confused model runs (and costs) forever.",
  ),
  problem(
    "agents",
    "medium",
    "check-args",
    "Check before you act",
    "tools, validation",
    'Write `problems(args, schema)`: `schema` maps names to `(type name, required)`, with types `text`, `number`, `yesno`. Return sorted messages: `"missing: x"`, `"unknown: y"`, `"wrong type: z"`. True and False aren\'t numbers.',
    "def problems(args, schema):",
    `
def problems(args, schema):
    fits = {
        "text": lambda v: isinstance(v, str),
        "number": lambda v: isinstance(v, (int, float)) and not isinstance(v, bool),
        "yesno": lambda v: isinstance(v, bool),
    }
    out = [f"missing: {n}" for n, (_, needed) in schema.items() if needed and n not in args]
    for name, value in args.items():
        if name not in schema:
            out.append(f"unknown: {name}")
        elif not fits[schema[name][0]](value):
            out.append(f"wrong type: {name}")
    return sorted(out)
`,
    `
Three kinds of trouble :: problems({"n": "5", "x": 1}, {"n": ("number", True), "to": ("text", True)}) => ["missing: to", "unknown: x", "wrong type: n"]
---
All fine, one left out :: problems({"a": 1.5}, {"a": ("number", True), "b": ("text", False)}) => []
True is no number :: problems({"a": True}, {"a": ("number", True)}) => ["wrong type: a"]
`,
    [
      "One pass over the schema for what's missing.",
      "One pass over the arguments for the rest.",
      "In Python, True is an int: check for it.",
    ],
    "Accepting True as the number 1.",
  ),
  problem(
    "agents",
    "hard",
    "loop-guard",
    "Notice when it goes in circles",
    "agent safety",
    "Write `circling(steps, times=3)`: `steps` is a list of tool calls (any comparable values). Return `True` if the list ends with the same block of 1 to 3 steps, `times` times in a row.",
    "def circling(steps, times=3):",
    `
def circling(steps, times=3):
    for size in range(1, 4):
        need = size * times
        if len(steps) >= need and steps[-need:] == steps[-size:] * times:
            return True
    return False
`,
    `
The same call three times :: circling(["a", "b", "b", "b"]) => True
Two calls that take turns :: circling(["x", "a", "b", "a", "b", "a", "b"]) => True
---
It was a circle, but it's out :: circling(["b", "b", "b", "c"]) => False
Too short :: circling(["a", "a"]) => False
Three steps :: circling([1, 2, 3] * 3) => True
Twice is enough here :: circling(["a", "a"], times=2) => True
`,
    [
      "Only the end of the list matters.",
      "Try blocks of 1, 2 and 3 steps.",
      "Compare the end with the last block repeated.",
    ],
    "Looking only for the same single call.",
  ),
  problem(
    "agents",
    "medium",
    "ask-human",
    "When to ask a person",
    "human in the loop",
    "Write `decide(action, rules)`: `rules` is a list of `(name pattern, limit, answer)`. The first rule whose pattern fits the action's `name` (`*` at the end fits any rest) and whose `limit` is `None` or at least the action's `amount` (0 if missing) decides. Without a rule: `\"ask\"`.",
    "def decide(action, rules):",
    `
def decide(action, rules):
    name, amount = action["name"], action.get("amount", 0)
    for pattern, limit, answer in rules:
        fits = name.startswith(pattern[:-1]) if pattern.endswith("*") else name == pattern
        if fits and (limit is None or amount <= limit):
            return answer
    return "ask"
`,
    `
Small refunds go through :: decide({"name": "refund", "amount": 200}, [("refund", 500, "allow")]) => "allow"
Large ones don't :: decide({"name": "refund", "amount": 900}, [("refund", 500, "allow")]) => "ask"
---
A star :: decide({"name": "read_file"}, [("read_*", None, "allow")]) => "allow"
The first that fits :: decide({"name": "delete_all"}, [("delete_*", None, "deny"), ("*", None, "allow")]) => "deny"
No rules :: decide({"name": "x"}, []) => "ask"
`,
    [
      "Go through the rules in order.",
      "A star at the end: compare only the beginning.",
      "Without a rule, take the safe answer.",
    ],
    "Allowing what no rule speaks about.",
  ),
  problem(
    "agents",
    "medium",
    "retry-wait",
    "Try again, but politely",
    "retries, backoff",
    "Write `attempt(work, wait, most=4, base=1)`: call `work()`. If it raises `TimeoutError`, call `wait(seconds)` with `base`, `2·base`, `4·base`… and try again, `most` tries in all. After the last failed try, let the error through, without waiting. Other errors go through at once.",
    "def attempt(work, wait, most=4, base=1):",
    `
def attempt(work, wait, most=4, base=1):
    for i in range(most):
        try:
            return work()
        except TimeoutError:
            if i == most - 1:
                raise
            wait(base * 2**i)
`,
    `
Works the third time :: (lambda waits, left: (attempt(lambda: "ok" if not left else (left.pop(), exec("raise TimeoutError()")), waits.append), waits))([], [1, 1]) => ("ok", [1, 2])
---
At once: no waiting :: (lambda waits: (attempt(lambda: 7, waits.append), waits))([]) => (7, [])
Waits double from the base :: (lambda waits, left: (attempt(lambda: 1 if not left else (left.pop(), exec("raise TimeoutError()")), waits.append, base=5), waits)[1])([], [1, 1, 1]) => [5, 10, 20]
`,
    [
      "A loop over the tries, with return in the middle.",
      "Catch only TimeoutError.",
      "On the last try, `raise` lets the same error through.",
    ],
    "Waiting once more after the last try.",
  ),
  problem(
    "agents",
    "medium",
    "short-memory",
    "Remember what matters",
    "memory",
    "Write `remember(notes, size)`: notes are `(time, weight, text)`. Keep the `size` with the highest `weight × 0.9^(age)`, where age is the newest time minus the note's. Return the texts in order of time.",
    "def remember(notes, size):",
    `
def remember(notes, size):
    if not notes:
        return []
    now = max(t for t, _, _ in notes)
    best = sorted(notes, key=lambda n: (-n[1] * 0.9 ** (now - n[0]), -n[0]))[:size]
    return [text for _, _, text in sorted(best)]
`,
    `
An important old one stays :: remember([(0, 10, "allergic to nuts"), (5, 1, "said hi"), (9, 2, "wants pasta")], 2) => ["allergic to nuts", "wants pasta"]
---
Equal weights: the newer ones :: remember([(1, 1, "a"), (2, 1, "b"), (3, 1, "c")], 2) => ["b", "c"]
Nothing yet :: remember([], 3) => []
`,
    [
      "Each note fades with its age.",
      "Sort by the faded weight, and cut.",
      "Then sort what's left by time.",
    ],
    "Keeping only the newest, which forgets the allergy.",
  ),
];
