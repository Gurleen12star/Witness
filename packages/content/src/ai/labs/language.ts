import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Language models: from letters to the next word. */
export const languageLabs = [
  labModule("tokenizer", {
    theory: [
      p(
        "A neural network works with numbers, so text has to become numbers first. One number per word? Then every new name or spelling mistake is unknown. One per letter? Then a sentence is very long, and each letter means almost nothing.",
      ),
      p(
        "The middle way is the **token**: a common piece of text. “play” and “ing” might be two tokens, so “playing” needs no entry of its own.",
      ),
      h("Byte-pair encoding"),
      list([
        "Start with single letters.",
        "Count which two neighbours appear together most often.",
        "Join that pair into one new token.",
        "Repeat until you have as many tokens as you want.",
      ]),
      h("It isn't fair to every language"),
      p(
        "The merges come from the training text, which is mostly English. English words become one or two tokens. The same sentence in Hindi or Tamil can need several times more. You pay per token, so it also costs more and fills the model's memory sooner.",
      ),
      warn(
        "This is why models struggle to count letters in a word or reverse it: they never see the letters, only the tokens.",
      ),
    ],
    goal: "Type a sentence of your own, in any language. Guess the first three merges before you step.",
    meaning: [
      ["Pieces with a ring", "The token that was just made. It appears everywhere that pair did."],
      ["The count of tokens falling", "The same text, in fewer pieces. That's cheaper to run."],
      [
        "“Different tokens” rising",
        "The vocabulary grows. Too large, and rare tokens hardly get any training.",
      ],
    ],
    challenge: "Write a sentence in which nothing can ever merge. What makes it special?",
    code: `
from collections import Counter

words = [list(w) + ["_"] for w in "low low lower lowest newest".split()]

for step in range(5):
    pairs = Counter((a, b) for w in words for a, b in zip(w, w[1:]))
    best, count = pairs.most_common(1)[0]
    print(f"merge {best[0]!r} + {best[1]!r}  ({count} times)")
    for w in words:
        i = 0
        while i < len(w) - 1:
            if (w[i], w[i + 1]) == best:
                w[i:i + 2] = [w[i] + w[i + 1]]
            i += 1
print(words)
`,
    prompt: "Use a Hindi sentence. Compare tokens per word with English.",
    read: {
      ask: "The same help page is 400 tokens in English and 1,500 in Hindi. Explain why, and what it means for your app's users and its bill.",
      points: [
        [
          "The tokenizer learned mostly from English",
          "mostly english",
          "english text",
          "trained on english",
          "more english",
          "training text",
          "less hindi",
          "few hindi",
        ],
        ["Hindi costs more", "cost*", "bill", "expensive", "price", "pay"],
        [
          "It's slower or fills the context sooner",
          "slow*",
          "context",
          "limit",
          "memory",
          "longer",
          "window",
        ],
      ],
      model:
        "The merges were learned mostly from English, so Hindi words break into many small pieces. Hindi users therefore cost nearly four times as much, get slower answers and hit the context limit sooner. I'd test a tokenizer or model trained on Indian languages.",
    },
    quiz: [
      [
        "What does byte-pair encoding join at each step?",
        [
          "The two longest tokens",
          "The most frequent neighbouring pair",
          "Two random letters",
          "The rarest pair",
        ],
        1,
        "Common pairs save the most space.",
      ],
      [
        "Why do models find it hard to count the r's in a word?",
        [
          "They can't count at all",
          "They see tokens, not letters",
          "The letter r is rare",
          "Words are too long",
        ],
        1,
        "The word arrives as one or two token numbers.",
      ],
    ],
    explain: {
      ask: "Why not simply give every word its own number?",
      points: [
        [
          "New words, names and typing mistakes would be unknown",
          "unknown",
          "new word*",
          "never seen",
          "name*",
          "typo*",
          "spelling",
          "mistake*",
          "not in the list",
        ],
        [
          "The list would be enormous",
          "huge",
          "enormous",
          "too many",
          "millions",
          "large list",
          "big list",
          "too long",
        ],
        [
          "Related words would share nothing",
          "related",
          "share*",
          "playing",
          "similar",
          "same root",
        ],
      ],
      model:
        "New names, slang and typing mistakes would have no number at all. The list would be enormous. And “play” and “playing” would look completely unrelated, although they share most of their meaning.",
    },
  }),
  labModule("embeddings", {
    theory: [
      p(
        "“Cat” might be token 4,012 and “kitten” 51,337. Those numbers say nothing about meaning. So each token gets a **list** of numbers, learned during training. That list is its **embedding**: a place on a map with hundreds of directions.",
      ),
      p(
        "How does the map get its shape? From company. “I drink a cup of ___” is followed by chai, coffee and milk. Words that fit in the same gaps get pulled to the same area.",
      ),
      list([
        "Close together means used in similar ways.",
        "Directions can carry meaning, such as from singular to plural.",
        "Whole sentences can be embedded too. That's how search by meaning works.",
      ]),
      warn(
        "The map learns people's prejudices as well. If the training text links nurses with women and engineers with men, so will the map.",
      ),
      tip(
        "Compare embeddings with cosine similarity, and only when they come from the same model. Two models draw two different maps.",
      ),
    ],
    goal: "Pick a word and look at its three nearest. Then try the king and queen sum.",
    meaning: [
      ["Colours", "Groups we added to help you see. The model never had labels."],
      ["Dashed lines", "The nearest neighbours: what a search would return."],
      ["The ring around queen", "Where the sum lands: near it, not exactly on it."],
    ],
    challenge:
      "Which word is a near neighbour of the most others? Why might that be a nuisance in search?",
    code: `
import numpy as np
vec = {"chai": [.9, .1, .0], "coffee": [.85, .05, .1], "samosa": [.7, .2, .0],
       "cricket": [.1, .95, .0], "python": [.05, .0, .98], "bug": [.1, .05, .9]}

def nearest(word, k=2):
    a = np.array(vec[word])
    score = {w: a @ np.array(v) / (np.linalg.norm(a) * np.linalg.norm(v))
             for w, v in vec.items() if w != word}
    return sorted(score.items(), key=lambda kv: -kv[1])[:k]

for w in ("chai", "bug"):
    print(w, [(n, round(float(s), 2)) for n, s in nearest(w)])
`,
    prompt:
      "Add “java”. It's an island, a coffee and a language. Where would you put it, and what does that tell you?",
    read: {
      ask: "Your search for “cheap flights” returns “affordable airfare” (good) and also “expensive flights”, very close behind. Why, and what could you do?",
      points: [
        [
          "Opposites are used in the same kind of sentence, so they sit close",
          "same kind of sentence*",
          "same context*",
          "similar context*",
          "opposite*",
          "used the same way",
          "same place*",
          "same sentence*",
          "topic",
        ],
        [
          "Combine with keywords or a reranker",
          "keyword*",
          "rerank*",
          "filter*",
          "second",
          "hybrid",
          "fine-tun*",
          "check*",
        ],
      ],
      model:
        "“Cheap” and “expensive” appear in the same kinds of sentences, so their embeddings are close although they're opposites. I'd add a reranker that reads the question with each result, or combine it with keyword search.",
    },
    quiz: [
      [
        "What decides where a word sits on the map?",
        ["Its spelling", "The words it keeps company with", "Its token number", "Its length"],
        1,
        "Words used in similar places get similar vectors.",
      ],
      [
        "May you compare an embedding from model A with one from model B?",
        [
          "Yes, always",
          "No, they're different maps",
          "Only for nouns",
          "Only if they're the same length",
        ],
        1,
        "The directions mean different things in each model.",
      ],
    ],
    explain: {
      ask: "Explain embeddings to a school student using a map of a city.",
      points: [
        [
          "Every word has an address",
          "address",
          "place",
          "location",
          "point",
          "position",
          "house",
          "spot",
        ],
        [
          "Similar words live in the same neighbourhood",
          "neighbour*",
          "near",
          "close",
          "same area",
          "next to",
          "street",
        ],
      ],
      model:
        "Imagine every word has an address in a city. Words used in similar ways live in the same neighbourhood: chai lives next to coffee, cricket near hockey. To find similar words, you just look at who lives nearby.",
    },
  }),
  labModule("attention", {
    theory: [
      p(
        "“She sat by the **bank** and watched the river.” To know what bank means here, you glanced at “river”. **Attention** lets every word do that: look at the others and take what it needs.",
      ),
      h("Query, key, value"),
      p(
        "Think of a library. Your **query** is what you're looking for. Each book's **key** is its label. The **value** is what's inside. You compare your query with every label and read mostly the books that match.",
      ),
      formula("attention = softmax( Q·Kᵀ / √d ) · V"),
      list([
        "Q·Kᵀ: how well does each label match?",
        "/√d: keep the scores from getting too large.",
        "softmax: turn scores into shares that add to 1.",
        "·V: a weighted mix of the contents.",
      ]),
      p(
        "Why divide by √d? With long vectors, dot products grow large. Softmax then gives nearly everything to one word and stops learning. Dividing keeps it gentle.",
      ),
    ],
    goal: "Turn the query until “river” gets most of the weight.",
    meaning: [
      [
        "The shares beside each word",
        "How much this word takes from each other word. They always add to 100%.",
      ],
      ["The mixed result", "The word's new meaning: mostly river, a little of the rest."],
      [
        "All shares nearly equal",
        "The query matches nothing in particular, so it learns nothing in particular.",
      ],
    ],
    challenge: "Make two words share the attention equally, with the others near 0.",
    code: `
import numpy as np

def softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

def attention(Q, K, V):
    scores = Q @ K.T / np.sqrt(K.shape[-1])
    weights = softmax(scores)
    return weights @ V, weights

rng = np.random.default_rng(0)
Q, K, V = rng.normal(size=(3, 4, 8))          # 4 words, 8 numbers each
out, w = attention(Q, K, V)
print("weights:\\n", w.round(2), "\\nrows add to", w.sum(axis=1), "\\noutput shape", out.shape)
`,
    prompt: "Remove the division by √d and multiply Q by 10. What happens to the weights?",
    read: {
      ask: "In a trained model, “it” in “The trophy didn't fit in the case because it was too big” puts 71% of its attention on “trophy”. What does that tell you, and what would you expect with “too small”?",
      points: [
        [
          "It worked out that “it” means the trophy",
          "trophy",
          "refers",
          "means the trophy",
          "stands for",
        ],
        ["With “too small” it should look at “case”", "case"],
      ],
      model:
        "The model has worked out that “it” refers to the trophy, since the trophy is what's too big. With “too small”, the thing that's too small is the case, so I'd expect most of the attention to move there.",
    },
    quiz: [
      [
        "What do each word's attention weights add up to?",
        ["The number of words", "1", "0", "It varies"],
        1,
        "Softmax makes shares.",
      ],
      [
        "Which part of attention decides who to look at?",
        ["Values", "Queries and keys", "The feed-forward layer", "The bias"],
        1,
        "Their match gives the scores; values are what gets mixed.",
      ],
    ],
    explain: {
      ask: "Older models read a sentence word by word. What can attention do that they found hard?",
      points: [
        [
          "Look directly at a word far away",
          "far away",
          "far",
          "directly",
          "any word",
          "long distance",
          "distant",
          "straight to",
        ],
        [
          "Handle all words at the same time",
          "same time",
          "parallel",
          "at once",
          "together",
          "faster",
        ],
        ["Older models forgot early words", "forg*", "lost", "fade*", "remember*"],
      ],
      model:
        "Older models passed a memory along word by word, so early words faded. Attention can look straight at any word, however far away. It also handles all the words at once, which suits GPUs and makes training far faster.",
    },
  }),
  labModule("attention-matrix", {
    theory: [
      p(
        "Put every word down the side and every word along the top. Each cell says how much the row's word looks at the column's word. That table is the heart of a transformer.",
      ),
      h("Reading ahead, or not"),
      list([
        "**BERT-style** models read the whole sentence, so every cell may be used. Good for understanding.",
        "**GPT-style** models write the next word, so they mustn't peek at it. Cells above the diagonal are blocked with a **mask**: −∞ before the softmax, which becomes exactly 0.",
      ]),
      h("Many heads"),
      p(
        "One table can only follow one kind of link. So models run several side by side, called **heads**. One may link words to their subject, another to the word just before. Their results are joined.",
      ),
      h("The cost"),
      p(
        "n words need an n × n table. Twice as many words means four times the work. That's why very long documents are expensive.",
      ),
    ],
    goal: "Compare the row for “bank” with and without the right to look ahead.",
    meaning: [
      ["A row", "One word's question: who matters to me? It adds to 100."],
      ["A bright column", "A word many others look at, such as the subject."],
      ["Grey cells", "Words that haven't been written yet. The mask makes sure nobody peeks."],
    ],
    challenge: "Which word loses the most information when looking ahead is switched off?",
    code: `
import numpy as np

n = 5
scores = np.random.default_rng(1).normal(size=(n, n))
mask = np.triu(np.ones((n, n), dtype=bool), k=1)      # True above the diagonal
scores[mask] = -np.inf

e = np.exp(scores - scores.max(axis=1, keepdims=True))
weights = e / e.sum(axis=1, keepdims=True)
print(weights.round(2))
print("does anyone look ahead?", bool(weights[mask].any()))
`,
    prompt:
      "Put the mask after the softmax instead (set those cells to 0). What's wrong with the rows now?",
    read: {
      ask: "You train a GPT-style model and the loss falls to almost 0 within minutes. But it writes nonsense. What did you probably forget?",
      points: [
        ["The mask", "mask*"],
        [
          "It could see the word it had to predict, so it just copied",
          "see the next",
          "see the answer",
          "peek*",
          "cheat*",
          "copy*",
          "copied",
          "look ahead",
          "looked ahead",
          "future",
        ],
      ],
      model:
        "Probably the causal mask. In training, each word could see the next one, so it only had to copy the answer and the loss fell to nothing. When writing there's no next word to copy, so it has learned nothing useful.",
    },
    quiz: [
      [
        "A document becomes 3 times longer. The attention table becomes…",
        ["3 times larger", "6 times larger", "9 times larger", "the same size"],
        2,
        "3 × 3 = 9.",
      ],
      [
        "Why use several attention heads?",
        [
          "To use more memory",
          "So each can follow a different kind of link",
          "To avoid softmax",
          "Because GPUs need it",
        ],
        1,
        "One table can only express one pattern.",
      ],
    ],
    explain: {
      ask: "Why does the mask use −∞ before the softmax, and not 0 after it?",
      points: [
        [
          "−∞ becomes exactly 0 in the softmax",
          "exactly no share",
          "is 0",
          "no share",
          "becomes 0",
          "becomes zero",
          "exactly 0",
          "exactly zero",
          "gives 0",
          "0 after",
        ],
        [
          "The rest of the row still adds up to 1",
          "full 100%",
          "adds up to 1",
          "100%",
          "add up to 1",
          "adds to 1",
          "add to 1",
          "sum to 1",
          "sums to 1",
          "still 1",
          "100",
        ],
      ],
      model:
        "e to the power −∞ is 0, so blocked words get exactly no share and the softmax spreads the full 100% over the allowed ones. If you set cells to 0 afterwards, the row no longer adds up to 1.",
    },
  }),
  labModule("transformer-block", {
    theory: [
      p(
        "A large language model sounds complicated, but it's one block repeated many times. Understand the block and you understand most of it.",
      ),
      list(
        [
          "**Attention:** words exchange information.",
          "**Feed-forward:** each word thinks alone.",
          "**Normalise** before each, so the numbers behave.",
          "**Add** the input back after each, so nothing is lost.",
        ],
        true,
      ),
      formula("x = x + attention(norm(x))\nx = x + feedforward(norm(x))"),
      h("Where are the weights?"),
      p(
        "If each word is d numbers, attention has about 4d² weights and the feed-forward part about 8d². So roughly two thirds of a model's weights are in the part where words **don't** talk to each other. Much of what it knows seems to be stored there.",
      ),
      h("In and out"),
      p(
        "The shape never changes: 5 words of 768 numbers in, 5 words of 768 numbers out. That's why blocks can be stacked like bricks.",
      ),
      tip(
        "Attention ignores order: “dog bites man” and “man bites dog” would look the same. So position is added to the vectors, today mostly with rotary embeddings (RoPE).",
      ),
    ],
    goal: "Follow the data up through one block. At which step could one word learn something from another?",
    meaning: [
      ["Dashed lines around a step", "Skip connections: the original carries on beside the work."],
      ["The two wide coloured steps", "Where almost all of the weights are."],
      [
        "Weights in the stack",
        "Grows with the **square** of the width, but only in step with the number of blocks.",
      ],
    ],
    challenge:
      "Which adds more weights to a 12-block, 768-wide model: doubling the blocks or doubling the width?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
n, d = 5, 16

norm = lambda x: (x - x.mean(-1, keepdims=True)) / (x.std(-1, keepdims=True) + 1e-5)
def softmax(z): e = np.exp(z - z.max(-1, keepdims=True)); return e / e.sum(-1, keepdims=True)

Wq, Wk, Wv, Wo = (rng.normal(0, d ** -0.5, (d, d)) for _ in range(4))
Up, Down = rng.normal(0, d ** -0.5, (d, 4 * d)), rng.normal(0, (4 * d) ** -0.5, (4 * d, d))

def block(x):
    h = norm(x)
    a = softmax((h @ Wq) @ (h @ Wk).T / np.sqrt(d)) @ (h @ Wv) @ Wo
    x = x + a
    return x + np.maximum(0, norm(x) @ Up) @ Down

x = rng.normal(size=(n, d))
for _ in range(3): x = block(x)
print("shape after 3 blocks:", x.shape)
`,
    prompt: "Remove both “x +” and stack 30 blocks. Print the size of the numbers.",
    read: {
      ask: "A colleague removes all the feed-forward layers to make the model three times smaller. It still trains, but knows far fewer facts. Does that fit with what you learned?",
      points: [
        [
          "Yes: much of the knowledge is stored in the feed-forward part",
          "feed-forward",
          "feedforward",
          "stored",
          "knowledge",
          "facts",
        ],
        [
          "That part holds about two thirds of the weights",
          "two third*",
          "2/3",
          "most of the weights",
          "8d",
          "majority",
          "most weights",
        ],
        [
          "Attention only moves information between words",
          "attention only",
          "moves",
          "exchange*",
          "between words",
          "mix*",
        ],
      ],
      model:
        "Yes. About two thirds of the weights are in the feed-forward layers, and much of what a model knows appears to be stored there. Attention mostly moves information between words, so the model can still relate words but has lost its memory of facts.",
    },
    quiz: [
      [
        "In which step do words exchange information?",
        ["Normalisation", "Feed-forward", "Self-attention", "The skip connection"],
        2,
        "Everywhere else, each word is handled alone.",
      ],
      [
        "Why can blocks be stacked easily?",
        [
          "They share weights",
          "The output has the same shape as the input",
          "They have no weights",
          "They run on CPUs",
        ],
        1,
        "So the next block can take it as it is.",
      ],
    ],
    explain: {
      ask: "Describe one transformer block to a friend as if it were a meeting.",
      points: [
        [
          "People share what they know (attention)",
          "share*",
          "talk",
          "listen*",
          "ask*",
          "discuss*",
          "tell",
        ],
        [
          "Then each goes off and thinks alone (feed-forward)",
          "alone",
          "think*",
          "own",
          "separately",
          "desk",
          "quiet*",
        ],
        [
          "Nobody throws away their first notes (skip connection)",
          "notes",
          "keep*",
          "add to",
          "original",
          "first idea",
          "don't forget",
          "what they had",
        ],
      ],
      model:
        "First everyone listens to the people who matter to them. Then each goes back to their desk and thinks alone. They add the new ideas to their notes and never throw the old notes away. Then the next meeting starts.",
    },
  }),
  labModule("softmax", {
    theory: [
      p(
        "A model gives each choice a raw score, such as 3.1, 1.2 and −0.5. We want chances: all positive, adding up to 1. **Softmax** does that in two steps: raise e to each score, then divide by the total.",
      ),
      formula("pᵢ = e^(zᵢ/T) / Σ e^(zⱼ/T)"),
      h("By hand"),
      p(
        "Scores 2 and 1: e² = 7.39 and e¹ = 2.72. The total is 10.11, so the chances are 73% and 27%. A gap of 1 in score is always a ratio of 2.72, whatever the scores are. **Only differences matter**: 102 and 101 give the same answer.",
      ),
      h("Temperature"),
      list([
        "T below 1 makes the gaps larger: the top choice takes nearly everything.",
        "T above 1 makes them smaller: everyone gets a chance.",
        "T near 0: always the top choice.",
      ]),
      warn(
        "e^1000 is too large for a computer. Subtract the largest score first. The result is the same, and it never overflows.",
      ),
    ],
    goal: "Make one word win with 99%. Then use only the temperature to give the others a chance.",
    meaning: [
      [
        "Bars that always add to 100%",
        "Raising one score lowers all the others, although their scores didn't change.",
      ],
      ["A tall bar and tiny ones", "Low temperature, or one score far above the rest."],
      ["Nearly equal bars", "High temperature: the scores hardly matter."],
    ],
    challenge: "Give all words the same score. Does temperature do anything now? Why not?",
    code: `
import numpy as np

def softmax(z, T=1.0):
    z = np.asarray(z, dtype=float) / T
    e = np.exp(z - z.max())          # safe: the largest becomes e^0 = 1
    return e / e.sum()

for T in (0.2, 1, 5):
    print(f"T={T}:", softmax([2, 1, 0], T).round(3))
print("huge scores:", softmax([1000, 999]).round(3))
`,
    prompt: "Remove “- z.max()” and run it again. What do the huge scores give?",
    read: {
      ask: "A photo of a chair goes into a cat-or-dog classifier. It says “dog, 97%”. Should you believe the model is sure it's a dog?",
      points: [
        [
          "Softmax has to share 100% between the choices it knows",
          "only",
          "must choose",
          "has to",
          "two choices",
          "add up to",
          "forced",
          "100",
          "cat or dog",
          "no other",
        ],
        [
          "97% means more dog than cat, not that it's a dog",
          "more dog than cat",
          "compared",
          "than cat",
          "relative",
          "not sure",
          "doesn't mean",
          "not that it is",
          "no option",
          "neither",
        ],
      ],
      model:
        "No. Softmax must split 100% between cat and dog, because those are the only choices. 97% only means the score for dog was higher than for cat. It has no way to say “neither”.",
    },
    quiz: [
      [
        "Softmax of (5, 5, 5, 5) is…",
        ["(5, 5, 5, 5)", "(0.25, 0.25, 0.25, 0.25)", "(1, 0, 0, 0)", "(1, 1, 1, 1)"],
        1,
        "Equal scores, equal shares.",
      ],
      [
        "You add 10 to every score. The chances…",
        ["go up", "go down", "don't change", "become equal"],
        2,
        "Only the differences between scores matter.",
      ],
    ],
    explain: {
      ask: "When would you set a chatbot's temperature low, and when high?",
      points: [
        [
          "Low for facts, code or money",
          "fact*",
          "code",
          "maths",
          "money",
          "exact",
          "data",
          "accura*",
          "same answer",
          "bank",
          "medic*",
        ],
        [
          "High for ideas or stories",
          "stor*",
          "creative",
          "idea*",
          "poem*",
          "brainstorm*",
          "variety",
          "names",
          "marketing",
        ],
      ],
      model:
        "Low when there's one right answer, such as code, sums or bank details, because I want the most likely words every time. Higher for stories, names or brainstorming, where surprising choices are welcome.",
    },
  }),
  labModule("sampling", {
    theory: [
      p(
        "A language model never writes a sentence. It gives every possible next token a chance, one is picked, and the whole thing repeats. **How** you pick changes the personality of the text.",
      ),
      list([
        "**Greedy:** always take the most likely. Safe, but it can get stuck repeating itself.",
        "**Temperature:** flatten or sharpen the chances, then roll a dice.",
        "**Top-k:** keep only the k most likely, drop the rest.",
        "**Top-p (nucleus):** keep the most likely until they add up to p, such as 0.9.",
      ]),
      p(
        "Why cut the tail at all? Each silly word has a tiny chance, but there are 100,000 of them. Together they may hold 5%, so about one word in twenty would be nonsense.",
      ),
      p(
        "Top-p adapts. After “The capital of India is”, one word may already hold 95%, so only that one is kept. After “My favourite food is”, hundreds stay in. Top-k can't tell those two apart.",
      ),
      warn(
        "Greedy output still isn't “the truth”. The most likely next word can be the start of a confident mistake.",
      ),
    ],
    goal: "Get “petrol” picked at least once. Then make it impossible without touching the temperature.",
    meaning: [
      ["Grey bars behind the blue ones", "The chances before anything was cut."],
      ["Crossed-out words", "Removed by top-k or top-p. Their share is given to the rest."],
      [
        "Counts on the right",
        "What the dice really did. With few rolls, they don't match the chances exactly.",
      ],
    ],
    challenge: "Find settings that allow exactly two words, each picked about half the time.",
    code: `
import numpy as np
words = ["chai", "coffee", "water", "lassi", "petrol"]
scores = np.array([3.1, 2.6, 1.9, 1.4, -1.6])

def chances(scores, T=1.0, top_p=1.0):
    p = np.exp(scores / T); p /= p.sum()
    order = np.argsort(-p)
    before = np.cumsum(p[order]) - p[order]      # what came above it
    p[order[before >= top_p]] = 0
    return p / p.sum()

rng = np.random.default_rng(0)
for T, top_p in ((0.3, 1), (1, 1), (1, 0.8), (2, 1)):
    p = chances(scores, T, top_p)
    print(T, top_p, dict(zip(words, p.round(2).tolist())), "->", rng.choice(words, p=p))
`,
    prompt: "Add top-k to the function. Which should you apply first?",
    read: {
      ask: "Your support bot gives a different refund amount for the same question on different days. Temperature is 0.9. What do you change, and is that enough?",
      points: [
        [
          "Lower the temperature to about 0",
          "lower*",
          "temperature 0",
          "temperature to 0",
          "zero",
          "reduce*",
          "greedy",
        ],
        [
          "Not enough: the amount must come from the system, not the model",
          "database",
          "tool",
          "look up",
          "lookup",
          "code",
          "policy",
          "system",
          "not enough",
          "retriev*",
          "not the model",
          "real data",
        ],
      ],
      model:
        "Lower the temperature close to 0, so the wording stops varying. But that isn't enough: it could now be wrong in the same way every day. The amount should be looked up by a tool and only written into the sentence.",
    },
    quiz: [
      [
        "The top word has a 95% chance and top-p is 0.9. How many words are kept?",
        ["All", "1", "9", "None"],
        1,
        "The first word already covers 0.9.",
      ],
      [
        "Greedy picking tends to…",
        ["be the most creative", "repeat itself in long text", "ignore the prompt", "be slower"],
        1,
        "A likely phrase makes itself likely again.",
      ],
    ],
    explain: {
      ask: "Why can the same prompt give two different answers, and how would you test a feature built on that?",
      points: [
        [
          "The next word is picked by chance",
          "chance",
          "random*",
          "dice",
          "picked",
          "sampl*",
          "probab*",
        ],
        [
          "Run each test several times, or check facts rather than exact words",
          "several times",
          "many times",
          "more than once",
          "run it",
          "exact words",
          "not exact",
          "meaning",
          "score",
          "rubric",
          "average",
          "facts",
          "temperature",
        ],
      ],
      model:
        "Each word is drawn by chance, and one different word changes everything after it. So I wouldn't compare exact text. I'd run each case several times and check that the important facts are right every time.",
    },
  }),
  labModule("kv-cache", {
    theory: [
      p(
        "To write word 101, a model looks back at the 100 before it. For each of those it needs a **key** and a **value**. To write word 102, it needs the same ones again, plus one new pair.",
      ),
      p(
        "Old words can't see the future (that's the mask), so their keys and values **never change**. Working them out again is pure waste. The **KV cache** keeps them.",
      ),
      list(["Without it: 1 + 2 + 3 + … + n, about n²/2 pieces of work.", "With it: n pieces."]),
      h("The price is memory"),
      formula(
        "size = 2 × layers × heads × size per head × words × bytes",
        "The 2 is for keys and values.",
      ),
      p(
        "For a 7-billion model that's roughly half a megabyte per word for each user. A long chat with a hundred users needs many gigabytes. Tricks such as **grouped-query attention** share keys between heads to shrink it.",
      ),
      tip(
        "Two phases feel different to users. Reading the prompt gives the wait before the first word. Writing gives the speed of the words after it.",
      ),
    ],
    goal: "Run it without the cache and then with it. Compare the work at the last word.",
    meaning: [
      ["Orange boxes", "Keys and values worked out at this step."],
      ["Green boxes", "Taken from the cache for free."],
      ["The triangle of orange", "The same work, done again and again. Its area is n²/2."],
    ],
    challenge: "How many boxes does the cache save by word 8? Find the formula.",
    code: `
def work(words, cache):
    return words if cache else words * (words + 1) // 2

for n in (10, 100, 1000, 4000):
    print(f"{n:>5} words: without {work(n, False):>9,}   with {work(n, True):>5,}")

layers, heads, head_size, nbytes = 32, 32, 128, 2
per_word = 2 * layers * heads * head_size * nbytes
print("cache per word:", per_word / 1e6, "MB")
print("100 users, 4,000 words each:", per_word * 4000 * 100 / 1e9, "GB")
`,
    prompt:
      "Grouped-query attention uses 8 key/value heads instead of 32. What does the last line become?",
    read: {
      ask: "Your chat server is fast in the morning and runs out of GPU memory at 8 pm, although the model hasn't changed. What fills the memory, and what could you do?",
      points: [
        ["The KV cache of many long chats", "kv cache", "cache", "keys and values"],
        [
          "More users and longer conversations in the evening",
          "more users",
          "many users",
          "long* chat*",
          "long* conversation*",
          "peak",
          "busy",
        ],
        [
          "Limit length, share or shrink the cache, or add machines",
          "limit*",
          "shorter",
          "trim",
          "evict",
          "grouped",
          "quanti*",
          "another gpu",
          "more gpu*",
          "queue",
          "paged",
          "vllm",
          "offload",
        ],
      ],
      model:
        "The KV cache. It grows with every word of every open chat, and in the evening there are more users with longer conversations. I could cap conversation length, serve with paged memory such as vLLM, use a model with grouped-query attention, or add GPUs.",
    },
    quiz: [
      [
        "Why don't old keys and values change when a new word arrives?",
        [
          "They're rounded",
          "Old words can't look at later words",
          "The model is frozen",
          "They're stored on disk",
        ],
        1,
        "Because of the mask, nothing about them depends on what comes later.",
      ],
      [
        "What does the KV cache trade?",
        ["Accuracy for speed", "Memory for speed", "Speed for accuracy", "Nothing"],
        1,
        "The answers are exactly the same. It only uses more memory.",
      ],
    ],
    explain: {
      ask: "Why does the first word of a reply take longer than the ones after it?",
      points: [
        [
          "The whole prompt has to be read first",
          "whole prompt",
          "read* the prompt",
          "all the prompt",
          "prompt first",
          "entire prompt",
          "process* the prompt",
          "everything first",
        ],
        [
          "After that, only one new word needs work",
          "one word",
          "one new",
          "only the new",
          "cached",
          "cache",
          "one at a time",
        ],
      ],
      model:
        "Before the first word, the model must work through the whole prompt and fill the cache. After that, each step needs work for only one new word, because the rest is already in the cache.",
    },
  }),
];
