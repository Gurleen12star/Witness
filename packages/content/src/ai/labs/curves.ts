import { formula, list, p, tip, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** One formula each, moved by hand: chance, learning, language models and running them. */
export const curveLabs = [
  labModule("growth", {
    theory: [
      p(
        "Add ₹10 a day to ₹100 and after 20 days you have ₹300. Add **10%** a day and you have ₹673. Adding gives a straight line. Multiplying gives a curve that begins quietly and then runs away.",
      ),
      p(
        "You meet it everywhere in machine learning: errors that shrink by 3% each round, a signal that passes through 50 layers, costs that grow with each user.",
      ),
      formula("after = start · (1 + r)^{steps}"),
      tip(
        "The rule of 70: divide 70 by the per cent, and you have the steps until it doubles. At 7%, that's 10 steps.",
      ),
      warn(
        "Small changes in the rate make huge changes in the end. 5% and 6% look alike for ten steps, and are far apart after a hundred.",
      ),
    ],
    goal: "Find a growth where the start has doubled after exactly 10 steps. Then make it shrink.",
    meaning: [
      ["Orange curve", "Multiplied by the same number at each step."],
      ["Dashed line", "The same amount added each step instead."],
      ["Doubles every", "How many steps it takes to have twice as much."],
    ],
    challenge: "Set the growth so that it takes between 9 and 11 steps to double.",
    code: `
value = 100.0
for step in range(1, 21):
    value *= 1.10
    if step % 5 == 0:
        print(step, round(value, 1))
print("only added:", 100 + 20 * 10)
`,
    prompt: "Change 1.10 to 0.90. After how many steps is half of it left?",
    read: {
      ask: "Your error is 40% and falls by 10% of itself each week. Someone says it's 0 after ten weeks. What's wrong?",
      points: [
        [
          "It multiplies, so each step is smaller",
          "multipl*",
          "smaller",
          "of itself",
          "less each",
          "0.9",
        ],
        ["It never reaches zero", "never", "not zero", "about 14", "14%", "still"],
      ],
      model:
        "The 10% are taken from what's left, so each step is smaller than the last. After ten weeks 0.9^10 is left, about 35% of it, so the error is still 14%. It never reaches zero.",
    },
    quiz: [
      [
        "Something grows by 7% a step. When has it about doubled?",
        ["After 7 steps", "After 10 steps", "After 14 steps", "After 70 steps"],
        1,
        "70 ÷ 7 = 10.",
      ],
      [
        "Which of these multiplies?",
        [
          "Paying ₹50 a day",
          "A signal passed through layers that each weaken it by 5%",
          "Reading one page an hour",
          "Counting rows",
        ],
        1,
        "Each layer takes a share of what arrives, so the shares multiply.",
      ],
    ],
    explain: {
      ask: "Explain to a friend why a small daily improvement can matter so much after a year.",
      points: [
        ["Each day builds on the last", "builds on", "on top", "already", "previous", "multipl*"],
        ["Small rates add up to large differences", "large", "huge", "far", "much more", "times"],
      ],
      model:
        "Each day builds on what the last one left, so it multiplies. 1% a day is 38 times as much after a year, and not 3.65 times. The difference is hardly visible at first and huge at the end.",
    },
  }),
  labModule("log-scale", {
    theory: [
      p(
        "How often can you halve 1,000 until 1 is left? About ten times. That number is the **logarithm** with base 2: log₂ 1000 ≈ 10.",
      ),
      p(
        "So a log counts steps of multiplying. Doubling the input adds just one more step. That's why a search in a sorted list of a million names needs only 20 looks.",
      ),
      formula("\\log_2 x = y \\iff 2^y = x"),
      p(
        "Logs also turn products into sums: log(a·b) = log a + log b. Models use it all the time, since multiplying a thousand small chances gives 0 on a computer, and adding their logs doesn't.",
      ),
      warn(
        "There's no log of 0 or of a negative number. In code, that's `-inf` or an error, and often the reason for a `nan`.",
      ),
    ],
    goal: "Move x from 100 to 200 and to 400. How much does log₂ change each time?",
    meaning: [
      ["The curve", "Rises quickly at first, and then hardly at all."],
      [
        "log₂, log₁₀, ln",
        "The same idea with steps of 2, 10 and 2.718. They only differ by a fixed factor.",
      ],
      ["log₂ of 2x", "Always exactly one more."],
    ],
    challenge: "Find the x whose log₂ is 8. Check: how often can you halve it?",
    code: `
from math import log, log2

for x in (1, 2, 1000, 1_000_000):
    print(x, round(log2(x), 2))

chances = [0.01] * 200
product = 1.0
for c in chances:
    product *= c
print("product:", product)
print("sum of logs:", round(sum(log(c) for c in chances), 1))
`,
    prompt: "Why does the product become exactly 0.0, though no chance is 0?",
    read: {
      ask: "A chart of users has a log scale. The line is straight. What does it mean?",
      points: [
        [
          "It grows by the same factor each step",
          "same factor",
          "same per cent",
          "same percentage",
          "multipl*",
          "doubl*",
          "times",
        ],
        [
          "That's not the same number of users each step",
          "not the same number",
          "faster",
          "more and more",
          "exponential*",
          "not steady",
          "accelerat*",
        ],
      ],
      model:
        "On a log scale, equal distances are equal factors. So a straight line means that the users grow by the same per cent each month. The number of new users gets larger and larger, it's exponential.",
    },
    quiz: [
      ["What's log₂ 32?", ["4", "5", "16", "64"], 1, "2 · 2 · 2 · 2 · 2 = 32: five times."],
      [
        "Why add logs of chances instead of multiplying the chances?",
        [
          "It's more exact by nature",
          "The product gets so small that the computer rounds it to 0",
          "Logs are always positive",
          "It saves memory",
        ],
        1,
        "200 chances of 0.01 give 10⁻⁴⁰⁰, which no usual number can hold.",
      ],
    ],
    explain: {
      ask: "Explain why finding a name among a million sorted names takes only about 20 looks.",
      points: [
        ["Each look halves what's left", "half", "halve*", "halving"],
        ["You can halve a million only about 20 times", "20", "twenty", "log*"],
      ],
      model:
        "You look in the middle and throw away the half where the name can't be. Each look halves what's left. A million can be halved about 20 times until one is left, and that's log₂ of a million.",
    },
  }),
  labModule("expected-value", {
    theory: [
      p(
        "A game: with a chance of 30% you win ₹200, else you lose ₹100. Would you play a hundred times? Don't ask how it feels. Work out the average.",
      ),
      formula("E = p \\cdot win - (1-p) \\cdot lose"),
      p(
        "Here it's 0.3 · 200 − 0.7 · 100 = −₹10. You'll win sometimes, and lose about ₹1,000 in a hundred games.",
      ),
      p(
        "Models make such bets all day. Send the discount or not? Check this payment or not? Multiply each result by its chance, add up, choose the larger one.",
      ),
      warn(
        "The average only counts if you play often and can afford to lose. For something you do once, look at the worst case as well.",
      ),
    ],
    goal: "Make the game fair. How many ways of doing it can you find?",
    meaning: [
      ["The line", "The average for each game, for every chance."],
      ["Fair at a chance of", "Where the line crosses zero: lose ÷ (win + lose)."],
      ["After 100 games", "About what you'll have won or lost."],
    ],
    challenge: "Set win ₹400 and lose ₹100. What's the smallest chance at which it still pays?",
    code: `
import random

random.seed(1)
win, lose, chance = 200, 100, 0.3

print("worked out:", chance * win - (1 - chance) * lose)
games = [win if random.random() < chance else -lose for _ in range(100_000)]
print("played    :", round(sum(games) / len(games), 2))
print("ten games :", sum(games[:10]) / 10)
`,
    prompt: "Look at ten games only. Why is that so far from the average?",
    read: {
      ask: "Calling a customer costs ₹20. One in ten buys for a gain of ₹150. Is the call worth it, and what would you still ask?",
      points: [
        ["The average is minus 5", "-5", "−5", "minus 5", "lose", "not worth", "15"],
        [
          "Call only those who are more likely to buy",
          "likely",
          "some customers",
          "choose",
          "select*",
          "better chance",
          "above",
          "who",
        ],
      ],
      model:
        "On average, a call brings 0.1 · 150 = ₹15 and costs ₹20, so minus ₹5. It isn't worth calling everyone. But customers aren't alike: for those with a chance above 20 in 150, about 13%, it pays. So I'd ask who's more likely to buy.",
    },
    quiz: [
      [
        "Win ₹50 with a chance of 0.5, else lose ₹50. The expected value is …",
        ["₹50", "₹25", "₹0", "−₹50"],
        2,
        "0.5 · 50 − 0.5 · 50 = 0.",
      ],
      [
        "A check costs ₹10, and a missed fraud ₹1,000. From which risk is a check worth it?",
        ["50%", "10%", "1%", "0.1%"],
        2,
        "At 1%, the expected loss is ₹10, just the price of the check.",
      ],
    ],
    explain: {
      ask: "Someone wins a game with a bad expected value and says your sum is wrong. What do you answer?",
      points: [
        ["One game says little", "one", "single", "luck", "once"],
        ["The sum is about many games", "many", "long run", "average", "often", "hundred"],
      ],
      model:
        "The sum doesn't say that you always lose. It says what happens on average over many games. One win is luck. Whoever plays a hundred times will find out that the sum was right.",
    },
  }),
  labModule("poisson", {
    theory: [
      p(
        "Your server gets 3 requests a minute on average. Do you plan for 3? Then you're overrun in a third of all minutes. Things that arrive by themselves come in bunches, without any reason.",
      ),
      p(
        "If people arrive independently of each other, the number in a minute follows the **Poisson** pattern. It has a single setting: the average.",
      ),
      formula("P(k) = \\frac{\\lambda^k e^{-\\lambda}}{k!}"),
      p(
        "The spread grows with the root of the average. With 100 a minute, 120 is already rare. With 4 a minute, 8 is nothing special. Large services have it easier.",
      ),
      warn(
        "It only holds if arrivals don't influence each other. After a message to all users, everyone comes at once.",
      ),
    ],
    goal: "Keep the average at 3. How many must you be able to handle so that only one minute in a hundred is too full?",
    meaning: [
      ["Bars", "How often a minute brings exactly this many."],
      ["Orange", "Minutes with more than you can handle."],
      ["Quiet minutes", "Even on a busy day, some bring nobody."],
    ],
    challenge: "With 6 a minute, find how many you need so that under 2% are too full.",
    code: `
import random

random.seed(4)


def arrivals(rate, minutes):
    counts = [0] * minutes
    for _ in range(rate * minutes):
        counts[random.randrange(minutes)] += 1
    return counts


counts = arrivals(3, 10_000)
print("average:", sum(counts) / len(counts), "most:", max(counts))
print("more than 5:", sum(c > 5 for c in counts) / len(counts))
`,
    prompt: "Nobody planned the busiest minute. Where does it come from?",
    read: {
      ask: "Two complaints a day are normal. Yesterday there were five. The boss wants a crisis meeting. What do you say?",
      points: [
        [
          "Five can happen by chance",
          "chance",
          "happens",
          "by itself",
          "normal",
          "5%",
          "luck",
          "random",
        ],
        [
          "Watch whether it stays high",
          "watch",
          "tomorrow",
          "several days",
          "again",
          "in a row",
          "wait",
        ],
      ],
      model:
        "With two a day on average, five or more come up by chance on about one day in twenty. So once a month that's normal. I'd read the five and watch the next days. If it stays high for several days in a row, something's wrong.",
    },
    quiz: [
      [
        "Which of these follows a Poisson pattern best?",
        [
          "Requests a minute from many independent people",
          "Your height each year",
          "Trains by timetable",
          "Messages after a mass mail",
        ],
        0,
        "Many people who don't influence each other: that's exactly the condition.",
      ],
      [
        "You have 100 arrivals a minute on average. What's a usual spread?",
        ["About ±1", "About ±10", "About ±50", "About ±100"],
        1,
        "The root of 100 is 10.",
      ],
    ],
    explain: {
      ask: "Why isn't it enough to plan for the average number of requests?",
      points: [
        ["Some minutes bring many more", "more", "bunch*", "some minutes", "busy", "peak"],
        [
          "Then people wait or the server fails",
          "wait*",
          "fail*",
          "queue",
          "line",
          "overload*",
          "slow",
        ],
      ],
      model:
        "The average hides that some minutes bring twice as many. If I plan for the average, the server is overloaded in a large share of the minutes, and people wait or get errors.",
    },
  }),
  labModule("correlation", {
    theory: [
      p(
        "Taller people are heavier, mostly. Not all of them. **Correlation** says in one number how closely two things follow a line together: +1 exactly together, −1 exactly opposite, 0 no line at all.",
      ),
      p(
        "Square it, and you know how much of the ups and downs the line explains. With r = 0.7 it's about half. With r = 0.3, only 9%.",
      ),
      list([
        "r says how **tight** the cloud is, and not how steep.",
        "It only sees straight lines. Dots on a circle have r = 0.",
        "One wild dot can create or destroy it. Look at the picture.",
      ]),
      warn(
        "Together doesn't mean “because of”. Ice cream sales and sunburn rise together, and neither causes the other. The sun does.",
      ),
    ],
    goal: "Guess first: how does a cloud with r = 0.5 look? Then set it.",
    meaning: [
      ["Dots", "60 made-up pairs."],
      ["The line", "The best straight guess for one from the other."],
      ["r²", "The share of the ups and downs that the line explains."],
    ],
    challenge: "Find the r at which the line explains just half of the spread.",
    code: `
import numpy as np

rng = np.random.default_rng(3)
x = rng.normal(size=500)
noise = rng.normal(size=500)

for r in (0.9, 0.5, 0.0):
    y = r * x + np.sqrt(1 - r**2) * noise
    print(r, "measured:", round(np.corrcoef(x, y)[0, 1], 2))

circle = np.linspace(0, 2 * np.pi, 200)
print("circle:", round(abs(np.corrcoef(np.cos(circle), np.sin(circle))[0, 1]), 2))
`,
    prompt: "The circle has a clear pattern. Why is its correlation 0?",
    read: {
      ask: "Students who use the app more have better marks: r = 0.4. The ad says “The app improves your marks”. What do you think?",
      points: [
        [
          "It may be the other way round or a third cause",
          "motivat*",
          "other way",
          "third",
          "already good",
          "ambitious",
          "diligent",
          "another reason",
        ],
        ["It explains only a small part", "16%", "only", "16", "small", "weak", "little", "part"],
      ],
      model:
        "The two go together, but that doesn't show that the app is the reason. Motivated students may use it more and would have good marks anyway. And r = 0.4 explains only 16% of the differences. An experiment would be needed.",
    },
    quiz: [
      [
        "r = −0.9 means …",
        [
          "hardly any connection",
          "a tight one: one up, the other down",
          "a mistake in the sum",
          "90% of values are negative",
        ],
        1,
        "The sign gives the direction, the size how tight it is.",
      ],
      ["r = 0.6. How much does the line explain?", ["60%", "36%", "6%", "40%"], 1, "0.6² = 0.36."],
    ],
    explain: {
      ask: "Explain with an example of your own why two things can go together without one causing the other.",
      points: [
        [
          "Name something behind both",
          "both",
          "third",
          "season",
          "weather",
          "age",
          "summer",
          "because",
          "behind",
        ],
        [
          "Neither causes the other",
          "neither",
          "not cause*",
          "doesn't cause",
          "not the reason",
          "without",
        ],
      ],
      model:
        "Towns with more fire engines have more fires. The engines don't cause the fires. Behind both stands the size of the town: large towns have more of everything. So neither causes the other.",
    },
  }),
  labModule("confidence-interval", {
    theory: [
      p(
        "You ask 100 students, and 50 like the new app. Is it exactly half of all 5,000? Surely not. Ask another hundred, and it'll be 46 or 53. The **confidence interval** says how far off you could be.",
      ),
      formula("p \\pm 1.96 \\sqrt{\\frac{p(1-p)}{n}}"),
      p(
        "With 100 people it's ± 10 points. To halve that you need **four times** as many, since the number stands under a root.",
      ),
      p(
        "“95%” means: if you did the whole survey again and again, the interval would hold the truth in 95 of 100 cases.",
      ),
      warn(
        "The interval only knows about chance. If you asked only your friends, it's narrow and wrong all the same.",
      ),
    ],
    goal: "Get the interval below ± 3 points. How many people does that take?",
    meaning: [
      ["Orange line", "What you measured."],
      ["Dashed lines", "Between them lies the truth, most of the time."],
      ["With four times as many", "The span halves."],
    ],
    challenge:
      "Set the share to 10%. Does it take more or fewer people than at 50% to reach ± 3 points?",
    code: `
from math import sqrt


def interval(yes, asked):
    p = yes / asked
    half = 1.96 * sqrt(p * (1 - p) / asked)
    return round(p - half, 3), round(p + half, 3)


print(interval(50, 100))
print(interval(200, 400))
print(interval(530, 1000), interval(500, 1000))
`,
    prompt: "Do the last two intervals overlap? What does that tell you about 53% against 50%?",
    read: {
      ask: "Model A gets 82 of 100 questions right, model B 78 of 100. A colleague wants to switch to A. What do you say?",
      points: [
        ["The spans are about 8 points either way", "8", "points", "wide", "overlap*", "interval"],
        [
          "So it could be chance, test with more",
          "chance",
          "more questions",
          "luck",
          "not sure",
          "larger",
          "don't know",
        ],
      ],
      model:
        "With 100 questions, each number is only good to about 8 points either way, so the two intervals overlap a lot. The difference could easily be chance. I'd test both with many more questions before switching.",
    },
    quiz: [
      [
        "You want half the span. How many more people do you need?",
        ["Twice as many", "Four times as many", "Ten more", "None, just another formula"],
        1,
        "The number of people stands under a root.",
      ],
      [
        "When is the span the widest?",
        ["At 5%", "At 50%", "At 95%", "It's always the same"],
        1,
        "p · (1 − p) is largest at one half.",
      ],
    ],
    explain: {
      ask: "A survey with 50,000 readers of a sports site says 91% love cricket, ± 0.2 points. Why is that number still useless for the whole country?",
      points: [
        [
          "Only sports readers were asked",
          "sports",
          "readers",
          "only",
          "not everyone",
          "certain people",
        ],
        [
          "The span only covers chance, not a lopsided choice",
          "chance",
          "bias*",
          "lopsided",
          "wrong people",
          "doesn't cover",
          "narrow",
        ],
      ],
      model:
        "It only asked readers of a sports site, and they like cricket more than others. The span of 0.2 points covers only chance. It says nothing about having asked the wrong people.",
    },
  }),
  labModule("p-value", {
    theory: [
      p(
        "You change a button and 3% more people click. Did the button do it, or was it luck? First imagine that the button does **nothing**. How often would chance alone give a result this far off? That's the **p-value**.",
      ),
      p(
        "If it would happen in 40% of all tries, your result is no evidence. If it would happen in 1 of 1,000, chance is a poor explanation.",
      ),
      list([
        "Small p: such a result would be surprising if nothing were going on.",
        "Below 0.05 is a habit, not a law of nature.",
        "p says nothing about how **large** the effect is.",
      ]),
      warn(
        "p isn't the chance that you're wrong. And if you try 20 things that do nothing, one of them will probably show p < 0.05.",
      ),
    ],
    goal: "Find how far off a result has to be for p to fall below 0.05.",
    meaning: [
      ["The bell", "What chance alone gives, if there's no real difference."],
      ["Orange area", "Results at least as far off as yours, on one side."],
      ["Both sides", "Twice that, since you'd have been surprised by the other direction too."],
    ],
    challenge: "Find the distance at which chance does it only once in 1,000 tries.",
    code: `
import random

random.seed(2)


def one_test(people=200):
    """Two groups with no difference at all."""
    a = sum(random.random() < 0.5 for _ in range(people)) / people
    b = sum(random.random() < 0.5 for _ in range(people)) / people
    return abs(a - b) / (2 * 0.25 / people) ** 0.5


tests = [one_test() for _ in range(2000)]
print("“significant” though nothing is going on:", sum(z > 1.96 for z in tests) / len(tests))
`,
    prompt: "Change 1.96 to 3. How many false alarms are left?",
    read: {
      ask: "A team tested 20 colours of a button. One had p = 0.04. They want to announce it. What do you tell them?",
      points: [
        [
          "With 20 tries, one such result is expected by chance",
          "20",
          "expected",
          "by chance",
          "one of",
          "luck",
          "many",
        ],
        [
          "Test that colour again on new people",
          "again",
          "repeat",
          "new",
          "second test",
          "confirm*",
        ],
      ],
      model:
        "If no colour does anything, one in twenty still shows p below 0.05. With 20 tries, that's just what you'd expect by chance. I'd test this one colour again with new people. If it holds, announce it.",
    },
    quiz: [
      [
        "p = 0.03 means …",
        [
          "There's a 3% chance that the idea is wrong",
          "If there were no effect, a result this far off would come up in 3% of tries",
          "The effect is 3%",
          "97% of people liked it",
        ],
        1,
        "It always starts from “if nothing were going on”.",
      ],
      [
        "A million users, p < 0.0001, and 0.01% more clicks. What does it mean?",
        ["A huge effect", "Real, and too small to matter", "A mistake", "Chance"],
        1,
        "With many people, even tiny effects are certain. Certain isn't important.",
      ],
    ],
    explain: {
      ask: "Explain “p = 0.4” to a boss who's sure that the change worked.",
      points: [
        [
          "Chance alone does it in 4 of 10 tries",
          "4 of 10",
          "40%",
          "chance",
          "four of ten",
          "often",
        ],
        [
          "That doesn't prove it's useless either",
          "doesn't prove",
          "not prove",
          "don't know",
          "no evidence",
          "more people",
          "longer",
        ],
      ],
      model:
        "Even if the change does nothing, we'd see a difference like this in 4 of 10 tries, just by chance. So we have no evidence that it works. That doesn't prove it's useless. We'd need more people to know.",
    },
  }),
  labModule("entropy", {
    theory: [
      p(
        "“The sun rose today” tells you nothing: you knew it. “It snowed in Chennai” tells you a lot. **Information** is surprise, and entropy is the average surprise.",
      ),
      formula("H = -\\sum p \\log_2 p"),
      p(
        "A fair coin has 1 bit: each toss answers one yes-or-no question. A coin that shows heads 99% of the time has 0.08 bits. You know the answer already.",
      ),
      p(
        "Decision trees choose the question that lowers entropy the most. Language models are trained to be surprised as little as possible. Zip files use it to save space.",
      ),
      tip("With 8 equally likely answers it's 3 bits: three yes-or-no questions are enough."),
    ],
    goal: "Where is the entropy largest? Where is it exactly half a bit?",
    meaning: [
      ["The curve", "Average surprise for each coin."],
      ["Surprise at heads", "How much you learn if heads comes. The rarer, the more."],
      ["1,000 tosses fit into", "The smallest file that can hold them."],
    ],
    challenge: "Find a coin whose 1,000 tosses fit into 500 bits.",
    code: `
from collections import Counter
from math import log2


def entropy(items):
    counts = Counter(items)
    return -sum(c / len(items) * log2(c / len(items)) for c in counts.values())


print(entropy("HTHTHHTT"))
print(round(entropy("HHHHHHHT"), 2))
print(round(entropy("banana"), 2), "bits for each letter")
`,
    prompt: "Try a word with all different letters. What do you notice?",
    read: {
      ask: "A question splits 100 patients: on the left all are ill, on the right all are healthy. Before, it was half and half. What happened to the entropy, and is it a good question?",
      points: [
        ["It went from 1 to 0", "0", "zero", "from 1", "all of it", "nothing left"],
        [
          "It's the best question there is",
          "better one",
          "doubt",
          "best",
          "perfect",
          "good",
          "no doubt",
          "certain",
        ],
      ],
      model:
        "Before, it was 1 bit: half and half, so nobody could guess. Afterwards both sides are pure, so the entropy is 0. The question took away all doubt. A better one doesn't exist.",
    },
    quiz: [
      [
        "Which has the most entropy?",
        ["A die", "A fair coin", "A coin with two heads", "A die that always shows 6"],
        0,
        "Six equally likely results: about 2.58 bits.",
      ],
      [
        "Something has a chance of 1/8. How large is the surprise?",
        ["1/8 bit", "1 bit", "3 bits", "8 bits"],
        2,
        "log₂ 8 = 3.",
      ],
    ],
    explain: {
      ask: "Why can a file of random letters hardly be zipped, and a novel can?",
      points: [
        [
          "Random letters can't be guessed",
          "guess*",
          "surprise",
          "random",
          "no pattern",
          "entropy",
        ],
        [
          "In a novel, you often know what comes next",
          "next",
          "pattern",
          "repeat*",
          "predict*",
          "know",
        ],
      ],
      model:
        "In a novel, you can often guess the next letter: after “q” comes “u”. So each letter brings little that's new and can be written shorter. Random letters can't be guessed. Each one is a full surprise, and nothing can be left out.",
    },
  }),
  labModule("cross-entropy", {
    theory: [
      p(
        "A model says: “cat, 90%”. If it's right, good. If it was a dog, being so sure should hurt. **Cross-entropy** is that punishment: minus the log of the chance it gave to the right answer.",
      ),
      formula("loss = -\\ln(p_{right})"),
      list(["Gave 100%: loss 0.", "Gave 50%: loss 0.69.", "Gave 1%: loss 4.6."]),
      p(
        "Compare the dashed curve. Squared error never goes above 1, so a hopelessly wrong model hardly gets a push. Cross-entropy pushes the harder, the more wrong it is.",
      ),
      warn(
        "If the model gives exactly 0 to the right answer, the loss is infinite. Libraries work with logs all the way to avoid that.",
      ),
    ],
    goal: "Compare both curves at 5%. Which one gives the model a reason to change?",
    meaning: [
      ["Orange", "The loss for the chance given to the right answer."],
      ["Dashed", "Squared error on the same answer."],
      ["Push of the gradient", "How strongly the model is told to correct itself: 1 ÷ p."],
    ],
    challenge: "Find the chance at which the loss is just 1.",
    code: `
from math import log


def loss(chances, right):
    return -log(chances[right])


print("sure and right :", round(loss({"cat": 0.9, "dog": 0.1}, "cat"), 3))
print("sure and wrong :", round(loss({"cat": 0.9, "dog": 0.1}, "dog"), 3))
print("no idea        :", round(loss({"cat": 0.5, "dog": 0.5}, "dog"), 3))
`,
    prompt: "With 1,000 possible words and no idea, what's the loss? Try log(1000).",
    read: {
      ask: "A new classifier with 10 classes starts with a loss of 2.3. Is something broken?",
      points: [
        [
          "No, that's guessing evenly among ten",
          "guess*",
          "evenly",
          "ten",
          "no idea",
          "1/10",
          "ln 10",
          "log(10)",
        ],
        ["It should fall from there", "fall", "go down", "decrease", "training", "lower"],
      ],
      model:
        "No. −ln(1/10) is 2.3, so the model gives each of the ten classes the same chance: it has no idea yet. That's just right for a start. From there it should fall. If it starts far above, something's wrong.",
    },
    quiz: [
      [
        "Which mistake costs the most?",
        [
          "40% for the right answer",
          "10% for the right answer",
          "1% for the right answer",
          "All the same",
        ],
        2,
        "−ln 0.01 = 4.6. The surer and wronger, the more.",
      ],
      [
        "Why not simply count right and wrong?",
        [
          "It's hard to count",
          "Counting has no slope, so nothing tells the weights which way to go",
          "It's always 0",
          "It needs more memory",
        ],
        1,
        "From 40% to 45%, the count doesn't change. The loss does.",
      ],
    ],
    explain: {
      ask: "Two models are both right 80% of the time. One has a much lower loss. What's the difference?",
      points: [
        ["How sure they are", "sure", "confiden*", "chances", "certain"],
        [
          "The better one is unsure when it's wrong",
          "unsure",
          "when wrong",
          "when it's wrong",
          "less sure",
          "careful",
          "honest",
        ],
      ],
      model:
        "They differ in how sure they are. The one with the lower loss gives high chances when it's right and is unsure when it's wrong. The other one is wrong with full confidence.",
    },
  }),
  labModule("kl-divergence", {
    theory: [
      p(
        "The truth: 60% choose A, 30% B, 10% C. Your model believes something else. How wrong is it, as **one** number? That's what KL divergence measures: how much more surprised you are, on average, because you believed the model.",
      ),
      formula("KL(P \\| Q) = \\sum p \\log_2 \\frac{p}{q}"),
      p(
        "It's 0 only if both are the same, and never negative. It isn't a distance: the way there and the way back differ.",
      ),
      p(
        "It's used to keep a tuned model close to the old one, to teach a small model from a large one, and to notice when today's data drifts away from last month's.",
      ),
      warn(
        "If the model says 0% for something that does happen, KL is infinite. So never give an exact 0.",
      ),
    ],
    goal: "Bring the model as close to the truth as you can. What are its three chances then?",
    meaning: [
      ["Grey bars", "What's true."],
      ["Orange bars", "What the model believes."],
      ["Two numbers", "The same pair seen from both sides, and they aren't equal."],
    ],
    challenge: "Get the KL below 0.01 bits.",
    code: `
from math import log2


def kl(p, q):
    return sum(a * log2(a / b) for a, b in zip(p, q) if a > 0)


truth = [0.6, 0.3, 0.1]
even = [1 / 3] * 3
sure = [0.98, 0.01, 0.01]
print("even:", round(kl(truth, even), 3), " back:", round(kl(even, truth), 3))
print("sure:", round(kl(truth, sure), 3), " back:", round(kl(sure, truth), 3))
`,
    prompt: "Which is worse, a model with no idea or one that's sure of A? Why?",
    read: {
      ask: "You tune a model to be friendlier and add a KL penalty towards the old model. What is it for?",
      points: [
        [
          "It keeps the new one close to the old",
          "close",
          "near",
          "not too far",
          "stay*",
          "similar",
        ],
        [
          "So it doesn't forget what it could do",
          "forget*",
          "lose",
          "break",
          "nonsense",
          "unlearn",
          "cheat*",
          "still",
        ],
      ],
      model:
        "The penalty grows when the new model's chances move away from the old one's. So it changes only as much as it has to and stays close. Otherwise it could forget what it knew, or find silly tricks to look friendly.",
    },
    quiz: [
      [
        "KL is 0. What do you know?",
        [
          "The model is useless",
          "Both have exactly the same chances",
          "The model is always right",
          "There's too little data",
        ],
        1,
        "Only then is there no extra surprise.",
      ],
      [
        "Why isn't it called a distance?",
        [
          "It can be negative",
          "There and back give different numbers",
          "It has no unit",
          "It's only for coins",
        ],
        1,
        "KL(P‖Q) and KL(Q‖P) usually differ.",
      ],
    ],
    explain: {
      ask: "Why is it worse to be sure of something wrong than to have no idea? Use KL or surprise in your answer.",
      points: [
        ["Rare events then surprise you a lot", "surpris*", "shock*", "unexpected"],
        [
          "Because you gave them hardly any chance",
          "hardly any",
          "1%",
          "small chance",
          "gave",
          "low chance",
          "nearly 0",
        ],
      ],
      model:
        "If I'm sure of A, I give B and C hardly any chance. When they happen, and they do in 4 of 10 cases, I'm hugely surprised each time. Someone with no idea is a little surprised always, but never that much.",
    },
  }),
  labModule("learning-curve", {
    theory: [
      p(
        "Your model isn't good enough. Should you collect more data, or build a larger model? Guessing costs months. Two curves tell you: the error on the **training** examples and on **new** ones, for more and more data.",
      ),
      list([
        "**Far apart**: it learns by heart. More data helps, or a simpler model.",
        "**Close together, and too high**: it can't do better. More data won't help. It needs a larger model or better features.",
      ]),
      p(
        "Training error rises with more data, since it gets harder to learn everything by heart. Error on new examples falls. They meet at the best this model can do.",
      ),
      tip("You don't need new data to draw it. Train on 10%, 20%, 50% and 100% of what you have."),
    ],
    goal: "Take a small model and give it more and more data. When does it stop helping?",
    meaning: [
      ["Orange", "Error on examples it has never seen. That's the one that counts."],
      ["Blue", "Error on its own training examples."],
      ["Dashed", "The best this size of model can do."],
    ],
    challenge: "With 500 examples, find the size of the model with the lowest error on new ones.",
    code: `
import numpy as np

rng = np.random.default_rng(0)
truth = lambda x: np.sin(3 * x)
test_x = np.linspace(-1, 1, 200)

for n in (10, 30, 100, 1000):
    x = rng.uniform(-1, 1, n)
    y = truth(x) + rng.normal(0, 0.2, n)
    w = np.polyfit(x, y, 7)
    train = np.mean((np.polyval(w, x) - y) ** 2)
    new = np.mean((np.polyval(w, test_x) - truth(test_x)) ** 2) + 0.04
    print(f"{n:>5}  training {train:.3f}  new {new:.3f}")
`,
    prompt: "Change the 7 to 1. Does more data still help?",
    read: {
      ask: "Training error 2%, error on new examples 19%, with 1,000 examples. Someone offers to label 4,000 more. Yes or no?",
      points: [
        ["Yes, the gap is large", "yes", "gap", "far apart", "by heart", "overfit*"],
        ["More data closes the gap", "close*", "more data", "smaller", "helps"],
      ],
      model:
        "Yes. The gap between 2% and 19% is large: it knows its training examples by heart. More data makes that harder and closes the gap. If both were at 19%, I'd say no.",
    },
    quiz: [
      [
        "Training error 18%, new examples 19%. What helps most?",
        ["More data", "A larger model or better features", "A simpler model", "Fewer examples"],
        1,
        "The two are close, so it's already doing the best it can.",
      ],
      [
        "Why does the training error rise with more data?",
        [
          "The model gets worse",
          "More examples are harder to learn by heart",
          "The data get dirtier",
          "It doesn't",
        ],
        1,
        "Ten dots fit onto a curve easily. A thousand don't.",
      ],
    ],
    explain: {
      ask: "How would you decide in one afternoon whether to pay for more data?",
      points: [
        ["Train on parts of the data", "part*", "10%", "half", "less", "fraction", "50%"],
        [
          "See whether the error on new examples is still falling",
          "still falling",
          "falls",
          "flat",
          "goes down",
          "curve",
          "improve*",
        ],
      ],
      model:
        "I'd train the same model on 10%, 25%, 50% and all of my data and look at the error on new examples. If it's still falling at the end, more data is worth it. If it's flat, I'd save the money.",
    },
  }),
  labModule("lr-schedule", {
    theory: [
      p(
        "The learning rate is the length of each step downhill. One fixed length is never right all the time: at first large steps are dangerous, later small ones are too slow, and at the end large ones jump over the goal.",
      ),
      list([
        "**Warm up**: a few hundred small steps, growing. The weights are still random, and the gradients are wild.",
        "**Full speed**: large steps, to cover ground.",
        "**Slow down**: smaller and smaller, to settle.",
      ]),
      formula("lr = \\tfrac12 \\, lr_{max} (1 + \\cos \\pi t)"),
      p(
        "The cosine is a smooth way down. A straight line works nearly as well. What matters is that it falls.",
      ),
    ],
    goal: "Set the warm-up to 0. What would the very first step look like?",
    meaning: [
      ["Orange", "The learning rate over the whole training."],
      ["Dashed", "One fixed rate, for comparison."],
      ["Halfway down", "The step at which it's at half of the highest."],
    ],
    challenge: "Find a warm-up so that the rate is at half of its highest exactly at step 60.",
    code: `
from math import cos, pi


def rate(step, highest=0.001, warm=10, total=100):
    if step < warm:
        return highest * (step + 1) / warm
    return highest * 0.5 * (1 + cos(pi * (step - warm) / (total - warm)))


for step in (0, 5, 10, 30, 55, 80, 99):
    print(step, f"{rate(step):.6f}", "#" * int(rate(step) * 40_000))
`,
    prompt: "What happens to the picture with warm=50? Would you want that?",
    read: {
      ask: "The loss falls well, then wobbles around 0.4 and doesn't get lower. The rate is fixed. What do you try first?",
      points: [
        [
          "Lower the rate towards the end",
          "rate fall",
          "fall towards",
          "lower",
          "smaller",
          "decay",
          "schedule",
          "reduce",
          "decrease",
        ],
        [
          "The steps are too large to settle",
          "too large",
          "jump*",
          "over",
          "settle",
          "overshoot*",
          "too big",
        ],
      ],
      model:
        "The steps are probably too large: it jumps over the lowest place again and again. I'd let the rate fall towards the end, for example with a cosine, so that it can settle.",
    },
    quiz: [
      [
        "Why warm up at all?",
        [
          "The computer has to get warm",
          "At first, the gradients are large and point in odd directions",
          "To save power",
          "So that it ends sooner",
        ],
        1,
        "Large steps in odd directions can ruin a network in the first minute.",
      ],
      [
        "What does the rate do at the end of a cosine schedule?",
        ["Goes up", "Stays", "Falls to nearly 0", "Jumps"],
        2,
        "Tiny steps let it settle.",
      ],
    ],
    explain: {
      ask: "Compare the learning rate over a training with parking a car.",
      points: [
        ["Quick on the road, slow near the goal", "slow*", "near", "close", "small", "carefully"],
        [
          "Too quick at the end means going past it",
          "past",
          "over",
          "miss",
          "hit",
          "too fast",
          "crash",
          "beyond",
        ],
      ],
      model:
        "You start gently, drive quickly on the open road, and get slower the nearer you are. If you came into the parking space at full speed, you'd go right past it. It's the same with the weights.",
    },
  }),
  labModule("class-imbalance", {
    theory: [
      p(
        "Two of 100 payments are fraud. A model that always says “fine” is **98% accurate**, and useless. When one kind is rare, accuracy says nothing.",
      ),
      p(
        "And there's a second trap. A test catches 90% of the frauds and accuses only 5% of honest people. Sounds good. But honest people are 49 times as many. So of 100 alarms, 73 are false.",
      ),
      list([
        "**Recall**: of the bad ones, how many were caught?",
        "**Precision**: of the alarms, how many were right?",
      ]),
      warn(
        "Always say how rare something is before you talk about accuracy. And compare with the silliest model: always the usual answer.",
      ),
    ],
    goal: "Keep the test as it is and make fraud rarer. Watch the alarms that are right.",
    meaning: [
      ["Accuracy", "Share of all answers that are right."],
      ["Accuracy of “all fine”", "What you get without any model."],
      ["Alarms that are right", "Precision. That's what the people who follow them up feel."],
    ],
    challenge: "With 1% truly bad, get at least half of the alarms right.",
    code: `
def alarms(people, bad_share, caught, accused):
    bad = people * bad_share
    right = bad * caught
    wrong = (people - bad) * accused
    return round(right), round(wrong), round(right / (right + wrong), 2)


for share in (0.5, 0.1, 0.02, 0.001):
    print(share, alarms(100_000, share, caught=0.9, accused=0.05))
`,
    prompt: "At 1 in 1,000, how low must `accused` be so that half of the alarms are right?",
    read: {
      ask: "“Our cancer test is 99% accurate!” One in 1,000 people tested is ill. What do you ask?",
      points: [
        [
          "How many ill people does it find",
          "recall",
          "ill people",
          "find",
          "catch*",
          "miss*",
          "sick",
        ],
        ["How many alarms are false", "false", "alarms", "healthy", "precision", "positive"],
        [
          "“Nobody is ill” is 99.9% accurate",
          "99.9",
          "nobody",
          "always",
          "saying no",
          "everyone healthy",
        ],
      ],
      model:
        "Saying that nobody is ill would be 99.9% accurate, so 99% says nothing. I'd ask how many of the ill people it finds, and how many healthy people get a false alarm. With one in 1,000 ill, most alarms are probably false.",
    },
    quiz: [
      [
        "1% are bad. A model is 99% accurate. Is it good?",
        [
          "Yes, very",
          "You can't tell: “always fine” reaches the same",
          "No, never",
          "Only with more data",
        ],
        1,
        "Compare with the silliest model first.",
      ],
      [
        "Bad ones get rarer, the test stays the same. Precision …",
        ["rises", "stays", "falls", "is always 0.9"],
        2,
        "Fewer true alarms, just as many false ones.",
      ],
    ],
    explain: {
      ask: "The fraud team says: “Most of your alarms are false, the model is broken.” Is it?",
      points: [
        ["Not necessarily, fraud is rare", "rare", "few", "2%", "not necessarily", "hardly any"],
        [
          "Even few mistakes on many honest people add up",
          "many honest",
          "add up",
          "honest",
          "even a small",
          "49",
          "outnumber",
        ],
      ],
      model:
        "Not necessarily. Fraud is so rare that even a small share of mistakes among the many honest people gives more false alarms than true ones. It may still find 90% of the frauds. We could raise the line, and then miss a few more.",
    },
  }),
  labModule("calibration", {
    theory: [
      p(
        "The weather report says 70% rain on ten days. If it rained on seven of them, you can trust its numbers. That's **calibration**: when it says 70%, it's right 70% of the time.",
      ),
      p(
        "Large networks are often too bold. They say 95% and are right in 80% of the cases. The answer may still be the best guess, but the number is a lie.",
      ),
      p(
        "The repair is surprisingly simple: divide the raw scores by one number, the **temperature**, before turning them into chances. You find it on examples that weren't used for training.",
      ),
      warn(
        "Temperature doesn't change which answer wins. Accuracy stays the same, only the confidence becomes honest.",
      ),
    ],
    goal: "Set the model to very bold. When it says 90%, how often is it right?",
    meaning: [
      ["Dashed diagonal", "An honest model: says 60%, is right 60% of the time."],
      ["Orange", "This model. Below the diagonal it promises too much."],
      ["Off by", "The gap at this point."],
    ],
    challenge: "Find the boldness at which 90% means exactly 90%.",
    code: `
import random

random.seed(5)
says, right = [], []
for _ in range(20_000):
    p = random.uniform(0.5, 1.0)
    says.append(p)
    right.append(random.random() < 0.5 + (p - 0.5) * 0.7)

for low in (0.5, 0.6, 0.7, 0.8, 0.9):
    here = [r for s, r in zip(says, right) if low <= s < low + 0.1]
    print(f"says {low:.0%} to {low + 0.1:.0%}: right in {sum(here) / len(here):.0%}")
`,
    prompt: "Is this model too bold or too shy? Change 0.7 to 1.0 and compare.",
    read: {
      ask: "Cases above 95% are approved by the machine, the rest goes to people. Why must the model be calibrated for that?",
      points: [
        [
          "Otherwise 95% isn't 95%",
          "trusts the number",
          "honest",
          "one in five",
          "isn't",
          "not 95",
          "really",
          "only 80",
          "lie",
          "wrong more",
        ],
        [
          "Then too many wrong ones slip through",
          "is wrong",
          "nobody looks",
          "slip",
          "too many",
          "wrong ones",
          "through",
          "mistakes",
          "unchecked",
        ],
      ],
      model:
        "The rule trusts the number. If the model says 95% and is right only in 80% of those cases, one in five approved cases is wrong and nobody looks at it. The line only makes sense if the numbers are honest.",
    },
    quiz: [
      [
        "It says 80% on 200 cases and is right on 120. It is …",
        ["calibrated", "too bold", "too shy", "broken"],
        1,
        "120 of 200 is 60%, and it promised 80%.",
      ],
      [
        "What does temperature scaling change?",
        [
          "Which class wins",
          "How sure it says it is",
          "The training data",
          "The size of the network",
        ],
        1,
        "All scores are divided by the same number, so the order stays.",
      ],
    ],
    explain: {
      ask: "How would you check with your own data whether a model's confidence is honest?",
      points: [
        [
          "Group answers by how sure it was",
          "group*",
          "bucket*",
          "between",
          "bin*",
          "all cases where",
        ],
        [
          "Compare with how often it was right",
          "how often",
          "right",
          "compare",
          "share",
          "correct",
        ],
      ],
      model:
        "I'd take a few thousand examples it wasn't trained on and group its answers by how sure it was: 50 to 60%, 60 to 70% and so on. In each group I'd count how often it was right. If both numbers agree, it's honest.",
    },
  }),
  labModule("expected-cost", {
    theory: [
      p(
        "Your model gives a risk between 0 and 1. From which risk do you raise the alarm? 0.5 is only right if both mistakes cost the same. They hardly ever do.",
      ),
      formula("line = \\frac{check}{check + miss}"),
      p(
        "If a false alarm costs ₹50 and a miss ₹500, the best line is 50 ÷ 550 = 0.09. So you act on a risk of 9%, because a miss hurts so much more.",
      ),
      p("If both cost the same, you're back at 0.5. That's where the habit comes from."),
      warn(
        "The formula needs honest risks. If the model says 0.1 and means 0.3, count the cost on real cases instead.",
      ),
    ],
    goal: "Leave the prices as they are and find the cheapest line by hand.",
    meaning: [
      ["The valley", "The average cost for each line. Too low: false alarms. Too high: misses."],
      ["Cheapest line", "Where the valley is deepest."],
      ["Its cost", "What you'd pay for each case at that line."],
    ],
    challenge: "Set the prices so that the cheapest line is 0.2.",
    code: `
import random

random.seed(3)
cases = [(r, random.random() < r) for r in (random.random() for _ in range(20_000))]
MISS, CHECK = 500, 50


def cost(line):
    return sum(CHECK if r >= line and not bad else MISS if r < line and bad else 0 for r, bad in cases) / len(cases)


for line in (0.02, 0.09, 0.2, 0.5):
    print(line, round(cost(line), 1))
`,
    prompt: "Swap the two prices. Where's the cheapest line now?",
    read: {
      ask: "A smoke detector goes off for burnt toast. Is its line badly chosen?",
      points: [
        [
          "A missed fire is far worse than a false alarm",
          "fire",
          "far worse",
          "miss*",
          "die",
          "death",
          "house",
        ],
        [
          "So a low line is right",
          "low",
          "right",
          "good",
          "sensitive",
          "on purpose",
          "better too often",
        ],
      ],
      model:
        "No. A false alarm costs a minute and some nerves, a missed fire may cost lives. So the line has to be very low, and burnt toast is the price for it. It's chosen well.",
    },
    quiz: [
      [
        "A miss costs 9 times as much as a false alarm. The best line is …",
        ["0.9", "0.5", "0.1", "0.01"],
        2,
        "1 ÷ (1 + 9) = 0.1.",
      ],
      [
        "Both cost the same. The best line is …",
        ["0", "0.5", "1", "it depends on the model"],
        1,
        "1 ÷ (1 + 1).",
      ],
    ],
    explain: {
      ask: "Why should the business and not the data scientist name the two prices?",
      points: [
        [
          "They know what a mistake really costs",
          "know",
          "really costs",
          "customers",
          "money",
          "reputation",
          "consequence*",
        ],
        [
          "The line follows from it by a formula",
          "follows",
          "formula",
          "calculate",
          "work out",
          "from the prices",
        ],
      ],
      model:
        "The business knows what a mistake really costs: lost customers, refunds, trouble with the law. A data scientist can only guess that. Once the two prices are there, the line follows from them by a formula.",
    },
  }),
  labModule("activations", {
    theory: [
      p(
        "A layer multiplies and adds. Two such layers in a row are just another multiply-and-add, and so are a hundred. Without something bent in between, a deep network is only a straight line. The **activation** is that bend.",
      ),
      list([
        "**ReLU**: negative becomes 0, the rest passes. Quick, and its slope is 1.",
        "**Sigmoid**: squeezes everything between 0 and 1. Good for a chance at the end.",
        "**GELU**: like ReLU with a soft corner. Used in many language models.",
      ]),
      p(
        "What matters for learning is the **slope**. Where the curve is flat, nothing flows back, and the weights before it don't learn.",
      ),
      warn(
        "The sigmoid's slope is at most 0.25. Ten in a row leave less than a millionth of the gradient.",
      ),
    ],
    goal: "Move the input to 5. Which of the curves still has a slope?",
    meaning: [
      ["Orange", "ReLU: 0 or the input itself."],
      ["Blue", "Sigmoid: between 0 and 1."],
      ["Slope", "How much a small change of the input changes the output."],
    ],
    challenge: "Find the input at which the sigmoid's slope is largest.",
    code: `
import numpy as np

x = np.array([-3.0, -0.5, 0.0, 0.5, 3.0])
relu = np.maximum(0, x)
sigmoid = 1 / (1 + np.exp(-x))
print("relu   ", relu)
print("sigmoid", sigmoid.round(3))
print("slope  ", (sigmoid * (1 - sigmoid)).round(3))

a, b = np.array([[2.0, 1.0], [0.0, 3.0]]), np.array([[1.0, -1.0], [2.0, 0.5]])
v = np.array([1.0, 2.0])
print("two layers without a bend:", b @ (a @ v), "= one layer:", (b @ a) @ v)
`,
    prompt: "Put `np.maximum(0, a @ v - 3)` between the layers. Are the two still equal?",
    read: {
      ask: "After some training, 40% of the ReLU neurons give 0 for every input. What happened, and does it matter?",
      points: [
        ["They only get negative inputs", "negative", "below 0", "below zero", "less than zero"],
        [
          "Their slope is 0, so they never learn again",
          "slope",
          "0",
          "never",
          "not learn",
          "dead",
          "stuck",
          "no gradient",
        ],
      ],
      model:
        "Their inputs are always negative, so they give 0. There the slope is 0 as well, so no gradient reaches them and they never recover. They're called dead neurons. Often a learning rate that was too high pushed them there. 40% of the network is wasted.",
    },
    quiz: [
      [
        "Why does a network need activations?",
        [
          "To save memory",
          "Without a bend, many layers are only one straight layer",
          "To make numbers positive",
          "For the loss",
        ],
        1,
        "Multiplying matrices gives just another matrix.",
      ],
      [
        "You want a chance between 0 and 1 at the end. You take …",
        ["ReLU", "sigmoid", "GELU", "nothing"],
        1,
        "It's the only one of these that stays between 0 and 1.",
      ],
    ],
    explain: {
      ask: "Why did ReLU replace the sigmoid inside deep networks?",
      points: [
        ["The sigmoid is flat at the ends", "flat", "0.25", "small slope", "saturat*", "tiny"],
        [
          "ReLU keeps its slope of 1, so gradients survive",
          "slope of 1",
          "1",
          "survive*",
          "full",
          "deep",
          "gradient*",
        ],
      ],
      model:
        "The sigmoid is flat at both ends and never has a slope above 0.25. Through many layers, hardly any gradient is left. ReLU has a slope of 1 wherever it's on, so the gradient survives, also in deep networks.",
    },
  }),
  labModule("weight-init", {
    theory: [
      p(
        "Before training, the weights are random numbers. How large should they be? It sounds like a detail, and it decides whether the network can learn at all.",
      ),
      p(
        "Each layer multiplies the size of the signal by some factor. With 0.8 and 50 layers, 0.00001 is left. With 1.2, it's 9,100. Only near 1 does the signal arrive.",
      ),
      formula("std = \\sqrt{\\frac{2}{n_{in}}}"),
      p(
        "This choice (He) keeps the size the same for layers with ReLU: the more inputs are added up, the smaller each weight has to be. For tanh, 1 stands in place of the 2 (Xavier).",
      ),
      warn(
        "Never start with all zeros. Then all neurons of a layer do the same and get the same gradient for ever.",
      ),
    ],
    goal: "With 50 layers, how far from 1 may the scale be before the signal is lost?",
    meaning: [
      ["The line", "Size of the signal, in powers of ten: −3 means a thousandth."],
      ["Dashed", "The same size as at the start."],
      ["Verdict", "Dies out, healthy, or blows up."],
    ],
    challenge: "Keep the signal between a tenth and ten times its size through all 50 layers.",
    code: `
import numpy as np

rng = np.random.default_rng(0)
for name, std in (("too small", 0.05), ("He", (2 / 256) ** 0.5), ("too large", 0.15)):
    x = rng.normal(size=256)
    for layer in range(30):
        x = np.maximum(0, rng.normal(0, std, (256, 256)) @ x)
    print(f"{name:<10} size after 30 layers: {np.sqrt(np.mean(x**2)):.2e}")
`,
    prompt: "He is √(2 ÷ 256). What happens if you leave out the 2?",
    read: {
      ask: "Your 40-layer network has a loss of `nan` after the first step. The data are fine. What do you look at first?",
      points: [
        [
          "Whether the signal blows up through the layers",
          "blow*",
          "explode*",
          "too large",
          "overflow",
          "size",
          "grows",
        ],
        [
          "The starting weights, or normalisation",
          "init*",
          "starting",
          "weights",
          "normali*",
          "he",
          "xavier",
          "smaller",
        ],
      ],
      model:
        "Probably the signal grows with each layer until it overflows. I'd print its size after each layer. If it grows, the starting weights are too large. The right initialisation, or a normalisation layer, repairs it.",
    },
    quiz: [
      [
        "Each layer multiplies by 0.9. After 50 layers there's about … left",
        ["90%", "45%", "0.5%", "0%"],
        2,
        "0.9^50 = 0.005.",
      ],
      [
        "Why not start with zeros?",
        [
          "It's too slow",
          "All neurons in a layer stay the same for ever",
          "The loss is 0",
          "Computers can't store zeros",
        ],
        1,
        "The same weights get the same gradient, so they never become different.",
      ],
    ],
    explain: {
      ask: "Explain with the game of whispers why starting weights matter in deep networks.",
      points: [
        [
          "Each one passes it on a little softer or louder",
          "softer",
          "louder",
          "quieter",
          "each",
          "passes",
          "whisper*",
        ],
        [
          "At the end, nothing or a scream arrives",
          "nothing",
          "scream",
          "shout",
          "end",
          "lost",
          "too loud",
        ],
      ],
      model:
        "In a line of 50 people, each passes the message on. If each whispers a little softer, nothing arrives at the end. If each is a little louder, the last one screams. Only if everyone keeps the volume does it get through.",
    },
  }),
  labModule("gradient-clipping", {
    theory: [
      p(
        "For hours, the gradients have a length of about 1. Then one strange batch gives 400. One step of that length, and the network is ruined. **Clipping** puts a limit on it.",
      ),
      formula("g \\leftarrow g \\cdot \\min\\left(1, \\frac{c}{\\|g\\|}\\right)"),
      p(
        "If the gradient is longer than c, all its numbers are multiplied by the same factor, so it's just c long. The direction stays.",
      ),
      p(
        "Short gradients aren't touched. So clipping changes nothing on a normal day, like a seat belt.",
      ),
      warn(
        "If nearly every step gets clipped, your learning rate or your data has a problem. Clipping hides it.",
      ),
    ],
    goal: "Take a wild gradient of 20 and clip at 2. How much of each number is left?",
    meaning: [
      ["Orange", "The step you take, for each length of the gradient."],
      ["Dashed", "Without a limit."],
      ["Everything multiplied by", "The same factor for all numbers, so the direction stays."],
    ],
    challenge: "Choose the limit so that a gradient of 12 is cut to a third.",
    code: `
import numpy as np


def clip(g, limit):
    length = np.linalg.norm(g)
    return g * min(1.0, limit / length) if length else g


calm, wild = np.array([0.3, -0.4]), np.array([30.0, -40.0])
for g in (calm, wild):
    c = clip(g, 1.0)
    print(g, "->", c.round(2), "length", round(float(np.linalg.norm(c)), 2))
print("cut one by one:", np.clip(np.array([30.0, 0.5]), -1, 1))
`,
    prompt: "The last line cuts each number by itself. What happened to the direction?",
    read: {
      ask: "The log says: “clipped in 97% of the steps”. A colleague is happy that clipping works. Are you?",
      points: [
        ["No, it should be rare", "no", "rare", "should be", "not normal", "97"],
        [
          "Look for the cause: rate, data or limit too low",
          "learning rate",
          "data",
          "limit",
          "too low",
          "cause",
          "lower",
        ],
      ],
      model:
        "No. Clipping should be the exception. At 97%, all steps have the same length whatever the gradient says. Either the limit is too low, or the learning rate or the data make the gradients so large. I'd look for the cause.",
    },
    quiz: [
      [
        "What does clipping by length change?",
        ["Only the direction", "Only the length", "Both", "Neither"],
        1,
        "All numbers are multiplied by the same factor.",
      ],
      [
        "Where are exploding gradients most common?",
        [
          "In a linear regression",
          "In recurrent and very deep networks",
          "With small data",
          "In decision trees",
        ],
        1,
        "Many multiplications in a row can grow quickly.",
      ],
    ],
    explain: {
      ask: "Why is a single huge gradient worse than a hundred slightly too large ones?",
      points: [
        [
          "One step can throw the weights far away",
          "far",
          "one step",
          "throw*",
          "jump*",
          "ruin*",
          "destroy*",
        ],
        [
          "Slightly too large ones can be corrected",
          "correct*",
          "next",
          "recover*",
          "still near",
          "fix*",
        ],
      ],
      model:
        "A slightly too large step lands a little beside the goal, and the next one corrects it. A huge one throws the weights so far away that everything learned is lost, and from there it may never find back.",
    },
  }),
  labModule("conv-size", {
    theory: [
      p(
        "You slide a small window over a picture. How large is the result? You need to know it, because the next layer has to fit. It's the most frequent error message for beginners in image networks.",
      ),
      formula("out = \\left\\lfloor \\frac{w + 2p - k}{s} \\right\\rfloor + 1"),
      list([
        "**Kernel k**: the size of the window.",
        "**Stride s**: how far it moves each time. 2 halves the picture.",
        "**Padding p**: a frame of zeros, so the window can stand on the edge.",
      ]),
      p("Kernel 3 with padding 1 and stride 1 keeps the size. That's why you see it everywhere."),
      tip(
        "The number of weights doesn't depend on the size of the picture. A 3 × 3 filter has 9 weights and a bias, for a stamp or for a poster.",
      ),
    ],
    goal: "Halve a picture of 32 to 16 in two different ways.",
    meaning: [
      ["First two bars", "The picture, without and with its frame of zeros."],
      ["Orange bar", "How often the window fits, one next to the other."],
      ["Weights for one filter", "k × k and one bias, whatever the size of the picture."],
    ],
    challenge: "Take kernel 5 and find the padding that keeps the size at stride 1.",
    code: `
def out(w, k, s=1, p=0):
    return (w + 2 * p - k) // s + 1


size = 224
for name, k, s, p in (("conv", 7, 2, 3), ("pool", 3, 2, 1), ("conv", 3, 1, 1), ("conv", 3, 2, 1)):
    after = out(size, k, s, p)
    print(f"{name} k={k} s={s} p={p}: {size} -> {after}")
    size = after
`,
    prompt: "How many more halvings until 7 × 7 is left?",
    read: {
      ask: "“Expected 2,048 numbers, got 1,568.” The last picture layer has 32 channels. What sizes are meant, and what do you do?",
      points: [
        ["8 × 8 was expected and 7 × 7 came", "8", "7", "64", "49"],
        [
          "Correct the size or the padding",
          "padding",
          "size",
          "formula",
          "change",
          "adapt",
          "linear",
        ],
      ],
      model:
        "2,048 ÷ 32 = 64, so 8 × 8 was expected. 1,568 ÷ 32 = 49, so 7 × 7 came. Somewhere a layer gives one less than planned, usually because padding is missing. I'd work through the formula layer by layer and correct that, or set the next layer to 1,568.",
    },
    quiz: [
      [
        "Width 28, kernel 5, stride 1, no padding. Out comes …",
        ["28", "26", "24", "23"],
        2,
        "28 − 5 + 1 = 24.",
      ],
      [
        "What does stride 2 do?",
        ["Doubles the picture", "About halves it", "Adds a frame", "Doubles the weights"],
        1,
        "The window skips every second place.",
      ],
    ],
    explain: {
      ask: "Why does a picture shrink if you slide a 3 × 3 window over it without padding?",
      points: [
        ["The window can't stand on the edge", "edge", "border", "outside", "corner", "middle"],
        [
          "So one row is lost on each side",
          "each side",
          "one row",
          "both sides",
          "two",
          "2 less",
          "lost",
        ],
      ],
      model:
        "The middle of the window can't stand on the outermost row, because a part of it would hang over the edge. So on each side one row has no result, and the picture gets 2 smaller each way.",
    },
  }),
  labModule("positional-encoding", {
    theory: [
      p(
        "“Dog bites man” and “Man bites dog” hold the same words. Attention looks at all words at once and doesn't know their order. So each word has to carry a note with its **place**.",
      ),
      p(
        "The first idea, a simple number 1, 2, 3 …, grows without end. The better idea: **waves** of different speeds. Quick ones tell neighbours apart, slow ones tell the beginning from the end.",
      ),
      p(
        "It's like a clock. The second hand alone says little, the hour hand is coarse. Together they give each moment its own pattern.",
      ),
      p(
        "Newer models turn the word's numbers by an angle that depends on the place (**RoPE**). It's the same idea, and what counts is only how far apart two words are.",
      ),
    ],
    goal: "Find two places where wave 0 has nearly the same value. Do the slower waves tell them apart?",
    meaning: [
      ["Orange", "The wave you chose, along the sentence."],
      ["Dashed", "The slowest one."],
      ["All five waves here", "The pattern of this place. That's what's added to the word."],
    ],
    challenge: "Find a wave that hardly repeats within 60 words.",
    code: `
import numpy as np


def places(count, size):
    pos = np.arange(count)[:, None]
    speed = 1 / 10_000 ** (np.arange(0, size, 2) / size)
    out = np.zeros((count, size))
    out[:, 0::2], out[:, 1::2] = np.sin(pos * speed), np.cos(pos * speed)
    return out


table = places(50, 32)
near = lambda a, b: float(table[a] @ table[b] / 16)
print("5 and 6 :", round(near(5, 6), 2), " 5 and 7 :", round(near(5, 7), 2), " 5 and 40:", round(near(5, 40), 2))
print("20 and 21:", round(near(20, 21), 2))
`,
    prompt: "Compare 5 and 6 with 20 and 21. Why is that useful?",
    read: {
      ask: "A model was trained on texts of up to 2,000 words. With 6,000 words, it gets confused at the end. What could be the reason?",
      points: [
        [
          "It has never seen those places",
          "never seen",
          "unknown",
          "new",
          "not trained",
          "places",
          "positions",
        ],
        [
          "Train on longer texts or stretch the positions",
          "longer",
          "stretch",
          "scale",
          "rope",
          "shorter",
          "split",
          "cut",
        ],
      ],
      model:
        "The patterns for places beyond 2,000 never came up in training, so the model doesn't know what to do with them. One can train it further on longer texts, squeeze the positions so they fit the known range, or cut the text into pieces.",
    },
    quiz: [
      [
        "What would a transformer without positions see?",
        ["Nothing", "A bag of words without order", "Only the first word", "Letters"],
        1,
        "Swap two words and the result is the same.",
      ],
      [
        "Why several waves and not one?",
        [
          "For safety",
          "One repeats, so far places would look the same",
          "It's quicker",
          "For different languages",
        ],
        1,
        "Like the hands of a clock: only together are they clear.",
      ],
    ],
    explain: {
      ask: "Explain the waves with a clock.",
      points: [
        [
          "One hand alone isn't enough",
          "one hand",
          "second hand",
          "alone",
          "repeat*",
          "every minute",
        ],
        [
          "Together they give each moment its own pattern",
          "together",
          "each",
          "unique",
          "own",
          "exact",
        ],
      ],
      model:
        "The second hand moves quickly and repeats every minute, so alone it doesn't tell you the time. The hour hand is slow and coarse. Together, the hands give each moment of the day its own pattern. It's the same with waves and places.",
    },
  }),
  labModule("perplexity", {
    theory: [
      p(
        "A language model has a loss of 2.3. Is that good? Nobody can picture it. **Perplexity** turns it into something you can: between how many equally likely words was it torn?",
      ),
      formula("perplexity = e^{loss}"),
      p(
        "e^2.3 ≈ 10. So on average, the model is as unsure as if it had to choose among ten words. A perfect one has 1. One that knows nothing has as many as there are words, say 50,000.",
      ),
      list([
        "Compare only on the **same** text with the **same** tokens.",
        "A low one doesn't mean true or helpful. It means “I've expected this text”.",
      ]),
      warn(
        "A few words it didn't expect at all pull the number up strongly. One typo in a hundred words is enough.",
      ),
    ],
    goal: "Give each right word 10%. What's the perplexity? Then let 2% of the words be a complete surprise.",
    meaning: [
      ["The curve", "The surer the model of the right word, the lower."],
      ["Words it didn't expect", "A chance of nearly 0 for the word that came."],
      ["Bits for each word", "The same number as a file size."],
    ],
    challenge: "Get to a perplexity of 5 without any surprises. What chance does each word need?",
    code: `
from math import exp, log

chances = [0.4, 0.2, 0.7, 0.1, 0.5]
loss = -sum(log(c) for c in chances) / len(chances)
print("loss", round(loss, 3), "perplexity", round(exp(loss), 2))

with_typo = chances + [1e-6]
loss = -sum(log(c) for c in with_typo) / len(with_typo)
print("with one typo:", round(exp(loss), 2))
print("no idea, 50,000 words:", round(exp(-log(1 / 50_000))))
`,
    prompt: "What's the perplexity if every chance is exactly 1/8?",
    read: {
      ask: "Model A has a perplexity of 12 on news, model B 9 on recipes. Is B better?",
      points: [
        [
          "You can't compare, the texts differ",
          "can't",
          "cannot",
          "different text*",
          "texts",
          "not the same",
          "compare",
        ],
        ["Recipes are easier to guess", "easier", "recipes", "repeat*", "predict*", "same words"],
      ],
      model:
        "You can't tell. The texts are different, and recipes are easier to guess, since the same words come again and again. Both have to be measured on the same text, with the same tokens.",
    },
    quiz: [
      [
        "Perplexity 1 means …",
        ["no idea", "it was sure of every word and right", "one mistake", "one word a second"],
        1,
        "Torn between one word: no doubt at all.",
      ],
      [
        "The loss falls from 3 to 2. The perplexity …",
        ["falls by 1", "falls to about a third", "halves", "stays"],
        1,
        "It's divided by e, which is 2.7.",
      ],
    ],
    explain: {
      ask: "Why can a model with a very low perplexity still be a bad assistant?",
      points: [
        [
          "It only measures how well it expects text",
          "expect*",
          "guess*",
          "predict*",
          "next word",
          "text",
        ],
        [
          "That says nothing about true or helpful",
          "true",
          "helpful",
          "correct",
          "useful",
          "lies",
          "polite",
        ],
      ],
      model:
        "Perplexity only measures how well the model expects the next word of a text. It says nothing about whether an answer is true, helpful or polite. A model that has learned the web well can expect a lie just as well as the truth.",
    },
  }),
  labModule("context-cost", {
    theory: [
      p(
        "A language model remembers nothing between two messages. For the 12th question, your program sends the instructions, all 11 earlier questions **and** answers, and the new one. Every time.",
      ),
      formula("read = \\sum_{t=1}^{n} (rules + (t-1) \\cdot pair + question)"),
      p(
        "So the tokens read grow with the **square** of the length. A chat with 40 messages costs about ten times as much as one with 12, and not three times.",
      ),
      list([
        "**Cache** the part that stays the same. Many providers charge far less for it.",
        "**Summarise** what's old.",
        "**Look up** instead of taking everything along.",
      ]),
      warn("The invoice shows it late: the first tests are always short chats."),
    ],
    goal: "How often is each token read on average after 12 messages? And after 40?",
    meaning: [
      ["Orange", "All tokens read until this message, added up."],
      ["Dashed", "If each token were read only once."],
      ["Read this often on average", "How many times you pay for the same words."],
    ],
    challenge: "Keep a chat of 40 messages below 1 lakh tokens. Which slider helps the most?",
    code: `
def tokens_read(messages, pair=250, rules=800, keep=None):
    total = 0
    for t in range(messages):
        old = t if keep is None else min(t, keep)
        total += rules + old * pair + pair
    return total


for n in (5, 12, 40):
    print(n, tokens_read(n), "keeping only the last 6:", tokens_read(n, keep=6))
`,
    prompt: "What do you lose if you only send the last 6?",
    read: {
      ask: "The bot costs ₹2 a chat on average. 5% of chats are very long. Your boss wants a cheaper model. What do you look at first?",
      points: [
        ["The few long chats may cost the most", "long", "5%", "few", "most of", "largest part"],
        [
          "Shorten or summarise them",
          "summar*",
          "shorten",
          "cache",
          "limit",
          "last messages",
          "cut",
        ],
      ],
      model:
        "Since the cost grows with the square, the 5% of very long chats may cause most of the bill. I'd look at that first. A summary after 15 messages, or a cache for the fixed part, could save more than a cheaper model, without worse answers.",
    },
    quiz: [
      [
        "A chat is twice as long. The tokens read are about …",
        ["the same", "twice as many", "four times as many", "ten times as many"],
        2,
        "Twice as many messages, each with twice as much before it.",
      ],
      [
        "Where should the fixed instructions stand so that a cache can use them?",
        [
          "At the very front, always the same",
          "In the middle",
          "At the end",
          "In a different place each time",
        ],
        0,
        "Caches compare from the front, and stop at the first difference.",
      ],
    ],
    explain: {
      ask: "Explain to a friend without computers why a long chat with a bot costs so much.",
      points: [
        [
          "It forgets everything after each answer",
          "forget*",
          "remembers nothing",
          "no memory",
          "new each time",
        ],
        [
          "So everything must be read to it again",
          "again",
          "from the start",
          "whole",
          "every time",
          "read out",
        ],
      ],
      model:
        "Imagine a helper who forgets everything after each answer. Before every new question, you have to read the whole conversation to them from the start. The longer you talk, the longer each reading takes, and you pay by the word.",
    },
  }),
  labModule("speculative-decoding", {
    theory: [
      p(
        "A large model writes one word at a time, and each word takes the same long step. But many words are easy: after “Thank you very”, even a small model says “much”.",
      ),
      p(
        "So let a small, quick model **guess** four words ahead. The large one checks all four in **one** step, for checking many words at once costs hardly more than writing one. It keeps the right ones up to the first mistake, and adds its own next word.",
      ),
      formula("words = \\frac{1 - a^{k+1}}{1 - a}"),
      p("The text is exactly what the large model would have written alone. It only comes faster."),
      warn(
        "If the guesses are often wrong, you pay for them and throw them away. Then it gets slower than before.",
      ),
    ],
    goal: "With 70% accepted, how many words ahead are best? Try more than that.",
    meaning: [
      ["Orange", "How many times as fast."],
      ["Dashed", "Without guessing."],
      ["Words for each large step", "The accepted guesses and one word of its own."],
    ],
    challenge: "Find a setting that's more than three times as fast.",
    code: `
import random

random.seed(1)


def speed(accept, ahead, cheap, words=20_000):
    time = done = 0
    while done < words:
        good = 0
        while good < ahead and random.random() < accept:
            good += 1
        done += good + 1
        time += 1 + ahead * cheap
    return done / time


for accept in (0.3, 0.7, 0.9):
    print(accept, [round(speed(accept, k, 0.1), 2) for k in (1, 2, 4, 8)])
`,
    prompt: "At 0.3 accepted, which number of guesses is best? Why not 8?",
    read: {
      ask: "It's three times as fast for program code, and only 1.3 times for poems. Why?",
      points: [
        ["Code is easier to guess", "code", "predict*", "guess*", "easier", "repeat*", "pattern"],
        [
          "In poems, more guesses are thrown away",
          "poem*",
          "thrown",
          "wrong",
          "rejected",
          "surpris*",
          "fewer",
        ],
      ],
      model:
        "Code is full of patterns: brackets, names that come again, usual lines. The small model guesses them easily, so many are accepted. A poem surprises at every turn, so most guesses are wrong and thrown away.",
    },
    quiz: [
      [
        "Does the text change?",
        [
          "Yes, it gets worse",
          "No, the large model decides on each word",
          "It gets shorter",
          "Only at the end",
        ],
        1,
        "Wrong guesses are thrown away, so the result is the same.",
      ],
      [
        "Why can the large model check four words at once?",
        [
          "It's cheating",
          "The words are already there, so it can look at all places at the same time",
          "It has four parts",
          "It skips three",
        ],
        1,
        "Writing goes one after the other. Reading goes side by side.",
      ],
    ],
    explain: {
      ask: "Explain the trick with a boss and an assistant.",
      points: [
        ["The assistant drafts ahead", "draft*", "assistant", "writes", "suggest*", "prepares"],
        [
          "The boss reads it at a glance and stops at the first mistake",
          "boss",
          "check*",
          "first mistake",
          "corrects",
          "approves",
          "reads",
        ],
      ],
      model:
        "The assistant drafts the next four words. The boss reads them at a glance, keeps everything up to the first mistake and writes the right word there. The letter is exactly what the boss would have written, only faster, since reading is quicker than writing.",
    },
  }),
  labModule("scaling-law", {
    theory: [
      p(
        "Take a language model, ten times the computing, and train again. The loss falls. Again ten times: it falls again, by a similar share. Drawn with logs, that's a **straight line** over many powers of ten.",
      ),
      formula("loss = L_\\infty + a \\cdot C^{-b}"),
      p(
        "That made it possible to plan. Train ten small models for a little money, draw the line, and you know what the large one will do before you pay for it.",
      ),
      p(
        "Size, data and computing have to grow **together**. A huge model with little data is money wasted, and so is a small one with all the text in the world.",
      ),
      warn(
        "The line says how the **loss** falls. Whether a new ability appears, and when, it doesn't say.",
      ),
    ],
    goal: "How many times the computing do you need to halve what's left above the dashed line?",
    meaning: [
      ["Orange", "The loss with more and more computing. Each mark across is ten times as much."],
      ["Dashed", "What nobody can guess in a text, however good they are."],
      ["To halve what's left", "The factor, as a power of ten."],
    ],
    challenge: "Compare a steepness of 0.05 and 0.10. How many powers of ten do you save?",
    code: `
import numpy as np

compute = np.array([1, 10, 100, 1000.0])
rng = np.random.default_rng(0)
loss = 1.7 + 4 * compute**-0.07 + rng.normal(0, 0.005, 4)

best = min(
    ((np.sum((np.polyval(np.polyfit(np.log(compute), np.log(loss - floor), 1), np.log(compute)) - np.log(loss - floor)) ** 2), floor) for floor in np.arange(1.0, 2.5, 0.05)),
)
slope, start = np.polyfit(np.log(compute), np.log(loss - best[1]), 1)
print("steepness", round(-slope, 3), "floor", round(best[1], 2))
for c in (1e4, 1e6):
    print(f"{c:.0e} -> {best[1] + np.exp(start) * c**slope:.2f}")
`,
    prompt: "You only trained up to 1,000. How far would you trust the line?",
    read: {
      ask: "Your line says that ten times the money lowers the loss from 2.4 to 2.3. How do you decide whether it's worth it?",
      points: [
        [
          "What does it change for people?",
          "people",
          "users",
          "tasks",
          "useful",
          "real",
          "change",
          "answers",
        ],
        [
          "Compare with other ways to spend it",
          "other",
          "data",
          "instead",
          "tuning",
          "cheaper",
          "better data",
          "alternatives",
        ],
      ],
      model:
        "A tenth of loss says nothing by itself. I'd look at real tasks: how much better were the answers the last time the loss fell by a tenth? And I'd compare with other ways: better data or good tuning often bring more for a tenth of the money.",
    },
    quiz: [
      [
        "What makes scaling laws so useful?",
        [
          "Models get smaller",
          "You can predict large models from small ones",
          "They save power",
          "They need no data",
        ],
        1,
        "Small tests show what the large training will bring.",
      ],
      [
        "The model gets ten times larger, the data stay the same. Then …",
        [
          "it's ten times better",
          "much is wasted, since both must grow together",
          "it's quicker",
          "nothing changes",
        ],
        1,
        "Without enough text, a large model learns by heart.",
      ],
    ],
    explain: {
      ask: "Why does each improvement cost more than the last one?",
      points: [
        ["Each step needs ten times as much", "ten times", "10", "times as much", "multipl*"],
        [
          "And takes off only a share of what's left",
          "share",
          "what's left",
          "smaller",
          "less",
          "part",
        ],
      ],
      model:
        "Each step takes off about the same share of what's left, so the steps get smaller. And each needs ten times the computing of the last. So you pay ten times as much for a little less than before.",
    },
  }),
  labModule("queue-wait", {
    theory: [
      p(
        "A server is busy 95% of the time. Great, nothing wasted? Ask the people who wait. Jobs don't come evenly, and a server that's nearly full has no time to work off a small rush.",
      ),
      formula("time = \\frac{work}{1 - busy}"),
      p(
        "At 50%, an answer takes twice the work itself. At 80%, five times. At 95%, **twenty** times. The last few per cent are the expensive ones.",
      ),
      p(
        "That's why many teams add servers at 70%. It looks wasteful, and it's what keeps the answers quick.",
      ),
      warn(
        "This formula holds for one server and jobs that come at random. With several servers sharing one line, it's gentler, and the wall is still there.",
      ),
    ],
    goal: "Go from 50% to 90% busy. How many times longer do people wait?",
    meaning: [
      ["Orange", "The time until the answer: waiting and work."],
      ["Dashed", "The work alone."],
      ["In line on average", "How many are waiting or being served."],
    ],
    challenge: "Jobs take 300 ms. How busy may the server be so that answers come within 1 second?",
    code: `
import random

random.seed(2)


def average_time(busy, work=1.0, jobs=60_000):
    clock = free = total = 0.0
    for _ in range(jobs):
        clock += random.expovariate(busy / work)
        start = max(clock, free)
        free = start + random.expovariate(1 / work)
        total += free - clock
    return total / jobs


for busy in (0.5, 0.8, 0.9, 0.95):
    print(f"{busy:.0%} busy: {average_time(busy):5.1f}  formula: {1 / (1 - busy):5.1f}")
`,
    prompt: "At 95%, the simulation wobbles from run to run. Why there and not at 50%?",
    read: {
      ask: "Finance: “The graphics cards are only 60% busy. Switch off a third of them.” What do you answer?",
      points: [
        ["Then they'd be 90% busy", "90%", "90", "nearly full", "full"],
        [
          "And people would wait several times as long",
          "wait*",
          "longer",
          "times",
          "slow*",
          "line",
          "queue",
        ],
      ],
      model:
        "With a third fewer, the rest would be 90% busy. Then an answer takes ten times the work itself, where now it's two and a half. The 40% aren't wasted: they're the room for the next rush. We could let the number of cards follow the time of day instead.",
    },
    quiz: [
      [
        "Work takes 100 ms, the server is 75% busy. An answer takes about …",
        ["100 ms", "175 ms", "400 ms", "750 ms"],
        2,
        "100 ÷ (1 − 0.75) = 400.",
      ],
      [
        "Which step hurts the most?",
        ["From 10 to 20%", "From 50 to 60%", "From 70 to 80%", "From 90 to 95%"],
        3,
        "From ten times the work to twenty times.",
      ],
    ],
    explain: {
      ask: "Why does one more car hardly matter on an empty road, and matter a lot on a full one?",
      points: [
        ["An empty road has room to absorb it", "room", "empty", "gap*", "space", "absorb"],
        [
          "On a full one, everyone behind has to brake",
          "brake",
          "behind",
          "everyone",
          "jam",
          "line",
          "no gaps",
          "wait",
        ],
      ],
      model:
        "On an empty road there are large gaps, so one more car fits in. On a full one there's no gap left. Everyone behind it has to brake, and the jam goes on and on. A server that's nearly full behaves the same way.",
    },
  }),
  labModule("cache-hit", {
    theory: [
      p(
        "Your model needs 1.5 seconds. Half of all questions have been asked before, so you keep the answers. Now those come within 10 milliseconds, and the average halves. Is everyone happy?",
      ),
      formula("average = h \\cdot fast + (1-h) \\cdot slow"),
      p(
        "No. Those with a new question wait 1.5 seconds, just as before. Nobody lives through the average. So look at the slow end too: how long do the slowest 5% wait? That's called **p95**.",
      ),
      list(["The average tells you about the **bill**.", "The p95 tells you about **people**."]),
      warn(
        "A cache that's empty after a restart lets everything through at once. The model has to survive that.",
      ),
    ],
    goal: "Raise the hits slowly from 0. When do the slowest 5% notice something?",
    meaning: [
      ["The line", "The average time for each share of hits."],
      ["Calls to the model", "What you still pay for."],
      ["The slowest 5% wait", "The p95. It hardly moves until nearly everything is found."],
    ],
    challenge: "Halve the average without making the model quicker. How many hits do you need?",
    code: `
import random

random.seed(6)


def times(hit, fast=10, slow=1500, count=10_000):
    return sorted(fast if random.random() < hit else slow for _ in range(count))


for hit in (0, 0.5, 0.9, 0.96):
    all_times = times(hit)
    print(f"{hit:.0%} found: average {sum(all_times) / len(all_times):6.0f} ms, p95 {all_times[int(0.95 * len(all_times))]} ms")
`,
    prompt: "Why does the p95 fall in one jump and not slowly?",
    read: {
      ask: "“Average answer time down 60%!” The complaints stay the same. How is that possible?",
      points: [
        [
          "Those who complain are the slow ones",
          "slow",
          "complain",
          "same people",
          "new question*",
          "not found",
        ],
        ["The average hides them, look at p95", "hide*", "p95", "slowest", "percentile", "average"],
      ],
      model:
        "The average fell because repeated questions now come from the cache. The people who complain have new questions and wait as long as before. The average hides them. I'd look at the slowest 5%, and make the model itself quicker.",
    },
    quiz: [
      [
        "60% are found. The bill for the model falls by …",
        ["6%", "40%", "60%", "100%"],
        2,
        "Every hit is a call that you don't pay for.",
      ],
      [
        "p95 = 2 s means …",
        [
          "95% of answers take 2 s",
          "95% of answers come within 2 s",
          "The average is 2 s",
          "5% take 2 s exactly",
        ],
        1,
        "And the slowest 5% take longer.",
      ],
    ],
    explain: {
      ask: "Why should a team show both numbers, the average and the p95?",
      points: [
        ["The average shows cost or the whole", "cost*", "bill", "whole", "total", "overall"],
        [
          "The p95 shows what the unlucky ones live through",
          "unlucky",
          "slowest",
          "people",
          "worst",
          "wait",
          "experience",
        ],
      ],
      model:
        "The average shows how much work there is in all, and so the bill. The p95 shows what the unlucky ones live through. With only the average, one can make things better on paper while every twentieth person goes on waiting.",
    },
  }),
  labModule("error-budget", {
    theory: [
      p(
        "“Our service never fails” is a promise that nobody can keep. So choose a number: 99.9% of the time. That leaves 0.1% for failure, about **43 minutes a month**. That's the **error budget**.",
      ),
      list([
        "99% : 7 hours a month.",
        "99.9% : 43 minutes.",
        "99.99% : 4 minutes. By the time someone's awake, it's over.",
      ]),
      p(
        "The idea is to **spend** it. As long as there's some left, release quickly and try things. If it's used up, stop and make it stable. So developers and operators no longer argue: they look at the number.",
      ),
      warn(
        "Each further nine costs about ten times as much. Before you promise it, ask whether anyone would notice.",
      ),
    ],
    goal: "How many minutes do you have at three nines? One release goes wrong for 25 minutes. What's left?",
    meaning: [
      ["Allowed", "Minutes of failure in 30 days that the promise permits."],
      ["Used", "What you've already had this month."],
      ["Used up", "Above 100%, there are no new releases."],
    ],
    challenge: "Find the highest promise you can keep with 10 minutes of failure a month.",
    code: `
def allowed(promise, days=30):
    return (1 - promise) * days * 24 * 60


for promise in (0.99, 0.999, 0.9999):
    print(f"{promise:.2%}: {allowed(promise):7.1f} minutes a month")

parts = [0.999, 0.999, 0.995]
whole = 1.0
for p in parts:
    whole *= p
print(f"three parts in a row: {whole:.3%}, {allowed(whole):.0f} minutes")
`,
    prompt: "Your app needs all three parts. Why can't it be better than the weakest one?",
    read: {
      ask: "It's the 10th, and 90% of the budget is gone. The team wants to release a big change tomorrow. What do you decide?",
      points: [
        [
          "Wait or make it very small",
          "wait",
          "not tomorrow",
          "postpone",
          "small",
          "no",
          "part of the users",
          "stop",
        ],
        [
          "First repair what used up the budget",
          "first",
          "cause",
          "repair",
          "fix",
          "stable",
          "why",
        ],
      ],
      model:
        "Not tomorrow. With 4 minutes left for 20 days, any mistake breaks the promise. First we repair what used up the budget. If the change can't wait, it goes to 1% of the users, with a quick way back.",
    },
    quiz: [
      [
        "99.9% in a month allow about …",
        ["4 minutes", "43 minutes", "7 hours", "a day"],
        1,
        "0.1% of 43,200 minutes.",
      ],
      [
        "The month ends and none of the budget was used. That's …",
        [
          "perfect, carry on",
          "perhaps a sign that you're too careful",
          "a mistake",
          "against the promise",
        ],
        1,
        "You could have released more, and learned more.",
      ],
    ],
    explain: {
      ask: "Why isn't 100% a good goal?",
      points: [
        [
          "It costs far too much or can't be done",
          "cost*",
          "impossible",
          "can't",
          "expensive",
          "never",
        ],
        [
          "Nobody could change anything, or people wouldn't notice",
          "change",
          "notice",
          "release",
          "their own",
          "phone",
          "slower",
        ],
      ],
      model:
        "100% can't be reached, and each step towards it costs about ten times as much as the last. Nobody could dare to change anything any more. And people wouldn't even notice, since their own phone and network fail more often than that.",
    },
  }),
  labModule("model-routing", {
    theory: [
      p(
        "“What are your opening hours?” doesn't need the smartest model in the world. Yet many apps send everything to the largest one, and pay twenty times as much as they need to.",
      ),
      p(
        "**Routing** sends easy questions to a small model and hard ones to a large one. If the small one isn't sure, it passes the question on. Then you've paid twice, and still saved overall.",
      ),
      formula("cost = e \\cdot (\\tfrac{1}{r} + b) + (1 - e)"),
      list([
        "**e**: the share sent to the small one first.",
        "**r**: how many times as much the large one costs.",
        "**b**: how often the small one gives up.",
      ]),
      warn(
        "The dangerous case isn't in the formula: the small model is **sure and wrong**. Test it on real questions before you trust it.",
      ),
    ],
    goal: "How much do you save with 70% easy questions? What if the small one gives up on every third?",
    meaning: [
      ["The line", "The cost, beside always using the large one."],
      ["Saved", "What's left of the old bill."],
      ["Answered twice", "Questions where the small one gave up."],
    ],
    challenge: "Get the bill below a quarter of what it was.",
    code: `
def cost(easy, times_dearer, gives_up):
    small_first = easy * (1 / times_dearer + gives_up)
    return small_first + (1 - easy)


print("70% easy, 10% passed on:", round(cost(0.7, 20, 0.1), 3))
print("all small first, 30% on:", round(cost(1.0, 20, 0.3), 3))
print("small gives up always  :", round(cost(1.0, 20, 1.0), 3))
`,
    prompt: "When does routing cost more than always using the large model?",
    read: {
      ask: "Routing saves 60% of the bill. Two weeks later, more people call the hotline. What do you check?",
      points: [
        [
          "Whether the small model is sure and wrong",
          "wrong",
          "sure",
          "small model",
          "bad answers",
          "confident*",
          "quality",
        ],
        [
          "Compare its answers with the large one's",
          "compare",
          "large",
          "sample",
          "check",
          "both",
          "by hand",
        ],
      ],
      model:
        "Perhaps the small model answers with full confidence and is wrong. That doesn't show in the bill. I'd take a sample of its answers, compare them with the large model's and look which kinds of question go wrong. Those go straight to the large one.",
    },
    quiz: [
      [
        "The small model costs a twentieth and gives up on 10%. For its questions you pay …",
        ["5%", "10%", "15%", "110%"],
        2,
        "1/20 for the try, and 10% for passing it on.",
      ],
      [
        "Who should decide whether a question is easy?",
        [
          "Always the user",
          "A rule or a small model, tested on real questions",
          "Chance",
          "The largest model",
        ],
        1,
        "If the largest one decides, you've already paid for it.",
      ],
    ],
    explain: {
      ask: "Compare routing with a doctor's practice.",
      points: [
        ["A nurse handles simple things", "nurse", "simple", "small", "easy", "reception"],
        [
          "She calls the doctor when she isn't sure",
          "calls",
          "doctor",
          "not sure",
          "unsure",
          "passes",
          "serious",
        ],
      ],
      model:
        "In a practice, the nurse handles plasters and simple questions. If something looks serious or she isn't sure, she calls the doctor. That way the doctor has time for hard cases. It only works if she knows what she doesn't know.",
    },
  }),
];
