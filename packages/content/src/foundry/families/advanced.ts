import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  gcd,
  ints,
  isPrime,
  made,
  mod,
  problem,
  RULES,
  sum,
  title,
  whole,
  word,
  words,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const M = 1000003;
const up = (a: number, b: number) => a - b;
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/* ---------------------------------------------------------------------- Questions about ranges, with changes */

type Fold = {
  id: string;
  name: string;
  text: string;
  run: (l: number[]) => number;
  hint: string;
  gen?: Gen<number[]>;
};
const FOLDS: Fold[] = [
  { id: "sum", name: "Sum", text: "the sum", run: sum, hint: "Two sums join by adding." },
  {
    id: "max",
    name: "Largest",
    text: "the largest number",
    run: (l) => Math.max(...l),
    hint: "Two largest numbers join by taking the larger.",
  },
  {
    id: "min",
    name: "Smallest",
    text: "the smallest number",
    run: (l) => Math.min(...l),
    hint: "Two smallest numbers join by taking the smaller.",
  },
  {
    id: "xor",
    name: "XOR",
    text: "the XOR",
    run: (l) => l.reduce((a, b) => a ^ b, 0),
    hint: "Two XORs join with XOR.",
  },
  {
    id: "gcd",
    name: "Common Divisor",
    text: "the largest common divisor",
    run: (l) => l.reduce(gcd, 0),
    hint: "gcd(gcd(a, b), gcd(c, d)) is the gcd of all four.",
  },
  {
    id: "spread",
    name: "Spread",
    text: "the largest minus the smallest number",
    run: (l) => Math.max(...l) - Math.min(...l),
    hint: "Keep two values in each part: the largest and the smallest.",
  },
  {
    id: "best",
    name: "Best Stretch",
    text: "the largest sum of a stretch of neighbours",
    run: (l) => {
      let b = -Infinity,
        h = 0;
      for (const v of l) b = Math.max(b, (h = Math.max(v, h + v)));
      return b;
    },
    hint: "Each part keeps four values: sum, best beginning, best end, best anywhere.",
    gen: ints(-12, 12, { small: [5, 8], most: 300 }),
  },
  {
    id: "two",
    name: "Two Largest Together",
    text: "the sum of the two largest numbers (or the only one)",
    run: (l) => sum([...l].sort((a, b) => b - a).slice(0, 2)),
    hint: "Each part keeps its two largest numbers.",
  },
  ...RULES.filter((r) => ["even", "prime", "square"].includes(r.id)).map((r): Fold => ({
    id: r.id,
    name: `${title(r.adj)} Numbers`,
    text: `how many numbers ${r.that}`,
    run: (l) => l.filter(r.test).length,
    hint: "Two counts join by adding.",
  })),
];
type Change = {
  id: string;
  name: string;
  text: string;
  run: (l: number[], a: number, b: number, v: number) => void;
  hint: string;
};
const CHANGES: Change[] = [
  {
    id: "set",
    name: "Replace One",
    text: "`[1, i, v]` sets `nums[i]` to v",
    run: (l, a, _, v) => {
      l[a] = v;
    },
    hint: "A tree over the list: each node knows the answer for its part, and a change touches one way up to the root.",
  },
  {
    id: "add",
    name: "Add to One",
    text: "`[1, i, v]` adds v to `nums[i]`",
    run: (l, a, _, v) => {
      l[a] = (l[a] ?? 0) + v;
    },
    hint: "A tree over the list: each node knows the answer for its part, and a change touches one way up to the root.",
  },
];
const asksGen = (low: number, high: number): Gen<number[][]> => ({
  say: "1 to 300 commands with places inside the list",
  small: (r) => [
    [2, 0, r.int(3, 5)],
    ...r.many(r.int(3, 5), () =>
      r.int(0, 1) ? [1, r.int(0, 7), r.int(low, high)] : [2, r.int(0, 7), r.int(0, 7)],
    ),
    [2, r.int(0, 2), 7],
  ],
  big: (r) =>
    r.many(300, () =>
      r.int(0, 1) ? [1, r.int(0, 299), r.int(low, high)] : [2, r.int(0, 299), r.int(0, 299)],
    ),
  edges: [[[2, 0, 0]]],
});
const inside = (l: number[], q: number[][]) =>
  q.map(([k = 2, a = 0, b = 0]) => {
    if (k === 1) return [k, a % l.length, b];
    const [x = 0, y = 0] = [a % l.length, b % l.length].sort(up);
    return [k, x, y];
  });
const live = (): Problem[] => {
  const g = ints(1, 40, { small: [5, 8], most: 300 });
  return [
    ...FOLDS.flatMap((fold) =>
      CHANGES.map((ch) =>
        problem<[number[], number[][]]>({
          slug: `adv-live-${fold.id}-${ch.id}`,
          title: `${ch.name}, Ask a Range: ${fold.name}`,
          level: ["best", "two", "spread"].includes(fold.id) ? "hard" : "medium",
          module: 2,
          tags: ["segment tree", "queries"],
          text: [
            `\`commands\` change the list and ask about it: ${ch.text}, and \`[2, a, b]\` asks for ${fold.text} of \`nums[a..b]\`, both ends included.`,
            "Return the answers of all questions in order.",
          ],
          name: "run",
          params: [
            ["nums", "int[]", fold.gen ?? g],
            ["commands", "int[][]", fold.id === "best" ? asksGen(-12, 12) : asksGen(1, 40)],
          ],
          returns: "int[]",
          fit: ([l, q]) => [l, inside(l, q)],
          solve: (l, q) => {
            const c = [...l];
            return q.flatMap(([k, a = 0, b = 0]) => {
              if (k === 1) {
                ch.run(c, a, a, b);
                return [];
              }
              return [fold.run(c.slice(a, b + 1))];
            });
          },
          hints: [
            "Walking the range for each question is right, and slow for long lists.",
            ch.hint,
            fold.hint,
          ],
          mistake: "Changing only the list and forgetting the tree above it.",
          aim: "O(log n) for each command",
        }),
      ),
    ),
    ...FOLDS.filter((f) => ["sum", "max", "min"].includes(f.id)).map((fold) =>
      problem<[number[], number[][]]>({
        slug: `adv-lazy-${fold.id}`,
        title: `Add to a Range, Ask a Range: ${fold.name}`,
        level: "hard",
        module: 2,
        tags: ["segment tree", "lazy updates"],
        text: [
          `\`commands\` change the list and ask about it: \`[1, a, b, v]\` adds v to every number of \`nums[a..b]\`, and \`[2, a, b, 0]\` asks for ${fold.text} of \`nums[a..b]\`; both ends are included.`,
          "Return the answers of all questions in order.",
        ],
        name: "run",
        params: [
          ["nums", "int[]", g],
          [
            "commands",
            "int[][]",
            {
              say: "1 to 300 commands with places inside the list",
              small: (r) => [
                ...r.many(r.int(3, 6), () =>
                  r.int(0, 1)
                    ? [1, r.int(0, 7), r.int(0, 7), r.int(1, 9)]
                    : [2, r.int(0, 7), r.int(0, 7), 0],
                ),
                [2, 0, 7, 0],
              ],
              big: (r) =>
                r.many(300, () =>
                  r.int(0, 1)
                    ? [1, r.int(0, 299), r.int(0, 299), r.int(1, 9)]
                    : [2, r.int(0, 299), r.int(0, 299), 0],
                ),
              edges: [[[2, 0, 0, 0]]],
            },
          ],
        ],
        returns: "int[]",
        fit: ([l, q]) => [
          l,
          q.map(([k = 2, a = 0, b = 0, v = 0]) => [k, ...[a % l.length, b % l.length].sort(up), v]),
        ],
        solve: (l, q) => {
          const c = [...l];
          return q.flatMap(([k, a = 0, b = 0, v = 0]) => {
            if (k === 1) {
              for (let i = a; i <= b; i += 1) c[i] = (c[i] ?? 0) + v;
              return [];
            }
            return [fold.run(c.slice(a, b + 1))];
          });
        },
        hints: [
          "Changing every number of a range is slow.",
          "Note at a node of the tree “v was added to all of my part”, and pass that note down only when you must.",
          fold.id === "sum"
            ? "A note v changes a sum by v times the part's length."
            : "A note v changes the largest and the smallest by v.",
        ],
        mistake: "Reading a child before its parent's note was passed down.",
        aim: "O(log n) for each command",
      }),
    ),
    ...FOLDS.filter((f) => ["max", "min", "gcd", "xor", "spread", "two"].includes(f.id)).map(
      (fold) =>
        problem<[number[], number[][]]>({
          slug: `adv-still-${fold.id}`,
          title: `Many Questions, No Changes: ${fold.name}`,
          level: "medium",
          module: 2,
          tags: ["sparse table", "queries"],
          text: `Each question in \`asks\` is a pair \`[a, b]\`. Return for each ${fold.text} of \`nums[a..b]\`, both ends included.`,
          name: "answer_all",
          params: [
            ["nums", "int[]", g],
            [
              "asks",
              "int[][]",
              {
                say: "1 to 300 pairs of places of `nums`, the smaller one first",
                small: (r) => r.many(r.int(3, 5), () => [r.int(0, 9), r.int(0, 9)]),
                big: (r) => r.many(300, () => [r.int(0, 299), r.int(0, 299)]),
                edges: [[[0, 0]]],
              },
            ],
          ],
          returns: "int[]",
          fit: ([l, q]) => [l, q.map(([a = 0, b = 0]) => [a % l.length, b % l.length].sort(up))],
          solve: (l, q) => q.map(([a = 0, b = 0]) => fold.run(l.slice(a, b + 1))),
          hints: [
            "The list never changes, so prepare something once.",
            "For every place, the answers for the next 1, 2, 4, 8, … numbers.",
            fold.id === "max" || fold.id === "min" || fold.id === "gcd"
              ? "Two such pieces that overlap cover any range, and overlapping does no harm here."
              : "Cover the range with pieces that don't overlap.",
          ],
          mistake: "Preparing the answer for every range, n² of them.",
          aim: "O(n log n) once, then O(1) or O(log n) for each question",
        }),
    ),
    ...(
      [
        ["sum", "the sum of all numbers", sum],
        ["max", "the largest number", (l: number[]) => Math.max(...l)],
        ["zeros", "how many numbers are 0", (l: number[]) => l.filter((v) => !v).length],
        ["list", "", sum],
      ] as const
    ).map(([id, text, f]) =>
      problem<[number, number[][]]>({
        slug: `adv-ranges-${id}`,
        title:
          id === "list" ? "Add to Many Ranges" : `Many Ranges, Then One Question: ${title(id)}`,
        level: "medium",
        module: 2,
        tags: ["difference array"],
        text: `A list has \`n\` zeros. Each \`[a, b, v]\` in \`changes\` adds v to all numbers from place a to place b, both included. ${id === "list" ? "Return the list after all changes." : `Return ${text} after all changes.`}`,
        name: "apply_all",
        params: [
          ["n", "int", whole(4, 9, 500)],
          [
            "changes",
            "int[][]",
            {
              say: "1 to 300 changes with places inside the list, v from -9 to 9",
              small: (r) => r.many(r.int(2, 4), () => [r.int(0, 8), r.int(0, 8), r.int(-4, 9)]),
              big: (r) => r.many(300, () => [r.int(0, 499), r.int(0, 499), r.int(-9, 9)]),
              edges: [[[0, 0, 5]]],
            },
          ],
        ],
        returns: id === "list" ? "int[]" : "int",
        fit: ([n, q]) => [n, q.map(([a = 0, b = 0, v = 0]) => [...[a % n, b % n].sort(up), v])],
        solve: (n, q) => {
          const c = Array<number>(n).fill(0);
          for (const [a = 0, b = 0, v = 0] of q)
            for (let i = a; i <= b; i += 1) c[i] = (c[i] ?? 0) + v;
          return id === "list" ? c : f(c);
        },
        hints: [
          "Touching every place of every range is slow.",
          "Note only where something begins (+v at a) and where it ends (-v at b + 1).",
          "Running sums over these notes give the list.",
        ],
        mistake: "Putting the -v at b in place of b + 1.",
        aim: "O(n + number of changes)",
      }),
    ),
  ];
};

/* --------------------------------------------------------------------------------- Sorted lists that grow */

const growing = (): Problem[] => {
  const g = ints(1, 40, { small: [5, 8], most: 400 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[], i: number) => number,
    hint: string,
    gen: Gen<number[]> = g,
  ) =>
    problem<[number[]]>({
      slug: `adv-grow-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["binary indexed tree", "sorted list"],
      text: `Go through \`nums\` from left to right. Return for each number ${text}.`,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns: "int[]",
      solve: (l) => l.map((_, i) => run(l, i)),
      hints: [
        "Keep what came before in a form that answers the question quickly.",
        hint,
        "A tree of counts over the values does both, counting and changing, in O(log n).",
      ],
      mistake: "Looking through everything before it, each time.",
      aim: "O(n log n)",
    });
  const b = (l: number[], i: number) => l.slice(0, i);
  return [
    one(
      "less",
      "Smaller Ones Before",
      "medium",
      "how many numbers before it are smaller",
      (l, i) => b(l, i).filter((v) => v < (l[i] ?? 0)).length,
      "How many of the values seen lie below v?",
    ),
    one(
      "more",
      "Larger Ones Before",
      "medium",
      "how many numbers before it are greater",
      (l, i) => b(l, i).filter((v) => v > (l[i] ?? 0)).length,
      "All before it, minus those up to v.",
    ),
    one(
      "equal",
      "Equals Before",
      "easy",
      "how many numbers before it are equal",
      (l, i) => b(l, i).filter((v) => v === l[i]).length,
      "A map of counts is enough here.",
      ints(1, 5, { small: [6, 9], most: 400 }),
    ),
    one(
      "less-after",
      "Smaller Ones After",
      "hard",
      "how many numbers after it are smaller",
      (l, i) => l.slice(i + 1).filter((v) => v < (l[i] ?? 0)).length,
      "Go from the right.",
    ),
    one(
      "near",
      "Close Ones Before",
      "medium",
      "how many numbers before it differ from it by at most 3",
      (l, i) => b(l, i).filter((v) => Math.abs(v - (l[i] ?? 0)) < 4).length,
      "How many of the values seen lie from v - 3 to v + 3?",
    ),
    one(
      "floor",
      "The Largest Smaller One Before",
      "medium",
      "the largest number before it that's smaller, or 0",
      (l, i) => Math.max(0, ...b(l, i).filter((v) => v < (l[i] ?? 0))),
      "A sorted list and a binary search.",
    ),
    one(
      "ceil",
      "The Smallest Larger One Before",
      "medium",
      "the smallest number before it that's greater, or 0",
      (l, i) => {
        const c = b(l, i).filter((v) => v > (l[i] ?? 0));
        return c.length ? Math.min(...c) : 0;
      },
      "A sorted list and a binary search.",
    ),
    one(
      "rank",
      "My Rank So Far",
      "medium",
      "its rank among the numbers up to it, itself included: 1 for the largest; equal numbers share a rank",
      (l, i) => 1 + b(l, i).filter((v) => v > (l[i] ?? 0)).length,
      "One more than the number of greater ones.",
    ),
    one(
      "sum-less",
      "The Sum of Smaller Ones Before",
      "medium",
      "the sum of all numbers before it that are smaller",
      (l, i) => sum(b(l, i).filter((v) => v < (l[i] ?? 0))),
      "Keep sums in the tree in place of counts.",
    ),
    one(
      "double",
      "More Than Twice as Large, Before",
      "hard",
      "how many numbers before it are more than twice as large",
      (l, i) => b(l, i).filter((v) => v > 2 * (l[i] ?? 0)).length,
      "How many of the values seen lie above 2v?",
    ),
    one(
      "triples",
      "As the Largest of a Rising Triple",
      "hard",
      "how many rising triples end with it: numbers a < b before it, a before b, with b less than it",
      (l, i) => {
        let n = 0;
        for (let k = 0; k < i; k += 1)
          if ((l[k] ?? 0) < (l[i] ?? 0)) n += l.slice(0, k).filter((v) => v < (l[k] ?? 0)).length;
        return n;
      },
      "Two trees: one counts numbers, the other rising pairs that end at a value.",
      ints(1, 20, { small: [5, 8], most: 100 }),
    ),
  ];
};

/* ----------------------------------------------------------------------------------------- Trees of letters */

const tries = (): Problem[] => {
  const pool =
    "car card care cart cat dog do done door tea team ten to toe top tree trip a an ant and any bee been best bet".split(
      " ",
    );
  const g = words({ from: pool, small: [6, 9], most: 200 });
  const w = made<string>(
    "1 to 10 lowercase letters",
    (r) => r.pick(["ca", "car", "d", "do", "t", "te", "an", "b", "z", "to", "bee", "card"]),
    ["a", "x"],
  );
  const withPart = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "string" | "string[]" | "bool",
    run: (l: string[], p: string) => JsonValue,
    hint: string,
  ) =>
    problem<[string[], string]>({
      slug: `adv-trie-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["trie", "strings"],
      text,
      name: "solve",
      params: [
        ["words", "string[]", g],
        ["part", "string", w],
      ],
      returns,
      solve: run,
      hints: [
        "Put all words into a tree of letters. Words with the same beginning share their way.",
        hint,
        "Each node can keep a count, or the best word below it.",
      ],
      mistake: "Forgetting to mark where a word ends: `car` stands inside `card`.",
      aim: "O(total letters)",
    });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "string" | "string[]" | "int[]",
    run: (l: string[]) => JsonValue,
    hint: string,
  ) =>
    problem<[string[]]>({
      slug: `adv-trie-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["trie", "strings"],
      text,
      name: "solve",
      params: [["words", "string[]", g]],
      returns,
      solve: run,
      hints: [
        "Put all words into a tree of letters. Words with the same beginning share their way.",
        hint,
        "Each node can keep a count, or the best word below it.",
      ],
      mistake: "Forgetting to mark where a word ends: `car` stands inside `card`.",
      aim: "O(total letters)",
    });
  const uniq = (l: string[]) => [...new Set(l)];
  const pres = (l: string[]) =>
    new Set(l.flatMap((x) => span(1, x.length).map((k) => x.slice(0, k))));
  const nums = ints(0, 63, { small: [4, 7], most: 300 });
  const xor = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[], k: number) => number,
    hint: string,
  ) =>
    problem<[number[], number]>({
      slug: `adv-trie-xor-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["trie", "bits"],
      text,
      name: "solve",
      params: [
        ["nums", "int[]", nums],
        ["k", "int", whole(0, 63)],
      ],
      returns: "int",
      solve: run,
      hints: [
        "Write numbers with a fixed number of bits and put them into a tree, highest bit first.",
        hint,
        "Each step decides one bit of the answer.",
      ],
      mistake: "Beginning with the lowest bit.",
      aim: "O(n × number of bits)",
    });
  return [
    withPart(
      "starts",
      "How Many Begin Like This?",
      "easy",
      "Return how many words of `words` begin with `part`, copies counted.",
      "int",
      (l, p) => l.filter((x) => x.startsWith(p)).length,
      "Keep at each node how many words went through it.",
    ),
    withPart(
      "has",
      "Does Any Begin Like This?",
      "easy",
      "Return true if some word of `words` begins with `part`.",
      "bool",
      (l, p) => l.some((x) => x.startsWith(p)),
      "Follow the letters. If the way ends, no word begins so.",
    ),
    withPart(
      "complete",
      "Finish My Word",
      "medium",
      "Return the three first words in the alphabet, each once, that begin with `part` (fewer if there aren't three).",
      "string[]",
      (l, p) =>
        uniq(l)
          .filter((x) => x.startsWith(p))
          .sort()
          .slice(0, 3),
      "Go to the node of the part, then walk below it in the order of the alphabet.",
    ),
    withPart(
      "longest",
      "The Longest Word With This Beginning",
      "medium",
      "Return the longest word of `words` that begins with `part`; of several, the first in the alphabet; an empty text if there is none.",
      "string",
      (l, p) =>
        l
          .filter((x) => x.startsWith(p))
          .sort((a, b) => b.length - a.length || (a < b ? -1 : 1))[0] ?? "",
      "Walk below the node of the part.",
    ),
    withPart(
      "inside",
      "The Longest Word at My Start",
      "medium",
      "Return the longest word of `words` with which `part` begins, or an empty text.",
      "string",
      (l, p) =>
        uniq(l)
          .filter((x) => p.startsWith(x))
          .sort((a, b) => b.length - a.length)[0] ?? "",
      "Follow the letters of the part and note every end of a word you pass.",
    ),
    withPart(
      "dots",
      "One Letter Is Unknown",
      "medium",
      "The last letter of `part` is unknown: any letter fits there. Return how many different words of `words` have the length of `part` and fit.",
      "int",
      (l, p) =>
        uniq(l).filter((x) => x.length === p.length && x.slice(0, -1) === p.slice(0, -1)).length,
      "At an unknown letter, go into all branches.",
    ),
    one(
      "nodes",
      "How Large Is the Tree?",
      "medium",
      "Put all words into a tree of letters in which equal beginnings share their nodes. Return the number of nodes without the root.",
      "int",
      (l) => pres(l).size,
      "It's the number of different beginnings.",
    ),
    one(
      "shared",
      "The Longest Beginning of Two",
      "medium",
      "Return the longest beginning that at least two words at different places share; of several, the first in the alphabet; maybe an empty text.",
      "string",
      (l) =>
        [...pres(l)]
          .filter((p) => l.filter((x) => x.startsWith(p)).length > 1)
          .sort((a, b) => b.length - a.length || (a < b ? -1 : 1))[0] ?? "",
      "The deepest node through which two words went.",
    ),
    one(
      "shortcuts",
      "The Shortest Beginning That's Mine",
      "medium",
      "Return for each word its shortest beginning that no **different** word shares; if there is none, the word itself.",
      "string[]",
      (l) =>
        l.map(
          (x) =>
            span(1, x.length)
              .map((k) => x.slice(0, k))
              .find((p) => !l.some((y) => y !== x && y.startsWith(p))) ?? x,
        ),
      "Go down until only one word passes.",
    ),
    one(
      "contained",
      "Words Hidden in Others",
      "medium",
      "Return, each once and in alphabetical order, the words that are the beginning of a longer word of `words`.",
      "string[]",
      (l) =>
        uniq(l)
          .filter((x) => l.some((y) => y.length > x.length && y.startsWith(x)))
          .sort(),
      "A node that ends a word and has children.",
    ),
    one(
      "built",
      "Grown Letter by Letter",
      "medium",
      "Return the longest word of which every beginning, down to one letter, stands in `words` too; of several, the first in the alphabet; maybe an empty text.",
      "string",
      (l) =>
        l
          .filter((x) => span(1, x.length).every((k) => l.includes(x.slice(0, k))))
          .sort((a, b) => b.length - a.length || (a < b ? -1 : 1))[0] ?? "",
      "Walk only through nodes that end a word.",
    ),
    one(
      "scores",
      "What Are Its Beginnings Worth?",
      "medium",
      "A beginning is worth the number of words in `words` that begin with it, copies counted. Return for each word the sum over all its beginnings, itself included.",
      "int[]",
      (l) =>
        l.map((x) =>
          sum(span(1, x.length).map((k) => l.filter((y) => y.startsWith(x.slice(0, k))).length)),
        ),
      "Add up the counts of the nodes on the way.",
    ),
    one(
      "ends",
      "Pairs: One Ends Like the Other",
      "medium",
      "Return how many ordered pairs of different places (i, j) there are for which word i ends with word j.",
      "int",
      (l) => sum(l.map((x, i) => l.filter((y, j) => i !== j && x.endsWith(y)).length)),
      "Put the words in backwards.",
    ),
    one(
      "both",
      "Beginning and End",
      "hard",
      "Return how many pairs of places i < j there are for which word j begins with word i **and** ends with it.",
      "int",
      (l) =>
        sum(l.map((x, i) => l.slice(i + 1).filter((y) => y.startsWith(x) && y.endsWith(x)).length)),
      "Put pairs of letters into the tree: the k-th from the front and the k-th from the back.",
    ),
    xor(
      "max",
      "The Largest XOR of a Pair",
      "medium",
      "Return the largest XOR of `k` with a number of `nums`.",
      (l, k) => Math.max(...l.map((v) => v ^ k)),
      "At each bit, go to the opposite branch if there is one.",
    ),
    xor(
      "min",
      "The Smallest XOR of a Pair",
      "medium",
      "Return the smallest XOR of `k` with a number of `nums`.",
      (l, k) => Math.min(...l.map((v) => v ^ k)),
      "At each bit, go to the same branch if there is one.",
    ),
    xor(
      "under",
      "Pairs With an XOR Below K",
      "hard",
      "Return how many pairs of different places in `nums` have an XOR less than `k`.",
      (l, k) => sum(l.map((a, i) => l.slice(i + 1).filter((b) => (a ^ b) < k).length)),
      "Where k has a 1, everything on the same branch counts.",
    ),
    xor(
      "part",
      "The Largest XOR of a Stretch, With K",
      "hard",
      "Take the XOR of a stretch of neighbours in `nums` and XOR it with `k`. Return the largest result.",
      (l, k) => {
        let b = 0;
        l.forEach((_, i) => {
          let x = k;
          l.slice(i).forEach((v) => {
            x ^= v;
            b = Math.max(b, x);
          });
        });
        return b;
      },
      "A stretch is the XOR of two running XORs.",
    ),
  ];
};

/* ----------------------------------------------------------------------------------------------- Union-find */

const joining = (): Problem[] => {
  let n = 5;
  const size: Gen<number> = {
    say: "a whole number from 1 to 200",
    small: (r) => (n = r.int(5, 8)),
    big: () => (n = 200),
    edges: [2],
  };
  const pairsGen: Gen<number[][]> = {
    say: "1 to 400 pairs of points from 0 to n - 1",
    small: (r) => r.many(r.int(4, 7), () => [r.int(0, n - 1), r.int(0, n - 1)]),
    big: (r) => r.many(400, () => [r.int(0, n - 1), r.int(0, n - 1)]),
    edges: [[[0, 1]]],
  };
  const heads = (k: number) => {
    const p = span(0, k - 1);
    const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x] ?? x)));
    return {
      f,
      join: (a: number, b: number) => {
        const x = f(a),
          y = f(b);
        if (x === y) return false;
        p[Math.max(x, y)] = Math.min(x, y);
        return true;
      },
      sizes: () => {
        const c = new Map<number, number>();
        p.forEach((_, i) => c.set(f(i), (c.get(f(i)) ?? 0) + 1));
        return c;
      },
    };
  };
  const after = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (h: ReturnType<typeof heads>, k: number, pair: number[], done: boolean) => number,
    hint: string,
    returns: "int[]" = "int[]",
  ) =>
    problem<[number, number[][]]>({
      slug: `adv-join-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["union-find"],
      text: `There are \`n\` points, numbered from 0, each on its own. The pairs in \`joins\` are joined one after the other; points that are joined, directly or through others, form a group. After each pair, note ${text}. Return your notes.`,
      name: "notes",
      params: [
        ["n", "int", size],
        ["joins", "int[][]", pairsGen],
      ],
      returns,
      solve: (k, q) => {
        const h = heads(k);
        return q.map((x) => {
          const d = h.join(x[0] ?? 0, x[1] ?? 0);
          return run(h, k, x, d);
        });
      },
      hints: [
        "Each group has a head. To find it, follow the arrows upwards.",
        hint,
        "Make the arrows shorter while you follow them, and hang the smaller group under the larger.",
      ],
      mistake: "Joining the two points in place of the heads of their groups.",
      aim: "nearly O(1) for each pair",
    });
  const words2: Gen<string[]> = {
    say: "1 to 100 texts such as `ann:bob`: the two know each other",
    small: (r) =>
      r.many(r.int(3, 6), () => {
        const p = r.shuffle(["ann", "bob", "cem", "dia", "eva", "fay"]);
        return `${p[0]}:${p[1]}`;
      }),
    big: (r) =>
      r.many(100, () => {
        const p = r.shuffle("ann bob cem dia eva fay gus hal ian jon kim lea".split(" "));
        return `${p[0]}:${p[1]}`;
      }),
    edges: [["ann:bob"]],
  };
  const eq: Gen<string[]> = {
    say: "1 to 100 texts such as `a=b` or `a!c`: equal, or not equal",
    small: (r) =>
      r.many(
        r.int(3, 5),
        () => `${r.pick([..."abcd"])}${r.int(0, 2) ? "=" : "!"}${r.pick([..."abcd"])}`,
      ),
    big: (r) =>
      r.many(
        100,
        () =>
          `${r.pick([..."abcdefghijklmnop"])}${r.int(0, 9) ? "=" : "!"}${r.pick([..."abcdefghijklmnop"])}`,
      ),
    edges: [["a=a"], ["a!a"]],
  };
  const groupsOf = (l: string[]) => {
    const names = [...new Set(l.flatMap((x) => x.split(":")))];
    const h = heads(names.length);
    l.forEach((x) => {
      const [a = "", b = ""] = x.split(":");
      h.join(names.indexOf(a), names.indexOf(b));
    });
    const g = new Map<number, string[]>();
    names.forEach((x, i) => g.set(h.f(i), [...(g.get(h.f(i)) ?? []), x]));
    return [...g.values()];
  };
  const cells: Gen<number[][]> = {
    say: "1 to 200 pairs `[row, column]` from 0 to 9",
    small: (r) => r.many(r.int(4, 7), () => [r.int(0, 2), r.int(0, 2)]),
    big: (r) => r.many(200, () => [r.int(0, 9), r.int(0, 9)]),
    edges: [[[0, 0]]],
  };
  const isl = (l: number[][]) => {
    const on = new Set<string>();
    return l.map(([a = 0, b = 0]) => {
      on.add(`${a},${b}`);
      const seen = new Set<string>();
      let k = 0;
      for (const s of on)
        if (!seen.has(s)) {
          k += 1;
          const q = [s];
          seen.add(s);
          for (const c of q) {
            const [r = 0, d = 0] = c.split(",").map(Number);
            for (const t of [`${r + 1},${d}`, `${r - 1},${d}`, `${r},${d + 1}`, `${r},${d - 1}`])
              if (on.has(t) && !seen.has(t)) {
                seen.add(t);
                q.push(t);
              }
          }
        }
      return k;
    });
  };
  return [
    after(
      "groups",
      "How Many Groups Now?",
      "easy",
      "how many groups there are",
      (h) => h.sizes().size,
      "A pair that joins two groups makes one fewer.",
    ),
    after(
      "largest",
      "The Largest Group Now",
      "medium",
      "the size of the largest group",
      (h) => Math.max(...h.sizes().values()),
      "Keep a size at each head.",
    ),
    after(
      "mine",
      "How Large Is My Group?",
      "medium",
      "the size of the group the two now belong to",
      (h, _, [a = 0]) => h.sizes().get(h.f(a)) ?? 0,
      "Keep a size at each head.",
    ),
    after(
      "news",
      "Did It Change Anything?",
      "easy",
      "1 if the pair joined two groups, and 0 if both were already in the same one",
      (_, __, ___, d) => (d ? 1 : 0),
      "Compare the two heads.",
    ),
    after(
      "alone",
      "Who's Still Alone?",
      "medium",
      "how many points are alone in their group",
      (h) => [...h.sizes().values()].filter((v) => v === 1).length,
      "Two alone join: two fewer. One alone joins a group: one fewer.",
    ),
    after(
      "head",
      "The Smallest in the Group",
      "medium",
      "the smallest number in the group the two now belong to",
      (h, _, [a = 0]) => h.f(a),
      "Always hang the larger head under the smaller one.",
    ),
    after(
      "squares",
      "Pairs in the Same Group",
      "medium",
      "how many pairs of points can reach each other",
      (h) => sum([...h.sizes().values()].map((v) => (v * (v - 1)) / 2)),
      "Joining groups of a and b points adds a × b pairs.",
    ),
    problem<[number, number[][]]>({
      slug: "adv-join-when",
      title: "When Are All Together?",
      level: "medium",
      module: 1,
      tags: ["union-find"],
      text: "There are `n` points. The pairs in `joins` are joined one after the other. Return after how many pairs all points are in one group, or -1.",
      name: "when",
      params: [
        ["n", "int", { ...size, small: (r) => (n = r.int(3, 5)) }],
        [
          "joins",
          "int[][]",
          {
            ...pairsGen,
            small: (r) => r.many(r.int(5, 9), () => [r.int(0, n - 1), r.int(0, n - 1)]),
            big: (r) =>
              r.many(400, (i) => (i < 200 ? [i, r.int(0, 199)] : [r.int(0, 199), r.int(0, 199)])),
          },
        ],
      ],
      returns: "int",
      solve: (k, q) => {
        const h = heads(k);
        let g = k;
        if (g === 1) return 0;
        for (let i = 0; i < q.length; i += 1)
          if (h.join(q[i]?.[0] ?? 0, q[i]?.[1] ?? 0) && --g === 1) return i + 1;
        return -1;
      },
      hints: [
        "Count the groups while you join.",
        "Only a pair with two different heads makes one fewer.",
        "Stop at one group.",
      ],
      mistake: "Counting pairs that joined nothing new.",
      aim: "nearly O(n + pairs)",
    }),
    problem<[string[]]>({
      slug: "adv-join-names",
      title: "Circles of Friends",
      level: "medium",
      module: 1,
      tags: ["union-find", "strings"],
      text: "`ann:bob` says that the two know each other. People who know each other, directly or through others, form a circle. Return how many circles there are.",
      name: "circles",
      params: [["knows", "string[]", words2]],
      returns: "int",
      solve: (l) => groupsOf(l).length,
      hints: [
        "Give each name a number, or keep a map from name to head.",
        "Join the two of each text.",
        "Count the heads.",
      ],
      mistake: "Comparing names letter by letter again and again.",
      aim: "O(total letters)",
    }),
    problem<[string[]]>({
      slug: "adv-join-names-largest",
      title: "The Largest Circle of Friends",
      level: "medium",
      module: 1,
      tags: ["union-find", "strings"],
      text: "`ann:bob` says that the two know each other. People who know each other, directly or through others, form a circle. Return the names of the largest circle in alphabetical order; of several largest, the one whose first name comes first.",
      name: "largest_circle",
      params: [["knows", "string[]", words2]],
      returns: "string[]",
      solve: (l) =>
        groupsOf(l)
          .map((g) => g.sort())
          .sort((a, b) => b.length - a.length || ((a[0] ?? "") < (b[0] ?? "") ? -1 : 1))[0] ?? [],
      hints: [
        "Collect the names under their head.",
        "Sort each circle, then compare.",
        "Two rules: size first, then the first name.",
      ],
      mistake: "Forgetting how ties are decided.",
      aim: "O(n log n)",
    }),
    problem<[string[]]>({
      slug: "adv-join-equations",
      title: "Can All Be True?",
      level: "medium",
      module: 1,
      tags: ["union-find", "strings"],
      text: "`a=b` says that a and b are equal, `a!b` that they're not. Return true if there are values with which all of `facts` are true.",
      name: "possible",
      params: [["facts", "string[]", eq]],
      returns: "bool",
      solve: (l) => {
        const h = heads(26);
        const c = (x = "") => x.charCodeAt(0) - 97;
        l.forEach((x) => {
          if (x[1] === "=") h.join(c(x[0]), c(x[2]));
        });
        return l.every((x) => x[1] === "=" || h.f(c(x[0])) !== h.f(c(x[2])));
      },
      hints: [
        "Look at all equations first, whatever their order.",
        "Equal letters belong to one group.",
        "Then no `!` may join two of the same group.",
      ],
      mistake: "Checking a `!` before all `=` are known.",
      aim: "nearly O(n)",
    }),
    problem<[number[][]]>({
      slug: "adv-join-land",
      title: "Land Rises From the Sea",
      level: "hard",
      module: 1,
      tags: ["union-find", "grid"],
      text: "A grid is all water. The cells in `cells` turn into land one after the other. An island is land joined up, down, left or right. Return how many islands there are after each cell.",
      name: "islands",
      params: [["cells", "int[][]", cells]],
      returns: "int[]",
      solve: isl,
      hints: [
        "A new cell is one more island.",
        "For each neighbour that's land and in another group, one fewer.",
        "A cell may come twice: then nothing changes.",
      ],
      mistake: "Counting a cell again that's already land.",
      aim: "nearly O(1) for each cell",
    }),
    problem<[number[]]>({
      slug: "adv-join-factors",
      title: "Joined by a Divisor",
      level: "hard",
      module: 1,
      tags: ["union-find", "primes"],
      text: "Two numbers are joined when they share a divisor greater than 1; numbers joined through others form a group. Return the size of the largest group in `nums`. All numbers are different.",
      name: "largest_group",
      params: [["nums", "int[]", ints(2, 60, { small: [5, 8], distinct: true, most: 58 })]],
      returns: "int",
      solve: (l) => {
        const h = heads(l.length);
        l.forEach((a, i) =>
          l.forEach((b, j) => {
            if (i < j && gcd(a, b) > 1) h.join(i, j);
          }),
        );
        return Math.max(...h.sizes().values());
      },
      hints: [
        "Comparing all pairs is slow.",
        "Join each number with its prime factors.",
        "Then count the numbers under each head, not the primes.",
      ],
      mistake: "Counting the helper points for the primes.",
      aim: "O(n × √value)",
    }),
  ];
};

/* --------------------------------------------------------------------------------------- Texts, with a table */

const tables = (): Problem[] => {
  const g = made<string>(
    "1 to 300 lowercase letters",
    (r, large) => {
      const p = r.pick(["ab", "aab", "aba", "abc", "a"]);
      const t = p.repeat(r.int(2, large ? 60 : 4)) + r.pick(["", "a", "ab", "b"]);
      return large ? t.slice(0, 300) : t;
    },
    ["a", "aaaa"],
  );
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "string",
    run: (t: string) => JsonValue,
    hint: string,
    gen: Gen<string> = g,
  ) =>
    problem<[string]>({
      slug: `adv-text-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["strings", "prefix table"],
      text,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Comparing from the start at each place takes n² steps. What do you already know?",
        hint,
        "Work the table out for `aabaaab` by hand once.",
      ],
      mistake: "Letting the beginning count as its own longest border.",
      aim: "O(n)",
    });
  const border = (t: string) => {
    let k = t.length - 1;
    while (k > 0 && !t.endsWith(t.slice(0, k))) k -= 1;
    return Math.max(0, k);
  };
  const z = (t: string, i: number) => {
    let k = 0;
    while (i + k < t.length && t[k] === t[i + k]) k += 1;
    return k;
  };
  const pre = (t: string) => span(1, t.length).map((k) => t.slice(0, k));
  const rot = (t: string) => span(0, t.length - 1).map((i) => t.slice(i) + t.slice(0, i));
  const low = word("ab", { small: [5, 8], most: 60, say: "letters a and b" });
  const subs = (t: string) =>
    new Set([...t].flatMap((_, i) => span(i + 1, t.length).map((j) => t.slice(i, j))));
  return [
    one(
      "border",
      "Beginning and End Alike",
      "medium",
      "Return the length of the longest beginning of `s` that's also its end, but not all of `s`.",
      "int",
      border,
      "The prefix table gives it for every beginning; the last entry is the answer.",
    ),
    one(
      "border-text",
      "Show the Border",
      "medium",
      "Return the longest beginning of `s` that's also its end, but not all of `s`. It may be empty.",
      "string",
      (t) => t.slice(0, border(t)),
      "The prefix table's last entry.",
    ),
    one(
      "prefix",
      "The Prefix Table",
      "medium",
      "Return for each beginning of `s` the length of its longest border: a beginning that's also its end, but not all of it.",
      "int[]",
      (t) => pre(t).map(border),
      "The next entry can only grow by one. If the next letters differ, fall back to the border of the border.",
    ),
    one(
      "z",
      "How Far Does It Repeat the Start?",
      "medium",
      "Return for each index i how many letters from i on agree with the beginning of `s`. For i = 0 that's the whole length.",
      "int[]",
      (t) => [...t].map((_, i) => z(t, i)),
      "Keep the stretch furthest to the right that you know agrees with the beginning.",
    ),
    one(
      "sum",
      "All Agreements Together",
      "medium",
      "For each index i, count how many letters from i on agree with the beginning of `s`. Return the sum over all i, 0 included.",
      "int",
      (t) => sum([...t].map((_, i) => z(t, i))),
      "It's the sum of the table of agreements.",
    ),
    one(
      "borders",
      "Every Border",
      "medium",
      "Return, in ascending order, the lengths of all beginnings of `s` that are also its end, `s` itself included.",
      "int[]",
      (t) => span(1, t.length).filter((k) => t.endsWith(t.slice(0, k))),
      "The next shorter border is the border of the longest one.",
    ),
    one(
      "counts",
      "How Often Does Each Beginning Stand There?",
      "hard",
      "Return for each beginning of `s`, from the shortest to the longest, how often it stands in `s`.",
      "int[]",
      (t) => pre(t).map((p) => [...t].filter((_, i) => t.startsWith(p, i)).length),
      "Every place where the prefix table says k is one more for k, and for the border of k.",
    ),
    one(
      "period",
      "The Shortest Pattern",
      "medium",
      "Return the smallest p for which `s[i]` equals `s[i + p]` wherever both exist.",
      "int",
      (t) => t.length - border(t),
      "The length minus the longest border.",
    ),
    one(
      "repeats",
      "How Often Is It Repeated?",
      "medium",
      "Return the largest k for which `s` is some text written k times in a row.",
      "int",
      (t) => {
        const p = t.length - border(t);
        return t.length % p ? 1 : t.length / p;
      },
      "It works out when the shortest pattern divides the length.",
    ),
    one(
      "rotation",
      "The First of All Rotations",
      "medium",
      "Moving letters from the start of `s` to its end gives its rotations. Return the one that comes first in the alphabet.",
      "string",
      (t) => rot(t).sort()[0] ?? "",
      "Write s twice, and compare two starts at a time.",
      low,
    ),
    one(
      "rotations",
      "Different Rotations",
      "medium",
      "Moving letters from the start of `s` to its end gives its rotations. Return how many different ones there are, `s` included.",
      "int",
      (t) => new Set(rot(t)).size,
      "It's the shortest pattern, if that divides the length.",
    ),
    one(
      "distinct",
      "Different Stretches",
      "hard",
      "Return how many different stretches of neighbouring letters `s` has.",
      "int",
      (t) => subs(t).size,
      "Sort all endings. Each adds its length minus what it shares with the one before.",
      low,
    ),
    one(
      "again",
      "The Longest Stretch That Comes Twice",
      "hard",
      "Return the length of the longest stretch of neighbouring letters that stands at two or more places in `s`, overlaps allowed; 0 if there is none.",
      "int",
      (t) =>
        Math.max(
          0,
          ...[...subs(t)].filter((p) => t.indexOf(p) !== t.lastIndexOf(p)).map((p) => p.length),
        ),
      "Guess the length by halving and look for equal hashes; or sort the endings and compare neighbours.",
      low,
    ),
    one(
      "endings",
      "Endings in Order",
      "hard",
      "Every index i stands for the ending of `s` that begins there. Return the indexes in the alphabetical order of their endings.",
      "int[]",
      (t) => [...t].map((_, i) => i).sort((a, b) => (t.slice(a) < t.slice(b) ? -1 : 1)),
      "Sort by the first 1, 2, 4, 8, … letters, each time using the ranks from before.",
      low,
    ),
    one(
      "mirror",
      "The Longest Mirror, in One Walk",
      "hard",
      "Return the length of the longest stretch of `s` that reads the same backwards.",
      "int",
      (t) =>
        Math.max(
          ...[...subs(t)].filter((p) => p === [...p].reverse().join("")).map((p) => p.length),
        ),
      "Manacher's method: inside a known mirror, the left half tells you about the right one.",
      low,
    ),
    problem<[string, string]>({
      slug: "adv-text-rows",
      title: "A Text Written Again and Again",
      level: "medium",
      module: 3,
      tags: ["strings", "prefix table"],
      text: "Write `a` as often as you need in a row. Return the smallest number of copies in which `b` stands, or -1.",
      name: "copies",
      params: [
        [
          "a",
          "string",
          made("1 to 100 lowercase letters", (r) => r.pick(["abc", "ab", "aab", "abcd"]), [
            "a",
            "ab",
          ]),
        ],
        [
          "b",
          "string",
          made(
            "1 to 100 lowercase letters",
            (r) => r.pick(["cabca", "babab", "aabaa", "cdab", "abcabcab", "ac", "ba"]),
            ["a", "aba"],
          ),
        ],
      ],
      returns: "int",
      solve: (a, b) => {
        const k = Math.ceil(b.length / a.length);
        return a.repeat(k).includes(b) ? k : a.repeat(k + 1).includes(b) ? k + 1 : -1;
      },
      hints: [
        "How many copies are needed at least?",
        "One more can help, when b begins in the middle of a copy.",
        "More than that never helps.",
      ],
      mistake: "Trying copies without an end.",
      aim: "O(n + m)",
    }),
    ...(
      [
        [31, "31"],
        [53, "53"],
        [131, "131"],
      ] as const
    ).map(([b, n]) =>
      problem<[string, number]>({
        slug: `adv-text-hash-${n}`,
        title: `Rolling Hashes With Base ${n}`,
        level: "medium",
        module: 3,
        tags: ["strings", "hashing"],
        text: `a is worth 1, b 2 and so on. The hash of a text of k letters is c₁ · ${b}^(k-1) + … + c(k), as the remainder by 1,000,003. Return the hashes of all stretches of exactly \`k\` letters of \`s\`, from left to right.`,
        name: "hashes",
        params: [
          [
            "s",
            "string",
            word("abcdef", { small: [5, 8], most: 300, say: "lowercase letters a to f" }),
          ],
          ["k", "int", whole(1, 4, 100)],
        ],
        returns: "int[]",
        fit: ([s, k]) => [s, Math.min(k, s.length)],
        solve: (s, k) =>
          span(0, s.length - k).map((i) =>
            [...s.slice(i, i + k)].reduce((h, c) => (h * b + c.charCodeAt(0) - 96) % M, 0),
          ),
        hints: [
          "Work out the first one letter by letter.",
          `Next one: take away the first letter times ${b}^(k-1), multiply by ${b}, add the new letter.`,
          "Add M before the remainder, so that nothing gets negative.",
        ],
        mistake: "A negative remainder after the subtraction.",
        aim: "O(n)",
      }),
    ),
  ];
};

/* ------------------------------------------------------------------------------------------ Numbers and primes */

const numbers = (): Problem[] => {
  const n1 = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (n: number) => JsonValue,
    hint: string,
    gen = whole(1, 90, 5000),
    returns: "int" | "int[]" | "bool" = "int",
    aim = "O(n log log n)",
  ) =>
    problem<[number]>({
      slug: `adv-num-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["number theory"],
      text,
      name: "solve",
      params: [["n", "int", gen]],
      returns,
      solve: run,
      hints: ["Try it for the numbers up to 12.", hint, "Test the smallest n."],
      mistake: "Treating 1 as a prime.",
      aim,
    });
  const divs = (n: number) => span(1, n).filter((d) => n % d === 0);
  const primes = (n: number) => span(2, n).filter(isPrime);
  const facts = (n: number) => {
    const o: number[] = [];
    let v = n;
    for (let d = 2; d * d <= v; d += 1)
      while (v % d === 0) {
        o.push(d);
        v /= d;
      }
    if (v > 1) o.push(v);
    return o;
  };
  const phi = (n: number) => {
    let r = n;
    for (const p of new Set(facts(n))) r -= r / p;
    return r;
  };
  const mu = (n: number) => {
    const f = facts(n);
    return new Set(f).size < f.length ? 0 : f.length % 2 ? -1 : 1;
  };
  const pow = (a: number, e: number, m: number) => {
    let r = 1n,
      b = BigInt(a) % BigInt(m),
      k = e;
    const q = BigInt(m);
    while (k) {
      if (k % 2) r = (r * b) % q;
      b = (b * b) % q;
      k = Math.floor(k / 2);
    }
    return Number(r % q);
  };
  const three = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    params: [string, string, string],
    gens: [Gen<number>, Gen<number>, Gen<number>],
    run: (a: number, b: number, c: number) => number,
    hint: string,
  ) =>
    problem<[number, number, number]>({
      slug: `adv-num-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["number theory", "remainders"],
      text,
      name: "solve",
      params: [
        [params[0], "int", gens[0]],
        [params[1], "int", gens[1]],
        [params[2], "int", gens[2]],
      ],
      returns: "int",
      solve: run,
      hints: [
        "Try it with small numbers first.",
        hint,
        "Products of two numbers can need 64 bits, also when the result doesn't.",
      ],
      mistake: "Overflowing in the middle of the calculation.",
      aim: "O(log n)",
    });
  const small = whole(1, 60, 100000),
    e = whole(0, 40, 1000000000);
  const recs: [string, string, number[], number[], number][] = [
    ["fibonacci", "F(0) = 0, F(1) = 1, F(n) = F(n - 1) + F(n - 2)", [1, 1], [0, 1], 0],
    [
      "tribonacci",
      "T(0) = 0, T(1) = 1, T(2) = 1, T(n) = T(n - 1) + T(n - 2) + T(n - 3)",
      [1, 1, 1],
      [0, 1, 1],
      0,
    ],
    ["pell", "P(0) = 0, P(1) = 1, P(n) = 2 P(n - 1) + P(n - 2)", [2, 1], [0, 1], 0],
    ["jacobsthal", "J(0) = 0, J(1) = 1, J(n) = J(n - 1) + 2 J(n - 2)", [1, 2], [0, 1], 0],
    ["double-plus", "A(0) = 1, A(n) = 2 A(n - 1) + 3", [2], [1], 3],
    ["triple-minus", "B(0) = 2, B(1) = 5, B(n) = 3 B(n - 1) - B(n - 2)", [3, -1], [2, 5], 0],
    ["padovan", "Q(0) = Q(1) = Q(2) = 1, Q(n) = Q(n - 2) + Q(n - 3)", [0, 1, 1], [1, 1, 1], 0],
    ["plus-n", "C(0) = 1, C(1) = 2, C(n) = C(n - 1) + C(n - 2) + 1", [1, 1], [1, 2], 1],
  ];
  const matrix = (c: number[], s: number[], add: number, n: number) => {
    if (n < s.length) return mod(s[n] ?? 0, M);
    const k = c.length;
    const A = [
      c.concat(1),
      ...span(1, k - 1).map((i) => [...span(0, k - 1).map((j) => (j === i - 1 ? 1 : 0)), 0]),
      [...Array<number>(k).fill(0), 1],
    ];
    const mul = (x: number[][], y: number[][]) =>
      x.map((r) =>
        (y[0] ?? []).map((_, j) =>
          Number(
            r.reduce((t, v, i) => t + BigInt(mod(v, M)) * BigInt(mod(y[i]?.[j] ?? 0, M)), 0n) %
              BigInt(M),
          ),
        ),
      );
    let R: number[][] = A.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))),
      B = A,
      p = n - s.length + 1;
    while (p) {
      if (p % 2) R = mul(R, B);
      B = mul(B, B);
      p = Math.floor(p / 2);
    }
    const v = [...[...s].reverse(), add];
    return Number(
      (R[0] ?? []).reduce((t, x, i) => t + BigInt(x) * BigInt(mod(v[i] ?? 0, M)), 0n) % BigInt(M),
    );
  };
  const fact = (n: number) => {
    let r = 1;
    for (let i = 2; i <= n; i += 1) r = (r * i) % M;
    return r;
  };
  const inv = (a: number) => pow(a, M - 2, M);
  return [
    n1(
      "primes",
      "All Primes up to N",
      "medium",
      "Return all primes up to `n`, in ascending order.",
      primes,
      "Sieve: take the next number that isn't crossed out and cross out its multiples, beginning at its square.",
      whole(1, 40, 5000),
      "int[]",
    ),
    n1(
      "count-primes",
      "How Many Primes Below N?",
      "medium",
      "Return how many primes are less than `n`.",
      (n) => primes(n - 1).length,
      "Sieve, then count.",
      whole(1, 90, 9000),
    ),
    n1(
      "sum-primes",
      "The Sum of the Primes",
      "medium",
      "Return the sum of all primes up to `n`.",
      (n) => sum(primes(n)),
      "Sieve, then add.",
      whole(1, 60, 9000),
    ),
    n1(
      "twins",
      "Twin Primes",
      "medium",
      "Return how many pairs of primes p and p + 2 there are with both up to `n`.",
      (n) => primes(n).filter((p) => p + 2 <= n && isPrime(p + 2)).length,
      "Sieve once, then look at p and p + 2.",
    ),
    n1(
      "goldbach",
      "Two Primes for an Even Number",
      "medium",
      "Return in how many ways `n` is the sum of two primes; p + q and q + p count as one.",
      (n) => primes(n).filter((p) => 2 * p <= n && isPrime(n - p)).length,
      "Sieve, then try each prime up to n / 2.",
      whole(2, 90, 5000),
    ),
    n1(
      "smallest-factors",
      "The Smallest Prime of Each",
      "medium",
      "Return for each number from 2 to `n` its smallest prime divisor.",
      (n) => span(2, n).map((v) => facts(v)[0] ?? 0),
      "In the sieve, write the prime down when you cross a number out for the first time.",
      whole(2, 20, 2000),
      "int[]",
    ),
    n1(
      "factor-list",
      "Its Prime Factors",
      "easy",
      "Return the prime factors of `n` in ascending order, each as often as it divides. For 1 that's an empty list.",
      facts,
      "Divide by d as long as it works, then go on; stop at the square root.",
      whole(1, 999, 999999),
      "int[]",
      "O(√n)",
    ),
    n1(
      "count-factors",
      "How Many Prime Factors?",
      "easy",
      "Return how many prime factors `n` has, each counted as often as it divides.",
      (n) => facts(n).length,
      "Divide by d as long as it works.",
      whole(1, 999, 999999),
      "int",
      "O(√n)",
    ),
    n1(
      "distinct-factors",
      "How Many Different Primes?",
      "easy",
      "Return how many different primes divide `n`.",
      (n) => new Set(facts(n)).size,
      "Divide by d as long as it works, but count it once.",
      whole(1, 999, 999999),
      "int",
      "O(√n)",
    ),
    n1(
      "largest-factor",
      "The Largest Prime Factor",
      "medium",
      "Return the largest prime that divides `n`; for 1 return 1.",
      (n) => facts(n).at(-1) ?? 1,
      "What's left after dividing out all small primes is the largest one.",
      whole(1, 999, 999999),
      "int",
      "O(√n)",
    ),
    n1(
      "divisor-count",
      "The Number of Divisors, From Primes",
      "medium",
      "Return how many whole numbers divide `n`.",
      (n) => divs(n).length,
      "For n = p^a · q^b it's (a + 1)(b + 1).",
      whole(1, 999, 9000),
      "int",
      "O(√n)",
    ),
    n1(
      "divisor-sum",
      "The Sum of Divisors, From Primes",
      "medium",
      "Return the sum of all whole numbers that divide `n`.",
      (n) => sum(divs(n)),
      "For n = p^a · q^b it's (1 + p + … + p^a)(1 + q + … + q^b).",
      whole(1, 999, 9000),
      "int",
      "O(√n)",
    ),
    n1(
      "divisors-all",
      "Divisors for Everyone",
      "medium",
      "Return for each number from 1 to `n` how many divisors it has.",
      (n) => span(1, n).map((v) => divs(v).length),
      "Each d is a divisor of d, 2d, 3d and so on: go through the multiples.",
      whole(1, 16, 900),
      "int[]",
      "O(n log n)",
    ),
    n1(
      "most-divisors",
      "Who Has the Most Divisors?",
      "medium",
      "Return the number up to `n` with the most divisors; of several, the smallest.",
      (n) => {
        let b = 0,
          a = 1;
        for (let v = 1; v <= n; v += 1) {
          const c = divs(v).length;
          if (c > b) {
            b = c;
            a = v;
          }
        }
        return a;
      },
      "Count divisors for all numbers by going through multiples.",
      whole(1, 90, 900),
    ),
    n1(
      "phi",
      "Numbers Without a Common Divisor",
      "medium",
      "Return how many numbers from 1 to `n` share no divisor with `n` except 1.",
      phi,
      "For each prime p that divides n, take away the share 1 / p.",
      whole(1, 200, 999999),
      "int",
      "O(√n)",
    ),
    n1(
      "phi-sum",
      "Fractions in Lowest Terms",
      "hard",
      "Return how many different fractions a / b there are with 0 < a < b ≤ `n`.",
      (n) => sum(span(2, n).map(phi)),
      "Add up, for each b, the numbers without a common divisor. A sieve gives them all.",
      whole(2, 40, 900),
    ),
    n1(
      "squarefree",
      "Without a Square Inside",
      "medium",
      "Return how many numbers from 1 to `n` can't be divided by any square number greater than 1.",
      (n) => span(1, n).filter((v) => mu(v) !== 0).length,
      "Cross out the multiples of 4, 9, 25 and so on.",
    ),
    n1(
      "mobius",
      "The Möbius Function",
      "medium",
      "Return 0 if a square greater than 1 divides `n`; otherwise 1 for an even number of prime factors and -1 for an odd one. For 1 it's 1.",
      mu,
      "Take `n` apart into primes and look for a repeat.",
      whole(1, 400, 999999),
      "int",
      "O(√n)",
    ),
    n1(
      "perfect-power",
      "A Power of Something",
      "medium",
      "Return true if `n` is a^b with whole numbers a ≥ 1 and b ≥ 2.",
      (n) =>
        n === 1 ||
        span(2, 20).some((b) => {
          const a = Math.round(n ** (1 / b));
          return [a - 1, a, a + 1].some((x) => x > 1 && x ** b === n);
        }),
      "The largest common divisor of the exponents of its primes must be at least 2.",
      made(
        "a whole number from 1 to 9,99,999",
        (r) => r.pick([4, 8, 27, 36, 100, 128, 243, 625, 12, 50, 72, 1000, r.int(2, 900)]),
        [1, 2],
      ),
      "bool",
      "O(√n)",
    ),
    n1(
      "ugly",
      "A Smooth Number?",
      "easy",
      "Return true if `n` has no prime divisor greater than 7.",
      (n) => (facts(n).at(-1) ?? 1) < 8,
      "Divide by 2, 3, 5 and 7 as long as it works.",
      made(
        "a whole number from 1 to 9,99,999",
        (r) => r.pick([1, 8, 14, 22, 49, 60, 66, 77, 210, 242, 1000, r.int(2, 900)]),
        [1, 11],
      ),
      "bool",
      "O(log n)",
    ),
    n1(
      "sum-gcd",
      "All Common Divisors With N",
      "hard",
      "Return the sum of the largest common divisors of i and `n` for i from 1 to `n`.",
      (n) => sum(span(1, n).map((i) => gcd(i, n))),
      "Group by the divisor d: how many i have exactly it in common?",
      whole(1, 90, 9000),
      "int",
      "O(n log n), or better by divisors",
    ),
    three(
      "power",
      "A Large Power",
      "medium",
      "Return the remainder of `a` to the power of `b` when divided by `m`.",
      ["a", "b", "m"],
      [small, e, whole(2, 90, 99999)],
      pow,
      "Square and halve: a^b is (a²)^(b/2).",
    ),
    three(
      "last-digits",
      "The Last Digits of a Power Tower",
      "hard",
      "Return the last three digits of `a` to the power of (`b` to the power of `c`), as a number.",
      ["a", "b", "c"],
      [whole(1, 20, 999), whole(1, 5, 9), whole(0, 4, 6)],
      (a, b, c) => pow(a, b ** c, 1000),
      "Work the exponent out first; it still fits into 32 bits.",
    ),
    three(
      "geometric",
      "A Row of Powers",
      "medium",
      "Return the remainder of 1 + `a` + a² + … + a^`b` when divided by `m`.",
      ["a", "b", "m"],
      [small, whole(0, 20, 5000), whole(2, 90, 9999)],
      (a, b, m) => {
        let s = 0n,
          p = 1n;
        for (let i = 0; i <= b; i += 1) {
          s = (s + p) % BigInt(m);
          p = (p * BigInt(a)) % BigInt(m);
        }
        return Number(s);
      },
      "Halve: the second half is the first one times a power.",
    ),
    three(
      "congruence",
      "The First Match",
      "medium",
      "Return the smallest x from 0 on for which `a` · x leaves the remainder `b` % `m` when divided by `m`, or -1.",
      ["a", "b", "m"],
      [whole(1, 40, 9999), whole(0, 40, 9999), whole(2, 40, 3000)],
      (a, b, m) => span(0, m - 1).find((x) => (a * x) % m === b % m) ?? -1,
      "It exists when gcd(a, m) divides b. The extended Euclid finds it.",
    ),
    three(
      "chinese",
      "Two Remainders at Once",
      "hard",
      "Return the smallest x from 0 on that leaves the remainder `r` % 7 when divided by 7, `s` % 11 when divided by 11, and `t` % 13 when divided by 13.",
      ["r", "s", "t"],
      [whole(0, 90, 999), whole(0, 90, 999), whole(0, 90, 999)],
      (r, s, t) =>
        span(0, 1000).find((x) => x % 7 === r % 7 && x % 11 === s % 11 && x % 13 === t % 13) ?? -1,
      "7, 11 and 13 share no divisor, so there's exactly one below 1,001. Step by 7, then by 77.",
    ),
    three(
      "trailing",
      "Zeros of a Factorial in Another Base",
      "hard",
      "Return how many zeros `n`! · `k` has at its end in base `b`, where b is a prime.",
      ["n", "k", "b"],
      [
        whole(1, 60, 9999),
        whole(1, 60, 999),
        made("a prime up to 13", (r) => r.pick([2, 3, 5, 7, 11, 13]), [2]),
      ],
      (n, k, b) => {
        let c = 0;
        for (let p = b; p <= n; p *= b) c += Math.floor(n / p);
        for (let v = k; v % b === 0; v /= b) c += 1;
        return c;
      },
      "Count how often b divides: n / b + n / b² and so on.",
    ),
    problem<[number, number]>({
      slug: "adv-num-choose",
      title: "Large Binomials",
      level: "hard",
      module: 3,
      tags: ["number theory", "counting"],
      text: "Return in how many ways you can choose `k` of `n` things, as the remainder by 1,000,003 (a prime).",
      name: "choose",
      params: [
        ["n", "int", whole(1, 20, 90000)],
        ["k", "int", whole(0, 10, 90000)],
      ],
      returns: "int",
      solve: (n, k) =>
        k > n
          ? 0
          : Number((BigInt(fact(n)) * BigInt(inv(fact(k))) * BigInt(inv(fact(n - k)))) % BigInt(M)),
      hints: [
        "n! / (k! (n - k)!)",
        "You can't divide remainders. Multiply by the inverse: a^(p - 2) for a prime p.",
        "Prepare the factorials once.",
      ],
      mistake: "Dividing remainders.",
      aim: "O(n)",
    }),
    problem<[number]>({
      slug: "adv-num-inverse",
      title: "The Inverse of a Remainder",
      level: "medium",
      module: 3,
      tags: ["number theory", "remainders"],
      text: "Return the x from 1 to 1,000,002 for which `n` · x leaves the remainder 1 when divided by 1,000,003 (a prime).",
      name: "inverse",
      params: [["n", "int", whole(1, 999, 999999)]],
      returns: "int",
      solve: inv,
      hints: [
        "Fermat: n^(p - 1) leaves the remainder 1.",
        "So n^(p - 2) is the inverse.",
        "Use fast powers.",
      ],
      mistake: "Trying every x.",
      aim: "O(log p)",
    }),
    problem<[number]>({
      slug: "adv-num-catalan",
      title: "Catalan Numbers",
      level: "medium",
      module: 3,
      tags: ["counting"],
      text: "Return the number of balanced texts with `n` pairs of round brackets, as the remainder by 1,000,003.",
      name: "catalan",
      params: [["n", "int", whole(1, 12, 90000)]],
      returns: "int",
      solve: (n) =>
        Number((BigInt(fact(2 * n)) * BigInt(inv(fact(n))) * BigInt(inv(fact(n + 1)))) % BigInt(M)),
      hints: [
        "Write down the first six.",
        "It's (2n)! / (n! (n + 1)!).",
        "Dividing means multiplying by an inverse.",
      ],
      mistake: "Dividing remainders.",
      aim: "O(n)",
    }),
    ...recs.map(([id, text, c, s, add]) =>
      problem<[number]>({
        slug: `adv-rec-${id}`,
        title: `A Recurrence at 10⁹: ${title(id.replace("-", " "))}`,
        level: "hard",
        module: 3,
        tags: ["matrix power"],
        text: `A sequence is given by ${text}. Return its value at \`n\`, as the remainder by 1,000,003 (never negative). \`n\` can be up to 10⁹, so a loop takes too long.`,
        name: "term",
        params: [["n", "int", whole(0, 25, 1000000000)]],
        returns: "int",
        solve: (n) => matrix(c, s, add, n),
        slow: (n) => {
          if (n > 100000) return matrix(c, s, add, n);
          const l = [...s];
          while (l.length <= n)
            l.push(
              mod(
                c.reduce((t, v, i) => t + v * (l[l.length - 1 - i] ?? 0), add),
                M,
              ),
            );
          return l[n] ?? 0;
        },
        hints: [
          "Write one step as a matrix that turns the last few values into the next ones.",
          "n steps are that matrix to the power of n.",
          "Squaring and halving needs 30 rounds.",
        ],
        mistake: "Letting products overflow: take the remainder after each one.",
        aim: "O(log n)",
      }),
    ),
  ];
};

/* -------------------------------------------------------------------------------------------- Points and shapes */

const shapes = (): Problem[] => {
  const pts: Gen<number[][]> = {
    say: "1 to 60 different points `[x, y]` with whole numbers from -20 to 20",
    small: (r) => {
      const s = new Map<string, number[]>();
      const k = r.int(4, 7);
      while (s.size < k) {
        const p = [r.int(-3, 3), r.int(-3, 3)];
        s.set(p.join(), p);
      }
      return [...s.values()];
    },
    big: (r) => {
      const s = new Map<string, number[]>();
      while (s.size < 60) {
        const p = [r.int(-20, 20), r.int(-20, 20)];
        s.set(p.join(), p);
      }
      return [...s.values()];
    },
    edges: [
      [[0, 0]],
      [
        [0, 0],
        [1, 1],
      ],
    ],
  };
  /** Points close together, so that they form squares and rectangles. */
  const dense: Gen<number[][]> = {
    ...pts,
    small: (r) =>
      r.shuffle(span(0, 11).map((i) => [i % 4, Math.floor(i / 4)])).slice(0, r.int(7, 10)),
    big: (r) => r.shuffle(span(0, 80).map((i) => [i % 9, Math.floor(i / 9)])).slice(0, 60),
  };
  const X = (p?: number[]) => p?.[0] ?? 0,
    Y = (p?: number[]) => p?.[1] ?? 0;
  const cross = (a: number[], b: number[], c: number[]) =>
    (X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a));
  const d2 = (a: number[], b: number[]) => (X(a) - X(b)) ** 2 + (Y(a) - Y(b)) ** 2;
  const pairs = (l: number[][]) => l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b] as const));
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[][]) => JsonValue,
    hint: string,
    returns: "int" | "int[][]" = "int",
    gen = pts,
  ) =>
    problem<[number[][]]>({
      slug: `adv-geo-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["geometry"],
      text,
      name: "solve",
      params: [["points", "int[][]", gen]],
      returns,
      ...(returns === "int[][]" ? { any: "order" as const } : {}),
      solve: run,
      hints: [
        "Stay with whole numbers: compare squares of distances, and products in place of slopes.",
        hint,
        "Test points that lie on one line.",
      ],
      mistake: "Comparing slopes as decimal numbers, or dividing by zero for upright lines.",
      aim: "O(n²) or better",
    });
  const hull = (l: number[][]) => {
    const s = [...l].sort((a, b) => X(a) - X(b) || Y(a) - Y(b));
    if (s.length < 3) return s;
    const half = (q: number[][]) => {
      const h: number[][] = [];
      for (const p of q) {
        while (h.length > 1 && cross(h[h.length - 2] ?? [], h[h.length - 1] ?? [], p) <= 0) h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    };
    return [...half(s), ...half([...s].reverse())];
  };
  const area2 = (h: number[][]) =>
    Math.abs(
      sum(
        h.map((p, i) => {
          const q = h[(i + 1) % h.length];
          return X(p) * Y(q) - X(q) * Y(p);
        }),
      ),
    );
  const rect: Gen<number[][]> = {
    say: "1 to 60 rectangles `[left, bottom, right, top]` with left < right and bottom < top, numbers from 0 to 30",
    small: (r) =>
      r.many(r.int(2, 4), () => {
        const a = r.int(0, 7),
          b = r.int(0, 7);
        return [a, b, a + r.int(1, 5), b + r.int(1, 5)];
      }),
    big: (r) =>
      r.many(60, () => {
        const a = r.int(0, 24),
          b = r.int(0, 24);
        return [a, b, a + r.int(1, 6), b + r.int(1, 6)];
      }),
    edges: [[[0, 0, 1, 1]]],
  };
  const cover = (l: number[][], k: number) => {
    let n = 0;
    for (let x = 0; x < 31; x += 1)
      for (let y = 0; y < 31; y += 1)
        if (
          l.filter(([a = 0, b = 0, c = 0, d = 0]) => a <= x && x < c && b <= y && y < d).length >= k
        )
          n += 1;
    return n;
  };
  return [
    one(
      "closest",
      "The Closest Two Points",
      "medium",
      "Return the **square** of the smallest distance between two points, or 0 if there's only one.",
      (l) => (l.length < 2 ? 0 : Math.min(...pairs(l).map(([a, b]) => d2(a, b)))),
      "All pairs first. Faster: sort by x, halve, and look at a narrow strip in the middle.",
    ),
    one(
      "farthest",
      "The Farthest Two Points",
      "medium",
      "Return the **square** of the largest distance between two points, or 0 if there's only one.",
      (l) => Math.max(0, ...pairs(l).map(([a, b]) => d2(a, b))),
      "Both lie on the outer hull.",
    ),
    one(
      "streets",
      "The Farthest Along the Streets",
      "medium",
      "The distance along the streets is |x₁ - x₂| + |y₁ - y₂|. Return the largest one between two points, or 0.",
      (l) => {
        const s = l.map((p) => X(p) + Y(p)),
          d = l.map((p) => X(p) - Y(p));
        return Math.max(Math.max(...s) - Math.min(...s), Math.max(...d) - Math.min(...d));
      },
      "Look at x + y and x - y: only the largest and the smallest of each matter.",
    ),
    one(
      "streets-sum",
      "All Street Distances Together",
      "medium",
      "The distance along the streets is |x₁ - x₂| + |y₁ - y₂|. Return the sum over all pairs of points.",
      (l) => sum(pairs(l).map(([a, b]) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b)))),
      "x and y are two separate questions. Sort each and use running sums.",
    ),
    one(
      "line",
      "The Most Points on a Line",
      "hard",
      "Return the largest number of points that lie on one straight line.",
      (l) =>
        l.length < 3
          ? l.length
          : Math.max(...pairs(l).map(([a, b]) => l.filter((p) => cross(a, b, p) === 0).length)),
      "From each point, group the others by direction, written as a reduced pair of numbers.",
    ),
    one(
      "triangles",
      "Real Triangles",
      "medium",
      "Return how many triples of points aren't on one line.",
      (l) => {
        let n = 0;
        l.forEach((a, i) =>
          l.slice(i + 1).forEach((b, j) =>
            l.slice(i + j + 2).forEach((c) => {
              if (cross(a, b, c)) n += 1;
            }),
          ),
        );
        return n;
      },
      "The cross product of two sides is 0 exactly when the three lie on a line.",
    ),
    one(
      "largest-triangle",
      "The Largest Triangle",
      "medium",
      "Return **twice** the area of the largest triangle with corners in `points`, or 0.",
      (l) => {
        let n = 0;
        l.forEach((a, i) =>
          l.slice(i + 1).forEach((b, j) =>
            l.slice(i + j + 2).forEach((c) => {
              n = Math.max(n, Math.abs(cross(a, b, c)));
            }),
          ),
        );
        return n;
      },
      "Twice the area is the cross product without its sign.",
    ),
    one(
      "right-angles",
      "Right Angles",
      "medium",
      "Return how many triples of points form a triangle with a right angle.",
      (l) => {
        let n = 0;
        l.forEach((a, i) =>
          l.slice(i + 1).forEach((b, j) =>
            l.slice(i + j + 2).forEach((c) => {
              const s = [d2(a, b), d2(b, c), d2(a, c)].sort(up);
              if ((s[0] ?? 0) + (s[1] ?? 0) === s[2]) n += 1;
            }),
          ),
        );
        return n;
      },
      "Pythagoras with squared lengths, sorted.",
    ),
    one(
      "rectangles",
      "Upright Rectangles",
      "medium",
      "Return how many rectangles with sides along the axes have all four corners in `points`.",
      (l) => {
        const k = new Set(l.map((p) => p.join()));
        return (
          pairs(l).filter(
            ([a, b]) =>
              X(a) !== X(b) &&
              Y(a) !== Y(b) &&
              k.has(`${X(a)},${Y(b)}`) &&
              k.has(`${X(b)},${Y(a)}`),
          ).length / 2
        );
      },
      "Take two points as opposite corners and look the other two up in a set.",
      "int",
      dense,
    ),
    one(
      "squares",
      "Upright Squares",
      "medium",
      "Return how many squares with sides along the axes have all four corners in `points`.",
      (l) => {
        const k = new Set(l.map((p) => p.join()));
        return (
          pairs(l).filter(
            ([a, b]) =>
              Math.abs(X(a) - X(b)) === Math.abs(Y(a) - Y(b)) &&
              X(a) !== X(b) &&
              k.has(`${X(a)},${Y(b)}`) &&
              k.has(`${X(b)},${Y(a)}`),
          ).length / 2
        );
      },
      "Take two points as opposite corners and look the other two up in a set.",
      "int",
      dense,
    ),
    one(
      "equal-pairs",
      "Equally Far",
      "medium",
      "Return how many triples (a, b, c) of different points there are in which b and c are equally far from a. (a, b, c) and (a, c, b) count as two.",
      (l) =>
        sum(
          l.map((a, i) => {
            const m = new Map<number, number>();
            l.forEach((b, j) => {
              if (i !== j) m.set(d2(a, b), (m.get(d2(a, b)) ?? 0) + 1);
            });
            return sum([...m.values()].map((v) => v * (v - 1)));
          }),
        ),
      "For each a, count the distances. v equal ones give v(v - 1).",
    ),
    one(
      "hull",
      "The Outer Fence",
      "hard",
      "Return the corners of the smallest fence around all points, in any order. Points on a straight piece of the fence aren't corners.",
      hull,
      "Sort by x, then build the lower and the upper half: while the last two and the new one don't turn left, the middle one goes.",
      "int[][]",
    ),
    one(
      "hull-area",
      "Inside the Fence",
      "hard",
      "Return **twice** the area inside the smallest fence around all points.",
      (l) => area2(hull(l)),
      "The corners first, then the shoelace formula.",
    ),
    one(
      "hull-size",
      "How Many Fence Posts?",
      "hard",
      "Return how many corners the smallest fence around all points has. Points on a straight piece of the fence aren't corners.",
      (l) => hull(l).length,
      "Sort by x, then build the lower and the upper half.",
    ),
    one(
      "box",
      "The Smallest Box",
      "easy",
      "Return the area of the smallest rectangle with sides along the axes that holds all points.",
      (l) =>
        (Math.max(...l.map(X)) - Math.min(...l.map(X))) *
        (Math.max(...l.map(Y)) - Math.min(...l.map(Y))),
      "Only four numbers matter.",
    ),
    one(
      "alone",
      "Visible From the Middle",
      "medium",
      "You stand at (0, 0). A point hides all points right behind it in the same direction. Return in how many directions you see a point. The point (0, 0) itself doesn't count.",
      (l) =>
        new Set(
          l
            .filter((p) => X(p) || Y(p))
            .map((p) => {
              const g = gcd(X(p), Y(p));
              return `${X(p) / g},${Y(p) / g}`;
            }),
        ).size,
      "Divide both numbers by their largest common divisor, but keep the signs.",
    ),
    one(
      "cover",
      "The Area of Many Rectangles",
      "hard",
      "Return the area that's covered by at least one rectangle.",
      (l) => cover(l, 1),
      "Sweep from left to right: which heights are covered right now?",
      "int",
      rect,
    ),
    one(
      "cover-twice",
      "Covered Twice",
      "hard",
      "Return the area that's covered by at least two rectangles.",
      (l) => cover(l, 2),
      "Sweep from left to right and count how often each height is covered.",
      "int",
      rect,
    ),
    one(
      "overlap",
      "Overlapping Rectangles",
      "medium",
      "Return how many pairs of rectangles overlap in an area greater than 0.",
      (l) =>
        pairs(l).filter(
          ([a, b]) =>
            Math.max(X(a), X(b)) < Math.min(a[2] ?? 0, b[2] ?? 0) &&
            Math.max(Y(a), Y(b)) < Math.min(a[3] ?? 0, b[3] ?? 0),
        ).length,
      "Two overlap when they do on both axes.",
      "int",
      rect,
    ),
    one(
      "largest-overlap",
      "The Largest Overlap of Two",
      "medium",
      "Return the largest area that two of the rectangles share, or 0.",
      (l) =>
        Math.max(
          0,
          ...pairs(l).map(
            ([a, b]) =>
              Math.max(0, Math.min(a[2] ?? 0, b[2] ?? 0) - Math.max(X(a), X(b))) *
              Math.max(0, Math.min(a[3] ?? 0, b[3] ?? 0) - Math.max(Y(a), Y(b))),
          ),
        ),
      "The shared part is a rectangle too: larger lefts, smaller rights.",
      "int",
      rect,
    ),
    problem<[number[][]]>({
      slug: "adv-geo-polygon",
      title: "The Area of a Polygon",
      level: "medium",
      module: 3,
      tags: ["geometry"],
      text: "`corners` are the corners of a polygon in order; its sides don't cross. Return **twice** its area.",
      name: "twice_the_area",
      params: [
        [
          "corners",
          "int[][]",
          {
            say: "3 to 60 corners `[x, y]`",
            small: (r) => {
              const h = hull(pts.small(r));
              return h.length > 2
                ? h
                : [
                    [0, 0],
                    [3, 0],
                    [0, 4],
                  ];
            },
            big: (r) => hull(pts.big(r)),
            edges: [
              [
                [0, 0],
                [1, 0],
                [0, 1],
              ],
              [
                [0, 0],
                [4, 0],
                [4, 4],
                [2, 1],
                [0, 4],
              ],
            ],
          },
        ],
      ],
      returns: "int",
      solve: area2,
      hints: [
        "The shoelace formula: x₁y₂ - x₂y₁ for each side.",
        "Add them all, the side from the last to the first corner too.",
        "Drop the sign at the end.",
      ],
      mistake: "Forgetting the last side.",
      aim: "O(n)",
    }),
    problem<[number[][], number[]]>({
      slug: "adv-geo-inside",
      title: "Inside the Polygon?",
      level: "hard",
      module: 3,
      tags: ["geometry"],
      text: "`corners` are the corners of a polygon that bulges nowhere inwards, in order against the clock. Return 1 if `point` is inside, 0 if it's on a side, and -1 if it's outside.",
      name: "where",
      params: [
        [
          "corners",
          "int[][]",
          {
            say: "3 to 60 corners",
            small: (r) => {
              const h = hull(pts.small(r));
              return h.length > 2
                ? h
                : [
                    [0, 0],
                    [3, 0],
                    [0, 4],
                  ];
            },
            big: (r) => hull(pts.big(r)),
            edges: [
              [
                [0, 0],
                [2, 0],
                [0, 2],
              ],
            ],
          },
        ],
        [
          "point",
          "int[]",
          made("one point `[x, y]`", (r) => [r.int(-3, 3), r.int(-3, 3)], [
            [1, 1],
            [0, 0],
          ]),
        ],
      ],
      returns: "int",
      solve: (h, p) => {
        const s = h.map((a, i) => cross(a, h[(i + 1) % h.length] ?? [], p));
        return s.some((v) => v < 0) ? -1 : s.some((v) => v === 0) ? 0 : 1;
      },
      hints: [
        "Walk along the sides. On which hand is the point?",
        "The cross product says it: greater than 0 is left.",
        "Always left: inside. Once right: outside. Otherwise a 0 means on a side.",
      ],
      mistake: "Calling a 0 “on the side” although another side says outside.",
      aim: "O(n)",
    }),
  ];
};

/* ----------------------------------------------------------------------------------------- Build it yourself */

const designs = (): Problem[] => {
  type Cmd = (
    r: { int: (a: number, b: number) => number; pick: <X>(l: readonly X[]) => X },
    i: number,
  ) => string;
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: string[][]) => number[],
    hint: string,
    make: Cmd,
    first: string[],
  ) =>
    problem<[string[]]>({
      slug: `adv-make-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["design"],
      text: [text, "Return the answers of all commands that give something, in order."],
      name: "run",
      params: [
        [
          "commands",
          "string[]",
          {
            say: "1 to 300 commands",
            small: (r) => [...first, ...r.many(r.int(5, 8), (i) => make(r, i))],
            big: (r) => [...first, ...r.many(290, (i) => make(r, i))],
            edges: [first],
          },
        ],
      ],
      returns: "int[]",
      solve: (l) => run(l.map((c) => c.split(" "))),
      hints: [
        "Which two structures together make every command quick?",
        hint,
        "Write down after each command what each structure holds.",
      ],
      mistake: "Updating one structure and forgetting the other.",
      aim: "O(1) or O(log n) for each command",
    });
  const num = (x?: string) => Number(x ?? 0);
  const cache =
    (
      cap: number,
      drop: (m: { k: string; v: number; used: number; hits: number; put: number }[]) => number,
    ) =>
    (l: string[][]) => {
      const m: { k: string; v: number; used: number; hits: number; put: number }[] = [];
      let t = 0;
      return l.flatMap(([o, k = "", v]) => {
        t += 1;
        const e = m.find((x) => x.k === k);
        if (o === "get") {
          if (!e) return [-1];
          e.used = t;
          e.hits += 1;
          return [e.v];
        }
        if (e) {
          e.v = num(v);
          e.used = t;
          e.hits += 1;
          return [];
        }
        if (m.length === cap) m.splice(drop(m), 1);
        m.push({ k, v: num(v), used: t, hits: 1, put: t });
        return [];
      });
    };
  const least = <X>(m: X[], f: (x: X) => number[]) => {
    let b = 0;
    m.forEach((x, i) => {
      const p = f(x),
        q = f(m[b] as X);
      for (let j = 0; j < p.length; j += 1)
        if (p[j] !== q[j]) {
          if ((p[j] ?? 0) < (q[j] ?? 0)) b = i;
          break;
        }
    });
    return b;
  };
  const kv: Cmd = (r) =>
    r.int(0, 1) ? `put ${r.int(1, 5)} ${r.int(1, 99)}` : `get ${r.int(1, 5)}`;
  return [
    mk(
      "lru",
      "Forget What Wasn't Used",
      "medium",
      "A memory has room for 3 keys. `put k v` stores v under k, `get k` gives the value or -1. Both count as using the key. When a fourth key comes, the one not used for the longest time goes.",
      cache(3, (m) => least(m, (x) => [x.used])),
      "A map to find a key, and a linked list in both directions for the order of use.",
      kv,
      ["put 1 10", "put 2 20", "get 1"],
    ),
    mk(
      "lfu",
      "Forget What's Used Least",
      "hard",
      "A memory has room for 3 keys. `put k v` stores v under k, `get k` gives the value or -1; each of them counts as one use of the key, and a new key begins with 1. When a fourth key comes, the one used the fewest times goes; of several, the one not used for the longest time.",
      cache(3, (m) => least(m, (x) => [x.hits, x.used])),
      "For each number of uses, a list of keys in the order of use.",
      kv,
      ["put 1 10", "put 2 20", "get 1"],
    ),
    mk(
      "fifo",
      "Forget the Oldest",
      "easy",
      "A memory has room for 3 keys. `put k v` stores v under k (an old key keeps its place), `get k` gives the value or -1. When a fourth key comes, the one that came in first goes.",
      cache(3, (m) => least(m, (x) => [x.put])),
      "A map and a queue of keys.",
      kv,
      ["put 1 10", "put 2 20", "get 1"],
    ),
    mk(
      "mru",
      "Forget What Was Used Last",
      "medium",
      "A memory has room for 3 keys. `put k v` stores v under k, `get k` gives the value or -1. Both count as using the key. When a fourth key comes, the one used **most recently** goes.",
      cache(3, (m) => least(m, (x) => [-x.used])),
      "A map and the order of use.",
      kv,
      ["put 1 10", "put 2 20", "get 1"],
    ),
    mk(
      "ranks",
      "A Set That Knows Its Order",
      "medium",
      "A set knows `add x`, `remove x` (nothing happens if x isn't there), `less x` (how many numbers are less than x) and `kth k` (the k-th smallest, or -1).",
      (l) => {
        const s = new Set<number>();
        return l.flatMap(([o, x]) => {
          if (o === "add") s.add(num(x));
          else if (o === "remove") s.delete(num(x));
          else
            return [
              o === "less"
                ? [...s].filter((v) => v < num(x)).length
                : ([...s].sort(up)[num(x) - 1] ?? -1),
            ];
          return [];
        });
      },
      "A sorted list with binary search, or a tree that keeps the size of each side.",
      (r) => `${r.pick(["add", "add", "remove", "less", "kth"])} ${r.int(1, 12)}`,
      ["add 5", "add 9", "less 7"],
    ),
    mk(
      "counts",
      "Count Up, Count Down",
      "hard",
      "`inc k` raises the count of key k by 1, `dec k` lowers it (at 0 the key is gone; nothing happens if it isn't there). `max` gives the largest count, `min` the smallest, both 0 if there are no keys.",
      (l) => {
        const m = new Map<string, number>();
        return l.flatMap(([o, k = ""]) => {
          if (o === "inc") m.set(k, (m.get(k) ?? 0) + 1);
          else if (o === "dec") {
            const v = (m.get(k) ?? 0) - 1;
            if (v > 0) m.set(k, v);
            else m.delete(k);
          } else
            return [m.size ? (o === "max" ? Math.max(...m.values()) : Math.min(...m.values())) : 0];
          return [];
        });
      },
      "Buckets of keys with the same count, chained in order.",
      (r) =>
        r.int(0, 3)
          ? `${r.pick(["inc", "inc", "dec"])} ${r.pick([..."abc"])}`
          : r.pick(["max", "min"]),
      ["inc a", "inc b", "inc a"],
    ),
    mk(
      "versions",
      "Values Over Time",
      "medium",
      "`set k v t` stores v under k at time t; times only grow. `get k t` gives the value k had at time t: the last one stored at t or before, or -1.",
      (l) => {
        const m = new Map<string, [number, number][]>();
        return l.flatMap(([o, k = "", a, b]) => {
          if (o === "set") {
            m.set(k, [...(m.get(k) ?? []), [num(b), num(a)]]);
            return [];
          }
          return [(m.get(k) ?? []).filter(([t]) => t <= num(a)).at(-1)?.[1] ?? -1];
        });
      },
      "A list of (time, value) for each key, and a binary search in it.",
      (r, i) =>
        r.int(0, 1)
          ? `set ${r.pick([..."ab"])} ${r.int(1, 99)} ${6 + 2 * i}`
          : `get ${r.pick([..."ab"])} ${r.int(1, 24)}`,
      ["set a 10 1", "set a 20 4", "get a 3"],
    ),
    mk(
      "intervals",
      "Book a Room",
      "medium",
      "`book a b` asks for the room from a to b, b not included. If it's free, it's booked and the answer is 1, otherwise 0. `free t` gives 1 if the room is free at time t, otherwise 0.",
      (l) => {
        const m: [number, number][] = [];
        return l.map(([o, a, b]) => {
          if (o === "free") return m.some(([x, y]) => x <= num(a) && num(a) < y) ? 0 : 1;
          if (m.some(([x, y]) => x < num(b) && num(a) < y)) return 0;
          m.push([num(a), num(b)]);
          return 1;
        });
      },
      "Keep the bookings sorted by start: only the two neighbours can be in the way.",
      (r) => {
        const a = r.int(0, 20);
        return r.int(0, 3) ? `book ${a} ${a + r.int(1, 5)}` : `free ${a}`;
      },
      ["book 3 6", "free 4"],
    ),
    mk(
      "hits",
      "Hits in the Last Minute",
      "medium",
      "`hit t` notes a visit at second t; times never fall. `count t` gives how many visits there were in the 60 seconds up to t: from t - 59 to t.",
      (l) => {
        const h: number[] = [];
        return l.flatMap(([o, t]) => {
          if (o === "hit") {
            h.push(num(t));
            return [];
          }
          return [h.filter((x) => x <= num(t) && x > num(t) - 60).length];
        });
      },
      "A queue of times, or 60 buckets that are used again and again.",
      (r, i) => `${r.pick(["hit", "hit", "count"])} ${12 * i + r.int(2, 13)}`,
      ["hit 1"],
    ),
    mk(
      "random",
      "Remove Without a Gap",
      "medium",
      "A list knows `add x` (at the end), `remove i` (the last number moves to place i and the list gets one shorter; nothing happens if i is too large), `get i` (the number at place i, or -1) and `size`.",
      (l) => {
        const s: number[] = [];
        return l.flatMap(([o, x]) => {
          const i = num(x);
          if (o === "add") s.push(i);
          else if (o === "remove") {
            if (i < s.length) {
              const v = s.pop() ?? 0;
              if (i < s.length) s[i] = v;
            }
          } else return [o === "get" ? (s[i] ?? -1) : s.length];
          return [];
        });
      },
      "Swapping with the last one makes removing a single step.",
      (r) => {
        const o = r.pick(["add", "add", "remove", "get", "size"]);
        return o === "size" ? o : `${o} ${o === "add" ? r.int(1, 99) : r.int(0, 4)}`;
      },
      ["add 7", "add 8", "add 9"],
    ),
    mk(
      "range-module",
      "Covered or Not?",
      "hard",
      "`cover a b` marks all whole numbers from a to b - 1, `clear a b` removes the marks there, `ask a b` gives 1 if all numbers from a to b - 1 are marked, otherwise 0.",
      (l) => {
        const s = new Set<number>();
        return l.flatMap(([o, a, b]) => {
          const r = span(num(a), num(b) - 1);
          if (o === "ask") return [r.every((v) => s.has(v)) ? 1 : 0];
          r.forEach((v) => (o === "cover" ? s.add(v) : s.delete(v)));
          return [];
        });
      },
      "Keep separate stretches in sorted order, and join or cut them.",
      (r) => {
        const a = r.int(0, 15);
        return `${r.pick(["cover", "cover", "clear", "ask", "ask"])} ${a} ${a + r.int(1, 6)}`;
      },
      ["cover 2 9", "ask 3 5"],
    ),
    mk(
      "points",
      "The Best Price So Far",
      "medium",
      "`price t v` says that the price at time t was v; a later word about the same t corrects it. `last` gives the price at the latest time, `max` and `min` the largest and the smallest price that count now. At least one price comes first.",
      (l) => {
        const m = new Map<number, number>();
        return l.flatMap(([o, t, v]) => {
          if (o === "price") {
            m.set(num(t), num(v));
            return [];
          }
          return [
            o === "last"
              ? (m.get(Math.max(...m.keys())) ?? 0)
              : o === "max"
                ? Math.max(...m.values())
                : Math.min(...m.values()),
          ];
        });
      },
      "A map from time to price and two heaps; entries that were corrected are thrown away when they come to the top.",
      (r) =>
        r.int(0, 1) ? `price ${r.int(1, 6)} ${r.int(1, 50)}` : r.pick(["last", "max", "min"]),
      ["price 1 10", "price 2 5"],
    ),
    mk(
      "undo-tree",
      "Go Back to an Earlier State",
      "hard",
      "A counter begins at 0, and that's version 0. `add v x` takes version v, adds x, and makes that the next new version. `value v` gives the counter in version v, `count` the number of versions.",
      (l) => {
        const s = [0];
        return l.flatMap(([o, v, x]) => {
          if (o === "add") {
            s.push((s[num(v) % s.length] ?? 0) + num(x));
            return [];
          }
          return [o === "count" ? s.length : (s[num(v) % s.length] ?? 0)];
        });
      },
      "A version never changes, so keep a list of values.",
      (r) => {
        const o = r.pick(["add", "value", "count"]);
        return o === "add"
          ? `add ${r.int(0, 2)} ${r.int(1, 20)}`
          : o === "value"
            ? `value ${r.int(0, 2)}`
            : o;
      },
      ["add 0 5", "add 1 7"],
    ),
  ].map((p): Problem =>
    p.slug === "adv-make-undo-tree"
      ? {
          ...p,
          text: [
            ...p.text
              .slice(0, 1)
              .map(
                (t) =>
                  `${t} A version number that doesn't exist yet counts as its remainder by the number of versions.`,
              ),
            ...p.text.slice(1),
          ],
        }
      : (p as Problem),
  );
};

export const ADVANCED: Family[] = [
  family("dsa_advanced", "Trees of letters", tries),
  family("dsa_advanced", "Union-find", joining),
  family("dsa_advanced", "Ranges that change", live),
  family("dsa_advanced", "Sorted lists that grow", growing),
  family("dsa_advanced", "Build it yourself", designs),
  family("dsa_advanced", "Texts with a table", tables),
  family("dsa_advanced", "Numbers and primes", numbers),
  family("dsa_advanced", "Points and shapes", shapes),
];
