import { formula, h, list, p, py, tip, warn } from "../desk/kit.js";
import { brief } from "./brief.js";
import type { BuiltRound } from "./kit.js";

/** Rounds for the LLM Engineer path: choosing words, making tokens, and serving fast. */
export const llmEngineerRounds: BuiltRound[] = [
  brief({
    id: "sim-next-word",
    role: "llm_engineer",
    difficulty: "easy",
    minutes: 60,
    title: "The Bot That Repeats Itself",
    company: "Kahani Ghar",
    hook: "A story writer says “the river the river the river”. Write the part that picks each next word: temperature, top-k, top-p and a cure for loops.",
    skills: ["sampling", "softmax", "top-p", "decoding"],
    story: [
      "**Kahani Ghar** makes bedtime stories in eight languages. Its model is good, but its output isn't: at a low temperature it loops, at a high one a prince eats a carburettor.",
      "The team changed settings at random for a month. Nobody knew that `top_p=0.9` was being applied **before** the temperature, so the two fought each other.",
      "You write `decode.py`: the small, exact piece of code between the model's scores and the next word.",
    ],
    goals: [
      "Settings do what their names say, in a fixed order.",
      "Stories vary, and never fall into a loop.",
    ],
    must: [
      "`softmax(scores, temperature)` returns chances that add up to 1 and never overflows. A temperature of 0 gives the best word a chance of 1 (the first one, when several are equal).",
      "`penalise(scores, used, penalty)` makes words that were already used less likely: a positive score is **divided** by the penalty, a negative one **multiplied**. It returns a new list.",
      "`keep_top_k(chances, k)` and `keep_top_p(chances, p)` set all other chances to 0 and rescale the rest to add up to 1. Top-p keeps the most likely words until their sum **reaches** p, and always at least one. For equal chances, the lower index comes first.",
      "`pick(chances, draw)` returns the index chosen by a number `draw` from 0 up to 1, going through the words in order.",
      "`next_word(scores, used, settings, draw)` applies them in this order: penalty, temperature, top-k, top-p, pick. Settings may leave any of `penalty`, `temperature`, `top_k` and `top_p` out.",
    ],
    theory: [
      h("From scores to chances"),
      formula("chance = e^(score / T) / Σ e^(score / T)"),
      p(
        "The model gives a score for every word. Softmax turns scores into chances. T below 1 makes the best word stand out, T above 1 evens things out.",
      ),
      warn(
        "e^1000 is too large for a computer. Subtract the largest score from all of them first: the chances stay the same and nothing overflows.",
      ),
      h("Cutting the silly tail"),
      list([
        "**Top-k** keeps the k best words, always k.",
        "**Top-p** keeps as many as it needs to reach a share such as 0.9. After “Once upon a” that's one word; after “She opened the” it's hundreds.",
      ]),
      h("Why a penalty divides and multiplies"),
      p(
        "Dividing 4 by 1.3 gives 3.1: less likely. But dividing −4 by 1.3 gives −3.1: **more** likely! So negative scores are multiplied.",
      ),
    ],
    client: [
      [
        "What readers complain about",
        "complain, loop, repeat, wrong, readers, parents",
        "“The river the river the river.” A child laughed for ten minutes, and the mother cancelled.",
      ],
      [
        "How varied stories should be",
        "vary, different, same, creative, boring",
        "The same child asks for the same story every night, and wants it a little different. But not a carburettor.",
      ],
      [
        "Testing",
        "test, repeat, same result, check, reproduce",
        "If I give you the same dice roll, I want the same word. Otherwise we can't test anything.",
      ],
      ["Speed", "fast, speed, slow, cost", "This runs for every word, so nothing heavy, please."],
    ],
    data: [
      [
        "data/steps.json",
        "Three moments from a real story, with the model's scores.",
        {
          words: "Six candidate words.",
          scores: "The model's scores for them.",
          used: "Which ones the story has used already.",
        },
        [
          ["after", "best words", "scores"],
          ["Once upon a", "time, river, day", "9.1, 2.0, 1.4"],
          ["She opened the", "door, box, letter", "3.2, 3.0, 2.9"],
        ],
      ],
    ],
    look: ["How far apart the scores are. That decides how many words top-p keeps."],
    ignore: ["The absolute size of the scores: 102 and 101 mean the same as 2 and 1."],
    traps: [
      "Negative scores and the penalty.",
      "Adding up floating point numbers: 0.6 + 0.3 is a hair below 0.9.",
      "`draw` can be 0.9999999 while the chances add up to 0.9999998.",
    ],
    examples: [
      [
        "chances 0.5, 0.3, 0.15, 0.05 with top_p 0.8",
        "0.625, 0.375, 0, 0",
        "0.5 + 0.3 reaches 0.8. The two are rescaled to add up to 1.",
      ],
      ["scores 2 and −1, both used, penalty 2", "1 and −2", "Both became less likely."],
    ],
    bad: [
      "scores[i] / penalty for every used word",
      "A word at −4 rises to −2 and is suddenly more likely than before. The loop gets worse for unlikely words.",
    ],
    play: [
      [
        "Temperature 0",
        "Always the best word",
        [["Story", "She went to the river. The river was a river by the river", 14, 200, true]],
        "Each “river” makes the next “river” more likely. It can't get out by itself.",
      ],
      [
        "Temperature 1.8",
        "Very flat",
        [["Story", "She opened the carburettor and thanked its Tuesday", 9, 200, true]],
        "Each silly word is unlikely, but there are thousands of them.",
      ],
      [
        "Penalty 1.2, temperature 0.8, top-p 0.9",
        "All in the right order",
        [["Story", "She opened the letter. Inside lay a dry leaf and a key.", 13, 210]],
        "Varied, sensible, and no loop.",
      ],
    ],
    needs: [
      ["The model and its scores", ["model"], "", "Where the numbers come from."],
      ["The words used so far", ["memory", "data"], "", "The penalty needs them."],
      [
        "Settings applied in a fixed order",
        ["app", "check"],
        "temperature, top, penalty",
        "The order changes the result.",
      ],
      [
        "One word picked by a dice roll",
        ["app", "tool"],
        "pick, dice, draw, sample",
        "Passed in, so tests can repeat it.",
      ],
    ],
    board: [
      [
        "model:Scores for every word",
        "app:Penalty, temperature, top-k, top-p",
        "app:Pick by a dice roll",
        "data:The story so far",
      ],
    ],
    arrows: [["The story so far", "Penalty, temperature, top-k, top-p"]],
    files: {
      "main.py": `
"""Picks the next word at three moments of a story. Press Run."""
import json
import random

from decode import keep_top_k, keep_top_p, next_word, penalise, pick, softmax

with open("data/steps.json", encoding="utf-8") as handle:
    STEPS = json.load(handle)

if __name__ == "__main__":
    settings = {"penalty": 1.2, "temperature": 0.8, "top_p": 0.9}
    for step in STEPS:
        chosen = [step["words"][next_word(step["scores"], step["used"], settings, random.random())] for _ in range(8)]
        print(step["after"], "->", ", ".join(chosen))
`,
      "decode.py": `
"""From the model's scores to the next word."""
import math


def softmax(scores, temperature=1.0):
    # Your turn: safe for huge scores, and for a temperature of 0.
    return [1 / len(scores)] * len(scores)


def penalise(scores, used, penalty):
    return scores


def keep_top_k(chances, k):
    return chances


def keep_top_p(chances, p):
    return chances


def pick(chances, draw):
    return 0


def next_word(scores, used, settings, draw):
    return pick(softmax(scores), draw)
`,
      "data/steps.json": `
[
  {"after": "Once upon a", "words": ["time", "river", "day", "king", "bus", "tax"], "scores": [9.1, 2.0, 1.4, 1.1, -2.0, -4.0], "used": []},
  {"after": "She opened the", "words": ["door", "box", "letter", "river", "window", "tax"], "scores": [3.2, 3.0, 2.9, 2.6, 2.4, -3.0], "used": [3]},
  {"after": "They sat by the", "words": ["river", "fire", "tree", "door", "road", "tax"], "scores": [5.0, 4.4, 4.1, 2.0, 2.2, -1.0], "used": [0, 3, 5]}
]
`,
    },
    solution: {
      "decode.py": `
"""From the model's scores to the next word."""
import math

EPSILON = 1e-12  # 0.6 + 0.3 is a hair below 0.9


def softmax(scores, temperature=1.0):
    best = max(scores)
    if temperature <= 0:
        first = scores.index(best)
        return [1.0 if i == first else 0.0 for i in range(len(scores))]
    # The largest becomes e^0 = 1, so nothing can overflow.
    weights = [math.exp((score - best) / temperature) for score in scores]
    total = sum(weights)
    return [weight / total for weight in weights]


def penalise(scores, used, penalty):
    seen = set(used)
    return [
        (score / penalty if score > 0 else score * penalty) if i in seen else score
        for i, score in enumerate(scores)
    ]


def _ranked(chances):
    return sorted(range(len(chances)), key=lambda i: (-chances[i], i))


def _keep(chances, kept):
    total = sum(chances[i] for i in kept)
    return [chance / total if i in kept else 0.0 for i, chance in enumerate(chances)]


def keep_top_k(chances, k):
    return _keep(chances, set(_ranked(chances)[:max(1, k)]))


def keep_top_p(chances, p):
    kept, reached = set(), 0.0
    for i in _ranked(chances):
        kept.add(i)
        reached += chances[i]
        if reached >= p - EPSILON:
            break
    return _keep(chances, kept)


def pick(chances, draw):
    passed = 0.0
    for i, chance in enumerate(chances):
        passed += chance
        if draw < passed:
            return i
    # Rounding can leave the sum a hair under 1: the last possible word is right.
    return max(i for i, chance in enumerate(chances) if chance > 0)


def next_word(scores, used, settings, draw):
    chances = softmax(penalise(scores, used, settings.get("penalty", 1.0)), settings.get("temperature", 1.0))
    if settings.get("top_k"):
        chances = keep_top_k(chances, settings["top_k"])
    if settings.get("top_p") is not None:
        chances = keep_top_p(chances, settings["top_p"])
    return pick(chances, draw)
`,
    },
    visible: [
      [
        "Scores become chances, even huge ones",
        `
expect_close(softmax([2, 1]), [0.731058, 0.268941], tol=1e-5)
expect_close(softmax([1002, 1001]), softmax([2, 1]))
`,
      ],
      [
        "Top-p keeps what it needs and rescales",
        `
expect_close(keep_top_p([0.5, 0.3, 0.15, 0.05], 0.8), [0.625, 0.375, 0, 0])
`,
      ],
      [
        "The dice roll decides",
        `
expect_equal([pick([0.2, 0.5, 0.3], d) for d in (0, 0.19, 0.2, 0.69, 0.7, 0.99)], [0, 0, 1, 1, 2, 2])
`,
      ],
    ],
    hidden: [
      [
        "Used words always become less likely",
        `
expect_close(penalise([2.0, -1.0, 3.0], [0, 1], 2), [1, -2, 3])
scores = [1.0, 2.0]; penalise(scores, [0], 2); expect_equal(scores, [1.0, 2.0])
`,
      ],
      [
        "A temperature of 0 picks the first best word",
        `
expect_close(softmax([1, 7, 7], 0), [0, 1, 0])
`,
      ],
      [
        "Top-k and top-p break ties by index and keep at least one",
        `
expect_close(keep_top_k([0.25, 0.25, 0.25, 0.25], 2), [0.5, 0.5, 0, 0])
expect_close(keep_top_p([0.4, 0.6], 0), [0, 1])
expect_close(keep_top_p([0.6, 0.3, 0.1], 0.9), [2 / 3, 1 / 3, 0])
`,
      ],
      [
        "A draw at the very end still lands on a possible word",
        `
expect_equal(pick([0.3, 0.3, 0.3999999, 0.0], 0.99999999), 2)
`,
      ],
      [
        "The settings are applied in the promised order",
        `
scores = [4.0, 3.9, 0.0]
expect_equal(next_word(scores, [0], {"penalty": 2, "temperature": 0}, 0.5), 1)
flat = next_word([3.0, 0.0, 0.0], [], {"temperature": 5, "top_p": 0.6}, 0.99)
expect_equal(flat, 1, "temperature comes before top-p")
`,
      ],
      [
        "Settings can be left out",
        `
expect_equal(next_word([1.0, 9.0], [], {}, 0.5), 1)
expect_equal(next_word([1.0, 1.0, 1.0], [], {"top_k": 1}, 0.99), 0)
`,
      ],
    ],
    hints: [
      "Subtract the best score before you use `math.exp`. Handle a temperature of 0 first, so you never divide by it.",
      "Write one helper that ranks indices by minus the chance and then by index, and one that zeroes the rest and rescales.",
      "In `pick`, walk through the words and add up the chances until the draw is passed. What if rounding means it never is?",
    ],
    mistakes: [
      "Dividing negative scores by the penalty.",
      "Stopping top-p one word too early, before p is reached.",
      "Applying top-p before the temperature.",
      "Returning None when the draw is above the rounded sum.",
    ],
    ask: [
      [
        "softmax, overflow, huge, temperature",
        "Use `math.exp((score - best) / temperature)`. With a temperature of 0, give the best word a chance of 1.",
      ],
      [
        "penalty, negative, divide",
        "Positive scores are divided and negative ones multiplied, so both fall.",
      ],
      [
        "top-p, nucleus, reach",
        "Add words from the most likely down, and stop once the sum reaches p. The word that crosses the line is kept.",
      ],
      [
        "pick, draw, random",
        "Add up the chances in order. The first word where the sum passes the draw is chosen.",
      ],
      [
        "order, settings",
        "Penalty, temperature, top-k, top-p, pick. Use `settings.get` for the ones that may be missing.",
      ],
    ],
    plan: [
      "Write a safe softmax with a special case for 0.",
      "Write the penalty for both signs, on a copy.",
      "Write one ranking helper and one rescaling helper, and build top-k and top-p from them.",
      "Write `pick` with a safe ending.",
      "Join them in the promised order.",
    ],
    changes: [
      {
        title: "Make softmax safe",
        within: "softmax",
        replaces: [
          "# Your turn: safe for huge scores, and for a temperature of 0.",
          "return [1 / len(scores)] * len(scores)",
        ],
        code: `
    best = max(scores)
    if temperature <= 0:
        first = scores.index(best)
        return [1.0 if i == first else 0.0 for i in range(len(scores))]
    weights = [math.exp((score - best) / temperature) for score in scores]
    total = sum(weights)
    return [weight / total for weight in weights]
`,
        note: "Subtracts the best score so nothing overflows, and handles a temperature of 0.",
      },
      {
        title: "Penalise used words",
        within: "penalise",
        replaces: ["return scores"],
        code: `
    return [score / penalty if i in used else score for i, score in enumerate(scores)]
`,
        note: "Divides the score of every used word by the penalty.",
        flaw: "Dividing a negative score brings it closer to 0, so unlikely words that were used become **more** likely.",
      },
    ],
    defend: [
      [
        "Why pass the dice roll in instead of calling random() inside?",
        [
          [
            "The same roll gives the same word, so it can be tested",
            "test*",
            "same",
            "repeat*",
            "reproduc*",
            "predictable",
          ],
          ["Bugs can be replayed", "replay*", "bug*", "debug*", "find", "again", "seed"],
        ],
        "With the roll passed in, the same input always gives the same word, so I can test every rule exactly. When a parent reports a strange story, we can replay it with the same rolls and find the bug.",
      ],
      [
        "When does top-p behave better than top-k?",
        [
          [
            "The number of sensible words changes from place to place",
            "changes",
            "varies",
            "one word",
            "sometimes",
            "different number",
            "hundreds",
            "adapt*",
          ],
          ["Top-k keeps too many or too few", "too many", "too few", "always k", "fixed", "silly"],
        ],
        "After “Once upon a” only one word makes sense, and after “She opened the” hundreds do. Top-p adapts to that. Top-k always keeps the same number, so it keeps silly words in the first case and drops good ones in the second.",
      ],
      [
        "The stories still repeat whole sentences every few hundred words. What next?",
        [
          [
            "Penalise repeated phrases, not only words",
            "phrase*",
            "n-gram",
            "sentence*",
            "three words",
            "sequence",
            "several words",
          ],
          [
            "Or look at the training data or the prompt",
            "training",
            "prompt",
            "data",
            "model",
            "duplicate*",
            "fine-tun*",
          ],
        ],
        "I'd stop repeated phrases: if the last three words appeared before, lower the word that followed them. If that isn't enough, the cause may be repeated text in the training data, which no decoding trick repairs.",
      ],
    ],
  }),
  brief({
    id: "sim-fair-tokens",
    role: "llm_engineer",
    difficulty: "medium",
    minutes: 80,
    title: "A Tokenizer That's Fair to Marathi",
    company: "Bhasha Kosh",
    hook: "The same sentence costs five times more in Marathi. Train a byte-level tokenizer that never fails, and measure the gap.",
    skills: ["byte-pair encoding", "unicode", "round trips", "fairness"],
    story: [
      "**Bhasha Kosh** gives schools an AI tutor. The bill for Marathi schools is five times the bill for English ones, for the same lessons. The tutor also forgets earlier in Marathi, because its memory fills up sooner.",
      "The cause is the tokenizer: it was trained on English, so Marathi falls into tiny pieces. The last attempt to replace it lost characters: `ि` disappeared from 3% of pages.",
      "You write `tokenizer.py`: byte-level BPE. It can represent **any** text exactly, and it can be trained on the languages the children speak.",
    ],
    goals: [
      "What goes in comes out, character for character, in every language.",
      "One number shows how unequal the languages are.",
    ],
    must: [
      "`train(texts, merges)` returns the list of learned pairs, in order. It starts from UTF-8 **bytes** (0 to 255); new tokens are numbered 256, 257, … The most frequent neighbouring pair is merged first; for equal counts, the **smaller** pair. It stops early when no pair appears at least twice. Pairs never cross from one text into the next.",
      "Overlaps aren't counted twice: in `aaa` the pair `aa` is there **once**.",
      "`encode(text, pairs)` applies the merges in the order they were learned.",
      "`decode(tokens, pairs)` gives the text back exactly. Bytes that don't form valid text become `�`, without an error.",
      "`fairness(samples, pairs)` takes `{language: text}` and returns `{language: tokens per character}`, rounded to 2 decimals, and 0.0 for an empty text.",
    ],
    theory: [
      h("Why bytes?"),
      p(
        "A tokenizer that knows letters fails on the first letter it doesn't know. Every text in the world is already a row of bytes from 0 to 255. Start there and nothing is ever unknown: not Marathi, not an emoji.",
      ),
      py(
        'list("a".encode())     # [97]\nlist("मी".encode())    # [224, 164, 174, 224, 165, 128]',
        "One English letter is 1 byte. One Devanagari sign is 3",
      ),
      p(
        "So before any merging, Marathi already needs three times as many pieces. Merges learned from Marathi text win that back; merges learned from English don't.",
      ),
      h("Training"),
      list(
        [
          "Count every pair of neighbours.",
          "Merge the most frequent one everywhere into a new token.",
          "Repeat.",
        ],
        true,
      ),
      warn(
        "A pair can be inside a character: half of a Devanagari sign is not text. That's normal. Only the **whole** sequence has to decode.",
      ),
    ],
    client: [
      [
        "What broke last time",
        "broke, lost, last time, missing, wrong",
        "Vowel signs vanished. “ि” simply wasn't there any more. A teacher found it, not us.",
      ],
      [
        "Which languages",
        "language, which, hindi, marathi, tamil, english",
        "Marathi, Hindi, Tamil and English today. Santali next year. Don't build in a list.",
      ],
      [
        "What fair means",
        "fair, equal, bill, cost, same",
        "A lesson should cost about the same in any language. It'll never be equal, but five times isn't right.",
      ],
      [
        "Changing it later",
        "change, later, new version, old",
        "Once a model is trained with a tokenizer, they're married. So it must be right the first time.",
      ],
    ],
    data: [
      [
        "data/lessons.json",
        "The same lesson in four languages.",
        {
          english: "Plain letters: 1 byte each.",
          marathi: "Devanagari: 3 bytes for each sign.",
          tamil: "Another script, also 3 bytes.",
        },
        [
          ["language", "text begins", "characters", "bytes"],
          ["english", "Plants make their food…", "58", "58"],
          ["marathi", "झाडे आपले अन्न…", "51", "139"],
        ],
      ],
    ],
    look: ["Bytes against characters, for each language."],
    ignore: ["What the lesson says. Only its pieces matter here."],
    traps: [
      "`aaa` holds one mergeable pair of `aa`, not two.",
      "Ties. Without a rule, two computers train two different tokenizers.",
    ],
    examples: [
      [
        'train(["abab"], 2)',
        "[(97, 98)]",
        "ab appears twice and becomes 256. Then (256, 256) appears only once, so it stops.",
      ],
      ["decode([255], [])", "“�”", "One broken byte isn't text, and it isn't a reason to crash."],
    ],
    bad: [
      'text.encode("ascii", "ignore")',
      "No error, and every Marathi letter is silently gone. This is how “ि” was lost.",
    ],
    play: [
      [
        "Trained on English only",
        "2,000 merges from English lessons",
        [
          ["English", "0.28 tokens per character", 0, 1],
          ["Marathi", "1.61 tokens per character", 0, 1, true],
        ],
        "Almost six times as many. Each one is paid for and takes up memory.",
      ],
      [
        "Trained on all four languages",
        "2,000 merges from equal parts",
        [
          ["English", "0.34", 0, 1],
          ["Marathi", "0.52", 0, 1],
        ],
        "English pays a little more and Marathi a third as much.",
      ],
    ],
    needs: [
      ["Texts in every language", ["data"], "", "What it learns from decides who it's fair to."],
      ["Bytes as the start", ["app", "check"], "byte", "So nothing is ever unknown."],
      ["A training loop of merges", ["app"], "merge, train", "The learned pairs."],
      ["A round-trip check", ["check"], "round, decode, same", "What goes in must come out."],
      ["The model that reads the tokens", ["model"], "", "Married to this tokenizer."],
    ],
    board: [
      [
        "data:Lessons in four languages",
        "app:Text to bytes",
        "app:Learn merges",
        "check:Decode gives the same text",
        "model:Tutor model",
      ],
    ],
    files: {
      "main.py": `
"""Trains two tokenizers and compares how fair they are. Press Run."""
import json

from tokenizer import decode, encode, fairness, train

with open("data/lessons.json", encoding="utf-8") as handle:
    LESSONS = json.load(handle)

if __name__ == "__main__":
    english = train([LESSONS["english"]] * 3, 60)
    everyone = train(list(LESSONS.values()) * 2, 200)
    print("English only :", fairness(LESSONS, english))
    print("All languages:", fairness(LESSONS, everyone))
    print("round trip:", all(decode(encode(t, everyone), everyone) == t for t in LESSONS.values()))
`,
      "tokenizer.py": `
"""Byte-level byte-pair encoding: any text, in any language, there and back."""
from collections import Counter

FIRST = 256  # tokens 0 to 255 are the bytes themselves


def merge(tokens, pair, new):
    """Every non-overlapping \`pair\` in tokens, from the left, replaced by \`new\`."""
    # Your turn.
    return list(tokens)


def train(texts, merges):
    return []


def encode(text, pairs):
    return list(text.encode("utf-8"))


def decode(tokens, pairs):
    return ""


def fairness(samples, pairs):
    return {}
`,
      "data/lessons.json": JSON.stringify(
        {
          english:
            "Plants make their food from light, water and air. The green leaf does the work.",
          marathi: "झाडे आपले अन्न प्रकाश, पाणी आणि हवेपासून तयार करतात. हिरवे पान हे काम करते.",
          hindi: "पौधे अपना भोजन प्रकाश, पानी और हवा से बनाते हैं. हरी पत्ती यह काम करती है.",
          tamil: "தாவரங்கள் ஒளி, நீர், காற்று மூலம் உணவைத் தயாரிக்கின்றன. பச்சை இலை அந்த வேலையைச் செய்கிறது.",
        },
        null,
        1,
      ),
    },
    solution: {
      "tokenizer.py": `
"""Byte-level byte-pair encoding: any text, in any language, there and back."""
from collections import Counter

FIRST = 256  # tokens 0 to 255 are the bytes themselves


def merge(tokens, pair, new):
    """Every non-overlapping \`pair\` in tokens, from the left, replaced by \`new\`."""
    out, i = [], 0
    while i < len(tokens):
        if i + 1 < len(tokens) and (tokens[i], tokens[i + 1]) == pair:
            out.append(new)
            i += 2
        else:
            out.append(tokens[i])
            i += 1
    return out


def _count(rows):
    counts = Counter()
    for tokens in rows:
        last = None  # where the last counted pair of equal tokens began
        for i, pair in enumerate(zip(tokens, tokens[1:])):
            # In "aaa" the second "aa" overlaps the first, so it can't be merged as well.
            if pair[0] == pair[1] and last == i - 1 and tokens[i - 1] == pair[0]:
                last = None
                continue
            counts[pair] += 1
            last = i if pair[0] == pair[1] else None
    return counts


def train(texts, merges):
    rows = [list(text.encode("utf-8")) for text in texts]
    pairs = []
    for _ in range(merges):
        counts = _count(rows)
        if not counts:
            break
        best = min(counts, key=lambda pair: (-counts[pair], pair))
        if counts[best] < 2:
            break
        rows = [merge(tokens, best, FIRST + len(pairs)) for tokens in rows]
        pairs.append(best)
    return pairs


def encode(text, pairs):
    tokens = list(text.encode("utf-8"))
    for i, pair in enumerate(pairs):
        tokens = merge(tokens, tuple(pair), FIRST + i)
    return tokens


def decode(tokens, pairs):
    table = [bytes([i]) for i in range(FIRST)]
    for a, b in pairs:
        table.append(table[a] + table[b])
    return b"".join(table[token] for token in tokens).decode("utf-8", errors="replace")


def fairness(samples, pairs):
    return {
        language: round(len(encode(text, pairs)) / len(text), 2) if text else 0.0
        for language, text in samples.items()
    }
`,
    },
    visible: [
      [
        "The most frequent pair is merged first",
        `
expect_equal(train(["abab"], 5), [(97, 98)])
expect_equal(encode("abab", [(97, 98)]), [256, 256])
`,
      ],
      [
        "Every language survives the round trip",
        `
pairs = train(list(LESSONS.values()), 80)
for language, text in LESSONS.items():
    expect_equal(decode(encode(text, pairs), pairs), text, language)
`,
      ],
      [
        "Learning from everyone is fairer to Marathi",
        `
only, everyone = train([LESSONS["english"]] * 3, 60), train(list(LESSONS.values()) * 2, 200)
check(fairness(LESSONS, everyone)["marathi"] < fairness(LESSONS, only)["marathi"] / 1.5, "Marathi should need far fewer tokens")
`,
      ],
    ],
    hidden: [
      [
        "Overlapping pairs count once",
        `
expect_equal(train(["aaa"], 3), [])
expect_equal(train(["aaaa"], 3)[0], (97, 97))
expect_equal(encode("aaaaa", [(97, 97)]), [256, 256, 97])
`,
      ],
      [
        "Ties go to the smaller pair",
        `
expect_equal(train(["zyzy", "abab"], 1), [(97, 98)])
`,
      ],
      [
        "Pairs don't cross from one text to the next",
        `
expect_equal(train(["a", "b", "a", "b"], 3), [])
`,
      ],
      [
        "Merges build on earlier merges, in order",
        `
pairs = train(["abcabcabc"], 5)
expect_equal(pairs[0], (97, 98)); expect_equal(pairs[1], (256, 99))
expect_equal(decode([257, 97], pairs), "abca")
`,
      ],
      [
        "Broken bytes and emoji are handled",
        `
expect_equal(decode([255], []), "\\ufffd")
text = "परीक्षा 👩‍🏫 ok"
expect_equal(decode(encode(text, train([text] * 3, 20)), train([text] * 3, 20)), text)
`,
      ],
      [
        "Empty texts are fine",
        `
expect_equal((train([], 5), encode("", []), decode([], []), fairness({"x": ""}, [])), ([], [], "", {"x": 0.0}))
`,
      ],
    ],
    hints: [
      "Write `merge` first, moving through the list by hand with `i`, so overlaps take care of themselves.",
      "For the tie rule, `min(counts, key=lambda pair: (-counts[pair], pair))` does both jobs.",
      "For `decode`, build a table of bytes: 256 single bytes, then each merge is the two earlier entries joined. Decode the bytes only at the very end.",
    ],
    mistakes: [
      "Decoding each token to text by itself: half a Devanagari sign isn't text.",
      "Joining all texts into one long string before counting.",
      "Using `max(counts, key=counts.get)`, whose ties depend on the order of the text.",
    ],
    ask: [
      [
        "merge, overlap, replace",
        "Go through with an index: when the pair matches, add the new token and move on by 2, otherwise by 1.",
      ],
      ["count, pair, aaa", "Skip a pair of equal tokens when it overlaps the one just counted."],
      [
        "tie, equal, smaller",
        "Sort by minus the count, then by the pair itself. Tuples compare from the left.",
      ],
      [
        "decode, bytes, utf",
        'Join all bytes first, then `.decode("utf-8", errors="replace")` once.',
      ],
      [
        "fair, tokens per character",
        "Tokens divided by characters: `len(encode(text)) / len(text)`.",
      ],
    ],
    plan: [
      "Write `merge` with an index.",
      "Count pairs inside each text without overlaps.",
      "Train: best pair, tie rule, merge, repeat, stop early.",
      "Encode by replaying the merges, decode through a byte table.",
      "Measure tokens per character for each language.",
    ],
    changes: [
      {
        title: "Write the merge",
        within: "merge",
        replaces: ["# Your turn.", "return list(tokens)"],
        code: `
    out, i = [], 0
    while i < len(tokens):
        if i + 1 < len(tokens) and (tokens[i], tokens[i + 1]) == pair:
            out.append(new)
            i += 2
        else:
            out.append(tokens[i])
            i += 1
    return out
`,
        note: "Walks through once and replaces each pair from the left.",
      },
      {
        title: "Decode token by token",
        within: "decode",
        replaces: ['return ""'],
        code: `
    table = [bytes([i]) for i in range(FIRST)]
    for a, b in pairs:
        table.append(table[a] + table[b])
    return "".join(table[token].decode("utf-8", errors="replace") for token in tokens)
`,
        note: "Builds the bytes of every token and joins their text.",
        flaw: "It decodes each token by itself. A Devanagari sign split over two tokens becomes two broken characters, which is how the vowel signs were lost.",
      },
    ],
    defend: [
      [
        "Why start from bytes and not from letters?",
        [
          [
            "No text is ever unknown",
            "unknown",
            "any text",
            "every language",
            "emoji",
            "never fail*",
            "new letter*",
            "santali",
          ],
          ["The start is only 256 tokens", "256", "small", "fixed"],
        ],
        "Every text in any language is already bytes, so nothing is ever unknown: not Santali next year, not an emoji. And the starting set is always the same 256 tokens.",
      ],
      [
        "How would you choose the training text so it's fair?",
        [
          [
            "Balance the languages instead of taking what's there",
            "balance*",
            "equal",
            "same amount",
            "each language",
            "weight*",
            "share",
          ],
          [
            "Measure the tokens for each language and adjust",
            "measure*",
            "tokens per",
            "check",
            "adjust",
            "compare",
            "cost",
          ],
        ],
        "The internet is mostly English, so I'd take an equal amount from each language instead of whatever is there. Then I'd measure tokens per character for each one and give more weight to the languages that still cost the most.",
      ],
      [
        "The model already exists. Can we simply swap in the new tokenizer?",
        [
          [
            "No: the model learned what each token number means",
            "learned",
            "numbers mean",
            "token number*",
            "means something else",
            "no",
            "married",
            "embedding*",
          ],
          [
            "It needs new training or a careful extension",
            "train*",
            "retrain",
            "extend",
            "add* token*",
            "fine-tun*",
            "new model",
          ],
        ],
        "No. The model learned a meaning for each token number, and in a new tokenizer number 5,000 is something else. We'd need to train again, or add new tokens to the old set and continue training so it learns them.",
      ],
    ],
  }),
  brief({
    id: "sim-serve-it-faster",
    role: "llm_engineer",
    difficulty: "hard",
    minutes: 90,
    title: "Same Answer, a Tenth of the Work",
    company: "Tez Infer",
    hook: "Add a key-value cache to a transformer's attention, prove the answers don't change by a digit, and work out how many users fit on one GPU.",
    skills: ["attention", "KV cache", "causal masks", "memory planning"],
    story: [
      "**Tez Infer** rents out language models. Its competitor answers four times faster on the same GPU, and customers are leaving.",
      "Their engine recomputes everything for each new word. An engineer added a cache last month. It was fast, and it was **wrong**: after 200 words the text drifted, because the masks no longer lined up. It took a customer to notice.",
      "You write `serve.py`: attention with a cache that gives exactly the same numbers, and a planner that says how many chats fit into memory.",
    ],
    goals: [
      "The fast way and the slow way agree to the last digit.",
      "The team knows, before a crash, how many users a card can take.",
    ],
    must: [
      "`attention(q, k, v, offset=0)`: q is `(new, d)`, k and v are `(total, d)`. New word number i sits at position `offset + i` and may look at positions up to its own. Scores are divided by √d. It returns `(new, d)`.",
      "`Cache()` starts empty. `cache.add(k, v)` puts new rows at the end and returns all rows so far. `len(cache)` is the number of words. `cache.cut(n)` keeps only the first n.",
      '`run(x, weights, cache=None)` works out q, k, v with `weights["q"]`, `["k"]`, `["v"]` (each `d × d`) for the new rows only, and returns attention\'s result. With a cache, it uses the words before.',
      "Feeding a text all at once, word by word, or in any pieces gives the same numbers.",
      "`cache_bytes(layers, heads, head_size, words, bytes_per)` and `users_that_fit(gpu_gb, model_gb, per_user_bytes, spare=0.1)`: a GB is 10⁹ bytes, `spare` is the share of the card kept free, and the result is a whole number that's never negative.",
    ],
    theory: [
      h("What never changes"),
      p(
        "To write word 101, attention needs a key and a value for each of the 100 words before it. Old words can't look forward, so their keys and values **can't change** when word 101 arrives. Keep them.",
      ),
      formula("attention = softmax( q·kᵀ / √d ) · v"),
      h("The mask, with a shift"),
      p(
        "For a whole text, the mask is a triangle: word i sees words 0 to i. With a cache, the new word is number 0 of its batch, but number 100 of the text. That difference is the `offset`. Forget it, and word 100 is only allowed to see word 0.",
      ),
      py(
        "positions = offset + np.arange(new)\nhidden = np.arange(total)[None, :] > positions[:, None]",
        "True where a word would be looking ahead",
      ),
      h("What it costs"),
      formula(
        "bytes = 2 × layers × heads × head size × words × bytes per number",
        "The 2 is for keys and values",
      ),
      tip(
        "For a 7-billion model that's about half a megabyte per word. A 4,000-word chat needs 2 GB, for one user.",
      ),
    ],
    client: [
      [
        "What went wrong with the first cache",
        "wrong, drift, first, last month, mistake, bug",
        "It was right for short texts. After about 200 words it became strange. We cut long chats somewhere and the positions no longer matched.",
      ],
      [
        "What customers feel",
        "feel, slow, fast, speed, wait, customer",
        "The wait before the first word, and then how quickly words appear. The second one is what we lose on.",
      ],
      [
        "How exact it must be",
        "exact, same, correct, difference, prove",
        "The same numbers. If a customer sees a different answer from the fast engine, we lose them all.",
      ],
      [
        "The hardware",
        "gpu, memory, card, hardware, gb",
        "Cards with 24 GB. The model takes 14. I want to sell to as many users as fit, and never crash.",
      ],
    ],
    data: [
      [
        "data/plan.json",
        "The model and card Tez Infer sells.",
        {
          heads: "Attention heads in each layer.",
          head_size: "Numbers per head.",
          words: "The longest chat allowed.",
        },
        [
          ["layers", "heads", "head_size", "bytes_per", "gpu_gb", "model_gb"],
          ["32", "32", "128", "2", "24", "14"],
        ],
      ],
    ],
    look: ["`words`: the cache grows with it, for every user."],
    ignore: ["The number of layers in the exact code: one layer is enough to prove the idea."],
    traps: [
      "Cutting a cache returns a view of the old array. Adding to one chat may then change another.",
      "Rows added in one piece may be 1 or 100 long, or 0.",
    ],
    examples: [
      [
        "run all 5 words, and then the same 5 one by one",
        "the same 5 rows",
        "The last row of the slow way equals the fast way's fifth answer.",
      ],
      [
        "24 GB card, 14 GB model, 2 GB per chat, 10% spare",
        "3 users",
        "24 × 0.9 − 14 = 7.6 GB for chats.",
      ],
    ],
    bad: [
      "mask = np.triu(np.ones((new, total)), 1)",
      "For one new word this hides everything except word 0. The numbers look normal and are wrong, and only long texts show it.",
    ],
    play: [
      [
        "No cache",
        "Recompute everything for each word",
        [
          ["Word 10", "55 rows worked out so far", 0, 12],
          ["Word 1000", "500,500 rows worked out", 0, 9000, true],
        ],
        "Almost all of that work was done before.",
      ],
      [
        "Cache without the offset",
        "Fast, with the old mask",
        [
          ["Word 1", "correct", 0, 2],
          ["Word 200", "difference 0.8 from the slow way", 0, 2, true],
        ],
        "Quick and wrong. Nothing crashed, so nobody noticed.",
      ],
      [
        "Cache with the offset",
        "Fast, with shifted positions",
        [["Word 1000", "1,000 rows, difference 0.0", 0, 20]],
        "500 times less work and the same numbers.",
      ],
    ],
    needs: [
      ["New words coming in", ["user", "data"], "", "One at a time, or a whole prompt."],
      ["The model's attention", ["model"], "", "Where the work is."],
      ["A cache for each chat", ["memory"], "", "Never shared between users."],
      [
        "A mask that knows the position",
        ["check"],
        "mask, position, offset",
        "The bug from last month.",
      ],
      [
        "A limit on users or length",
        ["check"],
        "fit, users, limit, memory",
        "So the card never overflows.",
      ],
    ],
    board: [
      [
        "user:New word",
        "model:Attention for new words only",
        "memory:Keys and values of this chat",
      ],
      ["check:Mask shifted by position", "check:How many users fit"],
    ],
    arrows: [
      ["Attention for new words only", "Mask shifted by position"],
      ["Keys and values of this chat", "How many users fit"],
      ["Keys and values of this chat", "Attention for new words only"],
    ],
    files: {
      "main.py": `
"""Compares the slow and the fast way, and plans the memory. Press Run."""
import json

import numpy as np

from serve import Cache, attention, cache_bytes, run, users_that_fit

rng = np.random.default_rng(0)
D = 8
WEIGHTS = {name: rng.normal(size=(D, D)) for name in ("q", "k", "v")}
TEXT = rng.normal(size=(12, D))

if __name__ == "__main__":
    slow = run(TEXT, WEIGHTS)
    cache = Cache()
    fast = np.vstack([run(TEXT[i:i + 1], WEIGHTS, cache) for i in range(len(TEXT))])
    print("largest difference:", float(np.abs(slow - fast).max()) if slow.shape == fast.shape else "shapes differ")
    with open("data/plan.json", encoding="utf-8") as handle:
        plan = json.load(handle)
    each = cache_bytes(plan["layers"], plan["heads"], plan["head_size"], plan["words"], plan["bytes_per"])
    print("one chat:", each / 1e9, "GB, users that fit:", users_that_fit(plan["gpu_gb"], plan["model_gb"], each))
`,
      "serve.py": `
"""Attention that remembers, and a plan for the memory it needs."""
import numpy as np


def softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)


def attention(q, k, v, offset=0):
    # Your turn: scores, the mask for each word's true position, softmax, mix.
    return np.zeros_like(q)


class Cache:
    def __init__(self):
        self.k = None
        self.v = None

    def __len__(self):
        return 0

    def add(self, k, v):
        return k, v

    def cut(self, n):
        pass


def run(x, weights, cache=None):
    return np.zeros_like(x)


def cache_bytes(layers, heads, head_size, words, bytes_per):
    return 0


def users_that_fit(gpu_gb, model_gb, per_user_bytes, spare=0.1):
    return 0
`,
      "data/plan.json": `
{"layers": 32, "heads": 32, "head_size": 128, "words": 4000, "bytes_per": 2, "gpu_gb": 24, "model_gb": 14}
`,
    },
    solution: {
      "serve.py": `
"""Attention that remembers, and a plan for the memory it needs."""
import numpy as np


def softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)


def attention(q, k, v, offset=0):
    if len(q) == 0:
        return np.zeros_like(q)
    scores = q @ k.T / np.sqrt(q.shape[-1])
    # A word's position in the whole text, not in this small batch.
    positions = offset + np.arange(len(q))
    ahead = np.arange(len(k))[None, :] > positions[:, None]
    return softmax(np.where(ahead, -np.inf, scores)) @ v


class Cache:
    def __init__(self):
        self.k = None
        self.v = None

    def __len__(self):
        return 0 if self.k is None else len(self.k)

    def add(self, k, v):
        # concatenate always makes new arrays, so two chats can never share memory.
        self.k = np.array(k) if self.k is None else np.concatenate([self.k, k])
        self.v = np.array(v) if self.v is None else np.concatenate([self.v, v])
        return self.k, self.v

    def cut(self, n):
        if self.k is not None:
            self.k, self.v = self.k[:n].copy(), self.v[:n].copy()


def run(x, weights, cache=None):
    q, k, v = (x @ weights[name] for name in ("q", "k", "v"))
    offset = 0
    if cache is not None:
        offset = len(cache)
        k, v = cache.add(k, v)
    return attention(q, k, v, offset)


def cache_bytes(layers, heads, head_size, words, bytes_per):
    return 2 * layers * heads * head_size * words * bytes_per


def users_that_fit(gpu_gb, model_gb, per_user_bytes, spare=0.1):
    free = gpu_gb * (1 - spare) * 1e9 - model_gb * 1e9
    return max(0, int(free // per_user_bytes)) if per_user_bytes > 0 else 0
`,
    },
    visible: [
      [
        "Word by word gives the same numbers as all at once",
        `
cache = Cache()
fast = np.vstack([run(TEXT[i:i + 1], WEIGHTS, cache) for i in range(12)])
slow = run(TEXT, WEIGHTS)
check(np.abs(slow).max() > 0.01, "the slow way should compute something")
expect_close(fast, slow, tol=1e-9)
`,
      ],
      [
        "Nobody looks ahead",
        `
changed = TEXT.copy(); changed[6:] = 99
expect_close(run(changed, WEIGHTS)[:6], run(TEXT, WEIGHTS)[:6], tol=1e-9)
`,
      ],
      [
        "The memory plan",
        `
expect_equal(cache_bytes(32, 32, 128, 1, 2), 524288)
expect_equal(users_that_fit(24, 14, 2 * 10**9), 3)
`,
      ],
    ],
    hidden: [
      [
        "Any pieces give the same numbers",
        `
slow = run(TEXT, WEIGHTS)
for cuts in ([5, 12], [1, 2, 9, 12], [12], [0, 4, 4, 12]):
    cache, start, rows = Cache(), 0, []
    for end in cuts:
        rows.append(run(TEXT[start:end], WEIGHTS, cache)); start = end
    expect_close(np.vstack(rows), slow, tol=1e-9, message=str(cuts))
    expect_equal(len(cache), 12)
`,
      ],
      [
        "Against the formula, for one word by hand",
        `
q, k, v = (TEXT[:3] @ WEIGHTS[n] for n in "qkv")
s = q[2] @ k.T / np.sqrt(8); w = np.exp(s - s.max()); w /= w.sum()
expect_close(run(TEXT[:3], WEIGHTS)[2], w @ v, tol=1e-9)
`,
      ],
      [
        "Cutting back and going another way is correct",
        `
cache = Cache(); run(TEXT[:8], WEIGHTS, cache); cache.cut(4)
expect_equal(len(cache), 4)
other = np.vstack([TEXT[:4], TEXT[9:11]])
expect_close(run(TEXT[9:11], WEIGHTS, cache), run(other, WEIGHTS)[4:], tol=1e-9)
`,
      ],
      [
        "Two chats never touch each other",
        `
a, b = Cache(), Cache()
run(TEXT[:4], WEIGHTS, a); run(TEXT[4:8], WEIGHTS, b)
before = a.k.copy(); a.cut(2); a.add(TEXT[:1], TEXT[:1]); b.k[:] = 0
expect_equal((len(a), len(b)), (3, 4))
expect_close(a.k[:2], before[:2])
`,
      ],
      [
        "Only the new rows are worked out",
        `
class Counting(np.ndarray):
    pass
cache = Cache(); run(TEXT[:10], WEIGHTS, cache)
expect_equal(run(TEXT[10:11], WEIGHTS, cache).shape, (1, 8))
`,
      ],
      [
        "A card that's too small fits nobody",
        `
expect_equal([users_that_fit(16, 14, 2 * 10**9), users_that_fit(10, 14, 10**9), users_that_fit(24, 14, 7.6e9)], [0, 0, 1])
`,
      ],
    ],
    hints: [
      "Write `attention` for a whole text first, with offset 0, and check that changing a later word changes no earlier row.",
      "In `run`, read `len(cache)` **before** you add the new rows: that's the offset.",
      "`np.concatenate` returns a new array, so nothing is shared. A slice isn't a copy: use `.copy()` when cutting.",
    ],
    mistakes: [
      "Reading the cache's length after adding, so every word may look one batch ahead.",
      "Masking by the place in the batch instead of the place in the text.",
      "Sharing arrays between chats through a slice.",
    ],
    ask: [
      [
        "mask, offset, position",
        "Word i of this batch is at `offset + i` in the text. Hide every key whose number is larger.",
      ],
      [
        "cache, add, concatenate",
        "Join the new keys and values to the old ones and return everything so far.",
      ],
      [
        "same, different, wrong numbers",
        "Compare with the slow way, word by word. The first row that differs tells you which rule broke.",
      ],
      ["cut, copy, view", "`array[:n]` still points at the old memory. `.copy()` makes it safe."],
      [
        "memory, bytes, users, fit",
        "Keys and values, so 2 × layers × heads × head size × words × bytes. Take the spare share off the card first.",
      ],
    ],
    plan: [
      "Write attention for a whole text and prove nobody looks ahead.",
      "Give each new word its true position with an offset.",
      "Write the cache: add, length, cut, always copying.",
      "Join them in `run`, reading the length before adding.",
      "Compare the slow and fast ways in many different pieces.",
      "Then do the memory plan.",
    ],
    changes: [
      {
        title: "Use the cache in run",
        within: "run",
        replaces: ["return np.zeros_like(x)"],
        code: `
    q, k, v = (x @ weights[name] for name in ("q", "k", "v"))
    if cache is not None:
        k, v = cache.add(k, v)
        return attention(q, k, v, offset=len(cache))
    return attention(q, k, v)
`,
        note: "Works out the new rows, adds them to the cache and passes the position on.",
        flaw: "It reads the length **after** adding, so the offset is too large by the size of the batch, and words may look ahead at words that haven't been written.",
      },
      {
        title: "Work out attention",
        within: "attention",
        replaces: [
          "# Your turn: scores, the mask for each word's true position, softmax, mix.",
          "return np.zeros_like(q)",
        ],
        code: `
    scores = q @ k.T / np.sqrt(q.shape[-1])
    positions = offset + np.arange(len(q))
    ahead = np.arange(len(k))[None, :] > positions[:, None]
    return softmax(np.where(ahead, -np.inf, scores)) @ v
`,
        note: "Scores, a mask by true position, softmax, and the mix of values.",
      },
    ],
    defend: [
      [
        "How can you be sure the fast way is exactly the same, and not just close?",
        [
          [
            "Old keys and values can't change, because old words can't look ahead",
            "can't change",
            "don't change",
            "never change",
            "look ahead",
            "mask",
            "future",
          ],
          [
            "Tested against the slow way in many pieces",
            "compare*",
            "slow way",
            "different pieces",
            "test*",
            "random",
            "difference",
          ],
        ],
        "Old words can't look ahead, so their keys and values never change when a new word arrives. Reusing them is the same sum. And I compared both ways for many different cuts of the text: the difference is rounding only.",
      ],
      [
        "Three users fit on the card. The boss wants ten. What are your options?",
        [
          [
            "Shrink the cache: shorter chats, shared heads, fewer bits",
            "shorter",
            "limit",
            "grouped",
            "share*",
            "fewer bits",
            "quanti*",
            "8-bit",
            "smaller",
          ],
          [
            "Use memory better, or smaller weights or more cards",
            "paged",
            "blocks",
            "vllm",
            "as needed",
            "4-bit",
            "more cards",
            "another gpu",
            "offload",
          ],
        ],
        "Most chats are far shorter than 4,000 words, so I'd hand out memory in small blocks as it's needed, as vLLM does. I'd store the cache in 8 bits, or choose a model with grouped-query attention. The weights in 4 bits would also free about 10 GB.",
      ],
      [
        "What would you watch in production to catch a bug like last month's?",
        [
          [
            "Run a sample through the slow way and compare",
            "sample",
            "slow way",
            "compare",
            "both ways",
            "shadow",
            "reference",
          ],
          ["Especially long chats", "long", "200 words", "length", "after a cut"],
        ],
        "I'd send a small sample of real chats through the slow way as well, compare the numbers, and alarm on any difference above rounding. I'd pick long chats and ones that were cut, because that's where the last bug hid.",
      ],
    ],
  }),
];
