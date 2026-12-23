import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Classic machine learning: still the right tool for most tables. */
export const classicLabs = [
  labModule("logistic", {
    theory: [
      p(
        "Will this customer leave: yes or no? A straight line can output 7 or −3, which makes no sense as an answer. We need a number between 0 and 1: a **chance**.",
      ),
      p(
        "**Logistic regression** starts with the same weighted sum as a line, then bends it with the **sigmoid**, an S-shaped curve that turns any number into something between 0 and 1.",
      ),
      formula("z = w·x + b        p = 1 / (1 + e^(−z))"),
      list([
        "z = 0 gives exactly 0.5: the model can't decide.",
        "z = 3 gives about 0.95, z = −3 about 0.05.",
        "|w| sets how steep the S is: how quickly it becomes sure.",
      ]),
      h("How it's scored"),
      p(
        "With **log loss**. If the answer is yes and you said 0.9, the cost is small. If you said 0.01, the cost is enormous. Being confidently wrong is punished far more than being unsure.",
      ),
      formula("loss = −log(p) if the answer is yes,  −log(1 − p) if it's no"),
    ],
    goal: "Place the boundary by hand so the two groups are separated, then make the model more and less sure of itself.",
    meaning: [
      [
        "The straight line between the groups",
        "Where p = 0.5. Despite the curve, the boundary is a straight line.",
      ],
      ["Colours that fade near the line", "The model is unsure there, and says so."],
      [
        "A very sharp change of colour",
        "Large weights: the model claims to be certain, even close to the line.",
      ],
    ],
    challenge: "Keep the boundary where it is, but lower the loss. What did you have to change?",
    code: `
import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def log_loss(y, p):
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

for z in (-3, -1, 0, 1, 3):
    print(z, "->", round(sigmoid(z), 3))
print("sure and right:", round(log_loss(np.array([1]), np.array([0.99])), 3))
print("sure and wrong:", round(log_loss(np.array([1]), np.array([0.01])), 3))
`,
    prompt:
      "What does the loss become if the model says exactly 0 and the answer is 1? Why do libraries never let p be exactly 0?",
    read: {
      ask: "A model for loan repayment has a weight of +0.8 on “years in current job” and −1.5 on “missed payments last year”. Say in plain words what each weight tells you.",
      points: [
        [
          "More years in the job raises the chance of repaying",
          "pushes the chance up",
          "chance up",
          "chance of repaying up",
          "year up",
          "more years",
          "longer",
          "raise*",
          "increase*",
          "more likely",
          "higher chance",
          "positive",
        ],
        [
          "Each missed payment lowers it, and more strongly",
          "missed payment*",
          "lower*",
          "less likely",
          "reduce*",
          "decrease*",
          "negative",
          "stronger",
          "bigger effect",
        ],
      ],
      model:
        "Each extra year in the job pushes the chance of repaying up. Each missed payment pushes it down, and more strongly, since 1.5 is larger than 0.8 (assuming the features were scaled the same way).",
    },
    quiz: [
      ["z = 0. What is p?", ["0", "1", "0.5", "It depends on w"], 2, "1 / (1 + 1) = 0.5."],
      [
        "The answer is “no” and the model said p = 0.99. The loss is…",
        ["close to 0", "0.99", "large", "negative"],
        2,
        "−log(1 − 0.99) = −log(0.01), about 4.6. Confident and wrong is expensive.",
      ],
    ],
    explain: {
      ask: "Logistic regression draws a straight boundary. Name a situation where that fails, and one way to fix it.",
      points: [
        [
          "A curved or circular boundary",
          "circle",
          "curve*",
          "ring",
          "middle",
          "not straight",
          "surround*",
          "inside",
          "xor",
          "u shape",
          "both low and high",
        ],
        [
          "Add new features, or use another model",
          "square*",
          "new feature*",
          "add feature*",
          "x²",
          "polynomial",
          "tree*",
          "neural",
          "kernel",
          "another model",
          "forest",
        ],
      ],
      model:
        "If risky customers are both the very young and the very old, no single straight line separates them. I could add age squared as a feature, which lets the boundary curve, or use a model such as a tree.",
    },
  }),
  labModule("threshold", {
    theory: [
      p(
        "A model says a payment has a 0.63 chance of being fraud. Do you block it? The model gives a chance. **You** choose the line above which you act. That line is the **threshold**, and moving it changes who gets caught and who gets bothered.",
      ),
      list([
        "**Precision:** of those I flagged, how many were right?",
        "**Recall:** of those I should have caught, how many did I catch?",
      ]),
      formula(
        "precision = TP / (TP + FP)        recall = TP / (TP + FN)",
        "TP: caught correctly. FP: false alarm. FN: missed.",
      ),
      p(
        "Lower the threshold and you catch more, but raise more false alarms: recall goes up, precision usually goes down. You can't have both for free. Only a better model gives you more of both.",
      ),
      h("Which one matters?"),
      list([
        "Missing a case is terrible (cancer screening): favour recall.",
        "A false alarm is terrible (blocking an honest person's salary): favour precision.",
      ]),
      warn(
        "With 1 fraud in 1,000, a model that always says “fine” is 99.9% accurate and useless. That's why accuracy alone misleads.",
      ),
    ],
    goal: "Get recall above 90%. Then look at what happened to precision.",
    meaning: [
      [
        "Two overlapping hills",
        "The scores of the two groups. Where they overlap, mistakes can't be avoided.",
      ],
      ["The line you drag", "Everything to its right is flagged."],
      [
        "The four counts",
        "Right catches, false alarms, misses and right passes. Every measure is built from these.",
      ],
    ],
    challenge: "Each miss costs ₹5,000 and each false alarm ₹200. Find the cheapest threshold.",
    code: `
import numpy as np
rng = np.random.default_rng(2)
y = (rng.random(5000) < 0.1).astype(int)
score = np.clip(rng.normal(0.35 + 0.3 * y, 0.15), 0, 1)

for t in (0.3, 0.5, 0.7):
    flag = score >= t
    tp, fp, fn = np.sum(flag & (y == 1)), np.sum(flag & (y == 0)), np.sum(~flag & (y == 1))
    print(f"{t}: precision {tp/(tp+fp):.2f}  recall {tp/(tp+fn):.2f}  cost Rs {5000*fn + 200*fp:,}")
`,
    prompt: "Search every threshold from 0.05 to 0.95 for the lowest cost.",
    read: {
      ask: "A hospital's screening model has precision 0.20 and recall 0.98. A reporter writes: “AI is wrong 80% of the time.” What would you explain?",
      points: [
        [
          "It finds nearly every sick person",
          "98",
          "finds nearly",
          "almost all",
          "nearly all",
          "nearly every",
          "catches",
          "misses few",
          "recall",
        ],
        [
          "Four in five alarms are false, by choice",
          "false alarm*",
          "4 in 5",
          "four in five",
          "80%",
          "healthy",
        ],
        [
          "A second test sorts them out, and a miss is far worse",
          "second test",
          "follow up",
          "follow-up",
          "miss* is worse",
          "missing",
          "worse",
          "check*",
          "screening",
        ],
      ],
      model:
        "It catches 98 of every 100 sick people, which is what screening is for. The price is that 4 in 5 alarms are healthy people, who then get a second test. A false alarm costs a few worried days; a miss could cost a life.",
    },
    quiz: [
      [
        "You flagged 50 emails and 40 were spam. There were 80 spam emails in all. Precision and recall?",
        ["0.8 and 0.5", "0.5 and 0.8", "0.4 and 0.8", "0.8 and 0.625"],
        0,
        "40/50 = 0.8 and 40/80 = 0.5.",
      ],
      [
        "You raise the threshold. What usually happens?",
        ["Recall up, precision down", "Precision up, recall down", "Both go up", "Neither changes"],
        1,
        "You flag fewer, surer cases, and miss more.",
      ],
    ],
    explain: {
      ask: "Your team asks for “the best threshold”. What do you need to know before you can answer?",
      points: [
        [
          "The cost of a miss and of a false alarm",
          "cost*",
          "price",
          "worse",
          "expensive",
          "harm",
          "false alarm*",
          "miss*",
        ],
        [
          "How many flagged cases people can handle, or how common the cases are",
          "how many",
          "capacity",
          "team can",
          "handle",
          "review*",
          "rare",
          "how common",
          "often",
        ],
      ],
      model:
        "There's no best threshold without costs. I need to know what a miss costs, what a false alarm costs, and how many flagged cases the team can review in a day. Then I pick the line with the lowest total cost.",
    },
  }),
  labModule("knn", {
    theory: [
      p(
        "Want to know if you'll like a restaurant? Ask the five people most like you. That's **k-nearest neighbours**: find the k closest examples and let them vote.",
      ),
      p(
        "There's no training at all. The model **is** the data. All the work happens when you ask.",
      ),
      h("Choosing k"),
      list([
        "k = 1 copies the closest point, mistakes and all. The border is jagged: overfitting.",
        "A very large k asks half the town and always gives the most common answer: underfitting.",
        "Try a few odd values and check on held-out data.",
      ]),
      warn(
        "Distance adds up every feature. If salary is in rupees and age in years, salary decides everything. Always scale first.",
      ),
      p(
        "It struggles with many features. In a space with hundreds of directions, everything is roughly equally far from everything else, so “nearest” loses its meaning. This is the **curse of dimensionality**.",
      ),
    ],
    goal: "Drag the question mark near the border. Change k and watch the answer flip.",
    meaning: [
      ["The lines to the neighbours", "Who gets a vote this time."],
      ["A jagged border at k = 1", "Every odd point gets its own little island."],
      [
        "A smooth border at large k",
        "Single points no longer matter, and small groups get swallowed.",
      ],
    ],
    challenge: "Find a place where k = 1, k = 5 and k = 15 don't all agree.",
    code: `
import numpy as np

def predict(X, y, q, k):
    distance = np.linalg.norm(X - q, axis=1)
    nearest = np.argsort(distance)[:k]
    return np.bincount(y[nearest]).argmax()

X = np.array([[25, 30000], [27, 32000], [52, 31000], [55, 33000]], dtype=float)
y = np.array([0, 0, 1, 1])                      # by age group
q = np.array([26, 32900.0])

print("raw   :", predict(X, y, q, 1))
mean, sd = X.mean(0), X.std(0)
print("scaled:", predict((X - mean) / sd, y, (q - mean) / sd, 1))
`,
    prompt: "Why did the raw version pick the wrong age group?",
    read: {
      ask: "A k-NN model has 100% accuracy on its training data with k = 1. Your manager is delighted. What do you say?",
      points: [
        [
          "Each training point's nearest neighbour is itself",
          "itself",
          "its own",
          "same point",
          "copies",
          "memori*",
          "finds itself",
        ],
        [
          "It says nothing about new data; test on held-out data",
          "hasn't seen",
          "tells us nothing",
          "tells you nothing",
          "new data",
          "held out",
          "held-out",
          "test set",
          "unseen",
          "says nothing",
          "validation",
        ],
      ],
      model:
        "With k = 1, the nearest neighbour of a training point is itself, so it always gets it right. That's guaranteed and tells us nothing. We have to measure on data the model hasn't seen.",
    },
    quiz: [
      [
        "When does k-NN do most of its work?",
        [
          "While training",
          "When you ask for a prediction",
          "When you choose k",
          "When you scale the data",
        ],
        1,
        "It compares the question with every stored example.",
      ],
      [
        "Why are odd values of k handy with two classes?",
        ["They're faster", "They avoid ties", "They reduce noise", "They need less data"],
        1,
        "An odd number of votes can't split evenly.",
      ],
    ],
    explain: {
      ask: "k-NN works in your notebook with 5,000 rows. What happens with 50 million rows in a live app, and what could you do?",
      points: [
        [
          "Every prediction compares with all rows, so it's slow",
          "slow",
          "every row",
          "all rows",
          "compare*",
          "each time",
          "too long",
          "50 million",
        ],
        [
          "Use an index, fewer examples, or another model",
          "index",
          "approximate",
          "cluster*",
          "vector",
          "tree",
          "faiss",
          "sample",
          "another model",
          "fewer",
        ],
      ],
      model:
        "Each question would be compared with 50 million rows, which is far too slow for a live app. I'd use an approximate nearest-neighbour index, keep only representative examples, or train a model that no longer needs the data.",
    },
  }),
  labModule("tree-split", {
    theory: [
      p(
        "Think of the game “20 questions”. A **decision tree** plays it with your data: it asks one yes-or-no question at a time (“more than 5 support calls?”), and each answer leads to the next question or to a decision.",
      ),
      h("How it picks a question"),
      p(
        "It tries **every feature and every cut point**, and keeps the one that leaves the two sides as pure as possible. Purity is measured with **Gini**: 0 means everyone in the box is the same, 0.5 means a half-and-half mix.",
      ),
      formula("Gini = 1 − (p₁² + p₂²)", "Half and half: 1 − (0.25 + 0.25) = 0.5. All the same: 0."),
      h("Good and bad"),
      list([
        "You can read a tree out loud to a customer. No scaling is needed.",
        "Left alone, it keeps splitting until each box holds one customer. That's memorising.",
        "Change a few rows and you may get a completely different tree.",
      ]),
      tip("Limit the depth, or ask for at least 20 or so examples in each final box."),
    ],
    goal: "Before each split, point at the screen and guess where the next line will go.",
    meaning: [
      [
        "A new line",
        "The best question the tree could find for that box, out of every possible one.",
      ],
      ["Stronger colour in a box", "A purer box: the tree is surer about it."],
      [
        "Tiny slivers late on",
        "Boxes made for one or two odd customers. They won't help with new ones.",
      ],
    ],
    challenge:
      "Step to the point where you'd stop if this were your job. Which split was the last useful one?",
    code: `
import numpy as np

def gini(labels):
    if len(labels) == 0: return 0
    p = np.bincount(labels, minlength=2) / len(labels)
    return 1 - np.sum(p ** 2)

calls  = np.array([1, 2, 2, 3, 6, 7, 8, 9])
left_us = np.array([0, 0, 1, 0, 1, 1, 1, 1])

for cut in (1.5, 2.5, 4.5, 6.5):
    low, high = left_us[calls <= cut], left_us[calls > cut]
    after = (len(low) * gini(low) + len(high) * gini(high)) / len(calls)
    print(f"calls > {cut}?  gain {gini(left_us) - after:.3f}")
`,
    prompt: "Which cut wins? Add a customer with 5 calls who stayed, and see if it still does.",
    read: {
      ask: "Your tree is 100% right on training data and 71% on test data. Its depth is 24. What's going on, and what would you change?",
      points: [
        [
          "It memorised the training customers",
          "memori*",
          "overfit*",
          "single customer*",
          "one customer",
          "noise",
        ],
        [
          "Limit its depth or ask for more examples per box",
          "depth",
          "shallower",
          "limit",
          "prun*",
          "min_samples",
          "minimum",
          "more examples",
          "forest",
          "smaller tree",
        ],
      ],
      model:
        "At depth 24 it has made boxes for single customers, so it memorised the training data. I'd limit the depth to around 4 to 8 or require a minimum number of customers in each box, choosing with validation data. A random forest would help too.",
    },
    quiz: [
      [
        "A box holds 10 customers who all stayed. Its Gini is…",
        ["1", "0.5", "0", "10"],
        2,
        "Everyone is the same, so there's no impurity.",
      ],
      [
        "Do you need to scale features for a decision tree?",
        [
          "Yes, always",
          "No, it only asks above or below",
          "Only for prices",
          "Only with two classes",
        ],
        1,
        "Stretching a feature moves the cut point but not who falls on each side.",
      ],
    ],
    explain: {
      ask: "A bank must explain every refusal to the customer. Why might it choose a small tree over a more accurate black box?",
      points: [
        [
          "You can read the exact reasons",
          "read*",
          "reason*",
          "explain*",
          "why",
          "each step",
          "questions",
          "path",
        ],
        [
          "People can check or challenge the decision",
          "challenge",
          "fair*",
          "check*",
          "trust",
          "law",
          "regulat*",
          "complain*",
          "appeal",
          "correct",
        ],
      ],
      model:
        "With a small tree, the bank can point at the exact questions that led to the refusal. The customer can check the facts and challenge them, and regulators can see that the rules are fair. A little less accuracy may be a price worth paying.",
    },
  }),
  labModule("random-forest", {
    theory: [
      p(
        "One tree is unstable: change a few rows and it changes its mind. But ask 200 trees that each saw slightly different data, and take a vote. Their separate mistakes mostly cancel. That's a **random forest**.",
      ),
      h("Making the trees different"),
      list([
        "**Bagging:** each tree trains on a random sample of rows, drawn with repeats.",
        "**Random features:** at each split a tree may choose only from a random few features, so one strong feature doesn't make every tree the same.",
      ]),
      p(
        "If 200 people who think alike vote, you learn nothing new. The crowd is wise only when its members make **different** mistakes. That's why the randomness helps, although it makes each tree a bit worse.",
      ),
      tip(
        "Each tree skips about a third of the rows. Testing it on those gives a free, honest estimate: the **out-of-bag score**.",
      ),
      warn(
        "More trees never cause overfitting. They only cost time. The gains fade after a few hundred.",
      ),
    ],
    goal: "Watch the border as trees are added. When does it stop changing?",
    meaning: [
      [
        "Colour of the background",
        "How the vote splits. Deep colour means the trees agree; pale means they argue.",
      ],
      ["The blocky border at one tree", "A single tree's straight cuts."],
      ["The vote count", "Not just the winner: 21 of 40 and 39 of 40 are very different answers."],
    ],
    challenge:
      "Move the customer to a place where the first tree was wrong but the forest is right.",
    code: `
import numpy as np
rng = np.random.default_rng(0)

# 101 voters, each right only 60% of the time, all making separate mistakes.
votes = rng.random((20_000, 101)) < 0.60
print("one voter :", round(votes[:, 0].mean(), 3))
print("the crowd :", round((votes.sum(axis=1) > 50).mean(), 3))

# Now they all copy the first voter.
print("copycats  :", round(votes[:, 0].mean(), 3))
`,
    prompt: "How many voters does the crowd need to be right 90% of the time?",
    read: {
      ask: "Your forest says 52 of 100 trees predict “will leave” for Meena and 97 of 100 for Ravi. Both are labelled “will leave”. How should the team treat them differently?",
      points: [
        [
          "Meena is nearly a coin toss",
          "coin",
          "unsure",
          "not sure",
          "uncertain",
          "close",
          "barely",
          "52",
          "almost even",
          "half",
        ],
        [
          "Ravi is a confident prediction, so act there first",
          "ravi first",
          "ravi is",
          "confident",
          "sure",
          "97",
          "priorit*",
          "strong*",
          "act on ravi",
          "call ravi",
        ],
      ],
      model:
        "Ravi's prediction is strong, so he's worth a call or an offer now. Meena is nearly a coin toss, so I'd spend little on her or wait for more information. Treating both labels the same throws away what the vote told us.",
    },
    quiz: [
      [
        "Why limit each split to a few random features?",
        [
          "To save memory",
          "To make the trees less alike",
          "To make each tree more accurate",
          "To avoid scaling",
        ],
        1,
        "Trees that differ make different mistakes, which cancel in the vote.",
      ],
      [
        "You go from 300 trees to 3,000. What do you expect?",
        [
          "Serious overfitting",
          "Much better accuracy",
          "Nearly the same accuracy, ten times slower",
          "It stops working",
        ],
        2,
        "The vote has already settled by then.",
      ],
    ],
    explain: {
      ask: "Why is the average of many bad guesses sometimes better than one good guess? When does this fail?",
      points: [
        [
          "Separate errors cancel out",
          "cancel*",
          "different mistake*",
          "average out",
          "opposite",
          "some high",
          "independent*",
        ],
        [
          "It fails if everyone makes the same mistake",
          "same mistake*",
          "all wrong",
          "copy*",
          "alike",
          "agree",
          "bias*",
          "correlated",
          "same data",
        ],
      ],
      model:
        "If the guesses are wrong in different ways, some too high and some too low, the errors cancel when you average. It fails when everyone makes the same mistake, for example because they all learned from the same faulty data.",
    },
  }),
  labModule("boosting", {
    theory: [
      p(
        "A forest grows many trees side by side. **Boosting** grows them one after another, and each new one studies only the mistakes that are left.",
      ),
      list([
        "Start with the simplest guess: the average.",
        "Work out how wrong it is for every row. These are the **residuals**.",
        "Fit a small tree to the residuals.",
        "Add a fraction of it to the guess. Repeat.",
      ]),
      formula("guess ← guess + rate × (tree fitted to what's left)"),
      p(
        "The **learning rate** says how much to trust each tree. A small rate needs more trees but usually ends up better: many careful corrections beat a few bold ones.",
      ),
      warn(
        "Unlike a forest, boosting **can** overfit if you keep adding trees, because later trees start to fit noise. Stop when the validation error stops improving.",
      ),
      tip(
        "XGBoost and LightGBM are fast, polished versions of this idea. For ordinary tables of data they're still very hard to beat.",
      ),
    ],
    goal: "Compare a learning rate of 1.0 with 0.1. Which reaches a smooth curve, and which gets there first?",
    meaning: [
      ["Thin vertical lines", "What's still wrong at each point. The next tree sees only these."],
      ["The dashed line", "Where the latest tree made its single cut."],
      ["The staircase getting finer", "Many simple steps adding up to a curve."],
    ],
    challenge:
      "At a rate of 1.0, step until the curve starts chasing single dots. How many trees was that?",
    code: `
import numpy as np
x = np.arange(8.0)
y = np.array([3, 3, 4, 8, 9, 9, 5, 4], dtype=float)

guess = np.full(8, y.mean())
for round_ in range(1, 6):
    miss = y - guess
    best = min(range(1, 8), key=lambda c: miss[:c].var() * c + miss[c:].var() * (8 - c))
    tree = np.where(np.arange(8) < best, miss[:best].mean(), miss[best:].mean())
    guess = guess + 0.5 * tree
    print(f"tree {round_}: cut at {best}, error {np.mean((y - guess) ** 2):.3f}")
`,
    prompt: "Print the miss before and after the first tree. Which points improved most?",
    read: {
      ask: "Training error keeps falling through 2,000 trees. Validation error was lowest at 340 and has crept up since. What do you ship, and how would you automate that decision?",
      points: [
        ["Ship the model with about 340 trees", "340", "earlier", "lowest"],
        [
          "Use early stopping on validation data",
          "early stopping",
          "stop when",
          "stops improving",
          "stop adding",
          "patience",
          "no improvement",
        ],
      ],
      model:
        "I'd ship the version with about 340 trees, because after that the new trees only fit noise. To automate it, use early stopping: watch the validation error and stop when it hasn't improved for, say, 50 trees.",
    },
    quiz: [
      [
        "What does each new tree in boosting learn?",
        [
          "The original answers again",
          "What the model so far still gets wrong",
          "A random sample of rows",
          "The test set",
        ],
        1,
        "It's fitted to the residuals.",
      ],
      [
        "You halve the learning rate. What else should you usually change?",
        [
          "Use about twice as many trees",
          "Use half as many trees",
          "Make the trees much deeper",
          "Nothing",
        ],
        0,
        "Each tree corrects less, so you need more of them.",
      ],
    ],
    explain: {
      ask: "Explain the difference between a random forest and boosting using a group of students and one exam paper.",
      points: [
        [
          "Forest: everyone answers alone, then they vote",
          "alone",
          "separately",
          "vote*",
          "same time",
          "independent*",
          "own",
        ],
        [
          "Boosting: each student fixes what the last one got wrong",
          "one after another",
          "previous",
          "last one",
          "fix*",
          "correct*",
          "mistake*",
          "next student",
        ],
      ],
      model:
        "In a forest, every student answers the whole paper alone and they vote on each question. In boosting, the first student answers, the next works only on what the first got wrong, and so on, each correcting the one before.",
    },
  }),
  labModule("svm-margin", {
    theory: [
      p(
        "Many lines can separate two groups. Which is best? Imagine a street between them and make it as wide as you can. The line down the middle is the safest choice, because a new point has the most room before it ends up on the wrong side.",
      ),
      p(
        "Only the points at the kerb matter. They hold the street up, so they're called **support vectors**. Move any other point and nothing changes.",
      ),
      h("When the groups overlap"),
      p(
        "Real data is messy, so we let some points stand in the street, at a price. **C** is that price.",
      ),
      list([
        "Small C: mistakes are cheap, the street is wide, the model is calm.",
        "Large C: mistakes are expensive, the street is thin, the line bends to please odd points.",
      ]),
      h("Curved borders"),
      p(
        "The **kernel trick** compares points as if they'd been lifted into a higher space, where a flat cut looks curved back down here. It does this without ever working out the lifted positions, which keeps it fast.",
      ),
    ],
    goal: "Slide C from one end to the other. Watch which points have rings.",
    meaning: [
      ["Dashed lines", "The kerbs of the street."],
      ["Ringed points", "The support vectors. They alone decide where the line goes."],
      [
        "The one green point near the middle",
        "An odd customer. A high C moves the line for that one point.",
      ],
    ],
    challenge:
      "Find the setting with the fewest ringed points. Is it the one you'd trust with new data?",
    code: `
import numpy as np
from sklearn.svm import SVC

rng = np.random.default_rng(4)
X = np.vstack([rng.normal([2, 5], 0.9, (40, 2)), rng.normal([5, 2], 0.9, (40, 2))])
y = np.array([1] * 40 + [0] * 40)

for C in (0.01, 1, 100):
    m = SVC(kernel="linear", C=C).fit(X, y)
    print(f"C={C:<5} width {2 / np.linalg.norm(m.coef_):.2f}   support vectors {len(m.support_)}")
`,
    prompt: 'Swap kernel="linear" for kernel="rbf". What information do you lose?',
    read: {
      ask: "You delete 70 of your 80 training rows and the SVM's line doesn't move at all. Is that a bug?",
      points: [
        [
          "No: only the support vectors matter",
          "support vector*",
          "only the point*",
          "edge",
          "kerb",
          "closest",
          "nearest",
          "not a bug",
          "margin",
        ],
        [
          "The deleted rows were far from the border",
          "further back",
          "farther back",
          "further from",
          "changed nothing",
          "far",
          "away",
          "not near",
          "didn't matter",
          "inside",
          "behind",
        ],
      ],
      model:
        "It isn't a bug. Only the support vectors, the points at the edge of the street, decide where the line goes. The 70 deleted rows were all further back, so removing them changed nothing.",
    },
    quiz: [
      [
        "A very large C usually gives…",
        [
          "a wide street and more mistakes in training",
          "a thin street that bends to please odd points",
          "no support vectors",
          "a curved line",
        ],
        1,
        "Mistakes cost so much that the line does anything to avoid them.",
      ],
      [
        "What does the kernel trick avoid?",
        [
          "Choosing C",
          "Working out the points' positions in the higher space",
          "Using support vectors",
          "Scaling the features",
        ],
        1,
        "It only needs how similar two points are there.",
      ],
    ],
    explain: {
      ask: "Why is the widest street a sensible goal, rather than any line that gets the training data right?",
      points: [
        [
          "New points can move a little without crossing",
          "new point*",
          "room",
          "space",
          "move",
          "a little",
          "noise",
          "buffer",
          "safe*",
        ],
        [
          "A line that hugs one group will make mistakes there",
          "too close",
          "hug*",
          "close to",
          "edge",
          "mistake*",
          "wrong side",
        ],
      ],
      model:
        "New points won't land exactly on the old ones. A line that hugs one group will put the next slightly different point on the wrong side. The widest street leaves the most room on both sides.",
    },
  }),
  labModule("kmeans", {
    theory: [
      p(
        "You have 5,000 customers and no labels. Are there natural groups? **k-means** finds k groups by repeating two simple moves.",
      ),
      list([
        "Drop k centres anywhere.",
        "**Assign:** every point joins its nearest centre.",
        "**Move:** every centre goes to the average of its points.",
        "Repeat until nothing changes.",
      ]),
      p(
        "Each move can only lower the total distance, so it always settles. But it may settle on a poor answer, depending on where the centres began. That's why libraries run it several times and keep the best.",
      ),
      h("How many groups?"),
      p(
        "More groups always fit better: with one group per point the error is 0. Draw the error against k and look for the **elbow**, where extra groups stop helping much. Then ask whether the groups mean something to the business.",
      ),
      warn(
        "k-means likes round groups of similar size. Long, bent or very uneven groups will be cut in odd places. Scale your features first, too.",
      ),
    ],
    goal: "Step through a run. Which happens first: the colours change, or the centres move?",
    meaning: [
      ["Colours changing", "Points finding a nearer centre."],
      ["Centres jumping", "Each one moves to the middle of its own points."],
      ["Nothing moves any more", "It has settled. That doesn't mean it found the best groups."],
    ],
    challenge: "Find a start that ends with a clearly bad grouping.",
    code: `
import numpy as np
rng = np.random.default_rng(7)
X = np.vstack([rng.normal(c, 0.6, (50, 2)) for c in ([0, 0], [5, 1], [2, 5])])

centres = X[rng.choice(len(X), 3, replace=False)]
for step in range(10):
    distance = np.linalg.norm(X[:, None] - centres[None], axis=2)
    group = distance.argmin(axis=1)
    new = np.array([X[group == k].mean(axis=0) for k in range(3)])
    print(step, "total distance:", round(distance.min(axis=1).sum(), 1))
    if np.allclose(new, centres): break
    centres = new
`,
    prompt: "What happens if one centre ends up with no points at all? Make the code survive it.",
    read: {
      ask: "The error for k = 1, 2, 3, 4, 5 is 900, 420, 150, 138, 131. How many groups would you choose, and what would you check next?",
      points: [
        ["3", "3", "three"],
        [
          "The error barely improves after that",
          "barely",
          "elbow",
          "flat*",
          "little improvement",
          "stops",
          "small improvement",
          "doesn't improve",
          "not much",
        ],
        [
          "Check that the groups make sense",
          "make sense",
          "meaning*",
          "look at",
          "useful",
          "describe",
          "business",
          "different from",
          "understand",
        ],
      ],
      model:
        "Three. The error falls sharply up to k = 3 and barely after, which is the elbow. Then I'd look at typical customers in each group and check that they make sense and that we'd treat them differently.",
    },
    quiz: [
      [
        "What does the “move” step do?",
        [
          "Moves points to centres",
          "Moves each centre to the average of its points",
          "Adds a new centre",
          "Removes far points",
        ],
        1,
        "The mean of the points is the place with the smallest total squared distance.",
      ],
      [
        "Which data suits k-means worst?",
        [
          "Three round groups",
          "Two long, curved bands side by side",
          "Groups of similar size",
          "Scaled features",
        ],
        1,
        "It cuts by straight distance to a centre, so it slices through the bands.",
      ],
    ],
    explain: {
      ask: "There are no right answers in clustering. So how do you decide if your groups are any good?",
      points: [
        [
          "Points in a group are close together, and groups are far apart",
          "close to each other",
          "far from other",
          "close together",
          "tight",
          "far apart",
          "separate*",
          "silhouette",
          "distance",
          "similar",
        ],
        [
          "They stay the same if you run it again",
          "again",
          "stable",
          "same group*",
          "different start*",
          "sample",
        ],
        [
          "They're useful to someone",
          "use them",
          "can use",
          "useful",
          "act*",
          "business",
          "decision*",
          "meaning*",
          "make sense",
          "different offer*",
        ],
      ],
      model:
        "First, are members close to each other and far from other groups? Second, do I get nearly the same groups from another start or another sample? Third, and most important, can someone use them, for example to treat each group differently?",
    },
  }),
  labModule("pca", {
    theory: [
      p(
        "A teapot has three dimensions, but one good photo tells you nearly everything. The trick is choosing the angle. **PCA** finds the best angle for photographing data: the direction in which the points vary the most.",
      ),
      list([
        "Centre the data, so the average is at 0.",
        "Find the direction with the most spread: the **first principal component**.",
        "Find the next best direction at right angles to it. And so on.",
        "Keep the first few and drop the rest.",
      ]),
      formula(
        "Components are the eigenvectors of the covariance matrix; the eigenvalues say how much each one varies.",
      ),
      h("What it's for"),
      list([
        "Drawing data with 50 columns on a flat screen.",
        "Squeezing columns that say nearly the same thing.",
        "Removing small, noisy directions.",
      ]),
      warn(
        "“Varies the most” isn't “matters the most”. The direction that separates sick from healthy could be a quiet one that PCA throws away.",
      ),
    ],
    goal: "Turn the line yourself until the spread along it is as large as you can make it. Then let PCA answer.",
    meaning: [
      [
        "Shadows on the line",
        "Each point, squeezed to a single number. Wide shadows keep more of the story.",
      ],
      [
        "Lines from points to the shadows",
        "What you lose. The direction with the most spread also has the smallest loss.",
      ],
      ["Variance kept", "The share of the total spread that survives."],
    ],
    challenge: "Find the worst possible direction. How is it related to the best one?",
    code: `
import numpy as np
rng = np.random.default_rng(5)
height = rng.normal(165, 9, 300)
weight = 0.9 * height - 90 + rng.normal(0, 5, 300)
X = np.column_stack([height, weight])

centred = X - X.mean(axis=0)
_, size, direction = np.linalg.svd(centred, full_matrices=False)
kept = size ** 2 / np.sum(size ** 2)
print("directions:\\n", direction.round(2))
print("share of the spread:", kept.round(3))
`,
    prompt:
      "Give height in metres instead of centimetres. What happens to the first direction, and what should you have done first?",
    read: {
      ask: "On 40 survey questions, the first component keeps 62% of the variance, the second 21%, the third 3%. What does that suggest, and how many would you keep?",
      points: [
        ["Two components hold most of it (83%)", "2", "two", "83"],
        [
          "Many questions measure the same few things",
          "same thing*",
          "similar",
          "same few",
          "related",
          "correlated",
          "repeat*",
          "overlap*",
          "few things",
        ],
      ],
      model:
        "Two. Together they keep 83% and the third adds only 3%. It suggests the 40 questions mostly measure two underlying things, so many of them are asking the same thing in different words.",
    },
    quiz: [
      [
        "The second component is always…",
        [
          "parallel to the first",
          "at right angles to the first",
          "the least important",
          "the original second column",
        ],
        1,
        "It describes only what the first one missed.",
      ],
      [
        "Why centre the data first?",
        [
          "To make it faster",
          "So direction describes spread, not distance from 0",
          "To remove outliers",
          "To make values positive",
        ],
        1,
        "Otherwise the first direction mostly points at where the data sits.",
      ],
    ],
    explain: {
      ask: "Your fraud model got worse after you used PCA to go from 60 columns to 5, although 95% of the variance was kept. How is that possible?",
      points: [
        [
          "PCA ignores the labels",
          "ignore* the label*",
          "doesn't know",
          "label*",
          "doesn't look",
          "unsupervised",
          "answer",
        ],
        [
          "The fraud signal was in a direction with little variance",
          "small variance",
          "little variance",
          "low variance",
          "dropped",
          "threw away",
          "thrown away",
          "lost",
          "5%",
          "quiet",
          "rare",
        ],
      ],
      model:
        "PCA never looks at the labels, only at spread. Frauds are rare and may differ in a quiet direction that varies little overall. That direction was in the 5% we threw away, and it was the part the model needed.",
    },
  }),
  labModule("backtest", {
    theory: [
      p(
        "To test most models you shuffle the rows and hold some back. With **time** you can't. If March is in training and February in the test, the model has seen the future.",
      ),
      p(
        "Instead, stand at a date, use only what came before, predict what comes next, and check. Then move forward and do it again. This is **backtesting**, or walk-forward validation.",
      ),
      h("Baselines first"),
      list([
        "**Same as last month.** Surprisingly good when nothing much changes.",
        "**Same month last year.** Hard to beat when there are seasons, like Diwali.",
      ]),
      p("If your clever model can't beat “same as last year”, it isn't ready."),
      warn(
        "Leaks hide in features too. “Average sales this year” looks innocent, but in March it contains December.",
      ),
      tip(
        "Leave a gap as long as your real one. If numbers reach you a week late, the test must also pretend they're a week late.",
      ),
    ],
    goal: "Try the three forecasts. Which has the lowest average miss over all six tests, and which is only lucky once?",
    meaning: [
      ["The growing blue area", "Everything the forecast was allowed to know at that moment."],
      ["The orange area", "The next five months, hidden until the prediction was made."],
      [
        "One test much worse than the others",
        "Something changed then. Find out what, rather than averaging it away.",
      ],
    ],
    challenge: "Find the test where “same as last month” does worst. What was the season doing?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
t = np.arange(48)
sales = 100 + 1.2 * t + 25 * np.sin(2 * np.pi * t / 12) + rng.normal(0, 4, 48)

def test(forecast, start=24, ahead=3):
    misses = []
    for now in range(start, 48 - ahead, ahead):
        guess = forecast(sales[:now], ahead)          # only the past goes in
        misses.append(np.mean(np.abs(sales[now:now + ahead] - guess)))
    return np.mean(misses)

print("last month:", round(test(lambda past, n: np.full(n, past[-1])), 1))
print("last year :", round(test(lambda past, n: past[-12:-12 + n]), 1))
`,
    prompt: "Write a third forecast that adds a year of growth to last year's numbers.",
    read: {
      ask: "A teammate shuffled three years of daily sales, tested on a random 20%, and got an error of 2%. In production it was 14%. What went wrong?",
      points: [
        [
          "The test days had neighbours in training, so it had seen the future",
          "future",
          "neighbour*",
          "day before and after",
          "seen",
          "shuffl*",
          "random",
          "peek*",
          "leak*",
          "between",
        ],
        [
          "Split by time instead",
          "by time",
          "in order",
          "walk forward",
          "walk-forward",
          "backtest*",
          "past only",
          "earlier",
          "before",
        ],
      ],
      model:
        "Because the days were shuffled, every test day had the day before and the day after in the training data. The model only had to fill small gaps, which is far easier than predicting. Test by time: train on the past, predict what follows.",
    },
    quiz: [
      [
        "Which split is honest for a sales forecast?",
        [
          "A random 80/20",
          "Train up to June, test on July and August",
          "Train on odd days, test on even days",
          "Train on August, test on June",
        ],
        1,
        "The model may only learn from what came before.",
      ],
      [
        "Your model's error is 8.1 and “same as last year” gives 7.9. What now?",
        [
          "Ship the model",
          "Don't ship; it doesn't beat a free baseline",
          "Remove the baseline",
          "Test on random days",
        ],
        1,
        "A model that loses to doing nothing clever only adds cost and risk.",
      ],
    ],
    explain: {
      ask: "Why run six tests moving through time instead of one test at the end?",
      points: [
        [
          "One period could be lucky or unusual",
          "luck*",
          "unusual",
          "one month",
          "chance",
          "single",
          "festival",
          "special",
        ],
        [
          "Several show if it works in different seasons",
          "different season*",
          "each season",
          "different time*",
          "consistent",
          "over time",
          "changes",
          "always",
        ],
      ],
      model:
        "One period might be unusually easy or odd, like a festival month, so a single score could be luck. Six tests at different times show whether the forecast works in every season and whether it's getting worse.",
    },
  }),
  labModule("matrix-factorization", {
    theory: [
      p(
        "Asha loved two romances and disliked a space film. Will she like another romance? You'd guess yes, because you've noticed a **taste**. Can a computer notice tastes nobody told it about?",
      ),
      p(
        "Put all ratings in a table: people down the side, films along the top. It's mostly empty. **Matrix factorisation** gives each person and each film a few hidden numbers, so that multiplying them gives back the ratings we do know.",
      ),
      formula("rating(person, film) ≈ person's numbers · film's numbers"),
      p(
        "Suppose the numbers turn out to mean “romance” and “science fiction”. Asha is (2.1, 0.3) and a romance is (2.3, 0.1): the dot product is about 4.9 stars. Nobody named those tastes. The training found them because they explain the ratings.",
      ),
      h("The hard part"),
      p(
        "A new person has rated nothing, so there's nothing to learn from. This is the **cold start**. Ask a few questions, show popular films, or use what you know about the film itself.",
      ),
    ],
    goal: "Watch the dashed boxes. When do Asha's guesses start to look like Dev's?",
    meaning: [
      ["Solid boxes", "Real ratings. Training pulls the guess towards these."],
      ["Dashed boxes", "Gaps. Nothing pulls on them: they follow from the hidden numbers."],
      [
        "The average miss",
        "Measured on known ratings only, so it can look great while the gaps are nonsense.",
      ],
    ],
    challenge: "Use one hidden taste. Which person is guessed worst, and why them?",
    code: `
import numpy as np
R = np.array([[5, 4, 0, 1], [4, 0, 1, 1], [0, 1, 5, 4], [1, 0, 4, 5]], dtype=float)
known = R > 0
rng = np.random.default_rng(0)
P, Q = rng.random((4, 2)) + 0.5, rng.random((4, 2)) + 0.5

for step in range(3000):
    miss = (R - P @ Q.T) * known            # gaps count for nothing
    P, Q = P + 0.01 * (miss @ Q - 0.3 * P), Q + 0.01 * (miss.T @ P - 0.3 * Q)

print((P @ Q.T).round(1))
`,
    prompt: "Print P. Can you tell which column became which taste?",
    read: {
      ask: "With 50 hidden tastes the error on known ratings is almost 0, but people say the suggestions are strange. What happened?",
      points: [
        [
          "Too many tastes: it memorised the ratings",
          "memori*",
          "overfit*",
          "too many",
          "fits noise",
          "too flexible",
        ],
        [
          "Check on ratings you held back, and use fewer tastes or more penalty",
          "held back",
          "held out",
          "held-out",
          "hide some",
          "test",
          "validation",
          "fewer",
          "regulari*",
          "penalty",
        ],
      ],
      model:
        "With 50 numbers for each person it can memorise the few ratings they gave, so the known boxes look perfect and the gaps are guesses. Hide some ratings, test on those, and use fewer tastes or a stronger penalty.",
    },
    quiz: [
      [
        "What does training ignore?",
        ["The highest ratings", "The gaps in the table", "The hidden numbers", "New films"],
        1,
        "A gap means “unknown”, not “zero stars”.",
      ],
      [
        "A film nobody has rated yet can't be suggested by this method. That's called…",
        ["overfitting", "the cold start problem", "data drift", "a local minimum"],
        1,
        "There's no row or column to learn its numbers from.",
      ],
    ],
    explain: {
      ask: "If the app only suggests what it already thinks you'll like, what goes wrong over a year?",
      points: [
        [
          "You only see more of the same",
          "same",
          "bubble",
          "narrow*",
          "similar",
          "never see",
          "boring",
        ],
        [
          "It learns only about what it showed",
          "only learn*",
          "never learn*",
          "feedback loop",
          "what it show*",
          "no data",
          "own suggestion*",
          "confirms",
        ],
        [
          "Show some surprises on purpose",
          "explore",
          "random",
          "surprise*",
          "new thing*",
          "variety",
          "mix",
          "sometimes",
        ],
      ],
      model:
        "You see more and more of the same, and the system only collects ratings on what it chose to show, so it confirms its own opinion. A fix is to show a few surprises on purpose and learn from those.",
    },
  }),
];
