import { formula, h, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Maths you can see: the ideas everything else stands on. */
export const mathsLabs = [
  labModule("loop-trace", {
    theory: [
      p(
        "A program is a list of instructions. Python reads them from top to bottom and does exactly what each one says, nothing more. Most beginners' bugs come from guessing what a line did instead of following it.",
      ),
      h("Names and values"),
      p(
        "`total = 0` means: make a box called total and put 0 in it. The `=` isn't “equals” as in maths. It means **put the right side into the left side**. So `total = total + 5` is perfectly sensible: take what's in total, add 5, put the answer back.",
      ),
      h("What a loop does"),
      p(
        "`for price in prices:` says: take the first thing in prices, call it price, and do the indented lines. Then take the second thing and do them again. When nothing is left, move on.",
      ),
      tip(
        "To follow any program by hand, draw a small table: one column for each name. Each time a line changes a name, cross out the old value and write the new one.",
      ),
    ],
    goal: "Press forward one line at a time. Before each press, say out loud what will change.",
    meaning: [
      [
        "The lit line of code",
        "The line Python is doing right now. Notice it jumps back up to the `for` line after each round.",
      ],
      [
        "The boxes underneath",
        "Every name and what it holds at this moment. A name holds one value; the old one is gone.",
      ],
      [
        "The raised card",
        "The item the loop is on. The name price or mark means this one, and only for this round.",
      ],
    ],
    challenge:
      "Switch to “Find the biggest”. How many times does the line `best = mark` run? Count before you step through it.",
    code: `
prices = [40, 25, 60]

total = 0
for price in prices:
    total = total + price
    print("after", price, "total is", total)

print("average:", total / len(prices))
`,
    prompt: "Change it to count how many prices are above 30.",
    read: {
      ask: "A friend moved `total = 0` inside the loop, as the first indented line. The list is [40, 25, 60]. What does the program print for total at the end, and why?",
      points: [
        ["It prints 60", "60", "sixty"],
        [
          "total goes back to 0 every round",
          "every round",
          "each time",
          "each round",
          "every time",
          "resets",
          "reset*",
          "back to 0",
          "back to zero",
          "starts again",
          "start* over",
        ],
      ],
      model:
        "It prints 60. total is set back to 0 in every round, so each price is added to 0 and the earlier ones are lost. Only the last price is left.",
    },
    quiz: [
      [
        "After `x = 5` and then `x = x + 2`, what does x hold?",
        ["5", "7", "x + 2", "An error, because x can't equal x + 2"],
        1,
        "Python works out the right side first: 5 + 2 is 7. Then it puts 7 into x.",
      ],
      [
        "A loop goes over [3, 8, 2]. What does the loop's name hold after the loop ends?",
        ["3", "8", "2", "Nothing, the name disappears"],
        2,
        "The name keeps the last item it was given, which is 2.",
      ],
    ],
    explain: {
      ask: "Explain in your own words why “find the biggest” starts with best = marks[0] and not best = 0.",
      points: [
        [
          "All the marks could be below 0",
          "negative",
          "below 0",
          "below zero",
          "less than 0",
          "less than zero",
          "minus",
          "smaller than 0",
        ],
        [
          "Then 0 would win although it isn't in the list",
          "not in the list",
          "isn't in the list",
          "wrong answer",
          "0 would",
          "zero would",
          "never",
          "wrong",
        ],
      ],
      model:
        "If every number is negative, say [-5, -2, -9], nothing is bigger than 0, so best would stay 0, which isn't even in the list. Starting from the first item always gives a real answer.",
    },
  }),
  labModule("vectors", {
    theory: [
      p(
        "A **vector** is a list of numbers, such as (3, 2). You can also see it as an arrow: go 3 to the right and 2 up. Both pictures are the same thing, and machine learning switches between them all the time.",
      ),
      p(
        "Why care? Because a computer stores everything as lists of numbers. A flat might be (850 square feet, 2 bedrooms, 12 years old). That's a vector, so a flat is an arrow in a space with three directions.",
      ),
      h("Adding"),
      p(
        "To add two vectors, add the matching numbers: (3, 1) + (1, 2) = (4, 3). As arrows: walk along the first, then along the second. Where you end up is the sum.",
      ),
      formula("(a₁, a₂) + (b₁, b₂) = (a₁ + b₁, a₂ + b₂)", "Match them up, position by position."),
      h("Length"),
      formula("‖a‖ = √(a₁² + a₂²)", "Pythagoras: the length of the arrow."),
    ],
    goal: "Move both arrows until their sum lands exactly on the start, (0, 0).",
    meaning: [
      ["The two coloured arrows", "Two lists of numbers, drawn from the same start."],
      [
        "The arrow that joins their ends",
        "The sum. It doesn't matter which you walk first: a + b and b + a end in the same place.",
      ],
      [
        "The number for the length",
        "How long the sum is. It's 0 only when the two arrows cancel perfectly.",
      ],
    ],
    challenge:
      "Make the sum longer than either arrow. Then, without changing their lengths, turn one until the sum is shorter than both.",
    code: `
import numpy as np

a = np.array([3.0, 1.0])
b = np.array([1.0, 2.0])

print("sum   :", a + b)
print("twice :", 2 * a)
print("length:", np.linalg.norm(a + b))
`,
    prompt: "Find a vector b that makes a + b have length 0. What do you notice about it?",
    read: {
      ask: "Two arrows each have length 5, but their sum has length 0. What must be true about them, and what does that tell you?",
      points: [
        ["They point in opposite directions", "opposite", "other way", "reverse*", "180"],
        [
          "Length alone doesn't tell you the sum; direction matters",
          "direction",
          "cancel*",
          "way they point",
        ],
      ],
      model:
        "They're the same length and point in exactly opposite directions, so walking along one and then the other brings you back. Lengths alone don't tell you a sum: direction matters just as much.",
    },
    quiz: [
      [
        "What is (2, −1) + (−2, 4)?",
        ["(4, 5)", "(0, 3)", "(0, 5)", "(−4, 3)"],
        1,
        "Add matching positions: 2 + (−2) = 0 and −1 + 4 = 3.",
      ],
      ["What is the length of (3, 4)?", ["7", "12", "5", "3.5"], 2, "√(9 + 16) = √25 = 5."],
    ],
    explain: {
      ask: "A customer is stored as (age, orders per month, average bill). Explain how that is an arrow, and what it means for two customers to be close.",
      points: [
        [
          "Each number is a step in one direction",
          "each number",
          "direction",
          "axis",
          "axes",
          "dimension*",
          "coordinate*",
        ],
        [
          "Close arrows mean similar customers",
          "similar",
          "alike",
          "same kind",
          "same age",
          "nearly the same",
        ],
      ],
      model:
        "Each number says how far to go in one direction, so three numbers give an arrow in a space with three directions. Two customers are close when all their numbers are nearly the same, which means they're similar people.",
    },
  }),
  labModule("dot-product", {
    theory: [
      p(
        "The **dot product** takes two vectors and gives one number. Multiply the matching parts and add them up: (3, 1) · (2, 4) = 3×2 + 1×4 = 10.",
      ),
      p(
        "That number answers a useful question: **how much do these two point the same way?** Large and positive means the same way. Zero means at right angles, so they have nothing in common. Negative means opposite ways.",
      ),
      formula("a · b = a₁b₁ + a₂b₂ = ‖a‖ ‖b‖ cos θ", "θ is the angle between the arrows."),
      h("Taking length out"),
      p(
        "A long arrow gives a big dot product even at a poor angle. Divide by both lengths and only the direction is left. That's **cosine similarity**, always between −1 and 1, and it's how search engines compare meanings.",
      ),
      warn(
        "A dot product of 0 doesn't mean the vectors are zero. It means they're at right angles.",
      ),
    ],
    goal: "Turn one arrow until the dot product is exactly 0. What do you see?",
    meaning: [
      [
        "The shadow on the other arrow",
        "How far one arrow reaches along the other. The dot product is that shadow times the other's length.",
      ],
      [
        "The shadow shrinking to nothing",
        "The arrows are at right angles: neither says anything about the other.",
      ],
      ["The shadow on the far side", "The angle is above 90°, so the number is negative."],
    ],
    challenge: "Make the cosine similarity 1 while the two arrows have different lengths.",
    code: `
import numpy as np

def cosine(a, b):
    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))

chai   = np.array([0.9, 0.1, 0.0])   # drink, sport, code
coffee = np.array([0.8, 0.0, 0.1])
hockey = np.array([0.1, 0.9, 0.0])

print("chai / coffee:", round(cosine(chai, coffee), 3))
print("chai / hockey:", round(cosine(chai, hockey), 3))
`,
    prompt: "Multiply chai by 10. Which changes: the dot product, the cosine, or both?",
    read: {
      ask: "Two product descriptions have a dot product of 40 and a cosine similarity of 0.12. A teammate says 40 is large, so they're similar. What do you say?",
      points: [
        [
          "The 40 comes from long vectors",
          "long*",
          "length*",
          "big vectors",
          "large vectors",
          "size",
        ],
        [
          "The cosine shows the directions differ, so they aren't similar",
          "not similar",
          "aren't similar",
          "different direction*",
          "cosine",
          "angle",
          "unrelated",
        ],
      ],
      model:
        "They aren't similar. The dot product is large only because the vectors are long. The cosine removes length and is close to 0, so they point in nearly unrelated directions.",
    },
    quiz: [
      [
        "What is (1, 2, 3) · (2, 0, 1)?",
        ["5", "6", "(2, 0, 3)", "9"],
        0,
        "1×2 + 2×0 + 3×1 = 5. A dot product is one number, never a vector.",
      ],
      [
        "Two vectors have a cosine similarity of −1. What does that mean?",
        [
          "They're the same",
          "They're at right angles",
          "They point in exactly opposite directions",
          "One of them is zero",
        ],
        2,
        "cos 180° = −1, whatever their lengths.",
      ],
    ],
    explain: {
      ask: "Explain why a search engine compares a question and a document with cosine similarity rather than with a plain dot product.",
      points: [
        [
          "Long documents would win just for being long",
          "long*",
          "length",
          "longer document*",
          "bigger",
        ],
        [
          "Cosine compares direction, which is the meaning",
          "direction",
          "angle",
          "meaning",
          "topic",
        ],
      ],
      model:
        "With a plain dot product, longer vectors score higher whatever they're about. Cosine divides the lengths away and compares only direction, which is where the meaning is.",
    },
  }),
  labModule("matrix-transform", {
    theory: [
      p(
        "A **matrix** is a table of numbers. Multiply it by a vector and you get a new vector. Do that to every point of the plane at once and the whole plane moves: it turns, stretches, leans or gets squashed flat.",
      ),
      p(
        "There's a neat way to read any 2×2 matrix. Its **first column** is where the arrow (1, 0) lands. Its **second column** is where (0, 1) lands. Everything else follows from those two.",
      ),
      formula("[a b; c d] · (x, y) = (ax + by, cx + dy)"),
      h("The determinant"),
      p(
        "The **determinant** says how much areas grow. 2 means every shape doubles in area. 1 means area is kept. 0 means the plane has been flattened onto a line, and you can never undo that.",
      ),
      list([
        "A layer in a neural network is a matrix, a shift, and a bend.",
        "“No inverse” means the determinant is 0: two different points landed on the same spot.",
      ]),
    ],
    goal: "Find numbers that turn the square without changing its size. Then find numbers that flatten it.",
    meaning: [
      [
        "The slanted grid",
        "Where the straight grid ended up. Lines stay straight and evenly spaced: that's what makes it linear.",
      ],
      ["The two arrows from the centre", "The matrix's two columns, drawn."],
      [
        "A determinant near 0",
        "The square is nearly flat. A computer dividing by this number would give wild answers.",
      ],
    ],
    challenge:
      "Make a mirror image: the same area, but flipped over. What sign does the determinant have?",
    code: `
import numpy as np

angle = np.pi / 2                      # a quarter turn
R = np.array([[np.cos(angle), -np.sin(angle)],
              [np.sin(angle),  np.cos(angle)]])

print(np.round(R @ np.array([1, 0]), 3))   # where does (1, 0) go?
print("area scale:", round(np.linalg.det(R), 3))
`,
    prompt:
      "Write a matrix that doubles the width and keeps the height. Check its determinant first in your head.",
    read: {
      ask: "A matrix has columns (2, 4) and (1, 2). What does it do to the plane, and can you undo it?",
      points: [
        ["It flattens everything onto a line", "line", "flat*", "squash*", "collaps*"],
        [
          "It can't be undone: the determinant is 0",
          "no way back",
          "determinant 0",
          "determinant 4 0",
          "can't be undone",
          "cannot",
          "no inverse",
          "determinant is 0",
          "determinant is zero",
          "can't undo",
          "not possible",
          "impossible",
        ],
      ],
      model:
        "Both columns point the same way, so every point lands on one line. The determinant is 2×2 − 1×4 = 0. Many points end on the same spot, so there's no way back.",
    },
    quiz: [
      [
        "Where does [3 0; 0 1] send the point (2, 5)?",
        ["(6, 5)", "(2, 15)", "(5, 5)", "(6, 15)"],
        0,
        "The first number is multiplied by 3 and the second is left alone.",
      ],
      [
        "A matrix has determinant −2. What happened to a square?",
        [
          "It shrank and vanished",
          "Its area doubled and it was flipped over",
          "Its area halved",
          "It only rotated",
        ],
        1,
        "The size of the number is the area scale; the minus sign means a flip.",
      ],
    ],
    explain: {
      ask: "Why do people say the columns of a matrix tell you everything it does?",
      points: [
        [
          "The columns are where (1, 0) and (0, 1) land",
          "(1, 0)",
          "1, 0",
          "1 0",
          "basis",
          "unit arrow*",
          "land*",
          "where",
        ],
        [
          "Every other point is a mix of those two",
          "mix*",
          "combination*",
          "made of",
          "made from",
          "built from",
          "sum of",
          "adding",
        ],
      ],
      model:
        "The first column is where (1, 0) lands and the second is where (0, 1) lands. Every other point is a mix of those two arrows, so it lands on the same mix of the columns.",
    },
  }),
  labModule("derivative", {
    theory: [
      p(
        "How fast is a car going at exactly 3 o'clock? You can't tell from one photo. But take two photos a moment apart, divide the distance by the time, and you have a good answer. Make the gap smaller and the answer gets better.",
      ),
      p("A **derivative** is that idea for any curve: the slope at one exact point."),
      formula(
        "f′(x) = lim (h → 0)  ( f(x + h) − f(x) ) / h",
        "Rise over run, as the run shrinks to nothing.",
      ),
      h("By hand"),
      p(
        "For f(x) = x² at x = 3 with h = 0.1: (9.61 − 9) / 0.1 = 6.1. With h = 0.01 it's 6.01. It's heading for **6**, which is 2x. That's where the rule “the derivative of x² is 2x” comes from.",
      ),
      h("Why machine learning needs it"),
      p(
        "Training asks one question of every weight: if I nudge you up a little, does the mistake grow or shrink, and how fast? That's a derivative.",
      ),
    ],
    goal: "Make h small and watch the line through two points turn into the line that just touches the curve.",
    meaning: [
      [
        "The line through two points",
        "The secant: the average slope between them. It's only an estimate.",
      ],
      ["The line that just touches", "The tangent: the slope at that exact point."],
      [
        "The slope reaching 0",
        "You're at the top of a hill or the bottom of a valley. Training looks for a bottom.",
      ],
    ],
    challenge: "Find a point where the slope is negative. Which way would you step to go downhill?",
    code: `
def f(x):
    return x ** 2

def slope(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)     # look both ways: more accurate

for x in [-2, 0, 3]:
    print(x, "->", round(slope(f, x), 4), "   exact:", 2 * x)
`,
    prompt: "Set h = 1e-15. The answer becomes worse, not better. Why might that be?",
    read: {
      ask: "At its present value a weight has a slope of −4 on the loss curve. Should training raise or lower the weight, and how do you know?",
      points: [
        ["Raise it", "raise", "increase*", "up", "higher", "bigger", "add"],
        [
          "A negative slope means the loss falls as the weight goes up",
          "loss goes down",
          "loss fall*",
          "falls",
          "decreas*",
          "downhill",
          "loss drop*",
          "reduce*",
          "opposite",
        ],
      ],
      model:
        "Raise it. A negative slope means the loss falls as the weight goes up, so stepping up is stepping downhill. Training always moves against the sign of the slope.",
    },
    quiz: [
      [
        "What is the derivative of x² at x = 5?",
        ["25", "5", "10", "2"],
        2,
        "The rule is 2x, so 2 × 5 = 10.",
      ],
      [
        "The derivative is 0 at some point. What do you know for sure?",
        [
          "It's the lowest point",
          "The curve is flat there",
          "The function's value is 0",
          "The function has ended",
        ],
        1,
        "Flat could be a valley, a hilltop, or a shelf. The slope alone doesn't say which.",
      ],
    ],
    explain: {
      ask: "Explain to a friend why we make h small but not zero.",
      points: [
        [
          "Small h gives the slope at that point",
          "closer",
          "accurate",
          "exact point",
          "better",
          "that point",
          "tangent",
          "one point",
        ],
        [
          "h = 0 would divide by zero",
          "dividing 0 by 0",
          "0 by 0",
          "only one point",
          "divide by zero",
          "divide by 0",
          "zero",
          "undefined",
          "0/0",
          "no gap",
          "not possible",
        ],
      ],
      model:
        "The two points must be very close so the slope is really about one place on the curve. But if h were exactly 0 there'd be only one point, and we'd be dividing 0 by 0, which has no answer.",
    },
  }),
  labModule("distribution", {
    theory: [
      p(
        "Measure the height of 10,000 adults and draw how many fall in each range. You get a hill: most people near the middle, fewer and fewer towards both ends. That shape is the **normal distribution**, and it turns up whenever many small, separate effects add together.",
      ),
      list([
        "The **mean** (μ) is where the top of the hill is.",
        "The **standard deviation** (σ) is how wide it is: a typical distance from the mean.",
      ]),
      formula("68% within 1σ      95% within 2σ      99.7% within 3σ", "Worth learning by heart."),
      h("z-scores"),
      p(
        "How unusual is 190 cm? If the mean is 170 and σ is 8, it's (190 − 170) / 8 = 2.5 standard deviations above. That number, the **z-score**, lets you compare heights with exam marks.",
      ),
      warn(
        "Not everything is a bell. Salaries and app usage have long tails: a few enormous values. Using “mean and σ” on those will mislead you.",
      ),
    ],
    goal: "Keep the mean still and change the spread. Watch what happens to the height of the hill, and why.",
    meaning: [
      [
        "The shaded part",
        "The share of all cases that fall in that range. The whole area under the hill is always 1, or 100%.",
      ],
      ["A narrow, tall hill", "Little spread: nearly everyone is close to the mean."],
      [
        "A wide, low hill",
        "Lots of spread. The same 100% has to cover more ground, so it's lower.",
      ],
    ],
    challenge: "Shade the middle 95%. How many standard deviations each way did you need?",
    code: `
import numpy as np

rng = np.random.default_rng(0)
heights = rng.normal(170, 8, 100_000)

for k in (1, 2, 3):
    inside = np.mean(np.abs(heights - 170) < k * 8)
    print(f"within {k} sigma: {inside:.1%}")
`,
    prompt: "What share of people are taller than 190 cm here? Work it out from the array.",
    read: {
      ask: "Delivery times average 30 minutes with σ = 5. A delivery took 48 minutes. Is that just a slow day? Explain with numbers.",
      points: [
        [
          "It's 3.6 standard deviations above",
          "3.6",
          "3 sigma",
          "three",
          "more than 3",
          "18 / 5",
          "18/5",
        ],
        [
          "That's very rare, so something went wrong",
          "rare",
          "unusual",
          "unlikely",
          "something went wrong",
          "something happened",
          "not normal",
          "investigate",
          "0.3%",
          "outlier",
        ],
      ],
      model:
        "(48 − 30) / 5 = 3.6 standard deviations above average. 99.7% of deliveries fall within 3, so this is far rarer than a slow day. Something probably went wrong and it's worth a look.",
    },
    quiz: [
      [
        "Marks have mean 60 and σ = 10. About what share scored between 40 and 80?",
        ["68%", "95%", "99.7%", "50%"],
        1,
        "40 and 80 are both 2σ from the mean.",
      ],
      [
        "Which of these is least likely to be a normal distribution?",
        [
          "Heights of adult women",
          "Errors of a kitchen scale",
          "Yearly income of a city's people",
          "Weights of packets from one machine",
        ],
        2,
        "Income has a long tail: a few people earn hundreds of times the middle.",
      ],
    ],
    explain: {
      ask: "Two apps both have an average wait of 10 seconds. One has σ = 1, the other σ = 8. Explain what users of each will feel.",
      points: [
        [
          "Small spread feels predictable",
          "predictable",
          "same",
          "always",
          "consistent",
          "reliable",
          "close to 10",
          "steady",
        ],
        [
          "Large spread means some wait very long",
          "sometimes",
          "some wait*",
          "very long",
          "long wait*",
          "unpredictable",
          "varies",
          "20",
          "30",
        ],
      ],
      model:
        "With σ = 1 almost everyone waits 8 to 12 seconds, so it feels predictable. With σ = 8 some people wait almost nothing and others 25 seconds or more, so it feels unreliable although the average is the same.",
    },
  }),
  labModule("central-limit", {
    theory: [
      p(
        "Roll one dice: every number from 1 to 6 is equally likely, a flat shape. Roll thirty and take the **average**. Do that many times and draw the averages. You get a bell.",
      ),
      p(
        "That's the **central limit theorem**: averages of many independent things look normal, even when the things themselves don't.",
      ),
      formula("spread of the average = σ / √n", "This is called the standard error."),
      h("Why it matters"),
      p(
        "You can't ask every voter or every customer. You ask some and take the average. This rule tells you how far off that average is likely to be, which is the basis of every poll and every A/B test.",
      ),
      tip(
        "To halve your uncertainty you need **four** times as many samples, because of the square root.",
      ),
    ],
    goal: "Start with the strangest shape you can find and a sample size of 1. Then raise the sample size and watch.",
    meaning: [
      ["The top shape", "Single values. It can be flat, lopsided or lumpy, and it never changes."],
      [
        "The lower shape",
        "Averages of many samples. It turns into a bell and gets narrower as each sample grows.",
      ],
      ["The narrowing", "Bigger samples give averages that agree with each other more."],
    ],
    challenge:
      "Find the smallest sample size at which a lopsided shape gives averages that look like a bell.",
    code: `
import numpy as np

rng = np.random.default_rng(1)
for n in (1, 4, 16, 64):
    averages = rng.exponential(scale=10, size=(20_000, n)).mean(axis=1)
    print(f"n={n:>2}  spread of averages: {averages.std():.2f}   10/sqrt(n) = {10 / n ** 0.5:.2f}")
`,
    prompt: "Predict the spread for n = 100 before you run it.",
    read: {
      ask: "A survey of 100 people gives an average with a margin of ±6. The manager wants ±3. How many people must be asked, and why isn't it 200?",
      points: [
        ["400 people", "400", "four times", "4 times", "four hundred"],
        [
          "Uncertainty shrinks with the square root of the sample",
          "square root",
          "√",
          "root",
          "sqrt",
        ],
      ],
      model:
        "400. Uncertainty shrinks with the square root of the sample size, so halving it needs four times as many people. With 200 the margin would only fall to about ±4.2.",
    },
    quiz: [
      [
        "What becomes bell-shaped as the sample size grows?",
        ["The original data", "The averages of samples", "The largest values", "Every dataset"],
        1,
        "The original data keeps its shape for ever. Only the averages change.",
      ],
      [
        "σ is 20 and you average 25 values. What is the standard error?",
        ["20", "0.8", "4", "5"],
        2,
        "20 / √25 = 20 / 5 = 4.",
      ],
    ],
    explain: {
      ask: "Why can we trust an average of 1,000 orders even though single orders vary wildly?",
      points: [
        [
          "High and low values cancel out",
          "cancel*",
          "balance*",
          "even out",
          "average out",
          "high and low",
        ],
        [
          "The average varies much less than single values",
          "less",
          "smaller",
          "narrow*",
          "square root",
          "standard error",
          "stable",
        ],
      ],
      model:
        "In a large sample, unusually high and unusually low orders cancel each other. The average then varies by only σ/√1000, about thirty times less than a single order.",
    },
  }),
  labModule("bayes", {
    theory: [
      p(
        "A disease affects 1 person in 100. A test catches 90% of sick people, but also says “positive” for 9% of healthy ones. You test positive. How likely is it that you're sick? Most people, doctors included, say about 90%.",
      ),
      p("Count instead. Take **1,000 people**:"),
      list([
        "10 are sick. The test finds 9 of them.",
        "990 are healthy. The test wrongly flags 9% of them, about 89.",
        "So 98 people get a positive result, and only 9 are sick.",
      ]),
      p(
        "9 out of 98 is about **9%**, not 90%. Healthy people are so common that even a small error rate produces more false alarms than true ones.",
      ),
      formula(
        "P(sick | positive) = P(positive | sick) · P(sick) / P(positive)",
        "Bayes' rule: the same counting, written with symbols.",
      ),
      warn(
        "P(positive given sick) and P(sick given positive) are different questions. Mixing them up is one of the most common mistakes in all of statistics.",
      ),
    ],
    goal: "Make the illness rarer and rarer. Watch what happens to the meaning of a positive test.",
    meaning: [
      [
        "The grid of people",
        "Everyone in the story, coloured by whether they're sick and what the test said.",
      ],
      [
        "The positives",
        "Two groups mixed together: truly sick people and false alarms. The question is which group is bigger.",
      ],
      ["The final percentage", "Of all positives, the share who are really sick."],
    ],
    challenge:
      "Find a setting where a positive test means at least 50% sick. Which slider helped the most?",
    code: `
def after_positive(prior, catches, false_alarm):
    sick = prior * catches
    healthy = (1 - prior) * false_alarm
    return sick / (sick + healthy)

first = after_positive(0.01, 0.90, 0.09)
print(f"after one positive test : {first:.1%}")

second = after_positive(first, 0.90, 0.09)      # yesterday's answer is today's prior
print(f"after a second positive : {second:.1%}")
`,
    prompt: "How many positive tests in a row until you're 99% sure?",
    read: {
      ask: "A fraud model catches 95% of frauds and wrongly flags 2% of honest payments. One payment in 2,000 is a fraud. Your team wants to block every flagged payment. What do you tell them?",
      points: [
        [
          "Most flagged payments are honest",
          "most* honest",
          "false alarm*",
          "honest",
          "mostly wrong",
          "false positive*",
          "innocent",
        ],
        [
          "Because fraud is so rare",
          "rare",
          "1 in 2000",
          "1 in 2,000",
          "few frauds",
          "uncommon",
          "base rate",
          "so many honest",
        ],
        [
          "So don't block them automatically",
          "don't block",
          "not block",
          "review",
          "human",
          "check*",
          "extra step",
          "ask",
        ],
      ],
      model:
        "Fraud is so rare that the false alarms swamp it. In 100,000 payments there are 50 frauds, and about 48 get caught, but 2,000 honest ones are flagged too. Around 98% of blocked customers would be innocent, so send these to a quick extra check instead.",
    },
    quiz: [
      [
        "The disease becomes ten times rarer and the test stays the same. What happens to the meaning of a positive result?",
        [
          "It becomes stronger",
          "It stays the same",
          "It becomes weaker",
          "It depends on the patient's age",
        ],
        2,
        "Fewer sick people, the same rate of false alarms: a positive is more often a false one.",
      ],
      [
        "Which question does P(positive | sick) answer?",
        [
          "If I'm positive, am I sick?",
          "If someone is sick, will the test find it?",
          "How common is the disease?",
          "How often is the test wrong?",
        ],
        1,
        "The part after the bar is what we already know: the person is sick.",
      ],
    ],
    explain: {
      ask: "Explain to a worried friend why one positive test for a rare disease isn't a reason to panic, but is a reason to test again.",
      points: [
        [
          "Most positives for a rare disease are false alarms",
          "false alarm*",
          "most positive*",
          "healthy",
          "rare",
          "false positive*",
        ],
        [
          "A second positive changes the odds a lot",
          "second test",
          "again",
          "another test",
          "test again",
          "two",
          "more sure",
          "evidence",
        ],
      ],
      model:
        "The disease is so rare that most positive results come from healthy people. So you're still probably fine. But the odds did go up, and if a second test is also positive, a false alarm becomes much less likely.",
    },
  }),
];
