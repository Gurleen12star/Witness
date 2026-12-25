import { family, made, sum, whole, type Family, type Gen, type Problem, type Rng } from "../kit.js";
import { mean, nums, one, variance } from "./data-describe.js";

/** The quant half of a trading interview: fast sums, exact chances, signals that hold up, and options. */

const FIVE = "Answers with decimals are compared up to five places.";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/* ------------------------------------------------------------------------------ Mental maths */

const FRACTION = "Return the result as `[top, bottom]` in lowest terms, with the bottom above 0.";
const lowest = (a: number, b: number): number[] => {
  const g = gcd(Math.abs(a), Math.abs(b)) || 1,
    s = b < 0 ? -1 : 1;
  return [(s * a) / g + 0, (s * b) / g];
};
const FRAC: Gen<number[]> = made(
  "two numbers [top, bottom] from 1 to 99",
  (r: Rng) => [r.int(1, 20), r.int(2, 20)],
  [[1, 2]],
);
const NEXT: {
  id: string;
  name: string;
  level: "easy" | "medium" | "hard";
  text: string;
  make: (r: Rng) => number[];
  next: (v: number[]) => number;
  hint: string;
}[] = [
  {
    id: "arith",
    name: "Equal Steps",
    level: "easy",
    text: "each number is the one before plus the same step",
    make: (r) => {
      const a = r.int(-20, 40),
        d = r.int(-9, 12) || 3;
      return range(5).map((i) => a + i * d);
    },
    next: (v) => 2 * (v.at(-1) ?? 0) - (v.at(-2) ?? 0),
    hint: "Look at the differences first, always.",
  },
  {
    id: "geo",
    name: "Equal Factors",
    level: "easy",
    text: "each number is the one before times the same whole number",
    make: (r) => {
      const a = r.int(1, 5),
        q = r.pick([2, 3, -2, 4]);
      return range(5).map((i) => a * q ** i);
    },
    next: (v) => ((v.at(-1) ?? 0) * (v.at(-1) ?? 0)) / (v.at(-2) ?? 1),
    hint: "Divide neighbours.",
  },
  {
    id: "quad",
    name: "The Steps Grow Evenly",
    level: "medium",
    text: "the differences grow by the same number each time",
    make: (r) => {
      const a = r.int(0, 9),
        b = r.int(-3, 6),
        c = r.int(1, 4);
      return range(6).map((i) => a + b * i + c * i * i);
    },
    next: (v) => {
      const [x = 0, y = 0, z = 0] = v.slice(-3);
      return 3 * z - 3 * y + x;
    },
    hint: "Differences of the differences are all the same.",
  },
  {
    id: "cube",
    name: "Three Layers Down",
    level: "hard",
    text: "the third differences are all the same",
    make: (r) => {
      const a = r.int(0, 5),
        b = r.int(-2, 3),
        c = r.int(1, 2);
      return range(7).map((i) => a + b * i * i + c * i ** 3);
    },
    next: (v) => {
      const [w = 0, x = 0, y = 0, z = 0] = v.slice(-4);
      return 4 * z - 6 * y + 4 * x - w;
    },
    hint: "Take differences three times, then climb back up.",
  },
  {
    id: "fibo",
    name: "The Sum of the Last Two",
    level: "easy",
    text: "each number is the sum of the two before",
    make: (r) => {
      const v = [r.int(1, 9), r.int(1, 9)];
      while (v.length < 7) v.push((v.at(-1) ?? 0) + (v.at(-2) ?? 0));
      return v;
    },
    next: (v) => (v.at(-1) ?? 0) + (v.at(-2) ?? 0),
    hint: "When the ratio is near 1.6, think of this one.",
  },
  {
    id: "linear",
    name: "Times and Plus",
    level: "hard",
    text: "each number is the one before times a, plus b, with the same whole a and b every time (neighbours differ)",
    make: (r) => {
      const a = r.pick([2, 3, -2]),
        b = r.int(-5, 7);
      let v = r.int(1, 9);
      if (a * v + b === v) v += 1;
      return range(6).map((i) => (i ? (v = a * v + b) : v));
    },
    next: (v) => {
      const [x = 0, y = 0, z = 0] = v;
      const a = (z - y) / (y - x);
      return a * (v.at(-1) ?? 0) + y - a * x;
    },
    hint: "The differences grow by the factor a.",
  },
  {
    id: "twin",
    name: "Two Sequences in One",
    level: "medium",
    text: "the numbers at the places 0, 2, 4 … and those at 1, 3, 5 … each have equal steps of their own",
    make: (r) => {
      const a = r.int(1, 20),
        b = r.int(1, 40),
        d = r.int(1, 9),
        e = -r.int(1, 9);
      return range(6).map((i) => (i % 2 ? b + ((i - 1) / 2) * e : a + (i / 2) * d));
    },
    next: (v) => 2 * (v.at(-2) ?? 0) - (v.at(-4) ?? 0),
    hint: "Jumps up and down: cover every other number.",
  },
];
const speed = (): Problem[] => [
  ...NEXT.map((q) =>
    one<[number[]]>(
      `seq-${q.id}`,
      `What Comes Next? ${q.name}`,
      q.level,
      2,
      ["sequences"],
      `In \`v\`, ${q.text}. Return the next number.`,
      [["v", "int[]", made("5 to 7 numbers", (r: Rng) => q.make(r), [])]],
      "int",
      (v) => q.next(v),
      [
        q.hint,
        "Write one line under the other.",
        "Check your rule on all numbers, not only on the last two.",
      ],
      "Guessing from the last step alone.",
    ),
  ),
  one<[number[], number[]]>(
    "fr-add",
    "Add Two Fractions",
    "easy",
    1,
    ["fractions"],
    `Add the fractions a[0]/a[1] and b[0]/b[1]. ${FRACTION}`,
    [
      ["a", "int[]", FRAC],
      ["b", "int[]", FRAC],
    ],
    "int[]",
    ([a = 0, b = 1], [c = 0, d = 1]) => lowest(a * d + c * b, b * d),
    [
      "Cross-multiply, then shorten.",
      "The greatest common divisor shortens in one step.",
      "In a test: 1/6 + 1/4 = 5/12 without writing.",
    ],
    "Adding tops and bottoms.",
  ),
  one<[number[], number[]]>(
    "fr-compare",
    "Which Is Larger?",
    "easy",
    1,
    ["fractions"],
    "Return 1 if a[0]/a[1] is larger than b[0]/b[1], -1 if it's smaller, 0 if they're equal. Don't use decimals.",
    [
      ["a", "int[]", FRAC],
      ["b", "int[]", FRAC],
    ],
    "int",
    ([a = 0, b = 1], [c = 0, d = 1]) => Math.sign(a * d - c * b),
    [
      "Multiply crosswise.",
      "7/12 against 4/7: 49 against 48.",
      "Decimals can be equal although the fractions aren't.",
    ],
    "Comparing rounded decimals.",
  ),
  one<[number, number]>(
    "digits-product",
    "Split It to Multiply It",
    "easy",
    1,
    ["multiplication"],
    "Multiply two two-digit numbers the way you'd do it in your head: return the four parts `[tens × tens, tens × ones, ones × tens, ones × ones]` of `a` × `b`; their sum is the product.",
    [
      ["a", "int", whole(11, 99)],
      ["b", "int", whole(11, 99)],
    ],
    "int[]",
    (a, b) => {
      const [p, q, r, s] = [a - (a % 10), a % 10, b - (b % 10), b % 10];
      return [p * r, p * s, q * r, q * s];
    },
    ["47 = 40 + 7.", "Say the largest part first and add on.", "Or use (50 − 3) × 23."],
    "Forgetting one of the cross parts.",
  ),
  one<[number, number]>(
    "near-square",
    "Around a Square",
    "easy",
    1,
    ["multiplication"],
    "a × b with an even difference is m² − d², with m in the middle. Return `[m, d]`, d ≥ 0. The difference of `a` and `b` is made even by adding 1 to b if need be.",
    [
      ["a", "int", whole(11, 99)],
      ["b", "int", whole(11, 99)],
    ],
    "int[]",
    (a, b0) => {
      const b = (a + b0) % 2 ? b0 + 1 : b0;
      return [(a + b) / 2, Math.abs(a - b) / 2];
    },
    ["47 × 53 = 50² − 3².", "The middle is the mean.", "Know the squares up to 30 by heart."],
    "Taking d as the whole difference.",
  ),
  one<[number, number]>(
    "percent-swap",
    "Percent Can Be Swapped",
    "easy",
    1,
    ["percent"],
    [
      "Return `p` percent of `n`. (And notice that it's the same as n percent of p: 16% of 25 is 25% of 16.)",
      FIVE,
    ],
    [
      ["p", "int", whole(1, 99)],
      ["n", "int", whole(1, 500)],
    ],
    "double",
    (p, n) => (p * n) / 100,
    ["p × n / 100.", "Choose the easier of the two ways.", "10% and 1% are building blocks."],
    "Dividing by 10 only.",
  ),
  one<[number]>(
    "estimate-root",
    "A Root Without a Machine",
    "medium",
    1,
    ["roots", "estimates"],
    [
      "Estimate √n in your head: let a be the largest whole number with a² ≤ n, and return a + (n − a²) / (2a).",
      FIVE,
    ],
    [["n", "int", whole(1, 999, 100000)]],
    "double",
    (n) => {
      const a = Math.floor(Math.sqrt(n));
      return a + (n - a * a) / (2 * a);
    },
    [
      "Nearest square below.",
      "The rest divided by twice the root.",
      "It's always a little too large.",
    ],
    "Dividing by a instead of 2a.",
  ),
  one<[number, number]>(
    "zeta-eight",
    "An 80-Question Test",
    "easy",
    1,
    ["test strategy"],
    "Right answers give 1 point, wrong ones take 1 away, skipped ones give 0. You're right with `p` percent on the questions you're unsure of. Return the expected points, times 100, for answering `n` of those.",
    [
      ["p", "int", whole(0, 100)],
      ["n", "int", whole(1, 30)],
    ],
    "int",
    (p, n) => n * (p - (100 - p)),
    [
      "p × (+1) + (1 − p) × (−1) = 2p − 1.",
      "Below 50%, skip.",
      "Speed matters more than the last hard question.",
    ],
    "Forgetting that a wrong answer costs.",
  ),
  one<[number[], number]>(
    "make-24",
    "Reach the Number",
    "hard",
    4,
    ["games", "search"],
    "Use each of the four `numbers` exactly once with +, − and × in any order and with any brackets. Return true if `goal` can be reached.",
    [
      [
        "numbers",
        "int[]",
        made("4 numbers from 1 to 9", (r: Rng) => r.many(4, () => r.int(1, 9)), [[1, 1, 1, 1]]),
      ],
      ["goal", "int", whole(1, 40, 60)],
    ],
    "bool",
    (v, g) => {
      const go = (l: number[]): boolean =>
        l.length === 1
          ? l[0] === g
          : l.some((a, i) =>
              l.some(
                (b, j) =>
                  i !== j &&
                  [a + b, a - b, a * b].some((x) =>
                    go([...l.filter((_, k) => k !== i && k !== j), x]),
                  ),
              ),
            );
      return go(v);
    },
    [
      "Choose two numbers, join them, and go on with three.",
      "Recursion over smaller lists.",
      "6 × 4, 8 × 3, 12 × 2: look for factors of the goal.",
    ],
    "Working only from left to right.",
  ),
  one<[number[], number]>(
    "mm-game",
    "Make Me a Market",
    "medium",
    3,
    ["market making", "simulation"],
    "You quote the price `mid` ± 1: others may buy from you at mid + 1 or sell to you at mid − 1, one piece each. `orders` has 1 for someone who buys and −1 for someone who sells. After each trade you move mid by 1 in the direction of the trade: up after a buy. Return `[your pieces, your money, last mid]`.",
    [
      [
        "orders",
        "int[]",
        made(
          "1 to 200 numbers, 1 or -1",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : r.int(4, 7), () => (r.next() < 0.55 ? 1 : -1)),
          [[1], [-1, 1]],
        ),
      ],
      ["mid", "int", whole(20, 90, 500)],
    ],
    "int[]",
    (o, m0) => {
      let m = m0,
        p = 0,
        c = 0;
      for (const x of o) {
        if (x > 0) {
          p -= 1;
          c += m + 1;
        } else {
          p += 1;
          c -= m - 1;
        }
        m += x;
      }
      return [p, c, m];
    },
    [
      "They buy: you lose a piece and gain mid + 1.",
      "Then move your quote.",
      "Your profit is money + pieces × the final true price.",
    ],
    "Moving the price before the trade is booked.",
  ),
  one<[number, number, number]>(
    "bid-ask-ev",
    "Is the Offer Good?",
    "easy",
    3,
    ["expected value", "market making"],
    'The sum of `dice` fair dice will be paid to whoever holds the contract. Someone offers to sell it to you at `ask` / 10 and to buy it from you at `bid` / 10. Return "buy", "sell" or "pass": buy if the expected sum is above ask, sell if it\'s below bid.',
    [
      ["dice", "int", whole(1, 6)],
      ["bid", "int", whole(20, 200)],
      ["ask", "int", whole(25, 230)],
    ],
    "string",
    (d, b, a) => (35 * d > a ? "buy" : 35 * d < b ? "sell" : "pass"),
    [
      "A die is worth 3.5.",
      "Compare with both prices.",
      "Between the two, there's nothing to earn.",
    ],
    "Taking the middle of 1 and 6 × dice.",
  ),
];

/* -------------------------------------------------------------------------------- Chances */

const diceWays = (n: number, faces: number): number[] => {
  let w = [1];
  for (let i = 0; i < n; i += 1) {
    const x = Array.from({ length: w.length + faces }, () => 0);
    w.forEach((c, s) => {
      for (let f = 1; f <= faces; f += 1) x[s + f] = (x[s + f] ?? 0) + c;
    });
    w = x;
  }
  return w;
};
const chances = (): Problem[] => {
  const N = whole(1, 6, 12),
    F = whole(4, 8, 20);
  return [
    one<[number, number, number]>(
      "pr-dice-sum",
      "The Sum of Some Dice",
      "medium",
      1,
      ["dice", "dynamic programming"],
      ["Return the chance that the sum of `n` fair dice with `faces` faces is exactly `s`.", FIVE],
      [
        ["n", "int", N],
        ["faces", "int", F],
        ["s", "int", whole(1, 25, 120)],
      ],
      "double",
      (n, f, s) => (diceWays(n, f)[s] ?? 0) / f ** n,
      [
        "Ways to reach s with n dice: add up those with n − 1.",
        "Divide by faces^n.",
        "Two dice: 7 is the most likely, 1/6.",
      ],
      "Believing that all sums are equally likely.",
    ),
    one<[number, number, number]>(
      "pr-dice-least",
      "At Least This Much",
      "medium",
      1,
      ["dice", "dynamic programming"],
      ["Return the chance that the sum of `n` fair dice with `faces` faces is at least `s`.", FIVE],
      [
        ["n", "int", N],
        ["faces", "int", F],
        ["s", "int", whole(1, 25, 120)],
      ],
      "double",
      (n, f, s) => sum(diceWays(n, f).slice(Math.max(0, s))) / f ** n,
      [
        "Work out all sums, add up the tail.",
        "For the low side use the symmetry.",
        "s = n is certain.",
      ],
      "Leaving out s itself.",
    ),
    one<[number, number]>(
      "pr-max-die",
      "The Highest of N Dice",
      "medium",
      2,
      ["dice", "expected value"],
      ["Return the expected value of the largest of `n` fair dice with `faces` faces.", FIVE],
      [
        ["n", "int", whole(1, 5, 30)],
        ["faces", "int", whole(2, 12, 100)],
      ],
      "double",
      (n, f) => f - sum(range(f).map((k) => (k / f) ** n)),
      [
        "P(max ≤ k) = (k/f)^n.",
        "The expected value is the sum of P(max ≥ k).",
        "Two ordinary dice: 4.47.",
      ],
      "Taking n × 3.5.",
    ),
    one<[number, number]>(
      "pr-reroll",
      "Keep It or Roll Again",
      "medium",
      2,
      ["dice", "optimal stopping"],
      [
        "You roll a die with `faces` faces and are paid what it shows, or roll again; there are at most `rolls` rolls, and the last one counts. Return the expected value if you play as well as possible.",
        FIVE,
      ],
      [
        ["faces", "int", whole(4, 12, 100)],
        ["rolls", "int", whole(1, 5, 20)],
      ],
      "double",
      (f, r) => {
        let v = (f + 1) / 2;
        for (let i = 1; i < r; i += 1) v = sum(range(f).map((k) => Math.max(k + 1, v))) / f;
        return v;
      },
      [
        "Work backwards from the last roll.",
        "Keep it if it's more than what rolling again is worth.",
        "Three rolls of an ordinary die: 4.67.",
      ],
      "Deciding by a feeling such as “keep 4 and more” in every round.",
    ),
    one<[number, number]>(
      "pr-coupon",
      "Collect Them All",
      "medium",
      2,
      ["expected value", "coupon collector"],
      [
        "Each packet holds one of `n` pictures, all equally likely. You have `have` different ones already. Return the expected number of further packets until you have all.",
        FIVE,
      ],
      [
        ["n", "int", whole(1, 12, 200)],
        ["have", "int", whole(0, 5)],
      ],
      "double",
      (n, h) => sum(range(Math.max(0, n - h)).map((i) => n / (i + 1))),
      [
        "With k missing, the chance of a new one is k/n.",
        "So it takes n/k packets on average.",
        "Add them up: linearity of expectation.",
      ],
      "Expecting n packets.",
      { fit: ([n, h]) => [n, Math.min(n, h)] },
    ),
    one<[number, number, number]>(
      "pr-ruin",
      "Ruin or Riches",
      "hard",
      4,
      ["random walk", "gambler's ruin"],
      [
        "You have `start` rupees and win or lose 1 in each round; you win with `p` percent. You stop at 0 or at `goal`. Return the chance to reach the goal.",
        FIVE,
      ],
      [
        ["start", "int", whole(1, 9)],
        ["goal", "int", whole(10, 20, 40)],
        ["p", "int", whole(35, 65)],
      ],
      "double",
      (s, g, p) => {
        const q = (100 - p) / p;
        return p === 50 ? s / g : (1 - q ** s) / (1 - q ** g);
      },
      [
        "With 50%, it's start / goal.",
        "Else with q = (1 − p)/p: (1 − q^start) / (1 − q^goal).",
        "Even 49% hurts a lot when the way is long.",
      ],
      "Using the fair formula for an unfair game.",
    ),
    one<[number, number]>(
      "pr-ruin-time",
      "How Long Will It Last?",
      "medium",
      4,
      ["random walk"],
      "A fair game: you win or lose 1 with equal chances and stop at 0 or at `goal`. Return the expected number of rounds from `start`.",
      [
        ["start", "int", whole(1, 12, 500)],
        ["goal", "int", whole(13, 30, 1000)],
      ],
      "int",
      (s, g) => s * (g - s),
      [
        "Let E(k) be the time from k: E(k) = 1 + (E(k−1) + E(k+1)) / 2.",
        "The solution is k × (goal − k).",
        "From the middle it takes longest.",
      ],
      "Expecting it to be over after a few rounds.",
    ),
    one<[string]>(
      "pr-pattern",
      "Waiting for a Pattern",
      "hard",
      4,
      ["coins", "waiting time"],
      "A fair coin is thrown until the `pattern` of H and T appears. Return the expected number of throws: the sum of 2^k over every length k for which the first k letters of the pattern equal its last k letters (the whole pattern included).",
      [
        [
          "pattern",
          "string",
          made(
            "1 to 20 letters H or T",
            (r: Rng, big: boolean) =>
              r.many(big ? 20 : r.int(2, 5), () => r.pick(["H", "T"])).join(""),
            ["H", "HH", "HTH"],
          ),
        ],
      ],
      "int",
      (p) =>
        sum(
          range(p.length).map((i) =>
            p.slice(0, i + 1) === p.slice(p.length - i - 1) ? 2 ** (i + 1) : 0,
          ),
        ),
      [
        "HH takes 6 throws, HT only 4.",
        "Which beginnings are also endings?",
        "A pattern that overlaps itself comes in clumps, so one waits longer for the first.",
      ],
      "Answering 2^length for every pattern.",
    ),
    one<[string]>(
      "pr-pattern-dp",
      "Not This Pattern",
      "hard",
      4,
      ["coins", "dynamic programming"],
      [
        "A fair coin is thrown as often as the first number in `text` says; the second word is a pattern of H and T. Return the chance that the pattern never appears.",
        FIVE,
      ],
      [
        [
          "text",
          "string",
          made(
            "a number from 1 to 40, a space, and 1 to 5 letters H or T",
            (r: Rng, big: boolean) =>
              `${big ? r.int(20, 40) : r.int(4, 9)} ${r.many(r.int(2, big ? 5 : 3), () => r.pick(["H", "T"])).join("")}`,
            ["1 H", "3 HH"],
          ),
        ],
      ],
      "double",
      (t) => {
        const [n = "1", p = "H"] = t.split(" ");
        let m = new Map([["", 1]]);
        for (let i = 0; i < Number(n); i += 1) {
          const x = new Map<string, number>();
          for (const [s, c] of m)
            for (const l of "HT") {
              let w = s + l;
              if (w.endsWith(p)) continue;
              while (w && !p.startsWith(w)) w = w.slice(1);
              x.set(w, (x.get(w) ?? 0) + c / 2);
            }
          m = x;
        }
        return sum([...m.values()]);
      },
      [
        "Remember only how much of the pattern stands at the end.",
        "One chance for each such state.",
        "When the whole pattern is there, that part is lost.",
      ],
      "Multiplying the chances of overlapping places as if they were independent.",
    ),
    one<[number[][], number, number]>(
      "pr-markov",
      "Where Will It Be?",
      "medium",
      5,
      ["Markov chain"],
      [
        "`m[i][j]` is the chance in percent to go from state i to state j; each row adds up to 100. You begin in `start`. Return the chance to be in state 0 after `steps` steps.",
        FIVE,
      ],
      [
        [
          "m",
          "int[][]",
          made(
            "3 rows of 3 numbers",
            (r: Rng) =>
              r.many(3, () => {
                const a = r.int(0, 100),
                  b = r.int(0, 100 - a);
                return [a, b, 100 - a - b];
              }),
            [
              [
                [100, 0, 0],
                [0, 100, 0],
                [0, 0, 100],
              ],
            ],
          ),
        ],
        ["start", "int", whole(0, 2)],
        ["steps", "int", whole(1, 5, 60)],
      ],
      "double",
      (m, s, n) => {
        let v = [0, 0, 0].map((_, i) => Number(i === s));
        for (let t = 0; t < n; t += 1)
          v = [0, 1, 2].map((j) => sum(v.map((x, i) => (x * (m[i]?.[j] ?? 0)) / 100)));
        return v[0] ?? 0;
      },
      [
        "One chance for each state.",
        "A step mixes them with the rows.",
        "After many steps, the start is often forgotten.",
      ],
      "Multiplying along one path only.",
    ),
    one<[number[][]]>(
      "pr-hitting",
      "How Long Until State 2?",
      "hard",
      5,
      ["Markov chain", "linear equations"],
      [
        "`m[i][j]` is the chance in percent to go from state i to state j. State 2 is the goal, and it can be reached from 0 and from 1. Return the expected number of steps from state 0.",
        FIVE,
      ],
      [
        [
          "m",
          "int[][]",
          made(
            "3 rows of 3 numbers; from 0 and 1, at least 5 percent go to 2",
            (r: Rng) => [
              ...r.many(2, () => {
                const c = r.int(5, 50),
                  a = r.int(0, 100 - c);
                return [a, 100 - a - c, c];
              }),
              [0, 0, 100],
            ],
            [
              [
                [0, 0, 100],
                [0, 0, 100],
                [0, 0, 100],
              ],
            ],
          ),
        ],
      ],
      "double",
      (m) => {
        const g = (i: number, j: number) => (m[i]?.[j] ?? 0) / 100;
        const a = 1 - g(0, 0),
          b = -g(0, 1),
          c = -g(1, 0),
          d = 1 - g(1, 1);
        return (d - b) / (a * d - b * c);
      },
      [
        "x = 1 + m00·x + m01·y, and the same for y.",
        "Two equations, two unknowns.",
        "First-step analysis solves most interview puzzles.",
      ],
      "Simulating instead of solving.",
    ),
    one<[number, number, number]>(
      "pr-hyper",
      "Cards Without Putting Back",
      "medium",
      1,
      ["cards", "combinations"],
      [
        "From a deck of 52 cards with `good` good ones you draw `draw` cards. Return the chance to have exactly `want` good ones.",
        FIVE,
      ],
      [
        ["good", "int", whole(1, 26)],
        ["draw", "int", whole(1, 13)],
        ["want", "int", whole(0, 5)],
      ],
      "double",
      (g, d, w) => {
        const c = (n: number, k: number): number =>
          k < 0 || k > n ? 0 : range(k).reduce((x, i) => (x * (n - i)) / (i + 1), 1);
        return (c(g, w) * c(52 - g, d - w)) / c(52, d);
      },
      [
        "Ways to choose the good ones × ways to choose the others.",
        "Divided by all hands.",
        "Impossible cases give 0.",
      ],
      "Using the binomial formula: the cards change as you draw.",
    ),
    one<[number]>(
      "pr-birthday",
      "Two on the Same Day",
      "easy",
      1,
      ["birthday problem"],
      [
        "Return the chance that among `n` people at least two share a birthday (365 equally likely days).",
        FIVE,
      ],
      [["n", "int", whole(1, 40, 400)]],
      "double",
      (n) => 1 - range(n).reduce((p, i) => p * Math.max(0, (365 - i) / 365), 1),
      [
        "The chance that all differ is easier.",
        "365/365 × 364/365 × …",
        "23 people are enough for more than a half.",
      ],
      "Thinking of people who share YOUR birthday.",
    ),
    one<[number, number]>(
      "pr-derange",
      "Nobody Gets Their Own Hat",
      "medium",
      1,
      ["permutations"],
      [
        "`n` people take a hat at random. Return the chance that exactly `k` of them get their own.",
        FIVE,
      ],
      [
        ["n", "int", whole(1, 8, 18)],
        ["k", "int", whole(0, 3)],
      ],
      "double",
      (n, k) => {
        if (k > n) return 0;
        const m = n - k;
        let s = 0,
          f = 1;
        for (let i = 0; i <= m; i += 1) {
          if (i) f *= i;
          s += (i % 2 ? -1 : 1) / f;
        }
        return s / range(k).reduce((p, i) => p * (i + 1), 1);
      },
      [
        "Nobody: 1 − 1/1! + 1/2! − 1/3! …, about 1/e.",
        "Exactly k: the same sum up to n − k, divided by k!.",
        "On average, one person gets the right hat, for any n.",
      ],
      "Multiplying (n−1)/n for each person.",
    ),
    one<[number[], number[]]>(
      "pr-bayes-urn",
      "Which Coin Was It?",
      "medium",
      3,
      ["Bayes"],
      [
        "A coin was chosen at random among several; coin i shows heads with `heads[i]` percent. Then `seen` = [number of heads, number of tails] was thrown with it. Return the chance that it was coin 0.",
        FIVE,
      ],
      [
        [
          "heads",
          "int[]",
          made(
            "2 to 6 numbers from 1 to 99",
            (r: Rng, big: boolean) => r.many(big ? 6 : r.int(2, 3), () => r.int(1, 99)),
            [[50, 99]],
          ),
        ],
        [
          "seen",
          "int[]",
          made("two numbers from 0 to 10", (r: Rng) => [r.int(0, 6), r.int(0, 6)], [[0, 0]]),
        ],
      ],
      "double",
      (h, [a = 0, b = 0]) => {
        const l = h.map((p) => (p / 100) ** a * (1 - p / 100) ** b);
        return (l[0] ?? 0) / sum(l);
      },
      [
        "How well does each coin explain what was seen?",
        "Its share of the sum is the answer.",
        "With nothing seen, all are equally likely.",
      ],
      "Choosing the coin with the best fit and saying 100%.",
    ),
    one<[number[], number[]]>(
      "pr-kelly-pick",
      "Which Bet Would You Take?",
      "medium",
      6,
      ["expected value", "Kelly"],
      [
        "Bet i is won with `p[i]` percent and then pays `odds[i]` times the stake as profit; else the stake is lost. Return the best share of your money to put on the best bet: the largest value of (p·odds − (1 − p)) / odds, or 0 if none is above 0.",
        FIVE,
      ],
      [
        ["p", "int[]", nums(1, 99)],
        ["odds", "int[]", nums(1, 9)],
      ],
      "double",
      (p, o) =>
        Math.max(
          0,
          ...p.map((x, i) => {
            const b = o[i] ?? 1,
              q = x / 100;
            return (q * b - (1 - q)) / b;
          }),
        ),
      [
        "Edge divided by odds: Kelly's rule.",
        "A negative edge: don't play.",
        "Most people bet half of it: less swing for little less growth.",
      ],
      "Betting everything on the largest expected value.",
      {
        fit: ([a, b]) => {
          const n = Math.min(a.length, b.length);
          return [a.slice(0, n), b.slice(0, n)];
        },
      },
    ),
    one<[number[], number]>(
      "pr-growth",
      "Bet Too Much and Go Broke",
      "hard",
      6,
      ["Kelly", "growth"],
      [
        "In every round you put `share` percent of your money on a bet that doubles the stake or loses it. `rounds` holds 1 for won and 0 for lost. You begin with 100. Return what you have at the end.",
        FIVE,
      ],
      [
        [
          "rounds",
          "int[]",
          made(
            "1 to 40 numbers, 0 or 1",
            (r: Rng, big: boolean) =>
              r.many(big ? 40 : r.int(4, 7), () => (r.next() < 0.58 ? 1 : 0)),
            [[1], [0]],
          ),
        ],
        ["share", "int", whole(1, 90)],
      ],
      "double",
      (r, s) => r.reduce((m, w) => (m * (100 + (w ? s : -s))) / 100, 100),
      [
        "Multiply by 1 + s or 1 − s.",
        "The order of wins and losses doesn't matter.",
        "Up 50%, down 50%: you've lost a quarter.",
      ],
      "Adding and subtracting a fixed amount.",
    ),
    one<[number, number]>(
      "pr-secretary",
      "When Do You Stop Looking?",
      "hard",
      6,
      ["optimal stopping"],
      [
        "`n` candidates come in random order. You let the first `r` pass and then take the first one who's better than all before; if none comes, you get nobody. Return the chance to get the best one of all.",
        FIVE,
      ],
      [
        ["n", "int", whole(2, 12, 300)],
        ["r", "int", whole(0, 6, 150)],
      ],
      "double",
      (n, r) => (r === 0 ? 1 / n : (r / n) * sum(range(n - r).map((i) => 1 / (r + i)))),
      [
        "The best one stands at place i with 1/n.",
        "You get them if the best of those before was among the first r: r / (i − 1).",
        "The best r is about n / e, and so is the chance.",
      ],
      "Letting half of them pass.",
      { fit: ([n, r]) => [n, Math.min(r, n - 1)] },
    ),
    one<[number, number]>(
      "pr-uniform-meet",
      "Will They Meet?",
      "easy",
      3,
      ["geometry"],
      [
        "Two people arrive at random moments within `hour` minutes and each waits `wait` minutes. Return the chance that they meet.",
        FIVE,
      ],
      [
        ["hour", "int", whole(30, 60, 600)],
        ["wait", "int", whole(1, 30)],
      ],
      "double",
      (h, w) => 1 - (Math.max(0, h - w) / h) ** 2,
      [
        "Draw a square: one side for each of them.",
        "They miss each other in two triangles.",
        "15 minutes of 60: 7/16.",
      ],
      "Answering 2 × wait / hour.",
    ),
    one<[number[], number[]]>(
      "pr-two-stage",
      "A Tree With Two Steps",
      "easy",
      3,
      ["total probability"],
      [
        "Branch i is taken with the weight `w[i]` (divide by the sum) and then leads to a win with `p[i]` percent. Return the chance of a win.",
        FIVE,
      ],
      [
        ["w", "int[]", nums(1, 9, 2)],
        ["p", "int[]", nums(0, 100, 2)],
      ],
      "double",
      (w, p) => sum(w.map((x, i) => (x * (p[i] ?? 0)) / 100)) / sum(w),
      [
        "Chance of the branch × chance in it, added up.",
        "It's a weighted mean.",
        "Draw the tree, always.",
      ],
      "Averaging the chances without the weights.",
      {
        fit: ([a, b]) => {
          const n = Math.min(a.length, b.length);
          return [a.slice(0, n), b.slice(0, n)];
        },
      },
    ),
    one<[number, number]>(
      "pr-order-stat",
      "The Middle of Three",
      "medium",
      2,
      ["order statistics"],
      [
        "`n` numbers are drawn at random between 0 and 100. Return the expected value of the `k`-th smallest: 100 × k / (n + 1).",
        FIVE,
      ],
      [
        ["n", "int", whole(1, 9, 200)],
        ["k", "int", whole(1, 9, 200)],
      ],
      "double",
      (n, k) => (100 * k) / (n + 1),
      [
        "n points cut the line into n + 1 pieces.",
        "By symmetry all pieces are equally long on average.",
        "The largest of two is at 66.7.",
      ],
      "Dividing by n.",
      { fit: ([n, k]) => [n, Math.min(n, k)] },
    ),
    one<[number]>(
      "pr-ants",
      "Ants on a Stick",
      "easy",
      5,
      ["puzzle"],
      [
        "`n` ants sit on the corners of a polygon with n corners. Each walks along a side, left or right with equal chances. Return the chance that no two meet.",
        FIVE,
      ],
      [["n", "int", whole(3, 9, 30)]],
      "double",
      (n) => 2 / 2 ** n,
      ["When does nobody meet?", "All must go the same way round.", "Two such cases of 2^n."],
      "Answering 1/2^n.",
    ),
    one<[number, number]>(
      "pr-poisson",
      "Orders in a Second",
      "medium",
      3,
      ["Poisson"],
      [
        "On average `rate` orders arrive in a second, independently. Return the chance that exactly `k` arrive.",
        FIVE,
      ],
      [
        ["rate", "int", whole(1, 9, 30)],
        ["k", "int", whole(0, 9, 40)],
      ],
      "double",
      (l, k) => range(k).reduce((p, i) => (p * l) / (i + 1), Math.exp(-l)),
      [
        "e^(−rate) × rate^k / k!.",
        "Build it up step by step: factorials overflow.",
        "Real orders come in clumps, so real tails are fatter.",
      ],
      "Working out k! as an int.",
    ),
  ];
};

/* -------------------------------------------------------------------------- Signals and tests */

const PRICES: Gen<number[]> = made(
  "3 to 500 prices from 50 to 1,000",
  (r: Rng, big: boolean) => {
    let p = r.int(90, 300);
    return r.many(
      big ? 400 : r.int(6, 8),
      () => (p = Math.max(50, Math.min(1000, p + r.int(-6, 7)))),
    );
  },
  [
    [100, 100, 100],
    [100, 110, 99],
  ],
);
const RETURNS: Gen<number[]> = made(
  "2 to 500 daily results in basis points (0.01%) from -300 to 300",
  (r: Rng, big: boolean) => r.many(big ? 400 : r.int(5, 8), () => r.int(-90, 100)),
  [
    [10, 10],
    [-5, 5],
  ],
);
const pair = {
  fit: ([a, b]: [number[], number[]]): [number[], number[]] => {
    const n = Math.min(a.length, b.length);
    return [a.slice(0, n), b.slice(0, n)];
  },
};
const research = (): Problem[] => [
  one<[number[]]>(
    "qr-returns",
    "From Prices to Returns",
    "easy",
    1,
    ["returns"],
    "Return the return of each day over the day before in basis points (1% = 100), rounded down.",
    [["prices", "int[]", PRICES]],
    "int[]",
    (p) => p.slice(1).map((x, i) => Math.floor((10000 * (x - (p[i] ?? 1))) / (p[i] ?? 1))),
    [
      "(new − old) / old × 10,000.",
      "One fewer than prices.",
      "Models work on returns: prices wander off.",
    ],
    "Dividing by the new price.",
  ),
  one<[number[]]>(
    "qr-log",
    "Returns You Can Add",
    "medium",
    1,
    ["returns", "logs"],
    ["Return the sum of the log returns ln(p[i] / p[i−1]) over the whole series.", FIVE],
    [["prices", "int[]", PRICES]],
    "double",
    (p) => Math.log((p.at(-1) ?? 1) / (p[0] ?? 1)),
    [
      "The sum telescopes.",
      "Only the first and the last price matter.",
      "Simple returns can't be added over time.",
    ],
    "Adding simple returns.",
  ),
  one<[number[]]>(
    "qr-sharpe",
    "Reward for Risk",
    "easy",
    2,
    ["Sharpe ratio"],
    [
      "Return the yearly Sharpe ratio: mean / standard deviation (divide by n) × √252; 0 if nothing varies.",
      FIVE,
    ],
    [["results", "int[]", RETURNS]],
    "double",
    (r) => {
      const s = Math.sqrt(variance(r));
      return s ? (mean(r) / s) * Math.sqrt(252) : 0;
    },
    [
      "Mean over spread.",
      "Days to years: times the root of 252.",
      "Above 2 is very good, above 5 for a slow strategy is a mistake somewhere.",
    ],
    "Multiplying by 252.",
  ),
  one<[number[]]>(
    "qr-drawdown",
    "The Worst Fall",
    "medium",
    2,
    ["drawdown"],
    "`results` are daily profits in rupees, starting from 0. Return the largest fall from an earlier high of the running total (the start at 0 counts as a high).",
    [["results", "int[]", RETURNS]],
    "int",
    (r) => {
      let t = 0,
        h = 0,
        w = 0;
      for (const x of r) {
        t += x;
        h = Math.max(h, t);
        w = Math.max(w, h - t);
      }
      return w;
    },
    [
      "Running total and its highest value so far.",
      "The distance between them is the drawdown.",
      "It's what makes people give up a good strategy.",
    ],
    "Largest daily loss.",
  ),
  one<[number[]]>(
    "qr-underwater",
    "How Long Under Water?",
    "medium",
    2,
    ["drawdown"],
    "`results` are daily profits, starting from 0. Return the longest number of days in a row on which the running total lies below its earlier high (the start at 0 counts).",
    [["results", "int[]", RETURNS]],
    "int",
    (r) => {
      let t = 0,
        h = 0,
        n = 0,
        w = 0;
      for (const x of r) {
        t += x;
        if (t >= h) {
          h = t;
          n = 0;
        } else w = Math.max(w, (n += 1));
      }
      return w;
    },
    [
      "A new high, or equal: back to 0.",
      "Else one day longer.",
      "Three years under water: would you still believe in it?",
    ],
    "Counting losing days.",
  ),
  one<[number[], number]>(
    "qr-momentum",
    "Follow the Trend",
    "medium",
    3,
    ["backtest", "signals"],
    "On each day i ≥ `k` you hold one piece from p[i] to p[i+1] if p[i] > p[i−k], and are short one piece if p[i] < p[i−k]; else nothing. Return the total profit.",
    [
      ["p", "int[]", PRICES],
      ["k", "int", whole(1, 3)],
    ],
    "int",
    (p, k) =>
      sum(
        range(Math.max(0, p.length - 1 - k)).map((j) => {
          const i = j + k;
          return Math.sign((p[i] ?? 0) - (p[i - k] ?? 0)) * ((p[i + 1] ?? 0) - (p[i] ?? 0));
        }),
      ),
    [
      "The signal may use p[i], not p[i+1].",
      "Profit = position × next change.",
      "The last day has no next one.",
    ],
    "Trading at the price the signal was made with, one day too early.",
  ),
  one<[number[], number, number]>(
    "qr-meanrev",
    "Too Far From the Mean",
    "hard",
    3,
    ["backtest", "mean reversion"],
    "Let m be the sum of the `k` prices before day i. If k × p[i] > m + k × `gap`, go short one piece until the next day; if k × p[i] < m − k × gap, go long. Return the total profit over all days that have k days before and one after.",
    [
      ["p", "int[]", PRICES],
      ["k", "int", whole(2, 3)],
      ["gap", "int", whole(0, 4)],
    ],
    "int",
    (p, k, g) => {
      let t = 0;
      for (let i = k; i + 1 < p.length; i += 1) {
        const m = sum(p.slice(i - k, i)),
          x = k * (p[i] ?? 0);
        const s = x > m + k * g ? -1 : x < m - k * g ? 1 : 0;
        t += s * ((p[i + 1] ?? 0) - (p[i] ?? 0));
      }
      return t;
    },
    [
      "The window ends the day before.",
      "Above: short, below: long.",
      "It earns in quiet times and loses in crashes.",
    ],
    "Including today in its own mean.",
  ),
  one<[number[], number[], number]>(
    "qr-costs",
    "What's Left After Costs?",
    "easy",
    3,
    ["backtest", "costs"],
    "`position[i]` is what you hold on day i (it began at 0), `change[i]` the price change on that day. Each piece traded costs `fee`. Return the profit after costs.",
    [
      ["position", "int[]", nums(-3, 3)],
      ["change", "int[]", nums(-9, 9)],
      ["fee", "int", whole(0, 3)],
    ],
    "int",
    (p, c, f) => sum(p.map((x, i) => x * (c[i] ?? 0) - f * Math.abs(x - (p[i - 1] ?? 0)))),
    [
      "Profit: position × change.",
      "Traded: |position − position before|.",
      "Many beautiful signals die here.",
    ],
    "Charging the fee on the position instead of the change.",
    {
      fit: ([a, b, f]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n), f];
      },
    },
  ),
  one<[number[], number[]]>(
    "qr-beta",
    "How Much Is Just the Market?",
    "medium",
    4,
    ["beta", "regression"],
    [
      "Return beta: the covariance of `stock` and `market` divided by the variance of market; 0 if the market never moves.",
      FIVE,
    ],
    [
      ["stock", "int[]", RETURNS],
      ["market", "int[]", RETURNS],
    ],
    "double",
    (a, b) => {
      const x = mean(a),
        y = mean(b),
        v = variance(b);
      return v ? mean(a.map((s, i) => (s - x) * ((b[i] ?? 0) - y))) / v : 0;
    },
    [
      "Covariance over variance.",
      "Beta 1.3: the stock moves 1.3% when the market moves 1%.",
      "Sell beta × market to be left with the stock's own story.",
    ],
    "Dividing by the stock's variance.",
    pair,
  ),
  one<[number[], number[]]>(
    "qr-ic",
    "Does the Signal Know Anything?",
    "medium",
    4,
    ["information coefficient"],
    [
      "Return the correlation between `signal[i]` and `next[i]`, the return that followed; 0 if one of them never changes.",
      FIVE,
    ],
    [
      ["signal", "int[]", nums(-9, 9, 2)],
      ["next", "int[]", RETURNS],
    ],
    "double",
    (a, b) => {
      const x = mean(a),
        y = mean(b),
        v = Math.sqrt(variance(a) * variance(b));
      return v ? mean(a.map((s, i) => (s - x) * ((b[i] ?? 0) - y))) / v : 0;
    },
    [
      "It's an ordinary correlation.",
      "0.05 is already good in real markets.",
      "Many weak, independent signals together are strong.",
    ],
    "Comparing with the return of the same day.",
    pair,
  ),
  one<[number[], number]>(
    "qr-autocorr",
    "Does Today Tell Tomorrow?",
    "medium",
    5,
    ["autocorrelation"],
    [
      "Return the correlation between r[i] and r[i + `lag`] using the mean and variance of the whole series: Σ (r[i] − m)(r[i+lag] − m) / Σ (r[i] − m)²; 0 if nothing varies.",
      FIVE,
    ],
    [
      ["r", "int[]", RETURNS],
      ["lag", "int", whole(1, 2)],
    ],
    "double",
    (r, k) => {
      const m = mean(r),
        d = sum(r.map((x) => (x - m) ** 2));
      return d ? sum(r.slice(k).map((x, i) => (x - m) * ((r[i] ?? 0) - m))) / d : 0;
    },
    [
      "One mean for all.",
      "Negative at lag 1: prices bounce between bid and ask.",
      "Below 2/√n, it's noise.",
    ],
    "Overlapping windows.",
  ),
  one<[number[]]>(
    "qr-ewma-vol",
    "Volatility With a Memory",
    "hard",
    5,
    ["volatility"],
    [
      "Begin with v = r[0]². For each next return: v = 0.94 × v + 0.06 × r². Return √v at the end.",
      FIVE,
    ],
    [["r", "int[]", RETURNS]],
    "double",
    (r) => Math.sqrt(r.slice(1).reduce((v, x) => 0.94 * v + 0.06 * x * x, (r[0] ?? 0) ** 2)),
    [
      "One number of memory.",
      "Large moves come in clusters: that's why it works.",
      "It's a GARCH model without a home level.",
    ],
    "Taking the root at each step.",
  ),
  one<[number[], number[]]>(
    "qr-spread-z",
    "Two Stocks on a Leash",
    "hard",
    4,
    ["pairs trading", "z-score"],
    [
      "The spread is a[i] − b[i]. Return how many standard deviations (divide by n) the last spread lies from the mean of all spreads; 0 if it never changes.",
      FIVE,
    ],
    [
      ["a", "int[]", PRICES],
      ["b", "int[]", PRICES],
    ],
    "double",
    (a, b) => {
      const s = a.map((x, i) => x - (b[i] ?? 0)),
        v = Math.sqrt(variance(s));
      return v ? ((s.at(-1) ?? 0) - mean(s)) / v : 0;
    },
    [
      "One spread for each day.",
      "Then a z-score of the last.",
      "Above 2: sell a, buy b, and hope the leash holds.",
    ],
    "Using correlation of prices as the reason to trade.",
    pair,
  ),
  one<[number, number]>(
    "qr-deflate",
    "You Tried a Hundred Ideas",
    "medium",
    6,
    ["overfitting", "multiple tests"],
    [
      "None of `tries` strategies has any skill. Each has a chance of `alpha` percent to look good by luck. Return the chance in percent that at least one looks good.",
      FIVE,
    ],
    [
      ["tries", "int", whole(1, 100, 1000)],
      ["alpha", "int", whole(1, 10)],
    ],
    "double",
    (n, a) => 100 * (1 - (1 - a / 100) ** n),
    [
      "1 − the chance that none does.",
      "Write down every idea you try.",
      "The best backtest of a hundred is mostly luck.",
    ],
    "Reporting only the winner.",
  ),
  one<[number[], number]>(
    "qr-walk",
    "Train, Test, Move On",
    "medium",
    6,
    ["walk-forward"],
    "Cut `n` = the length of `r` into windows: train on `size` days, test on the next `size` days, then move by size. In each test, hold the asset if the training sum was above 0, else nothing. Return the total of the tests; an unfinished test window counts as far as it goes.",
    [
      ["r", "int[]", RETURNS],
      ["size", "int", whole(1, 3)],
    ],
    "int",
    (r, k) => {
      let t = 0;
      for (let i = k; i < r.length; i += k)
        if (sum(r.slice(i - k, i)) > 0) t += sum(r.slice(i, i + k));
      return t;
    },
    [
      "The test of one window is the training of the next.",
      "Never use the test to decide.",
      "This is how a strategy would really have lived.",
    ],
    "Choosing the window size by looking at the result.",
  ),
  one<[number[], number[]]>(
    "qr-weights",
    "Less Risk With the Same Money",
    "hard",
    6,
    ["portfolio", "risk"],
    [
      "Two assets with the daily returns `a` and `b`. Return the weight w of a (b gets 1 − w) that makes the variance smallest: (var b − cov) / (var a + var b − 2·cov); 0.5 if the bottom is 0.",
      FIVE,
    ],
    [
      ["a", "int[]", RETURNS],
      ["b", "int[]", RETURNS],
    ],
    "double",
    (a, b) => {
      const x = mean(a),
        y = mean(b),
        c = mean(a.map((s, i) => (s - x) * ((b[i] ?? 0) - y))),
        d = variance(a) + variance(b) - 2 * c;
      return Math.abs(d) < 1e-9 ? 0.5 : (variance(b) - c) / d;
    },
    [
      "Three numbers: two variances and a covariance.",
      "The calmer one gets more.",
      "A weight above 1 means: short the other.",
    ],
    "Weights by return: means are far less certain than variances.",
    pair,
  ),
];

/* ------------------------------------------------------------------------------------ Options */

const cdf = (x: number) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
  const p =
    d *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
};
const S = whole(60, 140, 500),
  K = whole(60, 140, 500),
  VOL = whole(10, 60),
  DAYS = whole(10, 365);
const NOTE =
  "N(x) is worked out as in the statement: with t = 1 / (1 + 0.2316419·|x|) and d = e^(−x²/2) / √(2π), let p = d·t·(0.31938153 + t·(−0.356563782 + t·(1.781477937 + t·(−1.821255978 + t·1.330274429)))); N(x) = 1 − p for x ≥ 0, else p.";
const dOne = (s: number, k: number, v: number, d: number) => {
  const t = d / 365,
    q = (v / 100) * Math.sqrt(t);
  return [(Math.log(s / k) + (q * q) / 2) / q, q] as const;
};
const BS: {
  id: string;
  name: string;
  level: "medium" | "hard";
  text: string;
  get: (s: number, k: number, v: number, d: number) => number;
  hint: string;
}[] = [
  {
    id: "call",
    name: "What's a Call Worth?",
    level: "medium",
    text: "the price of a call: s·N(d1) − k·N(d2)",
    get: (s, k, v, d) => {
      const [a, q] = dOne(s, k, v, d);
      return s * cdf(a) - k * cdf(a - q);
    },
    hint: "At the money it's about 0.4 × s × volatility × √time.",
  },
  {
    id: "put",
    name: "What's a Put Worth?",
    level: "medium",
    text: "the price of a put: k·N(−d2) − s·N(−d1)",
    get: (s, k, v, d) => {
      const [a, q] = dOne(s, k, v, d);
      return k * cdf(q - a) - s * cdf(-a);
    },
    hint: "Check it with put–call parity: call − put = s − k when interest is 0.",
  },
  {
    id: "delta",
    name: "How Much Stock to Hedge?",
    level: "medium",
    text: "the delta of a call: N(d1)",
    get: (s, k, v, d) => cdf(dOne(s, k, v, d)[0]),
    hint: "It goes from 0 to 1, and is a little above 0.5 at the money.",
  },
  {
    id: "gamma",
    name: "How Fast Does the Hedge Change?",
    level: "hard",
    text: "gamma: e^(−d1²/2) / √(2π) / (s·σ·√t)",
    get: (s, k, v, d) => {
      const [a, q] = dOne(s, k, v, d);
      return Math.exp((-a * a) / 2) / Math.sqrt(2 * Math.PI) / (s * q);
    },
    hint: "Largest at the money, just before the end.",
  },
  {
    id: "vega",
    name: "What If Volatility Rises?",
    level: "hard",
    text: "vega for one point of volatility: s·e^(−d1²/2) / √(2π)·√t / 100",
    get: (s, k, v, d) => {
      const [a] = dOne(s, k, v, d);
      return (((s * Math.exp((-a * a) / 2)) / Math.sqrt(2 * Math.PI)) * Math.sqrt(d / 365)) / 100;
    },
    hint: "Long options have the most of it.",
  },
];
const LEGS: Gen<number[][]> = made(
  "1 to 8 rows [kind, strike, pieces]: kind 1 is a call, -1 a put, 0 the stock itself bought at the strike; pieces from -3 to 3",
  (r: Rng, big: boolean) =>
    r.many(big ? 8 : r.int(1, 3), () => [
      r.pick([1, 1, -1, -1, 0]),
      r.int(80, 120),
      r.pick([-2, -1, 1, 1, 2]),
    ]),
  [[[1, 100, 1]], [[-1, 100, 1]]],
);
const payoff = (l: number[][], s: number) =>
  sum(l.map(([k = 0, x = 0, n = 0]) => n * (k ? Math.max(0, k * (s - x)) : s - x)));
const options = (): Problem[] => [
  one<[number[][], number]>(
    "op-payoff",
    "What Is It Worth at the End?",
    "easy",
    1,
    ["payoff"],
    "Return the value of the whole position when the stock ends at `s`: a call pays max(0, s − strike), a put max(0, strike − s), the stock s − strike, each times its pieces.",
    [
      ["legs", "int[][]", LEGS],
      ["s", "int", whole(60, 150)],
    ],
    "int",
    payoff,
    [
      "One leg at a time.",
      "Sold options have negative pieces.",
      "What you paid for them isn't in it.",
    ],
    "Letting a call end below 0.",
  ),
  one<[number[][]]>(
    "op-worst",
    "How Much Can You Lose?",
    "medium",
    1,
    ["payoff", "risk"],
    "Return the smallest value the position can have at the end for a whole price of the stock from 0 to 300.",
    [["legs", "int[][]", LEGS]],
    "int",
    (l) => Math.min(...range(301).map((s) => payoff(l, s))),
    [
      "Try every price.",
      "The corners are at the strikes and at the ends.",
      "A sold call has no floor: here the end is at 300.",
    ],
    "Looking only at the strikes.",
  ),
  one<[number[][], number]>(
    "op-breakeven",
    "Where Do You Break Even?",
    "medium",
    1,
    ["payoff"],
    "The position cost `paid` (negative if you were paid). Return all whole prices of the stock from 0 to 300 at which the value at the end is exactly paid; at most the first 20.",
    [
      ["legs", "int[][]", LEGS],
      ["paid", "int", whole(-15, 25)],
    ],
    "int[]",
    (l, p) =>
      range(301)
        .filter((s) => payoff(l, s) === p)
        .slice(0, 20),
    ["Value at the end − paid = 0.", "A straddle has two such points.", "There may be none."],
    "Forgetting what you paid.",
  ),
  one<[number, number, number]>(
    "op-parity",
    "Something for Nothing",
    "medium",
    2,
    ["put-call parity", "arbitrage"],
    "Without interest, call − put must equal s − k. Given `call` − `put` as one number `gap`, the stock `s` and the strike `k`, return the riskless profit per piece you can lock in: |gap − (s − k)|.",
    [
      ["gap", "int", whole(-40, 40)],
      ["s", "int", S],
      ["k", "int", K],
    ],
    "int",
    (g, s, k) => Math.abs(g - (s - k)),
    [
      "Buy the cheap side, sell the dear one.",
      "Call − put is a forward.",
      "It holds whatever the stock does, without any model.",
    ],
    "Asking what the volatility is.",
  ),
  one<[number, number, number, number]>(
    "op-binomial",
    "A Tree of Prices",
    "hard",
    3,
    ["binomial tree"],
    [
      "A stock at `s` goes up by `up` percent or down by `down` percent in each of `steps` steps; no interest. Return the fair price of a call with the strike s: the expected payoff with the chance p = down / (up + down) for up, not the real one.",
      FIVE,
    ],
    [
      ["s", "int", whole(50, 150)],
      ["up", "int", whole(5, 30)],
      ["down", "int", whole(5, 30)],
      ["steps", "int", whole(1, 4, 12)],
    ],
    "double",
    (s, u, d, n) => {
      const p = d / (u + d);
      let v = range(n + 1).map((k) =>
        Math.max(0, s * (1 + u / 100) ** k * (1 - d / 100) ** (n - k) - s),
      );
      for (let i = n; i > 0; i -= 1)
        v = v.slice(0, i).map((x, k) => (1 - p) * x + p * (v[k + 1] ?? 0));
      return v[0] ?? 0;
    },
    [
      "The chance p makes the stock itself fair.",
      "Values at the end first, then backwards.",
      "What people believe about up or down doesn't matter: the hedge takes care of it.",
    ],
    "Using a half for up and down.",
  ),
  ...BS.map((b) =>
    one<[number, number, number, number]>(
      `op-${b.id}`,
      b.name,
      b.level,
      b.id === "call" || b.id === "put" ? 3 : 4,
      ["Black-Scholes", "greeks"],
      [
        `Without interest, let t = \`days\` / 365, σ = \`vol\` / 100, d1 = (ln(s / k) + σ²·t / 2) / (σ·√t) and d2 = d1 − σ·√t. Return ${b.text}.`,
        ...(["call", "put", "delta"].includes(b.id) ? [NOTE] : []),
        FIVE,
      ],
      [
        ["s", "int", S],
        ["k", "int", K],
        ["vol", "int", VOL],
        ["days", "int", DAYS],
      ],
      "double",
      (s, k, v, d) => b.get(s, k, v, d),
      ["Work out σ·√t once.", b.hint, "Put d1 into a variable of its own."],
      "Using the days instead of the share of a year.",
    ),
  ),
  one<[number, number, number]>(
    "op-implied",
    "Which Volatility Is in the Price?",
    "hard",
    4,
    ["implied volatility", "binary search"],
    [
      "A call with the strike s has the price s × (2·N(σ·√t / 2) − 1). The market pays `price` / 100. Return the whole percentage σ from 1 to 200 whose price is closest (equally close: the smaller).",
      NOTE,
    ],
    [
      ["s", "int", whole(50, 200)],
      ["days", "int", DAYS],
      ["price", "int", whole(50, 2500)],
    ],
    "int",
    (s, d, p) => {
      let best = 1,
        gap = Infinity;
      for (let v = 1; v <= 200; v += 1) {
        const x = s * (2 * cdf(((v / 100) * Math.sqrt(d / 365)) / 2) - 1);
        const g = Math.abs(x - p / 100);
        if (g < gap - 1e-12) {
          gap = g;
          best = v;
        }
      }
      return best;
    },
    [
      "A higher σ always gives a higher price.",
      "So you can search by halving.",
      "Traders quote this number instead of the price.",
    ],
    "Solving for σ with algebra: there's no formula.",
  ),
  one<[number[][], number]>(
    "op-hedge",
    "Buy High, Sell Low?",
    "hard",
    5,
    ["delta hedging", "simulation"],
    "You hold options whose delta × 100 on day i is `days[i][1]`; the stock's price is `days[i][0]`. Each day you make your total delta 0 by holding −delta / 100 × `pieces` shares, bought or sold at the day's price. On the last day you close the shares. Return the money made with the shares, times 100.",
    [
      [
        "days",
        "int[][]",
        made(
          "2 to 100 rows [price, delta × 100]",
          (r: Rng, big: boolean) => {
            let p = 100,
              d = 50;
            return r.many(big ? 80 : r.int(3, 5), () => {
              const m = r.int(-5, 5);
              p += m;
              d = Math.max(0, Math.min(100, d + 4 * m));
              return [p, d];
            });
          },
          [
            [
              [100, 50],
              [102, 58],
            ],
          ],
        ),
      ],
      ["pieces", "int", whole(1, 10)],
    ],
    "int",
    (d, n) => {
      let have = 0,
        money = 0;
      d.forEach(([p = 0, x = 0], i) => {
        const want = i === d.length - 1 ? 0 : -x * n;
        money -= (want - have) * p;
        have = want;
      });
      return money;
    },
    [
      "Work in hundredths of a share: no decimals.",
      "Only the change is traded.",
      "With gamma, you sell after a rise and buy after a fall: that earns back what time takes away.",
    ],
    "Trading the whole hedge anew each day.",
  ),
  one<[number[][]]>(
    "op-greeks",
    "Add Up the Book",
    "easy",
    5,
    ["greeks", "risk"],
    "Rows are [pieces, delta × 100, vega × 100] of each option you hold. Return `[total delta × 100, total vega × 100, shares to buy (negative: sell) so that the delta is as close to 0 as possible]`; a share has a delta of 1, round half up.",
    [
      [
        "book",
        "int[][]",
        made(
          "1 to 100 rows",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(2, 4), () => [r.int(-9, 9), r.int(-99, 99), r.int(1, 40)]),
          [[[1, 50, 10]]],
        ),
      ],
    ],
    "int[]",
    (b) => {
      const d = sum(b.map((r) => (r[0] ?? 0) * (r[1] ?? 0))),
        v = sum(b.map((r) => (r[0] ?? 0) * (r[2] ?? 0)));
      return [d + 0, v + 0, Math.floor(-d / 100 + 0.5) + 0];
    },
    [
      "Greeks simply add up.",
      "A share hedges delta, never vega.",
      "To lower vega you need another option.",
    ],
    "Hedging each option on its own.",
  ),
  one<[number, number, number]>(
    "op-kelly",
    "How Much of Your Money?",
    "medium",
    6,
    ["Kelly", "sizing"],
    [
      "A strategy earns `mean` basis points a day with a spread of `spread` basis points. Kelly's rule for such bets is mean / spread² (with both as plain numbers: 1 basis point = 0.0001). You take `part` percent of Kelly. Return how many times your capital you invest.",
      FIVE,
    ],
    [
      ["mean", "int", whole(1, 12, 50)],
      ["spread", "int", whole(50, 300)],
      ["part", "int", whole(10, 100)],
    ],
    "double",
    (m, s, p) => ((m * 1e-4) / (s * 1e-4) ** 2) * (p / 100),
    [
      "Turn basis points into plain numbers first.",
      "The spread counts squared.",
      "Your estimate of the mean is wrong: that's why nobody takes full Kelly.",
    ],
    "Leaving the numbers in basis points.",
  ),
  one<[number[], number]>(
    "op-var",
    "A Bad Day",
    "medium",
    6,
    ["VaR", "risk"],
    "Return the loss that was exceeded on fewer than `percent` percent of the past days: sort the results from worst to best, skip floor(n × percent / 100) of them, and return minus the next one (0 if that isn't a loss).",
    [
      ["results", "int[]", nums(-300, 300, 5)],
      ["percent", "int", whole(1, 20)],
    ],
    "int",
    (r, p) => Math.max(0, -([...r].sort((a, b) => a - b)[Math.floor((r.length * p) / 100)] ?? 0)),
    ["Sort ascending.", "Skip the worst few.", "It says nothing about how bad those few are."],
    "Taking the very worst day.",
  ),
];

export const QUANT_FAMILIES: Family[] = [
  family("hft_mental", "Speed, sequences and games", speed),
  family("hft_prob", "Exact chances", chances),
  family("hft_stats", "Signals and backtests", research),
  family("hft_options", "Payoffs, prices and Greeks", options),
];
