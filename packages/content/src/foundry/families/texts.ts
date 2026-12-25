import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  problem,
  ruled,
  ruleOf,
  sum,
  title,
  word,
  whole,
  type Family,
  type Problem,
} from "../kit.js";

/** Windows on texts and lists, where one kind of character or number decides. */

const vowel = (c: string) => "aeiou".includes(c.toLowerCase());
const KINDS: { id: string; name: string; text: string; ok: (c: string) => boolean; abc: string }[] =
  [
    { id: "vowel", name: "Vowels", text: "a vowel (a, e, i, o or u)", ok: vowel, abc: "aeibcd" },
    {
      id: "consonant",
      name: "Consonants",
      text: "a letter that isn't a vowel",
      ok: (c) => /[a-z]/i.test(c) && !vowel(c),
      abc: "aeibcd1",
    },
    { id: "digit", name: "Digits", text: "a digit", ok: (c) => /\d/.test(c), abc: "ab12c3" },
    {
      id: "capital",
      name: "Capital Letters",
      text: "a capital letter",
      ok: (c) => /[A-Z]/.test(c),
      abc: "abCDeF",
    },
    {
      id: "odd-digit",
      name: "Odd Digits",
      text: "an odd digit: 1, 3, 5, 7 or 9",
      ok: (c) => /[13579]/.test(c),
      abc: "123456",
    },
    {
      id: "letter-a",
      name: "Letter A",
      text: "the letter a, small or capital",
      ok: (c) => c.toLowerCase() === "a",
      abc: "aAbcab",
    },
    {
      id: "hard",
      name: "Rare Letters",
      text: "one of the letters j, q, x and z",
      ok: (c) => "jqxz".includes(c),
      abc: "aqxzbc",
    },
    {
      id: "even-digit",
      name: "Even Digits",
      text: "an even digit: 0, 2, 4, 6 or 8",
      ok: (c) => /[02468]/.test(c),
      abc: "0123456",
    },
    {
      id: "small",
      name: "Small Letters",
      text: "a small letter (a to z)",
      ok: (c) => /[a-z]/.test(c),
      abc: "abcABC12",
    },
    {
      id: "late",
      name: "Late Letters",
      text: "one of the letters n to z",
      ok: (c) => c >= "n" && c <= "z",
      abc: "abcxyz",
    },
  ];
const all = (s: string) =>
  [...s].flatMap((_, i) => Array.from({ length: s.length - i }, (_, d) => s.slice(i, i + d + 1)));
type Ask = {
  id: string;
  name: (n: string) => string;
  text: string;
  level: Difficulty;
  returns: "int" | "string" | "bool";
  run: (s: string, k: number, c: (t: string) => number) => JsonValue;
  hint: string;
  k?: [number, number];
  module: 2 | 3;
  tag: string;
};
const len = (l: string[]) => Math.max(0, ...l.map((x) => x.length));
const ASKS: Ask[] = [
  {
    id: "most-longest",
    name: (n) => `Longest Stretch With at Most K ${n}`,
    text: "Return the length of the longest stretch with at most `k` special characters.",
    level: "medium",
    returns: "int",
    run: (s, k, c) => len(all(s).filter((x) => c(x) <= k)),
    hint: "A window: when there are too many, the left end moves until one has left.",
    k: [0, 3],
    module: 2,
    tag: "sliding window",
  },
  {
    id: "others-longest",
    name: (n) => `Longest Row of ${n} After K Changes`,
    text: "You may turn up to `k` other characters into special ones. Return the length of the longest stretch of special characters you can get.",
    level: "medium",
    returns: "int",
    run: (s, k, c) => len(all(s).filter((x) => x.length - c(x) <= k)),
    hint: "It's the longest window with at most k characters that aren't special.",
    k: [1, 3],
    module: 2,
    tag: "sliding window",
  },
  {
    id: "exact-count",
    name: (n) => `Stretches With Exactly K ${n}`,
    text: "Return how many stretches have exactly `k` special characters.",
    level: "medium",
    returns: "int",
    run: (s, k, c) => all(s).filter((x) => c(x) === k).length,
    hint: "Running counts in a map: how often was it k fewer?",
    k: [1, 3],
    module: 3,
    tag: "prefix sums",
  },
  {
    id: "least-shortest",
    name: (n) => `Shortest Stretch With K ${n}`,
    text: "Return the length of the shortest stretch with at least `k` special characters, or 0 if there is none.",
    level: "medium",
    returns: "int",
    run: (s, k, c) => {
      const l = all(s)
        .filter((x) => c(x) >= k)
        .map((x) => x.length);
      return l.length ? Math.min(...l) : 0;
    },
    hint: "It goes from one special character to the k-th from there.",
    k: [1, 3],
    module: 2,
    tag: "sliding window",
  },
  {
    id: "fixed",
    name: (n) => `Most ${n} in K Characters`,
    text: "Return the largest number of special characters in a stretch of exactly `k` characters, or in the whole text if it's shorter.",
    level: "easy",
    returns: "int",
    run: (s, k, c) =>
      Math.max(
        ...all(s)
          .filter((x) => x.length === Math.min(k, s.length))
          .map(c),
      ),
    hint: "One character comes in, one goes out.",
    k: [2, 5],
    module: 2,
    tag: "sliding window",
  },
  {
    id: "balance",
    name: (n) => `As Many ${n} as Others`,
    text: "Return the length of the longest stretch with as many special characters as others, or 0.",
    level: "medium",
    returns: "int",
    run: (s, _, c) => len(all(s).filter((x) => 2 * c(x) === x.length)),
    hint: "Count +1 and -1. The same running sum twice means balance in between.",
    module: 3,
    tag: "prefix sums",
  },
  {
    id: "even",
    name: (n) => `Longest Stretch With an Even Number of ${n}`,
    text: "Return the length of the longest stretch with an even number of special characters (none at all is even).",
    level: "medium",
    returns: "int",
    run: (s, _, c) => len(all(s).filter((x) => c(x) % 2 === 0)),
    hint: "Remember where the running count was first even and first odd.",
    module: 3,
    tag: "prefix sums",
  },
  {
    id: "cut",
    name: (n) => `Cut So That Both Sides Have Equal ${n}`,
    text: "Return how many places there are to cut the text into two parts, neither empty, with equally many special characters.",
    level: "easy",
    returns: "int",
    run: (s, _, c) => [...s].filter((_x, i) => i > 0 && c(s.slice(0, i)) === c(s.slice(i))).length,
    hint: "Count all first. Then move the cut and keep the count on the left.",
    module: 2,
    tag: "one pass",
  },
  {
    id: "swaps",
    name: (n) => `Bring the ${n} Together`,
    text: "In one step you may swap any two characters. Return the fewest steps after which all special characters stand side by side.",
    level: "medium",
    returns: "int",
    run: (s, _, c) => {
      const k = c(s);
      return k
        ? k -
            Math.max(
              ...all(s)
                .filter((x) => x.length === k)
                .map(c),
            )
        : 0;
    },
    hint: "A window as long as there are special characters: how many others are in the best one?",
    module: 2,
    tag: "sliding window",
  },
  {
    id: "gap",
    name: (n) => `Widest Gap Between ${n}`,
    text: "Return the largest distance between the places of two special characters that follow each other, or 0 with fewer than two.",
    level: "easy",
    returns: "int",
    run: (s, _, c) => {
      const at = [...s].flatMap((x, i) => (c(x) ? [i] : []));
      return Math.max(0, ...at.slice(1).map((v, i) => v - (at[i] ?? 0)));
    },
    hint: "Remember where the last one stood.",
    module: 2,
    tag: "one pass",
  },
  {
    id: "squeeze",
    name: (n) => `Never Two ${n} in a Row`,
    text: "Wherever several special characters stand side by side, keep only the first of them. Return the text.",
    level: "easy",
    returns: "string",
    run: (s, _, c) => [...s].filter((x, i) => !(c(x) && i && c(s[i - 1] ?? ""))).join(""),
    hint: "Keep a special character only if the one before it isn't special.",
    module: 2,
    tag: "one pass",
  },
  {
    id: "every",
    name: (n) => `No K Characters Without ${n}`,
    text: "Return true if every stretch of exactly `k` characters holds at least one special one. If the text is shorter than `k`, that's true.",
    level: "easy",
    returns: "bool",
    run: (s, k, c) =>
      all(s)
        .filter((x) => x.length === k)
        .every((x) => c(x) > 0),
    hint: "How long is the longest row without one?",
    k: [2, 4],
    module: 2,
    tag: "one pass",
  },
  {
    id: "majority",
    name: (n) => `Stretches Ruled by ${n}`,
    text: "Return how many stretches have more special characters than others.",
    level: "hard",
    returns: "int",
    run: (s, _, c) => all(s).filter((x) => 2 * c(x) > x.length).length,
    hint: "Count +1 and -1. How many earlier running sums are smaller than this one?",
    module: 3,
    tag: "prefix sums",
  },
  {
    id: "ends",
    name: (n) => `Take From the Ends Until No ${n} Are Left`,
    text: "In one step you may take away the first or the last character. Return the fewest steps after which no special character is left.",
    level: "medium",
    returns: "int",
    run: (s, _, c) => s.length - len(all(s).filter((x) => c(x) === 0)),
    hint: "What stays is one stretch without special characters. Which one is longest?",
    module: 2,
    tag: "one pass",
  },
  {
    id: "exactly",
    name: (n) => `Longest Stretch With Exactly K ${n}`,
    text: "Return the length of the longest stretch with exactly `k` special characters, or 0 if there is none.",
    level: "medium",
    returns: "int",
    run: (s, k, c) => len(all(s).filter((x) => c(x) === k)),
    hint: "It reaches from right behind one special character to right before another.",
    k: [1, 3],
    module: 2,
    tag: "sliding window",
  },
  {
    id: "close",
    name: (n) => `Pairs of ${n} Within K Steps`,
    text: "Return how many pairs of special characters stand at most `k` places apart.",
    level: "medium",
    returns: "int",
    run: (s, k, c) => {
      const at = [...s].flatMap((x, i) => (c(x) ? [i] : []));
      return sum(at.map((v, i) => at.slice(i + 1).filter((w) => w - v <= k).length));
    },
    hint: "Keep the places of the last k steps and count how many are in there.",
    k: [1, 4],
    module: 2,
    tag: "sliding window",
  },
  {
    id: "between",
    name: (n) => `Stretches That Begin and End With ${n}`,
    text: "Return how many stretches begin and end with a special character. A single one counts.",
    level: "easy",
    returns: "int",
    run: (s, _, c) => all(s).filter((x) => c(x.charAt(0)) && c(x.slice(-1))).length,
    hint: "Each special character closes one stretch for every special one up to it.",
    module: 3,
    tag: "counting",
  },
  {
    id: "after",
    name: (n) => `Behind the Last of the ${n}`,
    text: "Return the part of the text behind its last special character, or the whole text if there is none.",
    level: "easy",
    returns: "string",
    run: (s, _, c) => s.slice([...s].reduce((a, x, i) => (c(x) ? i + 1 : a), 0)),
    hint: "Walk from the back until you meet one.",
    module: 2,
    tag: "one pass",
  },
  {
    id: "mirror",
    name: (n) => `Turn Round Only the ${n}`,
    text: "Reverse the order of the special characters. All others stay where they are. Return the text.",
    level: "easy",
    returns: "string",
    run: (s, _, c) => {
      const l = [...s].filter((x) => c(x) > 0);
      return [...s].map((x) => (c(x) ? (l.pop() ?? "") : x)).join("");
    },
    hint: "One pointer at each end; both skip what isn't special.",
    module: 2,
    tag: "two pointers",
  },
  {
    id: "sum",
    name: (n) => `Counting ${n} Everywhere`,
    text: "For every stretch count its special characters. Return the sum of all these counts.",
    level: "medium",
    returns: "int",
    run: (s, _, c) => sum(all(s).map(c)),
    hint: "In how many stretches does the character at index i stand? (i + 1) × (n - i).",
    module: 3,
    tag: "counting",
  },
];
const windows = (): Problem[] =>
  KINDS.flatMap((kind) =>
    ASKS.map((ask) => {
      const s = word(kind.abc, { small: [7, 11], most: 90, say: "letters and digits" });
      const c = (t: string) => [...t].filter(kind.ok).length;
      const base = {
        slug: `str-kind-${kind.id}-${ask.id}`,
        title: ask.name(kind.name),
        level: ask.level,
        module: ask.module,
        tags: ["strings", ask.tag],
        text: `Call a character of \`s\` special when it's ${kind.text}. A stretch is one or more neighbouring characters. ${ask.text}`,
        name: "solve",
        returns: ask.returns,
        hints: [
          "Mark each character as special or not. After that the letters don't matter.",
          ask.hint,
          "One walk is enough. What do you carry along?",
        ] as [string, string, string],
        mistake: "Trying every stretch, which is slow for a long text.",
        aim: "O(n)",
      };
      return ask.k
        ? problem<[string, number]>({
            ...base,
            params: [
              ["s", "string", s],
              ["k", "int", whole(...ask.k)],
            ],
            solve: (t, k) => ask.run(t, k, c),
          })
        : problem<[string]>({
            ...base,
            params: [["s", "string", s]],
            solve: (t) => ask.run(t, 0, c),
          });
    }),
  );

/** The same questions about lists: which numbers are special follows from a rule. */
const NUMBERS = [
  "even",
  "odd",
  "prime",
  "square",
  "palindrome",
  "three",
  "ends-seven",
  "two-digit",
  "digit-sum-even",
];
const asList = (l: number[], ok: (v: number) => boolean) =>
  l.map((v) => (ok(v) ? "1" : "0")).join("");
const numbers = (): Problem[] =>
  NUMBERS.flatMap((id) => {
    const rule = ruleOf(id);
    const nums = ruled(rule, 1, 99, { small: [6, 9], most: 90 });
    const ones = (t: string) => t.split("1").length - 1;
    const words = (t: string) =>
      t
        .replaceAll("special characters", "special numbers")
        .replaceAll("special character", "special number")
        .replaceAll("characters", "numbers")
        .replaceAll("character", "number")
        .replaceAll("the text", "the list")
        .replaceAll("whole text", "whole list");
    return ASKS.filter(
      (ask) =>
        ask.returns !== "string" &&
        !(id === "odd" && ask.id === "exactly") &&
        !["most-longest", "sum", "balance", "gap", "least-shortest", "exact-count"].includes(
          ask.id,
        ),
    ).map((ask) => {
      const base = {
        slug: `win-kind-${id}-${ask.id}`,
        title: ask.name(`${title(rule.adj)} Numbers`).replace("K Characters", "K Numbers"),
        level: ask.level,
        module: ask.module,
        tags: ["arrays", ask.tag],
        text: `Call a number of \`nums\` special when it's one of those that ${rule.that}. A stretch is one or more neighbours. ${words(ask.text)}`,
        name: "solve",
        returns: ask.returns,
        hints: [
          `Mark each number as special or not. ${rule.hint}`,
          words(ask.hint),
          "One walk is enough. What do you carry along?",
        ] as [string, string, string],
        mistake: "Trying every stretch, which is slow for a long list.",
        aim: "O(n)",
      };
      return ask.k
        ? problem<[number[], number]>({
            ...base,
            params: [
              ["nums", "int[]", nums],
              ["k", "int", whole(...ask.k)],
            ],
            solve: (l, k) => ask.run(asList(l, rule.test), k, ones),
          })
        : problem<[number[]]>({
            ...base,
            params: [["nums", "int[]", nums]],
            solve: (l) => ask.run(asList(l, rule.test), 0, ones),
          });
    });
  });

export const TEXTS: Family[] = [
  family("dsa_strings", "Stretches by a kind of character", windows),
  family("dsa_pointers", "Stretches by a kind of number", numbers),
];
