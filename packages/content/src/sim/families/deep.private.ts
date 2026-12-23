import { formula, h, list, p, py, warn } from "../../ai/kit.js";
import { a, cap, family } from "./kit.js";

/** Deep Learning Engineer and LLM Engineer families. */
export const deepFamilies = [
  /* ------------------------------------------------------------------ batches of unequal texts */
  ...family(
    {
      id: "padding",
      role: "dl_engineer",
      difficulty: "medium",
      minutes: 60,
      skills: ["padding", "masks", "bucketing", "throughput"],
      firms: "sabzi hostel kaam atithi dhaaga gullak saathi",
    },
    (f) => ({
      title: `Two Thirds of the ${cap(f.item)} Training Was Spent on Nothing`,
      hook: `The network at ${f.co} reads notes about ${f.items}. Most of what it reads is filling. Pack the batches better, and hide the filling from the maths.`,
      story: [
        `**${f.co}** ${f.does}. A network reads the notes that ${f.whos} write about ${f.items}. Some have 4 words, some 400.`,
        "A graphics card wants rectangles, so short notes are filled up with zeros to the longest one of the batch. By chance, there's a long one in nearly every batch. So 66% of the work is zeros, and the average even counts them.",
        "You write `batches.py`: batches of similar lengths, a mask that says what's real, and an average that ignores the filling.",
      ],
      goals: ["Training costs a third.", "The filling never changes a result."],
      must: [
        "`pad(rows, value=0)` fills lists of numbers up to the longest and returns `(filled, mask)`, both lists of lists. In the mask, 1 is real and 0 is filling.",
        "`waste(batches)` is the share of filling in all batches of rows, rounded to 3 places. `0.0` for nothing.",
        "`bucket(lengths, size, seed)` returns batches of **row numbers**: sort by length, cut into groups of `size` (the last may be smaller), then shuffle the order of the groups with `random.Random(seed)`. Equal lengths stay in the order of their numbers.",
        "`by_tokens(lengths, most)` returns batches of row numbers, sorted by length, where `rows × longest` is at most `most`. A row that's longer than `most` raises `ValueError`.",
        "`masked_mean(values, mask)` averages each row over its real places only. A row without any gives 0.0.",
      ],
      theory: [
        h("Why rectangles"),
        p(
          "A graphics card multiplies thousands of numbers at once, if they stand in neat rows and columns. Texts have different lengths, so the short ones are filled up. That's **padding**.",
        ),
        h("The mask"),
        py("rows  [[7, 3, 9], [4, 0, 0]]\nmask  [[1, 1, 1], [1, 0, 0]]", "The network sees both"),
        p(
          "Without the mask, the average of `[4, 0, 0]` is 1.33. With it, it's 4. Attention needs the mask as well, or words look at the filling.",
        ),
        h("Similar lengths together"),
        p(
          "If you put 4-word notes with 4-word notes, there's nearly nothing to fill. That's called **bucketing**. But then the network sees all short ones first. So shuffle the order of the batches.",
        ),
        warn(
          "The memory needed is rows × longest. 32 short notes fit easily, and 32 long ones crash the card. So limit the tokens and not the rows.",
        ),
      ],
      client: [
        [
          "What training costs",
          "cost, money, card, hours",
          `₹${f.n * 400} for each night on a rented card.`,
        ],
        [
          "How long the notes are",
          "long, length, words, notes",
          "Most have under 20 words. One in fifty has over 300.",
        ],
        [
          "Crashes",
          "crash, memory, out of memory",
          "About once a night, when several long ones meet.",
        ],
      ],
      data: [
        [
          "data/lengths.txt",
          "The lengths of the notes, one a line.",
          { length: "How many tokens a note has." },
          "4\n6\n380\n5\n12",
        ],
      ],
      look: ["The longest beside the usual length.", "How much of a random batch is filling."],
      ignore: ["What the notes say."],
      traps: [
        "A real token can have the value 0. Only the mask knows.",
        "Shuffling the rows after sorting undoes the sorting.",
      ],
      examples: [
        [
          "pad([[7, 3, 9], [4]])",
          "([[7, 3, 9], [4, 0, 0]], [[1, 1, 1], [1, 0, 0]])",
          "Two zeros of filling, and the mask says so.",
        ],
        [
          "bucket([9, 1, 8, 2], size=2)",
          "[[1, 3], [2, 0]] in some order",
          "Short with short, long with long.",
        ],
      ],
      bad: [
        "mask = [1 if token != 0 else 0 ...]",
        "It looks right until a real token is 0. Then the network overlooks a word.",
      ],
      play: [
        [
          "Random batches of 32",
          "One night of training",
          [
            ["Filling", "66% of all tokens", 0, 1, true],
            ["Night", "6 hours", 0, 1],
          ],
          "Two of three rupees are spent on multiplying zeros.",
        ],
        [
          "Similar lengths together",
          "One night of training",
          [
            ["Filling", "7% of all tokens", 0, 1],
            ["Night", "2 hours", 0, 1],
          ],
          "The same notes, the same network, a third of the bill.",
        ],
      ],
      needs: [
        ["Notes of different lengths", ["data"], "", "Long ones are rare."],
        [
          "Batches by length",
          ["app", "tool"],
          "bucket, sort, length, batch",
          "Similar ones together.",
        ],
        ["The mask", ["check", "data"], "mask, real, filling", "So the filling doesn't count."],
        [
          "A limit on tokens",
          ["check"],
          "tokens, limit, memory, most",
          "Or the card runs out of memory.",
        ],
        ["The network", ["model"], "", "It gets rows and mask."],
      ],
      board: [
        [
          "data:Notes of different lengths",
          "app:Sort and cut into batches",
          "check:At most so many tokens",
          "check:Fill up, with a mask",
          "model:Network",
        ],
      ],
      files: {
        "main.py": `
"""How much of the work is filling? Press Run."""
from batches import bucket, by_tokens, waste

LENGTHS = [int(line) for line in open("data/lengths.txt", encoding="utf-8") if line.strip()]
ROWS = [[1] * n for n in LENGTHS]


def rows_of(batches):
    return [[ROWS[i] for i in batch] for batch in batches]


if __name__ == "__main__":
    as_they_come = [list(range(i, min(i + 4, len(ROWS)))) for i in range(0, len(ROWS), 4)]
    print("as they come:", waste(rows_of(as_they_come)))
    print("by length   :", waste(rows_of(bucket(LENGTHS, 4, seed=1))))
    print("by tokens   :", waste(rows_of(by_tokens(LENGTHS, 400))))
`,
        "batches.py": `
"""Batches without waste."""
import random


def pad(rows, value=0):
    # Your turn: fill up to the longest, and remember what's real.
    return rows, rows


def waste(batches):
    return 0.0


def bucket(lengths, size, seed):
    order = list(range(len(lengths)))
    return [order[i : i + size] for i in range(0, len(order), size)]


def by_tokens(lengths, most):
    return [[i] for i in range(len(lengths))]


def masked_mean(values, mask):
    return [sum(row) / len(row) for row in values]
`,
        "data/lengths.txt": `
4
6
380
5
12
7
9
310
3
8
11
6
5
290
4
7
`,
      },
      solution: {
        "batches.py": `
"""Batches without waste."""
import random


def pad(rows, value=0):
    longest = max((len(row) for row in rows), default=0)
    filled = [list(row) + [value] * (longest - len(row)) for row in rows]
    mask = [[1] * len(row) + [0] * (longest - len(row)) for row in rows]
    return filled, mask


def waste(batches):
    cells = real = 0
    for rows in batches:
        lengths = [len(row) for row in rows]
        cells += len(rows) * max(lengths, default=0)
        real += sum(lengths)
    return round(1 - real / cells, 3) if cells else 0.0


def shortest_first(lengths):
    return sorted(range(len(lengths)), key=lambda i: (lengths[i], i))


def bucket(lengths, size, seed):
    order = shortest_first(lengths)
    batches = [order[i : i + size] for i in range(0, len(order), size)]
    random.Random(seed).shuffle(batches)
    return batches


def by_tokens(lengths, most):
    batches, now = [], []
    for i in shortest_first(lengths):
        if lengths[i] > most:
            raise ValueError(f"Row {i} has {lengths[i]} tokens, more than {most}")
        if now and (len(now) + 1) * lengths[i] > most:
            batches.append(now)
            now = []
        now.append(i)
    if now:
        batches.append(now)
    return batches


def masked_mean(values, mask):
    out = []
    for row, real in zip(values, mask):
        count = sum(real)
        out.append(sum(v for v, m in zip(row, real) if m) / count if count else 0.0)
    return out
`,
      },
      visible: [
        [
          "Rows are filled, and the mask knows what's real",
          `
from batches import pad
expect_equal(pad([[7, 0, 9], [4]]), ([[7, 0, 9], [4, 0, 0]], [[1, 1, 1], [1, 0, 0]]))
`,
        ],
        [
          "The share of filling",
          `
from batches import waste
expect_equal(waste([[[1, 1, 1, 1], [1]], [[1, 1]]]), 0.3)
expect_equal(waste([]), 0.0)
`,
        ],
        [
          "Similar lengths go together",
          `
from batches import bucket
got = bucket([9, 1, 8, 2, 5], 2, seed=3)
expect_equal(sorted(got), [[0], [1, 3], [4, 2]])
`,
        ],
      ],
      hidden: [
        [
          "The order of the batches is shuffled, and repeatable",
          `
from batches import bucket
lengths = list(range(40))
first = bucket(lengths, 4, seed=1)
expect_equal(first, bucket(lengths, 4, seed=1))
check(first != sorted(first), "batches in a mixed order", None, first[:3])
check(first != bucket(lengths, 4, seed=2), "another seed, another order")
`,
        ],
        [
          "Tokens are limited, not rows",
          `
from batches import by_tokens
expect_equal(by_tokens([1, 1, 1, 1, 6, 3], 6), [[0, 1, 2, 3], [5], [4]])
expect_equal(by_tokens([3, 3, 3], 6), [[0, 1], [2]])
`,
        ],
        [
          "A row that never fits is said clearly",
          `
from batches import by_tokens
try:
    by_tokens([2, 50], 10)
    check(False, "50 tokens can't fit into 10")
except ValueError:
    pass
`,
        ],
        [
          "The average ignores the filling, but not a real 0",
          `
from batches import masked_mean
expect_equal(masked_mean([[4, 0, 0], [6, 0, 3], [0, 0, 0]], [[1, 0, 0], [1, 1, 1], [0, 0, 0]]), [4.0, 3.0, 0.0])
`,
        ],
        [
          "Padding leaves the rows as they were",
          `
from batches import pad
rows = [[1], [2, 3]]
pad(rows, value=9)
expect_equal(rows, [[1], [2, 3]])
expect_equal(pad([]), ([], []))
expect_equal(pad(rows, value=9)[0], [[1, 9], [2, 3]])
`,
        ],
      ],
      hints: [
        "Find the longest row first. Every other row gets the difference as filling, in both lists.",
        "Work with row numbers, sorted by their lengths. The rows themselves never have to move.",
        "For `by_tokens`, the next row is the longest so far, since they're sorted. So the batch would need (rows + 1) × its length.",
      ],
      mistakes: [
        "Making the mask by looking for zeros.",
        "Shuffling rows and not batches.",
        "Adding up lengths where rows × longest is needed.",
      ],
      ask: [
        ["mask, zero", "Build the mask from the lengths, before you fill. A real token may be 0."],
        [
          "shuffle, seed",
          "`random.Random(seed).shuffle(batches)` mixes the batches, and the same seed gives the same order.",
        ],
      ],
      plan: [
        "Fill up and build the mask from the lengths.",
        "Measure the waste.",
        "Sort, cut, and shuffle the batches.",
        "Limit the tokens.",
        "Average over what's real.",
      ],
      changes: [
        {
          title: "Fill up the rows",
          within: "pad",
          replaces: [
            "# Your turn: fill up to the longest, and remember what's real.",
            "return rows, rows",
          ],
          code: `
    longest = max(len(row) for row in rows)
    filled = [row + [value] * (longest - len(row)) for row in rows]
    mask = [[1 if number != value else 0 for number in row] for row in filled]
    return filled, mask
`,
          note: "Fills to the longest and marks everything that isn't filling.",
          flaw: "A real token with the value 0 gets a 0 in the mask, so the network overlooks it. Build the mask from the lengths. It also breaks on an empty batch.",
        },
        {
          title: "Measure the waste",
          within: "waste",
          replaces: ["return 0.0"],
          code: `
    cells = sum(len(rows) * max(len(row) for row in rows) for rows in batches)
    real = sum(len(row) for rows in batches for row in rows)
    return round(1 - real / cells, 3) if cells else 0.0
`,
          note: "Compares the real tokens with all cells of the rectangles.",
        },
      ],
      defend: [
        [
          "Why not sort by length and train from short to long?",
          [
            [
              "The network would see one kind after the other",
              "short ones first",
              "one kind",
              "after the other",
              "order",
              "all short",
              "same kind",
              "only short",
            ],
            ["It learns better from a mix", "mix*", "shuffle*", "random", "forget*", "better"],
          ],
          "Then the network would see only short notes for an hour and only long ones after that. It adapts to one kind and forgets the other. So I keep similar ones in a batch and shuffle the order of the batches.",
        ],
        [
          "How do you prove that your mask really works?",
          [
            [
              "Change the filling, and the result must stay",
              "change",
              "different value",
              "filling",
              "99",
              "random",
            ],
            ["The output must be the same", "same", "equal", "identical", "not change"],
          ],
          "I run the same notes twice, once filled with 0 and once with 99, or with more filling than needed. The output for the real places must be the same. If it changes, the filling leaks in somewhere.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ keeping the best */
  ...family(
    {
      id: "keep-best",
      role: "dl_engineer",
      difficulty: "easy",
      minutes: 50,
      skills: ["early stopping", "checkpoints", "learning rate", "overfitting"],
      firms: "arogya kheti surya pedal kitab dawai fasal",
    },
    (f) => ({
      title: `The Best ${cap(f.item)} Network Was Eight Hours Ago`,
      hook: `Training ran all night at ${f.co}. The best version came at 1 a.m., and at 9 a.m. it had been overwritten.`,
      story: [
        `**${f.co}** ${f.does}. A network learns to judge ${f.items} from photos and notes. It trains overnight, and in the morning someone takes the last version.`,
        "The last version isn't the best. After 1 a.m. the network learned the training photos by heart, and got worse on new ones.",
        "You write `keeper.py`: watch the score on photos it doesn't train on, keep the best version, slow down when it gets stuck, and stop when it's over.",
      ],
      goals: ["The best version is always kept.", "No card runs for hours for nothing."],
      must: [
        "`Keeper(patience, least=0.0)` has `see(epoch, loss, weights)` and returns `True` if training should **stop**.",
        "A loss counts as better if it's lower than the best by **more** than `least`. Then the epoch, the loss and a **copy** of the weights are kept as `best_epoch`, `best_loss` and `best`.",
        "After `patience` epochs in a row that aren't better, `see` returns True.",
        "A loss that's `nan` or infinite is never better, and counts as not better.",
        "`rate(epoch, base, warm, total)` is the learning rate: it rises evenly from `base / warm` in epoch 0 to `base` in epoch `warm - 1`, then falls along a half cosine to 0 at `total`. After `total` it stays 0.",
        "`run(train, evaluate, keeper, epochs)` calls `train(epoch)`, which returns weights, then `keeper.see(epoch, evaluate(weights), weights)`. It returns `(best weights, epochs done)`.",
      ],
      theory: [
        h("Learning and learning by heart"),
        p(
          "At first, the network gets better at the training photos and at new ones. Later, only at the training photos: it learns them by heart. That's **overfitting**. You only see it on photos that it doesn't train on.",
        ),
        h("Patience"),
        p(
          "The score wobbles. One bad epoch means nothing. Five in a row do. So count how many went by since the best one, and stop at your limit.",
        ),
        h("The learning rate"),
        formula("lr = base \\cdot \\tfrac12 (1 + \\cos(\\pi t))"),
        list([
          "**Warm up**: small steps first, as the weights are still random.",
          "**Then slow down**: large steps to get near, small ones to settle.",
        ]),
        warn(
          "Keep a copy of the weights. If you keep the same list, training goes on changing it, and your “best” is the last.",
        ),
      ],
      client: [
        [
          "How long it trains",
          "long, night, hours, epochs",
          `Fifty epochs, ten minutes each. We pay by the hour.`,
        ],
        [
          "How you choose the version",
          "choose, version, which, morning",
          "The last one. It's called final_final_2.",
        ],
        [
          "Crashes",
          "crash, nan, broken",
          "Sometimes the loss turns into nan, and then the rest of the night is lost.",
        ],
      ],
      data: [
        [
          "data/night.csv",
          "Last night, epoch by epoch.",
          { train: "Loss on the photos it trains on.", new: "Loss on new photos." },
          [
            ["epoch", "train", "new"],
            ["0", "2.1", "2.2"],
            ["6", "0.9", "1.1"],
            ["20", "0.1", "1.9"],
          ],
        ],
      ],
      look: ["Where the two losses part.", "How much the loss wobbles from one epoch to the next."],
      ignore: ["The training loss, once you've seen that it falls."],
      traps: [
        "nan compared with anything is False, so `loss > best` doesn't notice it.",
        "The best may be the very first epoch.",
      ],
      examples: [
        [
          "Losses 1.0, 0.8, 0.9, 0.85 with patience 2",
          "Stops after the 4th, best_epoch 1",
          "Two in a row weren't better than 0.8.",
        ],
        ["rate(0, base=1, warm=4, total=10)", "0.25", "A quarter of the way up."],
      ],
      bad: [
        "self.best = weights",
        "It's the same list that training goes on changing. In the morning, best and last are identical.",
      ],
      play: [
        [
          "Take the last one",
          "Judge a new photo",
          [["Epoch 50", "loss 1.9, 61% right", 0, 1, true]],
          "It knows the training photos by heart, and little else.",
        ],
        [
          "Take the best one",
          "Judge a new photo",
          [
            ["Epoch 7", "loss 1.1, 78% right", 0, 1],
            ["Stopped", "after epoch 12", 0, 1],
          ],
          "Better by 17 points, and six hours cheaper.",
        ],
      ],
      needs: [
        ["Photos to train on, and others to test", ["data"], "", "Kept apart."],
        ["The training", ["app", "model", "tool"], "train", "Epoch by epoch."],
        [
          "The score on new photos",
          ["check"],
          "score, loss, new, evaluate",
          "The only one that counts.",
        ],
        [
          "The best version so far",
          ["memory", "data"],
          "best, copy, version, keep",
          "A copy, not the list itself.",
        ],
        ["A rule for stopping", ["check"], "stop, patience, in a row", "Before the money is gone."],
      ],
      board: [
        [
          "data:Photos for training, others for testing",
          "app:Train one epoch",
          "check:Loss on new photos",
          "memory:Copy of the best version",
          "check:Stop after five in a row",
        ],
      ],
      files: {
        "main.py": `
"""Last night again, with your keeper. Press Run."""
import csv

from keeper import Keeper, rate

NIGHT = [(int(r["epoch"]), float(r["new"])) for r in csv.DictReader(open("data/night.csv", encoding="utf-8"))]

if __name__ == "__main__":
    keeper = Keeper(patience=3)
    for epoch, loss in NIGHT:
        stop = keeper.see(epoch, loss, [epoch])
        print(f"epoch {epoch:>2}  loss {loss:.2f}  rate {rate(epoch, 0.1, 3, 12):.3f}  {'STOP' if stop else ''}")
        if stop:
            break
    print("best:", keeper.best_epoch, keeper.best_loss, keeper.best)
`,
        "keeper.py": `
"""Keeps the best version, and knows when it's over."""
import copy
import math


class Keeper:
    def __init__(self, patience, least=0.0):
        self.patience = patience
        self.least = least
        self.best = None
        self.best_loss = math.inf
        self.best_epoch = None

    def see(self, epoch, loss, weights):
        # Your turn: is it better? Keep a copy. Is it time to stop?
        self.best = weights
        return False


def rate(epoch, base, warm, total):
    return base


def run(train, evaluate, keeper, epochs):
    weights = None
    for epoch in range(epochs):
        weights = train(epoch)
    return weights, epochs
`,
        "data/night.csv": `
epoch,train,new
0,2.1,2.2
1,1.7,1.8
2,1.4,1.5
3,1.2,1.32
4,1.0,1.18
5,0.9,1.1
6,0.7,1.14
7,0.5,1.12
8,0.4,1.25
9,0.3,1.4
10,0.2,1.6
11,0.1,1.9
`,
      },
      solution: {
        "keeper.py": `
"""Keeps the best version, and knows when it's over."""
import copy
import math


class Keeper:
    def __init__(self, patience, least=0.0):
        self.patience = patience
        self.least = least
        self.best = None
        self.best_loss = math.inf
        self.best_epoch = None
        self.waited = 0

    def see(self, epoch, loss, weights):
        if math.isfinite(loss) and loss < self.best_loss - self.least:
            self.best = copy.deepcopy(weights)
            self.best_loss = loss
            self.best_epoch = epoch
            self.waited = 0
        else:
            self.waited += 1
        return self.waited >= self.patience


def rate(epoch, base, warm, total):
    if epoch < warm:
        return base * (epoch + 1) / warm
    if epoch >= total:
        return 0.0
    done = (epoch - warm) / (total - warm)
    return base * 0.5 * (1 + math.cos(math.pi * done))


def run(train, evaluate, keeper, epochs):
    done = 0
    for epoch in range(epochs):
        weights = train(epoch)
        done += 1
        if keeper.see(epoch, evaluate(weights), weights):
            break
    return keeper.best, done
`,
      },
      visible: [
        [
          "It stops after enough epochs without progress",
          `
from keeper import Keeper
k = Keeper(patience=2)
expect_equal([k.see(e, loss, [e]) for e, loss in enumerate([1.0, 0.8, 0.9, 0.85])], [False, False, False, True])
expect_equal((k.best_epoch, k.best_loss, k.best), (1, 0.8, [1]))
`,
        ],
        [
          "The best is a copy",
          `
from keeper import Keeper
k, weights = Keeper(patience=5), [1, [2]]
k.see(0, 1.0, weights)
weights[1][0] = 99
expect_equal(k.best, [1, [2]])
`,
        ],
        [
          "The rate rises, then falls to nothing",
          `
from keeper import rate
for epoch, want in ((0, 0.25), (3, 1.0), (4, 1.0), (7, 0.5), (10, 0.0), (99, 0.0)):
    expect_close(rate(epoch, 1.0, 4, 10), want)
`,
        ],
      ],
      hidden: [
        [
          "One good epoch gives new patience",
          `
from keeper import Keeper
k = Keeper(patience=2)
expect_equal([k.see(0, x, 0) for x in (5, 6, 4, 6, 3, 9, 9)], [False] * 6 + [True])
`,
        ],
        [
          "Tiny progress doesn't count",
          `
from keeper import Keeper
k = Keeper(patience=2, least=0.1)
expect_equal([k.see(e, x, e) for e, x in enumerate((1.0, 0.95, 0.91))], [False, False, True])
expect_equal(k.best_epoch, 0)
`,
        ],
        [
          "nan is never the best",
          `
from keeper import Keeper
nan = float("nan")
k = Keeper(patience=2)
expect_equal([k.see(e, x, e) for e, x in enumerate((nan, 1.0, nan, float("-inf")))], [False, False, False, True])
expect_equal((k.best_epoch, k.best), (1, 1))
`,
        ],
        [
          "The whole run returns the best, and stops in time",
          `
from keeper import Keeper, run
losses = [3, 2, 1, 5, 5, 5, 5, 5]
seen = []
def train(epoch):
    seen.append(epoch)
    return epoch
expect_equal(run(train, lambda w: losses[w], Keeper(patience=2), 8), (2, 5))
expect_equal(seen, [0, 1, 2, 3, 4])
`,
        ],
        [
          "A run that never gets stuck does every epoch",
          `
from keeper import Keeper, run
expect_equal(run(lambda e: e, lambda w: -w, Keeper(patience=1), 4), (3, 4))
`,
        ],
      ],
      hints: [
        "Keep a counter of epochs since the last better one. Better sets it to 0, everything else adds 1.",
        "`math.isfinite(loss)` is False for nan and for infinity. Ask that first.",
        "For the rate: during warm-up, (epoch + 1) / warm. After it, how far along are you between `warm` and `total`, from 0 to 1?",
      ],
      mistakes: [
        "Keeping the list itself and not a copy.",
        "Counting all bad epochs and not those in a row.",
        "Letting nan slip through a comparison.",
      ],
      ask: [
        ["copy, deepcopy, best", "`copy.deepcopy(weights)` also copies lists within lists."],
        [
          "nan, inf",
          "Any comparison with nan is False. Test with `math.isfinite` before comparing.",
        ],
      ],
      plan: [
        "Decide what “better” means.",
        "Keep a copy and count the waiting.",
        "Write the rate: up, then down.",
        "Join it in one run.",
      ],
      changes: [
        {
          title: "Keep the best",
          within: "see",
          replaces: [
            "# Your turn: is it better? Keep a copy. Is it time to stop?",
            "self.best = weights",
            "return False",
          ],
          code: `
        if loss < self.best_loss:
            self.best = weights
            self.best_loss = loss
            self.best_epoch = epoch
            return False
        return epoch - self.best_epoch >= self.patience
`,
          note: "Keeps the version with the lowest loss, and stops some epochs after it.",
          flaw: "It keeps the same list that training goes on changing. It ignores `least`, and breaks if the first loss is nan, since `best_epoch` is still None.",
        },
        {
          title: "Raise and lower the rate",
          within: "rate",
          replaces: ["return base"],
          code: `
    if epoch < warm:
        return base * (epoch + 1) / warm
    if epoch >= total:
        return 0.0
    done = (epoch - warm) / (total - warm)
    return base * 0.5 * (1 + math.cos(math.pi * done))
`,
          note: "Rises evenly while warming up, then follows half a cosine down to 0.",
        },
      ],
      defend: [
        [
          "The training loss is still falling. Why do you stop?",
          [
            ["It's learning by heart", "by heart", "memor*", "overfit*", "training photos"],
            [
              "New photos are what counts, and there it gets worse",
              "new",
              "unseen",
              "worse",
              "real",
            ],
          ],
          "It falls because the network learns the training photos by heart. On new photos it has been getting worse for several epochs, and new photos are what it will see in real life.",
        ],
        [
          "You chose the best epoch with the test photos. Is their loss an honest number?",
          [
            [
              "No, it's a little too good",
              "no",
              "too good",
              "optimistic",
              "chosen",
              "picked",
              "lucky",
            ],
            [
              "Keep a third set for the final number",
              "third",
              "separate",
              "untouched",
              "final",
              "another set",
            ],
          ],
          "No, it's a little too good, since I picked the epoch that happened to do best on just these photos. For the final number I need a third set that no decision has ever touched.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ what to learn from a chat */
  ...family(
    {
      id: "only-answers",
      role: "llm_engineer",
      difficulty: "medium",
      minutes: 60,
      skills: ["fine-tuning", "chat templates", "loss masking", "truncation"],
      firms: "track pathshala chitra jal surtaal khabar patang",
    },
    (f) => ({
      title: `Teach the Model ${cap(f.co)}'s Voice, Not the ${cap(f.who)}'s`,
      hook: `After fine-tuning, the model of ${f.co} started to answer as if it were an annoyed ${f.who}. It had learned from the wrong half of each chat.`,
      story: [
        `**${f.co}** ${f.does}. It has 9,000 chats in which its people answered questions about ${f.items} well. A small model should learn to answer like them.`,
        `Someone trained it on the whole chats. Now it sometimes asks “WHERE IS MY ${f.item.toUpperCase()}??” itself, for it learned the ${f.whos}' lines too. And it never stops talking.`,
        "You write `prepare.py`, which turns chats into training data: a clear format, and labels only where the model should learn.",
      ],
      goals: ["The model learns from good answers only.", "It knows when it has finished."],
      must: [
        'A chat is a list of `{"role", "text"}` with roles `system`, `user` and `assistant`. `encode(text)` turns text into a list of numbers.',
        '`render(chat, encode)` returns `(tokens, labels)`. Each message becomes `encode("<role>")` + `encode(text)` + `encode("<end>")`, one after another.',
        "Labels have the same length. For assistant messages, the text and its `<end>` keep their tokens as labels. Everything else is `-100`, also the `<assistant>` mark.",
        "`fit(tokens, labels, most)` cuts to `most` tokens **from the front** and returns both. If no label is left that isn't `-100`, it returns `None`.",
        '`prepare(chats, encode, most)` returns `(examples, report)`: examples are `{"tokens", "labels"}`, and the report counts `used`, `cut` (used but shortened), `skipped`, and `learn`, the share of tokens with a label, rounded to 3 places.',
        "Chats without an assistant message, or whose last message isn't from the assistant, are skipped.",
      ],
      theory: [
        h("How a model learns from text"),
        p(
          "It reads the tokens one by one and guesses the next each time. The **label** says what would have been right. Where the label is `-100`, the guess isn't marked, so nothing is learned there.",
        ),
        h("Whose words?"),
        py(
          "<user> Where is it? <end> <assistant> Nearly there! <end>\n  -100   -100      -100     -100        ✓          ✓",
          "Learn only the ticks",
        ),
        p(
          "The model still **reads** the question, since it needs it for the answer. It just isn't asked to write such questions itself.",
        ),
        h("Why `<end>` matters"),
        p(
          "If the end mark isn't among the labels, the model never learns to stop. It writes the answer, then the next question, then the answer to that.",
        ),
        warn(
          "Too long? Cut from the front. The end holds the last answer, which you want to teach.",
        ),
      ],
      client: [
        [
          "What the good chats look like",
          "good, chats, look, like, example",
          "Short questions, friendly answers of two or three sentences.",
        ],
        [
          "What went wrong",
          "wrong, last time, happened, problem",
          `It wrote whole conversations with itself, and shouted like ${a(f.who)}.`,
        ],
        ["How long chats are", "long, length, tokens, most", "Most fit. A few go on for an hour."],
      ],
      data: [
        [
          "data/chats.json",
          "Three chats as they were saved.",
          { role: "Who speaks.", text: "What was said." },
          [
            ["role", "text"],
            ["user", "Where is it?"],
            ["assistant", "Nearly there!"],
          ],
        ],
      ],
      look: ["Which role speaks last.", "How much of a chat is the assistant's."],
      ignore: ["Spelling mistakes of the people asking. The model has to understand them."],
      traps: [
        "A chat that ends with a question that nobody answered.",
        "After cutting, an example may hold no answer at all.",
      ],
      examples: [
        [
          "user “hi”, assistant “yo”",
          "labels: -100 -100 -100, -100 yo end",
          "The marks and the question are read, only the answer is learned.",
        ],
        [
          "A chat whose last message is from the user",
          "skipped",
          "There's no answer to learn at the end.",
        ],
      ],
      bad: ["labels = tokens", "The model learns both sides of the chat, and will write both."],
      play: [
        [
          "Learn from everything",
          `Where is my ${f.item}?`,
          [["Answer", "Nearly there! <user> WHERE EXACTLY?? <assistant> ...", 900, 2100, true]],
          "It goes on and plays both people.",
        ],
        [
          "Learn from the answers",
          `Where is my ${f.item}?`,
          [["Answer", "Nearly there! It should reach you by six.", 60, 300]],
          "One answer in the right voice, and then it stops.",
        ],
      ],
      needs: [
        ["The good chats", ["data"], "", "Written by people."],
        [
          "One clear format",
          ["app", "tool"],
          "format, template, marks, render",
          "The same in training and live.",
        ],
        [
          "Labels only on answers",
          ["check", "app"],
          "label, only, answers, mask",
          "The rest is read, and not learned.",
        ],
        [
          "A length limit that keeps the end",
          ["check"],
          "cut, long, front, limit",
          "The last answer must stay.",
        ],
        ["The model that learns", ["model"], "", "It gets tokens and labels."],
      ],
      board: [
        [
          "data:Good chats",
          "app:One format with role marks",
          "check:Labels only on answers",
          "check:Cut from the front",
          "model:Model learns",
        ],
      ],
      files: {
        "main.py": `
"""What will the model learn from? Press Run."""
import json

from prepare import prepare

WORDS = {}


def encode(text):
    return [WORDS.setdefault(word, len(WORDS) + 1) for word in text.split()]


if __name__ == "__main__":
    chats = json.load(open("data/chats.json", encoding="utf-8"))
    examples, report = prepare(chats, encode, most=30)
    names = {number: word for word, number in WORDS.items()}
    for example in examples:
        for token, label in zip(example["tokens"], example["labels"]):
            print(names[token] if label == -100 else f"[{names[token]}]", end=" ")
        print("\\n")
    print(report)
`,
        "prepare.py": `
"""Turns chats into something a model can learn from."""

SKIP = -100


def render(chat, encode):
    # Your turn: tokens for everything, labels only for the answers.
    tokens = []
    for message in chat:
        tokens += encode(message["text"])
    return tokens, list(tokens)


def fit(tokens, labels, most):
    return tokens[:most], labels[:most]


def prepare(chats, encode, most):
    return [], {"used": 0, "cut": 0, "skipped": 0, "learn": 0.0}
`,
        "data/chats.json": `
[
  [
    {"role": "system", "text": "You help kindly and briefly."},
    {"role": "user", "text": "WHERE IS MY ${f.item.toUpperCase()}??"},
    {"role": "assistant", "text": "Nearly there! I just checked, it comes at six."}
  ],
  [
    {"role": "user", "text": "Can I change it?"},
    {"role": "assistant", "text": "Yes, until noon."},
    {"role": "user", "text": "Thanks"}
  ],
  [
    {"role": "user", "text": "Hello, I have a very long story about my ${f.item} and how all of this began last week"},
    {"role": "assistant", "text": "Please tell me."},
    {"role": "user", "text": "It was ${f.n} days late"},
    {"role": "assistant", "text": "I am sorry. You get the money back."}
  ]
]
`,
      },
      solution: {
        "prepare.py": `
"""Turns chats into something a model can learn from."""

SKIP = -100


def render(chat, encode):
    tokens, labels = [], []
    for message in chat:
        mark = encode(f"<{message['role']}>")
        body = encode(message["text"]) + encode("<end>")
        tokens += mark + body
        labels += [SKIP] * len(mark)
        labels += body if message["role"] == "assistant" else [SKIP] * len(body)
    return tokens, labels


def fit(tokens, labels, most):
    start = max(0, len(tokens) - most)
    tokens, labels = tokens[start:], labels[start:]
    if all(label == SKIP for label in labels):
        return None
    return tokens, labels


def prepare(chats, encode, most):
    examples, cut, skipped = [], 0, 0
    for chat in chats:
        if not chat or chat[-1]["role"] != "assistant":
            skipped += 1
            continue
        tokens, labels = render(chat, encode)
        fitted = fit(tokens, labels, most)
        if fitted is None:
            skipped += 1
            continue
        cut += len(tokens) > most
        examples.append({"tokens": fitted[0], "labels": fitted[1]})
    total = sum(len(example["tokens"]) for example in examples)
    learn = sum(label != SKIP for example in examples for label in example["labels"])
    report = {"used": len(examples), "cut": cut, "skipped": skipped, "learn": round(learn / total, 3) if total else 0.0}
    return examples, report
`,
      },
      visible: [
        [
          "Only answers and their end are learned",
          `
from prepare import render
encode = lambda text: text.split()
tokens, labels = render([{"role": "user", "text": "hi there"}, {"role": "assistant", "text": "yo"}], encode)
expect_equal(tokens, ["<user>", "hi", "there", "<end>", "<assistant>", "yo", "<end>"])
expect_equal(labels, [-100, -100, -100, -100, -100, "yo", "<end>"])
`,
        ],
        [
          "Cut from the front, so the last answer stays",
          `
from prepare import fit
expect_equal(fit([1, 2, 3, 4], [-100, -100, 3, 4], 3), ([2, 3, 4], [-100, 3, 4]))
expect_equal(fit([1, 2], [-100, -100], 5), None)
`,
        ],
        [
          "Chats without a last answer are skipped, and counted",
          `
from prepare import prepare
encode = lambda text: text.split()
u, s = {"role": "user", "text": "q"}, {"role": "assistant", "text": "x"}
examples, report = prepare([[u, s], [u], [u, s, u]], encode, 50)
expect_equal(len(examples), 1)
expect_equal(report, {"used": 1, "cut": 0, "skipped": 2, "learn": 0.333})
`,
        ],
      ],
      hidden: [
        [
          "Every answer of a long chat is learned",
          `
from prepare import render
encode = lambda text: text.split()
chat = [{"role": r, "text": t} for r, t in (("system", "s"), ("user", "a"), ("assistant", "b"), ("user", "c"), ("assistant", "d"))]
_, labels = render(chat, encode)
expect_equal([x for x in labels if x != -100], ["b", "<end>", "d", "<end>"])
expect_equal(len(labels), 15)
`,
        ],
        [
          "A cut example is counted, and is exactly full",
          `
from prepare import prepare
encode = lambda text: text.split()
chat = [{"role": "user", "text": "w " * 50}, {"role": "assistant", "text": "a b c"}]
examples, report = prepare([chat], encode, 10)
expect_equal(len(examples[0]["tokens"]), 10)
expect_equal(examples[0]["tokens"][-4:], ["a", "b", "c", "<end>"])
expect_equal((report["used"], report["cut"], report["learn"]), (1, 1, 0.4))
`,
        ],
        [
          "Tokens and labels always have the same length",
          `
from prepare import render
encode = lambda text: list(text)
tokens, labels = render([{"role": "user", "text": ""}, {"role": "assistant", "text": "ab"}], encode)
expect_equal(len(tokens), len(labels))
check(all(l == -100 or l == t for t, l in zip(tokens, labels)), "a label is the token itself")
`,
        ],
        [
          "No chats, and empty chats",
          `
from prepare import prepare
expect_equal(prepare([], list, 5), ([], {"used": 0, "cut": 0, "skipped": 0, "learn": 0.0}))
expect_equal(prepare([[]], list, 5)[1]["skipped"], 1)
`,
        ],
      ],
      hints: [
        "Build tokens and labels side by side, message by message, so they never differ in length.",
        "Three pieces for each message: the mark, the text, the end. For an answer, the last two are learned.",
        "Cutting from the front means keeping the last `most` entries of both lists.",
      ],
      mistakes: [
        "Learning the `<assistant>` mark as well.",
        "Leaving the end mark out of the labels.",
        "Cutting off the end, and with it the answer.",
      ],
      ask: [
        [
          "label, -100, ignore",
          "-100 is the number that the training skips. The token is still read.",
        ],
        [
          "cut, front, long",
          "`tokens[-most:]` keeps the end. Take care with short chats and with both lists.",
        ],
      ],
      plan: [
        "Write each message with its marks.",
        "Label only the answers and their end.",
        "Cut from the front.",
        "Skip what teaches nothing, and count it.",
      ],
      changes: [
        {
          title: "Write the chat with its marks",
          within: "render",
          replaces: [
            "# Your turn: tokens for everything, labels only for the answers.",
            "tokens = []",
            "for message in chat:",
            'tokens += encode(message["text"])',
            "return tokens, list(tokens)",
          ],
          code: `
    tokens, labels = [], []
    for message in chat:
        part = encode(f"<{message['role']}>") + encode(message["text"]) + encode("<end>")
        tokens += part
        labels += part if message["role"] == "assistant" else [SKIP] * len(part)
    return tokens, labels
`,
          note: "Adds the marks, and labels the assistant's messages.",
          flaw: "It also learns the `<assistant>` mark. Then the model writes that mark itself in the middle of an answer and starts another one. Only the text and its end should be learned.",
        },
        {
          title: "Keep the end",
          within: "fit",
          replaces: ["return tokens[:most], labels[:most]"],
          code: `
    start = max(0, len(tokens) - most)
    tokens, labels = tokens[start:], labels[start:]
    if all(label == SKIP for label in labels):
        return None
    return tokens, labels
`,
          note: "Cuts from the front of both lists, and says so when nothing is left to learn.",
        },
      ],
      defend: [
        [
          "Why must the format be the same in training and live?",
          [
            ["The model only knows what it saw", "saw", "learned", "knows", "used to", "seen"],
            [
              "Another format confuses it",
              "confus*",
              "worse",
              "different",
              "odd",
              "strange",
              "missing space",
            ],
          ],
          "The model learned that an answer follows after exactly these marks. If the live app writes them differently, even by one space, it sees something it has never seen and the answers get worse. So both use the same function.",
        ],
        [
          "How do you check before a long training that the data is right?",
          [
            ["Print an example and read what's learned", "print", "read", "look", "example", "see"],
            ["Look at the share that's learned", "share", "learn", "per cent", "0%", "100%"],
            ["Train on a handful first", "handful", "few", "small", "ten", "overfit*"],
          ],
          "I print a few examples with the learned tokens in brackets and read them. I look at the share that's learned: 0% or 100% means a bug. Then I train on ten chats first. The model should know those by heart within minutes.",
        ],
      ],
    }),
  ),
  /* ------------------------------------------------------------------ serving with limited memory */
  ...family(
    {
      id: "full-card",
      role: "llm_engineer",
      difficulty: "hard",
      minutes: 75,
      skills: ["KV cache", "batching", "scheduling", "latency"],
      firms: "bharosa nutbolt dak dum tiffin yatri bijli",
    },
    (f) => ({
      title: `Who Gets a Seat on the ${cap(f.co)} Card?`,
      hook: `Forty ${f.whos} ask at once, and the card's memory holds nine. Fill it well, and let nobody wait for ever.`,
      story: [
        `**${f.co}** ${f.does}, and runs its own language model on one graphics card. In the morning, everyone asks about their ${f.items} at once.`,
        "Each answer keeps notes on the card while it's written, and the notes grow with every word. Today a group starts together, and everyone waits until the longest answer is done. If the notes don't fit, the server crashes.",
        "You write `seats.py`: work out what an answer needs, fill free seats at every step, and never promise more memory than there is.",
      ],
      goals: [
        "The card never runs out of memory.",
        "Short answers don't wait for long ones.",
        "Nobody is overtaken for ever.",
      ],
      must: [
        "`notes_mb(tokens, layers, heads, size, bytes_each=2)` is the memory of the notes in MB (1 MB = 1,000,000 bytes): two for each token, layer and head, with `size` numbers of `bytes_each`.",
        "`room(card_mb, model_mb, keep=0.1)` is what's left for notes: the card without `keep` of it, minus the model. Never below 0.",
        'A request is `{"id", "prompt", "answer"}` in tokens. It **reserves** `prompt + answer` tokens until it\'s done.',
        "`serve(requests, most)` simulates. In each step, first fill: take waiting requests **in order** as long as their reservation fits. Then each running one writes one token. Those that are done leave at the end of the step.",
        "If the next in line doesn't fit, nobody behind it may start. A request that needs more than `most` by itself is `refused` at once.",
        '`serve` returns `{"finished": {id: step}, "refused": [ids], "peak": tokens, "steps": n}`. Steps count from 1, and `peak` is the largest reservation at any time.',
      ],
      theory: [
        h("Why an answer needs memory"),
        p(
          "To write the next word, the model looks back at all words so far. It keeps notes about each, the **KV cache**, and doesn't work them out again. The notes grow with every word.",
        ),
        formula("notes = 2 \\cdot tokens \\cdot layers \\cdot heads \\cdot size \\cdot bytes"),
        h("The bus or the taxi rank"),
        list([
          "**The bus**: all start together, and the seats of those who got off stay empty until the last stop.",
          "**Continuous batching**: as soon as a seat is free, the next person gets in.",
        ]),
        h("Reserve or hope"),
        p(
          "You could start with the prompt's memory and hope that the rest will fit. If not, someone gets thrown out in the middle of a sentence. Reserving the whole answer is safe, and leaves some seats empty.",
        ),
        warn(
          "If you let small requests overtake a large one, the large one may wait for ever. It never sees enough free memory at once.",
        ),
      ],
      client: [
        [
          "How many ask at once",
          "how many, once, morning, peak",
          "Forty between nine and ten. Then five.",
        ],
        [
          "What people mind most",
          "mind, wait, annoy, slow",
          "Waiting without seeing anything. Slow writing is all right.",
        ],
        [
          "Large requests",
          "large, long, big, document",
          "The boss sends whole contracts. Don't let her wait for ever, please.",
        ],
      ],
      data: [
        [
          "data/morning.csv",
          "A morning's requests in order.",
          { prompt: "Tokens in the question.", answer: "Tokens in the answer." },
          [
            ["id", "prompt", "answer"],
            ["a", "20", "5"],
            ["b", "10", "40"],
            ["c", "60", "3"],
          ],
        ],
      ],
      look: [
        "The longest answer in each group of four.",
        "How many short ones wait behind a long one.",
      ],
      ignore: ["How the model chooses its words."],
      traps: [
        "A request with an answer of 1 token starts and leaves in the same step.",
        "A request that never fits must not block the line.",
      ],
      examples: [
        [
          "Two of 5 tokens, room for 5",
          "The second starts when the first is done",
          "The seat is free from the next step on.",
        ],
        [
          "The next in line is too big for now",
          "Nobody behind it starts",
          "It would wait for ever otherwise.",
        ],
      ],
      bad: [
        "Out of memory, everyone's answer is gone",
        "Someone counted only the questions, and not how the notes grow while writing.",
      ],
      play: [
        [
          "Start in groups of four",
          "How long until all are done?",
          [
            ["Group 1", "3 are done, 1 writes on", 0, 1, true],
            ["All 12", "after 118 steps", 0, 1],
          ],
          "Three seats stay empty while the longest writes.",
        ],
        [
          "Fill free seats at once",
          "How long until all are done?",
          [
            ["Seats", "never empty while someone waits", 0, 1],
            ["All 12", "after 61 steps", 0, 1],
          ],
          "The same card, nearly twice as fast.",
        ],
      ],
      needs: [
        ["The people who ask", ["user"], "", "Many at once."],
        [
          "A line in order",
          ["memory", "data", "app"],
          "line, queue, order, waiting",
          "First come, first served.",
        ],
        [
          "What an answer will need",
          ["app", "tool"],
          "need, reserve, notes, tokens",
          "The question and the answer.",
        ],
        [
          "The limit of the card",
          ["check"],
          "fit, fits, limit, room, memory",
          "Never promise more.",
        ],
        ["The model on the card", ["model"], "", "One word for everybody in each step."],
      ],
      board: [
        [
          "user:Forty people ask",
          "memory:Line, in order",
          "app:Reserve question + answer",
          "check:Does it fit on the card?",
          "model:Model writes one word for each",
        ],
      ],
      files: {
        "main.py": `
"""A morning on one card. Press Run."""
import csv

from seats import notes_mb, room, serve

REQUESTS = [{"id": r["id"], "prompt": int(r["prompt"]), "answer": int(r["answer"])} for r in csv.DictReader(open("data/morning.csv", encoding="utf-8"))]

if __name__ == "__main__":
    one = notes_mb(1, layers=32, heads=32, size=128)
    free = room(card_mb=24_000, model_mb=14_000)
    print(f"one token needs {one:.3f} MB, {free:.0f} MB are free, so {int(free / one) if one else 0} tokens fit")
    print(serve(REQUESTS, most=100))
`,
        "seats.py": `
"""Fills one card with many answers."""


def notes_mb(tokens, layers, heads, size, bytes_each=2):
    # Your turn: two notes for each token, layer and head.
    return 0.0


def room(card_mb, model_mb, keep=0.1):
    return card_mb - model_mb


def serve(requests, most):
    step, finished = 0, {}
    for request in requests:
        step += request["answer"]
        finished[request["id"]] = step
    return {"finished": finished, "refused": [], "peak": 0, "steps": step}
`,
        "data/morning.csv": `
id,prompt,answer
a,20,5
b,10,40
c,60,3
d,8,4
e,300,20
f,12,6
g,30,2
`,
      },
      solution: {
        "seats.py": `
"""Fills one card with many answers."""


def notes_mb(tokens, layers, heads, size, bytes_each=2):
    return 2 * tokens * layers * heads * size * bytes_each / 1_000_000


def room(card_mb, model_mb, keep=0.1):
    return max(0.0, card_mb * (1 - keep) - model_mb)


def serve(requests, most):
    need = lambda request: request["prompt"] + request["answer"]
    refused = [request["id"] for request in requests if need(request) > most]
    waiting = [request for request in requests if need(request) <= most]
    running, finished = [], {}
    step = used = peak = 0
    while waiting or running:
        step += 1
        while waiting and used + need(waiting[0]) <= most:
            request = waiting.pop(0)
            used += need(request)
            running.append([request, request["answer"]])
        peak = max(peak, used)
        for entry in running:
            entry[1] -= 1
        for request, left in running:
            if left <= 0:
                finished[request["id"]] = step
                used -= need(request)
        running = [entry for entry in running if entry[1] > 0]
    return {"finished": finished, "refused": refused, "peak": peak, "steps": step}
`,
      },
      visible: [
        [
          "What the notes need",
          `
from seats import notes_mb, room
expect_close(notes_mb(1000, layers=32, heads=32, size=128), 524.288)
expect_close(room(24000, 14000), 7600)
expect_equal(room(10, 14000), 0.0)
`,
        ],
        [
          "A free seat is filled in the next step",
          `
from seats import serve
r = lambda id, prompt, answer: {"id": id, "prompt": prompt, "answer": answer}
got = serve([r("a", 2, 3), r("b", 1, 1), r("c", 3, 2)], most=7)
expect_equal(got, {"finished": {"b": 1, "a": 3, "c": 5}, "refused": [], "peak": 7, "steps": 5})
`,
        ],
        [
          "What never fits is refused, and blocks nobody",
          `
from seats import serve
r = lambda id, prompt, answer: {"id": id, "prompt": prompt, "answer": answer}
got = serve([r("big", 90, 20), r("a", 1, 1)], most=100)
expect_equal((got["refused"], got["finished"]), (["big"], {"a": 1}))
`,
        ],
      ],
      hidden: [
        [
          "Nobody overtakes the next in line",
          `
from seats import serve
r = lambda id, prompt, answer: {"id": id, "prompt": prompt, "answer": answer}
got = serve([r("a", 5, 5), r("large", 8, 2), r("tiny", 1, 1)], most=12)
expect_equal(got["finished"], {"a": 5, "large": 7, "tiny": 6})
`,
        ],
        [
          "Many run side by side",
          `
from seats import serve
rows = [{"id": i, "prompt": 1, "answer": 4} for i in range(6)]
got = serve(rows, most=15)
expect_equal((got["steps"], got["peak"], got["finished"][0], got["finished"][5]), (8, 15, 4, 8))
`,
        ],
        [
          "The reservation never goes above the limit",
          `
from seats import serve
import random
rnd = random.Random(4)
rows = [{"id": i, "prompt": rnd.randint(1, 30), "answer": rnd.randint(1, 20)} for i in range(60)]
got = serve(rows, most=60)
check(got["peak"] <= 60, "never more than the card holds", 60, got["peak"])
expect_equal(len(got["finished"]), 60)
check(got["steps"] < sum(r["answer"] for r in rows) / 1.5, "several at once")
`,
        ],
        [
          "Nothing to do",
          `
from seats import serve
expect_equal(serve([], 10), {"finished": {}, "refused": [], "peak": 0, "steps": 0})
`,
        ],
        [
          "Smaller numbers need less",
          `
from seats import notes_mb
expect_close(notes_mb(10, 2, 2, 8, bytes_each=1) * 4, notes_mb(10, 2, 2, 8, bytes_each=4))
`,
        ],
      ],
      hints: [
        "Write each step as four lines: fill, note the peak, write one token each, let the finished leave.",
        "Keep `used` as one number. Add when someone starts, take away when they're done.",
        "Fill with `while waiting and used + need(waiting[0]) <= most`. Only ever look at the first, so nobody overtakes.",
      ],
      mistakes: [
        "Counting only the question's tokens.",
        "Freeing the seat in the same step before the peak is noted.",
        "Letting small ones overtake for ever.",
      ],
      ask: [
        ["order, overtake, fits", "Only look at the first in line. If it doesn't fit, wait."],
        [
          "reserve, need, tokens",
          "Reserve the question plus the whole answer, from the start to the end.",
        ],
      ],
      plan: [
        "Work out the memory for one token.",
        "Refuse what never fits.",
        "Fill, write, leave, step by step.",
        "Note when each finished, and the peak.",
      ],
      changes: [
        {
          title: "Fill free seats",
          within: "serve",
          replaces: [
            "step, finished = 0, {}",
            "for request in requests:",
            'step += request["answer"]',
            'finished[request["id"]] = step',
            'return {"finished": finished, "refused": [], "peak": 0, "steps": step}',
          ],
          code: `
    waiting, running, finished = list(requests), [], {}
    step = used = peak = 0
    while waiting or running:
        step += 1
        for request in list(waiting):
            if used + request["prompt"] <= most:
                waiting.remove(request)
                used += request["prompt"]
                running.append([request, request["answer"]])
        peak = max(peak, used)
        for entry in running:
            entry[1] -= 1
            if entry[1] == 0:
                finished[entry[0]["id"]] = step
                used -= entry[0]["prompt"]
        running = [entry for entry in running if entry[1] > 0]
    return {"finished": finished, "refused": [], "peak": peak, "steps": step}
`,
          note: "Starts everyone who fits, writes one token each, and frees the seats.",
          flaw: "It reserves only the question, so the notes outgrow the card. Small requests overtake large ones for ever, and one that never fits makes it loop without end.",
        },
        {
          title: "Work out the memory",
          within: "notes_mb",
          replaces: ["# Your turn: two notes for each token, layer and head.", "return 0.0"],
          code: `
    return 2 * tokens * layers * heads * size * bytes_each / 1_000_000
`,
          note: "Two sets of notes, in bytes, turned into MB.",
        },
      ],
      defend: [
        [
          "Why don't you let small requests go first? The average wait would be shorter.",
          [
            [
              "A large one might wait for ever",
              "for ever",
              "forever",
              "never",
              "starve*",
              "boss",
              "overtake*",
            ],
            [
              "One could allow it within limits",
              "limit",
              "limits",
              "after",
              "at most",
              "age",
              "priority",
              "some",
            ],
          ],
          "The average would be shorter, and the boss's contract might never start, because there's always another small one. One could allow it within limits: whoever has waited for ten seconds can't be overtaken any more.",
        ],
        [
          "People often get short answers, though 500 tokens were reserved. What would you do?",
          [
            ["Much stays empty", "empty", "waste*", "unused", "half"],
            [
              "Reserve less and handle the overflow",
              "less",
              "guess",
              "typical",
              "estimate",
              "overflow",
              "pause",
              "evict",
            ],
            ["Give memory in small pieces", "pieces", "blocks", "pages", "paged", "as needed"],
          ],
          "Then much of the card stays empty. I'd give out memory in small blocks as the answer grows, and start with a typical length. If it gets tight, the youngest request is paused and starts again later. That needs a rule, so that nobody is paused twice.",
        ],
      ],
    }),
  ),
];
