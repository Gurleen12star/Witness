import type { DeskCourseId } from "@witness/shared";
import { family, sum, whole, type Family, type Gen, type Problem } from "../kit.js";
import { ARRAYS } from "./arrays.js";
import { BASICS } from "./basics.js";
import { BITS } from "./bits.js";
import { DESCRIBE_FAMILIES, one } from "./data-describe.js";
import { TOOL_FAMILIES } from "./data-tools.js";
import { HASHING } from "./hashing.js";
import { HEAPS } from "./heaps.js";
import { SEARCH } from "./search.js";
import { STACKS } from "./stacks.js";
import { SYS_FAMILIES } from "./sys-design.js";

/** Games of chance, named option positions, and what the trading track shares with the other shelves. */

const FIVE = "Answers with decimals are compared up to five places.";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const games = (): Problem[] => [
  one<[number]>(
    "ga-first-six",
    "Whoever Rolls It First",
    "medium",
    2,
    ["games", "geometric series"],
    [
      "Two players roll a die with `faces` faces in turn; the first to roll the highest face wins. Return the chance that the player who begins wins.",
      FIVE,
    ],
    [["faces", "int", whole(2, 12, 1000)]],
    "double",
    (f) => 1 / (2 - 1 / f),
    [
      "p + q²·p + q⁴·p + …",
      "Or: after both miss, everything is as at the start.",
      "With an ordinary die: 6/11.",
    ],
    "Answering a half.",
  ),
  one<[number, number]>(
    "ga-sum-stop",
    "Roll Until It's Enough",
    "medium",
    2,
    ["dynamic programming", "expected value"],
    [
      "You roll a die with `faces` faces until the sum is at least `goal`. Return the expected number of rolls.",
      FIVE,
    ],
    [
      ["faces", "int", whole(2, 8, 20)],
      ["goal", "int", whole(1, 25, 300)],
    ],
    "double",
    (f, g) => {
      const e = [0];
      for (let k = 1; k <= g; k += 1)
        e[k] = 1 + sum(range(f).map((i) => e[Math.max(0, k - i - 1)] ?? 0)) / f;
      return e[g] ?? 0;
    },
    [
      "E(k): rolls still needed when k is missing.",
      "E(k) = 1 + the mean of E(k − face).",
      "For large goals it's near goal / 3.5.",
    ],
    "Dividing the goal by the mean.",
  ),
  one<[number, number]>(
    "ga-divisible",
    "The Sum Can Be Shared",
    "medium",
    1,
    ["dice", "remainders"],
    ["`n` ordinary dice are thrown. Return the chance that the sum is divisible by `k`.", FIVE],
    [
      ["n", "int", whole(1, 6, 60)],
      ["k", "int", whole(2, 9)],
    ],
    "double",
    (n, k) => {
      let v = range(k).map((i) => Number(i === 0));
      for (let i = 0; i < n; i += 1) {
        const w = range(k).map(() => 0);
        v.forEach((c, r) => {
          for (let d = 1; d <= 6; d += 1) w[(r + d) % k] = (w[(r + d) % k] ?? 0) + c / 6;
        });
        v = w;
      }
      return v[0] ?? 0;
    },
    [
      "Only the remainder matters: k states.",
      "One round of mixing for each die.",
      "For k = 2, 3 and 6 it's exactly 1/k from the first die on.",
    ],
    "Listing all throws.",
  ),
  one<[number, number]>(
    "ga-red-black",
    "Red Pays, Black Costs",
    "hard",
    6,
    ["optimal stopping", "dynamic programming"],
    [
      "A deck has `red` red and `black` black cards. You draw one after the other: red gives you 1 rupee, black costs 1. You may stop at any time. Return the expected value if you play as well as possible.",
      FIVE,
    ],
    [
      ["red", "int", whole(1, 7, 26)],
      ["black", "int", whole(1, 7, 26)],
    ],
    "double",
    (r, b) => {
      const e = range(r + 1).map(() => range(b + 1).map(() => 0));
      for (let i = 0; i <= r; i += 1)
        for (let j = 0; j <= b; j += 1)
          if (i + j) {
            const a = i ? (i / (i + j)) * (1 + (e[i - 1]?.[j] ?? 0)) : 0,
              c = j ? (j / (i + j)) * (-1 + (e[i]?.[j - 1] ?? 0)) : 0;
            const row = e[i];
            if (row) row[j] = Math.max(0, a + c);
          }
      return e[r]?.[b] ?? 0;
    },
    [
      "State: how many of each are left.",
      "Value = max(stop: 0, draw: the mean of the two follow-ups).",
      "With 26 of each it's still worth 2.62.",
    ],
    "Believing that a fair deck is worth 0.",
  ),
  one<[number]>(
    "ga-guess-cards",
    "Guess the Next Colour",
    "hard",
    6,
    ["cards", "dynamic programming"],
    [
      "A deck has `n` red and n black cards. Before each card is turned you guess its colour, always the one of which more are left. Return the expected number of right guesses.",
      FIVE,
    ],
    [["n", "int", whole(1, 6, 26)]],
    "double",
    (n) => {
      const e = range(n + 1).map(() => range(n + 1).map(() => 0));
      for (let i = 0; i <= n; i += 1)
        for (let j = 0; j <= n; j += 1)
          if (i + j) {
            const row = e[i];
            if (row)
              row[j] =
                (Math.max(i, j) +
                  (i ? i * (e[i - 1]?.[j] ?? 0) : 0) +
                  (j ? j * (row[j - 1] ?? 0) : 0)) /
                (i + j);
          }
      return e[n]?.[n] ?? 0;
    },
    [
      "State: how many of each are left.",
      "Right now you're right with max(i, j) / (i + j).",
      "A full deck gives about 30 of 52.",
    ],
    "Answering half of the cards.",
  ),
  one<[number, number]>(
    "ga-runs",
    "How Many Runs?",
    "easy",
    2,
    ["linearity"],
    [
      "A coin that shows heads with `p` percent is thrown `n` times. A run is a stretch of equal results. Return the expected number of runs.",
      FIVE,
    ],
    [
      ["p", "int", whole(1, 99)],
      ["n", "int", whole(1, 12, 1000)],
    ],
    "double",
    (p, n) => 1 + (n - 1) * 2 * (p / 100) * (1 - p / 100),
    [
      "The first throw begins a run.",
      "Each later one begins a new run if it differs from the one before.",
      "Expected values add up even when things depend on each other.",
    ],
    "Trying to list all sequences.",
  ),
  one<[number, number]>(
    "ga-walk-circle",
    "Last Place Visited",
    "medium",
    4,
    ["random walk"],
    [
      "A fly on a clock with `n` hours starts at 0 and moves one hour left or right with equal chances until all hours were visited. Return the chance that hour `k` (not 0) is the last one reached.",
      FIVE,
    ],
    [
      ["n", "int", whole(3, 12, 1000)],
      ["k", "int", whole(1, 11)],
    ],
    "double",
    (n) => 1 / (n - 1),
    [
      "To be last, one neighbour is reached first, and then the way round comes before the last step.",
      "That chance is the same for every hour.",
      "So the place k doesn't matter: a famous surprise.",
    ],
    "Believing that the opposite side is most likely.",
    { fit: ([n, k]) => [n, Math.min(k, n - 1)] },
  ),
  one<[number, number]>(
    "ga-cube",
    "An Ant on a Cube",
    "hard",
    5,
    ["Markov chain"],
    [
      "An ant sits on a corner of a cube and walks along a random edge in each step. Return the chance that it's back at its start after `steps` steps. `away` is where it stands now: its distance in edges from the start (0 to 3).",
      FIVE,
    ],
    [
      ["steps", "int", whole(0, 6, 40)],
      ["away", "int", whole(0, 3)],
    ],
    "double",
    (n, d) => {
      let v = range(4).map((i) => Number(i === d));
      for (let i = 0; i < n; i += 1) {
        const [a = 0, b = 0, c = 0, e = 0] = v;
        v = [b / 3, a + (2 * c) / 3, (2 * b) / 3 + e, c / 3];
      }
      return v[0] ?? 0;
    },
    [
      "Eight corners, but only four distances.",
      "From distance 1: one edge back, two further.",
      "After an odd number of steps it can't be home.",
    ],
    "Working with 8 states.",
  ),
  one<[number, number]>(
    "ga-cube-time",
    "The Long Way Home",
    "medium",
    5,
    ["Markov chain", "expected value"],
    [
      "On a cube, return the expected number of steps of a random walk from a corner at the distance `away` (1 to 3) until it reaches the start. There are `ants` ants doing this independently; return the sum of their expected times.",
    ],
    [
      ["away", "int", whole(1, 3)],
      ["ants", "int", whole(1, 9)],
    ],
    "int",
    (d, a) => ([0, 7, 9, 10][d] ?? 0) * a,
    [
      "x1 = 1 + 2/3·x2, x2 = 1 + 2/3·x1 + 1/3·x3, x3 = 1 + x2.",
      "Solve the three.",
      "Expected values simply add up.",
    ],
    "Simulating it.",
  ),
  one<[number, number]>(
    "ga-duel",
    "A Duel of Two",
    "medium",
    3,
    ["games", "geometric series"],
    [
      "A hits with `a` percent, B with `b` percent. They shoot in turn, A first, until one is hit. Return the chance that A wins.",
      FIVE,
    ],
    [
      ["a", "int", whole(1, 99)],
      ["b", "int", whole(1, 99)],
    ],
    "double",
    (a, b) => {
      const p = a / 100,
        q = b / 100;
      return p / (1 - (1 - p) * (1 - q));
    },
    [
      "A wins at once, or both miss and it begins again.",
      "x = p + (1 − p)(1 − q)·x.",
      "Going first is worth a lot.",
    ],
    "Comparing the two percentages only.",
  ),
  one<[number, number]>(
    "ga-empty-boxes",
    "Empty Boxes",
    "easy",
    2,
    ["linearity"],
    [
      "`balls` balls are thrown into `boxes` boxes at random. Return the expected number of empty boxes.",
      FIVE,
    ],
    [
      ["balls", "int", whole(1, 12, 500)],
      ["boxes", "int", whole(1, 10, 200)],
    ],
    "double",
    (b, n) => n * (1 - 1 / n) ** b,
    [
      "For one box: every ball misses it.",
      "Times the number of boxes.",
      "It doesn't matter that boxes depend on each other.",
    ],
    "Boxes minus balls.",
  ),
  one<[number, number]>(
    "ga-tournament",
    "Do They Meet?",
    "easy",
    1,
    ["symmetry"],
    [
      "2^`rounds` players of equal strength play a knock-out tournament with a random draw. Return the chance that two given players meet, times `prize`.",
      FIVE,
    ],
    [
      ["rounds", "int", whole(1, 6, 20)],
      ["prize", "int", whole(1, 100)],
    ],
    "double",
    (r, p) => (p * 2) / 2 ** r,
    [
      "How many matches are there? One fewer than players.",
      "How many pairs? n(n − 1) / 2.",
      "Matches / pairs = 2 / n.",
    ],
    "Adding up the rounds with mistakes.",
  ),
  one<[number, number]>(
    "ga-longest",
    "At Least This Many in a Row",
    "hard",
    4,
    ["coins", "dynamic programming"],
    [
      "A fair coin is thrown `n` times. Return the chance to see at least `k` heads in a row somewhere.",
      FIVE,
    ],
    [
      ["n", "int", whole(1, 12, 200)],
      ["k", "int", whole(1, 4, 10)],
    ],
    "double",
    (n, k) => {
      let v = range(k + 1).map((i) => Number(i === 0));
      for (let i = 0; i < n; i += 1) {
        const w = range(k + 1).map(() => 0);
        v.forEach((c, r) => {
          if (r === k) w[k] = (w[k] ?? 0) + c;
          else {
            w[0] = (w[0] ?? 0) + c / 2;
            w[r + 1] = (w[r + 1] ?? 0) + c / 2;
          }
        });
        v = w;
      }
      return v[k] ?? 0;
    },
    [
      "State: how many heads stand at the end.",
      "Tails: back to 0. The state k stays for ever.",
      "In 200 throws, seven in a row are likely: most people would call it cheating.",
    ],
    "2^−k times the number of places.",
  ),
  one<[number, number]>(
    "ga-boys",
    "Until the First Girl",
    "easy",
    2,
    ["geometric distribution"],
    [
      "Every family has children until the first girl, but at most `most`. A girl comes with `p` percent. Return the expected number of children of a family.",
      FIVE,
    ],
    [
      ["p", "int", whole(20, 80)],
      ["most", "int", whole(1, 5, 30)],
    ],
    "double",
    (p, m) => {
      const q = 1 - p / 100;
      return (1 - q ** m) / (1 - q);
    },
    [
      "The k-th child is born if the first k − 1 were boys.",
      "Add up q^(k−1).",
      "The share of girls among all children is still p: such rules can't beat chance.",
    ],
    "Forgetting the upper limit.",
  ),
  one<[number, number]>(
    "ga-prisoners",
    "Follow the Boxes",
    "hard",
    1,
    ["permutations", "cycles"],
    [
      "`n` numbered people look for their number in n boxes; each may open `k` of them, with k at least n / 2, and begins with the box of their own number, then follows the number inside. All win if no circle is longer than k. Return that chance: 1 − (1/(k+1) + … + 1/n).",
      FIVE,
    ],
    [
      ["n", "int", whole(2, 20, 1000)],
      ["k", "int", whole(1, 20, 1000)],
    ],
    "double",
    (n, k) => 1 - sum(range(n - k).map((i) => 1 / (k + 1 + i))),
    [
      "At most one circle can be longer than n / 2.",
      "The chance of a circle with the length L is 1/L.",
      "100 people and 50 boxes: 31%, instead of 1 in 2^100.",
    ],
    "Multiplying the chances of independent guesses.",
    { fit: ([n, k]) => [n, Math.max(Math.ceil(n / 2), Math.min(n, k))] },
  ),
  one<[number, number]>(
    "ga-two-heads",
    "The Coin With Two Heads",
    "medium",
    3,
    ["Bayes"],
    [
      "A bag holds `fair` fair coins and one with two heads. You draw one and throw it `n` times: always heads. Return the chance that it's the false one.",
      FIVE,
    ],
    [
      ["fair", "int", whole(1, 99, 1000)],
      ["n", "int", whole(0, 9, 30)],
    ],
    "double",
    (f, n) => 1 / (1 + f / 2 ** n),
    [
      "The false one always gives heads.",
      "The fair ones give this with 1/2^n each.",
      "Ten heads are enough to beat 1 in 1,000.",
    ],
    "Forgetting how many fair coins there are.",
  ),
  one<[number, number, number]>(
    "ga-insurance",
    "Is the Side Bet Worth It?",
    "easy",
    3,
    ["expected value"],
    [
      "A side bet of 1 pays `odds` (profit) if the next card is one of the `good` cards among `left` cards, else it's lost. Return its expected value.",
      FIVE,
    ],
    [
      ["left", "int", whole(10, 52)],
      ["good", "int", whole(1, 9)],
      ["odds", "int", whole(1, 10)],
    ],
    "double",
    (l, g, o) => (g / l) * o - (1 - g / l),
    [
      "Chance × profit − chance × stake.",
      "Above 0: take it.",
      "Counting cards means: knowing g and l.",
    ],
    "Leaving out what you lose.",
  ),
  one<[number]>(
    "ga-stick",
    "Three Pieces, One Triangle?",
    "medium",
    3,
    ["geometry", "grids"],
    [
      "A stick of `n` units is broken at two different whole marks, all pairs equally likely. Return the chance that the three pieces form a real triangle (each shorter than the other two together). `n` is at least 3.",
      FIVE,
    ],
    [["n", "int", whole(3, 30, 200)]],
    "double",
    (n) => {
      let g = 0,
        t = 0;
      for (let a = 1; a < n; a += 1)
        for (let b = a + 1; b < n; b += 1) {
          t += 1;
          if (2 * a < n && 2 * (b - a) < n && 2 * (n - b) < n) g += 1;
        }
      return g / t;
    },
    [
      "No piece may be half or more.",
      "Count the good pairs.",
      "For very fine marks it comes close to 1/4.",
    ],
    "Letting a flat triangle count.",
  ),
];

/* ------------------------------------------------------------------- Positions with a name */

type Leg = [kind: 1 | -1, strike: number, pieces: number];
const PLANS: {
  id: string;
  name: string;
  text: string;
  legs: (k: number, w: number) => Leg[];
  level: "easy" | "medium" | "hard";
}[] = [
  {
    id: "straddle",
    name: "Straddle",
    level: "easy",
    text: "a call and a put with the strike k",
    legs: (k) => [
      [1, k, 1],
      [-1, k, 1],
    ],
  },
  {
    id: "strangle",
    name: "Strangle",
    level: "easy",
    text: "a call with the strike k + w and a put with k − w",
    legs: (k, w) => [
      [1, k + w, 1],
      [-1, k - w, 1],
    ],
  },
  {
    id: "bull",
    name: "Bull Spread",
    level: "easy",
    text: "a call with the strike k bought and one with k + w sold",
    legs: (k, w) => [
      [1, k, 1],
      [1, k + w, -1],
    ],
  },
  {
    id: "bear",
    name: "Bear Spread",
    level: "easy",
    text: "a put with the strike k bought and one with k − w sold",
    legs: (k, w) => [
      [-1, k, 1],
      [-1, k - w, -1],
    ],
  },
  {
    id: "butterfly",
    name: "Butterfly",
    level: "medium",
    text: "calls with the strikes k − w and k + w bought and two with k sold",
    legs: (k, w) => [
      [1, k - w, 1],
      [1, k, -2],
      [1, k + w, 1],
    ],
  },
  {
    id: "condor",
    name: "Iron Condor",
    level: "medium",
    text: "a put with k − w and a call with k + w sold, a put with k − 2w and a call with k + 2w bought",
    legs: (k, w) => [
      [-1, k - w, -1],
      [1, k + w, -1],
      [-1, k - 2 * w, 1],
      [1, k + 2 * w, 1],
    ],
  },
  {
    id: "strip",
    name: "Strip",
    level: "medium",
    text: "one call and two puts with the strike k",
    legs: (k) => [
      [1, k, 1],
      [-1, k, 2],
    ],
  },
  {
    id: "strap",
    name: "Strap",
    level: "medium",
    text: "two calls and one put with the strike k",
    legs: (k) => [
      [1, k, 2],
      [-1, k, 1],
    ],
  },
  {
    id: "ratio",
    name: "Ratio Spread",
    level: "hard",
    text: "a call with the strike k bought and two with k + w sold",
    legs: (k, w) => [
      [1, k, 1],
      [1, k + w, -2],
    ],
  },
];
const pay = (l: Leg[], s: number) => sum(l.map(([k, x, n]) => n * Math.max(0, k * (s - x))));
const positions = (): Problem[] =>
  PLANS.flatMap((p) => {
    const params: [
      ["k", "int", Gen<number>],
      ["w", "int", Gen<number>],
      ["paid", "int", Gen<number>],
    ] = [
      ["k", "int", whole(90, 110, 400)],
      ["w", "int", whole(5, 15, 40)],
      ["paid", "int", whole(1, 8)],
    ];
    // A condor is sold: it brings money in, and that's the most it can earn.
    const sold = p.id === "condor";
    const say = `The position is ${sold ? "an" : "a"} ${p.name.toLowerCase()}: ${p.text}. It ${sold ? "brought in" : "cost"} \`paid\` in all.`;
    const at = (k: number, w: number, c: number) =>
      range(2 * k + 1).map((s) => pay(p.legs(k, w), s) - (sold ? -c : c));
    return [
      one<[number, number, number, number]>(
        `pos-${p.id}-end`,
        `${p.name}: Profit at the End`,
        p.level === "hard" ? "medium" : "easy",
        2,
        ["payoff", "positions"],
        [say, "Return the profit when the stock ends at `s`."],
        [...params, ["s", "int", whole(70, 130, 600)]],
        "int",
        (k, w, c, s) => pay(p.legs(k, w), s) - (sold ? -c : c),
        [
          "One leg at a time: max(0, …) × pieces.",
          sold ? "Add what it brought in." : "Take away what it cost.",
          "Draw it: a line with a bend at each strike.",
        ],
        "Forgetting the cost.",
      ),
      one<[number, number, number]>(
        `pos-${p.id}-range`,
        `${p.name}: Best and Worst`,
        p.level === "easy" ? "medium" : "hard",
        2,
        ["payoff", "positions", "risk"],
        [
          say,
          "Return `[smallest, largest]` profit for a whole price of the stock from 0 to 2 × k.",
        ],
        params,
        "int[]",
        (k, w, c) => {
          const v = at(k, w, c);
          return [Math.min(...v), Math.max(...v)];
        },
        [
          "Only the strikes and the two ends can be extremes.",
          "Or simply try every price.",
          "Ask for each position: what's the worst that can happen?",
        ],
        "Looking at the price of today only.",
      ),
      one<[number, number, number]>(
        `pos-${p.id}-zone`,
        `${p.name}: Where Does It Earn?`,
        "medium",
        2,
        ["payoff", "positions"],
        [say, "Return for how many whole prices from 0 to 2 × k the profit is above 0."],
        params,
        "int",
        (k, w, c) => at(k, w, c).filter((x) => x > 0).length,
        [
          "Exactly 0 is the break-even point: it doesn't count.",
          "The zone lies between or outside the break-even points.",
          "A wide zone usually earns little when it does.",
        ],
        "Counting the break-even points.",
      ),
    ];
  });

/* ----------------------------------------------------------------------- Shared with others */

/** Problems of another shelf that belong here too, under a module of this course. */
function borrow(
  course: DeskCourseId,
  pattern: string,
  from: readonly Family[],
  wanted: RegExp,
  module: number,
  most: number,
  step = 1,
): Family {
  return family(course, pattern, () => {
    const titles = new Set<string>();
    return from
      .flatMap((f) => (wanted.test(f.pattern) ? f.make() : []))
      .filter((p, i) => i % step === 0 && !titles.has(p.title) && titles.add(p.title))
      .slice(0, most)
      .map((p) => ({ ...p, module }));
  });
}
export const HFT_MORE: Family[] = [
  family("hft_prob", "Games of chance", games),
  family("hft_options", "Positions with a name", positions),
  borrow("hft_mental", "Sequences and digits", BASICS, /^(Sequences|Digits|Divisors)$/, 2, 34, 3),
  borrow("hft_stats", "Statistics by hand", TOOL_FAMILIES, /^Statistics by hand$/, 5, 16),
  borrow("hft_stats", "Working with a series", DESCRIBE_FAMILIES, /^Working with a series$/, 5, 14),
  borrow("hft_markets", "Prices over time", ARRAYS, /^Prices over time$/, 2, 14),
  borrow(
    "hft_cpp",
    "The standard library at work",
    [...HASHING, ...HEAPS, ...SEARCH],
    /^(Groups by a key|The best K|Intervals)$/,
    3,
    26,
    5,
  ),
  borrow(
    "hft_cpp",
    "Stacks and queues at work",
    STACKS,
    /^(Build it yourself|Queues at work)$/,
    4,
    14,
    2,
  ),
  borrow(
    "hft_lowlat",
    "Bits, without branches",
    BITS,
    /^(Changing single bits|Lists of numbers)$/,
    2,
    32,
    4,
  ),
  borrow(
    "hft_systems",
    "Limits and queues",
    SYS_FAMILIES,
    /^(Rate limiters|Ids, queues and copies)$/,
    4,
    18,
  ),
  borrow(
    "hft_systems",
    "Numbers in a stream",
    HEAPS,
    /^(Numbers in a stream|Many sorted lists)$/,
    5,
    12,
    2,
  ),
];
