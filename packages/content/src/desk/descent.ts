import { cell, formula, h, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { checkLesson, labLesson, meaning, sec, watch } from "./parts.js";

/**
 * Maths for ML, module 8: optimisation and gradient descent, in the full form of a module. Three
 * theory lessons, two in the editor, Task 1 here and Tasks 2 to 4 in `descent.tasks.private.ts`.
 */

export const descentLessons = [
  lesson("ai-mth-8-l1", "Walking downhill: the idea behind all training", 25, [
    sec("question", "How does a model get better by itself?"),
    p(
      "A food app wants to predict how long a delivery takes. It has past orders: 2 km took 14 minutes, 5 km took 26. A model guesses, compares its guess with what happened, and changes its numbers a little. After a few thousand small changes, its guesses are good.",
    ),
    p(
      "Nobody tells it which numbers to use. So how does it know whether to make a number larger or smaller, and by how much? The answer is one short rule, and it's the same rule for a line with two numbers and for a language model with hundreds of billions.",
    ),
    sec("simple", "Fog on a hillside"),
    p(
      "You stand on a hill in thick fog and want to reach the lowest point of the valley. You can't see it. But you can feel with your feet which way the ground goes down. So you take a step that way, feel again, and take another step.",
    ),
    list([
      "The **ground** is the loss: how wrong the model is. Lower is better.",
      "Your **position** is the model's numbers, called weights.",
      "The **slope under your feet** is the gradient.",
      "The **length of your step** is the learning rate.",
    ]),
    p(
      "That's gradient descent. “Gradient” is the slope, “descent” is going down. You never see the whole valley, and you don't need to.",
    ),
    sec("hand", "Three steps with a pencil"),
    p(
      "Take a loss with one weight: `loss(w) = (w − 3)²`. We can see that the lowest point is at w = 3, where the loss is 0. Let's pretend we don't know that, and start at w = 0.",
    ),
    p(
      "The slope of (w − 3)² is `2 × (w − 3)`. At w = 0 it's −6. **Negative** means: the ground falls towards larger w. So to go down, w must grow. That's why the rule has a minus sign:",
    ),
    formula("w ← w − learning rate × slope", "The arrow means: replace the old w with the new one"),
    p("With a learning rate of 0.1:"),
    list(
      [
        "Slope at 0 is −6. New w = 0 − 0.1 × (−6) = **0.6**. The loss falls from 9 to 5.76.",
        "Slope at 0.6 is −4.8. New w = 0.6 + 0.48 = **1.08**. The loss is now 3.69.",
        "Slope at 1.08 is −3.84. New w = 1.08 + 0.384 = **1.464**. The loss is now 2.36.",
      ],
      true,
    ),
    p(
      "Look at the steps: 0.6, then 0.48, then 0.384. They get shorter by themselves, although the learning rate never changed. Near the bottom the ground is flatter, so the slope is smaller, and so is the step.",
    ),
    cell(
      `
w = 0.0
rate = 0.1
for step in range(1, 21):
    slope = 2 * (w - 3)
    w = w - rate * slope
    if step <= 3 or step % 5 == 0:
        print(f"step {step:2}: w = {w:.3f}, loss = {(w - 3) ** 2:.4f}")
`,
      "Run it and compare the first three lines with the numbers above. Then change the start to 10: which way does it walk now?",
    ),
    sec("graph", "See it move"),
    lab(
      "gradient-descent",
      "Press Step a few times with a small learning rate. Then find a rate where the ball jumps to the other side of the valley, and one where it climbs out.",
      "The loss for each value of one weight, and where you are on it.",
    ),
    meaning(
      ["A curve like a bowl", "Every possible weight and how wrong the model is with it."],
      ["The ball", "The weight the model has now."],
      [
        "The straight line touching the ball",
        "The slope there. The steeper it is, the longer the next step.",
      ],
      ["The ball lands on the other side", "The step was longer than the way to the bottom."],
      [
        "Each jump ends higher than the one before",
        "The learning rate is too large. It will never arrive.",
      ],
    ),
    sec("limits", "What it can't do"),
    list([
      "It finds **a** low point, not always the lowest. In a landscape with several valleys, the start decides where you end.",
      "It needs a slope. A loss that is flat, or that jumps, gives no direction. That's why we train with a smooth loss even if we care about accuracy.",
      "It says nothing about whether the loss was the right thing to lower. A model that lowers the wrong loss gets very good at the wrong thing.",
    ]),
    quiz(
      "ai-mth-8-l1-q1",
      "At the current weight the slope is +4 and the learning rate is 0.5. What happens to the weight?",
      ["It grows by 2", "It shrinks by 2", "It shrinks by 4", "It stays the same"],
      1,
      "The rule subtracts rate × slope: 0.5 × 4 = 2. A positive slope means the ground rises to the right, so we go left.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“Explain gradient descent to someone who hates maths.”** Use the fog. Name all four things: ground, position, slope, step.",
      "**“Why the minus sign?”** The gradient points uphill, and we want to go down.",
    ]),
    sec("notes", "Keep this"),
    list([
      "New weight = old weight − learning rate × slope.",
      "Steps get shorter near the bottom because the slope does.",
      "It finds a low point near the start, not necessarily the lowest one.",
    ]),
  ]),
  lesson("ai-mth-8-l2", "The gradient, and fitting a real line", 30, [
    sec("question", "What if there are two weights, or two million?"),
    p(
      "Our delivery model is a line: `minutes = w × km + b`. Now there are two numbers to find: `w`, the minutes for each kilometre, and `b`, the minutes that every order takes, for cooking and finding the door. Which way is down, when you can walk in two directions?",
    ),
    sec("simple", "One slope for each weight"),
    p(
      "Ask two separate questions. If I change only w a little, how does the loss change? If I change only b a little, how does it change? The two answers together are the **gradient**: a list with one slope for each weight.",
    ),
    p(
      "Then change every weight at the same moment, each by its own slope. With two million weights it's a list of two million slopes and the same single line of code. That's the beauty of it.",
    ),
    sec("hand", "One step for a line, by hand"),
    p("Three orders, starting from w = 0 and b = 0:"),
    list([
      "2 km took 14 minutes. The guess is 0, so the error (guess − truth) is −14.",
      "5 km took 26. The error is −26.",
      "1 km took 11. The error is −11.",
    ]),
    p(
      "The loss is the average of the squared errors: (196 + 676 + 121) ÷ 3 = **331**. The slope for w is the average of 2 × error × km. The slope for b is the average of 2 × error:",
    ),
    list([
      "slope for w = 2 × (−14×2 − 26×5 − 11×1) ÷ 3 = 2 × (−169) ÷ 3 = **−112.7**",
      "slope for b = 2 × (−14 − 26 − 11) ÷ 3 = 2 × (−51) ÷ 3 = **−34**",
    ]),
    p(
      "With a learning rate of 0.02: w becomes 0 + 2.25 = 2.25, and b becomes 0 + 0.68 = 0.68. The new guess for 5 km is 11.9 minutes. Still too low, but no longer zero. The loss falls from 331 to about 113, in one step.",
    ),
    cell(
      `
import numpy as np

km = np.array([2.0, 5.0, 1.0])
minutes = np.array([14.0, 26.0, 11.0])
w = b = 0.0
rate = 0.02
for step in range(2001):
    error = w * km + b - minutes
    if step in (0, 1, 10, 100, 500, 2000):
        print(f"step {step:4}: w {w:5.2f}  b {b:5.2f}  loss {np.mean(error ** 2):8.3f}")
    w, b = w - rate * 2 * np.mean(error * km), b - rate * 2 * np.mean(error)
`,
      "Run it. Which of the two numbers settles first? Then change the rate to 0.1 and watch the loss.",
    ),
    p(
      "Read the result in words: about 3.8 minutes for each kilometre, and about 7 minutes that every order takes before the wheels turn. The model found that by itself, from three orders.",
    ),
    sec("graph", "A landscape with two directions"),
    lab(
      "descent-3d",
      "Start in three different corners. Do all paths end in the same place? Why does the path bend?",
      "Two weights on the floor, the loss as height.",
    ),
    meaning(
      ["The two directions on the floor", "The two weights, here w and b."],
      ["The height or colour", "How wrong the line is with those two numbers."],
      [
        "A long, narrow valley",
        "One weight changes the loss much more than the other. Steps zigzag across it.",
      ],
      [
        "The path falls quickly, then creeps",
        "First it reaches the valley floor, then it follows it to the lowest point. The second part takes most of the time.",
      ],
    ),
    sec("maths", "The university version"),
    p(
      "Write n for the number of orders, xᵢ and yᵢ for the distance and the time of order i, and ŷᵢ = w·xᵢ + b for the guess. The mean squared error is:",
    ),
    formula("L(w, b) = (1/n) Σ (w·xᵢ + b − yᵢ)²"),
    p(
      "Take the derivative for w while b stands still. The outside gives 2 × error, and the inside, by the chain rule, gives xᵢ. For b the inside gives 1:",
    ),
    formula("∂L/∂w = (2/n) Σ (ŷᵢ − yᵢ)·xᵢ        ∂L/∂b = (2/n) Σ (ŷᵢ − yᵢ)"),
    p("With many inputs, put them into a matrix X with one row for each order, and it's one line:"),
    formula("∇L = (2/n) Xᵀ(Xw − y)"),
    p(
      "The symbol ∇ is read “gradient”. Check the shapes, as you should every time: X is (n, d), so Xᵀ is (d, n), and Xw − y is (n). The result has d numbers, one for each weight.",
    ),
    p(
      "**Why is there only one valley here?** The squared error of a line is *convex*: its landscape is a bowl. Any low point is the lowest point. For a neural network that isn't true, and we'll meet the consequences in the next lesson.",
    ),
    warn(
      "Update all weights from the **same** errors. If you change w first and then work out the slope for b with the new w, you're answering a different question. In Python, `w, b = …, …` on one line does it right.",
    ),
    sec("limits", "Where this goes wrong in practice"),
    list([
      "**Inputs of different sizes.** If one input is the distance (1 to 10) and another is the price (100 to 2,000), the valley becomes extremely narrow. Scale the inputs first, so all have a similar size.",
      "**One wild order.** Errors are squared, so an order that took 6 hours pulls the whole line towards it.",
    ]),
    quiz(
      "ai-mth-8-l2-q1",
      "Your data has 1,000 rows and 20 inputs. How many numbers are in the gradient for the weights (without b)?",
      ["1", "20", "1,000", "20,000"],
      1,
      "One slope for each weight, and there is one weight for each input. The rows are averaged away.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“Derive the gradient of the mean squared error.”** Write the loss, the derivative of the outside, times the derivative of the inside. Then say the shapes aloud.",
      "**“Linear regression has an exact formula. Why use gradient descent?”** The formula needs XᵀX and its inverse. That's slow when there are very many inputs, and other models have no such formula at all.",
    ]),
    sec("notes", "Keep this"),
    list([
      "The gradient is a list: one slope for each weight.",
      "For a line: slope of w = average of 2 × error × x, slope of b = average of 2 × error.",
      "Scale your inputs, and update all weights together.",
    ]),
  ]),
  lesson("ai-mth-8-l3", "Learning rates, batches and momentum", 30, [
    sec("question", "Why do two people get different results with the same model?"),
    p(
      "Same data, same model, same code. One run is ready after ten minutes with a loss of 0.2. The other shows `nan`. The difference is one number in the settings. It's the first thing an experienced engineer looks at, and here you learn what they see.",
    ),
    sec("simple", "The step length decides everything"),
    list([
      "**Too small:** you'll arrive, next week.",
      "**Good:** the loss falls quickly, then more slowly, then hardly at all.",
      "**Too large:** you jump over the valley, back and forth.",
      "**Far too large:** each jump lands higher. The loss grows until the numbers no longer fit into the computer: `nan`.",
    ]),
    sec("hand", "The exact edge"),
    p(
      "Go back to (w − 3)². One step gives w − rate × 2(w − 3). Subtract 3 on both sides, and look at the distance to the goal: **new distance = (1 − 2 × rate) × old distance**. Every step multiplies the distance by the same number:",
    ),
    list([
      "rate 0.1: times 0.8. Each step leaves 80% of the distance.",
      "rate 0.5: times 0. It arrives in a single step!",
      "rate 0.9: times −0.8. It lands on the other side each time, but closer.",
      "rate 1.0: times −1. It jumps between two points for ever.",
      "rate 1.1: times −1.2. Each jump is 20% longer than the last.",
    ]),
    p(
      "So for this valley 1.0 is the edge. In a steeper valley, the edge is lower. In general it's 2 divided by the curvature, and the curvature of real models isn't known beforehand. That's why people try 0.1, 0.01, 0.001 and look.",
    ),
    cell(
      `
import matplotlib.pyplot as plt

for rate in (0.02, 0.1, 0.9, 1.02):
    w, losses = 0.0, []
    for _ in range(30):
        losses.append((w - 3) ** 2)
        w -= rate * 2 * (w - 3)
    plt.plot(losses, label=f"rate {rate}")
plt.yscale("log")
plt.xlabel("step")
plt.ylabel("loss (each line is 10 times the one below)")
plt.legend()
plt.show()
`,
      "Read the four lines before you scroll on. Which one would you keep, which would you stop at once?",
    ),
    meaning(
      ["A straight line going down", "Each step removes the same share of the loss."],
      ["A nearly flat line", "The rate is too small. It's learning, and wasting your time."],
      ["A line going up", "The rate is over the edge. More steps make it worse."],
      [
        "Two lines that look the same",
        "0.1 and 0.9 are equally quick here: one walks, the other jumps from side to side.",
      ],
    ),
    sec("simple", "You don't need all the data for one step"),
    p(
      "With 10 million orders, one exact step means reading 10 million rows. But if you ask 64 random orders, you get nearly the same direction for almost nothing. So we take a small random **batch**, make a step, take the next batch. This is stochastic gradient descent, or SGD. “Stochastic” means “with luck in it”.",
    ),
    list([
      "**Whole data** (batch descent): smooth path, one expensive step.",
      "**One row** at a time: very cheap, very shaky.",
      "**Mini-batch**, 32 to 1,024 rows: what everyone uses, also because a graphics card works on that many rows at once.",
    ]),
    p(
      "The shaking even helps: it can knock you out of a small, bad valley. An **epoch** is one trip through all the data. With 1,000 rows and batches of 50, an epoch has 20 steps.",
    ),
    sec("graph", "Momentum: a heavy ball"),
    p(
      "In a narrow valley, plain descent zigzags from wall to wall. Momentum remembers the last steps. The sideways parts point left, right, left, and cancel out. The forward parts always point the same way, and add up.",
    ),
    formula("v ← β·v + slope        w ← w − rate·v", "β is usually 0.9: keep 90% of the old speed"),
    lab(
      "momentum-race",
      "Start the race in the narrow valley. Who zigzags, and who arrives first? Then set momentum very high.",
      "The same valley, the same start, with and without memory.",
    ),
    meaning(
      ["A path that zigzags", "Plain descent: the slope mostly points across the valley."],
      ["A smoother, longer path", "Momentum: the sideways steps cancel each other."],
      ["It rolls past the goal and comes back", "Too much momentum. A heavy ball brakes slowly."],
    ),
    sec("maths", "The university version"),
    p(
      "**Adam**, the usual choice for deep learning, keeps two memories for each weight: m, an average of its slopes, and s, an average of its squared slopes. Then it divides one by the root of the other:",
    ),
    formula("w ← w − rate · m̂ / (√ŝ + ε)"),
    p(
      "So a weight with huge slopes takes careful steps, and one with tiny slopes takes brave ones. Each weight gets its own step length. The hats mean a small correction for the first steps, when the averages still start from zero, and ε (10⁻⁸) avoids dividing by zero.",
    ),
    p(
      "**Schedules** change the rate during training: a short warm-up from near zero, then a slow fall. Large steps while you're far away, small ones when you're near.",
    ),
    sec("limits", "Reading trouble"),
    steps(
      [
        "The loss is `nan`",
        "Divide the rate by 10. Then look for a division by zero or a log of zero in the data.",
      ],
      [
        "The loss doesn't move",
        "Is the rate too small? Is something flat? Print the size of the gradient. If it's zero, the problem isn't the rate.",
      ],
      [
        "It falls, then shakes at a level",
        "The steps are too long for the end of the way. Lower the rate now.",
      ],
      [
        "Training falls, validation rises",
        "That's not a problem of descent. The model is learning the training data by heart.",
      ],
    ),
    quiz(
      "ai-mth-8-l3-q1",
      "The loss goes 4.1, 3.9, 5.2, 9.8, 31, 240. What do you do first?",
      [
        "Train longer",
        "Make the model larger",
        "Divide the learning rate by 10",
        "Use a larger batch",
      ],
      2,
      "Each step makes it worse, and faster and faster. That's the picture of a learning rate over the edge.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“The loss is nan after 100 steps. Go.”** Rate first, then the data, then a check of the gradient's size. Say the order and why.",
      "**“Batch, mini-batch, stochastic: what's the difference?”** How many rows decide one step. Then name the trade: cost against shaking.",
      "**“What does Adam do that SGD doesn't?”** A step length of its own for each weight, plus momentum.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Rate too large: the loss grows. Too small: it crawls. Try factors of 10.",
      "A mini-batch gives a good direction for a small price.",
      "Momentum cancels zigzags. Adam gives each weight its own step length.",
    ]),
    tip(
      "Whenever you train anything, draw the loss for each step. Most problems can be recognised from that one picture.",
    ),
  ]),
  labLesson(
    "ai-mth-8-l4",
    "Lab: fit the delivery line yourself",
    25,
    [
      p(
        "You'll write the training loop of the last lesson from an empty function, on 40 real-looking orders. The file on the right loads the data and draws the result. Three lines are missing.",
      ),
      steps(
        ["Look at the data", "Press Run. You'll see the orders as dots and a flat line at 0."],
        ["Write the error", "`error = w * km + b - minutes` gives one number for each order."],
        ["Write the two slopes", "Averages of 2 × error × km, and of 2 × error."],
        [
          "Update both numbers together",
          "On one line. Run again: the line should tilt and climb into the dots.",
        ],
        ["Play", "Try rates of 0.001, 0.02 and 0.05. Read the losses that are printed."],
      ),
      p(
        "The data was made with 4 minutes for each kilometre and 8 at the start, plus luck. With only 40 orders, the best line isn't exactly that one. Real data never tells you more than it knows.",
      ),
      h("What you should see"),
      list([
        "With 0.02, about 4.4 minutes for each kilometre and about 6 minutes at the start.",
        "With 0.001, `b` has only reached 4.5 after 3,000 steps, although the loss looks nearly fine.",
        "With 0.05, numbers that explode and end as `nan`.",
      ]),
      quiz(
        "ai-mth-8-l4-q1",
        "With a small rate, w looks right long before b does. Why?",
        [
          "b is wrong in the data",
          "The slope for w is multiplied by km, so w gets much longer steps",
          "b has no slope",
          "It's a rounding error",
        ],
        1,
        "Each error is multiplied by the distance, on average about 5. So the valley is steep in the direction of w and nearly flat in the direction of b.",
      ),
    ],
    "Fill in the three lines in `train` so that the line fits the orders. Then try three learning rates.",
    `
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(7)
km = rng.uniform(1, 9, 40)
minutes = 8 + 4 * km + rng.normal(0, 2.5, 40)


def train(km, minutes, rate=0.02, steps=3000):
    w = b = 0.0
    for step in range(steps):
        # 1. the error of every order
        error = 0 * km
        # 2. the two slopes
        slope_w = 0.0
        slope_b = 0.0
        # 3. both numbers, together
        w, b = w - rate * slope_w, b - rate * slope_b
        if step in (0, 10, 100, steps - 1):
            print(f"step {step:4}: w {w:6.2f}  b {b:6.2f}  loss {np.mean((w * km + b - minutes) ** 2):9.2f}")
    return w, b


w, b = train(km, minutes)
plt.scatter(km, minutes, alpha=0.7)
ends = np.array([0, 9.5])
plt.plot(ends, w * ends + b, color="tab:orange")
plt.xlabel("distance (km)")
plt.ylabel("time (minutes)")
plt.show()
`,
  ),
  labLesson(
    "ai-mth-8-l5",
    "Lab: race three optimisers",
    25,
    [
      p(
        "A long, narrow valley: one direction is 25 times steeper than the other. You'll run plain descent, momentum and Adam from the same start, and draw their paths over the same map.",
      ),
      steps(
        ["Run it", "Plain descent is ready. The other two stand still at the start."],
        ["Write momentum", "`v = beta * v + g`, then step along `v` instead of `g`."],
        [
          "Write Adam",
          "Keep an average of `g` and one of `g ** 2`, correct both, then divide by the root.",
        ],
        [
          "Compare",
          "The program prints how many steps each needs to come within 0.05 of the goal.",
        ],
      ),
      h("What you should see"),
      list([
        "Plain descent bounces between the walls and creeps along the floor: 78 steps.",
        "Momentum needs only about 24 steps with the same rate.",
        "Adam ignores how steep each direction is and walks straight at the goal. But it's going so fast that it rolls past and has to come back, so it needs about 74 steps. Try a rate of 0.2.",
      ]),
      warn(
        "Don't conclude that Adam always wins. On many image models, plain SGD with momentum ends at a slightly better place. It only needs more care with the rate.",
      ),
      quiz(
        "ai-mth-8-l5-q1",
        "Why can't plain descent simply use a larger rate in this valley?",
        [
          "It would need more memory",
          "The steep direction would go over its edge and explode",
          "The flat direction would stop",
          "The rate must be below 0.1 by rule",
        ],
        1,
        "One rate serves both directions. The steep one sets the limit, and the flat one has to live with it.",
      ),
    ],
    "Write the two missing update rules, then compare the three paths and the numbers of steps.",
    `
import numpy as np
import matplotlib.pyplot as plt

START, STEPS = np.array([-9.0, 2.0]), 200


def loss(p):
    return 0.5 * (p[..., 0] ** 2 + 25 * p[..., 1] ** 2)


def slope(p):
    return np.array([p[0], 25 * p[1]])


def plain(rate=0.065):
    p, path = START.copy(), [START]
    for _ in range(STEPS):
        p = p - rate * slope(p)
        path.append(p)
    return np.array(path)


def momentum(rate=0.065, beta=0.7):
    p, v, path = START.copy(), np.zeros(2), [START]
    for _ in range(STEPS):
        g = slope(p)
        # Your turn: v remembers old steps, and p moves along v.
        path.append(p)
    return np.array(path)


def adam(rate=0.5, b1=0.9, b2=0.999, eps=1e-8):
    p, m, s, path = START.copy(), np.zeros(2), np.zeros(2), [START]
    for t in range(1, STEPS + 1):
        g = slope(p)
        # Your turn: averages of g and g ** 2, both divided by (1 - beta ** t), then the step.
        path.append(p)
    return np.array(path)


xs, ys = np.meshgrid(np.linspace(-10, 3, 120), np.linspace(-3, 3, 120))
plt.contour(xs, ys, loss(np.stack([xs, ys], axis=-1)), levels=np.geomspace(0.1, 120, 14), cmap="Greys")
for name, path in (("plain", plain()), ("momentum", momentum()), ("adam", adam())):
    near = np.linalg.norm(path, axis=1) < 0.05
    print(f"{name:9} within 0.05 after", int(near.argmax()) if near.any() else "never", "steps")
    plt.plot(path[:, 0], path[:, 1], "o-", markersize=3, label=name)
plt.legend()
plt.show()
`,
  ),
  checkLesson(
    "ai-mth-8",
    [
      [
        "What does the learning rate change?",
        [
          "How many weights there are",
          "How long each step is",
          "Which loss is used",
          "How much data is read",
        ],
        1,
        "It multiplies the slope. The direction comes from the slope, the length from both.",
      ],
      [
        "For loss (w − 3)², which learning rate reaches the goal in one step?",
        ["0.1", "0.5", "1.0", "2.0"],
        1,
        "The distance is multiplied by 1 − 2 × rate, and that's 0 for 0.5.",
      ],
      [
        "You have 6,000 rows and a batch size of 200. How many steps are in one epoch?",
        ["30", "200", "1,200", "6,000"],
        0,
        "6,000 ÷ 200 = 30 batches, and each batch is one step.",
      ],
      [
        "Why should inputs be scaled before gradient descent?",
        [
          "Python needs numbers below 1",
          "Otherwise the valley is long and narrow, and one rate can't fit all directions",
          "It makes the data smaller on disk",
          "It removes outliers",
        ],
        1,
        "Large inputs make steep directions and small ones flat directions. Scaling makes the bowl rounder.",
      ],
      [
        "The gradient is exactly zero. What do you know?",
        [
          "You are at the lowest point",
          "You are at a flat point: a bottom, a top or a saddle",
          "The learning rate is zero",
          "The code is broken",
        ],
        1,
        "Zero slope only means flat. In a bowl that's the bottom. In a neural network it may be a saddle.",
      ],
    ],
    [
      [
        "A colleague's loss curve falls to 0.4, then jumps between 0.38 and 0.45 for an hour. Explain what's happening and what you'd try.",
        [
          [
            "The steps are too long to settle",
            "too long",
            "too large",
            "too big",
            "jump*",
            "over the",
            "overshoot*",
            "other side",
            "bounc*",
          ],
          [
            "Lower the learning rate now, or use a schedule",
            "lower",
            "reduce",
            "smaller",
            "decrease",
            "schedule",
            "decay",
            "divide",
          ],
          [
            "Small batches also make it shake",
            "batch*",
            "noise",
            "noisy",
            "random",
            "average",
            "shak*",
          ],
        ],
        "It has reached the valley floor, but each step is too long to settle, so it jumps from side to side. I'd lower the learning rate from here on, for example divide it by 10, or use a schedule. Part of the shaking comes from small batches, so a larger batch or an average over the last steps would also calm it.",
      ],
      [
        "Explain to a friend why we don't just try all possible weights and take the best.",
        [
          [
            "Far too many combinations",
            "too many",
            "combinations",
            "million*",
            "billion*",
            "never finish",
            "infinite",
            "for ever",
            "forever",
          ],
          [
            "The slope tells the direction for all weights at once",
            "slope",
            "gradient",
            "direction",
            "which way",
            "downhill",
          ],
        ],
        "With only 10 values for each of 100 weights there are already 10 to the power of 100 combinations, more than atoms in the universe. The gradient tells us, for all weights at once, which way is down. So instead of searching everywhere, we walk.",
      ],
    ],
    [
      watch(
        [
          "Linear Regression and Gradient Descent, Lecture 2",
          "Stanford CS229 (Andrew Ng)",
          "https://www.youtube.com/watch?v=4b4MUYve_U8",
        ],
        [
          "Batch Gradient Descent with Code Demo",
          "CampusX",
          "https://www.youtube.com/watch?v=Jyo53pAyVAM",
        ],
      ),
      py(
        "for batch in batches(data):\n    guess = model(batch.x)\n    loss = mean((guess - batch.y) ** 2)\n    gradient = slopes(loss, weights)\n    weights = weights - rate * gradient",
        "The whole module in five lines. Every model you'll ever train runs a version of this",
      ),
    ],
  ),
];
