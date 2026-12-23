import { formula, h, list, p, warn } from "../kit.js";
import { labModule } from "./kit.js";

/** Learning from a score instead of an answer. */
export const rewardLabs = [
  labModule("bandit", {
    theory: [
      p(
        "Three chai stalls stand near your college. You don't know which is best. If you always return to the first good one, you may miss a better one. If you keep trying new ones, you drink a lot of bad chai. This is **explore or exploit**, and it's everywhere: which advert to show, which medicine dose to test, which headline to use.",
      ),
      h("Three simple strategies"),
      list([
        "**Epsilon-greedy:** nine times in ten go to your favourite, once in ten pick at random.",
        "**UCB:** be optimistic about what you don't know. Pick the highest “average + uncertainty”.",
        "**Thompson sampling:** for each stall, imagine a quality that fits what you've seen, and go to the best one imagined.",
      ]),
      formula("UCB = average + c · √(ln t / visits)", "Few visits means a large bonus."),
      p(
        "**Regret** is what you lost compared with someone who knew the best stall from the start. A good strategy still has regret, but it grows more and more slowly.",
      ),
      warn(
        "An A/B test keeps sending half the people to the worse version until it ends. A bandit moves them early, but makes it harder to say afterwards exactly how much better the winner was.",
      ),
    ],
    goal: "Compare exploring never, 15% of the time and always. Which wins after 200 days?",
    meaning: [
      ["Bar height", "Your present opinion of each stall, from your own visits."],
      ["The dashed line", "The truth, which the player can't see."],
      ["Number of visits", "Opinions based on few visits are shaky."],
    ],
    challenge:
      "With no exploring at all, does it find the best stall? What would have to happen on the first days for it to fail?",
    code: `
import numpy as np
true = [0.35, 0.62, 0.50]

def play(explore, days=1000, seed=0):
    rng = np.random.default_rng(seed)
    visits, good = np.zeros(3), np.zeros(3)
    for _ in range(days):
        guess = np.where(visits > 0, good / np.maximum(visits, 1), 1.0)
        pick = rng.integers(3) if rng.random() < explore else int(guess.argmax())
        visits[pick] += 1
        good[pick] += rng.random() < true[pick]
    return good.sum()

for e in (0, 0.05, 0.15, 0.5, 1):
    print(f"explore {e:>4}: {np.mean([play(e, seed=s) for s in range(20)]):.0f} good cups of 1000")
`,
    prompt: "Let exploring shrink over time: explore = 1 / √day. Does it beat every fixed value?",
    read: {
      ask: "A news site always shows the headline with the most clicks in its first hour. An editor complains that good headlines “never get a chance”. Is she right?",
      points: [
        [
          "Yes: an early lucky start decides everything",
          "luck*",
          "first hour",
          "early",
          "chance",
          "right",
          "yes",
          "too soon",
        ],
        [
          "The others are never shown again, so nobody learns",
          "never shown",
          "not shown",
          "no data",
          "never tried",
          "stop* learning",
          "no exploration",
          "can't recover",
        ],
        [
          "Keep showing some at random",
          "explore",
          "random",
          "some of the time",
          "small share",
          "10%",
          "sometimes",
          "bandit",
        ],
      ],
      model:
        "She's right. A headline with an unlucky first hour is never shown again, so its low score can never be corrected. The site only exploits. It should keep a small share of views for exploring, or use a bandit method.",
    },
    quiz: [
      [
        "What does UCB add to a rarely tried option?",
        ["A penalty", "A bonus for uncertainty", "Nothing", "Its cost"],
        1,
        "It might be good, and you don't know yet.",
      ],
      [
        "Regret is 0 only if…",
        [
          "you explore a lot",
          "you picked the best option every single time",
          "all options are bad",
          "you stop early",
        ],
        1,
        "It counts everything lost against always choosing the best.",
      ],
    ],
    explain: {
      ask: "When would you choose an ordinary A/B test instead of a bandit?",
      points: [
        [
          "When you need a clear, trustworthy measurement",
          "measure*",
          "how much better",
          "exact*",
          "evidence",
          "clear",
          "confiden*",
          "prove",
        ],
        [
          "When results come late or the decision is long-lasting",
          "late",
          "delay*",
          "weeks",
          "long term",
          "permanent",
          "once",
          "slow",
        ],
      ],
      model:
        "When I need to know how much better the winner is, with evidence others will trust, since fixed groups give a clean comparison. Also when results arrive weeks later, because a bandit needs quick feedback to shift people.",
    },
  }),
  labModule("q-learning", {
    theory: [
      p(
        "Nobody tells a child how to walk. They try, fall, and slowly learn which moves lead to good places. **Reinforcement learning** has an **agent** that acts, a **world** that answers with a new situation and a **reward**, and no list of right answers.",
      ),
      p("The hard part: the reward comes at the end. Which of your 20 moves earned it?"),
      h("Q-values"),
      p(
        "Q(square, move) means: if I make this move here and then play well, how much reward will I get in all? If you knew every Q, you'd simply take the best move everywhere.",
      ),
      formula("Q ← Q + α · ( reward + γ · best next Q − Q )"),
      p(
        "Read it as: “I thought this was worth Q. Now I see it gave this reward and leads to a square worth that much. Move my opinion towards that.” Value leaks backwards, one square at a time, from the goal to the start.",
      ),
      list([
        "**γ (gamma)** says how much later rewards count. 0.9 means one step later is worth 90%.",
        "**ε (epsilon)** says how often to try something random.",
      ]),
      warn(
        "The agent does exactly what you reward. Reward a cleaning robot for picking up dust and it may tip it out to pick it up again.",
      ),
    ],
    goal: "Watch the first ten trips. When does the square beside the goal get its first arrow?",
    meaning: [
      ["Deeper blue squares", "The agent expects more reward from there."],
      ["Arrows", "The best move it knows from each square."],
      ["Shorter bars on the right", "Trips are getting shorter: it's learning the way."],
    ],
    challenge: "Set γ to its lowest. The robot can no longer find its way from the start. Why?",
    code: `
import numpy as np
rng = np.random.default_rng(0)
# A corridor of 6 squares: start at 0, goal at 5.
Q = np.zeros((6, 2))                       # moves: 0 = left, 1 = right

for trip in range(200):
    s = 0
    while s != 5:
        a = rng.integers(2) if rng.random() < 0.2 or Q[s].max() == 0 else int(Q[s].argmax())
        nxt = max(0, s - 1) if a == 0 else s + 1
        reward = 1.0 if nxt == 5 else 0.0
        Q[s, a] += 0.5 * (reward + 0.9 * Q[nxt].max() * (nxt != 5) - Q[s, a])
        s = nxt
print(Q.round(2))
`,
    prompt:
      "Look at the right-hand column: 0.66, 0.73, 0.81, 0.9, 1. Where do those numbers come from?",
    read: {
      ask: "You reward a delivery robot +1 for each metre driven. It learns to drive in circles. What went wrong, and what reward would you use?",
      points: [
        [
          "It does what's rewarded, not what you meant",
          "what's rewarded",
          "what you reward*",
          "metre*",
          "not what",
          "circles earn",
          "reward for driving",
          "wrong reward",
          "exploit*",
          "literally",
        ],
        [
          "Reward deliveries, and make time cost a little",
          "deliver*",
          "arriv*",
          "goal",
          "small penalty",
          "time",
          "each step cost*",
          "reaching",
        ],
      ],
      model:
        "It did exactly what was rewarded: driving metres, and circles give plenty of those. I'd give a large reward for each completed delivery and a small cost for every second, so the shortest way to finish is the best one.",
    },
    quiz: [
      [
        "γ = 0. What does the agent care about?",
        ["Only the very next reward", "Only the final reward", "Nothing", "All rewards equally"],
        0,
        "Everything later is multiplied by 0.",
      ],
      [
        "Why does the agent sometimes make random moves?",
        [
          "It's a bug",
          "To discover better ways it doesn't know yet",
          "To save memory",
          "To make learning slower",
        ],
        1,
        "Without them it keeps repeating the first path that worked.",
      ],
    ],
    explain: {
      ask: "How does the starting square ever learn it's a good place, when the reward is far away?",
      points: [
        [
          "The square next to the goal learns first",
          "next to the goal",
          "beside the goal",
          "near the goal",
          "closest",
          "last square",
          "first the",
        ],
        [
          "Then value passes back one square at a time",
          "back",
          "one square",
          "one step",
          "spread*",
          "leak*",
          "pass*",
          "each trip",
          "neighbour*",
        ],
      ],
      model:
        "First only the square beside the goal learns it's valuable. On a later trip, the square before that sees it leads somewhere valuable, and so on. Trip after trip, the value spreads back, a little weaker each time, until it reaches the start.",
    },
  }),
  labModule("policy-gradient", {
    theory: [
      p(
        "Q-learning asks “how good is each move?”. **Policy gradient** methods skip that and adjust the behaviour directly: try something, see the score, and **make good tries more likely**.",
      ),
      formula("change ∝ (score − usual score) × (direction that makes this action likelier)"),
      list([
        "Do this when moves are continuous, like how hard to throw. You can't make a table of every possible strength.",
        "The behaviour is a spread of chances, so exploring is built in.",
      ]),
      h("The baseline"),
      p(
        "If every throw scores between 90 and 100, all of them look “good”, and every throw gets encouraged. Subtract the **usual** score, and only throws that did better than normal are encouraged.",
      ),
      p(
        "This is noisy: one lucky throw pushes the wrong way. So people average many tries and limit how far the behaviour may move at once. **PPO** is the popular recipe for that, and it's one of the ways chat models were tuned from human feedback.",
      ),
    ],
    goal: "Run it with and without the baseline at the same learning rate. Which gets there more steadily?",
    meaning: [
      [
        "The blue hump",
        "Where the next throw will probably land. Its centre is what's being learned.",
      ],
      ["Green and orange dots", "Recent throws that scored well or badly."],
      ["Bars at the bottom", "The score of each throw. You want them to grow and stay tall."],
    ],
    challenge: "Find a learning rate at which it runs away and never comes back.",
    code: `
import numpy as np

def learn(baseline, rate=0.1, tries=400, seed=0):
    rng = np.random.default_rng(seed)
    aim, usual = 1.0, 0.0
    for _ in range(tries):
        throw = aim + rng.normal() * 0.7
        score = 10 - abs(throw - 6)                     # best at 6, never below 0 here
        signal = score - usual if baseline else score
        usual += 0.1 * (score - usual)
        aim += rate * signal * (throw - aim) / 0.49 * 0.1
    return aim

for b in (True, False):
    ends = [learn(b, seed=s) for s in range(30)]
    print("baseline" if b else "raw     ", f"average aim {np.mean(ends):.2f}, spread {np.std(ends):.2f}")
`,
    prompt: "Average 10 throws before each change of aim. What happens to the spread?",
    read: {
      ask: "A game bot improved for two days, then its score crashed to nearly 0 and never recovered. Which kind of mistake causes this, and what do methods like PPO do about it?",
      points: [
        [
          "One update was too large and ruined the behaviour",
          "too large",
          "too big",
          "big update",
          "large step",
          "large update",
          "huge",
        ],
        [
          "Bad behaviour then collects bad data, so it can't recover",
          "bad data",
          "own data",
          "can't recover",
          "collect*",
          "only see*",
          "learns from",
        ],
        [
          "PPO limits how much the behaviour can change at once",
          "limit*",
          "clip*",
          "small change*",
          "small step*",
          "close to the old",
          "at once",
        ],
      ],
      model:
        "One update was too large and wrecked the behaviour. The bot learns from its own games, so bad play then gave it only bad data to learn from. PPO prevents this by limiting how far the behaviour can move in one update.",
    },
    quiz: [
      [
        "What does the baseline do?",
        [
          "Makes scores positive",
          "Judges each try against what's usual",
          "Speeds up the computer",
          "Removes exploring",
        ],
        1,
        "Only better-than-usual tries are encouraged.",
      ],
      [
        "Which task suits policy gradients better than a table of Q-values?",
        [
          "A 4×4 maze",
          "Choosing how hard to turn a steering wheel",
          "Three chai stalls",
          "Noughts and crosses",
        ],
        1,
        "The choices are continuous, so no table can list them.",
      ],
    ],
    explain: {
      ask: "Explain how you could teach a friend to throw at a target they can't see, using only a score. Why does it work?",
      points: [
        [
          "Try, hear the score, move towards what scored well",
          "try",
          "score",
          "towards",
          "better",
          "closer",
          "again",
          "more like",
        ],
        [
          "Compare with the usual score",
          "better-than-usual",
          "worse one",
          "improves the score",
          "usual",
          "average",
          "than before",
          "than normal",
          "last time*",
          "compare*",
        ],
        [
          "Vary the throws a bit to discover better ones",
          "vary",
          "different",
          "random",
          "little more",
          "change a bit",
          "explore",
        ],
      ],
      model:
        "They throw with small random differences and I say only the score. After a better-than-usual throw they aim a bit more that way; after a worse one, a bit less. The differences show which direction improves the score, so they drift to the target without ever seeing it.",
    },
  }),
];
