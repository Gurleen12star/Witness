import type { Difficulty, JsonValue } from "@witness/shared";
import {
  digits,
  family,
  gcd,
  grid,
  ints,
  isPrime,
  made,
  problem,
  sum,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

/* -------------------------------------------------------------------------------------- All subsets */

const subsets = (l: number[]): number[][] =>
  l.reduce<number[][]>((out, v) => [...out, ...out.map((s) => [...s, v])], [[]]);
const few = ints(1, 12, { small: [3, 5], distinct: true, sorted: true, most: 10 });
type Want = {
  id: string;
  name: string;
  text: string;
  ok: (s: number[], k: number) => boolean;
  k?: [number, number];
  hint: string;
};
const WANTS: Want[] = [
  {
    id: "all",
    name: "All Subsets",
    text: "all of them, the empty one too",
    ok: () => true,
    hint: "For each number there are two ways: with it and without it.",
  },
  {
    id: "size",
    name: "Subsets of Size K",
    text: "those with exactly `k` numbers",
    ok: (s, k) => s.length === k,
    k: [1, 3],
    hint: "Stop as soon as k numbers are chosen, or when too few are left.",
  },
  {
    id: "sum",
    name: "Subsets With the Sum K",
    text: "those with the sum `k`",
    ok: (s, k) => sum(s) === k,
    k: [6, 16],
    hint: "Pass on what's still missing. Below zero there's no way back.",
  },
  {
    id: "under",
    name: "Subsets With a Sum up to K",
    text: "those with a sum of at most `k` (the empty one has the sum 0)",
    ok: (s, k) => sum(s) <= k,
    k: [5, 14],
    hint: "Once the sum is too large, adding more can't help.",
  },
  {
    id: "even-sum",
    name: "Subsets With an Even Sum",
    text: "those with an even sum (the empty one has the sum 0)",
    ok: (s) => sum(s) % 2 === 0,
    hint: "Decide at the end, when the sum is known.",
  },
  {
    id: "divisible",
    name: "Subsets With a Sum That K Divides",
    text: "those, the empty one left out, whose sum can be divided by `k`",
    ok: (s, k) => s.length > 0 && sum(s) % k === 0,
    k: [2, 5],
    hint: "Only the sum's remainder has to be passed on.",
  },
  {
    id: "apart",
    name: "Subsets Without Neighbours",
    text: "those in which no two numbers differ by exactly 1",
    ok: (s) => s.every((v, i) => !i || v - (s[i - 1] ?? 0) !== 1),
    hint: "The list is sorted, so compare with the number chosen last.",
  },
  {
    id: "gap",
    name: "Subsets With Wide Steps",
    text: "those in which any two numbers differ by at least `k`",
    ok: (s, k) => s.every((v, i) => !i || v - (s[i - 1] ?? 0) >= k),
    k: [2, 5],
    hint: "The list is sorted, so compare with the number chosen last.",
  },
  {
    id: "odd-count",
    name: "Subsets of Odd Size",
    text: "those with an odd number of numbers",
    ok: (s) => s.length % 2 === 1,
    hint: "Exactly half of all subsets are.",
  },
  {
    id: "coprime",
    name: "Subsets Without a Common Divisor",
    text: "those with at least two numbers in which every two share no divisor except 1",
    ok: (s) => s.length > 1 && s.every((a, i) => s.slice(i + 1).every((b) => gcd(a, b) === 1)),
    hint: "Test the new number against all chosen ones before you go on.",
  },
  {
    id: "over",
    name: "Subsets With a Sum Above K",
    text: "those with a sum greater than `k`",
    ok: (s, k) => sum(s) > k,
    k: [8, 22],
    hint: "Pass the sum on and test it at the end.",
  },
  {
    id: "spread",
    name: "Subsets Within a Span of K",
    text: "those, the empty one left out, whose largest and smallest number differ by at most `k`",
    ok: (s, k) => s.length > 0 && (s.at(-1) ?? 0) - (s[0] ?? 0) <= k,
    k: [2, 7],
    hint: "The list is sorted: the first number you take is the smallest.",
  },
  {
    id: "xor",
    name: "Subsets With the XOR K",
    text: "those whose XOR is `k` (the empty one has the XOR 0)",
    ok: (s, k) => s.reduce((a, b) => a ^ b, 0) === k,
    k: [1, 15],
    hint: "Pass the XOR on.",
  },
  {
    id: "mixed",
    name: "Subsets With Odd and Even",
    text: "those that hold at least one odd and at least one even number",
    ok: (s) => s.some((v) => v % 2) && s.some((v) => v % 2 === 0),
    hint: "Pass on two yes-or-no marks.",
  },
  {
    id: "average",
    name: "Subsets With a Whole Average",
    text: "those, the empty one left out, whose average is a whole number",
    ok: (s) => s.length > 0 && sum(s) % s.length === 0,
    hint: "Pass on the sum and the size.",
  },
  {
    id: "product",
    name: "Subsets With a Product up to K",
    text: "those, the empty one left out, whose product is at most `k`",
    ok: (s, k) => s.length > 0 && s.reduce((a, b) => a * b, 1) <= k,
    k: [12, 60],
    hint: "Pass the product on. All numbers are at least 1, so it never gets smaller.",
  },
];
const SUB_ASKS = [
  {
    id: "list",
    name: (n: string) => `List ${n}`,
    text: "Return them as lists. The order of the subsets, and inside them, doesn't matter.",
    returns: "int[][]",
    level: "medium",
    run: (l: number[][]) => l,
  },
  {
    id: "count",
    name: (n: string) => `Count ${n}`,
    text: "Return how many there are.",
    returns: "int",
    level: "easy",
    run: (l: number[][]) => l.length,
  },
  {
    id: "best",
    name: (n: string) => `Largest Sum: ${n}`,
    text: "Return the largest sum among them, or -1 if there is none.",
    returns: "int",
    level: "medium",
    run: (l: number[][]) => Math.max(-1, ...l.map(sum)),
  },
  {
    id: "longest",
    name: (n: string) => `Largest Size: ${n}`,
    text: "Return the size of the largest one, or -1 if there is none.",
    returns: "int",
    level: "medium",
    run: (l: number[][]) => Math.max(-1, ...l.map((s) => s.length)),
  },
] as const;
const chosen = (): Problem[] =>
  WANTS.flatMap((want) =>
    SUB_ASKS.filter((ask) => !(want.id === "all" && ask.id !== "list" && ask.id !== "count")).map(
      (ask) => {
        const base = {
          slug: `rec-sub-${want.id}-${ask.id}`,
          title: ask.name(want.name),
          level: ask.level as Difficulty,
          module: 2 as const,
          tags: ["backtracking", "subsets"],
          text: `\`nums\` holds different numbers in ascending order. A subset is any choice of them. We want ${want.text}. ${ask.text}`,
          name: "subsets",
          returns: ask.returns,
          ...(ask.id === "list" ? { any: "sets" as const } : {}),
          hints: [
            "Go through the numbers one by one. For each, decide: in or out.",
            want.hint,
            "Put the number in, call yourself for the rest, take it out again.",
          ] as [string, string, string],
          mistake: "Adding the same list again and again in place of a copy.",
          aim: "O(2ⁿ)",
        };
        return want.k
          ? problem<[number[], number]>({
              ...base,
              params: [
                ["nums", "int[]", few],
                ["k", "int", whole(...want.k)],
              ],
              solve: (l, k) => ask.run(subsets(l).filter((s) => want.ok(s, k))) as JsonValue,
            })
          : problem<[number[]]>({
              ...base,
              params: [["nums", "int[]", few]],
              solve: (l) => ask.run(subsets(l).filter((s) => want.ok(s, 0))) as JsonValue,
            });
      },
    ),
  );

/* --------------------------------------------------------------------------------------- Texts by rule */

const texts = (abc: string, n: number): string[] =>
  n === 0 ? [""] : texts(abc, n - 1).flatMap((t) => [...abc].map((c) => t + c));
type TextRule = {
  id: string;
  name: string;
  abc: string;
  text: string;
  ok: (s: string) => boolean;
  hint: string;
  top: number;
};
const balanced = (s: string) => {
  let d = 0;
  for (const c of s) {
    d += c === "(" ? 1 : -1;
    if (d < 0) return false;
  }
  return !d;
};
const TEXT_RULES: TextRule[] = [
  {
    id: "no-11",
    name: "Binary Texts Without 11",
    abc: "01",
    text: "0 and 1 in which no two 1 stand side by side",
    ok: (s) => !s.includes("11"),
    hint: "After a 1 only a 0 may follow.",
    top: 10,
  },
  {
    id: "no-000",
    name: "Binary Texts Without Three Alike",
    abc: "01",
    text: "0 and 1 in which no three equal characters stand side by side",
    ok: (s) => !/000|111/.test(s),
    hint: "Pass on how many equal ones stand at the end.",
    top: 10,
  },
  {
    id: "equal",
    name: "As Many Zeros as Ones",
    abc: "01",
    text: "0 and 1 with as many 0 as 1 (only possible for an even length)",
    ok: (s) => s.split("0").length === s.split("1").length,
    hint: "Count both kinds. None may be more than half.",
    top: 10,
  },
  {
    id: "even-ones",
    name: "An Even Number of Ones",
    abc: "01",
    text: "0 and 1 with an even number of 1",
    ok: (s) => (s.split("1").length - 1) % 2 === 0,
    hint: "The last character is decided by all others.",
    top: 10,
  },
  {
    id: "palindrome",
    name: "Palindromes of A, B and C",
    abc: "abc",
    text: "a, b and c that read the same backwards",
    ok: (s) => s === [...s].reverse().join(""),
    hint: "Only the first half is free.",
    top: 7,
  },
  {
    id: "no-repeat",
    name: "No Equal Neighbours",
    abc: "abc",
    text: "a, b and c in which no two equal letters stand side by side",
    ok: (s) => !/(.)\1/.test(s),
    hint: "Each new letter has two choices.",
    top: 7,
  },
  {
    id: "rising",
    name: "Never Going Back",
    abc: "abcd",
    text: "a, b, c and d in which no letter stands before an earlier one of the alphabet",
    ok: (s) => [...s].every((c, i) => !i || c >= (s[i - 1] ?? "")),
    hint: "Go on only with letters that aren't smaller than the last one.",
    top: 6,
  },
  {
    id: "brackets",
    name: "Balanced Brackets",
    abc: "()",
    text: "round brackets that are balanced (only possible for an even length)",
    ok: balanced,
    hint: "Open while there are some left; close only what's open.",
    top: 10,
  },
  {
    id: "all-three",
    name: "A, B and C, All Used",
    abc: "abc",
    text: "a, b and c in which each of the three stands at least once",
    ok: (s) => new Set(s).size === 3,
    hint: "Stop early when fewer places than missing letters are left.",
    top: 7,
  },
  {
    id: "vowel",
    name: "A Vowel in Every Pair",
    abc: "abe",
    text: "a, b and e in which of any two neighbours at least one is a vowel",
    ok: (s) => !s.includes("bb"),
    hint: "After a `b` a vowel must follow.",
    top: 7,
  },
  {
    id: "ends",
    name: "The Same at Both Ends",
    abc: "abc",
    text: "a, b and c whose first and last letter are equal",
    ok: (s) => s[0] === s.at(-1),
    hint: "Remember the first letter until you choose the last.",
    top: 7,
  },
  {
    id: "no-aba",
    name: "No ABA",
    abc: "ab",
    text: "a and b in which neither `aba` nor `bab` stands anywhere",
    ok: (s) => !/aba|bab/.test(s),
    hint: "Pass on the last two letters.",
    top: 10,
  },
  {
    id: "one-block",
    name: "Ones in One Block",
    abc: "01",
    text: "0 and 1 in which all 1 stand side by side (no 1 at all is fine)",
    ok: (s) => /^0*1*0*$/.test(s),
    hint: "Three states: before, inside and after the block.",
    top: 10,
  },
  {
    id: "changes",
    name: "Exactly Two Changes",
    abc: "01",
    text: "0 and 1 in which the character changes exactly twice from left to right",
    ok: (s) => [...s].filter((c, i) => i && c !== s[i - 1]).length === 2,
    hint: "Pass on the last character and how many changes there were.",
    top: 10,
  },
  {
    id: "digit-five",
    name: "Digit Sum Five",
    abc: "0123",
    text: "the digits 0 to 3 that add up to 5",
    ok: (s) => sum([...s].map(Number)) === 5,
    hint: "Pass on what's still missing.",
    top: 6,
  },
  {
    id: "consonants",
    name: "Vowels Apart",
    abc: "aebc",
    text: "a, e, b and c in which no two vowels stand side by side",
    ok: (s) => !/[ae]{2}/.test(s),
    hint: "After a vowel only b or c may follow.",
    top: 6,
  },
  {
    id: "smooth",
    name: "Small Steps",
    abc: "1234",
    text: "the digits 1 to 4 in which neighbours differ by at most 1",
    ok: (s) => [...s].every((c, i) => !i || Math.abs(Number(c) - Number(s[i - 1])) <= 1),
    hint: "Each digit allows only itself and the ones beside it.",
    top: 6,
  },
];
const written = (): Problem[] =>
  TEXT_RULES.flatMap((rule) => {
    const all = (n: number) => texts(rule.abc, n).filter(rule.ok).sort();
    const n = whole(1, Math.min(4, rule.top), rule.top);
    const step = rule.id === "equal" || rule.id === "brackets" ? 2 : 1;
    const base = {
      module: 2 as const,
      tags: ["backtracking", "strings"],
      hints: [
        "Build the text letter by letter. Which letters may come next?",
        rule.hint,
        "At length n write it down; then take the last letter away and try the next one.",
      ] as [string, string, string],
      mistake: "Building all texts first and throwing most of them away.",
      aim: "a time that grows with the number of answers",
    };
    const fit = (v: number) => (step === 2 && v % 2 ? Math.min(rule.top, v + 1) : v);
    const what = `Look at all texts of length \`n\` made of ${rule.text}.`;
    return [
      problem<[number]>({
        ...base,
        slug: `rec-text-${rule.id}-list`,
        title: `Write Down: ${rule.name}`,
        level: "medium",
        text: `${what} Return them in dictionary order${rule.abc.includes("(") ? ", where `(` comes before `)`" : ""}.`,
        name: "write_all",
        params: [["n", "int", n]],
        returns: "string[]",
        fit: ([v]) => [fit(v)],
        solve: (v) => all(v),
      }),
      problem<[number]>({
        ...base,
        slug: `rec-text-${rule.id}-count`,
        title: `How Many: ${rule.name}`,
        level: "medium",
        text: `${what} Return how many there are.`,
        name: "count_all",
        params: [["n", "int", whole(1, rule.top - 1, rule.top)]],
        returns: "int",
        fit: ([v]) => [fit(v)],
        solve: (v) => all(v).length,
      }),
      problem<[number, number]>({
        ...base,
        slug: `rec-text-${rule.id}-kth`,
        title: `The K-th of: ${rule.name}`,
        level: "hard",
        text: `${what} They stand in dictionary order${rule.abc.includes("(") ? ", where `(` comes before `)`" : ""}. Return number \`k\`, counted from 1, or an empty text if there are fewer.`,
        name: "kth",
        params: [
          ["n", "int", whole(2, Math.min(6, rule.top), rule.top)],
          ["k", "int", whole(1, 12, 100)],
        ],
        returns: "string",
        fit: ([v, k]) => [fit(v), k],
        solve: (v, k) => all(v)[k - 1] ?? "",
        hints: [
          "Building all of them in order works. Stop at the k-th.",
          rule.hint,
          "Faster: count how many begin with each letter, and skip whole groups.",
        ],
      }),
    ];
  });

/* ------------------------------------------------------------------------------------------- Orders */

const orders = (l: number[]): number[][] =>
  l.length < 2
    ? [l]
    : l.flatMap((v, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((o) => [v, ...o]));
const permutations = (): Problem[] => {
  const g = ints(1, 9, { small: [3, 4], distinct: true, sorted: true, most: 6 });
  const twin = ints(1, 4, { small: [3, 4], sorted: true, most: 6 });
  const rules: [string, string, string, (o: number[], k: number) => boolean, string][] = [
    ["all", "All Orders", "", () => true, "For each place try every number that's still free."],
    [
      "parity",
      "Even and Odd by Turns",
      " in which even and odd numbers take turns",
      (o) => o.every((v, i) => !i || (v + (o[i - 1] ?? 0)) % 2 === 1),
      "Look at the number before.",
    ],
    [
      "far",
      "No Close Neighbours",
      " in which two neighbours always differ by at least 2",
      (o) => o.every((v, i) => !i || Math.abs(v - (o[i - 1] ?? 0)) > 1),
      "Look at the number before.",
    ],
    [
      "moved",
      "Nobody at Home",
      " in which no number stands at the place where it stood in `nums`",
      () => true,
      "Skip the number whose old place this is.",
    ],
    [
      "prime",
      "Prime Neighbours",
      " in which every two neighbours add up to a prime",
      (o) => o.every((v, i) => !i || isPrime(v + (o[i - 1] ?? 0))),
      "Test the sum before you go on.",
    ],
    [
      "wave",
      "Up and Down",
      " that go up, down, up, down and so on",
      (o) => o.every((v, i) => !i || (i % 2 ? v > (o[i - 1] ?? 0) : v < (o[i - 1] ?? 0))),
      "The place decides whether the next one must be larger or smaller.",
    ],
    [
      "divide",
      "One Divides the Other",
      " in which of every two neighbours one divides the other",
      (o) => o.every((v, i) => !i || v % (o[i - 1] ?? 1) === 0 || (o[i - 1] ?? 0) % v === 0),
      "Test both directions.",
    ],
  ];
  const base = {
    module: 2 as const,
    tags: ["backtracking", "permutations"],
    mistake: "Not setting a number free again after trying it.",
    aim: "O(n · n!)",
  };
  return [
    ...rules.flatMap(([id, name, text, ok, hint]) => {
      const all = (l: number[]) =>
        orders(l).filter((o) => ok(o, 0) && (id !== "moved" || o.every((v, i) => v !== l[i])));
      const hints: [string, string, string] = [
        "Fill the places from left to right and mark which numbers are used.",
        hint,
        "After the call for the next place, set the number free again.",
      ];
      const g2 =
        id === "divide"
          ? {
              ...g,
              small: (r: Parameters<typeof g.small>[0]) =>
                r
                  .shuffle([1, 2, 3, 4, 6, 8])
                  .slice(0, r.int(3, 4))
                  .sort((a, b) => a - b),
            }
          : g;
      return [
        problem<[number[]]>({
          ...base,
          slug: `rec-perm-${id}-list`,
          title: `${name}: List Them`,
          level: "medium",
          text: `Return all orders of \`nums\`${text}, in any order. The numbers are different.`,
          name: "orders",
          params: [["nums", "int[]", g2]],
          returns: "int[][]",
          any: "order",
          solve: all,
          hints,
        }),
        problem<[number[]]>({
          ...base,
          slug: `rec-perm-${id}-count`,
          title: `${name}: Count Them`,
          level: "medium",
          text: `Return how many orders of \`nums\` there are${text}. The numbers are different.`,
          name: "count_orders",
          params: [["nums", "int[]", g2]],
          returns: "int",
          solve: (l) => all(l).length,
          hints,
        }),
        problem<[number[]]>({
          ...base,
          slug: `rec-perm-${id}-first`,
          title: `${name}: The Largest`,
          level: "medium",
          text: `Return the largest order of \`nums\`${text}, compared like words in a dictionary, or an empty list if there is none. The numbers are different.`,
          name: "largest_order",
          params: [["nums", "int[]", g2]],
          returns: "int[]",
          solve: (l) =>
            all(l).sort((a, b) => {
              for (let i = 0; i < a.length; i += 1)
                if (a[i] !== b[i]) return (b[i] ?? 0) - (a[i] ?? 0);
              return 0;
            })[0] ?? [],
          hints: [
            hints[0],
            hint,
            "Try the largest numbers first: the first order you finish is the answer.",
          ],
        }),
      ];
    }),
    problem<[number[]]>({
      ...base,
      slug: "rec-perm-twins",
      title: "Orders With Equal Numbers",
      level: "medium",
      text: "`nums` is sorted and may hold equal numbers. Return all **different** orders, in any order.",
      name: "orders",
      params: [["nums", "int[]", twin]],
      returns: "int[][]",
      any: "order",
      solve: (l) => [...new Map(orders(l).map((o) => [o.join(), o])).values()],
      hints: [
        "Equal numbers at the same place give the same order.",
        "At each place try every value only once.",
        "Skip a number when the equal one before it isn't used.",
      ],
    }),
    problem<[number[]]>({
      ...base,
      slug: "rec-perm-twins-count",
      title: "How Many Orders With Equal Numbers?",
      level: "medium",
      text: "`nums` is sorted and may hold equal numbers. Return how many **different** orders there are.",
      name: "count_orders",
      params: [["nums", "int[]", twin]],
      returns: "int",
      solve: (l) => new Set(orders(l).map((o) => o.join())).size,
      hints: [
        "Without equal numbers it's n!.",
        "A value that comes c times makes c! orders look the same.",
        "Divide by all those.",
      ],
    }),
    problem<[number, number]>({
      ...base,
      slug: "rec-perm-kth",
      title: "The K-th Order",
      level: "hard",
      text: "The orders of the numbers 1 to `n` stand in dictionary order. Return number `k`, counted from 1. `k` is never too large.",
      name: "kth_order",
      params: [
        ["n", "int", whole(2, 5, 7)],
        ["k", "int", whole(1, 24, 5040)],
      ],
      returns: "int[]",
      fit: ([n, k]) => {
        let f = 1;
        for (let i = 2; i <= n; i += 1) f *= i;
        return [n, ((k - 1) % f) + 1];
      },
      solve: (n, k) => orders(Array.from({ length: n }, (_, i) => i + 1))[k - 1] ?? [],
      hints: [
        "(n - 1)! orders begin with each number.",
        "Divide k - 1 by that: you know the first number.",
        "Go on with the remainder and the numbers that are left.",
      ],
      aim: "O(n²)",
    }),
    problem<[number[]]>({
      ...base,
      slug: "rec-perm-rank",
      title: "Which Order Is It?",
      level: "hard",
      text: "`nums` holds the numbers 1 to n in some order. All orders stand in dictionary order, counted from 1. Return the number of this one.",
      name: "rank",
      params: [
        [
          "nums",
          "int[]",
          made(
            "the numbers from 1 to n in any order, n up to 9",
            (r, large) =>
              r.shuffle(Array.from({ length: large ? 9 : r.int(3, 5) }, (_, i) => i + 1)),
            [[1], [2, 1]],
          ),
        ],
      ],
      returns: "int",
      solve: (l) => {
        let n = 0;
        l.forEach((v, i) => {
          let f = 1;
          for (let j = 2; j < l.length - i; j += 1) f *= j;
          n += l.slice(i + 1).filter((w) => w < v).length * f;
        });
        return n + 1;
      },
      hints: [
        "How many orders begin with a smaller number?",
        "For each place: the smaller numbers still to come, times the factorial of the places left.",
        "Add 1 at the end.",
      ],
      aim: "O(n²)",
    }),
  ];
};

/* ------------------------------------------------------------------------------------- Sums from numbers */

const combos = (l: number[], k: number, again: boolean, from = 0): number[][] =>
  k === 0
    ? [[]]
    : l.flatMap((v, i) =>
        i < from || v > k ? [] : combos(l, k - v, again, again ? i : i + 1).map((c) => [v, ...c]),
      );
const uniq = (l: number[][]) => [
  ...new Map(l.map((c) => [[...c].sort((a, b) => a - b).join(), c])).values(),
];
const sumsOf = (): Problem[] => {
  const g = ints(2, 9, { small: [3, 4], distinct: true, sorted: true, most: 7 });
  const dup = ints(1, 7, { small: [5, 7], sorted: true, most: 12 });
  const kinds: [
    string,
    string,
    string,
    Gen<number[]>,
    (l: number[], k: number) => number[][],
    string,
  ][] = [
    [
      "again",
      "Numbers Used Again and Again",
      "`nums` holds different numbers. A combination uses numbers of `nums`, each as often as you like, that add up to `k`.",
      g,
      (l, k) => combos(l, k, true),
      "After taking a number, stay at it: it may come again. Never go back to an earlier one.",
    ],
    [
      "once",
      "Each Place Once",
      "`nums` is sorted and may hold equal numbers. A combination uses numbers from different places that add up to `k`. Two combinations with the same numbers count as one.",
      dup,
      (l, k) => uniq(combos(l, k, false)),
      "Skip a number that equals the one before it at the same depth.",
    ],
    [
      "order",
      "Order Matters",
      "`nums` holds different numbers. A combination uses numbers of `nums`, each as often as you like, that add up to `k`. Here the order counts: 2 + 3 and 3 + 2 are two.",
      g,
      function all(l: number[], k: number): number[][] {
        return k === 0
          ? [[]]
          : l.flatMap((v) => (v > k ? [] : all(l, k - v).map((c) => [v, ...c])));
      },
      "At every step, all numbers are allowed again.",
    ],
  ];
  return kinds
    .flatMap(([id, name, text, gen, run, hint]) => {
      const base = {
        module: 3 as const,
        tags: ["backtracking", "sums"],
        params: [
          ["nums", "int[]", gen],
          ["k", "int", whole(5, 11, 14)],
        ] as [["nums", "int[]", Gen<number[]>], ["k", "int", Gen<number>]],
        hints: [
          "Pass on what's missing. At 0 you've found one.",
          hint,
          "Put a number in, call yourself, take it out.",
        ] as [string, string, string],
        mistake: "Finding the same combination in several orders.",
        aim: "a time that grows with the number of answers",
      };
      return [
        ...(id === "order"
          ? []
          : [
              problem<[number[], number]>({
                ...base,
                slug: `rec-sum-${id}-list`,
                title: `${name}: List the Sums`,
                level: "medium",
                text: `${text} Return all combinations, in any order.`,
                name: "combinations",
                returns: "int[][]",
                any: "sets",
                solve: run,
              }),
            ]),
        problem<[number[], number]>({
          ...base,
          slug: `rec-sum-${id}-count`,
          title: `${name}: Count the Sums`,
          level: "medium",
          text: `${text} Return how many combinations there are.`,
          name: "count_combinations",
          returns: "int",
          solve: (l, k) => run(l, k).length,
        }),
        problem<[number[], number]>({
          ...base,
          slug: `rec-sum-${id}-short`,
          title: `${name}: The Fewest Numbers`,
          level: "medium",
          text: `${text} Return how many numbers the shortest combination has, or -1 if there is none.`,
          name: "fewest",
          returns: "int",
          solve: (l, k) => {
            const c = run(l, k).map((x) => x.length);
            return c.length ? Math.min(...c) : -1;
          },
        }),
        problem<[number[], number]>({
          ...base,
          slug: `rec-sum-${id}-long`,
          title: `${name}: The Most Numbers`,
          level: "medium",
          text: `${text} Return how many numbers the longest combination has, or -1 if there is none.`,
          name: "most",
          returns: "int",
          solve: (l, k) => Math.max(-1, ...run(l, k).map((x) => x.length)),
        }),
      ];
    })
    .concat([
      problem<[number, number]>({
        slug: "rec-sum-digits-list",
        title: "K Different Digits With the Sum N",
        level: "medium",
        module: 3,
        tags: ["backtracking", "sums"],
        text: "Choose `k` **different** digits from 1 to 9 that add up to `n`. Return all choices, in any order.",
        name: "choices",
        params: [
          ["n", "int", whole(6, 20, 45)],
          ["k", "int", whole(2, 4, 9)],
        ],
        returns: "int[][]",
        any: "sets",
        solve: (n, k) =>
          subsets([1, 2, 3, 4, 5, 6, 7, 8, 9]).filter((s) => s.length === k && sum(s) === n),
        hints: [
          "Go through the digits upwards: then no choice comes twice.",
          "Stop when k digits are chosen.",
          "Or when the sum is too large.",
        ],
        mistake: "Using a digit twice.",
        aim: "O(2⁹)",
      }),
      problem<[number, number]>({
        slug: "rec-sum-parts",
        title: "Write N as a Sum",
        level: "medium",
        module: 3,
        tags: ["backtracking", "sums"],
        text: "Return in how many ways `n` can be written as a sum of whole numbers from 1 to `k`. The order doesn't matter: 1 + 2 and 2 + 1 are the same.",
        name: "ways",
        params: [
          ["n", "int", whole(1, 12, 30)],
          ["k", "int", whole(1, 6, 30)],
        ],
        returns: "int",
        solve: function p(n: number, k: number): number {
          return n === 0 ? 1 : n < 0 || k === 0 ? 0 : p(n - k, k) + p(n, k - 1);
        },
        hints: [
          "Let the numbers never rise.",
          "Either the largest number k is used once more, or it isn't used any more.",
          "ways(n, k) = ways(n - k, k) + ways(n, k - 1).",
        ],
        mistake: "Counting orders in place of sums.",
        aim: "O(n × k)",
      }),
      problem<[number, number]>({
        slug: "rec-sum-signs",
        title: "Put In Plus and Minus",
        level: "medium",
        module: 3,
        tags: ["backtracking", "sums"],
        text: "Write the numbers 1 to `n` in a row and put a plus or a minus in front of each. Return in how many ways the result is `k`.",
        name: "ways",
        params: [
          ["n", "int", whole(2, 7, 14)],
          ["k", "int", whole(0, 9, 40)],
        ],
        returns: "int",
        solve: function p(n: number, k: number): number {
          return n === 0 ? (k === 0 ? 1 : 0) : p(n - 1, k - n) + p(n - 1, k + n);
        },
        hints: [
          "Two ways for each number.",
          "Pass on what's still missing.",
          "At n = 0 there's one way if nothing is missing.",
        ],
        mistake: "Forgetting negative values on the way.",
        aim: "O(2ⁿ)",
      }),
    ]);
};

/* --------------------------------------------------------------------------------------- Cutting texts */

const cuts = (s: string): string[][] =>
  s
    ? Array.from({ length: s.length }, (_, i) => s.slice(0, i + 1)).flatMap((h) =>
        cuts(s.slice(h.length)).map((t) => [h, ...t]),
      )
    : [[]];
const cutting = (): Problem[] => {
  const pal = (w: string) => w === [...w].reverse().join("");
  const abc = word("aab", { small: [3, 5], most: 9, say: "lowercase letters" });
  const num = word("0123", { small: [3, 5], most: 9, say: "digits from 0 to 3" });
  const kinds: [string, string, string, Gen<string>, (p: string[]) => boolean, string][] = [
    [
      "palindrome",
      "Into Palindromes",
      "in which every piece reads the same backwards",
      abc,
      (p) => p.every(pal),
      "Test the first piece, then cut the rest.",
    ],
    [
      "different",
      "Into Different Pieces",
      "in which no two pieces are equal",
      abc,
      (p) => new Set(p).size === p.length,
      "Keep the pieces used so far in a set.",
    ],
    [
      "up-to-two",
      "Into Short Pieces",
      "in which every piece has one or two letters",
      abc,
      (p) => p.every((w) => w.length < 3),
      "Two choices at each step, if enough is left.",
    ],
    [
      "no-zero",
      "Into Numbers Without a Zero in Front",
      "in which every piece is a number that doesn't begin with 0, unless it's `0` itself",
      num,
      (p) => p.every((w) => w === "0" || w[0] !== "0"),
      "If the next digit is 0, the piece is just that.",
    ],
    [
      "divisible",
      "Into Multiples of 3",
      "in which every piece, read as a number, can be divided by 3",
      num,
      (p) => p.every((w) => Number(w) % 3 === 0),
      "Grow the piece and keep its remainder by 3.",
    ],
    [
      "rising",
      "Into Longer and Longer Pieces",
      "in which every piece is longer than the one before it",
      abc,
      (p) => p.every((w, i) => !i || w.length > (p[i - 1]?.length ?? 0)),
      "Pass on the length of the last piece.",
    ],
  ];
  return kinds.flatMap(([id, name, text, gen, ok, hint]) => {
    const all = (s: string) => cuts(s).filter(ok);
    const base = {
      module: 3 as const,
      tags: ["backtracking", "strings"],
      params: [["s", "string", gen]] as [["s", "string", Gen<string>]],
      hints: [
        "Choose the first piece, then cut the rest in the same way.",
        hint,
        "An empty rest means that you've found one.",
      ] as [string, string, string],
      mistake: "Forgetting the piece that takes the whole text.",
      aim: "O(2ⁿ)",
    };
    const what = `Cut \`s\` into one or more pieces ${text}.`;
    const all4 = [
      problem<[string]>({
        ...base,
        slug: `rec-cut-${id}-count`,
        title: `Cut ${name}: How Many Ways?`,
        level: "medium",
        text: `${what} Return in how many ways that's possible.`,
        name: "ways",
        returns: "int",
        solve: (s) => all(s).length,
      }),
      problem<[string]>({
        ...base,
        slug: `rec-cut-${id}-list`,
        title: `Cut ${name}: Show Them`,
        level: "medium",
        text: `${what} Return all ways, each as a text with a \`-\` between the pieces, in any order.`,
        name: "show",
        returns: "string[]",
        any: "order",
        solve: (s) => all(s).map((p) => p.join("-")),
      }),
      problem<[string]>({
        ...base,
        slug: `rec-cut-${id}-fewest`,
        title: `Cut ${name}: The Fewest Pieces`,
        level: "medium",
        text: `${what} Return the smallest number of pieces, or -1 if it can't be done.`,
        name: "fewest",
        returns: "int",
        solve: (s) => {
          const l = all(s).map((p) => p.length);
          return l.length ? Math.min(...l) : -1;
        },
      }),
      problem<[string]>({
        ...base,
        slug: `rec-cut-${id}-most`,
        title: `Cut ${name}: The Most Pieces`,
        level: "medium",
        text: `${what} Return the largest number of pieces, or -1 if it can't be done.`,
        name: "most",
        returns: "int",
        solve: (s) => Math.max(-1, ...all(s).map((p) => p.length)),
      }),
    ];
    // The whole text is always one piece here, so the fewest is no question.
    return all4.filter(
      (p) => !["rec-cut-different-fewest", "rec-cut-rising-fewest"].includes(p.slug),
    );
  });
};

/* -------------------------------------------------------------------------------- Walking through a grid */

const DIRS = {
  straight: [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ],
  knight: [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
  forward: [
    [0, 1],
    [1, 0],
  ],
  corner: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
};
const board = (): Problem[] => {
  const maze: Gen<number[][]> = {
    say: "a square grid of 1 to 5 rows, each cell 0 (free) or 1 (wall); the first and the last cell are free",
    small: (r) => {
      const n = r.int(2, 4);
      const g = r.many(n, () => r.many(n, () => (r.next() < 0.22 ? 1 : 0)));
      (g[0] ?? [])[0] = 0;
      (g[n - 1] ?? [])[n - 1] = 0;
      return g;
    },
    big: (r) => {
      const g = r.many(5, () => r.many(5, () => (r.next() < 0.25 ? 1 : 0)));
      (g[0] ?? [])[0] = 0;
      (g[4] ?? [])[4] = 0;
      return g;
    },
    edges: [
      [[0]],
      [
        [0, 1],
        [1, 0],
      ],
    ],
  };
  const walk = (g: number[][], dirs: number[][], end: (r: number, c: number) => boolean) => {
    const out: number[][][] = [];
    const seen = new Set<string>();
    const go = (r: number, c: number, path: number[][]) => {
      if (g[r]?.[c] !== 0 || seen.has(`${r},${c}`)) return;
      const p = [...path, [r, c]];
      if (end(r, c)) {
        out.push(p);
        return;
      }
      seen.add(`${r},${c}`);
      for (const [a = 0, b = 0] of dirs) go(r + a, c + b, p);
      seen.delete(`${r},${c}`);
    };
    go(0, 0, []);
    return out;
  };
  const steps: [string, string, number[][], string][] = [
    ["straight", "Up, Down, Left, Right", DIRS.straight, "one step up, down, left or right"],
    ["forward", "Right and Down", DIRS.forward, "one step right or down"],
    [
      "knight",
      "A Knight's Way",
      DIRS.knight,
      "a knight's jump: two cells in one direction and one to the side",
    ],
    [
      "king",
      "In All Eight Directions",
      [...DIRS.forward, ...DIRS.corner.slice(0, 1), [1, -1], [-1, 1]],
      "one step right, down, or diagonally to the lower right, lower left or upper right",
    ],
  ];
  const last = (g: number[][]) => (r: number, c: number) =>
    r === g.length - 1 && c === g.length - 1;
  const base = {
    module: 3 as const,
    tags: ["backtracking", "grid"],
    mistake: "Forgetting to set a cell free again on the way back.",
    aim: "trying every way without entering a cell twice",
  };
  const ways = steps.flatMap(([id, name, dirs, text]) =>
    (
      [
        [
          "count",
          "Count the Ways",
          "Return how many different ways there are.",
          (p: number[][][]) => p.length,
        ],
        [
          "short",
          "The Shortest Way",
          "Return the number of steps of the shortest way, or -1 if there is none.",
          (p: number[][][]) => (p.length ? Math.min(...p.map((w) => w.length - 1)) : -1),
        ],
        [
          "long",
          "The Longest Way",
          "Return the number of steps of the longest way, or -1 if there is none.",
          (p: number[][][]) => Math.max(-1, ...p.map((w) => w.length - 1)),
        ],
      ] as [string, string, string, (p: number[][][]) => number][]
    )
      .filter(([ask]) => !(id === "forward" && ask !== "count"))
      .map(([ask, title, say, run]) =>
        problem<[number[][]]>({
          ...base,
          slug: `rec-maze-${id}-${ask}`,
          title: `${name}: ${title}`,
          level: "medium",
          text: `In \`grid\`, 0 is free and 1 is a wall. You go from the upper left to the lower right cell. A move is ${text}. No cell is entered twice. ${say}`,
          name: "solve",
          params: [["grid", "int[][]", maze]],
          returns: "int",
          solve: (g) => run(walk(g, dirs, last(g))),
          hints: [
            "Mark the cell, try all moves, take the mark away.",
            "Check first: inside, free, not visited.",
            "The start is the goal in a grid with one cell.",
          ],
        }),
      ),
  );
  const queens = (n: number, meets: (r: number, c: number, a: number, b: number) => boolean) => {
    let k = 0;
    const go = (r: number, put: number[]) => {
      if (r === n) {
        k += 1;
        return;
      }
      for (let c = 0; c < n; c += 1)
        if (!put.some((b, a) => meets(r, c, a, b))) go(r + 1, [...put, c]);
    };
    go(0, []);
    return k;
  };
  const pieces: [
    string,
    string,
    string,
    (r: number, c: number, a: number, b: number) => boolean,
    number,
  ][] = [
    [
      "queens",
      "Queens in Peace",
      "queens (they take along rows, columns and diagonals)",
      (r, c, a, b) => c === b || Math.abs(r - a) === Math.abs(c - b),
      8,
    ],
    [
      "super",
      "Queens That Also Jump",
      "queens that can also jump like a knight",
      (r, c, a, b) =>
        c === b ||
        Math.abs(r - a) === Math.abs(c - b) ||
        (Math.abs(r - a) === 2 && Math.abs(c - b) === 1) ||
        (Math.abs(r - a) === 1 && Math.abs(c - b) === 2),
      10,
    ],
    [
      "rooks",
      "Rooks in Peace",
      "rooks (they take along rows and columns)",
      (_, c, __, b) => c === b,
      7,
    ],
    [
      "near",
      "Rooks That Keep Their Distance",
      "rooks, where rooks in neighbouring rows must also not stand in neighbouring columns",
      (r, c, a, b) => c === b || (Math.abs(r - a) === 1 && Math.abs(c - b) === 1),
      7,
    ],
  ];
  const find = made<string[]>(
    "a square grid of 1 to 5 rows of the letters a, b and c",
    (r, large) => {
      const n = large ? 5 : r.int(3, 4);
      return r.many(n, () => r.many(n, () => r.pick([..."abc"])).join(""));
    },
    [["a"], ["ab", "ba"]],
  );
  const spell = (g: string[], w: string, once: boolean) => {
    let k = 0;
    const go = (r: number, c: number, i: number, seen: string[]) => {
      if (g[r]?.[c] !== w[i] || (once && seen.includes(`${r},${c}`))) return;
      if (i === w.length - 1) {
        k += 1;
        return;
      }
      for (const [a = 0, b = 0] of DIRS.straight) go(r + a, c + b, i + 1, [...seen, `${r},${c}`]);
    };
    g.forEach((row, r) => [...row].forEach((_, c) => go(r, c, 0, [])));
    return k;
  };
  const small = word("abc", { small: [2, 4], most: 6, say: "letters a, b and c" });
  return [
    ...ways,
    ...pieces.map(([id, name, text, meets, top]) =>
      problem<[number]>({
        ...base,
        slug: `rec-board-${id}`,
        title: name,
        level: "hard",
        tags: ["backtracking", "board"],
        text: `Return in how many ways you can put \`n\` ${text} on a board of n × n, one in each row, so that none can take another.`,
        name: "ways",
        params: [["n", "int", whole(1, 6, top)]],
        returns: "int",
        solve: (n) => queens(n, meets),
        hints: [
          "One piece in each row: choose its column.",
          "Test it only against the rows above.",
          "Marks for columns and diagonals make the test quick.",
        ],
      }),
    ),
    problem<[string[], string]>({
      ...base,
      slug: "rec-word-once",
      title: "Find a Word in a Grid",
      level: "medium",
      text: "Return true if `word` can be read in `grid` by going from cell to cell up, down, left or right, without using a cell twice.",
      name: "find",
      params: [
        ["grid", "string[]", find],
        ["word", "string", small],
      ],
      returns: "bool",
      solve: (g, w) => spell(g, w, true) > 0,
      hints: [
        "Try every cell as the beginning.",
        "Go on only if the letter fits.",
        "Mark the cell while you're on it.",
      ],
    }),
    problem<[string[], string]>({
      ...base,
      slug: "rec-word-count",
      title: "How Often Can You Read It?",
      level: "medium",
      text: "Return in how many ways `word` can be read in `grid` by going from cell to cell up, down, left or right, without using a cell twice in one way.",
      name: "count",
      params: [
        ["grid", "string[]", find],
        ["word", "string", small],
      ],
      returns: "int",
      solve: (g, w) => spell(g, w, true),
      hints: [
        "Try every cell as the beginning.",
        "Add up what the four directions give.",
        "A word of one letter is found once in each fitting cell.",
      ],
    }),
    problem<[string[], string]>({
      ...base,
      slug: "rec-word-again",
      title: "Cells May Come Again",
      level: "medium",
      text: "Return in how many ways `word` can be read in `grid` by going from cell to cell up, down, left or right. A cell may be used again.",
      name: "count",
      params: [
        ["grid", "string[]", find],
        ["word", "string", small],
      ],
      returns: "int",
      solve: (g, w) => spell(g, w, false),
      hints: [
        "No marks are needed here.",
        "Then the answer depends only on the cell and the letter's index: remember it.",
        "That makes it fast for long words.",
      ],
    }),
    problem<[number[][]]>({
      ...base,
      slug: "rec-gold",
      title: "Collect the Gold",
      level: "medium",
      text: "Each cell of `grid` holds gold; 0 means none. Start at any cell with gold and go up, down, left or right, never into a cell without gold and never into one twice. Return the most you can collect.",
      name: "collect",
      params: [
        [
          "grid",
          "int[][]",
          {
            ...grid(0, 9, { small: [2, 3], most: 4 }),
            big: (r) => r.many(4, () => r.many(4, () => (r.int(0, 2) ? r.int(1, 9) : 0))),
          },
        ],
      ],
      returns: "int",
      solve: (g) => {
        const go = (r: number, c: number, seen: string[]): number => {
          const v = g[r]?.[c];
          if (!v || seen.includes(`${r},${c}`)) return 0;
          return (
            v +
            Math.max(
              ...DIRS.straight.map(([a = 0, b = 0]) => go(r + a, c + b, [...seen, `${r},${c}`])),
            )
          );
        };
        return Math.max(0, ...g.flatMap((row, r) => row.map((_, c) => go(r, c, []))));
      },
      hints: [
        "Try every cell as the beginning.",
        "Take the best of the four directions.",
        "Set the cell's gold to 0 while you're away, then put it back.",
      ],
    }),
    problem<[number[][]]>({
      ...base,
      slug: "rec-visit-all",
      title: "Through Every Free Cell",
      level: "hard",
      text: "In `grid`, 0 is free and 1 is a wall. Return how many ways from the upper left to the lower right cell enter **every** free cell exactly once. You go up, down, left or right.",
      name: "ways",
      params: [["grid", "int[][]", maze]],
      returns: "int",
      solve: (g) => {
        const free = g.flat().filter((v) => !v).length;
        return walk(g, DIRS.straight, last(g)).filter((p) => p.length === free).length;
      },
      hints: [
        "Count the free cells first.",
        "Pass on how many are left.",
        "At the goal it counts only when nothing is left.",
      ],
    }),
  ];
};

/* -------------------------------------------------------------------------- Functions that call themselves */

const simple = (): Problem[] => {
  const mk = <A extends JsonValue[]>(
    slug: string,
    title: string,
    level: Difficulty,
    text: string,
    params: Parameters<typeof problem<A>>[0]["params"],
    returns: "int" | "string" | "bool" | "int[]" | "string[]",
    solve: (...a: A) => JsonValue,
    h1: string,
    h2: string,
    extra: Partial<Parameters<typeof problem<A>>[0]> = {},
  ) =>
    problem<A>({
      slug: `rec-fn-${slug}`,
      title,
      level,
      module: 1,
      tags: ["recursion"],
      text,
      name: "solve",
      params,
      returns,
      solve,
      hints: ["What's the smallest case, for which you know the answer at once?", h1, h2],
      mistake: "A call that doesn't get smaller, and so never ends.",
      ...extra,
    });
  const M = 1000003;
  const move = (n: number, a: string, b: string, c: string): string[] =>
    n ? [...move(n - 1, a, c, b), `${a}${b}`, ...move(n - 1, c, b, a)] : [];
  const paren = (l: number, r: number): string[] =>
    l + r === 0
      ? [""]
      : [
          ...(l ? paren(l - 1, r).map((s) => `(${s}`) : []),
          ...(r > l ? paren(l, r - 1).map((s) => `)${s}`) : []),
        ];
  const gray = (n: number): number[] =>
    n
      ? [
          ...gray(n - 1),
          ...gray(n - 1)
            .reverse()
            .map((v) => v + 2 ** (n - 1)),
        ]
      : [0];
  const kth = (n: number, k: number): number =>
    n === 1 ? 0 : k % 2 ? kth(n - 1, (k + 1) / 2) : 1 - kth(n - 1, k / 2);
  const flip = (n: number): string =>
    n === 1
      ? "0"
      : `${flip(n - 1)}1${[...flip(n - 1)]
          .reverse()
          .map((c) => (c === "0" ? "1" : "0"))
          .join("")}`;
  const power = (a: number, b: number): number =>
    b === 0 ? 1 : b % 2 ? (a * power(a, b - 1)) % M : power((a * a) % M, b / 2);
  return [
    mk<[number]>(
      "sum",
      "Add Up to N",
      "easy",
      "Return 1 + 2 + … + `n` without a loop: the function calls itself.",
      [["n", "int", whole(0, 30, 800)]],
      "int",
      (n) => (n * (n + 1)) / 2,
      "sum(n) is n plus sum(n - 1).",
      "sum(0) is 0.",
    ),
    mk<[number]>(
      "factorial",
      "Factorial",
      "easy",
      "Return the remainder of 1 × 2 × … × `n` by 1,000,003, without a loop. For 0 it's 1.",
      [["n", "int", whole(0, 12, 800)]],
      "int",
      (n) => {
        let f = 1;
        for (let i = 2; i <= n; i += 1) f = (f * i) % M;
        return f;
      },
      "n! is n times (n - 1)!.",
      "Take the remainder in every step.",
    ),
    mk<[number, number]>(
      "power",
      "Fast Powers",
      "medium",
      "Return the remainder of `a` to the power of `b` by 1,000,003. `b` can be up to 10⁹.",
      [
        ["a", "int", whole(2, 12, 1000)],
        ["b", "int", whole(0, 14, 1000000000)],
      ],
      "int",
      power,
      "a^b is (a²)^(b / 2) when b is even.",
      "Then b is halved in every step: 30 steps are enough.",
      { aim: "O(log b)" },
    ),
    mk<[string]>(
      "reverse",
      "Turn a Text Round",
      "easy",
      "Return `s` backwards, without a loop: the function calls itself.",
      [["s", "string", word("abcdef", { small: [4, 7], most: 300 })]],
      "string",
      (s) => [...s].reverse().join(""),
      "The rest turned round, and then the first letter.",
      "The empty text is its own reverse.",
    ),
    mk<[number]>(
      "digits",
      "Digit Sum Without a Loop",
      "easy",
      "Return the sum of the digits of `n`, without a loop.",
      [["n", "int", whole(0, 99999, 999999999)]],
      "int",
      (n) => sum(digits(n)),
      "The last digit plus the digit sum of the rest.",
      "A number below 10 is its own digit sum.",
    ),
    mk<[number]>(
      "hanoi",
      "The Towers: How Many Moves?",
      "medium",
      "`n` rings of different sizes lie on rod A, the largest at the bottom. Move them all to rod B, one at a time, never a larger one onto a smaller one; a third rod C helps. Return the smallest number of moves.",
      [["n", "int", whole(1, 9, 30)]],
      "int",
      (n) => 2 ** n - 1,
      "To move the largest ring, all others must first go to C.",
      "Twice the moves for n - 1 rings, plus one.",
    ),
    mk<[number]>(
      "hanoi-moves",
      "The Towers: Show the Moves",
      "medium",
      "`n` rings of different sizes lie on rod A, the largest at the bottom. Move them all to rod B, one at a time, never a larger one onto a smaller one; rod C helps. Return the shortest list of moves, such as `AB` for a move from A to B.",
      [["n", "int", whole(1, 4, 10)]],
      "string[]",
      (n) => move(n, "A", "B", "C"),
      "Move n - 1 from A to C, the largest from A to B, then n - 1 from C to B.",
      "The three rods change their roles in each call.",
    ),
    mk<[number]>(
      "gray",
      "One Bit at a Time",
      "medium",
      "Return the numbers from 0 to 2^`n` - 1 in this order: the list for n - 1, then the same list backwards with 2^(n - 1) added to each. For n = 0 it's `[0]`. Neighbours then differ in a single bit.",
      [["n", "int", whole(1, 3, 9)]],
      "int[]",
      gray,
      "Call yourself once and use the result twice.",
      "Going backwards keeps the neighbours in the middle one bit apart.",
    ),
    mk<[number]>(
      "brackets",
      "All Balanced Brackets",
      "medium",
      "Return all balanced texts with `n` pairs of round brackets, in any order.",
      [["n", "int", whole(1, 3, 7)]],
      "string[]",
      (n) => paren(n, n),
      "Pass on how many opening and closing ones are left.",
      "You may close only when more closing than opening ones are left.",
      { any: "order", module: 2, tags: ["backtracking", "brackets"] },
    ),
    mk<[number, number]>(
      "grammar",
      "The K-th Symbol",
      "medium",
      "Row 1 is `0`. In each next row every 0 becomes 01 and every 1 becomes 10. Return symbol `k` of row `n`, both counted from 1.",
      [
        ["n", "int", whole(1, 5, 25)],
        ["k", "int", whole(1, 16, 9999999)],
      ],
      "int",
      kth,
      "Symbol k comes from symbol k / 2, rounded up, of the row above.",
      "An odd k is the same as its parent, an even one the opposite.",
      { fit: ([n, k]) => [n, ((k - 1) % 2 ** (n - 1)) + 1] },
    ),
    mk<[number]>(
      "mirror",
      "The Mirror Text",
      "medium",
      "S(1) is `0`. S(i) is S(i - 1), then `1`, then S(i - 1) backwards with 0 and 1 swapped. Return S(`n`).",
      [["n", "int", whole(1, 4, 9)]],
      "string",
      flip,
      "Call yourself once and use the result twice.",
      "First backwards, then swapped, or the other way round: it's the same.",
    ),
    mk<[number, number]>(
      "euclid",
      "Common Divisor, Calling Itself",
      "easy",
      "Return the largest number that divides both `a` and `b`, without a loop.",
      [
        ["a", "int", whole(1, 90, 99999)],
        ["b", "int", whole(1, 90, 99999)],
      ],
      "int",
      gcd,
      "gcd(a, b) is gcd(b, a mod b).",
      "gcd(a, 0) is a.",
    ),
    mk<[number, number]>(
      "choose",
      "How Many Teams?",
      "medium",
      "Return in how many ways you can choose `k` of `n` people, as the remainder by 1,000,003.",
      [
        ["n", "int", whole(1, 12, 200)],
        ["k", "int", whole(0, 6, 200)],
      ],
      "int",
      (n, k) => {
        let row = [1];
        for (let i = 0; i < n; i += 1)
          row = [1, ...row.slice(1).map((v, j) => (v + (row[j] ?? 0)) % M), 1];
        return row[k] ?? 0;
      },
      "One person: either she's in the team, or she isn't.",
      "C(n, k) = C(n - 1, k - 1) + C(n - 1, k). Remember what you've worked out.",
      { aim: "O(n × k)" },
    ),
    mk<[string]>(
      "case",
      "Large or Small",
      "medium",
      "Each letter of `s` may become a capital or stay small; digits stay. Return all texts you can get, in any order.",
      [
        [
          "s",
          "string",
          made(
            "1 to 8 small letters and digits",
            (r) => r.many(r.int(2, 4), () => r.pick([..."ab1c2"])).join(""),
            ["1", "a"],
          ),
        ],
      ],
      "string[]",
      (s) =>
        [...s].reduce<string[]>(
          (o, c) => o.flatMap((t) => (/[a-z]/.test(c) ? [t + c, t + c.toUpperCase()] : [t + c])),
          [""],
        ),
      "Two ways for a letter, one for a digit.",
      "The number of texts doubles with each letter.",
      { any: "order", module: 2, tags: ["backtracking", "strings"] },
    ),
    mk<[string]>(
      "phone",
      "Words From Phone Keys",
      "medium",
      "On a phone 2 is abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv and 9 wxyz. Return all texts that the digits `s` can stand for, in any order.",
      [
        [
          "s",
          "string",
          made(
            "1 to 4 digits from 2 to 9",
            (r, large) => r.many(large ? 4 : r.int(1, 2), () => r.int(2, 9)).join(""),
            ["7", "23"],
          ),
        ],
      ],
      "string[]",
      (s) =>
        [...s].reduce<string[]>(
          (o, c) =>
            o.flatMap((t) =>
              [
                ...(["abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"][Number(c) - 2] ??
                  ""),
              ].map((l) => t + l),
            ),
          [""],
        ),
      "For each letter of the first digit, all texts of the rest.",
      "The number of digits left gets smaller.",
      { any: "order", module: 2, tags: ["backtracking", "strings"] },
    ),
    mk<[string]>(
      "ip",
      "Where Do the Dots Go?",
      "medium",
      "`s` is made of digits. Put in three dots so that it becomes an address: four numbers from 0 to 255 without a 0 in front (0 itself is fine). Return all ways, in any order.",
      [
        [
          "s",
          "string",
          made(
            "4 to 12 digits",
            (r) =>
              r.pick([
                "25525511135",
                "0000",
                "101023",
                "1921681",
                "11111",
                "123456",
                "255255",
                "010010",
                "172162541",
              ]),
            ["1111", "999999999999"],
          ),
        ],
      ],
      "string[]",
      (s) =>
        cuts4(s)
          .filter((p) =>
            p.every(
              (w) => w.length > 0 && w.length < 4 && Number(w) < 256 && String(Number(w)) === w,
            ),
          )
          .map((p) => p.join(".")),
      "Choose one, two or three digits for the next number.",
      "Stop when four numbers are used or nothing is left.",
      { any: "order", module: 3, tags: ["backtracking", "strings"] },
    ),
    mk<[number, number]>(
      "ackermann",
      "Steps of a Staircase",
      "easy",
      "A staircase has `n` steps. You take 1 up to `k` steps at a time. Return in how many ways you can go up, as the remainder by 1,000,003.",
      [
        ["n", "int", whole(1, 9, 500)],
        ["k", "int", whole(1, 4, 9)],
      ],
      "int",
      (n, k) => {
        const w = [1];
        for (let i = 1; i <= n; i += 1) w.push(sum(w.slice(Math.max(0, i - k))) % M);
        return w[n] ?? 0;
      },
      "The last move was 1, 2, … or k steps.",
      "Remember the answers for smaller staircases, or it takes forever.",
      { aim: "O(n × k)" },
    ),
    mk<[number[]]>(
      "flatten",
      "The Largest, Halving",
      "easy",
      "Return the largest number of `nums`: find it in the left half and in the right half by calling yourself, and compare the two.",
      [["nums", "int[]", ints(-40, 90, { small: [4, 8], most: 700 })]],
      "int",
      (l) => Math.max(...l),
      "One number is its own largest.",
      "Split at the middle: neither half may be empty.",
    ),
    mk<[number[]]>(
      "stick",
      "Matchsticks to a Square",
      "hard",
      "Return true if all sticks of the lengths `nums` can be laid to a square. Every stick is used, and none is broken.",
      [
        [
          "nums",
          "int[]",
          made(
            "4 to 12 whole numbers from 1 to 12",
            (r) =>
              r.pick([
                [1, 1, 2, 2, 2],
                [3, 3, 3, 3, 4],
                [2, 2, 2, 2],
                [5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3],
                [4, 3, 1, 2, 2, 4],
                [1, 2, 3, 4, 5, 5],
                [6, 5, 4, 3, 2, 2, 1, 1],
              ]),
            [
              [1, 1, 1, 1],
              [1, 1, 1, 2],
            ],
          ),
        ],
      ],
      "bool",
      (l) => {
        const side = sum(l) / 4;
        if (!Number.isInteger(side)) return false;
        const s = [...l].sort((a, b) => b - a);
        const go = (i: number, w: number[]): boolean =>
          i === s.length ||
          w.some(
            (v, j) =>
              v + (s[i] ?? 0) <= side &&
              w.indexOf(v) === j &&
              go(
                i + 1,
                w.map((x, k) => (k === j ? x + (s[i] ?? 0) : x)),
              ),
          );
        return go(0, [0, 0, 0, 0]);
      },
      "Each side has a quarter of the sum. Put stick after stick onto one of the four sides.",
      "The longest sticks first, and never try two sides that are equally long.",
      { module: 3, tags: ["backtracking"] },
    ),
    mk<[number[], number]>(
      "k-parts",
      "K Equal Heaps",
      "hard",
      "Return true if `nums` can be split into `k` groups with equal sums. Every number is used.",
      [
        [
          "nums",
          "int[]",
          made(
            "1 to 12 whole numbers from 1 to 12",
            (r) =>
              r.pick([
                [4, 3, 2, 3, 5, 2, 1],
                [1, 2, 3, 4],
                [2, 2, 2, 2, 3, 4, 5],
                [1, 1, 1, 1, 2, 2],
                [6, 3, 3, 2, 2, 2],
                [5, 4, 3, 2, 1, 3],
              ]),
            [[1], [2, 2]],
          ),
        ],
        ["k", "int", whole(2, 4, 6)],
      ],
      "bool",
      (l, k) => {
        const side = sum(l) / k;
        if (!Number.isInteger(side)) return false;
        const s = [...l].sort((a, b) => b - a);
        const go = (i: number, w: number[]): boolean =>
          i === s.length ||
          w.some(
            (v, j) =>
              v + (s[i] ?? 0) <= side &&
              w.indexOf(v) === j &&
              go(
                i + 1,
                w.map((x, q) => (q === j ? x + (s[i] ?? 0) : x)),
              ),
          );
        return go(0, Array<number>(k).fill(0));
      },
      "Each group must reach the total divided by k.",
      "The largest numbers first; never try two groups with equal sums.",
      { module: 3, tags: ["backtracking"] },
    ),
    mk<[number[], number]>(
      "min-max",
      "The Fairest Share",
      "hard",
      "`k` children get bags with `nums[i]` sweets; no bag is opened. Return the smallest possible number of sweets for the child with the most.",
      [
        ["nums", "int[]", ints(1, 12, { small: [4, 6], most: 8 })],
        ["k", "int", whole(2, 3, 4)],
      ],
      "int",
      (l, k) => {
        let best = sum(l);
        const go = (i: number, w: number[]) => {
          if (Math.max(...w) >= best) return;
          if (i === l.length) {
            best = Math.max(...w);
            return;
          }
          w.forEach((v, j) => {
            if (w.indexOf(v) === j)
              go(
                i + 1,
                w.map((x, q) => (q === j ? x + (l[i] ?? 0) : x)),
              );
          });
        };
        go(0, Array<number>(k).fill(0));
        return best;
      },
      "Give bag after bag to one of the children.",
      "Stop a try as soon as one child has as many as the best split so far.",
      { module: 3, tags: ["backtracking"] },
    ),
  ];
};
const cuts4 = (s: string): string[][] => {
  const out: string[][] = [];
  for (let a = 1; a < 4; a += 1)
    for (let b = 1; b < 4; b += 1)
      for (let c = 1; c < 4; c += 1)
        out.push([s.slice(0, a), s.slice(a, a + b), s.slice(a + b, a + b + c), s.slice(a + b + c)]);
  return out;
};

export const RECURSION: Family[] = [
  family("dsa_recursion", "Functions that call themselves", simple),
  family("dsa_recursion", "Subsets", chosen),
  family("dsa_recursion", "Texts by rule", written),
  family("dsa_recursion", "Orders", permutations),
  family("dsa_recursion", "Sums from numbers", sumsOf),
  family("dsa_recursion", "Cutting a text", cutting),
  family("dsa_recursion", "Ways through a grid", board),
];
