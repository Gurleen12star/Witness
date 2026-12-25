import type { Difficulty } from "@witness/shared";
import {
  digits,
  family,
  gcd,
  harder,
  isPrime,
  made,
  problem,
  RULES,
  ruleOf,
  sum,
  title,
  whole,
  type Family,
  type Problem,
  type Rule,
} from "../kit.js";

/* ------------------------------------------------------------------ Numbers that follow a rule */

const COUNTED = RULES.filter((rule) => !["positive", "negative"].includes(rule.id));
type Hunt = {
  id: string;
  title: (r: Rule) => string;
  text: (r: Rule) => string;
  two?: boolean;
  level: Difficulty;
  how: string;
  run: (test: (v: number) => boolean, a: number, b: number) => number;
};
const range = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const HUNTS: Hunt[] = [
  {
    id: "count",
    title: (r) => `How many ${r.adj} numbers up to n?`,
    text: (r) => `Look at the whole numbers from 1 to \`n\`. Return how many of them ${r.that}.`,
    level: "easy",
    how: "Loop from 1 to n, n included, and count.",
    run: (t, n) => range(1, n).filter(t).length,
  },
  {
    id: "sum",
    title: (r) => `Add up the ${r.adj} numbers up to n`,
    text: (r) =>
      `Look at the whole numbers from 1 to \`n\`. Return the sum of those that ${r.that}.`,
    level: "easy",
    how: "The total starts at 0 and grows only when the rule holds.",
    run: (t, n) => sum(range(1, n).filter(t)),
  },
  {
    id: "between",
    title: (r) => `Count ${r.adj} numbers between two`,
    text: (r) =>
      `Look at the whole numbers from \`low\` to \`high\`, both included. Return how many of them ${r.that}.`,
    two: true,
    level: "easy",
    how: "The loop starts at low and still runs for high.",
    run: (t, a, b) => range(a, b).filter(t).length,
  },
  {
    id: "kth",
    title: (r) => `The k-th ${r.adj} number`,
    text: (r) =>
      `Count through the whole numbers from 1 on and stop at those that ${r.that}. Return the \`k\`-th one.`,
    level: "easy",
    how: "You don't know how far you must go, so use a while loop that ends after k matches.",
    run: (t, k) => {
      let v = 0;
      for (let found = 0; found < k;) if (t((v += 1))) found += 1;
      return v;
    },
  },
  {
    id: "next",
    title: (r) => `The next ${r.adj} number`,
    text: (r) =>
      `Return the smallest whole number greater than \`n\` of this kind: numbers that ${r.that}.`,
    level: "easy",
    how: "Start at n + 1 and go up until the rule holds.",
    run: (t, n) => {
      let v = n + 1;
      while (!t(v)) v += 1;
      return v;
    },
  },
  {
    id: "previous",
    title: (r) => `The ${r.adj} number before n`,
    text: (r) =>
      `Return the largest whole number less than \`n\` and at least 1 of this kind: numbers that ${r.that}. If there is none, return -1.`,
    level: "easy",
    how: "Go down from n - 1, and stop at 1.",
    run: (t, n) => {
      for (let v = n - 1; v > 0; v -= 1) if (t(v)) return v;
      return -1;
    },
  },
  {
    id: "widest",
    title: (r) => `Longest wait for the next ${r.adj} number`,
    text: (r) =>
      `Take all whole numbers from 1 to \`n\` that ${r.that}. Return the largest difference between two that follow each other, or 0 if there are fewer than two.`,
    level: "medium",
    how: "Remember the match before. Compare each new one with it.",
    run: (t, n) => {
      const l = range(1, n).filter(t);
      return Math.max(0, ...l.slice(1).map((v, i) => v - (l[i] ?? 0)));
    },
  },
];
/** Questions with one answer for every n, or none at all: the next two-digit number after 200. */
const DULL = new Set([
  "next-two-digit",
  "widest-two-digit",
  "widest-even",
  "widest-odd",
  "widest-three",
  "widest-ends-seven",
]);
const hunts = (): Problem[] =>
  COUNTED.flatMap((rule) =>
    HUNTS.filter((hunt) => !DULL.has(`${hunt.id}-${rule.id}`)).map((hunt) => {
      const rare = ["power-two", "same-digits", "square", "rising-digits", "palindrome"].includes(
        rule.id,
      );
      const top = hunt.id === "kth" ? (rare ? 12 : rule.id === "two-digit" ? 90 : 200) : 2000;
      const one = whole(hunt.id === "kth" ? 1 : 2, hunt.id === "kth" ? 12 : 130, top);
      const base = {
        slug: `bas-${hunt.id}-${rule.id}`,
        title: title(hunt.title(rule)),
        level: harder(hunt.level, rule.level),
        module: 1 as const,
        tags: ["loops", rule.tag],
        text: hunt.text(rule),
        name: "solve",
        returns: "int" as const,
        hints: [
          "Write the rule for one number first, as a function that says yes or no.",
          rule.hint,
          hunt.how,
        ] as [string, string, string],
        mistake: "Stopping the loop one number too early.",
      };
      return hunt.two
        ? problem<[number, number]>({
            ...base,
            params: [
              ["low", "int", whole(1, 90, 900)],
              ["high", "int", whole(60, 220, 2000)],
            ],
            fit: ([a, b]) => (a <= b ? [a, b] : [b, a]),
            solve: (a, b) => hunt.run(rule.test, a, b),
          })
        : problem<[number]>({
            ...base,
            params: [[hunt.id === "kth" ? "k" : "n", "int", one]],
            solve: (n) => hunt.run(rule.test, n, 0),
          });
    }),
  );

/* -------------------------------------------------------------------------- Taking numbers apart */

const PARTS: { id: string; name: string; that: string; ok: (d: number) => boolean }[] = [
  { id: "all", name: "Digits", that: "all digits", ok: () => true },
  { id: "even", name: "Even Digits", that: "the even digits (0 is even)", ok: (d) => d % 2 === 0 },
  { id: "odd", name: "Odd Digits", that: "the odd digits", ok: (d) => d % 2 === 1 },
  { id: "prime", name: "Prime Digits", that: "the prime digits: 2, 3, 5 and 7", ok: isPrime },
  { id: "high", name: "High Digits", that: "the digits greater than 4", ok: (d) => d > 4 },
];
const ASKS: { id: string; name: string; text: string; run: (l: number[]) => number }[] = [
  { id: "sum", name: "Sum of the", text: "their sum", run: sum },
  {
    id: "product",
    name: "Product of the",
    text: "their product, or 1 if there are none",
    run: (l) => l.reduce((a, b) => a * b, 1),
  },
  { id: "count", name: "Count the", text: "how many there are", run: (l) => l.length },
  {
    id: "max",
    name: "Largest of the",
    text: "the largest, or -1 if there are none",
    run: (l) => Math.max(-1, ...l),
  },
  {
    id: "min",
    name: "Smallest of the",
    text: "the smallest, or -1 if there are none",
    run: (l) => (l.length ? Math.min(...l) : -1),
  },
  {
    id: "distinct",
    name: "Different Ones Among the",
    text: "how many different ones there are",
    run: (l) => new Set(l).size,
  },
  {
    id: "join",
    name: "A Number Made of the",
    text: "the number they form when they're written one after the other in their old order, or 0 if there are none",
    run: (l) => Number(l.join("") || 0),
  },
];
const big = whole(10, 99999, 999999999);
const digitWork = (): Problem[] => [
  ...PARTS.flatMap((part) =>
    ASKS.filter((ask) => !(part.id === "all" && ask.id === "join")).map((ask) =>
      problem<[number]>({
        slug: `bas-digits-${part.id}-${ask.id}`,
        title: `${ask.name} ${part.name}`,
        level: ask.id === "join" || ask.id === "distinct" ? "medium" : "easy",
        module: 2,
        tags: ["digits", "loops"],
        text: `Take ${part.that} of \`n\` and return ${ask.text}.`,
        name: "solve",
        params: [["n", "int", big]],
        returns: "int",
        solve: (n) => ask.run(digits(n).filter(part.ok)),
        hints: [
          "The remainder by 10 is the last digit. Dividing by 10 takes it away.",
          "Go on until nothing is left of the number.",
          "The digits come out from the back. Does the order matter here?",
        ],
        mistake: "Dividing with a result that isn't whole: in Python use `//`.",
        aim: "O(number of digits)",
      }),
    ),
  ),
  ...(
    [
      [
        "reverse",
        "Turn a Number Round",
        "Return `n` with its digits in the opposite order. Zeros that end up in front disappear.",
        (n) => Number([...String(n)].reverse().join("")),
        "easy",
        "The new number is the old new number times 10, plus the next digit.",
      ],
      [
        "root",
        "Down to One Digit",
        "Add up the digits of `n`. As long as the result has more than one digit, do it again. Return the digit that's left.",
        (n) => {
          let v = n;
          while (v > 9) v = sum(digits(v));
          return v;
        },
        "easy",
        "A loop inside a loop is fine here. There's also a shortcut with the remainder by 9.",
      ],
      [
        "root-times",
        "How Often Until One Digit?",
        "Multiply the digits of `n`, then the digits of the result, and so on until one digit is left. Return how many times you multiplied.",
        (n) => {
          let v = n,
            t = 0;
          while (v > 9) {
            v = digits(v).reduce((a, b) => a * b, 1);
            t += 1;
          }
          return t;
        },
        "medium",
        "Count the rounds, not the digits.",
      ],
      [
        "swap-ends",
        "Swap the First and the Last Digit",
        "Return `n` after its first and its last digit have changed places. A zero that ends up in front disappears.",
        (n) => {
          const s = [...String(n)];
          [s[0], s[s.length - 1]] = [s.at(-1) ?? "", s[0] ?? ""];
          return Number(s.join(""));
        },
        "easy",
        "The first digit is what's left when you divide by 10 until only one digit remains.",
      ],
      [
        "largest",
        "The Largest Number From These Digits",
        "Return the largest number that can be written with exactly the digits of `n`.",
        (n) =>
          Number(
            digits(n)
              .sort((a, b) => b - a)
              .join(""),
          ),
        "easy",
        "Which digit should stand in front?",
      ],
      [
        "smallest",
        "The Smallest Number From These Digits",
        "Return the smallest number that can be written with exactly the digits of `n`. It must not begin with 0.",
        (n) => {
          const l = digits(n).sort((a, b) => a - b);
          const i = l.findIndex((d) => d > 0);
          const [f = 0] = l.splice(Math.max(0, i), 1);
          return Number([f, ...l].join(""));
        },
        "medium",
        "The smallest digit that isn't 0 goes in front; the rest follows in ascending order.",
      ],
      [
        "alternate",
        "Digits With Changing Signs",
        "Take the first digit of `n`, subtract the second, add the third, subtract the fourth, and so on. Return the result.",
        (n) => digits(n).reduce((a, d, i) => a + (i % 2 ? -d : d), 0),
        "easy",
        "You need to know how many digits there are, or begin from the front.",
      ],
      [
        "remove",
        "Leave Out One Digit",
        "Remove exactly one digit from `n` so that the number that's left is as large as possible, and return it.",
        (n) =>
          Math.max(
            ...digits(n).map((_, i) =>
              Number(
                digits(n)
                  .filter((_, j) => j !== i)
                  .join(""),
              ),
            ),
          ),
        "medium",
        "Try to leave out each digit once.",
      ],
      [
        "pairs",
        "Equal Neighbours Among the Digits",
        "Return how many times a digit of `n` equals the digit right after it.",
        (n) => digits(n).filter((d, i, l) => i > 0 && d === l[i - 1]).length,
        "easy",
        "Remember the digit before.",
      ],
      [
        "armstrong",
        "A Number That Rebuilds Itself",
        "`n` has d digits. Return true if the d-th powers of its digits add up to `n` itself, as in 153 = 1³ + 5³ + 3³.",
        (n) => sum(digits(n).map((d) => d ** digits(n).length)) === n,
        "easy",
        "Count the digits first.",
      ],
      [
        "divisible",
        "Divided by Each of Its Digits",
        "Return true if every digit of `n` divides it without a remainder. A digit 0 divides nothing.",
        (n) => digits(n).every((d) => d > 0 && n % d === 0),
        "easy",
        "Keep a copy of n: the loop eats up the other one.",
      ],
      [
        "happy",
        "Happy Numbers",
        "Replace a number by the sum of the squares of its digits, again and again. Return true if this ends at 1, and false if it runs in a circle.",
        (n) => {
          const seen = new Set<number>();
          let v = n;
          while (v !== 1 && !seen.has(v)) {
            seen.add(v);
            v = sum(digits(v).map((d) => d * d));
          }
          return v === 1;
        },
        "medium",
        "Remember which numbers you've seen. One of them coming back means a circle.",
      ],
      [
        "wall",
        "Round to the Nearest Ten",
        "Round `n` to the nearest multiple of 10. A last digit of 5 rounds up.",
        (n) => Math.floor((n + 5) / 10) * 10,
        "easy",
        "Add 5, then drop the last digit.",
      ],
    ] as [string, string, string, (n: number) => number | boolean, Difficulty, string][]
  ).map(([id, name, text, run, level, hint]) => {
    const yes = typeof run(12) === "boolean";
    const special: Record<string, number[]> = {
      armstrong: [153, 370, 371, 407, 1634, 8208, 9474],
      divisible: [12, 36, 128, 1236, 412, 9],
      happy: [7, 19, 23, 91, 100, 44],
    };
    return problem<[number]>({
      slug: `bas-digits-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["digits", "loops"],
      text,
      name: "solve",
      params: [
        [
          "n",
          "int",
          special[id]
            ? made(
                "a whole number from 1 to 999,999",
                (r) => (r.int(0, 1) ? r.pick(special[id] ?? []) : r.int(10, 9999)),
                [1],
              )
            : big,
        ],
      ],
      returns: yes ? "bool" : "int",
      solve: run,
      hints: [
        "The remainder by 10 is the last digit. Dividing by 10 takes it away.",
        hint,
        "Test with a number of one digit too.",
      ],
      mistake: "Changing n in the loop and comparing with it afterwards.",
    });
  }),
];

/* ------------------------------------------------------------------------------------ Divisors */

const divisorsOf = (n: number) => range(1, n).filter((d) => n % d === 0);
const divisors = (): Problem[] => {
  const asks: {
    id: string;
    name: string;
    text: string;
    run: (l: number[], n: number) => number;
  }[] = [
    { id: "count", name: "Count the", text: "how many there are", run: (l) => l.length },
    {
      id: "sum",
      name: "Add Up the",
      text: "their sum, or 0 if there are none",
      run: (l) => sum(l),
    },
    {
      id: "largest",
      name: "Largest of the",
      text: "the largest one, or 0 if there are none",
      run: (l) => Math.max(0, ...l),
    },
    {
      id: "list-length",
      name: "Widest Step Between",
      text: "the largest difference between two neighbours when they stand in ascending order, or 0 with fewer than two",
      run: (l) => Math.max(0, ...l.slice(1).map((v, i) => v - (l[i] ?? 0))),
    },
  ];
  const kinds: { id: string; name: string; text: string; ok: (d: number, n: number) => boolean }[] =
    [
      {
        id: "all",
        name: "Divisors",
        text: "all divisors of `n`, with 1 and `n` themselves",
        ok: () => true,
      },
      {
        id: "proper",
        name: "Proper Divisors",
        text: "all divisors of `n` except `n` itself",
        ok: (d, n) => d < n,
      },
      { id: "odd", name: "Odd Divisors", text: "all odd divisors of `n`", ok: (d) => d % 2 === 1 },
      {
        id: "even",
        name: "Even Divisors",
        text: "all even divisors of `n`",
        ok: (d) => d % 2 === 0,
      },
      {
        id: "prime",
        name: "Prime Divisors",
        text: "all divisors of `n` that are prime, each one once",
        ok: isPrime,
      },
      {
        id: "square",
        name: "Square Divisors",
        text: "all divisors of `n` that are perfect squares",
        ok: ruleOf("square").test,
      },
      {
        id: "unitary",
        name: "Lonely Divisors",
        text: "all divisors d of `n` for which d and n / d share no divisor except 1",
        ok: (d, n) => gcd(d, n / d) === 1,
      },
    ];
  return kinds
    .flatMap((kind) =>
      asks.map((ask) =>
        problem<[number]>({
          slug: `bas-div-${kind.id}-${ask.id}`,
          title: `${ask.name} ${kind.name}`,
          level:
            kind.id === "unitary"
              ? "medium"
              : kind.id === "all" || kind.id === "proper"
                ? "easy"
                : "medium",
          module: 3,
          tags: ["divisors", "maths"],
          text: `Take ${kind.text}. Return ${ask.text}.`,
          name: "solve",
          params: [
            [
              "n",
              "int",
              made(
                "a whole number from 1 to 10,00,000",
                (r, large) =>
                  large
                    ? r.pick([720720, 999983, 524288, 640000, 1000000])
                    : r.pick([12, 18, 24, 28, 30, 36, 45, 60, 72, 84, 90, 96, 100, 120, 144, 210]),
                [1, 7],
              ),
            ],
          ],
          returns: "int",
          solve: (n) => {
            const out: number[] = [];
            for (let d = 1; d * d <= n; d += 1)
              if (n % d === 0) out.push(...(d * d === n ? [d] : [d, n / d]));
            return ask.run(
              out.filter((d) => kind.ok(d, n)).sort((a, b) => a - b),
              n,
            );
          },
          slow: (n) =>
            n > 5000
              ? -5
              : ask.run(
                  divisorsOf(n).filter((d) => kind.ok(d, n)),
                  n,
                ),
          hints: [
            "Trying every number up to n works, and is slow for a million.",
            "Divisors come in pairs: with d, n / d is one too. So d only has to go up to the square root.",
            "When d and n / d are the same, count it once.",
          ],
          mistake: "Counting the square root twice, as with 6 in 36.",
          aim: "O(√n)",
        }),
      ),
    )
    .map((entry) => {
      // The slow check only covers small numbers; larger ones would take minutes.
      const { slow, solve } = entry;
      return slow
        ? {
            ...entry,
            slow: (...args) => ((args[0] as number) > 5000 ? solve(...args) : slow(...args)),
          }
        : entry;
    });
};

/* ----------------------------------------------------------------------------------- Sequences */

type Seq = {
  id: string;
  name: string;
  text: string;
  run: (n: number) => number;
  level: Difficulty;
  hint: string;
};
const walk = (start: number[], step: (l: number[], i: number) => number) => (n: number) => {
  const l = [...start];
  while (l.length < n) l.push(step(l, l.length + 1));
  return l[n - 1] ?? 0;
};
const back = (l: number[], k: number) => l[l.length - k] ?? 0;
const M = 1000003;
const SEQUENCES: Seq[] = [
  {
    id: "fib",
    name: "Fibonacci",
    text: "It begins 1, 1. Every number after that is the sum of the two before it.",
    run: walk([1, 1], (l) => (back(l, 1) + back(l, 2)) % M),
    level: "easy",
    hint: "Two variables are enough.",
  },
  {
    id: "trib",
    name: "Three Before",
    text: "It begins 1, 1, 2. Every number after that is the sum of the three before it.",
    run: walk([1, 1, 2], (l) => (back(l, 1) + back(l, 2) + back(l, 3)) % M),
    level: "easy",
    hint: "Three variables that move along.",
  },
  {
    id: "pell",
    name: "Double and Add",
    text: "It begins 1, 2. Every number after that is twice the one before it plus the one before that.",
    run: walk([1, 2], (l) => (2 * back(l, 1) + back(l, 2)) % M),
    level: "easy",
    hint: "Keep the last two.",
  },
  {
    id: "jacob",
    name: "Add Twice the Older",
    text: "It begins 1, 1. Every number after that is the one before it plus twice the one before that.",
    run: walk([1, 1], (l) => (back(l, 1) + 2 * back(l, 2)) % M),
    level: "easy",
    hint: "Keep the last two.",
  },
  {
    id: "padovan",
    name: "Skip One",
    text: "It begins 1, 1, 1. Every number after that is the sum of the two that stand two and three places before it.",
    run: walk([1, 1, 1], (l) => (back(l, 2) + back(l, 3)) % M),
    level: "medium",
    hint: "Keep the last three; the newest isn't used yet.",
  },
  {
    id: "tri",
    name: "Triangles",
    text: "Number i is 1 + 2 + … + i: 1, 3, 6, 10 and so on.",
    run: (n) => ((n * (n + 1)) / 2) % M,
    level: "easy",
    hint: "n(n + 1) / 2 gives it at once.",
  },
  {
    id: "penta",
    name: "Growing Steps",
    text: "It begins 1. The step to the next number is 4, then 7, then 10: each step is 3 larger than the one before.",
    run: walk([1], (l, i) => (back(l, 1) + 3 * i - 2) % M),
    level: "easy",
    hint: "Keep the number and the step.",
  },
  {
    id: "pow-minus",
    name: "Double Plus One",
    text: "It begins 1. Every number after that is twice the one before it, plus 1.",
    run: walk([1], (l) => (2 * back(l, 1) + 1) % M),
    level: "easy",
    hint: "One variable is enough.",
  },
  {
    id: "fact",
    name: "Factorials",
    text: "Number i is 1 × 2 × … × i.",
    run: walk([1], (l, i) => (back(l, 1) * i) % M),
    level: "easy",
    hint: "Take the remainder after every multiplication.",
  },
  {
    id: "alt",
    name: "Up Two, Down One",
    text: "It begins 1. From there it goes up by 2, down by 1, up by 2, down by 1, and so on.",
    run: walk([1], (l, i) => back(l, 1) + (i % 2 === 0 ? 2 : -1)),
    level: "easy",
    hint: "The place decides the direction: is it even or odd?",
  },
  {
    id: "look",
    name: "Digit Sum Walk",
    text: "It begins 1. Every number after that is the one before it plus the sum of that one's digits.",
    run: walk([1], (l) => back(l, 1) + sum(digits(back(l, 1)))),
    level: "medium",
    hint: "Write the digit sum as its own function.",
  },
  {
    id: "even-half",
    name: "Half or Three Times",
    text: "It begins with 27. After an even number comes its half; after an odd number comes three times it, plus 1.",
    run: walk([27], (l) => (back(l, 1) % 2 ? 3 * back(l, 1) + 1 : back(l, 1) / 2)),
    level: "easy",
    hint: "One if inside the loop.",
  },
  {
    id: "squares-sum",
    name: "Sums of Squares",
    text: "Number i is 1² + 2² + … + i².",
    run: walk([1], (l, i) => (back(l, 1) + i * i) % M),
    level: "easy",
    hint: "Each number is the one before it plus the next square.",
  },
  {
    id: "lucas",
    name: "Lucas",
    text: "It begins 2, 1. Every number after that is the sum of the two before it.",
    run: walk([2, 1], (l) => (back(l, 1) + back(l, 2)) % M),
    level: "easy",
    hint: "Two variables are enough.",
  },
  {
    id: "product-plus",
    name: "Times Its Place, Plus One",
    text: "It begins 1. Number i is number i - 1 times i, plus 1.",
    run: walk([1], (l, i) => (back(l, 1) * i + 1) % M),
    level: "easy",
    hint: "Keep the number and its place.",
  },
  {
    id: "square-steps",
    name: "Steps of Squares",
    text: "It begins 1. The step to the next number is 1, then 4, then 9, then 16 and so on.",
    run: walk([1], (l, i) => (back(l, 1) + (i - 1) ** 2) % M),
    level: "easy",
    hint: "Keep the number and count the steps.",
  },
  {
    id: "four-before",
    name: "Four Before",
    text: "It begins 1, 1, 1, 1. Every number after that is the sum of the four before it.",
    run: walk([1, 1, 1, 1], (l) => (back(l, 1) + back(l, 2) + back(l, 3) + back(l, 4)) % M),
    level: "easy",
    hint: "Four variables that move along, or a list.",
  },
  {
    id: "even-odd",
    name: "Double or Add",
    text: "It begins 1. Number i is twice the one before it if i is even, and the one before it plus 3 if i is odd.",
    run: walk([1], (l, i) => (i % 2 ? back(l, 1) + 3 : 2 * back(l, 1)) % M),
    level: "easy",
    hint: "The place decides what happens.",
  },
  {
    id: "conway",
    name: "Counting Itself",
    text: "It begins 1, 1. Number i (from i = 3 on) is a(a(i - 1)) + a(i - a(i - 1)), where a(j) is number j of the sequence.",
    run: walk([1, 1], (l, i) => (l[back(l, 1) - 1] ?? 0) + (l[i - back(l, 1) - 1] ?? 0)),
    level: "hard",
    hint: "You need the whole list this time, not only the last few.",
  },
];
const sequences = (): Problem[] =>
  SEQUENCES.flatMap((seq) => {
    const top = seq.id === "look" || seq.id === "conway" ? 500 : 5000;
    const large = [
      "fib",
      "trib",
      "pell",
      "jacob",
      "padovan",
      "tri",
      "penta",
      "pow-minus",
      "fact",
      "squares-sum",
      "lucas",
      "product-plus",
      "square-steps",
      "four-before",
      "even-odd",
    ].includes(seq.id);
    const rest = large
      ? " The numbers grow fast: return the answer's remainder by 1,000,003, and take the remainder of every number of the sequence too."
      : "";
    const common = {
      level: seq.level,
      module: 3 as const,
      tags: ["sequences", "loops"],
      returns: "int" as const,
    };
    const hints = (last: string): [string, string, string] => [
      "Write down the first six numbers by hand.",
      seq.hint,
      last,
    ];
    return [
      problem<[number]>({
        ...common,
        slug: `bas-seq-${seq.id}`,
        title: `${seq.name}: The n-th Number`,
        text: `A sequence of numbers: ${seq.text} Return number \`n\`, counted from 1.${rest}`,
        name: "term",
        params: [["n", "int", whole(1, 25, top)]],
        solve: seq.run,
        hints: hints("Check n = 1 and n = 2: the loop must not run for them."),
        mistake: "Being one step off: test the first three numbers.",
        aim: "O(n)",
      }),
      problem<[number]>({
        ...common,
        slug: `bas-seq-${seq.id}-sum`,
        title: `${seq.name}: The First n Together`,
        text: `A sequence of numbers: ${seq.text} Return the sum of its first \`n\` numbers.${rest}`,
        name: "total",
        params: [["n", "int", whole(1, 20, Math.min(top, 1000))]],
        solve: (n) =>
          range(1, n).reduce((a, i) => (large ? (a + seq.run(i)) % M : a + seq.run(i)), 0),
        hints: hints("Add while you walk; don't start again for every number."),
        mistake: "Working out every number from the start again.",
        aim: "O(n)",
      }),
    ];
  });

/* ----------------------------------------------------------------------------- Patterns of stars */

const patterns = (): Problem[] => {
  const star = (k: number, mark = "*") => mark.repeat(k);
  const list: [string, string, string, (n: number) => string[], Difficulty][] = [
    ["left", "A Staircase", "Line i has i stars.", (n) => range(1, n).map((i) => star(i)), "easy"],
    [
      "left-down",
      "A Staircase Going Down",
      "The first line has n stars, and each line after it one fewer.",
      (n) => range(1, n).map((i) => star(n - i + 1)),
      "easy",
    ],
    [
      "right",
      "A Staircase on the Right",
      "Line i has n - i spaces, then i stars.",
      (n) => range(1, n).map((i) => star(n - i, " ") + star(i)),
      "easy",
    ],
    [
      "right-down",
      "Hanging From the Right",
      "Line i has i - 1 spaces, then n - i + 1 stars.",
      (n) => range(1, n).map((i) => star(i - 1, " ") + star(n - i + 1)),
      "easy",
    ],
    [
      "pyramid",
      "A Pyramid",
      "Line i has n - i spaces, then 2i - 1 stars. Nothing follows the last star.",
      (n) => range(1, n).map((i) => star(n - i, " ") + star(2 * i - 1)),
      "easy",
    ],
    [
      "pyramid-down",
      "A Pyramid on Its Head",
      "Line i has i - 1 spaces, then 2(n - i) + 1 stars.",
      (n) => range(1, n).map((i) => star(i - 1, " ") + star(2 * (n - i) + 1)),
      "easy",
    ],
    [
      "diamond",
      "A Diamond",
      "A pyramid of n lines, then the same lines without the widest, from wide to narrow.",
      (n) =>
        [...range(1, n), ...range(1, n - 1).reverse()].map(
          (i) => star(n - i, " ") + star(2 * i - 1),
        ),
      "medium",
    ],
    [
      "square",
      "A Solid Square",
      "n lines of n stars.",
      (n) => range(1, n).map(() => star(n)),
      "easy",
    ],
    [
      "frame",
      "An Empty Frame",
      "n lines of n characters: stars on the border, spaces inside.",
      (n) => range(1, n).map((i) => (i === 1 || i === n ? star(n) : `*${star(n - 2, " ")}*`)),
      "easy",
    ],
    [
      "cross",
      "A Big X",
      "n lines of n characters: a star on both diagonals, a dot everywhere else.",
      (n) =>
        range(1, n).map((i) =>
          range(1, n)
            .map((j) => (i === j || i + j === n + 1 ? "*" : "."))
            .join(""),
        ),
      "medium",
    ],
    [
      "chess",
      "A Chessboard",
      "n lines of n characters: `#` and `.` take turns, and the upper left corner is `#`.",
      (n) =>
        range(1, n).map((i) =>
          range(1, n)
            .map((j) => ((i + j) % 2 ? "." : "#"))
            .join(""),
        ),
      "easy",
    ],
    [
      "numbers",
      "Counting Lines",
      "Line i holds the numbers from 1 to i with one space between them.",
      (n) => range(1, n).map((i) => range(1, i).join(" ")),
      "easy",
    ],
    [
      "same-number",
      "Line Numbers",
      "Line i holds the number i, i times, with one space between.",
      (n) =>
        range(1, n).map((i) =>
          range(1, i)
            .map(() => i)
            .join(" "),
        ),
      "easy",
    ],
    [
      "floyd",
      "Counting On",
      "Line i holds i numbers with one space between them. The counting begins at 1 and goes on from line to line.",
      (n) => range(1, n).map((i) => range((i * (i - 1)) / 2 + 1, (i * (i + 1)) / 2).join(" ")),
      "medium",
    ],
    [
      "mirror",
      "Up and Down Again",
      "Line i holds the numbers from 1 up to i and down to 1 again, with one space between.",
      (n) => range(1, n).map((i) => [...range(1, i), ...range(1, i - 1).reverse()].join(" ")),
      "easy",
    ],
    [
      "binary",
      "Ones and Zeros",
      "Line i has i digits. They change between 1 and 0, and each line **ends** with 1.",
      (n) =>
        range(1, n).map((i) =>
          range(1, i)
            .map((j) => ((i + j) % 2 ? 0 : 1))
            .join(""),
        ),
      "medium",
    ],
    [
      "pascal",
      "Pascal's Triangle",
      "Line i holds i numbers with one space between them. It begins and ends with 1; every other number is the sum of the two above it.",
      (n) => {
        let row = [1];
        return range(1, n).map(() => {
          const line = row.join(" ");
          row = [1, ...row.slice(1).map((v, i) => v + (row[i] ?? 0)), 1];
          return line;
        });
      },
      "medium",
    ],
    [
      "letters",
      "An Alphabet Staircase",
      "Line i holds the first i capital letters.",
      (n) => range(1, n).map((i) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, i)),
      "easy",
    ],
    [
      "hollow",
      "An Empty Pyramid",
      "A pyramid of n lines: line i has n - i spaces, and only its first and last star are drawn, with spaces between them. The last line is full.",
      (n) =>
        range(1, n).map(
          (i) =>
            star(n - i, " ") +
            (i === 1 ? "*" : i === n ? star(2 * n - 1) : `*${star(2 * i - 3, " ")}*`),
        ),
      "medium",
    ],
    [
      "arrow",
      "An Arrow",
      "Lines with 1, 2, …, n stars, then n - 1, …, 1.",
      (n) => [...range(1, n), ...range(1, n - 1).reverse()].map((i) => star(i)),
      "easy",
    ],
    [
      "onion",
      "Rings Around the Middle",
      "2n - 1 lines of 2n - 1 digits. The border is all n; the next ring inside is n - 1, and so on down to 1 in the middle.",
      (n) =>
        range(0, 2 * n - 2).map((i) =>
          range(0, 2 * n - 2)
            .map((j) => n - Math.min(i, j, 2 * n - 2 - i, 2 * n - 2 - j))
            .join(""),
        ),
      "hard",
    ],
    [
      "hourglass",
      "An Hourglass",
      "A pyramid on its head with n lines, then an upright one without its tip: 2n - 1 lines together.",
      (n) =>
        [...range(1, n).reverse(), ...range(2, n)].map((i) => star(n - i, " ") + star(2 * i - 1)),
      "medium",
    ],
  ];
  return list.map(([id, name, text, run, level]) =>
    problem<[number]>({
      slug: `bas-star-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["patterns", "nested loops"],
      text: `Return the lines of this picture as a list of texts, from top to bottom. ${text}`,
      name: "draw",
      params: [
        [
          "n",
          "int",
          whole(
            id === "frame" || id === "hollow" ? 2 : 1,
            id === "onion" ? 6 : 6,
            id === "onion" ? 9 : id === "letters" ? 26 : 12,
          ),
        ],
      ],
      returns: "string[]",
      first: [[3], [4]],
      solve: run,
      hints: [
        "Write next to each line how many of each character it has.",
        "The outer loop makes the lines, the inner one (or a repeat) fills one.",
        "No spaces after the last visible character unless the text asks for them.",
      ],
      mistake: "Mixing up the line's number and its index.",
      aim: "O(n²)",
    }),
  );
};

/* ---------------------------------------------------------------------- Bases, clocks and money */

const maths = (): Problem[] => {
  const DIGITS = "0123456789ABCDEF";
  const bases = [2, 3, 5, 7, 8, 16].flatMap((base) => [
    problem<[number]>({
      slug: `bas-to-${base}`,
      title: `Write It in Base ${base}`,
      level: "easy",
      module: 3,
      tags: ["number systems"],
      text: `Return \`n\` written in base ${base}, as a text.${base === 16 ? " Use capital letters A to F for 10 to 15." : ""}`,
      name: "convert",
      params: [["n", "int", whole(1, 400, 999999)]],
      returns: "string",
      solve: (n) => n.toString(base).toUpperCase(),
      hints: [
        `The remainder by ${base} is the last digit.`,
        "Divide and go on with the rest until nothing is left.",
        "The digits come from the back, so turn them round. And what about 0?",
      ],
      mistake: "Returning the digits in the wrong order.",
      aim: "O(number of digits)",
    }),
    problem<[string]>({
      slug: `bas-from-${base}`,
      title: `Read a Number in Base ${base}`,
      level: "easy",
      module: 3,
      tags: ["number systems"],
      text: `\`digits\` is a whole number written in base ${base}. Return its value.`,
      name: "read",
      params: [
        [
          "digits",
          "string",
          made(
            `1 to ${base === 2 ? 30 : 7} digits of base ${base}`,
            (r, large) =>
              r
                .many(
                  large ? (base === 2 ? 30 : 7) : r.int(2, 4),
                  (i) => DIGITS[r.int(i ? 0 : 1, base - 1)] ?? "1",
                )
                .join(""),
            ["0", "1"],
          ),
        ],
      ],
      returns: "int",
      solve: (text) => parseInt(text, base),
      hints: [
        "From the left: the value so far times the base, plus the next digit.",
        base === 16
          ? "The letters stand for 10 to 15."
          : "Turn each character into its number first.",
        "No powers are needed.",
      ],
      mistake: "Adding character codes in place of digits.",
      aim: "O(number of digits)",
    }),
  ]);
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (a: number, b: number) => number,
    hint: string,
  ) =>
    problem<[number, number]>({
      slug: `bas-two-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["maths"],
      text,
      name: "solve",
      params: [
        ["a", "int", whole(1, 90, 9999)],
        ["b", "int", whole(1, 60, 9999)],
      ],
      returns: "int",
      solve: run,
      hints: [
        "Try it by hand with two small numbers first.",
        hint,
        "Test a = b and b = 1 as well.",
      ],
      mistake: "Dividing before multiplying, which loses the remainder.",
    });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (n: number) => number | string | boolean,
    hint: string,
    gen = whole(1, 900, 100000),
  ) =>
    problem<[number]>({
      slug: `bas-one-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["maths"],
      text,
      name: "solve",
      params: [["n", "int", gen]],
      returns: typeof run(5) === "string" ? "string" : typeof run(5) === "boolean" ? "bool" : "int",
      solve: run,
      hints: [
        "Try it by hand with a small number first.",
        hint,
        "Then test the smallest n that's allowed.",
      ],
      mistake: "Forgetting the smallest value.",
    });
  const notes = [500, 200, 100, 50, 20, 10, 5, 2, 1];
  const pad = (v: number) => String(v).padStart(2, "0");
  return [
    ...bases,
    two(
      "gcd",
      "The Largest Common Divisor",
      "easy",
      "Return the largest number that divides both `a` and `b`.",
      gcd,
      "Replace the pair (a, b) by (b, a mod b) until b is 0.",
    ),
    two(
      "lcm",
      "The Smallest Common Multiple",
      "easy",
      "Return the smallest number that both `a` and `b` divide.",
      (a, b) => (a / gcd(a, b)) * b,
      "Their product, divided by their largest common divisor.",
    ),
    two(
      "squares",
      "Cut Into Squares",
      "medium",
      "A sheet is `a` cm by `b` cm. Again and again, cut off the largest square you can. Return how many squares you get.",
      (a, b) => {
        let x = Math.max(a, b),
          y = Math.min(a, b),
          n = 0;
        while (y) {
          n += Math.floor(x / y);
          [x, y] = [y, x % y];
        }
        return n;
      },
      "Many equal squares come off at once: that's a division.",
    ),
    two(
      "tiles",
      "The Largest Tile",
      "easy",
      "A floor is `a` by `b`. Return how many equal square tiles cover it when the tiles are as large as possible and none is cut.",
      (a, b) => (a / gcd(a, b)) * (b / gcd(a, b)),
      "The tile's side is the largest common divisor.",
    ),
    two(
      "coprime",
      "Numbers With Nothing in Common",
      "medium",
      "Return how many whole numbers from 1 to `a` share no divisor with `b` except 1.",
      (a, b) => range(1, a).filter((v) => gcd(v, b) === 1).length,
      "Loop, and ask for the largest common divisor each time.",
    ),
    two(
      "digits-shared",
      "Digits in Both",
      "easy",
      "Return how many different digits stand in `a` as well as in `b`.",
      (a, b) => [...new Set(digits(a))].filter((d) => digits(b).includes(d)).length,
      "Ten yes-or-no marks for each number.",
    ),
    two(
      "pages",
      "Pages to Turn",
      "easy",
      "A book has `a` pages; two are seen at a time and page 1 lies alone on the right. You open it at the front or at the back, and want page `b % a + 1`. Return the fewest leaves you must turn.",
      (a, b) => {
        const p = (b % a) + 1;
        return Math.min(Math.floor(p / 2), Math.floor(a / 2) - Math.floor(p / 2));
      },
      "Pages 2 and 3 are seen together: half the number, rounded down, says how many leaves were turned.",
    ),
    two(
      "handshake",
      "Two Clocks",
      "easy",
      "One bell rings every `a` minutes, another every `b` minutes. Both ring now. Return how often at least one of them rings in the next 1,000 minutes, this moment not counted.",
      (a, b) =>
        Math.floor(1000 / a) + Math.floor(1000 / b) - Math.floor(1000 / ((a / gcd(a, b)) * b)),
      "Both together, minus the times when they ring at once.",
    ),
    one(
      "notes",
      "The Fewest Notes",
      "easy",
      "Pay exactly `n` rupees with notes and coins of 500, 200, 100, 50, 20, 10, 5, 2 and 1. Return the smallest number of pieces.",
      (n) => {
        let left = n,
          k = 0;
        for (const v of notes) {
          k += Math.floor(left / v);
          left %= v;
        }
        return k;
      },
      "Take the largest first, as often as it fits.",
    ),
    one(
      "clock",
      "Seconds to a Clock",
      "easy",
      "Return `n` seconds as a text such as `01:02:05`: hours, minutes and seconds with two digits each.",
      (n) => `${pad(Math.floor(n / 3600))}:${pad(Math.floor(n / 60) % 60)}:${pad(n % 60)}`,
      "Divide by 3600, then by 60.",
      whole(1, 9000, 86399),
    ),
    one(
      "angle",
      "The Hands of a Clock",
      "medium",
      "It's `n` minutes after midnight. Return **twice** the smaller angle, in degrees, between the hour and the minute hand, so that the answer is whole.",
      (n) => {
        const h = n % 720,
          m = (n % 60) * 12;
        const d = Math.abs(h - m);
        return Math.min(d, 720 - d);
      },
      "In a minute the long hand moves 6 degrees and the short one half a degree.",
      whole(0, 1439),
    ),
    one(
      "leap",
      "A Leap Year?",
      "easy",
      "Return true if the year `n` is a leap year: it can be divided by 4, but not by 100, unless it can be divided by 400.",
      (n) => (n % 4 === 0 && n % 100 !== 0) || n % 400 === 0,
      "Write the sentence as one condition with and, or and not.",
      made(
        "a year from 1600 to 2600",
        (r) => r.pick([1600, 1700, 1996, 2000, 2023, 2024, 2100, 2400, r.int(1600, 2600)]),
        [1900, 2000],
      ),
    ),
    one(
      "leaps",
      "Leap Years So Far",
      "medium",
      "Return how many leap years there are from year 1 to year `n`, when today's rule had always held.",
      (n) => Math.floor(n / 4) - Math.floor(n / 100) + Math.floor(n / 400),
      "Count the multiples of 4, take away those of 100, add those of 400.",
      whole(1, 2500, 999999),
    ),
    one(
      "root",
      "Whole Square Root",
      "easy",
      "Return the largest whole number whose square isn't greater than `n`, without a square root function.",
      (n) => Math.floor(Math.sqrt(n)),
      "Count up, or halve the range in which the answer lies.",
    ),
    one(
      "cube",
      "Whole Cube Root",
      "easy",
      "Return the largest whole number whose cube isn't greater than `n`, without a root function.",
      (n) => {
        let r = 0;
        while ((r + 1) ** 3 <= n) r += 1;
        return r;
      },
      "Up to 100 steps are nothing: count up.",
    ),
    one(
      "column",
      "Columns of a Sheet",
      "medium",
      "A sheet names its columns A, B, …, Z, AA, AB and so on. Return the name of column `n`, counted from 1.",
      (n) => {
        let v = n,
          s = "";
        while (v) {
          v -= 1;
          s = String.fromCharCode(65 + (v % 26)) + s;
          v = Math.floor(v / 26);
        }
        return s;
      },
      "It's base 26 without a zero: take 1 away before every division.",
    ),
    one(
      "roman",
      "In Roman Numerals",
      "medium",
      "Return `n` in Roman numerals: I 1, V 5, X 10, L 50, C 100, D 500, M 1000, and IV 4, IX 9, XL 40, XC 90, CD 400, CM 900.",
      (n) => {
        let v = n,
          s = "";
        for (const [k, t] of [
          [1000, "M"],
          [900, "CM"],
          [500, "D"],
          [400, "CD"],
          [100, "C"],
          [90, "XC"],
          [50, "L"],
          [40, "XL"],
          [10, "X"],
          [9, "IX"],
          [5, "V"],
          [4, "IV"],
          [1, "I"],
        ] as [number, string][])
          while (v >= k) {
            s += t;
            v -= k;
          }
        return s;
      },
      "Put the thirteen values in a list, largest first, and take each as often as it fits.",
      whole(1, 3999),
    ),
    one(
      "zeros",
      "Zeros at the End of a Factorial",
      "medium",
      "n! is 1 × 2 × … × n. Return how many zeros stand at its end.",
      (n) => {
        let k = 0;
        for (let p = 5; p <= n; p *= 5) k += Math.floor(n / p);
        return k;
      },
      "A zero needs a 2 and a 5. The fives are the rare ones.",
    ),
    one(
      "perfect",
      "Perfect, Too Small or Too Large?",
      "easy",
      "Compare `n` with the sum of its divisors, without `n` itself. Return `perfect` if they're equal, `small` if the sum is less than `n`, and `large` if it's greater.",
      (n) => {
        const s = sum(divisorsOf(n)) - n;
        return s === n ? "perfect" : s < n ? "small" : "large";
      },
      "Add up the divisors first, then compare once.",
      made(
        "a whole number from 1 to 10,000",
        (r) => r.pick([6, 28, 496, 8128, 12, 18, 20, r.int(2, 999), r.int(2, 999)]),
        [1, 6],
      ),
    ),
    one(
      "collatz",
      "How Long Is the Journey to 1?",
      "easy",
      "If `n` is even, halve it; if it's odd, take three times it plus 1. Return how many steps it takes to reach 1.",
      (n) => {
        let v = n,
          k = 0;
        while (v !== 1) {
          v = v % 2 ? 3 * v + 1 : v / 2;
          k += 1;
        }
        return k;
      },
      "A while loop that ends at 1.",
      whole(1, 60, 20000),
    ),
    one(
      "prime-product",
      "Taken Apart Into Primes",
      "medium",
      "Return `n` as a product of primes in ascending order, such as `2 x 2 x 3` for 12. A prime is itself.",
      (n) => {
        const l: number[] = [];
        let v = n;
        for (let d = 2; d * d <= v; d += 1)
          while (v % d === 0) {
            l.push(d);
            v /= d;
          }
        if (v > 1) l.push(v);
        return l.join(" x ");
      },
      "Divide by 2 as often as you can, then by 3, and so on. What's left at the end is a prime.",
      whole(2, 900, 100000),
    ),
    one(
      "bulbs",
      "Who's Still On?",
      "medium",
      "`n` bulbs are off. In round i every i-th bulb is switched, from i = 1 to `n`. Return how many are on at the end.",
      (n) => Math.floor(Math.sqrt(n)),
      "A bulb is switched once for each of its divisors. Which numbers have an odd count of them?",
    ),
    one(
      "sum-digits-equal",
      "Lucky Tickets",
      "hard",
      "Tickets have numbers from 1 to `n`. A ticket is lucky when its number has an even count of digits and the first half of them adds up to as much as the second half. Return how many are lucky.",
      (n) =>
        range(1, n).filter((v) => {
          const d = digits(v);
          return d.length % 2 === 0 && sum(d.slice(0, d.length / 2)) === sum(d.slice(d.length / 2));
        }).length,
      "Write the test for one ticket, then loop.",
      whole(11, 3000, 20000),
    ),
  ];
};

export const BASICS: Family[] = [
  family("dsa_basics", "Numbers that follow a rule", hunts),
  family("dsa_basics", "Digits", digitWork),
  family("dsa_basics", "Pictures from loops", patterns),
  family("dsa_basics", "Divisors", divisors),
  family("dsa_basics", "Sequences", sequences),
  family("dsa_basics", "Maths for coders", maths),
];
