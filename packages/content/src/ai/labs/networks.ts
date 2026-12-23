import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Neural networks: from one unit to deep stacks. */
export const networkLabs = [
  labModule("neuron", {
    theory: [
      p(
        "Should I go for a run? You weigh a few things: is it raining (that counts a lot against), did I sleep well, is a friend coming. You add them up, and if the total is high enough, you go. An artificial **neuron** does the same.",
      ),
      formula("output = activation( w₁x₁ + w₂x₂ + b )"),
      list([
        "**Weights** say how much each input counts, and in which direction.",
        "The **bias** is how keen it is before hearing anything.",
        "The **activation** bends the result.",
      ]),
      h("Why bend it?"),
      p(
        "Without the bend, a hundred layers would collapse into one: a line of a line is still a line. The bend is what lets a network draw curves.",
      ),
      p(
        "One neuron can only cut the plane with a straight line. It can learn AND and OR, but not **XOR** (“one or the other, but not both”). That needs at least two layers.",
      ),
    ],
    goal: "Set the weights so the neuron fires only when both inputs are on. That's an AND.",
    meaning: [
      [
        "The coloured halves",
        "Where the neuron says yes and where it says no. The border is always straight.",
      ],
      ["Changing the bias", "Slides the border without turning it."],
      ["Changing a weight", "Turns the border, and makes it sharper or softer."],
    ],
    challenge: "Turn your AND into an OR by changing one number only.",
    code: `
def neuron(x1, x2, w1, w2, b):
    return 1 if w1 * x1 + w2 * x2 + b > 0 else 0

for x1 in (0, 1):
    for x2 in (0, 1):
        print(x1, x2, "AND", neuron(x1, x2, 1, 1, -1.5), " OR", neuron(x1, x2, 1, 1, -0.5))
`,
    prompt: "Build NAND (the opposite of AND). Then make XOR out of three neurons.",
    read: {
      ask: "A neuron has weights (4, 0.01) and bias −2. Describe in words what it has learned to look at.",
      points: [
        [
          "It cares almost only about the first input",
          "first input",
          "only the first",
          "x1",
          "input 1",
          "first one",
        ],
        [
          "The second hardly matters",
          "ignore*",
          "hardly",
          "barely",
          "second input",
          "almost nothing",
          "no effect",
        ],
        ["It fires when the first passes about 0.5", "0.5", "half", "above"],
      ],
      model:
        "It looks almost only at the first input and ignores the second, whose weight is nearly 0. It fires once the first input is above about 0.5, since 4 × 0.5 − 2 = 0.",
    },
    quiz: [
      [
        "w = (2, −3), b = 1, inputs (1, 1). What goes into the activation?",
        ["0", "6", "−1", "1"],
        0,
        "2 − 3 + 1 = 0.",
      ],
      [
        "Why can't one neuron learn XOR?",
        [
          "It has too few inputs",
          "No single straight line separates the answers",
          "The bias is missing",
          "It needs more data",
        ],
        1,
        "The two yes-corners sit diagonally opposite each other.",
      ],
    ],
    explain: {
      ask: "What would happen to a 50-layer network if you removed every activation function? Why?",
      points: [
        [
          "It becomes a single straight-line model",
          "one layer",
          "single layer",
          "linear",
          "straight",
          "same as one",
          "collaps*",
        ],
        [
          "Because lines of lines are still lines",
          "line of a line",
          "lines of lines",
          "still a line",
          "still linear",
          "multipl*",
          "combin*",
        ],
      ],
      model:
        "It would be no better than one layer. Each layer without a bend is linear, and a linear step after a linear step is still linear, so all 50 collapse into one straight-line model.",
    },
  }),
  labModule("forward-pass", {
    theory: [
      p(
        "Running a network is called the **forward pass**. Numbers enter on the left, each layer works on them, and an answer comes out on the right. There's no magic: only multiplying, adding and bending.",
      ),
      list([
        "Each line multiplies the number it carries by its weight.",
        "Each circle adds up what arrives, adds its bias and applies the activation.",
        "**ReLU**: if it's negative, make it 0. Otherwise leave it.",
      ]),
      h("The same thing as tables"),
      p(
        "A whole layer is one matrix multiplication. This is why GPUs matter: they do thousands of these small sums at once.",
      ),
      formula("h = relu(W₁x + b₁)        out = W₂h + b₂"),
      h("Check the shapes"),
      p(
        "2 inputs and 3 hidden units: W₁ is 3 by 2. Most errors when building networks are shapes that don't fit, so say them out loud: (3×2) times (2) gives (3).",
      ),
    ],
    goal: "Work out the first hidden number on paper before pressing forward. Were you right?",
    meaning: [
      ["Thick lines", "Large weights: that input counts for a lot."],
      ["Blue and orange lines", "Positive weights push the unit up, negative ones hold it down."],
      ["A hidden unit showing 0", "Its sum was negative, so ReLU switched it off for this input."],
    ],
    challenge: "Find inputs that switch off all three hidden units. What does the output become?",
    code: `
import numpy as np
W1 = np.array([[0.6, -0.4], [0.9, 0.2], [-0.5, 0.8]])
b1 = np.array([0.1, -0.3, 0.2])
W2 = np.array([0.7, -0.9, 1.1]); b2 = -0.2

def forward(x):
    h = np.maximum(0, W1 @ x + b1)
    return h, 1 / (1 + np.exp(-(W2 @ h + b2)))

h, p = forward(np.array([1.0, 0.5]))
print("hidden:", h.round(2), " output:", round(p, 3))
`,
    prompt: "Pass 4 examples at once as a 4×2 array. What must change in the line that uses @?",
    read: {
      ask: "A hidden unit outputs 0 for every example in your training data. What's going on, and why is it a problem?",
      points: [
        [
          "Its sum is always negative, so ReLU always gives 0",
          "negative",
          "relu",
          "below 0",
          "below zero",
          "dead",
        ],
        [
          "It gets no gradient, so it can't recover",
          "gradient",
          "never learn*",
          "can't learn",
          "doesn't learn",
          "stuck",
          "no update",
          "wasted",
          "useless",
        ],
      ],
      model:
        "Its weighted sum is negative for every example, so ReLU always outputs 0: a dead unit. Since the slope is 0 there too, it gets no gradient and can't learn its way out. Leaky ReLU, better starting weights or a lower learning rate help.",
    },
    quiz: [
      [
        "A layer takes 784 inputs and has 128 units. How many weights, without biases?",
        ["912", "100,352", "128", "784"],
        1,
        "784 × 128 = 100,352. Every input connects to every unit.",
      ],
      ["ReLU(−3.2) is…", ["3.2", "−3.2", "0", "1"], 2, "Negative numbers become 0."],
    ],
    explain: {
      ask: "Why are GPUs so good at running neural networks?",
      points: [
        [
          "A layer is thousands of small, separate multiplications",
          "multipl*",
          "matrix",
          "matrices",
          "many small",
          "same operation",
          "simple",
        ],
        [
          "A GPU does many at once",
          "at once",
          "parallel",
          "same time",
          "thousands of cores",
          "together",
        ],
      ],
      model:
        "A layer is one big matrix multiplication: thousands of small sums that don't depend on each other. A GPU has thousands of simple cores that can do them all at the same time.",
    },
  }),
  labModule("backprop", {
    theory: [
      p(
        "The network guessed 0.6 and the answer was 1. Which of its million weights is to blame, and by how much? **Backpropagation** works that out by walking backwards from the mistake.",
      ),
      h("The one idea: the chain rule"),
      p(
        "If turning a tap twice as far doubles the water, and doubling the water makes the plant grow three times as fast, then turning the tap makes it grow six times as fast. Effects along a chain **multiply**.",
      ),
      formula("∂loss/∂w = ∂loss/∂out × ∂out/∂h × ∂h/∂w"),
      list([
        "Go forward and remember every number.",
        "Start at the loss, where the blame is 1.",
        "At each step back, multiply by that step's own slope.",
        "When you reach a weight, you have its gradient.",
      ]),
      p(
        "It's fast because each step reuses the blame from the step after it. The whole backward pass costs only about twice a forward pass, whether there are ten weights or ten billion.",
      ),
      tip(
        "Always check a hand-written gradient against a small nudge: (loss(w + h) − loss(w − h)) / 2h.",
      ),
    ],
    goal: "Before each step back, guess the sign: should this weight go up or down?",
    meaning: [
      ["Grey arrows, going right", "The forward pass: values being worked out."],
      ["Orange arrows, going left", "The blame, being passed back and multiplied at each link."],
      ["Orange numbers under the boxes", "How much the loss changes if that value rises a little."],
    ],
    challenge:
      "Set the answer to 0 and train 30 rounds. Which weight moved most, and in which direction?",
    code: `
import numpy as np
sig = lambda z: 1 / (1 + np.exp(-z))
x, y = 1.5, 1.0
w1, w2 = 0.4, 0.6

def loss(w1, w2):
    p = sig(w2 * np.tanh(w1 * x))
    return -(y * np.log(p) + (1 - y) * np.log(1 - p))

h_ = np.tanh(w1 * x); p = sig(w2 * h_)      # forward
dz = p - y                                  # backward
dw2 = dz * h_
dw1 = dz * w2 * (1 - h_ ** 2) * x

e = 1e-6                                     # check with a nudge
print("w1:", round(dw1, 6), "check", round((loss(w1 + e, w2) - loss(w1 - e, w2)) / (2 * e), 6))
print("w2:", round(dw2, 6), "check", round((loss(w1, w2 + e) - loss(w1, w2 - e)) / (2 * e), 6))
`,
    prompt: "Break dw1 on purpose by leaving out `* x`. Does the check notice?",
    read: {
      ask: "The gradient check says 0.0312 and your backprop says 0.0208 for every weight in layer 1, but layer 2 matches perfectly. Where do you look?",
      points: [
        [
          "In the step between layer 2 and layer 1",
          "between",
          "layer 1",
          "first layer",
          "passing back",
          "passed back",
          "from layer 2",
          "after layer 2",
        ],
        [
          "A missing or wrong factor, such as the activation's slope or the input",
          "activation",
          "derivative",
          "slope",
          "missing",
          "factor",
          "forgot",
          "tanh",
          "multipl*",
          "input",
        ],
      ],
      model:
        "Layer 2 is right, so the blame is correct up to there. The bug is in how it's passed from layer 2 back to layer 1: probably a missing or wrong factor, such as the activation's own slope.",
    },
    quiz: [
      [
        "Why does backprop go backwards rather than forwards?",
        [
          "It's a tradition",
          "Each step reuses the blame worked out just after it",
          "The loss is on the left",
          "Weights are stored backwards",
        ],
        1,
        "Starting from the single loss, every gradient comes from one pass.",
      ],
      [
        "A unit's input was 0. What gradient does the weight on that input get?",
        ["A large one", "0", "1", "−1"],
        1,
        "The weight's gradient is the blame times its input, and the input was 0.",
      ],
    ],
    explain: {
      ask: "Explain backpropagation using a relay race that was lost.",
      points: [
        [
          "Start at the finish and go back runner by runner",
          "last runner",
          "finish",
          "backwards",
          "back",
          "end",
        ],
        [
          "Each runner's share depends on how they affected the next",
          "next runner",
          "passed on",
          "handed",
          "each runner",
          "affect*",
          "delay*",
          "late",
        ],
        [
          "Then each one improves according to their share",
          "improve*",
          "practise",
          "adjust*",
          "fix",
          "train",
          "change",
          "share",
        ],
      ],
      model:
        "Start at the finish line: we lost by 4 seconds. The last runner lost some of that alone and the rest because the baton came late, so we pass that part back to the runner before, and so on. Each runner then practises according to their own share of the loss.",
    },
  }),
  labModule("vanishing-gradient", {
    theory: [
      p(
        "Play a whispering game down a line of 20 people. If each one passes on a quarter of the loudness, the first person hears nothing. In a deep network the **blame** travels like that, from the last layer to the first.",
      ),
      p(
        "At each layer it's multiplied by that layer's slope. The sigmoid's slope is **at most 0.25**. Ten layers: 0.25¹⁰, about one millionth. The early layers get no message, so they never learn.",
      ),
      p(
        "The opposite also happens. If each layer multiplies by 1.5, thirty layers give nearly 200,000: the gradient **explodes** and the loss becomes nan.",
      ),
      h("What fixed it"),
      list([
        "**ReLU:** its slope is exactly 1 when it's on.",
        "**Good starting weights** (He, Xavier), so numbers keep their size.",
        "**Normalisation** between layers.",
        "**Skip connections:** a straight road from late layers to early ones. This is what made 100-layer networks possible.",
        "**Clipping:** cap the gradient's size to stop explosions.",
      ]),
    ],
    goal: "Use sigmoid and add layers until the first layer gets less than a thousandth of the blame.",
    meaning: [
      ["The bars", "How much blame reaches each layer. Each step down is ten times less."],
      ["Orange bars", "Too small to learn from, or dangerously large."],
      ["Skip links keep it level", "The blame has a road that isn't multiplied by anything small."],
    ],
    challenge: "With ReLU and 30 layers, find the range of weights that keeps every bar green.",
    code: `
import numpy as np
rng = np.random.default_rng(0)

def first_layer_share(slope, layers=20, n=64):
    grad = rng.normal(size=n)
    start = np.linalg.norm(grad)
    for _ in range(layers):
        W = rng.normal(0, 1 / np.sqrt(n), (n, n))
        grad = W.T @ (grad * slope)
    return np.linalg.norm(grad) / start

print("sigmoid, slope 0.25:", f"{first_layer_share(0.25):.1e}")
print("slope 1.0          :", f"{first_layer_share(1.0):.2f}")
`,
    prompt:
      "Add a skip connection: grad = grad + W.T @ (grad * slope). What changes at slope 0.25?",
    read: {
      ask: "After an hour of training, the last layers' weights changed by 30% and the first layers' by 0.001%. Name the problem and two things to try.",
      points: [
        [
          "Vanishing gradients",
          "vanish*",
          "gradient* too small",
          "gradient* disappear*",
          "no gradient",
          "tiny gradient*",
        ],
        [
          "ReLU, skip links, normalisation or better initial weights",
          "relu",
          "skip",
          "residual",
          "normali*",
          "batch norm",
          "layer norm",
          "initiali*",
          "he init*",
          "xavier",
          "starting weight*",
        ],
      ],
      model:
        "The gradients are vanishing: almost none of the blame reaches the first layers. I'd replace sigmoid with ReLU and add skip connections or normalisation, and check how the weights are initialised.",
    },
    quiz: [
      [
        "What is the largest slope of the sigmoid?",
        ["1", "0.5", "0.25", "It has no limit"],
        2,
        "It's 0.25, at an input of 0, and much smaller elsewhere.",
      ],
      [
        "Loss suddenly becomes nan in a deep recurrent network. What do you try first?",
        ["Add layers", "Clip the gradients", "Remove the bias", "Use sigmoid"],
        1,
        "A sudden nan usually means exploding gradients, and clipping caps their size.",
      ],
    ],
    explain: {
      ask: "Why does adding the input back to a layer's output (a skip connection) help so much?",
      points: [
        [
          "The gradient gets a direct path that isn't shrunk",
          "direct",
          "path",
          "road",
          "straight",
          "shortcut",
          "not multiplied",
          "flows",
          "without shrinking",
        ],
        [
          "A layer can do nothing if it isn't useful",
          "do nothing",
          "identity",
          "unchanged",
          "not useful",
          "original",
          "small change",
          "keeps the input",
        ],
      ],
      model:
        "Adding the input means the blame can flow straight back along the skip without being multiplied by a small slope, so early layers still learn. A layer that has nothing useful to add can also just leave the input unchanged.",
    },
  }),
  labModule("dropout", {
    theory: [
      p(
        "In a project group, one brilliant student often does everything. If they're ill on the day, the group fails. A wise teacher sends random people home each day, so everyone has to learn.",
      ),
      p(
        "**Dropout** does this to a network. At every training step, each hidden unit is switched off with some chance, such as 0.2 or 0.5. No unit can rely on a particular neighbour, so each must be useful by itself.",
      ),
      h("When the model is used"),
      p(
        "Nothing is dropped. Everyone comes to the exam. To keep the totals the same, the units that stay on during training are scaled up by 1 / (1 − rate).",
      ),
      warn(
        "Forgetting to switch modes is a classic bug: `model.train()` before training, `model.eval()` before testing. Otherwise the same input gives a different answer each time.",
      ),
      tip(
        "Training loss looks **worse** with dropout, because the network trains with a handicap. Judge it by validation loss.",
      ),
    ],
    goal: "Step through several batches. Does any unit stay off all the time?",
    meaning: [
      [
        "Dashed circles with a cross",
        "Units sitting out this batch: they give 0 and don't learn this time.",
      ],
      ["Fading lines", "Their connections carry nothing."],
      [
        "“Kept units scaled by”",
        "Makes up for the missing ones, so later layers see totals of the usual size.",
      ],
    ],
    challenge: "Which rate leaves only about 3 units working? What would training be like?",
    code: `
import numpy as np
rng = np.random.default_rng(0)

def dropout(x, rate, training):
    if not training:
        return x
    keep = rng.random(x.shape) >= rate
    return x * keep / (1 - rate)

x = np.ones(10_000)
print("training, average:", dropout(x, 0.4, True).mean().round(3))
print("in use,   average:", dropout(x, 0.4, False).mean())
print(dropout(np.ones(8), 0.4, True).round(2))
`,
    prompt:
      "Remove the division by (1 − rate). What does the next layer see in training, and in use?",
    read: {
      ask: "In production, your model gives 0.71, 0.58 and 0.66 for the very same photo. What did somebody forget?",
      points: [
        [
          "To switch to evaluation mode",
          "eval",
          "evaluation mode",
          "inference mode",
          "training mode",
          "train mode",
        ],
        [
          "Dropout is still switching units off at random",
          "dropout",
          "random*",
          "switch* off",
          "still on",
        ],
      ],
      model:
        "They forgot model.eval(). The model is still in training mode, so dropout switches off different units on every call and the answer changes.",
    },
    quiz: [
      [
        "What does dropout mainly fight?",
        ["Slow training", "Overfitting", "Exploding gradients", "Missing data"],
        1,
        "It stops units from leaning on each other to memorise examples.",
      ],
      [
        "With a rate of 0.5, kept units are multiplied by…",
        ["0.5", "1", "2", "1.5"],
        2,
        "1 / (1 − 0.5) = 2.",
      ],
    ],
    explain: {
      ask: "Training loss is higher than validation loss, and a friend thinks that's impossible. How can dropout explain it?",
      points: [
        [
          "Dropout is on in training, so the network is handicapped",
          "handicap*",
          "switched off",
          "missing",
          "half",
          "fewer units",
          "on during training",
          "weaker",
          "harder",
        ],
        [
          "In validation, all units work",
          "all units",
          "full network",
          "whole network",
          "off during validation",
          "nothing dropped",
          "everything",
          "turned off",
        ],
      ],
      model:
        "During training, some units are switched off, so the network works with a handicap and scores worse. During validation, dropout is off and the whole network works, so it can score better.",
    },
  }),
  labModule("batch-norm", {
    theory: [
      p(
        "Every layer learns from the numbers the layer before it sends. While training, those numbers keep changing: their average drifts and their spread grows. It's like learning to catch from someone who keeps changing how hard they throw.",
      ),
      p(
        "**Batch normalisation** fixes the throw. For each unit, take this batch's values, subtract their average and divide by their spread. Then let the layer stretch (γ) and shift (β) them if it wants to.",
      ),
      formula("x̂ = (x − mean) / √(variance + ε)        out = γ·x̂ + β"),
      list([
        "Allows higher learning rates and faster training.",
        "Less sensitive to starting weights.",
        "Adds a little noise, which also helps against overfitting.",
      ]),
      warn(
        "When the model is used there may be no batch, only one photo. So running averages collected during training are used. With batches of 1 or 2, batch norm works badly.",
      ),
      p(
        "**Layer normalisation** does the same across one example's features instead of across the batch. It doesn't care about batch size, so transformers use it.",
      ),
    ],
    goal: "Start with a far-off average and a wide spread. Step through and watch where the dots end up.",
    meaning: [
      ["The green band", "Between −1 and 1, where the next layer learns comfortably."],
      ["The orange line", "The batch's average."],
      [
        "The last step",
        "γ and β give the layer its freedom back. Without them, every unit would be forced into the same shape.",
      ],
    ],
    challenge: "Choose γ and β so that the last step undoes everything. What do they equal?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
x = rng.normal(5, 3, size=(64, 4))          # 64 examples, 4 units

batch = (x - x.mean(axis=0)) / (x.std(axis=0) + 1e-5)
layer = (x - x.mean(axis=1, keepdims=True)) / (x.std(axis=1, keepdims=True) + 1e-5)

print("batch norm: each unit's mean   ", batch.mean(axis=0).round(3))
print("layer norm: first 3 rows' means", layer.mean(axis=1)[:3].round(3))
`,
    prompt: "Give batch norm a batch of one example. What comes out, and why is that useless?",
    read: {
      ask: "Your model scores 94% with batches of 64 but only 71% when you test one image at a time, still in training mode. Explain.",
      points: [
        [
          "With one image, the batch's own average is that image",
          "one image",
          "single image",
          "itself",
          "average of one",
          "batch of 1",
          "batch of one",
          "own mean",
          "no batch",
        ],
        [
          "Use evaluation mode so the stored averages are used",
          "eval",
          "running average*",
          "stored",
          "running mean",
          "evaluation mode",
          "saved",
        ],
      ],
      model:
        "In training mode, batch norm uses the current batch's average and spread. With one image, those come from that image alone, so its information is wiped out. Switch to evaluation mode so the stored running averages are used.",
    },
    quiz: [
      [
        "Which normalisation do transformers usually use?",
        ["Batch norm", "Layer norm", "None", "Min-max scaling"],
        1,
        "It works on each example alone, whatever the batch size or sentence length.",
      ],
      [
        "What are γ and β?",
        [
          "Fixed constants",
          "Numbers the layer learns",
          "The batch's mean and spread",
          "Learning rates",
        ],
        1,
        "They let the layer choose the range that suits it.",
      ],
    ],
    explain: {
      ask: "Why add γ and β after all that work to normalise? Doesn't that undo it?",
      points: [
        [
          "It can undo it, if that's what helps",
          "can undo",
          "undo",
          "if it helps",
          "choice",
          "choose",
          "freedom",
          "flexib*",
          "best",
        ],
        [
          "Now the range is learned directly by two numbers instead of drifting",
          "learned",
          "learn*",
          "two numbers",
          "directly",
          "control*",
          "stable",
          "not drift*",
          "doesn't depend",
        ],
      ],
      model:
        "It can undo it, and that's the point: the network isn't forced into a range that doesn't suit it. The difference is that the range is now set by two learned numbers, instead of drifting with everything the earlier layers do.",
    },
  }),
];
