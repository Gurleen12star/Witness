import type { Block } from "@witness/shared";
import { cell, formula, h, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { checkLesson, labLesson, meaning, sec, watchEnglish } from "./parts.js";
import { OUTLINES, type Outline } from "./outlines.js";

/** LLMs from scratch, Foundation: a bigram model, an autograd engine and a BPE tokenizer. */

const NO_HINDI =
  "We haven't found a Hindi video on this that we could open and check, so there's only the English one for now.";
const karpathy = (title: string, id: string): Block[] => [
  watchEnglish([title, "Andrej Karpathy, Neural Networks: Zero to Hero", `https://youtu.be/${id}`]),
  p(NO_HINDI),
];

const module1 = [
  lesson("ai-llm-1-l1", "A model that writes by counting", 24, [
    sec("question", "What's the least a machine needs to write a new name?"),
    p(
      "ChatGPT predicts the next piece of text, again and again. That's the whole trick. You can build the smallest machine that does the same this afternoon, without a neural network: it looks at **one** letter and asks which letter usually comes next.",
    ),
    sec("simple", "Pairs"),
    p(
      "Read a list of names. After an `a`, how often comes an `n`, how often an `s`, how often the end? Write it down. To make a new name, start at the beginning, roll a dice that's loaded with those counts, write the letter, and roll again from there.",
    ),
    p(
      "Two letters next to each other are a **bigram**, so this is a bigram model. We need a sign for “start” and “end”. One is enough: a full stop. `asha` becomes `.asha.`, and its pairs are `.a`, `as`, `sh`, `ha`, `a.`",
    ),
    sec("hand", "Three names, by hand"),
    p(
      "Take `asha`, `usha`, `sana`. After an `a` we find: `s` once (asha), `n` once (sana), and the end three times. Five pairs in all.",
    ),
    list([
      "Chance of `n` after `a`: 1 ÷ 5 = 0.2.",
      "Chance of the end after `a`: 3 ÷ 5 = 0.6.",
      "Chance of `z` after `a`: 0 ÷ 5 = 0. The model is certain that this can't happen.",
    ]),
    cell(
      `
import random
from collections import Counter, defaultdict

names = ["asha", "usha", "sana", "anita", "ravi", "sita", "nisha", "tara", "rina", "vani"]
counts = defaultdict(Counter)
for name in names:
    padded = "." + name + "."
    for a, b in zip(padded, padded[1:]):
        counts[a][b] += 1

print("after 'a':", dict(counts["a"]))

random.seed(5)
for _ in range(8):
    letter, word = ".", ""
    while True:
        options = counts[letter]
        letter = random.choices(list(options), weights=options.values())[0]
        if letter == ".":
            break
        word += letter
    print(word)
`,
      "Some are pretty, some aren't names at all. Add ten names from your class. What changes?",
    ),
    p(
      "It writes things that aren't in the list. That's what makes it a language model and not a look-up.",
    ),
    sec("graph", "The table as a picture"),
    lab(
      "sampling",
      "Lower the temperature until it always takes the same word. Then raise it until nonsense appears.",
      "The chances for the next piece, and the dice that picks one.",
    ),
    meaning(
      ["The bars", "The chance of each candidate, after what was written before."],
      ["One very tall bar", "The model is sure. It will write nearly the same each time."],
      ["Bars of the same height", "It has no idea, so the dice decides alone."],
    ),
    sec("limits", "Why it isn't ChatGPT"),
    list([
      "It sees **one** letter. After `sh` it doesn't know that the name began with `a`.",
      "Looking at two letters needs 27 times as many counts, and three 27 × 27 times. Soon most cells are empty. That's why neural networks took over: they share what they learn between similar pasts.",
      "What it never saw has a chance of 0.",
    ]),
    quiz(
      "ai-llm-1-l1-q1",
      "How many pairs does the name `ravi` give, with the start and end sign?",
      ["3", "4", "5", "6"],
      2,
      ".r, ra, av, vi, i. That's one more than it has letters.",
    ),
    sec("notes", "Keep this"),
    list([
      "A language model gives a chance for each possible next piece.",
      "Writing = pick by those chances, append, repeat.",
      "A bigram model remembers exactly one piece.",
    ]),
  ]),
  lesson("ai-llm-1-l2", "How good is it? The loss", 24, [
    sec("question", "How do you give a writer a mark?"),
    p(
      "“These names look nice” isn't a number. We need one, because soon a machine will have to improve by itself. The idea: take real names the model hasn't seen and ask how surprised it is by each letter.",
    ),
    sec("simple", "Surprise"),
    p(
      "If the model gave the letter that really came a chance of 1, it isn't surprised at all: 0 points. The smaller the chance, the larger the surprise. The function that does exactly this is **minus the logarithm**.",
    ),
    list([
      "chance 1 → −log(1) = 0",
      "chance 0.5 → 0.69",
      "chance 0.1 → 2.30",
      "chance 0.01 → 4.61",
      "chance 0 → infinite",
    ]),
    sec("hand", "The loss of one name"),
    p(
      "Say the model gives `.a` 0.4, `an` 0.2, `na` 0.5 and `a.` 0.6 for the name `ana`. The surprises are 0.92, 1.61, 0.69 and 0.51. Their average is **0.93**. That average is called the *negative log-likelihood*, or simply the loss.",
    ),
    p(
      "Why logarithms? The chance of the whole name is 0.4 × 0.2 × 0.5 × 0.6 = 0.024. For a book, such a product is so tiny that the computer turns it into 0. The logarithm turns the product into a sum, and sums don't vanish.",
    ),
    formula("loss = − (1/n) Σ log P(next | before)"),
    p(
      "A useful comparison: with 27 signs and no knowledge at all, each has a chance of 1/27, and the loss is log(27) = **3.30**. A model above that is worse than knowing nothing. This is the first thing to check when you train a network: does the loss begin near that number?",
    ),
    cell(
      `
import math

def loss(chances):
    return -sum(math.log(c) for c in chances) / len(chances)

print("the name ana  :", round(loss([0.4, 0.2, 0.5, 0.6]), 2))
print("knows nothing :", round(loss([1 / 27] * 4), 2))
print("nearly certain:", round(loss([0.95, 0.99, 0.9, 0.97]), 2))
for size in (27, 1000, 50000):
    print(f"{size:>6} possible pieces, no knowledge: {math.log(size):.2f}")
`,
      "Put a 0 into one of the lists. What does Python say, and what does that mean for a real model?",
    ),
    sec("simple", "Never say never: smoothing"),
    p(
      "One unseen pair makes the loss infinite. The cure is to add 1 to **every** count, also to those that are 0. Then nothing is impossible, only unlikely. Adding more makes all chances more equal: 1 is a little humble, 1,000 knows nothing.",
    ),
    p(
      "A neural network does the same with other means: a penalty on large weights pulls all chances towards equal. It's called regularisation, and it's the same idea.",
    ),
    sec("maths", "From the loss to “perplexity”"),
    p(
      "Papers often write **perplexity** = e^loss. It has a nice meaning: the model is as unsure as if it had to choose between that many equally likely pieces. A loss of 3.30 is a perplexity of 27. A loss of 0.93 is 2.5.",
    ),
    quiz(
      "ai-llm-1-l2-q1",
      "A new model with 50,000 tokens starts training with a loss of 10.8. Is that a bug?",
      [
        "Yes, it should be near 0",
        "No: log(50,000) is 10.8, so it simply knows nothing yet",
        "Yes, it should be 50,000",
        "It can't be said",
      ],
      1,
      "Random weights should give nearly equal chances. A loss much above that at the start would be suspicious.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“What does cross-entropy measure?”** The average surprise about what really came next.",
      "**“Why do we add up logs instead of multiplying chances?”** Products of many small numbers become 0 in a computer.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Loss = average of −log(chance of what really came).",
      "A model that knows nothing has log(number of possible pieces).",
      "Smoothing: add a little to everything, so nothing is impossible.",
    ]),
  ]),
  labLesson(
    "ai-llm-1-l3",
    "Lab: the same model as a neural network",
    30,
    [
      p(
        "Now the surprising part. A network with one layer of weights and a softmax, trained with gradient descent, finds the **same** table as counting. Counting ends here, but the network can grow into a GPT.",
      ),
      steps(
        [
          "Look at the data",
          "`xs` holds the letter before, `ys` the letter after, both as numbers.",
        ],
        [
          "Forward",
          "The scores for each pair are simply a row of W. Softmax makes chances of them.",
        ],
        ["Loss", "Minus the log of the chance of the right letter, averaged."],
        [
          "Backward",
          "For softmax with this loss, the slope for the scores is `chances − 1 at the right place`, divided by n.",
        ],
        ["Update and compare", "The loss should come close to that of counting."],
      ),
      h("What you should see"),
      list([
        "It begins near log(number of letters).",
        "It falls quickly, then more and more slowly, towards the loss of the counted table.",
        "It never gets below it: with one letter of memory, that's the best there is.",
      ]),
      warn(
        "The network can't beat counting here. It only gets interesting when it may look further back, and that's what the next modules are for.",
      ),
      quiz(
        "ai-llm-1-l3-q1",
        "What does one row of W mean after training?",
        [
          "A name",
          "The scores of all next letters after one letter",
          "The errors of one step",
          "A random number",
        ],
        1,
        "Softmax of that row gives nearly the chances that you'd get from counting.",
      ),
    ],
    "Write the forward pass, the loss and the slope. The loss of the network should come within 0.05 of the counted one.",
    `
import numpy as np

names = "asha usha sana anita ravi sita nisha tara rina vani arun varun nitin sunil anil kiran tarun".split()
letters = ["."] + sorted(set("".join(names)))
place = {letter: i for i, letter in enumerate(letters)}
pairs = [(place[a], place[b]) for name in names for a, b in zip("." + name, name + ".")]
xs, ys = np.array(pairs).T
size, n = len(letters), len(xs)

counts = np.zeros((size, size))
np.add.at(counts, (xs, ys), 1)
table = counts / counts.sum(axis=1, keepdims=True)
print("no knowledge:", round(np.log(size), 3), " counted:", round(-np.log(table[xs, ys]).mean(), 3))

W = np.random.default_rng(0).normal(0, 0.01, (size, size))
for step in range(1, 3001):
    scores = W[xs]
    # 1. chances: softmax of each row (subtract the row's largest score first)
    chances = np.full((n, size), 1 / size)
    # 2. the loss
    loss = 0.0
    # 3. the slope for the scores, then collected for each row of W
    slope = np.zeros((n, size))
    grad = np.zeros_like(W)
    np.add.at(grad, xs, slope)
    W -= 20 * grad
    if step in (1, 10, 100, 1000, 3000):
        print(f"step {step:4}: loss {loss:.3f}")
`,
  ),
  checkLesson(
    "ai-llm-1",
    [
      [
        "What does a bigram model know about the past?",
        ["Everything", "The last piece only", "The last two sentences", "Nothing"],
        1,
        "One piece decides the chances of the next.",
      ],
      [
        "The model gives the right next letter a chance of 0. The loss is…",
        ["0", "1", "infinite", "negative"],
        2,
        "−log(0) has no end. That's why nothing should ever get exactly 0.",
      ],
      [
        "A loss of 2.0 is a perplexity of about…",
        ["2", "7.4", "20", "0.5"],
        1,
        "e² = 7.39: as unsure as between seven equally likely pieces.",
      ],
      [
        "Why start and end every name with a sign?",
        [
          "For the looks",
          "So the model learns how names begin and when to stop",
          "Python needs it",
          "To count the names",
        ],
        1,
        "Without an end it would never stop writing.",
      ],
    ],
    [
      [
        "Someone says: “My language model has a loss of 4.6, is that good?” What do you ask, and why?",
        [
          [
            "How many possible pieces there are",
            "how many",
            "vocabulary",
            "size",
            "tokens",
            "pieces",
            "27",
            "possible",
          ],
          [
            "Compare with knowing nothing, log of that number",
            "log",
            "nothing",
            "random",
            "guess*",
            "baseline",
            "equal",
          ],
          [
            "On unseen text, compared with another model",
            "unseen",
            "new text",
            "test",
            "held out",
            "another model",
            "same text",
            "validation",
          ],
        ],
        "I'd ask how many possible pieces it has, because a model that knows nothing has the log of that number. With 100 letters that's 4.6, so it has learned nothing. With 50,000 tokens it would be 10.8, and 4.6 is quite good. And I'd ask whether it was measured on unseen text.",
      ],
    ],
    karpathy("The spelled-out intro to language modeling: building makemore", "PaCmpygFfXo"),
  ),
];

const module2 = [
  lesson("ai-llm-2-l1", "Every sum remembers where it came from", 24, [
    sec("question", "How does PyTorch know the slopes of my formula?"),
    p(
      "You write a loss, call `loss.backward()`, and every weight knows its slope. It looks like magic. In fact each number quietly keeps a note: which numbers made me, and by which operation? With those notes you can walk back.",
    ),
    sec("simple", "Blame, passed backwards"),
    p(
      "A cake tastes too sweet by 3 points. The baker asks: who's responsible? The cream added its sweetness directly, so it gets the blame one to one. The sugar was multiplied by 4 spoons, so a change of the sugar counts four times. Everyone passes the blame on to those who gave them something.",
    ),
    list([
      "**Plus** passes the blame on unchanged to both.",
      "**Times** passes it on multiplied by the **other** number.",
      "**If a number was used twice**, it gets blame from both places, and the two are **added**.",
    ]),
    sec("hand", "One small network, backwards"),
    p("Take L = (a × b + c)², with a = 2, b = −3, c = 10."),
    list(
      [
        "Forward: d = a × b = −6. e = d + c = 4. L = e² = 16.",
        "Backward: L's blame for itself is 1.",
        "e: the slope of e² is 2e = 8. So e gets 8.",
        "Plus passes on: d gets 8, c gets 8.",
        "Times passes on with the other number: a gets 8 × (−3) = **−24**, b gets 8 × 2 = **16**.",
      ],
      true,
    ),
    p(
      "Check one: raise a by 0.001. Then d = −6.003, e = 3.997, L = 15.976. It changed by −0.024 for a step of 0.001, so by −24 for each unit. It agrees.",
    ),
    cell(
      `
def f(a, b, c):
    return (a * b + c) ** 2

a, b, c, tiny = 2.0, -3.0, 10.0, 1e-6
print("a:", round((f(a + tiny, b, c) - f(a - tiny, b, c)) / (2 * tiny), 3))
print("b:", round((f(a, b + tiny, c) - f(a, b - tiny, c)) / (2 * tiny), 3))
print("c:", round((f(a, b, c + tiny) - f(a, b, c - tiny)) / (2 * tiny), 3))
`,
      "This is the slow way: nudge each input and look. For a million weights it needs two million runs. Walking backwards needs one.",
    ),
    sec("graph", "Blame on its way back"),
    lab(
      "backprop",
      "Go forward first, then backward, one step at a time. Before each step, guess the number.",
      "A small network with its values and its slopes.",
    ),
    meaning(
      [
        "Numbers that appear from left to right",
        "The forward pass: each box works out its value and keeps it.",
      ],
      [
        "Numbers that appear from right to left",
        "The slopes: how much the loss changes if this value grows a little.",
      ],
      ["A slope of 0", "This value doesn't matter at the moment. Changing it changes nothing."],
    ),
    quiz(
      "ai-llm-2-l1-q1",
      "y = x × x at x = 3. x is used twice. What's its slope?",
      ["3", "6", "9", "2"],
      1,
      "From each place it gets the other number, 3, and both are added: 6. If your engine overwrites instead of adding, it says 3.",
    ),
    sec("notes", "Keep this"),
    list([
      "Plus copies the blame, times multiplies it by the other number.",
      "Used twice: add.",
      "Check slopes with a tiny nudge.",
    ]),
  ]),
  lesson("ai-llm-2-l2", "An engine in forty lines", 26, [
    sec("question", "What does such a number look like in code?"),
    p(
      "It's a small class. It holds the value, its slope (at first 0), the numbers it was made from, and a function that passes the blame on.",
    ),
    py(
      `class Value:
    def __init__(self, data, made_from=()):
        self.data = data
        self.grad = 0.0
        self.made_from = made_from
        self.pass_back = lambda: None

    def __mul__(self, other):
        out = Value(self.data * other.data, (self, other))
        def pass_back():
            self.grad += other.data * out.grad     # += and not =
            other.grad += self.data * out.grad
        out.pass_back = pass_back
        return out`,
      "`__mul__` is what Python calls when it sees `a * b`",
    ),
    p(
      "The little function inside remembers `self`, `other` and `out`, although `__mul__` has long finished. Such a function is called a **closure**. It runs later, when `out.grad` is known.",
    ),
    sec("simple", "In which order?"),
    p(
      "A number may only pass its blame on when it has received **all** of its own. So we need an order in which every result comes before the things it was made from. Walk through the notes from the end, put each number into a list **after** its makers, then read the list backwards. That's called a topological order.",
    ),
    py(
      `def backward(self):
    order, seen = [], set()
    def visit(v):
        if v not in seen:
            seen.add(v)
            for maker in v.made_from:
                visit(maker)
            order.append(v)
    visit(self)
    self.grad = 1.0
    for v in reversed(order):
        v.pass_back()`,
    ),
    sec("hand", "Why the order matters"),
    p(
      "Take b = a × 2, c = a × 3, L = b × c. If b passed its blame to a, and a went on **before** c had reported, a would have worked with half of its blame. With the order L, c, b, a it can't happen.",
    ),
    sec("limits", "What goes wrong"),
    list([
      "`=` instead of `+=`: right for most formulas, wrong as soon as something is used twice.",
      "Forgetting to set the slopes back to 0 before the next step. They add up from step to step. PyTorch has exactly this trap: `optimizer.zero_grad()`.",
      "Recursion for very long chains: Python stops at a depth of about 1,000.",
    ]),
    sec("maths", "The university version"),
    p(
      "This is *reverse-mode automatic differentiation*. For a function with n inputs and one output, one backward walk costs only a few times as much as the forward one, whatever n is. Nudging costs n times as much. That's the reason why networks with billions of weights can be trained at all.",
    ),
    p(
      "Real libraries do it with whole tables of numbers (tensors) instead of single ones. The rules are the same. Only the shapes need more care.",
    ),
    quiz(
      "ai-llm-2-l2-q1",
      "You train without setting the slopes back to 0. What do you see?",
      [
        "Nothing changes",
        "The steps get larger and larger, and in the wrong direction",
        "An error",
        "It trains twice as fast",
      ],
      1,
      "Each step adds the old slopes to the new ones. It looks like a learning rate that's too large.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“Write a scalar autograd with + and ×.”** Class, closure, topological order, `+=`. Say why `+=` before they ask.",
      "**“Why is backward cheaper than nudging?”** One walk for all weights, instead of one run for each.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Value, slope, makers, pass-back function.",
      "Makers first, then backwards through the list.",
      "Zero the slopes before every step.",
    ]),
  ]),
  labLesson(
    "ai-llm-2-l3",
    "Lab: train a neuron with your own engine",
    30,
    [
      p(
        "You'll finish the engine and let it learn a small decision: should the fan go on? Two inputs, heat and humidity, one answer.",
      ),
      steps(
        ["Plus", "`__add__` is like `__mul__`, only simpler: the blame goes on unchanged."],
        ["tanh", "It squeezes any number between −1 and 1. Its slope is 1 − result²."],
        ["Test it", "The line at the bottom compares with nudging. Go on only when they agree."],
        ["Train", "Zero, forward, backward, step. Watch the loss."],
      ),
      h("What you should see"),
      list([
        "Both checks show the same numbers.",
        "The loss falls from about 7 to below 0.1.",
        "The four answers come close to −1 or 1.",
      ]),
      tip("If one check is off by a factor of 2, look for `=` where `+=` should be."),
      quiz(
        "ai-llm-2-l3-q1",
        "Why tanh at the end, and not just the sum?",
        [
          "It's quicker",
          "Without a bend, any number of layers is only one straight line",
          "It removes noise",
          "Python needs it",
        ],
        1,
        "Sums of sums are sums. The bend is what lets networks learn curved borders.",
      ),
    ],
    "Write `__add__` and `tanh`, check them against nudging, then train the neuron.",
    `
import math


class Value:
    def __init__(self, data, made_from=()):
        self.data, self.grad = float(data), 0.0
        self.made_from, self.pass_back = made_from, lambda: None

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other))

        def pass_back():
            self.grad += other.data * out.grad
            other.grad += self.data * out.grad

        out.pass_back = pass_back
        return out

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other))
        # Your turn: pass the blame on to both.
        return out

    def tanh(self):
        out = Value(math.tanh(self.data), (self,))
        # Your turn: the slope is 1 - out.data ** 2.
        return out

    def backward(self):
        order, seen = [], set()

        def visit(v):
            if v not in seen:
                seen.add(v)
                for maker in v.made_from:
                    visit(maker)
                order.append(v)

        visit(self)
        self.grad = 1.0
        for v in reversed(order):
            v.pass_back()


def f(a, b):
    return (a * b + a).tanh() * b


a, b, tiny = 0.5, -0.7, 1e-6
x, y = Value(a), Value(b)
f(x, y).backward()
nudge = lambda i: (f(Value(a + tiny * (i == 0)), Value(b + tiny * (i == 1))).data - f(Value(a), Value(b)).data) / tiny
print("a: engine", round(x.grad, 4), " nudged", round(nudge(0), 4))
print("b: engine", round(y.grad, 4), " nudged", round(nudge(1), 4))

# heat, humidity -> fan on (1) or off (-1)
data = [((1.0, 0.8), 1), ((0.9, -0.5), 1), ((-0.6, 0.9), -1), ((-1.0, -0.7), -1)]
w1, w2, bias = Value(-0.4), Value(0.3), Value(0.1)
for step in range(61):
    loss = Value(0)
    for (heat, wet), goal in data:
        miss = (w1 * heat + w2 * wet + bias).tanh() + (-goal)
        loss = loss + miss * miss
    for w in (w1, w2, bias):
        w.grad = 0.0
    loss.backward()
    for w in (w1, w2, bias):
        w.data -= 0.1 * w.grad
    if step % 15 == 0:
        print(f"step {step:2}: loss {loss.data:.3f}")
`,
  ),
  checkLesson(
    "ai-llm-2",
    [
      [
        "c = a + b, and the slope of c is 5. What do a and b get?",
        ["2.5 each", "5 each", "a gets b's value", "10 together"],
        1,
        "Plus passes the blame on unchanged to both.",
      ],
      [
        "c = a × b with a = 4, b = 7, and c's slope is 2. What does a get?",
        ["8", "14", "28", "2"],
        1,
        "2 times the other number: 2 × 7.",
      ],
      [
        "Why `+=` for slopes?",
        [
          "It's shorter",
          "A number can be used in several places, and all its blame counts",
          "Python needs it",
          "To save memory",
        ],
        1,
        "With `=`, the last place would overwrite the others.",
      ],
      [
        "In which order do numbers pass on their blame?",
        [
          "As they were made",
          "In reverse: a result before the things it was made from",
          "By size",
          "It doesn't matter",
        ],
        1,
        "Only when a number has all of its own blame may it pass it on.",
      ],
    ],
    [
      [
        "Explain to a classmate why training a network with a billion weights doesn't need a billion test runs.",
        [
          ["Walk backwards once", "backward*", "walk back", "one pass", "once", "from the end"],
          [
            "Each operation knows how to pass its slope on",
            "pass*",
            "blame",
            "chain rule",
            "each operation",
            "each step",
            "multipl*",
            "local",
          ],
          [
            "So all slopes come out together",
            "all",
            "at the same time",
            "every weight",
            "together",
            "same cost",
          ],
        ],
        "Each operation keeps a note of its inputs and knows how to pass a slope on to them. So we go forward once, then walk backwards once from the loss, and every weight gets its slope on the way. That costs about as much as a few forward runs, whether there are ten weights or a billion.",
      ],
    ],
    karpathy(
      "The spelled-out intro to neural networks and backpropagation: building micrograd",
      "VMj-3S1tku0",
    ),
  ),
];

const module3 = [
  lesson("ai-llm-3-l1", "From text to numbers", 22, [
    sec("question", "What does a model actually read?"),
    p(
      "It reads numbers. So text has to be cut into pieces, and each piece gets a number. How you cut decides more than you'd think: what it costs, how well it spells, and how it treats Hindi.",
    ),
    sec("simple", "Two extremes and a middle"),
    list([
      "**Whole words:** short sequences, but a new word such as “chatgpt” isn't in the list. What then?",
      "**Single letters:** nothing is ever unknown, but “understanding” becomes 13 pieces, and the model has to look far back.",
      "**Pieces of words:** frequent words stay whole, rare ones are put together from parts: `token` + `isation`. That's what all large models use.",
    ]),
    sec("hand", "Byte-pair encoding with a pencil"),
    p(
      "Start with single letters. Find the most frequent pair of neighbours. Make it a new piece. Repeat. Take the text `low low lower`:",
    ),
    list(
      [
        "Pieces: l o w _ l o w _ l o w e r. The pair (l, o) appears 3 times, and so does (o, w).",
        "Take the first: `lo` is new. Now: lo w _ lo w _ lo w e r.",
        "Now (lo, w) appears 3 times. `low` is new: low _ low _ low e r.",
        "Thirteen pieces have become seven, and it has found the word “low” by itself.",
      ],
      true,
    ),
    p("Nobody told it what a word is. Frequent things grow together, that's all."),
    sec("graph", "Watch pieces grow"),
    lab(
      "tokenizer",
      "Press on step by step. Which pair is merged next? Then type a Hindi word and compare the number of pieces.",
      "Text being merged into tokens, most frequent pair first.",
    ),
    meaning(
      ["Boxes that join", "The pair that was most frequent becomes one piece everywhere."],
      ["Few long boxes", "Text the tokenizer has seen a lot. It's cheap."],
      ["Many short boxes", "Text it hardly knows. It costs more and fills the context sooner."],
    ),
    sec("limits", "Strange things that come from here"),
    list([
      "“How many r's are in strawberry?” The model sees two or three pieces, no letters.",
      "The same sentence costs two to five times more in many Indian languages than in English, with tokenizers that saw little of them.",
      "` hello` with a space in front is a different piece from `hello`.",
      "Long numbers are cut in odd places, so calculating goes wrong.",
    ]),
    quiz(
      "ai-llm-3-l1-q1",
      "Why don't large models simply read letters?",
      [
        "Letters can't be numbered",
        "The sequences would be several times longer, and that costs memory and time",
        "It's forbidden",
        "Models can't learn letters",
      ],
      1,
      "Attention compares everything with everything: four times as many pieces are sixteen times as many comparisons.",
    ),
    sec("notes", "Keep this"),
    list([
      "Tokens are frequent pieces, not words.",
      "Merge the most frequent pair, repeat.",
      "Unfair tokenizers make some languages expensive.",
    ]),
  ]),
  lesson("ai-llm-3-l2", "Bytes, merges and the way back", 24, [
    sec("question", "How do I cut any text in the world without ever failing?"),
    sec("simple", "Start with bytes"),
    p(
      "Every text in a computer is a row of bytes: numbers from 0 to 255. The encoding UTF-8 gives an English letter one byte, a Devanagari sign three, an emoji four. If we start from bytes and not from letters, we begin with exactly 256 pieces, and nothing is ever unknown.",
    ),
    cell(
      `
for text in ("a", "é", "म", "मी", "😀"):
    print(text, len(text), "characters,", len(text.encode("utf-8")), "bytes:", list(text.encode("utf-8")))
`,
      "Try your own name in two scripts. Why does “मी” count as two characters?",
    ),
    sec("simple", "Encoding new text"),
    p(
      "Training gives a list of merges **in order**. To encode new text, turn it into bytes, then apply the merges in that same order. A later merge is often built on an earlier one: `low` = `lo` + `w`. In the wrong order, it would never be found.",
    ),
    sec("simple", "Decoding"),
    p(
      "The way back is easier: each piece stands for a row of bytes. Put the rows together, then turn **all** of them into text at the end.",
    ),
    warn(
      "Not each piece by itself! A piece may end in the middle of a sign, and half a “म” isn't text. Real systems that stream answers have to hold such halves back until the rest arrives.",
    ),
    sec("maths", "How large should the list be?"),
    list([
      "More merges: shorter sequences, but every piece needs its own row in the model's table. 100,000 pieces with 4,000 numbers each are 400 million weights.",
      "Rare pieces are seen too seldom to learn anything about them.",
      "Common sizes lie between 32,000 and 256,000.",
    ]),
    sec("limits", "Details real tokenizers add"),
    list([
      "They first cut text at spaces and signs, so no piece crosses two words.",
      "Special pieces such as `<|endoftext|>` are never made from ordinary text. If a user could type them, they could fake the end of a message.",
      "The tokenizer is trained once, before the model. After that they belong together for ever.",
    ]),
    quiz(
      "ai-llm-3-l2-q1",
      "Merges were learned as: 1. (l, o) → lo, 2. (lo, w) → low. You apply 2 first, then 1. What becomes of “low”?",
      ["low", "lo, w", "l, ow", "An error"],
      1,
      "When rule 2 runs there's no `lo` yet, so nothing happens. Then rule 1 makes `lo`, and it stays there.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“Implement BPE.”** Count pairs, merge, repeat. Mention overlapping pairs (`aaa`), a rule for ties, and that decoding joins bytes first.",
      "**“Why does your bot cost more in Tamil?”** Explain bytes, training text, and what you'd measure.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Bytes first: 256 pieces, nothing unknown.",
      "Apply merges in the order they were learned.",
      "Join all bytes, then decode once.",
    ]),
  ]),
  labLesson(
    "ai-llm-3-l3",
    "Lab: train a tokenizer and see who pays",
    30,
    [
      p(
        "Three small functions are missing. When they work, the program trains on English only, then on English and Hindi, and shows what a sentence costs in each.",
      ),
      steps(
        ["pair_counts", "Count neighbours with `zip(ids, ids[1:])`."],
        [
          "merge",
          "Walk through with an index. When the pair matches, add the new number and move on by two.",
        ],
        [
          "Look at the merges",
          "The program shows the first pieces it learned. Do you recognise any?",
        ],
        ["Compare", "Pieces for each sentence, with both tokenizers."],
      ),
      h("What you should see"),
      list([
        "With the English one, the Hindi sentence stays as long as its bytes.",
        "With both languages, Hindi needs far fewer pieces, and English a few more.",
      ]),
      quiz(
        "ai-llm-3-l3-q1",
        "The English sentence got a little more expensive. Why?",
        [
          "A bug",
          "The number of merges is limited, and some now go to Hindi",
          "Hindi is longer",
          "English was removed",
        ],
        1,
        "It's a budget. Fair doesn't mean free: someone gets fewer merges.",
      ),
    ],
    "Write `pair_counts` and `merge`, then compare the two tokenizers.",
    `
from collections import Counter

ENGLISH = "the water is in the river and the river is in the valley. the children play in the water. " * 4
HINDI = "पानी नदी में है और नदी घाटी में है. बच्चे पानी में खेलते हैं. " * 4


def pair_counts(ids):
    # Your turn.
    return Counter()


def merge(ids, pair, new):
    # Your turn: replace each pair by new, from the left.
    return ids


def train(text, merges):
    ids, rules = list(text.encode("utf-8")), []
    for i in range(merges):
        counts = pair_counts(ids)
        if not counts:
            break
        best = min(counts, key=lambda pair: (-counts[pair], pair))
        ids = merge(ids, best, 256 + i)
        rules.append(best)
    return rules


def encode(text, rules):
    ids = list(text.encode("utf-8"))
    for i, pair in enumerate(rules):
        ids = merge(ids, pair, 256 + i)
    return ids


def pieces(rules):
    table = [bytes([i]) for i in range(256)]
    for a, b in rules:
        table.append(table[a] + table[b])
    return table


for name, text in (("English only", ENGLISH), ("both", ENGLISH + HINDI)):
    rules = train(text, 60)
    print(name, "- first pieces:", [piece.decode("utf-8", errors="replace") for piece in pieces(rules)[256:268]])
    for sentence in ("the children play in the river.", "बच्चे नदी में खेलते हैं."):
        print("   ", len(encode(sentence, rules)), "pieces,", len(sentence.encode("utf-8")), "bytes:", sentence)
`,
  ),
  checkLesson(
    "ai-llm-3",
    [
      [
        "With how many pieces does a byte-level tokenizer begin?",
        ["26", "128", "256", "50,000"],
        2,
        "One for each possible byte.",
      ],
      [
        "In `aaaa`, how many times can the pair (a, a) be merged at once?",
        ["1", "2", "3", "4"],
        1,
        "Merged pairs can't overlap, so aaaa becomes two new pieces.",
      ],
      [
        "Why must all bytes be joined before decoding?",
        [
          "It's quicker",
          "A sign can be split over two pieces",
          "Python needs it",
          "To save memory",
        ],
        1,
        "Half a sign isn't text and would turn into �.",
      ],
      [
        "Which text is the most expensive for a tokenizer trained on English?",
        [
          "A news article in English",
          "A poem in Tamil",
          "The word “the” 100 times",
          "An empty text",
        ],
        1,
        "It falls into nearly single bytes, and each sign has three.",
      ],
    ],
    [
      [
        "Why can a very capable model miscount the letters in a word?",
        [
          ["It sees pieces, not letters", "pieces", "tokens", "not letters", "chunks", "parts"],
          [
            "The letters inside a piece are hidden from it",
            "hidden",
            "inside",
            "number",
            "one number",
            "can't see",
            "doesn't see",
            "learned",
          ],
        ],
        "It never sees the letters. The word arrives as two or three pieces, and each piece is only a number to the model. It knows about the letters inside only as far as it has learned them by heart, so counting them is guessing.",
      ],
    ],
    karpathy("Let's build the GPT Tokenizer", "zduSFxRajkE"),
  ),
];

export const scratchLessons = [...module1, ...module2, ...module3];

const ids = (lessons: readonly { id: string }[]) => lessons.map((entry) => entry.id);
const written = [module1, module2, module3];
export const SCRATCH_OUTLINE: Outline = {
  ...OUTLINES.llm_scratch,
  foundation: OUTLINES.llm_scratch.foundation.map(([title, summary], i) => [
    title,
    summary,
    ids(written[i] ?? []),
  ]),
};
