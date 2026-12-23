import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** How models learn: downhill, one step at a time. */
export const learningLabs = [
  labModule("linear-fit", {
    theory: [
      p(
        "You have ten past deliveries: how far each was and how long it took. You want to guess the time for a new one. The simplest guess is a straight line through the dots: **time = slope × distance + start**.",
      ),
      p(
        "Which line is best? Pick any line. For each dot, measure how far the line misses it. Square each miss, so misses above and below can't cancel and big misses hurt more. Add them up. The best line has the smallest total.",
      ),
      formula("MSE = (1/n) Σ (yᵢ − (w·xᵢ + b))²", "The average squared miss."),
      h("Reading the line"),
      p(
        "If w = 4 and b = 9, every extra kilometre adds 4 minutes, and even a delivery next door takes 9 minutes (someone still has to cook).",
      ),
      warn(
        "One wild dot can drag the whole line, because its miss is squared. Always look at the dots before trusting the line.",
      ),
    ],
    goal: "Fit the line by hand first. Then press Fit and see how close you were.",
    meaning: [
      [
        "The squares",
        "Each miss, squared, drawn as a real square. You're trying to make their total area small.",
      ],
      ["Slope (w)", "How much y changes when x goes up by 1."],
      ["Intercept (b)", "The guess when x is 0: where the line crosses the side."],
    ],
    challenge: "Get within 5% of the best error without using the Fit button.",
    code: `
import numpy as np

km  = np.array([1, 2, 3, 4, 5], dtype=float)
minutes = np.array([14, 17, 22, 24, 30], dtype=float)

w, b = np.polyfit(km, minutes, 1)
print(f"minutes = {w:.2f} * km + {b:.2f}")
print("6 km ->", round(w * 6 + b, 1), "minutes")
`,
    prompt:
      "Change the last delivery to 90 minutes. How far does the slope move for one odd value?",
    read: {
      ask: "The fitted line is price = 5,000 × area − 200,000. What does −200,000 mean here, and should you worry?",
      points: [
        [
          "It's the guess for a flat with area 0",
          "area 0",
          "area is 0",
          "zero area",
          "area of 0",
          "x is 0",
          "no area",
          "zero",
        ],
        [
          "No such flat exists, so it has no real meaning",
          "no meaning",
          "doesn't exist",
          "no such",
          "not real",
          "impossible",
          "outside",
          "only fits",
          "range",
          "don't worry",
          "not worry",
        ],
      ],
      model:
        "It's the line's guess for a flat with an area of 0, which doesn't exist. It only positions the line. The line should be trusted only near the sizes it was fitted on, so the odd value itself is nothing to worry about.",
    },
    quiz: [
      [
        "Why square the misses instead of just adding them?",
        [
          "Squares are faster to compute",
          "So misses above and below don't cancel out",
          "To make the line steeper",
          "Because prices are squared",
        ],
        1,
        "A miss of +10 and one of −10 would add to 0, which looks perfect and isn't.",
      ],
      [
        "Slope is 3 and intercept is 10. What does the line guess for x = 4?",
        ["17", "22", "43", "12"],
        1,
        "3 × 4 + 10 = 22.",
      ],
    ],
    explain: {
      ask: "The line fits your ten deliveries well. Explain why it may still be wrong for a 60 km delivery.",
      points: [
        [
          "60 km is far outside the data",
          "outside",
          "beyond",
          "never seen",
          "not seen",
          "no data",
          "longest",
          "range",
          "extrapolat*",
        ],
        [
          "The pattern may change there",
          "different",
          "change*",
          "highway",
          "faster",
          "not straight",
          "curve*",
          "may not hold",
          "not hold",
        ],
      ],
      model:
        "All the deliveries were short, so 60 km is far outside what the line has seen. The pattern may change out there: long trips use highways, so minutes per kilometre drop. A line can't know that.",
    },
  }),
  labModule("gradient-descent", {
    theory: [
      p(
        "You're on a hillside in thick fog and want to reach the bottom. You can't see the valley, but you can feel which way the ground slopes under your feet. So you take a step downhill, feel again, and step again. That's **gradient descent**.",
      ),
      p(
        "The hill is the **loss**: how wrong the model is for each setting of its weights. The slope is the **gradient**. The step size is the **learning rate**, α.",
      ),
      formula("new w = w − α × slope", "Minus, because we go against the slope."),
      h("One step by hand"),
      p(
        "Loss = w², so the slope is 2w. Start at w = 5 with α = 0.1. The slope is 10, so the new w is 5 − 0.1 × 10 = **4**. Next: slope 8, w = 3.2. Then 2.56. Each step is smaller, because the hill gets flatter near the bottom.",
      ),
      h("The step size is everything"),
      list([
        "**Too small:** it works, but takes for ever.",
        "**Too large:** it jumps over the valley to the other side.",
        "**Far too large:** each jump lands higher than the last, and the loss explodes.",
      ]),
    ],
    goal: "Find three learning rates: one that crawls, one that settles quickly, and one that blows up.",
    meaning: [
      [
        "Dots close together",
        "Steps are small. Either the learning rate is tiny or the slope is nearly flat.",
      ],
      [
        "Dots bouncing from side to side",
        "Each step overshoots the bottom. Lower the learning rate.",
      ],
      [
        "Stopping in the higher valley",
        "A **local minimum**: the slope is 0, so it feels like the bottom, although a deeper valley exists elsewhere.",
      ],
    ],
    challenge:
      "Starting on the right-hand side, make it end in the deeper valley. You may change only one slider.",
    code: `
def descend(start, rate, steps=10):
    w = start
    for step in range(steps):
        slope = 2 * w              # the slope of w squared
        w = w - rate * slope
    return w

for rate in (0.01, 0.1, 0.9, 1.1):
    print(f"rate {rate}: ends at {descend(5, rate):.4f}")
`,
    prompt:
      "At exactly which learning rate does it stop getting closer to 0? Try 1.0 and explain what you see.",
    read: {
      ask: "Your training loss goes 2.1, 1.4, 3.9, 11.2, 96, nan. What is happening, and what do you try first?",
      points: [
        [
          "Each step overshoots and lands higher",
          "overshoot*",
          "too big",
          "too large",
          "jump*",
          "too high",
          "diverg*",
          "explod*",
        ],
        [
          "Lower the learning rate",
          "learning rate ten times smaller",
          "learning rate smaller",
          "learning rate lower",
          "lower the learning rate",
          "smaller learning rate",
          "reduce the learning rate",
          "decrease the learning rate",
          "learning rate down",
          "10 times smaller",
          "smaller step*",
        ],
      ],
      model:
        "The steps are too large: each one jumps over the valley and lands higher up the other side, so the loss explodes. First I'd make the learning rate about ten times smaller, and check that the inputs are scaled.",
    },
    quiz: [
      [
        "w = 3, the slope is 6 and α = 0.1. What is the new w?",
        ["3.6", "2.4", "−3", "0.6"],
        1,
        "3 − 0.1 × 6 = 2.4.",
      ],
      [
        "The steps get shorter near the bottom although α hasn't changed. Why?",
        [
          "The computer slows down",
          "The slope gets smaller",
          "α shrinks by itself",
          "The loss becomes negative",
        ],
        1,
        "The step is α times the slope, and the slope flattens out near the bottom.",
      ],
    ],
    explain: {
      ask: "Explain gradient descent to someone who has never studied maths.",
      points: [
        [
          "You can only feel the slope where you stand",
          "slope",
          "steep*",
          "feel*",
          "fog",
          "blind*",
          "hill",
        ],
        ["Step downhill and repeat", "downhill", "down", "step*", "lower"],
        [
          "The size of the step matters",
          "step size",
          "too big",
          "too large",
          "small step*",
          "learning rate",
          "size of",
        ],
      ],
      model:
        "Imagine finding the bottom of a valley in fog. You feel which way the ground slopes and take a step downhill, then feel again. If your steps are too big you jump across the valley; too small and it takes all day.",
    },
  }),
  labModule("descent-3d", {
    theory: [
      p(
        "Real models have more than one weight. With two, the loss becomes a landscape: hills, ridges and valleys. The slope is no longer one number but an arrow, the **gradient**, that points straight uphill. We walk the other way.",
      ),
      formula("∇L = (∂L/∂w₁, ∂L/∂w₂)", "One slope for each weight. Together they make an arrow."),
      p(
        "A **local minimum** is a valley that isn't the deepest. The ball stops there because the ground is flat, and nothing in “feel the slope” says a better place exists.",
      ),
      p(
        "With millions of weights this happens less than people feared. For a point to be a true dead end, the ground must rise in **every one** of millions of directions. Usually at least one still goes down. The common nuisance is a **saddle**: down one way, up another, and nearly flat in the middle.",
      ),
      tip(
        "People start from random places, add noise with small batches and use momentum. All three help a model roll past shallow valleys.",
      ),
    ],
    goal: "Play it from several starting points. Can you draw, in your head, the line that separates one valley from the other?",
    meaning: [
      ["Darker orange", "Lower ground: a smaller loss."],
      ["The black trail", "Where the ball has been. It always crosses the slope at its steepest."],
      [
        "The slope reading near 0",
        "The ball has nowhere to go. It doesn't know if this is the best valley.",
      ],
    ],
    challenge:
      "Keep the start fixed and use only the learning rate to jump from the shallow valley into the deep one.",
    code: `
import numpy as np

def loss(w):
    x, y = w
    return (x**2 - 1)**2 + 0.3 * x + y**2       # two valleys, one deeper

def gradient(w, h=1e-5):
    g = np.zeros(2)
    for i in range(2):
        step = np.zeros(2); step[i] = h
        g[i] = (loss(w + step) - loss(w - step)) / (2 * h)
    return g

for start in ([1.5, 1.0], [-1.5, 1.0]):
    w = np.array(start)
    for _ in range(200):
        w = w - 0.05 * gradient(w)
    print(start, "->", w.round(3), "loss", round(loss(w), 3))
`,
    prompt: "Start at [0.0, 1.0]. Which valley does it choose, and why that one?",
    read: {
      ask: "You train the same network five times from different random starts. The final losses are 0.21, 0.20, 0.22, 0.20 and 0.57. What do you make of the 0.57?",
      points: [
        [
          "That run got stuck in a poor place",
          "stuck",
          "local minimum",
          "bad start",
          "poor valley",
          "shallow*",
          "bad place",
          "saddle",
          "different valley",
        ],
        [
          "Different starts end in different places, so run several",
          "different start*",
          "random start*",
          "several",
          "again",
          "restart*",
          "retry",
          "more than one",
          "try again",
          "depends on",
        ],
      ],
      model:
        "Four runs agree, so about 0.20 is what this network can do. The fifth probably started somewhere unlucky and got stuck in a worse valley or on a flat part. That's why people run several random starts and keep the best.",
    },
    quiz: [
      [
        "The gradient at a point is (2, −1). Which way does gradient descent step?",
        ["(2, −1)", "(−2, 1)", "(0, 0)", "(1, 2)"],
        1,
        "Against the gradient, so both signs flip.",
      ],
      [
        "What is a saddle point?",
        [
          "The deepest valley",
          "A place that goes down one way and up another",
          "The top of the highest hill",
          "Where the learning rate is 0",
        ],
        1,
        "The gradient is 0 there, so training slows, but there's still a way down.",
      ],
    ],
    explain: {
      ask: "Why don't local minima stop deep networks from learning, even though this ball gets stuck so easily?",
      points: [
        [
          "With many weights there's nearly always some direction that goes down",
          "direction*",
          "many weights",
          "millions",
          "some way down",
          "way down",
          "dimension*",
        ],
        [
          "Noise or momentum also carries it past",
          "noise",
          "momentum",
          "batch*",
          "random*",
          "roll*",
          "good enough",
          "similar loss",
        ],
      ],
      model:
        "This ball has only two directions. A real network has millions, and to be truly stuck, every one of them must go up. There's nearly always some way down, and the noise from small batches and momentum help it past flat spots.",
    },
  }),
  labModule("momentum-race", {
    theory: [
      p(
        "Picture a long, narrow valley with steep sides. Plain gradient descent feels mostly the steep sides, so it bounces from wall to wall and barely moves along the valley, where it needs to go.",
      ),
      h("Momentum: remember which way you were going"),
      p(
        "Give the ball some weight. Bounces to the left and right cancel each other out, while the small push along the valley adds up step after step.",
      ),
      formula("v = 0.9·v + slope        w = w − α·v"),
      h("Adam: a step size for each weight"),
      p(
        "Adam also keeps track of how large each weight's slopes usually are, and divides by it. Steep directions get shorter steps and gentle ones get longer steps. That's why it often works without much tuning.",
      ),
      formula("w = w − α · average slope / √(average squared slope)"),
      tip(
        "A sensible start: Adam (or AdamW) with a learning rate of 0.001 or 0.0003. Good results in vision still often come from plain descent with momentum, tuned with care.",
      ),
    ],
    goal: "Raise the learning rate until plain descent flies out of the valley. Do the other two survive?",
    meaning: [
      [
        "The long ellipses",
        "Lines of equal loss, like height lines on a map. Close together means steep.",
      ],
      ["The zigzag", "Plain descent wasting its steps going across instead of along."],
      [
        "A path that overshoots and curls back",
        "Momentum carried it past the goal. It returns, but too much momentum wastes time too.",
      ],
    ],
    challenge: "Find a learning rate where plain descent wins the race. (Yes, there is one.)",
    code: `
import numpy as np

def slope(w):                      # steep in y, gentle in x
    return np.array([0.12 * w[0], 2.4 * w[1]])

def run(beta, rate, steps=60):
    w, v = np.array([-8.4, 2.1]), np.zeros(2)
    for _ in range(steps):
        v = beta * v + slope(w)
        w = w - rate * v
    return np.linalg.norm(w)

print("plain   :", round(run(beta=0.0, rate=0.6), 3), "from the goal")
print("momentum:", round(run(beta=0.7, rate=0.8), 3), "from the goal")
`,
    prompt: "Set beta to 0.99. Better or worse after 60 steps? Why?",
    read: {
      ask: "Loss falls quickly for a while, then wobbles up and down around the same value. You're using Adam at 0.01. What would you change, and why?",
      points: [
        [
          "Lower the learning rate as training goes on",
          "lower*",
          "reduce*",
          "decay",
          "schedule",
          "smaller",
          "decrease*",
        ],
        [
          "Steps are too large to settle at the bottom",
          "too large",
          "too big",
          "overshoot*",
          "bounc*",
          "can't settle",
          "jump*",
          "around the",
        ],
      ],
      model:
        "The steps are fine for travelling but too large for settling, so it keeps jumping around the bottom. I'd start at 0.001, or keep 0.01 and use a schedule that lowers it as training goes on.",
    },
    quiz: [
      [
        "What does momentum cancel out?",
        ["The useful direction", "The side-to-side bouncing", "The learning rate", "The bias"],
        1,
        "Pushes that keep changing sign cancel; pushes that agree add up.",
      ],
      [
        "What does Adam divide each step by?",
        [
          "The number of weights",
          "A running measure of how large that weight's slopes are",
          "The loss",
          "The batch size",
        ],
        1,
        "So steep directions take shorter steps and gentle ones longer.",
      ],
    ],
    explain: {
      ask: "In your own words: why does scaling your input features make plain gradient descent work much better?",
      points: [
        [
          "Different scales make a long, narrow valley",
          "narrow",
          "long valley",
          "stretched",
          "steep in one",
          "steeper",
          "different scale*",
          "ellipse*",
          "one direction",
        ],
        [
          "Scaled features make it rounder, so one step size suits all",
          "round*",
          "same scale",
          "same step",
          "one learning rate",
          "straight",
          "equal",
          "suits",
          "no zigzag",
        ],
      ],
      model:
        "When one feature is in thousands and another between 0 and 1, the loss is a long narrow valley: steep one way, gentle the other, so steps zigzag. Scaling makes it nearly round, and one learning rate then suits every direction.",
    },
  }),
  labModule("bias-variance", {
    theory: [
      p(
        "Two students prepare for an exam. One only learns “the answer is usually 5” and fails. The other memorises last year's paper word for word, and also fails, because the questions changed. A good student learns the **pattern**.",
      ),
      list([
        "**Underfitting (high bias):** the model is too simple. It does badly even on data it has seen.",
        "**Overfitting (high variance):** the model is too flexible. It learns the noise, does brilliantly on training data and badly on new data.",
      ]),
      h("How to tell them apart"),
      p(
        "Compare two numbers. Both errors high: underfitting. Training error low but test error much higher: overfitting.",
      ),
      h("What to do"),
      list([
        "Underfitting: a bigger model, better features, longer training.",
        "Overfitting: more data, a simpler model, regularisation, or stopping earlier.",
      ]),
      warn(
        "Training error always falls as you add flexibility. It can never tell you when to stop. Only data the model hasn't seen can.",
      ),
    ],
    goal: "Raise the degree one at a time. Say when the test error stops improving, before you look at the answer.",
    meaning: [
      [
        "Blue training curve",
        "Falls all the way. Given enough freedom, a model can pass through every dot.",
      ],
      [
        "Green test curve",
        "Falls, reaches a low point, then climbs. The low point is where you want to be.",
      ],
      ["The wild wiggle at high degrees", "The curve bending to catch single noisy dots."],
    ],
    challenge:
      "Find the lowest degree whose test error is within 10% of the best. Why might you prefer it to the best?",
    code: `
import numpy as np
rng = np.random.default_rng(3)
truth = lambda x: np.sin(3 * x)
x, xt = rng.uniform(-1, 1, 15), rng.uniform(-1, 1, 200)
y, yt = truth(x) + rng.normal(0, 0.2, 15), truth(xt) + rng.normal(0, 0.2, 200)

for degree in (1, 3, 5, 9, 12):
    w = np.polyfit(x, y, degree)
    train = np.mean((np.polyval(w, x) - y) ** 2)
    test = np.mean((np.polyval(w, xt) - yt) ** 2)
    print(f"degree {degree:>2}: train {train:.3f}   test {test:.3f}")
`,
    prompt: "Give it 150 training points instead of 15. What happens to degree 12?",
    read: {
      ask: "Model A: training error 0.30, test error 0.31. Model B: training error 0.02, test error 0.29. Diagnose both and say what you'd try next for each.",
      points: [
        [
          "A underfits: both errors are high",
          "a underfit*",
          "a is underfit*",
          "a is too simple",
          "a has high bias",
          "both high",
          "underfit*",
        ],
        [
          "B overfits: a large gap",
          "b overfit*",
          "b is overfit*",
          "gap",
          "memori*",
          "high variance",
          "overfit*",
        ],
        [
          "A needs a stronger model; B needs more data or regularisation",
          "more data",
          "regulari*",
          "bigger model",
          "more features",
          "better features",
          "simpler",
          "dropout",
        ],
      ],
      model:
        "A underfits: both errors are high and nearly equal, so it needs a stronger model or better features. B overfits: it's nearly perfect on training data and much worse on new data, so I'd get more data or add regularisation.",
    },
    quiz: [
      [
        "Which change usually helps overfitting?",
        [
          "More training data",
          "A more flexible model",
          "Training for longer",
          "Removing the test set",
        ],
        0,
        "With more examples, noise has less say and there's less to memorise.",
      ],
      [
        "Training error 0.4, test error 0.41. More data probably…",
        ["fixes it", "won't help much", "makes it overfit", "is always the right move"],
        1,
        "It already does badly on what it has seen. It's too simple, so give it more ability first.",
      ],
    ],
    explain: {
      ask: "Why must you never choose the model by its training error?",
      points: [
        [
          "The most flexible model always wins on training error",
          "always",
          "most flexible",
          "keeps falling",
          "goes down",
          "memori*",
          "complex",
          "every dot",
        ],
        [
          "What matters is data it hasn't seen",
          "new data",
          "unseen",
          "hasn't seen",
          "test",
          "validation",
          "future",
          "real",
        ],
      ],
      model:
        "Training error keeps falling as a model gets more flexible, because it can memorise. So it would always tell you to pick the most complicated one. What we care about is new data, so we choose with data the model hasn't seen.",
    },
  }),
  labModule("regularization", {
    theory: [
      p(
        "An overfitted curve has a giveaway: huge weights. To bend sharply through every dot, it needs large numbers pulling against each other. So we add a price for large weights.",
      ),
      formula("Loss = squared misses + λ · Σ w²", "Ridge, also called L2 or weight decay."),
      p(
        "λ (lambda) sets the price. With λ = 0 nothing changes. As λ grows, weights shrink and the curve gets smoother. Too large, and the curve is ironed flat.",
      ),
      h("Ridge and lasso"),
      list([
        "**Ridge** (w²) shrinks every weight a little, but rarely to exactly 0.",
        "**Lasso** (|w|) pushes weak weights to exactly 0, so it also picks features.",
      ]),
      warn(
        "Scale your features first. Otherwise a feature in rupees and one in lakhs pay completely different prices for doing the same job.",
      ),
      tip(
        "Don't penalise the bias. Moving the whole line up or down isn't what makes a model overfit.",
      ),
    ],
    goal: "Start with no penalty, then raise λ slowly. Stop where the curve looks sensible to you, then check the test error.",
    meaning: [
      ["The curve calming down", "Smaller weights can't make sharp bends."],
      ["Training error going up", "Expected, and fine. You're giving up some memorising."],
      [
        "Test error falling, then rising",
        "Too little penalty overfits, too much underfits. The best λ is in between.",
      ],
    ],
    challenge: "Find a λ that makes the test error worse than having no penalty at all.",
    code: `
import numpy as np
rng = np.random.default_rng(0)
x = np.linspace(-1, 1, 12)
y = np.sin(3 * x) + rng.normal(0, 0.25, 12)
X = np.vander(x, 10)

for lam in (0, 1e-3, 1e-1, 10):
    w = np.linalg.solve(X.T @ X + lam * np.eye(10) + 1e-12 * np.eye(10), X.T @ y)
    print(f"lambda {lam:>6}: largest weight {np.abs(w).max():10.2f}")
`,
    prompt: "Plot or print the prediction at x = 0.95 for each λ. Which one is wildest?",
    read: {
      ask: "With lasso, 37 of your 50 features now have a weight of exactly 0, and the test error improved. What happened, and what must you not conclude?",
      points: [
        [
          "Lasso removed features that added little",
          "removed",
          "dropped",
          "picked",
          "select*",
          "not needed",
          "little",
          "noise",
          "useless",
        ],
        [
          "It doesn't prove they don't matter; similar features stand in for each other",
          "correlated",
          "similar feature*",
          "stand in",
          "doesn't mean",
          "doesn't prove",
          "not proof",
          "cause",
          "still matter",
          "one of them",
        ],
      ],
      model:
        "Lasso priced 37 features out because they added little beyond the other 13, and dropping that noise helped. It doesn't prove they don't matter: when two features carry the same information, lasso keeps one and zeroes the other almost by chance.",
    },
    quiz: [
      [
        "λ is increased a lot. What happens to the weights?",
        ["They grow", "They shrink towards 0", "They don't change", "They turn negative"],
        1,
        "Large weights now cost more than the misses they fix.",
      ],
      [
        "You need to know which few features matter. Which would you try?",
        ["Ridge", "Lasso", "No penalty", "A larger learning rate"],
        1,
        "Lasso can set weights to exactly 0.",
      ],
    ],
    explain: {
      ask: "How do you choose λ, and why can't the training data choose it for you?",
      points: [
        [
          "Try several and compare on validation data",
          "validation",
          "cross-validation",
          "cross validation",
          "held out",
          "held-out",
          "several",
          "try",
          "folds",
        ],
        [
          "Training error always prefers no penalty",
          "always prefer*",
          "lambda 0",
          "0",
          "zero",
          "no penalty",
          "lowest without",
        ],
      ],
      model:
        "I'd try several values and keep the one with the lowest error on validation data, or use cross-validation. The training error is always lowest with no penalty at all, so it would choose λ = 0 every time.",
    },
  }),
];
