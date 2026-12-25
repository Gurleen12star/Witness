import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  ints,
  made,
  problem,
  sum,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const nums = ints(1, 20, { small: [5, 9], most: 700 });

/* --------------------------------------------------------------------------- The next one that's larger */

const WAYS = [
  {
    id: "next",
    name: "Next",
    where: "to the right of",
    order: (i: number, n: number) => Array.from({ length: n - i - 1 }, (_, d) => i + 1 + d),
    hint: "Walk from the left. The stack holds places that still wait for an answer.",
  },
  {
    id: "previous",
    name: "Last",
    where: "to the left of",
    order: (i: number) => Array.from({ length: i }, (_, d) => i - 1 - d),
    hint: "Walk from the left. What's on the stack are the only candidates; those that can't win any more go.",
  },
  {
    id: "round",
    name: "Next Around the Ring:",
    where: "after",
    order: (i: number, n: number) => Array.from({ length: n - 1 }, (_, d) => (i + 1 + d) % n),
    hint: "The list is a ring: walk through it twice.",
  },
] as const;
const THAN = [
  { id: "greater", name: "Larger", text: "greater than", ok: (a: number, b: number) => a > b },
  { id: "smaller", name: "Smaller", text: "less than", ok: (a: number, b: number) => a < b },
  {
    id: "greater-equal",
    name: "Larger or Equal",
    text: "greater than or equal to",
    ok: (a: number, b: number) => a >= b,
  },
  {
    id: "smaller-equal",
    name: "Smaller or Equal",
    text: "less than or equal to",
    ok: (a: number, b: number) => a <= b,
  },
] as const;
const GIVES = [
  {
    id: "value",
    name: "Number",
    text: "that number, or -1 if there is none",
    run: (l: number[], _: number, j: number) => (j < 0 ? -1 : (l[j] ?? 0)),
  },
  {
    id: "place",
    name: "Number's Index",
    text: "its index, or -1 if there is none",
    run: (_l: number[], _: number, j: number) => j,
  },
  {
    id: "distance",
    name: "Number: How Far?",
    text: "how many steps away it is, or 0 if there is none",
    run: (l: number[], i: number, j: number) =>
      j < 0 ? 0 : (j - i + l.length) % l.length === 0 ? 0 : Math.abs(j - i),
  },
  {
    id: "sum",
    name: "Number, All Added",
    text: "",
    run: (l: number[], _: number, j: number) => (j < 0 ? 0 : (l[j] ?? 0)),
  },
] as const;
const nextOnes = (): Problem[] =>
  WAYS.flatMap((way) =>
    THAN.flatMap((than) =>
      GIVES.map((give) => {
        const all = give.id === "sum";
        return problem<[number[]]>({
          slug: `stk-${way.id}-${than.id}-${give.id}`,
          title: `${way.name} ${than.name} ${give.name}`,
          level: "medium",
          module: 2,
          tags: ["monotonic stack"],
          text: `${way.id === "round" ? "`nums` is a ring: after the last number comes the first. " : ""}For each number of \`nums\`, find the nearest one ${way.where} it that's ${than.text} it${way.id === "round" ? ", going to the right and once around at most" : ""}. ${all ? "Add up the numbers you find (nothing for those that have none) and return the sum." : `Return for each place ${give.text}.`}`,
          name: "solve",
          params: [["nums", "int[]", nums]],
          returns: all ? "int" : "int[]",
          solve: (l) => {
            const out = l.map((v, i) => {
              const j = way.order(i, l.length).find((k) => than.ok(l[k] ?? 0, v)) ?? -1;
              return give.id === "distance" && way.id === "round" && j >= 0
                ? (j - i + l.length) % l.length
                : give.run(l, i, j);
            });
            return all ? sum(out) : out;
          },
          hints: [
            "Looking for each number anew takes n² steps. Which numbers are still waiting?",
            way.hint,
            "Each number goes onto the stack once and leaves it once: that's O(n).",
          ],
          mistake: "Keeping values on the stack when you need their places.",
          aim: "O(n)",
        });
      }),
    ),
  );

/* --------------------------------------------------------------------------------- Stretches and their ends */

const pieces = (l: number[]) =>
  l.flatMap((_, i) => l.slice(i).map((_, d) => l.slice(i, i + d + 1)));
const stretches = (): Problem[] => {
  const g = ints(1, 12, { small: [4, 7], most: 90 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => number,
    hint: string,
    gen: Gen<number[]> = g,
  ) =>
    problem<[number[]]>({
      slug: `stk-part-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["monotonic stack", "subarrays"],
      text,
      name: "solve",
      params: [["nums", "int[]", gen]],
      returns: "int",
      solve: run,
      hints: [
        "Don't walk over the stretches. Ask for each number: in how many of them does it decide?",
        hint,
        "The nearest smaller or larger numbers on both sides give the borders.",
      ],
      mistake:
        "Counting twice when equal numbers stand in one stretch: use “less” on one side and “less or equal” on the other.",
      aim: "O(n)",
    });
  const max = (l: number[]) => Math.max(...l),
    min = (l: number[]) => Math.min(...l);
  const total = (f: (p: number[]) => number) => (l: number[]) => sum(pieces(l).map(f));
  const count = (f: (p: number[]) => boolean) => (l: number[]) => pieces(l).filter(f).length;
  const bars = ints(0, 9, { small: [5, 8], most: 90 });
  const area = (l: number[]) => Math.max(0, ...pieces(l).map((p) => p.length * min(p)));
  return [
    one(
      "sum-min",
      "Sum of All Smallest Numbers",
      "hard",
      "Take the smallest number of every stretch of neighbours in `nums`, and return the sum of them all.",
      total(min),
      "A number is the smallest from the last smaller one on its left to the next smaller one on its right.",
    ),
    one(
      "sum-max",
      "Sum of All Largest Numbers",
      "hard",
      "Take the largest number of every stretch of neighbours in `nums`, and return the sum of them all.",
      total(max),
      "A number is the largest between the nearest larger ones on both sides.",
    ),
    one(
      "sum-spread",
      "Sum of All Spreads",
      "hard",
      "The spread of a stretch is its largest minus its smallest number. Return the sum of the spreads of all stretches.",
      total((p) => max(p) - min(p)),
      "All largest numbers minus all smallest ones.",
    ),
    one(
      "first-min",
      "The First Is the Smallest",
      "medium",
      "Count the stretches whose first number isn't greater than any other in them.",
      count((p) => p[0] === min(p)),
      "From each start, the next smaller number ends it.",
    ),
    one(
      "last-max",
      "The Last Is the Largest",
      "medium",
      "Count the stretches whose last number isn't less than any other in them.",
      count((p) => p.at(-1) === max(p)),
      "From each end, the last larger number on the left limits the starts.",
    ),
    one(
      "ends-max",
      "Both Ends Are the Largest",
      "hard",
      "Count the stretches whose first and last number are both equal to their largest one.",
      count((p) => p[0] === max(p) && p.at(-1) === max(p)),
      "A falling stack with counts: equal numbers that see each other make pairs.",
    ),
    one(
      "best-min",
      "Length Times the Smallest",
      "hard",
      "The score of a stretch is its length times its smallest number. Return the largest score.",
      area,
      "For each number: how far can a stretch reach in which it's the smallest?",
    ),
    one(
      "best-sum-min",
      "Sum Times the Smallest",
      "hard",
      "The score of a stretch is its sum times its smallest number. Return the largest score.",
      (l) => Math.max(...pieces(l).map((p) => sum(p) * min(p))),
      "The same borders, with running sums for the sum.",
    ),
    one(
      "histogram",
      "The Largest Rectangle",
      "hard",
      "`nums[i]` is the height of a bar of width 1. Return the area of the largest rectangle that fits into the bars.",
      area,
      "A bar leaves the stack when a lower one comes: then you know how far it reached.",
      bars,
    ),
    one(
      "histogram-square",
      "The Largest Square in Bars",
      "hard",
      "`nums[i]` is the height of a bar of width 1. Return the side of the largest square that fits into the bars.",
      (l) => Math.max(0, ...pieces(l).map((p) => Math.min(p.length, min(p)))),
      "For each bar: the smaller of its height and its reach.",
      bars,
    ),
    one(
      "width",
      "The Widest Ramp",
      "medium",
      "A ramp is a pair i < j with `nums[i] <= nums[j]`. Return the largest j - i, or 0.",
      (l) => Math.max(0, ...l.flatMap((a, i) => l.map((b, j) => (i < j && a <= b ? j - i : 0)))),
      "Only new lows from the left can begin the best ramp. Then walk from the right.",
    ),
    one(
      "pattern",
      "Low, High, Middle",
      "medium",
      "Count the triples i < j < k with `nums[i] < nums[k] < nums[j]`.",
      (l) => {
        let n = 0;
        l.forEach((a, i) =>
          l.forEach((b, j) =>
            l.forEach((c, k) => {
              if (i < j && j < k && a < c && c < b) n += 1;
            }),
          ),
        );
        return n;
      },
      "To ask only whether one exists, a stack from the right is enough. For the count, keep how many smaller ones stand on the left.",
      ints(1, 12, { small: [5, 8], most: 50 }),
    ),
    one(
      "seen-right",
      "Who Sees the Sea?",
      "easy",
      "Houses of the heights `nums` stand in a row; the sea is on the right. A house sees it when all houses to its right are lower. Return how many do.",
      (l) => l.filter((v, i) => l.slice(i + 1).every((w) => w < v)).length,
      "Walk from the right and remember the highest.",
    ),
    one(
      "visible",
      "Who Sees Whom?",
      "hard",
      "People of the heights `nums` stand in a line. Two see each other when everybody between them is lower than both. Return how many pairs do.",
      (l) => {
        let n = 0;
        l.forEach((a, i) =>
          l.forEach((b, j) => {
            if (i < j && l.slice(i + 1, j).every((v) => v < Math.min(a, b))) n += 1;
          }),
        );
        return n;
      },
      "When somebody comes, all lower ones at the top of the stack are seen and go. The next one is seen too.",
    ),
    one(
      "remove-rounds",
      "Until Nobody Has to Go",
      "hard",
      "In each round, every number that's less than the number right before it is removed, all at once. Return after how many rounds nothing changes any more.",
      (l) => {
        let c = l,
          n = 0;
        for (;;) {
          const d = c.filter((v, i) => !i || v >= (c[i - 1] ?? 0));
          if (d.length === c.length) return n;
          c = d;
          n += 1;
        }
      },
      "For each number, ask in which round it goes: one more than the latest of those between it and the larger one before it.",
    ),
  ];
};

/* ---------------------------------------------------------------------------------------------- Brackets */

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const valid = (s: string) => {
  const st: string[] = [];
  for (const c of s) {
    if ("([{".includes(c)) st.push(c);
    else if (st.pop() !== PAIRS[c]) return false;
  }
  return !st.length;
};
const nested =
  (kinds: string[]) =>
  (
    r: { int: (a: number, b: number) => number; pick: <X>(l: readonly X[]) => X },
    large: boolean,
  ) => {
    let s = "";
    const build = (depth: number): string => {
      let t = "";
      for (let i = r.int(1, large ? 5 : 2); i > 0; i -= 1) {
        const k = r.pick(kinds);
        t += k.charAt(0) + (depth && r.int(0, 2) ? build(depth - 1) : "") + k.charAt(1);
      }
      return t;
    };
    s = build(large ? 3 : 2);
    return s;
  };
const good = (kinds: string[]): Gen<string> =>
  made(
    `balanced brackets, up to 500 characters`,
    (r, large) =>
      nested(kinds)(r, large)
        .slice(0, 500)
        .replace(/^(.*)$/, (t) => (valid(t) ? t : (kinds[0] ?? "()"))),
    [kinds[0] ?? "()", (kinds[0] ?? "()").repeat(2)],
  );
const broken = (kinds: string[]): Gen<string> =>
  made(
    `1 to 500 brackets`,
    (r, large) => {
      const l = [...nested(kinds)(r, large)].slice(0, 400);
      for (let i = r.int(0, 2); i > 0; i -= 1) {
        if (r.int(0, 1)) l.splice(r.int(0, l.length - 1), 1);
        else l.splice(r.int(0, l.length), 0, r.pick([...kinds.join("")]));
      }
      return l.join("") || "(";
    },
    ["(", ")("],
  );
const depth = (s: string) => {
  let d = 0,
    b = 0;
  for (const c of s) {
    d += c === "(" ? 1 : c === ")" ? -1 : 0;
    b = Math.max(b, d);
  }
  return b;
};
const brackets = (): Problem[] => {
  const R = ["()"],
    ALL = ["()", "[]", "{}"];
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "bool" | "string" | "int[]",
    run: (s: string) => JsonValue,
    hint: string,
    gen: Gen<string>,
  ) =>
    problem<[string]>({
      slug: `stk-brk-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["stack", "brackets"],
      text,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Read from the left. What must you remember about the brackets that are still open?",
        hint,
        "What if the text ends too early, or a bracket closes that never opened?",
      ],
      mistake: "Only counting, when the kinds have to match as well.",
      aim: "O(n)",
    });
  const balance = (s: string) => {
    let open = 0,
      miss = 0;
    for (const c of s)
      if (c === "(") open += 1;
      else if (open) open -= 1;
      else miss += 1;
    return [open, miss] as const;
  };
  const fix = (s: string) => {
    const st: number[] = [],
      bad = new Set<number>();
    [...s].forEach((c, i) => {
      if (c === "(") st.push(i);
      else if (st.length) st.pop();
      else bad.add(i);
    });
    st.forEach((i) => bad.add(i));
    return [...s].filter((_, i) => !bad.has(i)).join("");
  };
  const longest = (s: string) => {
    let b = 0;
    for (let i = 0; i < s.length; i += 1)
      for (let j = i + 2; j <= s.length; j += 2) if (valid(s.slice(i, j))) b = Math.max(b, j - i);
    return b;
  };
  const partner = (s: string) => {
    const st: number[] = [],
      o: number[] = Array<number>(s.length).fill(-1);
    [...s].forEach((c, i) => {
      if (c === "(") st.push(i);
      else {
        const j = st.pop();
        if (j !== undefined) {
          o[i] = j;
          o[j] = i;
        }
      }
    });
    return o;
  };
  const star = made<string>(
    "1 to 60 characters: `(`, `)` and `*`",
    (r, large) => {
      const l = [...nested(R)(r, large)].slice(0, 60);
      return l.map((c) => (r.int(0, 3) ? c : "*")).join("") + (r.int(0, 2) ? "" : ")");
    },
    ["*", "(*)"],
  );
  const small = made<string>(
    "1 to 60 round brackets",
    (r, large) =>
      (nested(R)(r, large).slice(0, large ? 60 : 12) + (r.int(0, 1) ? ")" : "(")).slice(0, 60),
    ["(", "()"],
  );
  return [
    one(
      "valid",
      "Do the Brackets Match?",
      "easy",
      "`s` is made of `()[]{}`. Return true if every bracket is closed by its own kind and in the right order.",
      "bool",
      valid,
      "Put each opening bracket on a stack. A closing one must match the top.",
      broken(ALL),
    ),
    one(
      "valid-round",
      "Balanced Round Brackets",
      "easy",
      "`s` is made of `(` and `)`. Return true if every bracket has its partner.",
      "bool",
      valid,
      "One counter is enough: it must never fall below 0 and must end at 0.",
      broken(R),
    ),
    one(
      "depth",
      "How Deep Do They Go?",
      "easy",
      "`s` is balanced. Return the largest number of brackets that are open at the same time.",
      "int",
      depth,
      "Count up and down, and keep the largest value.",
      good(R),
    ),
    one(
      "depths",
      "The Depth of Each Pair",
      "easy",
      "`s` is balanced. Return for each opening bracket, from left to right, how many brackets are open right after it.",
      "int[]",
      (s) => {
        let d = 0;
        return [...s].flatMap((c) => (c === "(" ? [(d += 1)] : ((d -= 1), [])));
      },
      "Write the counter down after each opening bracket.",
      good(R),
    ),
    one(
      "add",
      "The Fewest to Add",
      "medium",
      "Return the fewest round brackets you must insert, anywhere, so that `s` is balanced.",
      "int",
      (s) => sum([...balance(s)]),
      "Count those left open and those that closed nothing.",
      broken(R),
    ),
    one(
      "remove",
      "Throw Out the Bad Ones",
      "medium",
      "Remove the fewest brackets so that `s` is balanced: closing ones that have nothing to close, and opening ones that stay open. Return the result.",
      "string",
      fix,
      "Keep the **places** of open brackets on the stack.",
      broken(R),
    ),
    one(
      "remove-count",
      "How Many Bad Ones?",
      "easy",
      "Return how many brackets have no partner.",
      "int",
      (s) => sum([...balance(s)]),
      "The same count as for adding.",
      broken(R),
    ),
    one(
      "longest",
      "The Longest Balanced Stretch",
      "hard",
      "Return the length of the longest stretch of `s` that's balanced, or 0.",
      "int",
      longest,
      "Keep places on the stack, with the last bad place at the bottom.",
      small,
    ),
    one(
      "partner",
      "Who's My Partner?",
      "medium",
      "Return for each bracket the index of its partner, or -1 if it has none.",
      "int[]",
      partner,
      "When one closes, the top of the stack is its partner.",
      broken(R),
    ),
    one(
      "outer",
      "Without the Outer Pair",
      "easy",
      "`s` is balanced. It falls apart into the smallest balanced pieces that stand side by side. Remove the first and the last bracket of each piece and return what's left.",
      "string",
      (s) => {
        let d = 0;
        return [...s].filter((c) => (c === "(" ? d++ > 0 : --d > 0)).join("");
      },
      "A bracket belongs to an outer pair when the depth is 0 before it opens or after it closes.",
      good(R),
    ),
    one(
      "blocks",
      "How Many Pieces?",
      "easy",
      "`s` is balanced. Return into how many balanced pieces, side by side, it falls apart at most.",
      "int",
      (s) => {
        let d = 0,
          n = 0;
        for (const c of s) {
          d += c === "(" ? 1 : -1;
          if (!d) n += 1;
        }
        return n;
      },
      "A piece ends whenever the counter is back at 0.",
      good(R),
    ),
    one(
      "score",
      "What Are They Worth?",
      "medium",
      "`s` is balanced. `()` is worth 1, two pieces side by side are worth their sum, and brackets around a piece double it. Return what `s` is worth.",
      "int",
      (s) => {
        let d = 0,
          t = 0;
        [...s].forEach((c, i) => {
          if (c === "(") d += 1;
          else {
            d -= 1;
            if (s[i - 1] === "(") t += 2 ** d;
          }
        });
        return t;
      },
      "Each `()` counts 2 to the power of the brackets around it.",
      good(R),
    ),
    one(
      "star",
      "Brackets With a Joker",
      "hard",
      "`*` may stand for `(`, for `)` or for nothing. Return true if `s` can be balanced.",
      "bool",
      (s) => {
        let lo = 0,
          hi = 0;
        for (const c of s) {
          lo += c === "(" ? 1 : -1;
          hi += c === ")" ? -1 : 1;
          if (hi < 0) return false;
          lo = Math.max(lo, 0);
        }
        return !lo;
      },
      "Keep the smallest and the largest number of brackets that could be open.",
      star,
    ),
    one(
      "swaps",
      "Put Them in Order by Swapping",
      "medium",
      "`s` has as many `(` as `)`. In one step you may swap any two brackets. Return the fewest steps after which it's balanced.",
      "int",
      (s) => {
        let d = 0,
          w = 0;
        for (const c of s) {
          d += c === "(" ? 1 : -1;
          w = Math.min(w, d);
        }
        return Math.ceil(-w / 2);
      },
      "How far does the counter fall below 0? One swap repairs two of it.",
      made(
        "an even number of round brackets, up to 500, half of each kind",
        (r, large) => {
          const h = large ? 200 : r.int(2, 4);
          return r.shuffle([..."()".repeat(h)]).join("");
        },
        ["()", ")("],
      ),
    ),
    one(
      "kinds",
      "The First Wrong Bracket",
      "medium",
      "`s` is made of `()[]{}`. Return the index of the first closing bracket that doesn't match, or -1 if there is none. Brackets that stay open don't count.",
      "int",
      (s) => {
        const st: string[] = [];
        return [...s].findIndex((c) =>
          "([{".includes(c) ? (st.push(c), false) : st.pop() !== PAIRS[c],
        );
      },
      "Stop at the first closing bracket that isn't the partner of the top.",
      broken(ALL),
    ),
    one(
      "finish",
      "Finish the Line",
      "medium",
      "`s` is made of `()[]{}` and every closing bracket in it matches. Return the brackets that must be added at the end, in the right order.",
      "string",
      (s) => {
        const st: string[] = [];
        for (const c of s)
          if ("([{".includes(c)) st.push(c);
          else st.pop();
        return st
          .reverse()
          .map((c) => ({ "(": ")", "[": "]", "{": "}" })[c] ?? "")
          .join("");
      },
      "What's left on the stack, from top to bottom.",
      made(
        "the beginning of a balanced text",
        (r, large) => {
          const t = nested(ALL)(r, large);
          return t.slice(0, r.int(1, t.length));
        },
        ["(", "()"],
      ),
    ),
  ];
};

/* --------------------------------------------------------------------------------------- Things that vanish */

const vanish = (): Problem[] => {
  const s = (abc: string, small: [number, number] = [6, 11]) =>
    word(abc, { small, most: 500, say: "lowercase letters" });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (s: string) => JsonValue,
    returns: "string" | "int",
    hint: string,
    gen: Gen<string>,
  ) =>
    problem<[string]>({
      slug: `stk-gone-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["stack", "strings"],
      text,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "When something goes, its neighbours meet. Who could vanish next?",
        hint,
        "What's left on the stack at the end is the answer.",
      ],
      mistake: "Starting again from the left after each removal, which is slow.",
      aim: "O(n)",
    });
  const again = (t: string, re: RegExp) => {
    let a = t;
    for (;;) {
      const b = a.replace(re, "");
      if (b === a) return a;
      a = b;
    }
  };
  const keys = made<string>(
    "1 to 300 characters: letters and `#`",
    (r, large) =>
      r.many(large ? 200 : r.int(5, 9), () => (r.int(0, 2) ? r.pick([..."abcd"]) : "#")).join(""),
    ["#", "a#"],
  );
  const type = (t: string) => {
    const o: string[] = [];
    for (const c of t)
      if (c === "#") o.pop();
      else o.push(c);
    return o.join("");
  };
  const kinds: [string, string, string, RegExp, string][] = [
    ["pairs", "Pairs That Vanish", "two equal letters stand side by side, both", /(.)\1/, "abc"],
    ["ab", "AB and CD Vanish", "`ab` or `cd` stands somewhere, both letters", /ab|cd/, "abcd"],
    ["abc", "ABC Vanishes", "`abc` stands somewhere, all three letters", /abc/, "aabbcc"],
    [
      "case",
      "Large and Small Vanish",
      "a letter stands beside the same letter in the other size, such as `aA` or `Aa`, both",
      /aA|Aa|bB|Bb/,
      "aAbB",
    ],
    ["ba", "BA Vanishes", "`ba` stands somewhere, both letters", /ba/, "ab"],
    ["aab", "AAB Vanishes", "`aab` stands somewhere, all three letters", /aab/, "ab"],
    [
      "neighbours",
      "Neighbours in the Alphabet Vanish",
      "two letters that follow each other in the alphabet, in either order, such as `ab` or `cb`, stand side by side, both",
      /ab|ba|bc|cb|cd|dc/,
      "abcd",
    ],
    [
      "vowel",
      "A Vowel Eats a Letter",
      "a vowel stands right behind another letter that isn't a vowel, both",
      /[bc][ae]/,
      "abce",
    ],
    [
      "mirror",
      "ABA Vanishes",
      "`aba` or `bab` stands somewhere, all three letters",
      /aba|bab/,
      "ab",
    ],
  ];
  return [
    ...kinds.flatMap(([id, name, when, re, abc]) => {
      const text = `Whenever ${when} vanish, and the rest moves together. This goes on until nothing more can vanish; always take the place furthest to the left.`;
      return [
        one(
          id,
          name,
          id === "abc" || id === "mirror" ? "medium" : "easy",
          `${text} Return what's left of \`s\`.`,
          (t) => again(t, re),
          "string",
          "Put each letter on a stack and look at the top few letters.",
          s(abc),
        ),
        one(
          `${id}-count`,
          `${name}: How Much Is Left?`,
          id === "abc" || id === "mirror" ? "medium" : "easy",
          `${text} Return how many letters of \`s\` are left.`,
          (t) => again(t, re).length,
          "int",
          "The size of the stack at the end.",
          s(abc),
        ),
      ];
    }),
    one(
      "keys",
      "The Backspace Key",
      "easy",
      "Somebody types `s`. A `#` is the backspace key: it deletes the letter before it, if there is one. Return the text at the end.",
      type,
      "string",
      "A stack of letters; `#` takes the top away.",
      keys,
    ),
    one(
      "keys-length",
      "How Long Is the Text?",
      "easy",
      "Somebody types `s`. A `#` is the backspace key: it deletes the letter before it, if there is one. Return the length of the text at the end.",
      (t) => type(t).length,
      "int",
      "Walk from the right: count the `#` that still have to delete something.",
      keys,
    ),
    problem<[string, number]>({
      slug: "stk-gone-k",
      title: "K of a Kind Vanish",
      level: "medium",
      module: 1,
      tags: ["stack", "strings"],
      text: "Whenever `k` equal letters stand side by side, they vanish and the rest moves together. This goes on until nothing more can vanish. Return what's left of `s`.",
      name: "solve",
      params: [
        ["s", "string", s("ab", [8, 13])],
        ["k", "int", whole(2, 3, 5)],
      ],
      returns: "string",
      solve: (t, k) => {
        const st: [string, number][] = [];
        for (const c of t) {
          const p = st.at(-1);
          if (p && p[0] === c) {
            p[1] += 1;
            if (p[1] === k) st.pop();
          } else st.push([c, 1]);
        }
        return st.map(([c, n]) => c.repeat(n)).join("");
      },
      hints: [
        "When a group vanishes, its neighbours may form a new one.",
        "Keep pairs on the stack: a letter and how many of it.",
        "A count of k takes the pair away.",
      ],
      mistake: "Losing the count of the group before.",
      aim: "O(n)",
    }),
    ...(
      [
        [
          "crash",
          "Things That Collide",
          "Each number moves with the same speed: positive ones to the right, negative ones to the left. When two meet, the smaller one (without its sign) breaks; if they're equal, both do. Return those that are left.",
          (l: number[]) => {
            const st: number[] = [];
            for (const v of l) {
              let alive = true;
              while (alive && v < 0 && (st.at(-1) ?? -1) > 0) {
                const t = st.at(-1) ?? 0;
                if (t <= -v) st.pop();
                if (t >= -v) alive = false;
              }
              if (alive) st.push(v);
            }
            return st;
          },
          "Only a negative number meets those on the stack that are positive.",
        ],
        [
          "merge",
          "Numbers That Melt",
          "Whenever two equal numbers stand side by side, they melt into one with their sum. Go through `nums` from left to right; a new number may melt again with the one before it. Return the list at the end.",
          (l: number[]) => {
            const st: number[] = [];
            for (const x of l) {
              let v = x;
              while (st.length && st.at(-1) === v) {
                st.pop();
                v *= 2;
              }
              st.push(v);
            }
            return st;
          },
          "While the top equals the new number, take it and double.",
        ],
        [
          "smaller",
          "Everything Smaller Falls",
          "Go through `nums` from left to right. A new number throws out all numbers right before it that are smaller. Return the list at the end.",
          (l: number[]) => {
            const st: number[] = [];
            for (const v of l) {
              while (st.length && (st.at(-1) ?? 0) < v) st.pop();
              st.push(v);
            }
            return st;
          },
          "The stack never rises.",
        ],
      ] as [string, string, string, (l: number[]) => number[], string][]
    ).map(([id, name, text, run, hint]) =>
      problem<[number[]]>({
        slug: `stk-gone-${id}`,
        title: name,
        level: "medium",
        module: 1,
        tags: ["stack"],
        text,
        name: "solve",
        params: [
          [
            "nums",
            "int[]",
            id === "crash"
              ? made(
                  "1 to 500 whole numbers from -20 to 20, none of them 0",
                  (r, large) =>
                    r.many(large ? 400 : r.int(5, 8), () => r.int(1, 12) * (r.int(0, 1) ? 1 : -1)),
                  [[5, -5], [-3]],
                )
              : ints(1, 4, { small: [6, 9], most: 500 }),
          ],
        ],
        returns: "int[]",
        solve: run,
        hints: [
          "Look only at the new number and the one on top.",
          hint,
          "One arrival can remove many.",
        ],
        mistake: "Stopping after one collision.",
        aim: "O(n)",
      }),
    ),
  ];
};

/* -------------------------------------------------------------------------------- The smallest or largest rest */

const leftovers = (): Problem[] => {
  const d = made<string>(
    "1 to 300 digits, the first isn't 0",
    (r, large) => r.int(1, 9) + r.many(large ? 250 : r.int(4, 7), () => r.int(0, 9)).join(""),
    ["7", "10"],
  );
  const pick = (s: string, keep: number, low: boolean) => {
    const st: string[] = [];
    let drop = s.length - keep;
    for (const c of s) {
      while (drop && st.length && (low ? (st.at(-1) ?? "") > c : (st.at(-1) ?? "") < c)) {
        st.pop();
        drop -= 1;
      }
      st.push(c);
    }
    return st.slice(0, keep).join("");
  };
  const mk = (
    id: string,
    name: string,
    text: string,
    run: (s: string, k: number) => string,
    hint: string,
    gen: Gen<string>,
  ) =>
    problem<[string, number]>({
      slug: `stk-rest-${id}`,
      title: name,
      level: "hard",
      module: 3,
      tags: ["monotonic stack", "greedy"],
      text,
      name: "solve",
      params: [
        ["s", "string", gen],
        ["k", "int", whole(1, 3, 100)],
      ],
      returns: "string",
      fit: ([s, k]) => [s, Math.min(k, s.length)],
      solve: run,
      hints: [
        "The first place matters most. When is it worth removing what stands there?",
        hint,
        "If something is still to be removed at the end, it goes from the back.",
      ],
      mistake: "Forgetting to remove from the end when the text already is in order.",
      aim: "O(n)",
    });
  const l = word("abcd", { small: [5, 9], most: 300, say: "lowercase letters" });
  const clean = (t: string) => t.replace(/^0+(?=.)/, "") || "0";
  const unique = (s: string, low: boolean) => {
    const st: string[] = [];
    [...s].forEach((c, i) => {
      if (st.includes(c)) return;
      while (
        st.length &&
        (low ? (st.at(-1) ?? "") > c : (st.at(-1) ?? "") < c) &&
        s.indexOf(st.at(-1) ?? "", i) > 0
      )
        st.pop();
      st.push(c);
    });
    return st.join("");
  };
  return [
    mk(
      "small-number",
      "Remove K Digits, Stay Small",
      "Remove exactly `k` digits of the number `s` so that what's left is as small as possible. Return it without zeros in front; if nothing is left, return `0`.",
      (s, k) => clean(pick(s, s.length - k, true)),
      "A digit goes when a smaller one comes right after it.",
      d,
    ),
    mk(
      "large-number",
      "Remove K Digits, Stay Large",
      "Remove exactly `k` digits of the number `s` so that what's left is as large as possible. Return it; if nothing is left, return `0`.",
      (s, k) => pick(s, s.length - k, false) || "0",
      "A digit goes when a larger one comes right after it.",
      d,
    ),
    mk(
      "first-word",
      "The First Word of Length K",
      "Choose `k` letters of `s` without changing their order. Return the text that comes first in the alphabet.",
      (s, k) => pick(s, k, true),
      "A letter goes when a smaller one follows and enough letters are left.",
      l,
    ),
    mk(
      "last-word",
      "The Last Word of Length K",
      "Choose `k` letters of `s` without changing their order. Return the text that comes last in the alphabet.",
      (s, k) => pick(s, k, false),
      "A letter goes when a larger one follows and enough letters are left.",
      l,
    ),
    ...([true, false] as const).map((low) =>
      problem<[string]>({
        slug: `stk-rest-unique-${low ? "first" : "last"}`,
        title: low
          ? "Each Letter Once, First in the Alphabet"
          : "Each Letter Once, Last in the Alphabet",
        level: "hard",
        module: 3,
        tags: ["monotonic stack", "greedy"],
        text: `Remove letters of \`s\` until every letter that's in it stands there exactly once. Of all possible results, return the one that comes ${low ? "first" : "last"} in the alphabet.`,
        name: "solve",
        params: [["s", "string", l]],
        returns: "string",
        solve: (s) => unique(s, low),
        hints: [
          "A letter on the stack may go only if it comes again later.",
          "Remember the last place of each letter.",
          "A letter that's already on the stack is skipped.",
        ],
        mistake: "Removing the last copy of a letter.",
        aim: "O(n)",
      }),
    ),
  ];
};

/* --------------------------------------------------------------------------------------- Working out sums */

type Tok = string;
const calc = (t: Tok[]): number => {
  const st: number[] = [];
  for (const x of t) {
    if (/^-?\d+$/.test(x)) st.push(Number(x));
    else {
      const b = st.pop() ?? 0,
        a = st.pop() ?? 0;
      st.push(x === "+" ? a + b : x === "-" ? a - b : x === "*" ? a * b : Math.trunc(a / b));
    }
  }
  return st.pop() ?? 0;
};
type Tree = number | [string, Tree, Tree];
const RANK: Record<string, number> = { "+": 1, "-": 1, "*": 2 };
const post = (t: Tree): Tok[] =>
  typeof t === "number" ? [String(t)] : [...post(t[1]), ...post(t[2]), t[0]];
const pre = (t: Tree): Tok[] =>
  typeof t === "number" ? [String(t)] : [t[0], ...pre(t[1]), ...pre(t[2])];
const inn = (t: Tree, up = 0): string => {
  if (typeof t === "number") return String(t);
  const k = RANK[t[0]] ?? 1;
  const s = `${inn(t[1], k)}${t[0]}${inn(t[2], k + 1)}`;
  return k < up ? `(${s})` : s;
};
const random = (
  r: { int: (a: number, b: number) => number; pick: <X>(l: readonly X[]) => X },
  size: number,
  ops: string[],
): Tree => {
  if (size <= 1) return r.int(1, 9);
  const left = r.int(1, size - 1);
  return [r.pick(ops), random(r, left, ops), random(r, size - left, ops)];
};
const parse = (s: string): Tree => {
  let i = 0;
  const atom = (): Tree => {
    if (s[i] === "(") {
      i += 1;
      const t = low();
      i += 1;
      return t;
    }
    let n = "";
    while (/\d/.test(s[i] ?? "")) n += s[i++];
    return Number(n);
  };
  const high = (): Tree => {
    let t = atom();
    while (s[i] === "*") {
      i += 1;
      t = ["*", t, atom()];
    }
    return t;
  };
  const low = (): Tree => {
    let t = high();
    while (s[i] === "+" || s[i] === "-") {
      const o = s[i++] ?? "+";
      t = [o, t, high()];
    }
    return t;
  };
  return low();
};
const sums = (): Problem[] => {
  const size = (large: boolean) => (large ? 14 : 4);
  const infix = (ops: string[], flat = false): Gen<string> =>
    made(
      `a sum of up to 60 characters with whole numbers from 1 to 9${flat ? "" : " and round brackets"}, no spaces`,
      (r, large) =>
        flat
          ? r.many(size(large) * 2 - 1, (i) => (i % 2 ? r.pick(ops) : r.int(1, 9))).join("")
          : inn(random(r, r.int(3, size(large) + 1), ops)),
      ["7", ops.includes("*") ? "2*3" : "2-3"],
    );
  const toks = (f: (t: Tree) => Tok[]): Gen<string[]> =>
    made(
      "1 to 60 parts: whole numbers from 1 to 9 and `+`, `-`, `*`",
      (r, large) => f(random(r, r.int(3, size(large)), ["+", "-", "*"])),
      [["7"], f(["-", 2, 3])],
    );
  const val = (s: string) => calc(post(parse(s))) + 0;
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (s: string) => JsonValue,
    returns: "int" | "string" | "bool" | "string[]",
    hint: string,
    gen: Gen<string>,
  ) =>
    problem<[string]>({
      slug: `stk-sum-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["stack", "expressions"],
      text,
      name: "solve",
      params: [["s", "string", gen]],
      returns,
      solve: run,
      hints: [
        "Read from the left. What can you work out at once, and what must wait?",
        hint,
        "Test a sum with a single number.",
      ],
      mistake: "Working from right to left with `-`: 9-4-2 is 3, not 7.",
      aim: "O(n)",
    });
  const list = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: string[]) => JsonValue,
    returns: "int" | "string",
    hint: string,
    gen: Gen<string[]>,
  ) =>
    problem<[string[]]>({
      slug: `stk-sum-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["stack", "expressions"],
      text,
      name: "solve",
      params: [["parts", "string[]", gen]],
      returns,
      solve: run,
      hints: [
        "A stack of values, or of texts.",
        hint,
        "At the end exactly one thing is left on the stack.",
      ],
      mistake: "Mixing up the two numbers of a `-`: the one on top came second.",
      aim: "O(n)",
    });
  const tree = (p: string[]): Tree => {
    const st: Tree[] = [];
    for (const x of p)
      if (/\d/.test(x)) st.push(Number(x));
      else {
        const b = st.pop() ?? 0,
          a = st.pop() ?? 0;
        st.push([x, a, b]);
      }
    return st[0] ?? 0;
  };
  const treePre = (p: string[]): Tree => {
    const st: Tree[] = [];
    for (const x of [...p].reverse())
      if (/\d/.test(x)) st.push(Number(x));
      else {
        const a = st.pop() ?? 0,
          b = st.pop() ?? 0;
        st.push([x, a, b]);
      }
    return st[0] ?? 0;
  };
  return [
    list(
      "postfix",
      "The Sign Comes Last",
      "medium",
      "In this notation the sign stands behind its two numbers: `2 3 +` is 2 + 3, and `9 4 - 2 *` is (9 - 4) × 2. Return the value.",
      (l) => calc(l) + 0,
      "int",
      "A sign takes the top two values and puts back one.",
      toks(post),
    ),
    list(
      "prefix",
      "The Sign Comes First",
      "medium",
      "In this notation the sign stands before its two numbers: `+ 2 3` is 2 + 3, and `* - 9 4 2` is (9 - 4) × 2. Return the value.",
      (l) => calc(post(treePre(l))) + 0,
      "int",
      "Read from the right: then it's nearly the other notation.",
      toks(pre),
    ),
    list(
      "postfix-to-infix",
      "Write It With Brackets",
      "medium",
      "`parts` is a sum in which the sign stands behind its two numbers. Return it the usual way, with round brackets around **every** pair joined by a sign: `2 3 +` becomes `(2+3)`.",
      (l) => {
        const f = (t: Tree): string =>
          typeof t === "number" ? String(t) : `(${f(t[1])}${t[0]}${f(t[2])})`;
        return f(tree(l));
      },
      "string",
      "Keep texts on the stack, not values.",
      toks(post),
    ),
    list(
      "postfix-to-prefix",
      "From the Back to the Front",
      "medium",
      "`parts` is a sum in which the sign stands behind its two numbers. Return it with each sign **before** its two numbers, all parts joined without spaces.",
      (l) => pre(tree(l)).join(""),
      "string",
      "Join sign, first and second into a new text.",
      toks(post),
    ),
    one(
      "plus-minus",
      "Plus and Minus",
      "easy",
      "Work out `s`, which has only numbers, `+` and `-`.",
      val,
      "int",
      "Keep the total and the sign for the next number.",
      infix(["+", "-"], true),
    ),
    one(
      "times",
      "Times Before Plus",
      "medium",
      "Work out `s`, which has numbers, `+`, `-` and `*`. As usual, `*` goes first.",
      val,
      "int",
      "Put each part of the sum on a stack; `*` works on the top at once.",
      infix(["+", "-", "*"], true),
    ),
    one(
      "brackets",
      "Plus, Minus and Brackets",
      "hard",
      "Work out `s`, which has numbers, `+`, `-` and round brackets.",
      val,
      "int",
      "At `(` put the total and the sign on the stack; at `)` take them back.",
      infix(["+", "-"]),
    ),
    one(
      "all",
      "A Small Calculator",
      "hard",
      "Work out `s`, which has numbers, `+`, `-`, `*` and round brackets.",
      val,
      "int",
      "Two stacks, one for numbers and one for signs. Or a function that calls itself for each bracket.",
      infix(["+", "-", "*"]),
    ),
    one(
      "to-postfix",
      "Signs to the Back",
      "medium",
      "Write `s`, which has numbers, `+`, `-`, `*` and round brackets, so that each sign stands behind its two numbers. Return the parts joined without spaces.",
      (s) => post(parse(s)).join(""),
      "string",
      "Numbers go straight out. A sign waits until one comes that isn't stronger.",
      infix(["+", "-", "*"]),
    ),
    one(
      "useless",
      "Brackets Nobody Needs",
      "hard",
      "`s` has numbers, `+`, `-`, `*` and round brackets. Return it with all brackets removed that don't change how it's worked out from left to right with `*` first.",
      (s) => inn(parse(s)),
      "string",
      "Brackets around the second part of a `-` or `+` matter, those around the first don't, unless `*` follows.",
      made(
        "a sum of up to 60 characters with many brackets, no spaces",
        (r, large) => {
          const f = (t: Tree): string =>
            typeof t === "number" ? String(t) : `(${f(t[1])}${t[0]}${f(t[2])})`;
          return f(random(r, r.int(3, large ? 9 : 4), ["+", "-", "*"]));
        },
        ["7", "(2+3)"],
      ),
    ),
    one(
      "same-steps",
      "How Many Steps?",
      "easy",
      "`s` has numbers from 1 to 9, `+`, `-`, `*` and round brackets. Return how many signs must be worked out inside at least one bracket.",
      (s) => {
        let d = 0,
          n = 0;
        for (const c of s) {
          if (c === "(") d += 1;
          else if (c === ")") d -= 1;
          else if (d && !/\d/.test(c)) n += 1;
        }
        return n;
      },
      "int",
      "Count the open brackets.",
      infix(["+", "-", "*"]),
    ),
    one(
      "repeat",
      "Unfold a Text",
      "medium",
      "`3[ab]` stands for `ababab`, and brackets may stand inside each other: `2[a2[b]]` is `abbabb`. Return `s` unfolded.",
      (s) => {
        const st: [string, number][] = [];
        let cur = "",
          n = 0;
        for (const c of s) {
          if (/\d/.test(c)) n = n * 10 + Number(c);
          else if (c === "[") {
            st.push([cur, n]);
            cur = "";
            n = 0;
          } else if (c === "]") {
            const [p, k] = st.pop() ?? ["", 0];
            cur = p + cur.repeat(k);
          } else cur += c;
        }
        return cur;
      },
      "string",
      "At `[` put the text so far and the number on the stack.",
      made(
        "a folded text of up to 60 characters",
        (r) => {
          const f = (d: number): string =>
            r
              .many(r.int(1, 2), () =>
                d && r.int(0, 1) ? `${r.int(2, 3)}[${f(d - 1)}]` : r.pick(["a", "bc", "d"]),
              )
              .join("");
          return f(2);
        },
        ["a", "2[a]"],
      ),
    ),
    one(
      "path",
      "Tidy a Path",
      "medium",
      "`s` is a path on Linux. `.` means this folder, `..` the one above (above `/` there's nothing), and several `/` count as one. Return the short path: it begins with `/` and doesn't end with one, unless it's `/` itself.",
      (s) => {
        const st: string[] = [];
        for (const p of s.split("/"))
          if (p === "..") st.pop();
          else if (p && p !== ".") st.push(p);
        return `/${st.join("/")}`;
      },
      "string",
      "Split at `/` and keep the folders on a stack.",
      made(
        "a path of up to 60 characters that begins with `/`",
        (r) =>
          `/${r.many(r.int(3, 6), () => r.pick(["home", "..", ".", "user", "", "docs", ".."])).join("/")}`,
        ["/", "/../"],
      ),
    ),
  ];
};

/* ------------------------------------------------------------------------------------- Machines with commands */

const machines = (): Problem[] => {
  const cmds = (
    make: (r: { int: (a: number, b: number) => number }) => string,
    first: string[],
  ): Gen<string[]> =>
    made(
      "1 to 300 commands",
      (r, large) => [...first, ...r.many(large ? 200 : r.int(4, 7), () => make(r))],
      [first.length ? first : ["size"]],
    );
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    step: (st: number[], op: string, v: number) => number | null,
    hint: string,
    ops: string[],
    module: 1 | 2 | 3 = 1,
  ) =>
    problem<[string[]]>({
      slug: `stk-run-${id}`,
      title: name,
      level,
      module,
      tags: ["design", "simulation"],
      text: [
        text,
        "Commands that ask something give a number; if there's nothing to give, they give -1. Return the answers of all commands that ask, in order.",
      ],
      name: "run",
      params: [
        [
          "commands",
          "string[]",
          cmds(
            (r) => {
              const o = ops[r.int(0, ops.length - 1)] ?? "";
              return /push|add|put/.test(o) ? `${o} ${r.int(1, 20)}` : o;
            },
            [`${ops[0]} 5`, `${ops[0]} 3`],
          ),
        ],
      ],
      returns: "int[]",
      solve: (l) => {
        const st: number[] = [];
        return l.flatMap((c) => {
          const [o = "", v] = c.split(" ");
          const a = step(st, o, Number(v ?? 0));
          return a === null ? [] : [a];
        });
      },
      hints: [
        "Split a command at the space: a name and maybe a number.",
        hint,
        "Test every command on an empty structure.",
      ],
      mistake: "Changing the structure in a command that only asks.",
      aim: "O(1) for each command",
    });
  const top = (l: number[]) => l.at(-1) ?? -1;
  return [
    mk(
      "stack",
      "Build a Stack",
      "easy",
      "A stack knows `push x`, `pop` (takes the top away and gives it), `top` (gives it) and `size`.",
      (s, o, v) =>
        o === "push"
          ? (s.push(v), null)
          : o === "pop"
            ? (s.pop() ?? -1)
            : o === "top"
              ? top(s)
              : s.length,
      "A list whose end is the top.",
      ["push", "pop", "top", "size"],
    ),
    mk(
      "queue",
      "Build a Queue",
      "easy",
      "A queue knows `push x` (at the back), `pop` (takes the front away and gives it), `front` (gives it) and `size`.",
      (s, o, v) =>
        o === "push"
          ? (s.push(v), null)
          : o === "pop"
            ? (s.shift() ?? -1)
            : o === "front"
              ? (s[0] ?? -1)
              : s.length,
      "Two stacks do it as well: one takes in, the other gives out.",
      ["push", "pop", "front", "size"],
    ),
    mk(
      "deque",
      "Open at Both Ends",
      "easy",
      "A deque knows `pushfront x`, `pushback x`, `popfront` and `popback` (both take away and give), and `size`.",
      (s, o, v) =>
        o === "pushfront"
          ? (s.unshift(v), null)
          : o === "pushback"
            ? (s.push(v), null)
            : o === "popfront"
              ? (s.shift() ?? -1)
              : o === "popback"
                ? (s.pop() ?? -1)
                : s.length,
      "A ring of fixed size with two places, or a linked list in both directions.",
      ["pushfront", "pushback", "popfront", "popback", "size"],
    ),
    mk(
      "min-stack",
      "A Stack That Knows Its Smallest",
      "medium",
      "A stack knows `push x`, `pop` (takes the top away and gives it) and `min` (gives the smallest number in it).",
      (s, o, v) =>
        o === "push"
          ? (s.push(v), null)
          : o === "pop"
            ? (s.pop() ?? -1)
            : s.length
              ? Math.min(...s)
              : -1,
      "Keep a second stack: the smallest so far, for every height.",
      ["push", "pop", "min"],
    ),
    mk(
      "max-stack",
      "A Stack That Gives Up Its Largest",
      "medium",
      "A stack knows `push x`, `pop` (takes the top away and gives it), `max` (gives the largest number) and `popmax` (takes the largest away and gives it; of several, the one nearest to the top).",
      (s, o, v) => {
        if (o === "push") {
          s.push(v);
          return null;
        }
        if (o === "pop") return s.pop() ?? -1;
        if (!s.length) return -1;
        const m = Math.max(...s);
        if (o === "popmax") s.splice(s.lastIndexOf(m), 1);
        return m;
      },
      "Take numbers off until the largest is on top, then put the others back.",
      ["push", "pop", "max", "popmax"],
    ),
    mk(
      "min-queue",
      "A Queue That Knows Its Smallest",
      "medium",
      "A queue knows `push x` (at the back), `pop` (takes the front away and gives it) and `min` (gives the smallest number in it).",
      (s, o, v) =>
        o === "push"
          ? (s.push(v), null)
          : o === "pop"
            ? (s.shift() ?? -1)
            : s.length
              ? Math.min(...s)
              : -1,
      "A second queue whose numbers never fall: a new number throws out larger ones at its back.",
      ["push", "pop", "min"],
    ),
    mk(
      "middle",
      "A Stack With a Middle",
      "medium",
      "A stack knows `push x`, `pop` (takes the top away and gives it) and `middle` (gives the number at place size / 2 from the bottom, rounded down and counted from 0).",
      (s, o, v) =>
        o === "push"
          ? (s.push(v), null)
          : o === "pop"
            ? (s.pop() ?? -1)
            : (s[Math.floor(s.length / 2)] ?? -1),
      "Two halves of equal size, moved into balance after every change.",
      ["push", "pop", "middle"],
    ),
    mk(
      "sum-queue",
      "The Last Three",
      "easy",
      "Numbers arrive with `add x`. `sum` gives the sum of the last three (or fewer), and `max` the largest of them.",
      (s, o, v) => {
        if (o === "add") {
          s.push(v);
          return null;
        }
        const l = s.slice(-3);
        return l.length ? (o === "sum" ? sum(l) : Math.max(...l)) : -1;
      },
      "Three numbers are all you need to keep.",
      ["add", "sum", "max"],
    ),
    mk(
      "undo",
      "Undo and Redo",
      "medium",
      "A counter begins at 0. `add x` adds x. `undo` takes back the last addition that still counts, and `redo` does the last undone one again; a new `add` forgets all undone ones. `undo` and `redo` give the counter afterwards, also when there was nothing to do.",
      (s, o, v) => {
        const mark = 100000;
        const cut = s.indexOf(mark);
        const done = cut < 0 ? s : s.slice(0, cut),
          un = cut < 0 ? [] : s.slice(cut + 1);
        if (o === "add") {
          done.push(v);
          un.length = 0;
        } else if (o === "undo") {
          const t = done.pop();
          if (t !== undefined) un.push(t);
        } else {
          const t = un.pop();
          if (t !== undefined) done.push(t);
        }
        s.splice(0, s.length, ...done, mark, ...un);
        return o === "add" ? null : sum(done);
      },
      "Two stacks: what's done and what's undone.",
      ["add", "undo", "redo"],
    ),
    mk(
      "bag",
      "Take Out Any",
      "medium",
      "A bag knows `put x`, `count` (how many numbers are in it), `kinds` (how many different ones) and `most` (how often the most common one is there, 0 for an empty bag).",
      (s, o, v) =>
        o === "put"
          ? (s.push(v), null)
          : o === "count"
            ? s.length
            : o === "kinds"
              ? new Set(s).size
              : Math.max(0, ...s.map((x) => s.filter((y) => y === x).length)),
      "A map of counts, and the largest count kept beside it.",
      ["put", "count", "kinds", "most", "put"],
    ),
  ];
};

/* ------------------------------------------------------------------------------------------- Queues at work */

const queues = (): Problem[] => {
  const two = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    run: (n: number, k: number) => JsonValue,
    hint: string,
  ) =>
    problem<[number, number]>({
      slug: `stk-line-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["queue", "simulation"],
      text,
      name: "solve",
      params: [
        ["n", "int", whole(1, 9, 500)],
        ["k", "int", whole(1, 5, 500)],
      ],
      returns,
      solve: run,
      hints: [
        "Play it with five people and paper.",
        hint,
        "A queue: take from the front, put at the back.",
      ],
      mistake: "Starting to count from the wrong person.",
    });
  const ring = (n: number, k: number) => {
    const q = Array.from({ length: n }, (_, i) => i + 1),
      out: number[] = [];
    while (q.length) {
      const i = (k - 1) % q.length;
      out.push(q[i] ?? 0);
      q.push(...q.splice(0, i + 1).slice(0, -1));
    }
    return out;
  };
  const list = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    run: (l: number[], k: number) => JsonValue,
    hint: string,
    gen: Gen<number[]> = ints(1, 9, { small: [4, 6], most: 300 }),
    k: [number, number, number] = [1, 4, 300],
  ) =>
    problem<[number[], number]>({
      slug: `stk-line-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["queue", "simulation"],
      text,
      name: "solve",
      params: [
        ["nums", "int[]", gen],
        ["k", "int", whole(...k)],
      ],
      returns,
      solve: run,
      hints: [
        "Play the first few rounds by hand.",
        hint,
        "Then look for a way that doesn't need every single round.",
      ],
      mistake: "Being one place off with k.",
    });
  return [
    two(
      "last",
      "The Last One in the Circle",
      "medium",
      "`n` people stand in a circle, numbered from 1. Counting begins at person 1; each `k`-th person leaves, and counting goes on behind them. Return the number of the last one left.",
      "int",
      (n, k) => ring(n, k).at(-1) ?? 0,
      "For n people the answer follows from the one for n - 1: move on by k, and take the remainder.",
    ),
    two(
      "order",
      "The Order of Leaving",
      "medium",
      "`n` people stand in a circle, numbered from 1. Counting begins at person 1; each `k`-th person leaves, and counting goes on behind them. Return the numbers in the order in which they leave.",
      "int[]",
      ring,
      "Move k - 1 people from the front to the back; the next one leaves.",
    ),
    two(
      "cards",
      "Throw One, Put One Under",
      "easy",
      "A pile holds the cards 1 to `n`, with 1 on top. Throw the top card away, then put the next `k` cards one after the other under the pile, and again, until one card is left. Return it.",
      "int",
      (n, k) => {
        const q = Array.from({ length: n }, (_, i) => i + 1);
        while (q.length > 1) {
          q.shift();
          for (let i = 0; i < k; i += 1) q.push(q.shift() ?? 0);
        }
        return q[0] ?? 0;
      },
      "It's a queue.",
    ),
    two(
      "binary",
      "Binary Numbers by Queue",
      "easy",
      "Return how many 1s the binary numbers from 1 to `n` + `k` have together.",
      "int",
      (n, k) =>
        sum(Array.from({ length: n + k }, (_, i) => (i + 1).toString(2).split("1").length - 1)),
      "From each text come two new ones, with 0 and with 1 at the end. Or: bits(v) = bits(v / 2) + v mod 2.",
    ),
    list(
      "tickets",
      "Waiting for Tickets",
      "easy",
      "Person i wants `nums[i]` tickets. Each buys one at the front and, if they want more, goes to the back. Every sale takes a second. Return how many seconds pass until person `k % n` has all theirs (n is the number of people).",
      "int",
      (l, k) => {
        const at = k % l.length;
        return sum(l.map((v, i) => Math.min(v, (l[at] ?? 0) - (i > at ? 1 : 0))));
      },
      "Those before person k buy at most as many as k; those behind at most one fewer.",
    ),
    list(
      "printer",
      "The Printer's Queue",
      "medium",
      "`nums` holds the priority of each page in the queue. The front page is printed if no page has a higher priority, otherwise it goes to the back. Return as which one page `k % n` is printed, counted from 1.",
      "int",
      (l, k) => {
        const q = l.map((v, i) => [v, i] as [number, number]);
        for (let n = 1; ; n += 1) {
          const top = Math.max(...q.map((p) => p[0]));
          while ((q[0]?.[0] ?? 0) < top) q.push(q.shift() ?? [0, 0]);
          if (q.shift()?.[1] === k % l.length) return n;
        }
      },
      "Keep pairs of priority and place.",
    ),
    list(
      "robin",
      "Everyone Gets a Turn",
      "medium",
      "Job i needs `nums[i]` ms. Each gets `k` ms at a time; if it isn't done, it goes to the back of the queue. All are there from the start. Return when each job is finished.",
      "int[]",
      (l, k) => {
        const q = l.map((v, i) => [v, i] as [number, number]),
          out = l.map(() => 0);
        let t = 0;
        while (q.length) {
          const [v, i] = q.shift() ?? [0, 0];
          t += Math.min(v, k);
          if (v > k) q.push([v - k, i]);
          else out[i] = t;
        }
        return out;
      },
      "Take the front, run it for at most k, put it back or note the time.",
    ),
    list(
      "lunch",
      "Sandwiches",
      "easy",
      "Students stand in a queue; `nums[i] % 2` is the kind student i wants. Sandwiches of the kinds 0, 1, 0, 1 and so on lie on a pile, beginning with `k % 2`. The front student takes the top sandwich if it's the right kind, otherwise goes to the back. When nobody wants the top one, it ends. Return how many students get nothing.",
      "int",
      (l, k) => {
        const want = [l.filter((v) => v % 2 === 0).length, l.filter((v) => v % 2).length];
        let t = k % 2,
          left = l.length;
        while (left && (want[t] ?? 0) > 0) {
          want[t] = (want[t] ?? 0) - 1;
          t = 1 - t;
          left -= 1;
        }
        return left;
      },
      "The order of the students doesn't matter, only how many want each kind.",
    ),
    list(
      "recent",
      "Calls in the Last K Seconds",
      "easy",
      "`nums` holds the seconds between one call and the next. Return for each call how many calls came in the `k` seconds up to and including it (a call exactly `k` seconds ago still counts, and so does the call itself).",
      "int[]",
      (l, k) => {
        let t = 0;
        const at = l.map((v) => (t += v));
        return at.map((x) => at.filter((y) => y <= x && x - y <= k).length);
      },
      "A queue of times: throw out from the front what's too old.",
    ),
    list(
      "cool",
      "Cooling Down",
      "medium",
      "`nums` are tasks in fixed order. The same number may run again only when at least `k` units have passed between the two. Each task takes one unit; in between you may wait. Return how many units it takes to finish all.",
      "int",
      (l, k) => {
        const last = new Map<number, number>();
        let t = 0;
        for (const v of l) {
          t = Math.max(t + 1, (last.get(v) ?? -Infinity) + k + 1);
          last.set(v, t);
        }
        return t;
      },
      "A map from task to the last time it ran.",
      ints(1, 4, { small: [5, 8], most: 300 }),
    ),
  ];
};

export const STACKS: Family[] = [
  family("dsa_stacks", "Brackets", brackets),
  family("dsa_stacks", "Things that vanish", vanish),
  family("dsa_stacks", "Build it yourself", machines),
  family("dsa_stacks", "The next one that's larger", nextOnes),
  family("dsa_stacks", "Queues at work", queues),
  family("dsa_stacks", "Stretches and their ends", stretches),
  family("dsa_stacks", "Working out sums", sums),
  family("dsa_stacks", "The best that's left", leftovers),
];
