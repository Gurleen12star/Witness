import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  isPrime,
  made,
  problem,
  sum,
  text,
  whole,
  word,
  words,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const MIX = "aeioubcdfgAEIOBCDF0123456789 ";
const mixed = word(MIX, { small: [8, 14], say: "characters: letters, digits and spaces" });
const lower = (letters = "abcdef", small: [number, number] = [6, 10], most = 200) =>
  word(letters, { small, most, say: `lowercase letters` });

/* ------------------------------------------------------------------------- Kinds of characters */

type Kind = { id: string; name: string; text: string; ok: (c: string) => boolean; hint: string };
const vowel = (c: string) => "aeiou".includes(c.toLowerCase());
const letter = (c: string) => /[a-z]/i.test(c);
const KINDS: Kind[] = [
  {
    id: "vowel",
    name: "Vowels",
    text: "vowels (a, e, i, o and u, small or capital)",
    ok: vowel,
    hint: "Make the character small first, then look it up in `aeiou`.",
  },
  {
    id: "consonant",
    name: "Consonants",
    text: "letters that aren't vowels, small or capital",
    ok: (c) => letter(c) && !vowel(c),
    hint: "It must be a letter **and** not a vowel: digits and spaces are neither.",
  },
  {
    id: "digit",
    name: "Digits",
    text: "digits",
    ok: (c) => /\d/.test(c),
    hint: "A digit lies between `0` and `9`.",
  },
  {
    id: "capital",
    name: "Capital Letters",
    text: "capital letters",
    ok: (c) => /[A-Z]/.test(c),
    hint: "A capital letter lies between `A` and `Z`.",
  },
  {
    id: "small",
    name: "Small Letters",
    text: "small letters",
    ok: (c) => /[a-z]/.test(c),
    hint: "A small letter lies between `a` and `z`.",
  },
  {
    id: "letter",
    name: "Letters",
    text: "letters, small or capital",
    ok: letter,
    hint: "Two ranges: `a` to `z` and `A` to `Z`.",
  },
  {
    id: "other",
    name: "Characters That Aren't Letters",
    text: "characters that aren't letters",
    ok: (c) => !letter(c),
    hint: "Digits and spaces both count.",
  },
  {
    id: "even-digit",
    name: "Even Digits",
    text: "even digits: 0, 2, 4, 6 and 8",
    ok: (c) => /[02468]/.test(c),
    hint: "Look the character up in `02468`.",
  },
];
const DOES: {
  id: string;
  name: (n: string) => string;
  text: (t: string) => string;
  returns: "int" | "string" | "bool";
  level: Difficulty;
  how: string;
  run: (l: string[], ok: (c: string) => boolean) => JsonValue;
}[] = [
  {
    id: "count",
    name: (n) => `Count the ${n} in a Text`,
    text: (t) => `Return how many characters of \`s\` are ${t}.`,
    returns: "int",
    level: "easy",
    how: "One loop and one counter.",
    run: (l, ok) => l.filter(ok).length,
  },
  {
    id: "remove",
    name: (n) => `Remove the ${n}`,
    text: (t) => `Return \`s\` without its ${t}.`,
    returns: "string",
    level: "easy",
    how: "Collect what stays, and join it at the end.",
    run: (l, ok) => l.filter((c) => !ok(c)).join(""),
  },
  {
    id: "keep",
    name: (n) => `Keep Only the ${n}`,
    text: (t) => `Return only those characters of \`s\` that are ${t}, in their old order.`,
    returns: "string",
    level: "easy",
    how: "Collect what passes, and join it at the end.",
    run: (l, ok) => l.filter(ok).join(""),
  },
  {
    id: "hide",
    name: (n) => `Hide the ${n}`,
    text: (t) => `Return \`s\` with a \`*\` in place of each of its ${t}.`,
    returns: "string",
    level: "easy",
    how: "The text keeps its length: each place gives one character.",
    run: (l, ok) => l.map((c) => (ok(c) ? "*" : c)).join(""),
  },
  {
    id: "first",
    name: (n) => `Where Do the ${n} Begin?`,
    text: (t) =>
      `Return the index of the first character of \`s\` among its ${t}, or -1 if there is none.`,
    returns: "int",
    level: "easy",
    how: "Return as soon as one passes.",
    run: (l, ok) => l.findIndex(ok),
  },
  {
    id: "last",
    name: (n) => `Where Do the ${n} End?`,
    text: (t) =>
      `Return the index of the last character of \`s\` among its ${t}, or -1 if there is none.`,
    returns: "int",
    level: "easy",
    how: "Walk from the back.",
    run: (l, ok) => l.findLastIndex(ok),
  },
  {
    id: "run",
    name: (n) => `Longest Row of ${n}`,
    text: (t) => `Return the length of the longest stretch of \`s\` made only of ${t}.`,
    returns: "int",
    level: "easy",
    how: "Count up while it passes, back to 0 when it doesn't.",
    run: (l, ok) => {
      let b = 0,
        r = 0;
      for (const c of l) b = Math.max(b, (r = ok(c) ? r + 1 : 0));
      return b;
    },
  },
  {
    id: "rows",
    name: (n) => `How Many Rows of ${n}?`,
    text: (t) =>
      `A row is a stretch of \`s\`, as long as it can be, made only of ${t}. Return how many rows there are.`,
    returns: "int",
    level: "easy",
    how: "Count only the places where a row begins.",
    run: (l, ok) => l.filter((c, i) => ok(c) && !(i && ok(l[i - 1] ?? ""))).length,
  },
  {
    id: "reverse",
    name: (n) => `Reverse Only the ${n}`,
    text: (t) =>
      `Turn round the order of those characters of \`s\` that are ${t}. All others stay where they are.`,
    returns: "string",
    level: "medium",
    how: "One index from each end. Both stop at characters that pass, and those two swap.",
    run: (l, ok) => {
      const r = l.filter(ok);
      return l.map((c) => (ok(c) ? (r.pop() ?? "") : c)).join("");
    },
  },
  {
    id: "front",
    name: (n) => `${n} to the Front`,
    text: (t) =>
      `Return \`s\` with its ${t} first and everything else after them. Inside both parts the order stays.`,
    returns: "string",
    level: "easy",
    how: "Two lists, joined at the end.",
    run: (l, ok) => [...l.filter(ok), ...l.filter((c) => !ok(c))].join(""),
  },
  {
    id: "halves",
    name: (n) => `${n} in Both Halves`,
    text: (t) =>
      `Cut \`s\` in the middle; with an odd length the middle character belongs to neither half. Return true if both halves hold equally many ${t}.`,
    returns: "bool",
    level: "easy",
    how: "Count up for the left half and down for the right one.",
    run: (l, ok) =>
      l.slice(0, Math.floor(l.length / 2)).filter(ok).length ===
      l.slice(Math.ceil(l.length / 2)).filter(ok).length,
  },
];
const characters = (): Problem[] =>
  KINDS.flatMap((kind) =>
    DOES.map((does) =>
      problem<[string]>({
        slug: `str-char-${kind.id}-${does.id}`,
        title: does.name(kind.name),
        level: does.level,
        module: 1,
        tags: ["strings", "characters"],
        text: does.text(kind.text),
        name: "solve",
        params: [["s", "string", mixed]],
        returns: does.returns,
        solve: (s) => does.run([...s], kind.ok),
        hints: ["Write a function that says yes or no for one character.", kind.hint, does.how],
        mistake:
          "Building the result with `s = s + c` in a language where that copies the text every time.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------- Words in a text */

const pal = (w: string) => w === [...w].reverse().join("");
const WORDS: { id: string; name: string; text: string; ok: (w: string) => boolean }[] = [
  {
    id: "vowel-start",
    name: "Words That Begin With a Vowel",
    text: "begin with a vowel",
    ok: (w) => vowel(w[0] ?? ""),
  },
  { id: "long", name: "Long Words", text: "have more than 4 letters", ok: (w) => w.length > 4 },
  {
    id: "even",
    name: "Words of Even Length",
    text: "have an even number of letters",
    ok: (w) => w.length % 2 === 0,
  },
  { id: "palindrome", name: "Palindromes", text: "read the same backwards", ok: pal },
  {
    id: "double",
    name: "Words With a Double Letter",
    text: "have the same letter twice in a row",
    ok: (w) => /(.)\1/.test(w),
  },
  {
    id: "distinct",
    name: "Words Without a Repeat",
    text: "use no letter twice",
    ok: (w) => new Set(w).size === w.length,
  },
  {
    id: "same-ends",
    name: "Words With Equal Ends",
    text: "begin and end with the same letter",
    ok: (w) => w[0] === w.at(-1),
  },
  { id: "short", name: "Short Words", text: "have at most 3 letters", ok: (w) => w.length < 4 },
  {
    id: "vowel-end",
    name: "Words That End With a Vowel",
    text: "end with a vowel",
    ok: (w) => vowel(w.at(-1) ?? ""),
  },
  {
    id: "with-e",
    name: "Words With an E",
    text: "contain the letter e",
    ok: (w) => w.includes("e"),
  },
  {
    id: "more-consonants",
    name: "Words With Few Vowels",
    text: "have more than twice as many other letters as vowels",
    ok: (w) => w.length > 3 * [...w].filter(vowel).length,
  },
  {
    id: "ordered",
    name: "Words in Alphabet Order",
    text: "have letters that never go back in the alphabet",
    ok: (w) => [...w].every((c, i) => !i || c >= (w[i - 1] ?? "")),
  },
  {
    id: "early",
    name: "Words From the First Half",
    text: "begin with one of the letters a to m",
    ok: (w) => (w[0] ?? "") < "n",
  },
  {
    id: "two-vowels",
    name: "Words With Two Vowels",
    text: "have exactly two vowels",
    ok: (w) => [...w].filter(vowel).length === 2,
  },
];
const WORD_DOES: {
  id: string;
  name: (n: string) => string;
  text: (t: string) => string;
  returns: "int" | "string";
  run: (l: string[], ok: (w: string) => boolean) => JsonValue;
  how: string;
}[] = [
  {
    id: "count",
    name: (n) => `Count ${n}`,
    text: (t) => `Return how many words of \`s\` ${t}.`,
    returns: "int",
    run: (l, ok) => l.filter(ok).length,
    how: "Split at the spaces and count.",
  },
  {
    id: "remove",
    name: (n) => `Without ${n}`,
    text: (t) =>
      `Return the text without the words that ${t}. One space stands between the words that are left.`,
    returns: "string",
    run: (l, ok) => l.filter((w) => !ok(w)).join(" "),
    how: "Collect the words that stay and join them with a space.",
  },
  {
    id: "longest",
    name: (n) => `The Longest of the ${n}`,
    text: (t) =>
      `Among the words of \`s\` that ${t}, return the longest. If several are equally long, return the first of them; if there are none, an empty text.`,
    returns: "string",
    run: (l, ok) => l.filter(ok).reduce((a, w) => (w.length > a.length ? w : a), ""),
    how: "Replace the best only when the new word is **longer**, not when it's equal.",
  },
  {
    id: "turn",
    name: (n) => `Turn Round ${n}`,
    text: (t) =>
      `Return the text with each word that ${t.replace(/^(\w+)/, (v) => (v === "have" ? "has" : `${v}s`))} written backwards. All other words stay as they are.`,
    returns: "string",
    run: (l, ok) => l.map((w) => (ok(w) ? [...w].reverse().join("") : w)).join(" "),
    how: "Change one word at a time, then join.",
  },
  {
    id: "capital",
    name: (n) => `Capitals for ${n}`,
    text: (t) => `Return the text with a capital first letter on the words that ${t}.`,
    returns: "string",
    run: (l, ok) => l.map((w) => (ok(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(" "),
    how: "First letter in capitals, plus the rest of the word.",
  },
  {
    id: "shortest",
    name: (n) => `The Shortest of the ${n}`,
    text: (t) =>
      `Among the words of \`s\` that ${t}, return the shortest. If several are equally short, return the first of them; if there are none, an empty text.`,
    returns: "string",
    run: (l, ok) => l.filter(ok).reduce((a, w) => (!a || w.length < a.length ? w : a), ""),
    how: "The first match is the best so far; later ones must be **shorter**.",
  },
  {
    id: "letters",
    name: (n) => `Letters in ${n}`,
    text: (t) => `Return how many letters the words of \`s\` have together that ${t}.`,
    returns: "int",
    run: (l, ok) => sum(l.filter(ok).map((w) => w.length)),
    how: "Add up lengths, not words.",
  },
  {
    id: "front",
    name: (n) => `${n} First`,
    text: (t) =>
      `Return the text with the words that ${t} in front of all others. Inside both groups the order stays.`,
    returns: "string",
    run: (l, ok) => [...l.filter(ok), ...l.filter((w) => !ok(w))].join(" "),
    how: "Two lists, joined at the end.",
  },
  {
    id: "place",
    name: (n) => `Places of ${n}`,
    text: (t) => `Return the sum of the places, counted from 1, of the words that ${t}.`,
    returns: "int",
    run: (l, ok) => sum(l.map((w, i) => (ok(w) ? i + 1 : 0))),
    how: "Count the words while you walk.",
  },
];
const wordsInText = (): Problem[] =>
  WORDS.flatMap((kind) =>
    WORD_DOES.map((does) =>
      problem<[string]>({
        slug: `str-word-${kind.id}-${does.id}`,
        title: does.name(kind.name),
        level: "easy",
        module: 1,
        tags: ["strings", "words"],
        text: does.text(kind.text),
        name: "solve",
        params: [["s", "string", text()]],
        returns: does.returns,
        solve: (s) => does.run(s.split(" "), kind.ok),
        hints: [
          "Split the text at its spaces first.",
          "Write the rule for one word as its own function.",
          does.how,
        ],
        mistake: "Leaving a space at the end.",
        aim: "O(length of the text)",
      }),
    ),
  );

/* ----------------------------------------------------------------------------------- Palindromes */

const subs = (s: string) =>
  [...s].flatMap((_, i) => Array.from({ length: s.length - i }, (_, d) => s.slice(i, i + d + 1)));
const first = (l: string[], better: (a: string, b: string) => boolean) =>
  l.reduce((a, b) => (better(b, a) ? b : a), "");
const palindromes = (): Problem[] => {
  const few = lower("abc", [6, 10], 60);
  const s1 = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "int" | "string" | "bool",
    run: (s: string) => JsonValue,
    hint: string,
    gen: Gen<string> = few,
  ) =>
    problem<[string]>({
      slug: `str-pal-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["strings", "palindromes"],
      text: `A palindrome reads the same backwards. ${textIs}`,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Compare from both ends, or grow from a middle outwards.",
        hint,
        "A middle can be one letter or the gap between two.",
      ],
      mistake: "Forgetting palindromes of even length, such as `abba`.",
      aim: "O(n²) or better",
    });
  const near = made<string>(
    "1 to 200 lowercase letters",
    (r, large) => {
      const half = r.many(large ? 60 : r.int(2, 4), () => r.pick(["a", "b", "c"])).join("");
      const back = [...half].reverse().join("");
      const l = [...(half + (r.int(0, 1) ? "x" : "") + back)];
      for (let i = r.int(0, 2); i > 0; i -= 1) l[r.int(0, l.length - 1)] = r.pick(["a", "b", "d"]);
      return l.join("");
    },
    ["a", "ab"],
  );
  const loud = made<string>(
    "1 to 300 characters",
    (r, large) => {
      const half = r.many(large ? 90 : r.int(3, 5), () => r.pick([..."abcdeABCDE12"]));
      const back = [...half]
        .reverse()
        .map((c) => (r.int(0, 1) ? c.toUpperCase() : c.toLowerCase()));
      const l = [...half, ...(r.int(0, 1) ? ["m"] : []), ...back].flatMap((c) =>
        r.int(0, 3) ? [c] : [c, r.pick([" ", ",", ".", "!"])],
      );
      if (!r.int(0, 1)) l[r.int(0, l.length - 1)] = "z";
      return l.join("");
    },
    ["!", "Aa"],
  );
  return [
    s1(
      "check",
      "Is It a Palindrome?",
      "easy",
      "Return true if `s` is one.",
      "bool",
      pal,
      "Two indexes walk towards each other.",
      near,
    ),
    s1(
      "loud",
      "A Palindrome in a Sentence",
      "easy",
      "Return true if `s` is one when only letters and digits count and capitals equal small letters.",
      "bool",
      (s) => pal(s.toLowerCase().replace(/[^a-z0-9]/g, "")),
      "Skip everything that isn't a letter or a digit.",
      loud,
    ),
    s1(
      "almost",
      "Almost a Palindrome",
      "easy",
      "Return true if `s` is one, or becomes one when a single letter is removed.",
      "bool",
      (s) => pal(s) || [...s].some((_, i) => pal(s.slice(0, i) + s.slice(i + 1))),
      "At the first pair that differs, leave out the left letter or the right one, and check the rest.",
      near,
    ),
    s1(
      "longest",
      "The Longest Palindrome Inside",
      "medium",
      "Return the longest stretch of `s` that is one. If several are equally long, return the first.",
      "string",
      (s) => first(subs(s).filter(pal), (a, b) => a.length > b.length),
      "Grow from each of the 2n - 1 middles as long as both sides agree.",
    ),
    s1(
      "longest-length",
      "How Long Is the Longest Palindrome?",
      "medium",
      "Return the length of the longest stretch of `s` that is one.",
      "int",
      (s) =>
        Math.max(
          ...subs(s)
            .filter(pal)
            .map((p) => p.length),
        ),
      "Grow from each middle and keep the best length.",
    ),
    s1(
      "count",
      "Count All Palindromes Inside",
      "medium",
      "Return how many stretches of `s` are palindromes. Equal ones at different places count each time, and single letters count.",
      "int",
      (s) => subs(s).filter(pal).length,
      "Each step outwards from a middle finds one more.",
    ),
    s1(
      "count-even",
      "Count Palindromes of Even Length",
      "medium",
      "Return how many stretches of `s` with an even length are palindromes. Equal ones at different places count each time.",
      "int",
      (s) => subs(s).filter((p) => p.length % 2 === 0 && pal(p)).length,
      "Only the gaps between two letters are middles here.",
    ),
    s1(
      "count-odd",
      "Count Palindromes of Odd Length",
      "medium",
      "Return how many stretches of `s` with an odd length are palindromes. Equal ones at different places count each time.",
      "int",
      (s) => subs(s).filter((p) => p.length % 2 === 1 && pal(p)).length,
      "Only the letters themselves are middles here.",
    ),
    s1(
      "different",
      "Different Palindromes Inside",
      "medium",
      "Return how many **different** palindromes stand in `s` as stretches.",
      "int",
      (s) => new Set(subs(s).filter(pal)).size,
      "Find them all and put them into a set.",
    ),
    s1(
      "prefix",
      "The Longest Palindrome at the Start",
      "medium",
      "Return the longest one that `s` begins with.",
      "string",
      (s) =>
        first([...s].map((_, i) => s.slice(0, i + 1)).filter(pal), (a, b) => a.length > b.length),
      "Try the lengths from the longest down.",
    ),
    s1(
      "suffix",
      "The Longest Palindrome at the End",
      "medium",
      "Return the longest one that `s` ends with.",
      "string",
      (s) => [...s].map((_, i) => s.slice(i)).find(pal) ?? "",
      "The first start from the left that works is the longest.",
    ),
    s1(
      "complete",
      "Finish the Palindrome",
      "hard",
      "Add as few letters as possible to the **end** of `s` so that it becomes one, and return the result.",
      "string",
      (s) => {
        const i = [...s].findIndex((_, k) => pal(s.slice(k)));
        return s + [...s.slice(0, i)].reverse().join("");
      },
      "What stays without a partner? Everything before the longest palindrome at the end.",
    ),
    s1(
      "complete-front",
      "Finish It From the Front",
      "hard",
      "Add as few letters as possible to the **front** of `s` so that it becomes one, and return the result.",
      "string",
      (s) => {
        let k = s.length;
        while (!pal(s.slice(0, k))) k -= 1;
        return [...s.slice(k)].reverse().join("") + s;
      },
      "Look at the longest palindrome at the start.",
    ),
    s1(
      "changes",
      "Changes to a Palindrome",
      "easy",
      "In one step you may replace one letter by any other. Return the fewest steps that turn `s` into one.",
      "int",
      (s) => [...s].filter((c, i) => i < s.length - 1 - i && c !== s[s.length - 1 - i]).length,
      "Each pair that differs needs exactly one step.",
      near,
    ),
    s1(
      "smallest-fix",
      "The Smallest Palindrome by Replacing",
      "easy",
      "Replace as few letters as possible so that `s` becomes one. Of all such results return the one that comes first in the alphabet.",
      "string",
      (s) =>
        [...s]
          .map((c, i) => {
            const d = s[s.length - 1 - i] ?? c;
            return c < d ? c : d;
          })
          .join(""),
      "Where a pair differs, both become the smaller letter.",
      near,
    ),
    s1(
      "letters",
      "Can the Letters Form One?",
      "easy",
      "Return true if the letters of `s` can be put in an order that is one.",
      "bool",
      (s) => [...new Set(s)].filter((c) => (s.split(c).length - 1) % 2).length < 2,
      "At most one letter may appear an odd number of times.",
      near,
    ),
    s1(
      "build",
      "The Longest One From These Letters",
      "easy",
      "Return the length of the longest one you can build from letters of `s`, each used at most as often as it's there.",
      "int",
      (s) => {
        const c = [...new Set(s)].map((l) => s.split(l).length - 1);
        return sum(c.map((v) => v - (v % 2))) + (c.some((v) => v % 2) ? 1 : 0);
      },
      "Use the letters in pairs. One letter may be left for the middle.",
    ),
    s1(
      "split",
      "Cut Into Two Palindromes",
      "medium",
      "Return true if `s` can be cut into two parts, neither empty, that are both palindromes.",
      "bool",
      (s) => [...s].some((_, i) => i > 0 && pal(s.slice(0, i)) && pal(s.slice(i))),
      "Try every cut.",
    ),
    s1(
      "number",
      "The Next Palindrome Date",
      "medium",
      "`s` is a whole number of 1 to 6 digits. Return the smallest whole number greater than it that is one, as a text.",
      "string",
      (s) => {
        let v = Number(s) + 1;
        while (!pal(String(v))) v += 1;
        return String(v);
      },
      "Count up and check each number.",
      made("1 to 6 digits, not beginning with 0", (r) => String(r.int(1, 9999)), ["9", "999999"]),
    ),
  ];
};

/* --------------------------------------------------------------------------- Codes and compression */

const shift = (s: string, by: (i: number) => number) =>
  [...s]
    .map((c, i) =>
      letter(c)
        ? String.fromCharCode(
            ((c.toLowerCase().charCodeAt(0) - 97 + by(i) + 2600) % 26) +
              (c === c.toLowerCase() ? 97 : 65),
          )
        : c,
    )
    .join("");
const chunks = (s: string) => s.match(/(.)\1*/g) ?? [];
const codes = (): Problem[] => {
  const phrase = text(20);
  const rows = made<string>(
    "1 to 300 lowercase letters",
    (r, large) =>
      r.many(large ? 60 : r.int(3, 5), () => r.pick([..."abcd"]).repeat(r.int(1, 4))).join(""),
    ["a", "aaaaaaaaaaaa"],
  );
  const s1 = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    run: (s: string) => JsonValue,
    returns: "string" | "int",
    hint: string,
    gen: Gen<string>,
  ) =>
    problem<[string]>({
      slug: `str-code-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["strings", "codes"],
      text: textIs,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Work out the first four characters by hand.",
        hint,
        "What about the very last group, or a text of one letter?",
      ],
      mistake: "Losing the last group, because no other letter ends it.",
      aim: "O(n)",
    });
  const sk = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    run: (s: string, k: number) => JsonValue,
    returns: "string" | "int",
    hint: string,
    gen: Gen<string>,
    k = whole(1, 9, 100),
  ) =>
    problem<[string, number]>({
      slug: `str-code-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["strings", "codes"],
      text: textIs,
      name: "solve",
      params: [
        ["s", "string", gen],
        ["k", "int", k],
      ],
      returns,
      solve: run,
      hints: [
        "Work out the first four characters by hand.",
        hint,
        "What if k is larger than 26, or than the text?",
      ],
      mistake: "Not wrapping round after `z`.",
      aim: "O(n)",
    });
  const packed = made<string>(
    "groups of a letter and a count from 1 to 12",
    (r, large) =>
      r.many(large ? 40 : r.int(2, 4), () => r.pick([..."abcde"]) + r.int(1, 12)).join(""),
    ["a1", "z12"],
  );
  return [
    s1(
      "pack",
      "Pack Repeated Letters",
      "easy",
      "Replace each group of equal neighbours by the letter and the size of the group: `aaab` becomes `a3b1`.",
      (s) =>
        chunks(s)
          .map((g) => g.charAt(0) + g.length)
          .join(""),
      "string",
      "Count while the letter stays the same.",
      rows,
    ),
    s1(
      "pack-short",
      "Pack Only When It Helps",
      "easy",
      "Replace each group of equal neighbours by the letter and the size of the group, but leave the 1 out: `aaab` becomes `a3b`.",
      (s) =>
        chunks(s)
          .map((g) => g.charAt(0) + (g.length > 1 ? g.length : ""))
          .join(""),
      "string",
      "A group of one is written as the letter alone.",
      rows,
    ),
    s1(
      "pack-front",
      "Pack With the Count in Front",
      "easy",
      "Replace each group of equal neighbours by its size and the letter: `aaab` becomes `3a1b`.",
      (s) =>
        chunks(s)
          .map((g) => g.length + g.charAt(0))
          .join(""),
      "string",
      "Count while the letter stays the same.",
      rows,
    ),
    s1(
      "pack-length",
      "How Short Does It Get?",
      "easy",
      "Packing replaces each group of equal neighbours by the letter and the size of the group: `aaab` becomes `a3b1`. Return the length of the packed text, without building it.",
      (s) => sum(chunks(s).map((g) => 1 + String(g.length).length)),
      "int",
      "A group of 12 needs three characters.",
      rows,
    ),
    s1(
      "unpack",
      "Unpack It Again",
      "easy",
      "`s` is packed: `a3b1` stands for `aaab`. Return the original text.",
      (s) =>
        (s.match(/[a-z]\d+/g) ?? []).map((g) => g.charAt(0).repeat(Number(g.slice(1)))).join(""),
      "string",
      "A count may have two digits: read digits as long as they come.",
      packed,
    ),
    s1(
      "groups",
      "Longest Group of Equal Letters",
      "easy",
      "Return the size of the largest group of equal neighbours in `s`.",
      (s) => Math.max(...chunks(s).map((g) => g.length)),
      "int",
      "Keep the size of the group that's open.",
      rows,
    ),
    s1(
      "unique-neighbours",
      "No Neighbour Alike",
      "easy",
      "Whenever equal letters stand side by side, keep only one of them.",
      (s) =>
        chunks(s)
          .map((g) => g.charAt(0))
          .join(""),
      "string",
      "Keep a letter only when it differs from the one before.",
      rows,
    ),
    s1(
      "at-most-two",
      "Never Three Alike",
      "easy",
      "Whenever more than two equal letters stand side by side, keep only two of them.",
      (s) =>
        chunks(s)
          .map((g) => g.slice(0, 2))
          .join(""),
      "string",
      "Look at the last two letters you kept.",
      rows,
    ),
    s1(
      "odd-groups",
      "Keep the Odd Groups",
      "medium",
      "Keep only those groups of equal neighbours whose size is odd, and join them.",
      (s) =>
        chunks(s)
          .filter((g) => g.length % 2)
          .join(""),
      "string",
      "You only know a group's size when it has ended.",
      rows,
    ),
    sk(
      "caesar",
      "The Oldest Code",
      "easy",
      "Move each letter `k` places forward in the alphabet; after `z` comes `a` again. Spaces stay.",
      (s, k) => shift(s, () => k),
      "string",
      "Turn the letter into a number from 0 to 25, add, take the remainder by 26.",
      phrase,
    ),
    sk(
      "caesar-back",
      "Break the Oldest Code",
      "easy",
      "Somebody moved each letter `k` places forward in the alphabet. Move them back. Spaces stay.",
      (s, k) => shift(s, () => -k),
      "string",
      "Add 26 before you take the remainder, so that nothing gets negative.",
      phrase,
    ),
    sk(
      "growing",
      "A Code That Grows",
      "medium",
      "The character at index i is moved i × `k` places forward in the alphabet; after `z` comes `a` again. Spaces stay, and they count for the index.",
      (s, k) => shift(s, (i) => (i * k) % 26),
      "string",
      "The step depends on the index.",
      phrase,
    ),
    s1(
      "mirror",
      "The Mirror Alphabet",
      "easy",
      "Swap `a` with `z`, `b` with `y` and so on. Spaces stay.",
      (s) =>
        [...s].map((c) => (letter(c) ? String.fromCharCode(219 - c.charCodeAt(0)) : c)).join(""),
      "string",
      "The new letter is as far from `z` as the old one is from `a`.",
      phrase,
    ),
    s1(
      "vowel-turn",
      "Vowels Move On",
      "easy",
      "Replace each vowel by the next one: a by e, e by i, i by o, o by u and u by a. All else stays.",
      (s) =>
        [...s]
          .map((c) => ("aeiou".includes(c) ? "aeiou"[("aeiou".indexOf(c) + 1) % 5] : c))
          .join(""),
      "string",
      "Look up the place in `aeiou`, add one, take the remainder by 5.",
      phrase,
    ),
    sk(
      "rail",
      "Writing in Zigzag",
      "medium",
      "Write `s` down and up over `k` lines, like a zigzag: line 1, 2, …, k, then k - 1, …, 1, and again. Return the lines joined from top to bottom.",
      (s, k) => {
        if (k === 1) return s;
        const r: string[] = Array.from({ length: k }, () => "");
        let at = 0,
          d = 1;
        for (const c of s) {
          r[at] += c;
          if (at === 0) d = 1;
          else if (at === k - 1) d = -1;
          at += d;
        }
        return r.join("");
      },
      "string",
      "Keep a line number and a direction. The direction turns at the first and the last line.",
      lower("abcdefghijklmnop", [8, 14], 300),
      whole(1, 5, 20),
    ),
    sk(
      "columns",
      "Read by Columns",
      "medium",
      "Write `s` into lines of `k` letters (the last may be shorter). Return the letters column by column.",
      (s, k) =>
        Array.from({ length: k }, (_, c) => [...s].filter((_, i) => i % k === c).join("")).join(""),
      "string",
      "Column c has the indexes c, c + k, c + 2k and so on.",
      lower("abcdefghijklmnop", [8, 14], 300),
      whole(2, 5, 20),
    ),
    sk(
      "blocks",
      "Turn Every Second Block",
      "easy",
      "Go through `s` in blocks of 2`k` letters. In each, turn the first `k` letters round (all that are left, if there are fewer) and leave the rest.",
      (s, k) =>
        Array.from({ length: Math.ceil(s.length / (2 * k)) }, (_, i) => {
          const b = s.slice(2 * k * i, 2 * k * (i + 1));
          return [...b.slice(0, k)].reverse().join("") + b.slice(k);
        }).join(""),
      "string",
      "Step by 2k; a slice that's too long simply ends earlier.",
      lower("abcdefghij", [8, 14], 300),
      whole(1, 5, 20),
    ),
    sk(
      "rotate",
      "Rotate a Text",
      "easy",
      "Move the first `k` letters of `s` to its end. A `k` larger than the text goes round.",
      (s, k) => s.slice(k % s.length) + s.slice(0, k % s.length),
      "string",
      "The remainder by the length first.",
      lower("abcdefghij"),
    ),
    sk(
      "groups-dash",
      "Groups With Dashes",
      "easy",
      "Cut `s` into groups of `k` letters **from the right**, with a `-` between them. Only the first group may be shorter.",
      (s, k) => {
        const f = s.length % k;
        const g = f ? [s.slice(0, f)] : [];
        for (let i = f; i < s.length; i += k) g.push(s.slice(i, i + k));
        return g.join("-");
      },
      "string",
      "The first group has as many letters as the remainder says.",
      lower("abcdefghij", [7, 13], 300),
      whole(2, 5, 20),
    ),
    s1(
      "phone",
      "Letters on a Phone",
      "easy",
      "On a phone, abc is 2, def 3, ghi 4, jkl 5, mno 6, pqrs 7, tuv 8 and wxyz 9. Return the digits you press once for each letter; a space becomes 0.",
      (s) =>
        [...s]
          .map((c) =>
            c === " "
              ? "0"
              : (
                  ["abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"].findIndex((g) =>
                    g.includes(c),
                  ) + 2
                ).toString(),
          )
          .join(""),
      "string",
      "A map from letter to digit.",
      phrase,
    ),
    s1(
      "letter-sum",
      "What Is a Text Worth?",
      "easy",
      "a is worth 1, b 2, and so on to z with 26. Return what all letters of `s` are worth together.",
      (s) => sum([...s].map((c) => (letter(c) ? c.charCodeAt(0) - 96 : 0))),
      "int",
      "The letter's code minus the code of `a`, plus 1.",
      phrase,
    ),
    s1(
      "roman",
      "Read Roman Numerals",
      "easy",
      "`s` is a Roman numeral with the letters I 1, V 5, X 10, L 50, C 100, D 500 and M 1000. A smaller letter right before a larger one is taken away. Return its value.",
      (s) => {
        const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
        return [...s].reduce(
          (a, c, i) => a + ((v[c] ?? 0) < (v[s[i + 1] ?? ""] ?? 0) ? -(v[c] ?? 0) : (v[c] ?? 0)),
          0,
        );
      },
      "int",
      "Compare each letter with the one after it.",
      made(
        "a Roman numeral from 1 to 3999",
        (r) =>
          ["", "M", "MM"][r.int(0, 2)] +
          (["", "C", "CD", "D", "DC", "CM"][r.int(0, 5)] ?? "") +
          (["", "X", "XL", "L", "LX", "XC"][r.int(0, 5)] ?? "") +
          (["I", "IV", "V", "VII", "IX"][r.int(0, 4)] ?? ""),
        ["I", "MMMCMXCIX"],
      ),
    ),
  ];
};

/* ------------------------------------------------------------------------------- One text in another */

const pairGen = made<string>(
  "1 to 300 lowercase letters",
  (r, large) =>
    r.many(large ? 150 : r.int(4, 6), () => r.pick(["ab", "aba", "b", "ac", "a"])).join(""),
  ["a", "aaaaaa"],
);
const partGen = made<string>(
  "1 to 10 lowercase letters",
  (r) => r.pick(["ab", "aba", "a", "ba", "ac", "aa", "bab"]),
  ["a", "aa"],
);
const findAll = (s: string, p: string) => [...s].flatMap((_, i) => (s.startsWith(p, i) ? [i] : []));
const searching = (): Problem[] => {
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "int" | "int[]" | "string" | "bool",
    run: (s: string, p: string) => JsonValue,
    hint: string,
    a: Gen<string> = pairGen,
    b: Gen<string> = partGen,
    names: [string, string] = ["s", "part"],
    module: 2 | 3 = 2,
  ) =>
    problem<[string, string]>({
      slug: `str-find-${id}`,
      title: name,
      level,
      module,
      tags: ["strings", "searching"],
      text: textIs,
      name: "solve",
      params: [
        [names[0], "string", a],
        [names[1], "string", b],
      ],
      returns,
      solve: run,
      hints: [
        "Which places can be a start? The last one is earlier than you may think.",
        hint,
        "Try a part that overlaps itself, such as `aba` in `ababa`.",
      ],
      mistake: "Looking past the end of the text.",
      aim: "O(n × m), or O(n + m) with a prefix table",
    });
  const near = made<string>(
    "1 to 100 lowercase letters",
    (r, large) => r.many(large ? 60 : r.int(4, 6), () => r.pick([..."abcd"])).join(""),
    ["a", "ab"],
  );
  const likely = made<string>(
    "1 to 100 lowercase letters",
    (r, large) => r.many(large ? 60 : r.int(4, 6), () => r.pick([..."abcd"])).join(""),
    ["a", "ba"],
  );
  const wild = (s: string, p: string): boolean => {
    if (!p) return !s;
    if (p[0] === "*") return wild(s, p.slice(1)) || (s.length > 0 && wild(s.slice(1), p));
    return s.length > 0 && (p[0] === "?" || p[0] === s[0]) && wild(s.slice(1), p.slice(1));
  };
  return [
    two(
      "first",
      "Where Does It Stand?",
      "easy",
      "Return the index where `part` first stands in `s`, or -1.",
      "int",
      (s, p) => s.indexOf(p),
      "At each start compare letter by letter, and leave at the first difference.",
    ),
    two(
      "last",
      "Where Does It Stand Last?",
      "easy",
      "Return the index where `part` stands for the last time in `s`, or -1.",
      "int",
      (s, p) => s.lastIndexOf(p),
      "Begin with the last possible start.",
    ),
    two(
      "all",
      "All Its Places",
      "easy",
      "Return every index at which `part` stands in `s`, from left to right. Places may overlap.",
      "int[]",
      findAll,
      "Go on one place further after a match, not a whole part.",
    ),
    two(
      "count",
      "How Often, Overlaps Included?",
      "easy",
      "Return how often `part` stands in `s`. Places may overlap.",
      "int",
      (s, p) => findAll(s, p).length,
      "Move on by one after a match.",
    ),
    two(
      "count-apart",
      "How Often, Without Overlap?",
      "easy",
      "Read `s` from the left. Whenever `part` stands at the current place, count it and jump behind it. Return the count.",
      "int",
      (s, p) => s.split(p).length - 1,
      "After a match, move on by the part's length.",
    ),
    two(
      "remove",
      "Take It Out",
      "easy",
      "Read `s` from the left and leave out each `part` you meet, going on behind it. Return what's left. Parts that only form afterwards stay.",
      "string",
      (s, p) => s.split(p).join(""),
      "Copy letters until a match, then jump.",
    ),
    two(
      "remove-again",
      "Take It Out Until It's Gone",
      "medium",
      "While `part` stands in `s`, remove its **leftmost** appearance. New ones may form. Return what's left.",
      "string",
      (s, p) => {
        let t = s;
        while (t.includes(p)) t = t.replace(p, "");
        return t;
      },
      "Build the result letter by letter and check after each whether it ends with the part.",
    ),
    two(
      "longest-row",
      "Back to Back",
      "medium",
      "Return the largest k for which `part`, written k times without a gap, stands in `s`.",
      "int",
      (s, p) => {
        let k = 0;
        while (s.includes(p.repeat(k + 1))) k += 1;
        return k;
      },
      "Try 1, 2, 3 and so on.",
    ),
    two(
      "sub",
      "Letters in the Same Order",
      "easy",
      "Return true if `s` can be made from `t` by leaving out letters, without changing the order.",
      "bool",
      (s, t) => {
        let i = 0;
        for (const c of t) if (c === s[i]) i += 1;
        return i === s.length;
      },
      "Walk through t and tick off the letters of s in order.",
      made(
        "1 to 20 lowercase letters",
        (r) => r.many(r.int(2, 4), () => r.pick([..."abcd"])).join(""),
        ["a", "dd"],
      ),
      made(
        "1 to 300 lowercase letters",
        (r, large) => r.many(large ? 150 : r.int(6, 9), () => r.pick([..."abcd"])).join(""),
        ["b", "ddd"],
      ),
      ["s", "t"],
    ),
    two(
      "anagram",
      "The Same Letters?",
      "easy",
      "Return true if `t` has exactly the letters of `s`, each equally often, in any order.",
      "bool",
      (s, t) => [...s].sort().join("") === [...t].sort().join(""),
      "Count up for s and down for t. Everything must end at 0.",
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["listen", "tea", "stone", "aab", "night"]),
        ["a", "ab"],
      ),
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["silent", "eat", "notes", "abb", "thing", "tee", "aba"]),
        ["a", "ba"],
      ),
      ["s", "t"],
    ),
    two(
      "window",
      "An Anagram Inside",
      "medium",
      "Return every index of `s` at which a stretch begins that uses exactly the letters of `part`, in any order.",
      "int[]",
      (s, p) =>
        [...s].flatMap((_, i) => {
          const w = s.slice(i, i + p.length);
          return w.length === p.length && [...w].sort().join("") === [...p].sort().join("")
            ? [i]
            : [];
        }),
      "Slide a window of the part's length: one letter comes in, one leaves.",
    ),
    two(
      "rotation",
      "Is It Rotated?",
      "easy",
      "Return true if `t` is `s` with some of its first letters moved to the end.",
      "bool",
      (s, t) => s.length === t.length && (s + s).includes(t),
      "Write s twice in a row and look for t.",
      made("1 to 100 lowercase letters", (r) => r.pick(["abcde", "aabab", "kite", "stone"]), [
        "a",
        "ab",
      ]),
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["cdeab", "ababa", "teki", "onest", "eabcd", "ababb"]),
        ["a", "ba"],
      ),
      ["s", "t"],
    ),
    two(
      "change",
      "How Many Letters Differ?",
      "easy",
      "`s` and `t` may have different lengths. Return at how many places they differ; a place that only one of them has counts as well.",
      "int",
      (s, t) =>
        Array.from({ length: Math.max(s.length, t.length) }, (_, i) => s[i] !== t[i]).filter(
          Boolean,
        ).length,
      "Compare up to the shorter length and add what's left.",
      near,
      likely,
      ["s", "t"],
    ),
    two(
      "one-edit",
      "One Step Apart?",
      "medium",
      "In one step you may insert, remove or replace one letter. Return true if one step, or none, turns `s` into `t`.",
      "bool",
      (s, t) => {
        if (s === t) return true;
        let i = 0;
        while (i < s.length && s[i] === t[i]) i += 1;
        return (
          s.slice(i + 1) === t.slice(i + 1) ||
          s.slice(i) === t.slice(i + 1) ||
          s.slice(i + 1) === t.slice(i)
        );
      },
      "Go to the first difference. Then there are three ways to go on.",
      made("1 to 100 lowercase letters", (r) => r.pick(["kite", "stone", "tea", "abab"]), [
        "a",
        "abc",
      ]),
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["bite", "stne", "tea", "team", "abba", "stoned", "ababa"]),
        ["b", "ac"],
      ),
      ["s", "t"],
    ),
    two(
      "prefix",
      "Beginning in Common",
      "easy",
      "Return the longest beginning that `s` and `t` share.",
      "string",
      (s, t) => {
        let i = 0;
        while (i < s.length && s[i] === t[i]) i += 1;
        return s.slice(0, i);
      },
      "Stop at the first difference.",
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["flower", "flow", "station", "state", "tea"]),
        ["a", "ab"],
      ),
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["flour", "flown", "status", "stay", "team"]),
        ["b", "abc"],
      ),
      ["s", "t"],
    ),
    two(
      "ransom",
      "Cut Out of a Newspaper",
      "easy",
      "Return true if `s` can be written with letters cut out of `t`. Each letter of `t` can be used once.",
      "bool",
      (s, t) => [...new Set(s)].every((c) => t.split(c).length >= s.split(c).length),
      "Count the letters of t, then use them up.",
      near,
      made(
        "1 to 300 lowercase letters",
        (r, large) => r.many(large ? 200 : r.int(5, 9), () => r.pick([..."abcd"])).join(""),
        ["a", "b"],
      ),
      ["s", "t"],
    ),
    two(
      "isomorphic",
      "Swap the Letters",
      "medium",
      "Return true if `t` comes from `s` by replacing each letter by one other letter: always the same one, and never the same one for two letters.",
      "bool",
      (s, t) =>
        s.length === t.length && [...s].every((c, i) => s.indexOf(c) === t.indexOf(t[i] ?? "")),
      "Both letters must have stood first at the same index.",
      made("1 to 100 lowercase letters", (r) => r.pick(["egg", "paper", "noon", "abca"]), [
        "a",
        "ab",
      ]),
      made(
        "1 to 100 lowercase letters",
        (r) => r.pick(["add", "title", "deed", "wxyw", "foo", "bbbb"]),
        ["b", "cc"],
      ),
      ["s", "t"],
    ),
    two(
      "wild",
      "Stars and Question Marks",
      "hard",
      "In `part`, `?` stands for any single letter and `*` for any number of letters, also none. Return true if `part` fits the **whole** of `s`.",
      "bool",
      wild,
      "Remember the last star: when something doesn't fit, let that star take one letter more.",
      made("1 to 100 lowercase letters", (r) => r.pick(["abcd", "aabb", "abcabd", "aaa", "bca"]), [
        "a",
        "b",
      ]),
      made(
        "1 to 20 characters: small letters, `?` and `*`",
        (r) => r.pick(["a*d", "a?b*", "*b?", "a*b*d", "??", "*", "a*a", "b?a"]),
        ["*", "?"],
      ),
      ["s", "part"],
      3,
    ),
    two(
      "merge",
      "Take Turns",
      "easy",
      "Take one letter of `s`, then one of `t`, and so on. When one text has run out, add the rest of the other.",
      "string",
      (s, t) =>
        Array.from(
          { length: Math.max(s.length, t.length) },
          (_, i) => (s[i] ?? "") + (t[i] ?? ""),
        ).join(""),
      "Loop up to the longer length.",
      near,
      likely,
      ["s", "t"],
    ),
    two(
      "common-letters",
      "Letters in Both",
      "easy",
      "Return the letters that stand in both texts, each once, in alphabetical order.",
      "string",
      (s, t) =>
        [...new Set(s)]
          .filter((c) => t.includes(c))
          .sort()
          .join(""),
      "Two sets.",
      near,
      likely,
      ["s", "t"],
    ),
    two(
      "steps",
      "Deletions to Make Them Anagrams",
      "easy",
      "Return the fewest letters you must delete from both texts together so that they have the same letters.",
      "int",
      (s, t) =>
        sum(
          [..."abcdefghijklmnopqrstuvwxyz"].map((c) =>
            Math.abs(s.split(c).length - t.split(c).length),
          ),
        ),
      "Add up the differences of the counts.",
      near,
      likely,
      ["s", "t"],
    ),
    two(
      "compare",
      "Which Version Is Newer?",
      "medium",
      "Versions are whole numbers with dots, such as `1.10.2`. Missing parts count as 0. Return 1 if `a` is newer than `b`, -1 if it's older, and 0 if they're equal.",
      "int",
      (a, b) => {
        const x = a.split(".").map(Number),
          y = b.split(".").map(Number);
        for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
          const d = (x[i] ?? 0) - (y[i] ?? 0);
          if (d) return Math.sign(d);
        }
        return 0;
      },
      "Compare as numbers, not as texts: 10 is more than 9.",
      made(
        "a version with 1 to 4 parts",
        (r) => r.pick(["1.10.2", "1.2", "2.0", "1.0.0", "3.7.11", "1.02"]),
        ["1", "1.0"],
      ),
      made(
        "a version with 1 to 4 parts",
        (r) => r.pick(["1.9.8", "1.2.0", "2.0.1", "1", "3.7.2", "1.2"]),
        ["1.0.0", "1.1"],
      ),
      ["a", "b"],
    ),
    two(
      "add",
      "Add Two Numbers Written as Text",
      "medium",
      "`a` and `b` are whole numbers with up to 300 digits. Return their sum as a text.",
      "string",
      (a, b) => (BigInt(a) + BigInt(b)).toString(),
      "Add digit by digit from the right and carry.",
      made(
        "1 to 300 digits, no zero in front",
        (r, large) => r.int(1, 9) + r.many(large ? 299 : r.int(2, 6), () => r.int(0, 9)).join(""),
        ["0", "999"],
      ),
      made(
        "1 to 300 digits, no zero in front",
        (r, large) => r.int(1, 9) + r.many(large ? 250 : r.int(2, 6), () => r.int(0, 9)).join(""),
        ["0", "1"],
      ),
      ["a", "b"],
    ),
    two(
      "multiply",
      "Multiply Two Numbers Written as Text",
      "hard",
      "`a` and `b` are whole numbers with up to 100 digits. Return their product as a text.",
      "string",
      (a, b) => (BigInt(a) * BigInt(b)).toString(),
      "The digits at i and j give a product for the places i + j and i + j + 1.",
      made(
        "1 to 100 digits, no zero in front",
        (r, large) => r.int(1, 9) + r.many(large ? 99 : r.int(1, 4), () => r.int(0, 9)).join(""),
        ["0", "99"],
      ),
      made(
        "1 to 100 digits, no zero in front",
        (r, large) => r.int(1, 9) + r.many(large ? 80 : r.int(1, 4), () => r.int(0, 9)).join(""),
        ["7", "11"],
      ),
      ["a", "b"],
    ),
    two(
      "add-binary",
      "Add in Binary",
      "easy",
      "`a` and `b` are whole numbers in binary. Return their sum in binary.",
      "string",
      (a, b) => (BigInt(`0b${a}`) + BigInt(`0b${b}`)).toString(2),
      "Three things meet at each place: two digits and the carry.",
      made(
        "1 to 300 binary digits",
        (r, large) => `1${r.many(large ? 200 : r.int(2, 5), () => r.int(0, 1)).join("")}`,
        ["0", "1"],
      ),
      made(
        "1 to 300 binary digits",
        (r, large) => `1${r.many(large ? 180 : r.int(2, 5), () => r.int(0, 1)).join("")}`,
        ["0", "1"],
      ),
      ["a", "b"],
    ),
  ];
};

/* ------------------------------------------------------------------------------- Counting stretches */

const stretchCounts = (): Problem[] => {
  const has = (s: string, c: string) => s.includes(c);
  const rules: {
    id: string;
    name: string;
    text: string;
    ok: (s: string) => boolean;
    hint: string;
    gen?: Gen<string>;
  }[] = [
    {
      id: "same-ends",
      name: "With Equal Ends",
      text: "begin and end with the same letter",
      ok: (s) => s[0] === s.at(-1),
      hint: "Count the letters: n equal ones make n(n + 1) / 2 stretches.",
    },
    {
      id: "abc",
      name: "With A, B and C",
      text: "hold all three letters a, b and c",
      ok: (s) => has(s, "a") && has(s, "b") && has(s, "c"),
      hint: "For each end, the smallest of the three last places says how many starts work.",
    },
    {
      id: "distinct",
      name: "Without a Repeat",
      text: "use no letter twice",
      ok: (s) => new Set(s).size === s.length,
      hint: "A window that always keeps the rule: for each end, its length is the number of starts.",
    },
    {
      id: "one-letter",
      name: "Of a Single Letter",
      text: "are made of one letter only, such as `aaa`",
      ok: (s) => new Set(s).size === 1,
      hint: "Each group of n equal neighbours gives n(n + 1) / 2.",
    },
    {
      id: "two-letters",
      name: "Of Exactly Two Letters",
      text: "hold exactly two different letters",
      ok: (s) => new Set(s).size === 2,
      hint: "At most two, minus at most one.",
    },
    {
      id: "vowel-ends",
      name: "Between Two Vowels",
      text: "begin and end with a vowel (one vowel alone counts)",
      ok: (s) => vowel(s[0] ?? "") && vowel(s.at(-1) ?? ""),
      hint: "Only the number of vowels matters.",
    },
    {
      id: "alphabet",
      name: "In Alphabet Order",
      text: "rise by exactly one letter from each letter to the next, such as `abc` (one letter counts)",
      ok: (s) => [...s].every((c, i) => !i || c.charCodeAt(0) === s.charCodeAt(i - 1) + 1),
      hint: "Count the length of the run that ends here.",
    },
    {
      id: "all-vowels",
      name: "Of Vowels Only",
      text: "are made of vowels only",
      ok: (s) => [...s].every(vowel),
      hint: "Each group of n vowels gives n(n + 1) / 2.",
    },
    {
      id: "balanced",
      name: "With as Many A as B",
      text: "hold as many a as b (at least one of each)",
      ok: (s) => has(s, "a") && s.split("a").length === s.split("b").length,
      hint: "Count +1 for a and -1 for b, and look for running sums that come again.",
    },
  ];
  const asks = [
    {
      id: "count",
      name: "Stretches",
      text: "Return how many of them there are; equal ones at different places count each time.",
      level: "medium",
      returns: "int",
      run: (l: string[]) => l.length,
    },
    {
      id: "longest",
      name: "Longest Stretch",
      text: "Return the length of the longest one, or 0.",
      level: "medium",
      returns: "int",
      run: (l: string[]) => Math.max(0, ...l.map((s) => s.length)),
    },
    {
      id: "text",
      name: "Show the Longest Stretch",
      text: "Return the longest one; if several are equally long, the one that starts first. If there is none, return an empty text.",
      level: "medium",
      returns: "string",
      run: (l: string[]) => l.reduce((a, b) => (b.length > a.length ? b : a), ""),
    },
    {
      id: "different",
      name: "Different Stretches",
      text: "Return how many **different** ones there are.",
      level: "medium",
      returns: "int",
      run: (l: string[]) => new Set(l).size,
    },
  ] as const;
  return rules.flatMap((rule) =>
    asks.map((ask) =>
      problem<[string]>({
        slug: `str-part-${rule.id}-${ask.id}`,
        title: `${ask.name} ${rule.name}`,
        level: ask.level,
        module: 2,
        tags: ["strings", "substrings"],
        text: `Look at all stretches of neighbouring letters in \`s\` that ${rule.text}. ${ask.text}`,
        name: "solve",
        params: [
          [
            "s",
            "string",
            lower(
              rule.id.includes("vowel") ? "aeibcd" : rule.id === "alphabet" ? "abcd" : "abcd",
              [6, 9],
              60,
            ),
          ],
        ],
        returns: ask.returns,
        solve: (s) => ask.run(subs(s).filter(rule.ok)),
        hints: [
          "All stretches: a loop for the start, one for the end. That's right, and slow.",
          rule.hint,
          "Then answer for each end in turn, without looking at every start.",
        ],
        mistake: "Missing the stretches of one letter.",
        aim: "O(n), except where different ones are counted",
      }),
    ),
  );
};

/* ------------------------------------------------------------------------------- Texts and layouts */

const layouts = (): Problem[] => {
  const s1 = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    returns: "int" | "string" | "bool" | "string[]",
    run: (s: string) => JsonValue,
    hint: string,
    gen: Gen<string> = text(),
    slip = "Forgetting the last word, which no space ends.",
  ) =>
    problem<[string]>({
      slug: `str-text-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["strings", "words"],
      text: textIs,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: ["Split it into parts you can name.", hint, "Join them again at the end."],
      mistake: slip,
      aim: "O(n)",
    });
  const wide = made<string>(
    "1 to 300 characters: words with any number of spaces around them",
    (r, large) =>
      " ".repeat(r.int(0, 2)) +
      r
        .many(large ? 40 : r.int(3, 5), () => r.pick(["tea", "rain", "a", "lamp", "river"]))
        .map((w) => w + " ".repeat(r.int(1, 3)))
        .join(""),
    ["  tea ", "a"],
  );
  const sums = made<string>(
    "whole numbers with + and - between them",
    (r, large) =>
      String(r.int(1, 40)) +
      r.many(large ? 60 : r.int(2, 4), () => r.pick(["+", "-"]) + r.int(1, 40)).join(""),
    ["7", "0-5"],
  );
  return [
    s1(
      "reverse-words",
      "Words in the Opposite Order",
      "easy",
      "Return the words of `s` from the last to the first, with one space between them. `s` may have extra spaces, also at its ends.",
      "string",
      (s) => s.trim().split(/ +/).reverse().join(" "),
      "Split at spaces and throw away empty parts.",
      wide,
    ),
    s1(
      "reverse-each",
      "Each Word Backwards",
      "easy",
      "Turn every word of `s` round and leave the words where they are.",
      "string",
      (s) =>
        s
          .split(" ")
          .map((w) => [...w].reverse().join(""))
          .join(" "),
      "Change one word at a time.",
    ),
    s1(
      "last-word",
      "Length of the Last Word",
      "easy",
      "Return the length of the last word of `s`. There may be spaces after it.",
      "int",
      (s) => s.trim().split(/ +/).at(-1)?.length ?? 0,
      "Walk from the back: skip spaces, then count letters.",
      wide,
    ),
    s1(
      "squeeze",
      "Only One Space",
      "easy",
      "Remove spaces at both ends of `s`, and wherever several stand in a row keep one.",
      "string",
      (s) => s.trim().split(/ +/).join(" "),
      "Copy a space only if a word came before it and another one follows.",
      wide,
    ),
    s1(
      "titles",
      "Every Word With a Capital",
      "easy",
      "Give every word of `s` a capital first letter.",
      "string",
      (s) =>
        s
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" "),
      "The letter after a space, and the very first one.",
    ),
    s1(
      "initials",
      "Initials",
      "easy",
      "Return the first letters of all words as capitals, without spaces.",
      "string",
      (s) =>
        s
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase())
          .join(""),
      "One letter from each word.",
    ),
    s1(
      "camel",
      "Words to camelCase",
      "easy",
      "Join the words of `s` without spaces. Every word but the first gets a capital first letter.",
      "string",
      (s) =>
        s
          .split(" ")
          .map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w))
          .join(""),
      "Remember whether a space came just before.",
    ),
    s1(
      "snake",
      "camelCase to Words",
      "easy",
      "`s` is one name in camelCase. Put a space before each capital letter and make it small.",
      "string",
      (s) => s.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`),
      "Look at one letter at a time.",
      made(
        "1 to 100 letters, the first one small",
        (r) =>
          r
            .many(r.int(2, 4), (i) => {
              const w = r.pick(["tea", "lamp", "price", "total", "user", "name"]);
              return i ? w.charAt(0).toUpperCase() + w.slice(1) : w;
            })
            .join(""),
        ["tea", "aB"],
      ),
    ),
    s1(
      "length-sort",
      "Shortest Words First",
      "easy",
      "Return the words of `s` from the shortest to the longest. Words of the same length keep their order.",
      "string",
      (s) =>
        s
          .split(" ")
          .sort((a, b) => a.length - b.length)
          .join(" "),
      "Use a sort that's stable, or lists by length.",
    ),
    s1(
      "sum",
      "Work Out a Sum",
      "easy",
      "`s` is a sum such as `12+7-3`. Return its value.",
      "int",
      (s) => sum((s.match(/[+-]?\d+/g) ?? []).map(Number)),
      "Keep the sign that came before the number you're reading.",
      sums,
      "Forgetting to add the last number.",
    ),
    s1(
      "numbers",
      "Add the Numbers in a Text",
      "easy",
      "Letters and digits are mixed in `s`. Digits that stand together form one number. Return the sum of all numbers.",
      "int",
      (s) => sum((s.match(/\d+/g) ?? []).map(Number)),
      "The number so far times 10, plus the next digit. A letter ends it.",
      made(
        "1 to 200 letters and digits",
        (r, large) =>
          r.many(large ? 50 : r.int(3, 5), () => r.pick(["a", "bc", "x"]) + r.int(0, 120)).join(""),
        ["a", "12"],
      ),
      "Forgetting a number at the very end.",
    ),
    s1(
      "parse",
      "Text to Number",
      "medium",
      "Read a whole number from `s`: skip spaces in front, take one sign `+` or `-` if there is one, then digits until something else comes. Return the number, or 0 if there are no digits. Numbers beyond -2147483648 and 2147483647 become the nearer of the two.",
      "int",
      (s) => {
        const m = /^ *([+-]?\d+)/.exec(s);
        return Math.max(-2147483648, Math.min(2147483647, m ? Number(m[1]) : 0)) + 0;
      },
      "Four steps, one after the other: spaces, sign, digits, limits.",
      made(
        "0 to 30 characters",
        (r) =>
          " ".repeat(r.int(0, 2)) +
          r.pick(["", "-", "+", "+-"]) +
          r.pick(["42", "007", "91283472332", "13 tea", "x12", "2147483648"]),
        ["", "-"],
      ),
      "Checking the limits after the number has already overflowed.",
    ),
    s1(
      "next-letters",
      "The Shortest Unused Word",
      "medium",
      "Return the shortest text of small letters that does **not** stand in `s`; of several, the first in the alphabet.",
      "string",
      (s) => {
        const abc = [..."abcdefghijklmnopqrstuvwxyz"];
        let l = abc;
        for (;;) {
          const f = l.find((w) => !s.includes(w));
          if (f) return f;
          l = l.flatMap((w) => abc.map((c) => w + c));
        }
      },
      "One letter first. If all 26 are there, two letters.",
      made(
        "1 to 300 lowercase letters",
        (r, large) =>
          (r.int(0, 1) ? "abcdefghijklmnopqrstuvwxyz" : "abcde") +
          r.many(large ? 200 : 4, () => r.pick([..."abcdefgh"])).join(""),
        ["a", "b"],
      ),
    ),
    s1(
      "first-alone",
      "The First Letter That's Alone",
      "easy",
      "Return the index of the first letter that stands only once in `s`, or -1.",
      "int",
      (s) => [...s].findIndex((c) => s.indexOf(c) === s.lastIndexOf(c)),
      "Count first, then walk again.",
      lower("abcd"),
    ),
    s1(
      "frequency",
      "Letters by Frequency",
      "medium",
      "Sort the letters of `s` by how often they appear, the most common first; equally common ones by the alphabet. Equal letters stand together.",
      "string",
      (s) => {
        const n = (c: string) => s.split(c).length - 1;
        return [...s].sort((a, b) => n(b) - n(a) || (a < b ? -1 : a > b ? 1 : 0)).join("");
      },
      "Count, sort the different letters, then write each as often as it came.",
      lower("abcde", [7, 11]),
    ),
    s1(
      "rearrange",
      "No Two Alike Side by Side",
      "medium",
      "Return true if the letters of `s` can be put in an order in which no two equal ones stand side by side.",
      "bool",
      (s) =>
        Math.max(...[...new Set(s)].map((c) => s.split(c).length - 1)) <= Math.ceil(s.length / 2),
      "Only the most common letter can spoil it.",
      lower("aab", [4, 9]),
    ),
    s1(
      "pangram",
      "Every Letter of the Alphabet?",
      "easy",
      "Return how many of the 26 letters do **not** stand in `s`, small or capital.",
      "int",
      (s) => 26 - new Set(s.toLowerCase().replace(/[^a-z]/g, "")).size,
      "A set of the letters you've seen.",
    ),
    s1(
      "period",
      "Built From a Repeated Piece?",
      "medium",
      "Return the shortest piece that gives `s` when it's written one or more times in a row.",
      "string",
      (s) => {
        for (let k = 1; ; k += 1)
          if (s.length % k === 0 && s.slice(0, k).repeat(s.length / k) === s) return s.slice(0, k);
      },
      "Only divisors of the length can work.",
      made(
        "1 to 300 lowercase letters",
        (r, large) =>
          r.pick(["ab", "abc", "a", "aab"]).repeat(r.int(1, large ? 60 : 4)) +
          (r.int(0, 2) ? "" : "c"),
        ["a", "aa"],
      ),
    ),
    s1(
      "brackets-out",
      "Outside the Brackets",
      "easy",
      "Return `s` without its round brackets and everything between them. Brackets always come in pairs and may stand inside each other.",
      "string",
      (s) => {
        let d = 0;
        return [...s]
          .filter((c) => {
            if (c === "(") d += 1;
            const keep = d === 0;
            if (c === ")") d -= 1;
            return keep;
          })
          .join("");
      },
      "Count how many brackets are open.",
      made(
        "1 to 200 letters and round brackets",
        (r) => r.many(r.int(2, 4), () => r.pick(["ab", "(c)", "d", "(e(f)g)", "h"])).join(""),
        ["a", "()"],
      ),
    ),
    problem<[string, number]>({
      slug: "str-text-wrap",
      title: "Break Into Lines",
      level: "medium",
      module: 3,
      tags: ["strings", "words"],
      text: "Put the words of `s` into lines of at most `width` characters, with one space between words. Each line takes as many words as fit. Return the lines.",
      name: "wrap",
      params: [
        ["s", "string", text()],
        ["width", "int", whole(8, 14, 40)],
      ],
      returns: "string[]",
      solve: (s, w) => {
        const out: string[] = [];
        for (const x of s.split(" ")) {
          const l = out.at(-1);
          if (l !== undefined && l.length + 1 + x.length <= w) out[out.length - 1] = `${l} ${x}`;
          else out.push(x);
        }
        return out;
      },
      hints: [
        "Keep the line that's open.",
        "Does the next word fit, together with a space?",
        "Don't lose the last line.",
      ],
      mistake: "Counting a space at the end of a line.",
      aim: "O(n)",
    }),
    problem<[string[]]>({
      slug: "str-text-common-start",
      title: "The Beginning They All Share",
      level: "easy",
      module: 3,
      tags: ["strings", "words"],
      text: "Return the longest beginning that all words share. It may be empty.",
      name: "common_start",
      params: [
        [
          "words",
          "string[]",
          words({
            from: ["flower", "flow", "flown", "flows", "floor", "flowing"],
            small: [2, 4],
            most: 100,
          }),
        ],
      ],
      returns: "string",
      solve: (l) => {
        const f = l[0] ?? "";
        let k = f.length;
        while (!l.every((w) => w.startsWith(f.slice(0, k)))) k -= 1;
        return f.slice(0, k);
      },
      hints: [
        "Start with the whole first word.",
        "Shorten it until the next word begins with it.",
        "Or compare only the first and the last word in alphabetical order.",
      ],
      mistake: "Reading past the end of a short word.",
      aim: "O(total letters)",
    }),
    problem<[string[]]>({
      slug: "str-text-chain",
      title: "A Chain of Words",
      level: "easy",
      module: 3,
      tags: ["strings", "words"],
      text: "Return how many words you can read before the chain breaks. The chain goes on while a word begins with the last letter of the one before it.",
      name: "chain",
      params: [
        [
          "words",
          "string[]",
          words({
            from: ["tea", "apple", "egg", "goat", "tree", "ear", "rat", "table"],
            small: [4, 7],
          }),
        ],
      ],
      returns: "int",
      solve: (l) => {
        let k = 1;
        while (k < l.length && l[k]?.[0] === l[k - 1]?.at(-1)) k += 1;
        return k;
      },
      hints: [
        "Compare each word with the one before it.",
        "Last letter of the old, first letter of the new.",
        "One word is a chain of 1.",
      ],
      mistake: "Counting the links in place of the words.",
      aim: "O(n)",
    }),
    problem<[number]>({
      slug: "str-text-say",
      title: "Say What You See",
      level: "medium",
      module: 3,
      tags: ["strings", "simulation"],
      text: "The first text is `1`. Each next one says what the one before looks like: one 1 is `11`, two 1s are `21`, one 2 and one 1 are `1211`. Return text number `n`, counted from 1.",
      name: "say",
      params: [["n", "int", whole(1, 8, 20)]],
      returns: "string",
      solve: (n) => {
        let s = "1";
        for (let i = 1; i < n; i += 1)
          s = chunks(s)
            .map((g) => g.length + g.charAt(0))
            .join("");
        return s;
      },
      hints: [
        "Write a function that describes one text.",
        "Then call it n - 1 times.",
        "It's the packing of equal neighbours, with the count in front.",
      ],
      mistake: "Running once too often.",
    }),
    problem<[number]>({
      slug: "str-text-words",
      title: "A Number in Words",
      level: "hard",
      module: 3,
      tags: ["strings", "simulation"],
      text: "Return `n` in English words, in small letters, with one space between them and without `and`: 1234 is `one thousand two hundred thirty four`.",
      name: "in_words",
      params: [["n", "int", whole(0, 9999, 999999)]],
      returns: "string",
      solve: (n) => {
        const u =
            "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
              " ",
            ),
          t = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
        const say = (v: number): string[] =>
          v < 20
            ? v
              ? [u[v] ?? ""]
              : []
            : v < 100
              ? [t[Math.floor(v / 10)] ?? "", ...say(v % 10)]
              : v < 1000
                ? [u[Math.floor(v / 100)] ?? "", "hundred", ...say(v % 100)]
                : [...say(Math.floor(v / 1000)), "thousand", ...say(v % 1000)];
        return n ? say(n).join(" ") : "zero";
      },
      hints: [
        "Write a function for numbers below 1,000 first.",
        "Below 20 every number has its own word.",
        "Thousands use the same function again.",
      ],
      mistake: "Saying `zero` at the end of 20.",
    }),
  ].map((entry) => entry as Problem);
};

/* ------------------------------------------------------------------------- Changing binary texts */

const binary = (): Problem[] => {
  const bits = word("01", { small: [6, 10], most: 60, say: "characters, each 0 or 1" });
  const s1 = (
    id: string,
    name: string,
    level: Difficulty,
    textIs: string,
    run: (s: string) => JsonValue,
    hint: string,
  ) =>
    problem<[string]>({
      slug: `str-bit-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["strings", "counting"],
      text: `\`s\` is made of 0 and 1. ${textIs}`,
      name: "solve",
      params: [["s", "string", bits]],
      returns: "int",
      solve: run,
      hints: ["Try it by hand with `0110`.", hint, "One or two walks are enough."],
      mistake: "Trying every way to change the text.",
      aim: "O(n)",
    });
  const c = (s: string, x: string) => s.split(x).length - 1;
  const cuts = (s: string) =>
    Array.from({ length: s.length + 1 }, (_, i) => [s.slice(0, i), s.slice(i)] as const);
  return [
    s1(
      "alternate",
      "Changes Until They Take Turns",
      "easy",
      "In one step you may change one character. Return the fewest steps after which no two neighbours are equal.",
      (s) => {
        const a = [...s].filter((v, i) => Number(v) !== i % 2).length;
        return Math.min(a, s.length - a);
      },
      "Only two results are possible: one begins with 0, the other with 1.",
    ),
    s1(
      "zeros-first",
      "Changes Until the Zeros Come First",
      "medium",
      "In one step you may change one character. Return the fewest steps after which no 0 stands behind a 1.",
      (s) => Math.min(...cuts(s).map(([a, b]) => c(a, "1") + c(b, "0"))),
      "Try every cut: ones before it and zeros after it must change.",
    ),
    s1(
      "delete-order",
      "Deletions Until It's in Order",
      "medium",
      "Return the fewest characters you must delete so that no 0 stands behind a 1.",
      (s) => Math.min(...cuts(s).map(([a, b]) => c(a, "1") + c(b, "0"))),
      "Walk from the left: either delete this 0, or delete all the ones so far.",
    ),
    s1(
      "equal",
      "Longest Balanced Stretch",
      "medium",
      "Return the length of the longest stretch with as many 0 as 1.",
      (s) =>
        Math.max(
          0,
          ...subs(s)
            .filter((p) => c(p, "0") === c(p, "1"))
            .map((p) => p.length),
        ),
      "Count +1 and -1, and remember where each running sum stood first.",
    ),
    s1(
      "groups",
      "Balanced Groups",
      "easy",
      "Count the stretches that have as many 0 as 1 **and** in which all 0 stand together and all 1 stand together, such as `0011` or `10`.",
      (s) => {
        const g = (s.match(/0+|1+/g) ?? []).map((x) => x.length);
        return sum(g.slice(1).map((v, i) => Math.min(v, g[i] ?? 0)));
      },
      "Write down the sizes of the groups. Each two neighbours give the smaller of both.",
    ),
    s1(
      "cut",
      "The Best Cut",
      "easy",
      "Cut `s` into two parts, neither empty. The score is the number of 0 on the left plus the number of 1 on the right. Return the best score, or 0 for a single character.",
      (s) =>
        Math.max(
          0,
          ...cuts(s)
            .filter(([a, b]) => a && b)
            .map(([a, b]) => c(a, "0") + c(b, "1")),
        ),
      "Count all ones first. Then move the cut one place at a time.",
    ),
    s1(
      "together",
      "Swaps to Bring the Ones Together",
      "medium",
      "In one step you may swap any two characters. Return the fewest steps after which all 1 stand side by side.",
      (s) => {
        const k = c(s, "1");
        return k
          ? Math.min(
              ...[...s].flatMap((_, i) => (i + k <= s.length ? [c(s.slice(i, i + k), "0")] : [])),
            )
          : 0;
      },
      "Slide a window as long as there are ones: every 0 inside needs a swap.",
    ),
    s1(
      "gap",
      "Longest Gap Between Ones",
      "easy",
      "Return the largest distance between two neighbouring 1, or 0 if there are fewer than two.",
      (s) => {
        const at = [...s].flatMap((v, i) => (v === "1" ? [i] : []));
        return Math.max(0, ...at.slice(1).map((v, i) => v - (at[i] ?? 0)));
      },
      "Remember where the last 1 stood.",
    ),
    s1(
      "one-row",
      "How Many Rows of Ones?",
      "easy",
      "Return how many separate groups of neighbouring 1 there are.",
      (s) => (s.match(/1+/g) ?? []).length,
      "Count the places where a 1 follows a 0 or the start.",
    ),
    s1(
      "flip-one",
      "Longest Row After One Change",
      "medium",
      "You may change one 0 into 1. Return the length of the longest group of 1 you can get.",
      (s) =>
        Math.max(
          ...[...s].map((_, i) =>
            Math.max(
              ...((s.slice(0, i) + "1" + s.slice(i + 1)).match(/1+/g) ?? [""]).map((g) => g.length),
            ),
          ),
        ),
      "Keep the group before the last 0 and the one after it.",
    ),
    s1(
      "value",
      "Steps Down to Zero",
      "easy",
      "Read `s` as a binary number. If it's even, halve it; if it's odd, take 1 away. Return how many steps it takes to reach 0.",
      (s) => {
        const t = s.replace(/^0+/, "");
        return t ? t.length - 1 + c(t, "1") : 0;
      },
      "Each 1 costs one step, and each digit after the first another one.",
    ),
    s1(
      "three",
      "Can It Be Divided by 3?",
      "medium",
      "Read `s` as a binary number, which may be too long for any number type. Return its remainder when divided by 3.",
      (s) => Number(BigInt(`0b${s}`) % 3n),
      "The remainder so far times 2, plus the next digit, remainder again.",
    ),
    s1(
      "prime-ones",
      "Prime Counts of Ones",
      "medium",
      "Return how many beginnings of `s` (its first character, its first two, and so on) hold a prime number of 1.",
      (s) => [...s].filter((_, i) => isPrime(c(s.slice(0, i + 1), "1"))).length,
      "Keep the count while you walk.",
    ),
  ];
};

export const STRINGS: Family[] = [
  family("dsa_strings", "Kinds of characters", characters),
  family("dsa_strings", "Words in a text", wordsInText),
  family("dsa_strings", "Palindromes", palindromes),
  family("dsa_strings", "One text in another", searching),
  family("dsa_strings", "Stretches of letters", stretchCounts),
  family("dsa_strings", "Zeros and ones", binary),
  family("dsa_strings", "Codes and packing", codes),
  family("dsa_strings", "Texts and layouts", layouts),
];
