import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  harder,
  ints,
  made,
  problem,
  sum,
  whole,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const bin = (v: number) => v.toString(2);
const ones = (v: number) => [...bin(v)].filter((b) => b === "1").length;
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/* -------------------------------------------------------------------------------- Numbers by their bits */

type BitRule = {
  id: string;
  name: string;
  that: string;
  ok: (v: number) => boolean;
  level: Difficulty;
  hint: string;
};
const RULES: BitRule[] = [
  {
    id: "power",
    name: "a Power of Two",
    that: "have exactly one 1 in binary",
    ok: (v) => ones(v) === 1,
    level: "easy",
    hint: "`v & (v - 1)` takes away the lowest 1. Is anything left?",
  },
  {
    id: "all-ones",
    name: "Only Ones",
    that: "are written with 1s only in binary, such as 1, 3 and 7",
    ok: (v) => v > 0 && !bin(v).includes("0"),
    level: "easy",
    hint: "v + 1 is then a power of two.",
  },
  {
    id: "even-ones",
    name: "an Even Number of 1s",
    that: "have an even number of 1s in binary",
    ok: (v) => ones(v) % 2 === 0,
    level: "easy",
    hint: "XOR all bits together: 0 means even.",
  },
  {
    id: "two-ones",
    name: "Exactly Two 1s",
    that: "have exactly two 1s in binary",
    ok: (v) => ones(v) === 2,
    level: "easy",
    hint: "Take away the lowest 1, then it must be a power of two.",
  },
  {
    id: "alternate",
    name: "Bits That Alternate",
    that: "have no two equal bits side by side in binary",
    ok: (v) => v > 0 && !/00|11/.test(bin(v)),
    level: "medium",
    hint: "`v ^ (v >> 1)` is then made of 1s only.",
  },
  {
    id: "no-neighbours",
    name: "No Two 1s Side by Side",
    that: "have no two 1s side by side in binary",
    ok: (v) => !bin(v).includes("11"),
    level: "easy",
    hint: "`v & (v >> 1)` is then 0.",
  },
  {
    id: "palindrome",
    name: "a Binary Palindrome",
    that: "read the same backwards in binary",
    ok: (v) => bin(v) === [...bin(v)].reverse().join(""),
    level: "medium",
    hint: "Build the reversed number bit by bit and compare.",
  },
  {
    id: "block",
    name: "All 1s in One Block",
    that: "have all their 1s side by side in binary",
    ok: (v) => /^1+0*$/.test(bin(v)),
    level: "medium",
    hint: "Add the lowest 1 to v: the block turns into a single 1.",
  },
  {
    id: "more-ones",
    name: "More 1s Than 0s",
    that: "have more 1s than 0s in binary",
    ok: (v) => v > 0 && 2 * ones(v) > bin(v).length,
    level: "easy",
    hint: "Count both up to the highest 1.",
  },
  {
    id: "prime-ones",
    name: "a Prime Number of 1s",
    that: "have 2, 3, 5, 7, 11, 13, 17 or 19 1s in binary",
    ok: (v) => [2, 3, 5, 7, 11, 13, 17, 19].includes(ones(v)),
    level: "medium",
    hint: "Count the 1s, then look the count up.",
  },
  {
    id: "third",
    name: "Bit 3 Set",
    that: "have a 1 at bit 3, the one worth 8",
    ok: (v) => Boolean(v & 8),
    level: "easy",
    hint: "`v & (1 << 3)` isn't 0.",
  },
];
const ASKS: {
  id: string;
  name: (n: string) => string;
  text: (t: string) => string;
  kind: "list" | "n";
  returns: "int" | "int[]" | "bool";
  run: (ok: (v: number) => boolean, l: number[], n: number) => JsonValue;
  level: Difficulty;
  how: string;
}[] = [
  {
    id: "count-list",
    name: (n) => `Count: ${n}`,
    text: (t) => `Return how many numbers of \`nums\` ${t}.`,
    kind: "list",
    returns: "int",
    run: (ok, l) => l.filter(ok).length,
    level: "easy",
    how: "One loop over the list.",
  },
  {
    id: "sum-list",
    name: (n) => `Add Up: ${n}`,
    text: (t) => `Return the sum of those numbers of \`nums\` that ${t}.`,
    kind: "list",
    returns: "int",
    run: (ok, l) => sum(l.filter(ok)),
    level: "easy",
    how: "One loop over the list.",
  },
  {
    id: "xor-list",
    name: (n) => `XOR Together: ${n}`,
    text: (t) => `Return the XOR of those numbers of \`nums\` that ${t}, or 0 if there are none.`,
    kind: "list",
    returns: "int",
    run: (ok, l) => l.filter(ok).reduce((a, b) => a ^ b, 0),
    level: "easy",
    how: "Begin with 0: it changes nothing.",
  },
  {
    id: "keep-list",
    name: (n) => `Keep: ${n}`,
    text: (t) => `Return those numbers of \`nums\` that ${t}, in their old order.`,
    kind: "list",
    returns: "int[]",
    run: (ok, l) => l.filter(ok),
    level: "easy",
    how: "One loop over the list.",
  },
  {
    id: "count-n",
    name: (n) => `How Many up to N: ${n}`,
    text: (t) => `Return how many numbers from 1 to \`n\` ${t}.`,
    kind: "n",
    returns: "int",
    run: (ok, _, n) => span(1, n).filter(ok).length,
    level: "medium",
    how: "A loop does it. Can you count without visiting every number?",
  },
  {
    id: "next-n",
    name: (n) => `The Next After N: ${n}`,
    text: (t) => `Return the smallest number greater than \`n\` of this kind: numbers that ${t}.`,
    kind: "n",
    returns: "int",
    run: (ok, _, n) => {
      let v = n + 1;
      while (!ok(v)) v += 1;
      return v;
    },
    level: "medium",
    how: "Count up, or build it from the bits of n.",
  },
  {
    id: "run-list",
    name: (n) => `Longest Row: ${n}`,
    text: (t) =>
      `Return the length of the longest stretch of neighbours in \`nums\` that all ${t}.`,
    kind: "list",
    returns: "int",
    run: (ok, l) => {
      let b = 0,
        r = 0;
      for (const v of l) b = Math.max(b, (r = ok(v) ? r + 1 : 0));
      return b;
    },
    level: "easy",
    how: "Count up while it fits, back to 0 when it doesn't.",
  },
  {
    id: "kth-n",
    name: (n) => `The N-th of Its Kind: ${n}`,
    text: (t) =>
      `Count through the numbers 1, 2, 3 and so on, and stop at those that ${t}. Return the \`n\`-th one.`,
    kind: "n",
    returns: "int",
    run: (ok, _, n) => {
      let v = 0;
      for (let k = 0; k < n;) if (ok((v += 1))) k += 1;
      return v;
    },
    level: "medium",
    how: "Count up first. Then ask whether you can build the n-th one from the bits of n.",
  },
  {
    id: "sum-n",
    name: (n) => `Sum up to N: ${n}`,
    text: (t) => `Return the sum of all numbers from 1 to \`n\` that ${t}.`,
    kind: "n",
    returns: "int",
    run: (ok, _, n) => sum(span(1, n).filter(ok)),
    level: "medium",
    how: "A loop does it. Can you add without visiting every number?",
  },
  {
    id: "is-n",
    name: (n) => `Does N Have It: ${n}?`,
    text: (t) => `Return true if \`n\` is one of the numbers that ${t}.`,
    kind: "n",
    returns: "bool",
    run: (ok, _, n) => ok(n),
    level: "easy",
    how: "No loop over the bits is needed.",
  },
];
const byBits = (): Problem[] =>
  RULES.flatMap((rule) =>
    ASKS.map((ask) => {
      const like = {
        say: "1 to 1,000 whole numbers from 0 to 1,023",
        small: (r: {
          many: <T>(n: number, f: () => T) => T[];
          int: (a: number, b: number) => number;
          pick: <T>(l: readonly T[]) => T;
        }) =>
          r.many(r.int(6, 9), () =>
            r.int(0, 1) ? r.int(0, 31) : r.pick(span(0, 63).filter(rule.ok)),
          ),
        big: (r: {
          many: <T>(n: number, f: () => T) => T[];
          int: (a: number, b: number) => number;
        }) => r.many(1000, () => r.int(0, 1023)),
        edges: [[0], [1], [8, 5]],
      };
      const base = {
        slug: `bit-${rule.id}-${ask.id}`,
        title: ask.name(rule.name.replace(/^./, (c) => c.toUpperCase())),
        level: harder(ask.level, rule.level),
        module: 1 as const,
        tags: ["bits"],
        text: ask.text(rule.that),
        name: "solve",
        returns: ask.returns,
        hints: ["Write a few of the numbers in binary under each other.", rule.hint, ask.how] as [
          string,
          string,
          string,
        ],
        mistake: "Forgetting that `&` binds weaker than `==` in many languages: use brackets.",
        aim: ask.kind === "list" ? "O(n)" : ask.id === "is-n" ? "O(1)" : "O(n) or better",
      };
      return ask.kind === "list"
        ? problem<[number[]]>({
            ...base,
            params: [["nums", "int[]", like as Gen<number[]>]],
            solve: (l) => ask.run(rule.ok, l, 0),
          })
        : problem<[number]>({
            ...base,
            params: [
              [
                "n",
                "int",
                ask.id === "kth-n"
                  ? whole(
                      1,
                      9,
                      ["power", "all-ones"].includes(rule.id)
                        ? 18
                        : rule.id === "alternate"
                          ? 18
                          : 60,
                    )
                  : ask.id === "is-n"
                    ? made(
                        "a whole number from 1 to 10,00,000",
                        (r) =>
                          r.int(0, 1) ? r.pick(span(1, 255).filter(rule.ok)) : r.int(1, 1000),
                        [1, 6],
                      )
                    : whole(1, 60, 4000),
              ],
            ],
            solve: (n) => ask.run(rule.ok, [], n),
          });
    }),
  );

/* ---------------------------------------------------------------------------------- Changing single bits */

const single = (): Problem[] => {
  const n = whole(1, 200, 1000000);
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (v: number) => number | string,
    hint: string,
    returns: "int" | "string" = "int",
    gen: Gen<number> = n,
  ) =>
    problem<[number]>({
      slug: `bit-one-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["bits"],
      text,
      name: "solve",
      params: [["n", "int", gen]],
      returns,
      solve: run,
      hints: [
        "Write n in binary, and the result under it. Which bits change?",
        hint,
        "Then find one line without a loop, if there is one.",
      ],
      mistake: "Forgetting brackets around a shift: `1 << k - 1` is `1 << (k - 1)`.",
      aim: "O(1) or O(number of bits)",
    });
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (v: number, k: number) => number | boolean,
    hint: string,
    k: [number, number, number] = [0, 6, 19],
    names = "k",
  ) =>
    problem<[number, number]>({
      slug: `bit-at-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["bits"],
      text,
      name: "solve",
      params: [
        ["n", "int", n],
        [names, "int", whole(...k)],
      ],
      returns: typeof run(5, 1) === "boolean" ? "bool" : "int",
      solve: run,
      hints: [
        "Write n in binary, and the result under it. Which bits change?",
        hint,
        "Bit 0 is the lowest one, worth 1.",
      ],
      mistake: "Counting the bits from 1.",
      aim: "O(1)",
    });
  const rev = (v: number, w: number) =>
    parseInt([...bin(v).padStart(w, "0").slice(-w)].reverse().join(""), 2);
  const rot = (v: number, k: number, w: number) => ((v << k) | (v >> (w - k))) & (2 ** w - 1);
  const byte = whole(0, 255);
  return [
    two(
      "read",
      "Read a Bit",
      "easy",
      "Return bit `k` of `n`, 0 or 1.",
      (v, k) => (v >> k) & 1,
      "Shift it to the lowest place, then take `& 1`.",
    ),
    two(
      "set",
      "Set a Bit",
      "easy",
      "Return `n` with bit `k` set to 1.",
      (v, k) => v | (1 << k),
      "OR with a number that has only this bit.",
    ),
    two(
      "clear",
      "Clear a Bit",
      "easy",
      "Return `n` with bit `k` set to 0.",
      (v, k) => v & ~(1 << k),
      "AND with a number that has every bit but this one.",
    ),
    two(
      "flip",
      "Flip a Bit",
      "easy",
      "Return `n` with bit `k` turned over: 0 becomes 1, 1 becomes 0.",
      (v, k) => v ^ (1 << k),
      "XOR with a number that has only this bit.",
    ),
    two(
      "is-set",
      "Is the Bit Set?",
      "easy",
      "Return true if bit `k` of `n` is 1.",
      (v, k) => Boolean((v >> k) & 1),
      "Shift, then look at the lowest bit.",
    ),
    two(
      "low-ones",
      "The Lowest K Bits",
      "easy",
      "Return the number made of the lowest `k` bits of `n`.",
      (v, k) => v & ((1 << k) - 1),
      "`(1 << k) - 1` has exactly k ones.",
    ),
    two(
      "clear-low",
      "Without the Lowest K Bits",
      "easy",
      "Return `n` with its lowest `k` bits set to 0.",
      (v, k) => (v >> k) << k,
      "Shift them out and shift back.",
    ),
    two(
      "set-low",
      "Fill the Lowest K Bits",
      "easy",
      "Return `n` with its lowest `k` bits set to 1.",
      (v, k) => v | ((1 << k) - 1),
      "`(1 << k) - 1` has exactly k ones.",
    ),
    two(
      "flip-low",
      "Flip the Lowest K Bits",
      "easy",
      "Return `n` with its lowest `k` bits turned over.",
      (v, k) => v ^ ((1 << k) - 1),
      "XOR with k ones.",
    ),
    two(
      "round-down",
      "Down to a Multiple of 2ᵏ",
      "easy",
      "Return the largest multiple of 2 to the power of `k` that isn't greater than `n`.",
      (v, k) => (v >> k) << k,
      "Such multiples end with k zeros.",
    ),
    two(
      "remainder",
      "Remainder by 2ᵏ",
      "easy",
      "Return the remainder of `n` when divided by 2 to the power of `k`, without a division.",
      (v, k) => v & ((1 << k) - 1),
      "The remainder is what the lowest k bits say.",
    ),
    two(
      "kth-one",
      "Where's the K-th 1?",
      "medium",
      "Return the place of the `k`-th 1 of `n`, counted from the lowest bit; the lowest 1 is the first, and places count from 0. If there are fewer, return -1.",
      (v, k) => {
        const at = span(0, 20).filter((b) => (v >> b) & 1);
        return at[k - 1] ?? -1;
      },
      "Take away the lowest 1 k - 1 times.",
      [1, 5, 20],
    ),
    two(
      "rotate",
      "Rotate a Byte",
      "medium",
      "Take the lowest 8 bits of `n`. Move them `k` places to the left; bits that fall off come back on the right. Return the result.",
      (v, k) => rot(v & 255, k, 8),
      "Two shifts, joined with OR, then `& 255`.",
      [0, 7, 7],
    ),
    two(
      "swap-bits",
      "Swap Bit 0 With Bit K",
      "medium",
      "Return `n` after bit 0 and bit `k` have changed places.",
      (v, k) => {
        const d = (v ^ (v >> k)) & 1;
        return v ^ (d | (d << k));
      },
      "If they're equal, nothing changes. Otherwise flip both.",
    ),
    one(
      "lowest",
      "The Lowest 1",
      "easy",
      "Return the value of the lowest 1 of `n`: 1, 2, 4, 8 and so on.",
      (v) => v & -v,
      "`n & -n` does it: -n flips everything above the lowest 1.",
    ),
    one(
      "drop-lowest",
      "Without Its Lowest 1",
      "easy",
      "Return `n` with its lowest 1 turned to 0.",
      (v) => v & (v - 1),
      "What does n - 1 look like in binary?",
    ),
    one(
      "highest",
      "The Highest 1",
      "easy",
      "Return the value of the highest 1 of `n`: the largest power of two that isn't greater than `n`.",
      (v) => 2 ** (bin(v).length - 1),
      "Shift a 1 to the left while it still fits.",
    ),
    one(
      "next-power",
      "The Next Power of Two",
      "easy",
      "Return the smallest power of two that isn't less than `n`.",
      (v) => 2 ** Math.ceil(Math.log2(v)),
      "Fill everything below the highest 1 of n - 1 with ones, then add 1.",
    ),
    one(
      "count",
      "Count the 1s",
      "easy",
      "Return how many 1s `n` has in binary.",
      ones,
      "Take away the lowest 1 until nothing is left.",
    ),
    one(
      "count-zeros",
      "Count the 0s",
      "easy",
      "Return how many 0s `n` has in binary, without zeros in front.",
      (v) => bin(v).length - ones(v),
      "The length minus the 1s.",
    ),
    one(
      "length",
      "How Many Bits?",
      "easy",
      "Return how many binary digits `n` has.",
      (v) => bin(v).length,
      "Shift right until nothing is left.",
    ),
    one(
      "trailing",
      "Zeros at the End",
      "easy",
      "Return how many 0s stand at the end of `n` in binary.",
      (v) => bin(v & -v).length - 1,
      "How often can you halve it?",
    ),
    one(
      "complement",
      "Turn Every Bit Over",
      "easy",
      "Return `n` with every one of its binary digits turned over. `5` is `101`, so it gives `010`, which is 2.",
      (v) => v ^ (2 ** bin(v).length - 1),
      "XOR with as many ones as n has digits.",
    ),
    one(
      "swap-pairs",
      "Swap Neighbouring Bits",
      "medium",
      "Swap bit 0 with bit 1, bit 2 with bit 3, and so on. Return the result.",
      (v) => ((v & 0x55555) << 1) | ((v >> 1) & 0x55555),
      "Take the even and the odd places apart with a mask, shift both, and join.",
    ),
    one(
      "reverse-8",
      "A Byte Backwards",
      "easy",
      "Return `n`, a number with 8 binary digits, with its digits in the opposite order.",
      (v) => rev(v, 8),
      "The result times 2, plus the lowest bit of n. Eight times.",
      "int",
      byte,
    ),
    one(
      "reverse-16",
      "Sixteen Bits Backwards",
      "easy",
      "Write `n` with 16 binary digits and turn their order round. Return the result.",
      (v) => rev(v, 16),
      "The result times 2, plus the lowest bit of n. Sixteen times.",
      "int",
      whole(0, 65535),
    ),
    one(
      "swap-halves",
      "Swap the Halves of a Byte",
      "easy",
      "`n` has 8 binary digits. Swap its upper and its lower four. Return the result.",
      (v) => rot(v, 4, 8),
      "Shift one half left, the other right, and join.",
      "int",
      byte,
    ),
    one(
      "gray",
      "Gray Code",
      "medium",
      "Return `n` XOR `n` shifted right by one. Two neighbouring numbers then differ in a single bit.",
      (v) => v ^ (v >> 1),
      "It's one line.",
    ),
    one(
      "ungray",
      "Back From Gray Code",
      "medium",
      "`n` was made from some v as v XOR (v shifted right by one). Return v.",
      (v) => {
        let r = 0;
        for (let x = v; x; x >>= 1) r ^= x;
        return r;
      },
      "XOR n with all its shifts to the right.",
    ),
    one(
      "gap",
      "The Longest Gap",
      "easy",
      "Return the largest distance between two neighbouring 1s of `n`, or 0 if it has fewer than two. In `1001` it's 3.",
      (v) => {
        const at = span(0, 20).filter((b) => (v >> b) & 1);
        return Math.max(0, ...at.slice(1).map((x, i) => x - (at[i] ?? 0)));
      },
      "Remember where the last 1 stood.",
    ),
    one(
      "longest-run",
      "The Longest Row of 1s",
      "easy",
      "Return the length of the longest row of 1s in `n`.",
      (v) =>
        Math.max(
          ...bin(v)
            .split("0")
            .map((x) => x.length),
        ),
      "`n &= n << 1` shortens every row by one. How often until nothing is left?",
    ),
    one(
      "flip-one",
      "One Bit for the Longest Row",
      "medium",
      "You may turn one 0 of `n` into a 1, also one in front of it. Return the length of the longest row of 1s you can get.",
      (v) =>
        Math.max(
          ...span(0, 21).map((b) =>
            Math.max(
              ...bin(v | (1 << b))
                .split("0")
                .map((x) => x.length),
            ),
          ),
        ),
      "The row before the last 0 and the one after it, plus one.",
    ),
    one(
      "next-same",
      "The Next With as Many 1s",
      "hard",
      "Return the smallest number greater than `n` with as many 1s in binary.",
      (v) => {
        let w = v + 1;
        while (ones(w) !== ones(v)) w += 1;
        return w;
      },
      "Move the lowest block: its highest 1 goes one place up, the others go down to the end.",
      "int",
      whole(1, 200, 60000),
    ),
    one(
      "steps",
      "Down to Zero",
      "easy",
      "If `n` is even, halve it; if it's odd, take 1 away. Return how many steps it takes to reach 0.",
      (v) => bin(v).length - 1 + ones(v),
      "Each 1 costs a step, and each shift too.",
    ),
    one(
      "steps-one",
      "The Fastest Way to 1",
      "medium",
      "If `n` is even, halve it; if it's odd, add 1 or take 1 away, as you like. Return the fewest steps to reach 1.",
      (v) => {
        const go = (x: number): number =>
          x === 1 ? 0 : x % 2 ? 1 + Math.min(go(x + 1), go(x - 1)) : 1 + go(x / 2);
        return go(v);
      },
      "At an odd number, look at the two lowest bits: `11` wants to go up, except for 3.",
      "int",
      whole(1, 200, 4000),
    ),
    one(
      "base-minus-two",
      "Base Minus Two",
      "medium",
      "Return `n` in base -2 as a text: digits 0 and 1 for the values 1, -2, 4, -8, 16 and so on.",
      (v) => {
        let x = v,
          s = "";
        while (x) {
          const r = ((x % 2) + 2) % 2;
          s = r + s;
          x = (x - r) / -2;
        }
        return s || "0";
      },
      "Remainder by 2, then divide by -2; the remainder is never negative.",
      "string",
    ),
    one(
      "binary-text",
      "Write It in Binary",
      "easy",
      "Return `n` in binary, as a text.",
      bin,
      "The lowest bit is the last digit.",
      "string",
    ),
    one(
      "ones-to-n",
      "All 1s From 0 to N",
      "medium",
      "Return how many 1s the binary numbers from 0 to `n` have together.",
      (v) => sum(span(0, v).map(ones)),
      "ones(v) = ones(v / 2) + v mod 2. Or count each bit on its own: it repeats regularly.",
      "int",
      whole(1, 60, 5000),
    ),
    one(
      "xor-to-n",
      "XOR of 1 to N",
      "medium",
      "Return 1 XOR 2 XOR … XOR `n`.",
      (v) => [v, 1, v + 1, 0][v % 4] ?? 0,
      "Write down the first eight results: they repeat every four.",
    ),
    problem<[number]>({
      slug: "bit-one-list-ones",
      title: "Count the 1s of Everyone",
      level: "easy",
      module: 1,
      tags: ["bits", "dynamic programming"],
      text: "Return a list with, for each number from 0 to `n`, how many 1s it has in binary.",
      name: "solve",
      params: [["n", "int", whole(1, 12, 1000)]],
      returns: "int[]",
      solve: (v) => span(0, v).map(ones),
      hints: [
        "Use what you already know about smaller numbers.",
        "v has the 1s of v / 2, plus its lowest bit.",
        "So each answer takes one step.",
      ],
      mistake: "Counting every number from the start.",
      aim: "O(n)",
    }),
    ...(
      [
        [
          "and",
          "AND of a Range",
          "AND",
          (a: number, b: number) => span(a, b).reduce((x, y) => x & y),
          "Only the beginning that both share stays: shift both right until they're equal.",
        ],
        [
          "or",
          "OR of a Range",
          "OR",
          (a: number, b: number) => span(a, b).reduce((x, y) => x | y),
          "From the first bit where they differ, everything becomes 1.",
        ],
        [
          "xor",
          "XOR of a Range",
          "XOR",
          (a: number, b: number) => span(a, b).reduce((x, y) => x ^ y),
          "XOR of 1 to b, XOR of 1 to a - 1: what's in both cancels out.",
        ],
        [
          "hamming",
          "How Many Bits Differ?",
          "",
          (a: number, b: number) => ones(a ^ b),
          "XOR leaves a 1 wherever they differ.",
        ],
        [
          "add",
          "Add Without Plus",
          "",
          (a: number, b: number) => a + b,
          "XOR adds without carrying; AND, shifted left, is the carry. Repeat until there's no carry.",
        ],
        [
          "minus",
          "Subtract Without Minus",
          "",
          (a: number, b: number) => b - a,
          "XOR subtracts without borrowing; `~b & a`, shifted left, is what's borrowed.",
        ],
        [
          "times",
          "Multiply With Shifts",
          "",
          (a: number, b: number) => a * b,
          "For each 1 of one number, add the other, shifted.",
        ],
      ] as [string, string, string, (a: number, b: number) => number, string][]
    ).map(([id, name, op, run, hint]) =>
      problem<[number, number]>({
        slug: `bit-two-${id}`,
        title: name,
        level: ["and", "or", "xor", "minus"].includes(id) ? "medium" : "easy",
        module: 1,
        tags: ["bits"],
        text: op
          ? `Return the ${op} of all whole numbers from \`a\` to \`b\`, both included.`
          : id === "hamming"
            ? "Return at how many places the binary numbers `a` and `b` differ."
            : id === "add"
              ? "Return `a + b` without using `+` or `-` on numbers."
              : id === "minus"
                ? "Return `b - a` without using `+` or `-` on numbers. `a` isn't greater than `b`."
                : "Return `a * b` without using `*`.",
        name: "solve",
        params: [
          ["a", "int", whole(1, 60, id === "times" ? 4000 : 20000)],
          ["b", "int", whole(5, 90, id === "times" ? 4000 : 20000)],
        ],
        returns: "int",
        fit: ([a, b]) => (a <= b ? [a, b] : [b, a]),
        solve: run,
        hints: ["Write both in binary under each other.", hint, "Test two equal numbers."],
        mistake: "Looping over the whole range when a few shifts are enough.",
        aim: "O(number of bits)",
      }),
    ),
  ];
};

/* ----------------------------------------------------------------------------------- Lists and single numbers */

const alone = (): Problem[] => {
  const group = (
    id: string,
    name: string,
    level: Difficulty,
    others: number,
    me: number,
    hint: string,
  ) =>
    problem<[number[]]>({
      slug: `bit-alone-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["bits", "xor"],
      text: `In \`nums\` every number stands ${["", "once", "twice", "three times", "four times", "five times"][others]}, except one that stands ${["", "once", "twice", "three times"][me]}. Return that one.`,
      name: "single",
      params: [
        [
          "nums",
          "int[]",
          made(
            `1 to 600 whole numbers from 0 to 5,000`,
            (r, large) => {
              const u = r.shuffle(span(0, large ? 5000 : 30)).slice(0, large ? 80 : r.int(2, 3));
              return r.shuffle(u.flatMap((v, i) => Array<number>(i ? others : me).fill(v)));
            },
            [
              Array<number>(me).fill(7),
              [...Array<number>(me).fill(0), ...Array<number>(others).fill(5)],
            ],
          ),
        ],
      ],
      returns: "int",
      solve: (l) => l.find((v) => l.filter((x) => x === v).length === me) ?? 0,
      hints: [
        "A map of counts works. Can you do it with a few numbers of memory?",
        hint,
        "Go bit by bit if XOR alone isn't enough.",
      ],
      mistake: "Sorting, which costs more than one walk.",
      aim: "O(n), without extra memory",
    });
  const list = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "bool",
    run: (l: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]> = ints(0, 31, { small: [4, 7], most: 200 }),
  ) =>
    problem<[number[]]>({
      slug: `bit-list-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["bits"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns,
      solve: run,
      hints: [
        "Think of one bit at a time: how does it behave in the whole list?",
        hint,
        "Up to 31 bits, one walk for each.",
      ],
      mistake: "Comparing every pair when one walk for each bit is enough.",
      aim: "O(n × number of bits)",
    });
  const pairs = (l: number[]) => l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b] as const));
  const two: Gen<number[]> = made(
    "2 to 600 whole numbers from 0 to 5,000",
    (r, large) => {
      const u = r.shuffle(span(0, large ? 5000 : 30)).slice(0, large ? 200 : r.int(4, 5));
      return r.shuffle(u.flatMap((v, i) => (i < 2 ? [v] : [v, v])));
    },
    [[1, 2]],
  );
  const OPS: [string, string, (a: number, b: number) => number][] = [
    ["xor", "XOR", (a, b) => a ^ b],
    ["and", "AND", (a, b) => a & b],
    ["or", "OR", (a, b) => a | b],
  ];
  const PASK: [string, string, string, (p: number[]) => number, string][] = [
    [
      "max",
      "The Largest",
      "Return the largest result, or 0 if there's no pair.",
      (p) => Math.max(0, ...p),
      "Build the answer from the highest bit down: can this bit be 1?",
    ],
    [
      "min",
      "The Smallest",
      "Return the smallest result, or 0 if there's no pair.",
      (p) => (p.length ? Math.min(...p) : 0),
      "For XOR, the closest numbers stand side by side after sorting.",
    ],
    [
      "sum",
      "The Sum of Every",
      "Return the sum of all results.",
      sum,
      "For each bit: how many pairs have it? Count the numbers with a 1 there.",
    ],
    [
      "even",
      "How Many Even:",
      "Return how many results are even.",
      (p) => p.filter((v) => v % 2 === 0).length,
      "Only the lowest bit matters.",
    ],
    [
      "power",
      "How Many Powers of Two:",
      "Return how many results are a power of two.",
      (p) => p.filter((v) => ones(v) === 1).length,
      "A map of what came before; try every power as the result.",
    ],
    [
      "zero",
      "How Many Zero:",
      "Return how many results are 0.",
      (p) => p.filter((v) => v === 0).length,
      "When is the result 0? Say it in words first.",
    ],
  ];
  const subs = (l: number[]) =>
    l.flatMap((_, i) => l.slice(i).map((_, d) => l.slice(i, i + d + 1)));
  const SASK: [string, string, string, (p: number[]) => number, string][] = [
    [
      "max",
      "Largest",
      "Return the largest result.",
      (p) => Math.max(...p),
      "Keep the results for all stretches that end here: there are few different ones for AND and OR.",
    ],
    [
      "distinct",
      "Different",
      "Return how many different results there are.",
      (p) => new Set(p).size,
      "Keep the set of results for stretches that end here.",
    ],
    [
      "sum",
      "Add Up All",
      "Return the sum of all results.",
      sum,
      "Bit by bit: in how many stretches is it 1?",
    ],
    [
      "odd",
      "Odd",
      "Return how many results are odd.",
      (p) => p.filter((v) => v % 2).length,
      "Only the lowest bits matter.",
    ],
  ];
  return [
    group("twice", "The One That's Alone", "easy", 2, 1, "XOR of a number with itself is 0."),
    group(
      "three",
      "Alone Among Triples",
      "medium",
      3,
      1,
      "For each bit, count the 1s and take the remainder by 3.",
    ),
    group("four", "Alone Among Fours", "easy", 4, 1, "Four is even, so XOR still does it."),
    group("five", "Alone Among Fives", "medium", 5, 1, "For each bit, the count's remainder by 5."),
    group(
      "three-two",
      "A Pair Among Triples",
      "medium",
      3,
      2,
      "The remainder by 3 is 2 where the number has a 1.",
    ),
    group("odd", "Three Among Pairs", "easy", 2, 3, "Three is odd: XOR leaves it."),
    list(
      "two-alone",
      "Two That Are Alone",
      "medium",
      "Every number stands twice in `nums`, except two that stand once. Return those two, the smaller first.",
      "int[]",
      (l) => l.filter((v) => l.indexOf(v) === l.lastIndexOf(v)).sort((a, b) => a - b),
      "The XOR of everything is the XOR of the two. A bit that's 1 there splits the list into two groups.",
      two,
    ),
    list(
      "missing",
      "The Missing One, With XOR",
      "easy",
      "`nums` holds all numbers from 0 to n except one. Return the missing one.",
      "int",
      (l) => span(0, l.length).find((v) => !l.includes(v)) ?? 0,
      "XOR all indexes and all numbers.",
      made(
        "n different numbers from 0 to n, n up to 600",
        (r, large) => r.shuffle(span(0, large ? 600 : r.int(4, 7))).slice(1),
        [[0], [1]],
      ),
    ),
    list(
      "total-hamming",
      "All Differences Together",
      "medium",
      "Return the number of bits in which two numbers differ, added up over all pairs of `nums`.",
      "int",
      (l) => sum(pairs(l).map(([a, b]) => ones(a ^ b))),
      "For each bit: ones times zeros.",
    ),
    list(
      "max-and-count",
      "The Largest AND of Many",
      "medium",
      "Choose some numbers of `nums`, at least one, so that their AND isn't 0. Return the most you can choose.",
      "int",
      (l) => Math.max(0, ...span(0, 9).map((b) => l.filter((v) => (v >> b) & 1).length)),
      "They must share a bit. Count for each bit.",
    ),
    list(
      "or-size",
      "The Shortest Stretch With the Full OR",
      "medium",
      "Return the length of the shortest stretch of `nums` whose OR equals the OR of the whole list.",
      "int",
      (l) => {
        const all = l.reduce((a, b) => a | b, 0);
        return Math.min(
          ...subs(l)
            .filter((s) => s.reduce((a, b) => a | b, 0) === all)
            .map((s) => s.length),
        );
      },
      "Remember for each bit where it was seen last.",
      ints(0, 15, { small: [4, 7], most: 90 }),
    ),
    list(
      "subset-xor",
      "XOR of All Choices",
      "medium",
      "For every choice of numbers from `nums`, the empty one too, take the XOR. Return the sum of all these results.",
      "int",
      (l) => l.reduce((a, b) => a | b, 0) * 2 ** (l.length - 1),
      "Each bit that's set anywhere is set in exactly half of all choices.",
      ints(0, 15, { small: [2, 4], most: 12 }),
    ),
    list(
      "subset-or",
      "How Many Choices Reach the Largest OR?",
      "medium",
      "Return how many choices of places of `nums` have the largest possible OR.",
      "int",
      (l) => {
        const top = l.reduce((a, b) => a | b, 0);
        return span(0, 2 ** l.length - 1).filter(
          (m) => l.reduce((a, v, i) => ((m >> i) & 1 ? a | v : a), 0) === top,
        ).length;
      },
      "The largest OR is that of all numbers. Go through all masks.",
      ints(1, 7, { small: [2, 5], most: 10 }),
    ),
    list(
      "words",
      "No Letter in Common",
      "medium",
      "Each number of `nums` stands for a set: bit i says whether i is in it. Return the largest product of the sizes of two sets that share nothing, or 0.",
      "int",
      (l) =>
        Math.max(
          0,
          ...pairs(l)
            .filter(([a, b]) => !(a & b))
            .map(([a, b]) => ones(a) * ones(b)),
        ),
      "Two sets share nothing when their AND is 0.",
    ),
    list(
      "sort",
      "Sort by the Number of 1s",
      "easy",
      "Return `nums` sorted by how many 1s each has in binary; equal counts by value.",
      "int[]",
      (l) => [...l].sort((a, b) => ones(a) - ones(b) || a - b),
      "Pairs of count and value.",
    ),
    list(
      "prefix",
      "Divisible by 5 So Far",
      "easy",
      "`nums` holds binary digits. Return for each beginning of the list, read as a binary number, its remainder by 5.",
      "int[]",
      (l) => {
        let r = 0;
        return l.map((v) => (r = (2 * r + v) % 5));
      },
      "The remainder so far times 2, plus the new digit.",
      ints(0, 1, { small: [5, 8], most: 500 }),
    ),
    ...OPS.flatMap(([id, name, f]) =>
      PASK.map(([ask, title, text, run, hint]) =>
        list(
          `pair-${id}-${ask}`,
          `${title} ${name} of Two`,
          ask === "max" || ask === "sum" ? "hard" : "medium",
          `Take the ${name} of every pair of numbers at different places in \`nums\`. ${text}`,
          "int",
          (l) => run(pairs(l).map(([a, b]) => f(a, b))),
          hint,
        ),
      ),
    ),
    ...OPS.flatMap(([id, name, f]) =>
      SASK.map(([ask, title, text, run, hint]) =>
        list(
          `part-${id}-${ask}`,
          `${title} ${ask === "max" ? `${name} of a Stretch` : ask === "sum" ? `${name}s of Stretches` : `${name}s of Stretches`}`,
          "medium",
          `Take the ${name} of every stretch of neighbours in \`nums\`. ${text}`,
          "int",
          (l) => run(subs(l).map((s) => s.reduce(f))),
          hint,
          ints(0, 31, { small: [4, 6], most: 90 }),
        ),
      ),
    ),
    ...OPS.flatMap(([id, name, f]) =>
      RULES.filter((r) => !["even-ones", "third"].includes(r.id)).flatMap((r) => [
        list(
          `kind-${id}-${r.id}-pairs`,
          `Pairs Whose ${name} Has ${r.name.replace(/^./, (c) => c.toUpperCase())}`,
          "medium",
          `Return how many pairs of places i < j there are for which the ${name} of \`nums[i]\` and \`nums[j]\` is one of the numbers that ${r.that}.`,
          "int",
          (l) => pairs(l).filter(([a, b]) => r.ok(f(a, b))).length,
          r.hint,
          ints(1, 31, { small: [5, 7], most: 200 }),
        ),
        list(
          `kind-${id}-${r.id}-parts`,
          `Stretches Whose ${name} Has ${r.name.replace(/^./, (c) => c.toUpperCase())}`,
          "medium",
          `Return how many stretches of neighbours in \`nums\` have as the ${name} of their numbers one of those that ${r.that}.`,
          "int",
          (l) => subs(l).filter((s) => r.ok(s.reduce(f))).length,
          r.hint,
          ints(1, 31, { small: [5, 7], most: 90 }),
        ),
      ]),
    ),
    ...OPS.map(([id, name, f]) =>
      problem<[number[], number]>({
        slug: `bit-part-${id}-k`,
        title: `Stretches With the ${name} K`,
        level: "medium",
        module: 2,
        tags: ["bits", "subarrays"],
        text: `Return how many stretches of neighbours in \`nums\` have \`k\` as the ${name} of their numbers.`,
        name: "solve",
        params: [
          ["nums", "int[]", ints(0, 7, { small: [5, 8], most: 90 })],
          ["k", "int", whole(0, 7)],
        ],
        returns: "int",
        solve: (l, k) => subs(l).filter((s) => s.reduce(f) === k).length,
        hints: [
          "Two loops find them all, in n² steps.",
          id === "xor"
            ? "Running XORs: how often has `running ^ k` come before?"
            : "For each end there are at most as many different results as bits.",
          "Keep a map from result to count for stretches that end here.",
        ],
        mistake: "Forgetting stretches of one number.",
        aim: "O(n × number of bits)",
      }),
    ),
  ];
};

/* -------------------------------------------------------------------------------------------- Masks as sets */

const masks = (): Problem[] => {
  const l = ints(1, 12, { small: [3, 5], most: 14 });
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[], k: number) => number,
    hint: string,
    k: [number, number] = [4, 20],
  ) =>
    problem<[number[], number]>({
      slug: `bit-mask-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["bitmask"],
      text: `A choice is any set of places in \`nums\`, the empty one too. ${text}`,
      name: "solve",
      params: [
        ["nums", "int[]", l],
        ["k", "int", whole(...k)],
      ],
      returns: "int",
      solve: run,
      hints: [
        "A number from 0 to 2ⁿ - 1 is a choice: bit i says whether place i is in it.",
        hint,
        "`(mask >> i) & 1` asks for place i.",
      ],
      mistake: "Looping up to n in place of 2ⁿ.",
      aim: "O(2ⁿ × n)",
    });
  const all = (x: number[]) =>
    span(0, 2 ** x.length - 1).map((m) => x.filter((_, i) => (m >> i) & 1));
  const single = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (x: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]> = l,
  ) =>
    problem<[number[]]>({
      slug: `bit-mask-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["bitmask"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns: "int",
      solve: run,
      hints: [
        "A number from 0 to 2ⁿ - 1 is a choice: bit i says whether place i is in it.",
        hint,
        "The answer for a mask follows from masks with one bit fewer.",
      ],
      mistake: "Trying all orders, n! of them, when 2ⁿ masks are enough.",
      aim: "O(2ⁿ × n)",
    });
  const cost: Gen<number[][]> = {
    say: "a square grid of 2 to 7 rows, costs from 1 to 20",
    small: (r) => {
      const n = r.int(2, 4);
      return r.many(n, () => r.many(n, () => r.int(1, 20)));
    },
    big: (r) => r.many(7, () => r.many(7, () => r.int(1, 20))),
    edges: [
      [[4]],
      [
        [1, 2],
        [3, 4],
      ],
    ],
  };
  const grid = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (g: number[][]) => number,
    hint: string,
  ) =>
    problem<[number[][]]>({
      slug: `bit-mask-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["bitmask", "dynamic programming"],
      text,
      name: "solve",
      params: [["cost", "int[][]", cost]],
      returns: "int",
      solve: run,
      hints: [
        "The order in which things were done doesn't matter, only which are done: that's a mask.",
        hint,
        "2ⁿ masks, each with n next steps.",
      ],
      mistake: "Putting the order into the state.",
      aim: "O(2ⁿ × n²)",
    });
  const assign = (g: number[][], pick: (...v: number[]) => number, start: number) => {
    const memo = new Map<number, number>();
    const go = (r: number, m: number): number => {
      if (r === g.length) return 0;
      const k = memo.get(m);
      if (k !== undefined) return k;
      let b = start;
      (g[r] ?? []).forEach((v, c) => {
        if (!((m >> c) & 1)) b = pick(b, v + go(r + 1, m | (1 << c)));
      });
      memo.set(m, b);
      return b;
    };
    return go(0, 0);
  };
  const tour = (g: number[][], back: boolean) => {
    const n = g.length;
    if (n === 1) return 0;
    const memo = new Map<string, number>();
    const go = (at: number, m: number): number => {
      if (m === 2 ** n - 1) return back ? (g[at]?.[0] ?? 0) : 0;
      const key = `${at},${m}`;
      const k = memo.get(key);
      if (k !== undefined) return k;
      let b = Infinity;
      for (let j = 0; j < n; j += 1)
        if (!((m >> j) & 1)) b = Math.min(b, (g[at]?.[j] ?? 0) + go(j, m | (1 << j)));
      memo.set(key, b);
      return b;
    };
    return go(0, 1);
  };
  return [
    mk(
      "sum",
      "Choices With the Sum K",
      "medium",
      "Return how many choices have the sum `k`.",
      (x, k) => all(x).filter((s) => sum(s) === k).length,
      "Add up the chosen places.",
    ),
    mk(
      "size-sum",
      "The Smallest Choice Worth K",
      "medium",
      "Return the size of the smallest choice with a sum of at least `k`, or -1.",
      (x, k) => {
        const c = all(x)
          .filter((s) => sum(s) >= k)
          .map((s) => s.length);
        return c.length ? Math.min(...c) : -1;
      },
      "Count the 1s of the mask.",
    ),
    mk(
      "closest",
      "The Sum Closest to K",
      "medium",
      "Return the sum of a choice that's closest to `k`; if two are equally close, the smaller one.",
      (x, k) =>
        all(x)
          .map(sum)
          .sort((a, b) => Math.abs(a - k) - Math.abs(b - k) || a - b)[0] ?? 0,
      "Compare every sum.",
    ),
    mk(
      "xor",
      "Choices With the XOR K",
      "medium",
      "Return how many choices have the XOR `k`. The empty one has the XOR 0.",
      (x, k) => all(x).filter((s) => s.reduce((a, b) => a ^ b, 0) === k).length,
      "XOR the chosen places.",
      [0, 15],
    ),
    mk(
      "spread",
      "Balanced Choices",
      "medium",
      "Return how many choices have at least two numbers and a difference of at most `k` between their largest and their smallest.",
      (x, k) => all(x).filter((s) => s.length > 1 && Math.max(...s) - Math.min(...s) <= k).length,
      "Track the largest and the smallest.",
      [1, 6],
    ),
    single(
      "split",
      "The Fairest Halves",
      "medium",
      "Split `nums` into two groups; one may be empty. Return the smallest possible difference between their sums.",
      (x) => Math.min(...all(x).map((s) => Math.abs(sum(x) - 2 * sum(s)))),
      "The other group has what's left of the total.",
    ),
    single(
      "order",
      "Good Orders",
      "hard",
      "`nums[i]` is a limit from 1 to n. Return in how many ways the numbers 1 to n can be put at the n places so that no number is greater than its place's limit.",
      (x) => {
        const memo = new Map<number, number>();
        const go = (i: number, m: number): number => {
          if (i === x.length) return 1;
          const k = memo.get(m);
          if (k !== undefined) return k;
          let c = 0;
          for (let v = 1; v <= Math.min(x.length, x[i] ?? 0); v += 1)
            if (!((m >> v) & 1)) c += go(i + 1, m | (1 << v));
          memo.set(m, c);
          return c;
        };
        return go(0, 0);
      },
      "Fill the places in order. The mask says which numbers are used.",
      ints(1, 7, { small: [3, 5], most: 9 }),
    ),
    single(
      "divide",
      "Orders in Which One Divides the Other",
      "hard",
      "All numbers are different. Return how many orders of `nums` there are in which of every two neighbours one divides the other.",
      (x) => {
        const memo = new Map<string, number>();
        const go = (last: number, m: number): number => {
          if (m === 2 ** x.length - 1) return 1;
          const key = `${last},${m}`;
          const k = memo.get(key);
          if (k !== undefined) return k;
          let c = 0;
          x.forEach((v, i) => {
            const p = x[last] ?? 0;
            if (!((m >> i) & 1) && (last < 0 || v % p === 0 || p % v === 0))
              c += go(i, m | (1 << i));
          });
          memo.set(key, c);
          return c;
        };
        return go(-1, 0);
      },
      "State: which are used, and which came last.",
      ints(1, 12, { small: [3, 5], distinct: true, most: 8 }),
    ),
    grid(
      "assign",
      "One Job for Each",
      "hard",
      "`cost[i][j]` is what person i asks for job j. Each person does one job, each job is done once. Return the smallest total cost.",
      (g) => assign(g, Math.min, Infinity),
      "Person after person; the mask says which jobs are taken.",
    ),
    grid(
      "assign-max",
      "The Best Seats",
      "hard",
      "`cost[i][j]` is how much person i likes seat j. Everybody gets one seat. Return the largest total.",
      (g) => assign(g, Math.max, -Infinity),
      "Person after person; the mask says which seats are taken.",
    ),
    grid(
      "tour",
      "A Round Trip",
      "hard",
      "`cost[i][j]` is the fare from town i to town j. Start in town 0, visit every town exactly once, and come back to town 0. Return the smallest total fare. (With one town it's 0.)",
      (g) => tour(g, true),
      "State: which towns were visited, and where you are now.",
    ),
    grid(
      "tour-open",
      "A One-Way Trip",
      "hard",
      "`cost[i][j]` is the fare from town i to town j. Start in town 0 and visit every town exactly once; you may end anywhere. Return the smallest total fare. (With one town it's 0.)",
      (g) => tour(g, false),
      "State: which towns were visited, and where you are now.",
    ),
  ];
};

export const BITS: Family[] = [
  family("dsa_bits", "Changing single bits", single),
  family("dsa_bits", "Numbers by their bits", byBits),
  family("dsa_bits", "Lists of numbers", alone),
  family("dsa_bits", "Masks as sets", masks),
];
