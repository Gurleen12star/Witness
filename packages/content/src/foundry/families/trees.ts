import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  fromTree,
  harder,
  ints,
  made,
  node,
  nodesOf,
  problem,
  RULES,
  sum,
  title,
  toTree,
  tree,
  whole,
  type Family,
  type Gen,
  type Problem,
  type Rng,
  type T,
} from "../kit.js";

type Flat = (number | null)[];
const ROOT = "`root` is the root of a binary tree.";
const plain = tree(1, 40, { small: [6, 9] });

/* --------------------------------------------------------------------------------- Nodes that fit a rule */

type At = { n: T; depth: number; parent: T | null; up: number[] };
const every = (root: T | null): At[] => {
  const out: At[] = [];
  const go = (n: T | null, parent: T | null, up: number[]) => {
    if (!n) return;
    out.push({ n, depth: up.length, parent, up });
    go(n.left, n, [...up, n.val]);
    go(n.right, n, [...up, n.val]);
  };
  go(root, null, []);
  return out;
};
const leaf = (n: T | null) => Boolean(n && !n.left && !n.right);
const size = (n: T | null): number => nodesOf(n).length;
const total = (n: T | null): number => sum(nodesOf(n).map((x) => x.val));
const tall = (n: T | null): number => (n ? 1 + Math.max(tall(n.left), tall(n.right)) : 0);
type Fit = {
  id: string;
  name: string;
  text: string;
  ok: (a: At) => boolean;
  level: Difficulty;
  hint: string;
  low?: boolean;
};
const FITS: Fit[] = [
  {
    id: "leaf",
    name: "Leaves",
    text: "have no child",
    ok: (a) => leaf(a.n),
    level: "easy",
    hint: "A leaf has neither a left nor a right child.",
  },
  {
    id: "inner",
    name: "Inner Nodes",
    text: "have at least one child",
    ok: (a) => !leaf(a.n),
    level: "easy",
    hint: "One child is enough.",
  },
  {
    id: "one-child",
    name: "Nodes With One Child",
    text: "have exactly one child",
    ok: (a) => Boolean(a.n.left) !== Boolean(a.n.right),
    level: "easy",
    hint: "One is there and the other isn't.",
  },
  {
    id: "two-children",
    name: "Nodes With Two Children",
    text: "have two children",
    ok: (a) => Boolean(a.n.left && a.n.right),
    level: "easy",
    hint: "Both are there.",
  },
  {
    id: "left-child",
    name: "Left Children",
    text: "are the left child of their parent",
    ok: (a) => a.parent?.left === a.n,
    level: "easy",
    hint: "Tell each call which side it came from.",
  },
  {
    id: "left-leaf",
    name: "Left Leaves",
    text: "have no child and are the left child of their parent",
    ok: (a) => leaf(a.n) && a.parent?.left === a.n,
    level: "easy",
    hint: "Ask from the parent: is my left child a leaf?",
  },
  {
    id: "larger-parent",
    name: "Nodes Above Their Parent",
    text: "have a value greater than their parent's (the root never does)",
    ok: (a) => a.parent !== null && a.n.val > a.parent.val,
    level: "easy",
    hint: "Pass the parent's value down.",
  },
  {
    id: "good",
    name: "Nodes No Ancestor Beats",
    text: "have a value that's not less than any value above them (the root always does)",
    ok: (a) => a.up.every((v) => v <= a.n.val),
    level: "medium",
    hint: "Pass the largest value on the way down.",
  },
  {
    id: "same-parent",
    name: "Copies of Their Parent",
    text: "have the same value as their parent",
    ok: (a) => a.parent?.val === a.n.val,
    level: "easy",
    hint: "Pass the parent's value down.",
    low: true,
  },
  {
    id: "even-depth",
    name: "Nodes on Even Levels",
    text: "are on an even level; the root is on level 0",
    ok: (a) => a.depth % 2 === 0,
    level: "easy",
    hint: "Pass the level down, plus one for each step.",
  },
  {
    id: "sum-children",
    name: "Sums of Their Children",
    text: "have a value equal to the sum of their children's values (leaves don't count)",
    ok: (a) => !leaf(a.n) && (a.n.left?.val ?? 0) + (a.n.right?.val ?? 0) === a.n.val,
    level: "medium",
    hint: "A missing child counts as 0.",
    low: true,
  },
  {
    id: "sum-below",
    name: "Average Nodes",
    text: "have a value equal to the average, rounded down, of all values in the subtree below and including them",
    ok: (a) => Math.floor(total(a.n) / size(a.n)) === a.n.val,
    level: "medium",
    hint: "Each call gives back two things: the sum and the number of nodes.",
  },
  {
    id: "even-grandparent",
    name: "Grandchildren of Even Nodes",
    text: "have a grandparent with an even value",
    ok: (a) => a.up.length > 1 && (a.up.at(-2) ?? 1) % 2 === 0,
    level: "medium",
    hint: "Pass down the parent's and the grandparent's value.",
  },
  ...RULES.filter((r) =>
    [
      "even",
      "odd",
      "prime",
      "palindrome",
      "three",
      "digit-sum-even",
      "square",
      "ends-seven",
      "two-digit",
      "harshad",
    ].includes(r.id),
  ).map((r): Fit => ({
    id: r.id,
    name: `${title(r.adj)} Nodes`,
    text: `have values that ${r.that}`,
    ok: (a) => r.test(a.n.val),
    level: r.level,
    hint: r.hint,
  })),
];
const FIT_ASKS: {
  id: string;
  name: string;
  text: string;
  returns: "int" | "int[]";
  run: (l: At[], r: T | null) => JsonValue;
}[] = [
  {
    id: "count",
    name: "Count",
    text: "Return how many there are.",
    returns: "int",
    run: (l) => l.length,
  },
  {
    id: "sum",
    name: "Add Up",
    text: "Return the sum of their values, or 0.",
    returns: "int",
    run: (l) => sum(l.map((a) => a.n.val)),
  },
  {
    id: "max",
    name: "Largest of the",
    text: "Return the largest of their values, or -1.",
    returns: "int",
    run: (l) => Math.max(-1, ...l.map((a) => a.n.val)),
  },
  {
    id: "list",
    name: "List the",
    text: "Return their values in the order of a walk that visits a node first, then everything on its left, then everything on its right.",
    returns: "int[]",
    run: (l) => l.map((a) => a.n.val),
  },
  {
    id: "deep",
    name: "How Deep Are the",
    text: "Return the level of the deepest one, where the root is on level 0, or -1.",
    returns: "int",
    run: (l) => Math.max(-1, ...l.map((a) => a.depth)),
  },
  {
    id: "near",
    name: "How Near Are the",
    text: "Return the level of the one nearest to the root, where the root is on level 0, or -1.",
    returns: "int",
    run: (l) => (l.length ? Math.min(...l.map((a) => a.depth)) : -1),
  },
];
const lowTree = tree(1, 5, { small: [6, 10] });
const fits = (): Problem[] =>
  FITS.flatMap((fit) =>
    FIT_ASKS.filter(
      (ask) => !(["inner", "good", "even-depth"].includes(fit.id) && ask.id === "near"),
    ).map((ask) =>
      problem<[Flat]>({
        slug: `tree-fit-${fit.id}-${ask.id}`,
        title: `${ask.name} ${fit.name}`,
        level: ask.id === "deep" || ask.id === "near" ? harder("medium", fit.level) : fit.level,
        module: 1,
        tags: ["trees", "recursion"],
        text: `${ROOT} We want the nodes that ${fit.text}. ${ask.text}`,
        name: "solve",
        params: [["root", "tree", fit.low ? lowTree : plain]],
        returns: ask.returns,
        solve: (t) => {
          const r = toTree(t);
          return ask.run(every(r).filter(fit.ok), r);
        },
        hints: [
          "One node, then the same question for its left and its right side.",
          fit.hint,
          "A missing node ends the walk: test for it first.",
        ],
        mistake: "Asking a missing node for its value.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------------- Level by level */

const levels = (r: T | null): number[][] => {
  const out: number[][] = [];
  let row = r ? [r] : [];
  while (row.length) {
    out.push(row.map((n) => n.val));
    row = row.flatMap((n) => [n.left, n.right].filter((x): x is T => x !== null));
  }
  return out;
};
const LINES: { id: string; name: string; text: string; run: (l: number[]) => number }[] = [
  { id: "sum", name: "Sum", text: "the sum of its values", run: sum },
  { id: "max", name: "Largest Value", text: "its largest value", run: (l) => Math.max(...l) },
  { id: "min", name: "Smallest Value", text: "its smallest value", run: (l) => Math.min(...l) },
  { id: "count", name: "Number of Nodes", text: "how many nodes it has", run: (l) => l.length },
  {
    id: "first",
    name: "First Value",
    text: "its value furthest to the left",
    run: (l) => l[0] ?? 0,
  },
  {
    id: "last",
    name: "Last Value",
    text: "its value furthest to the right",
    run: (l) => l.at(-1) ?? 0,
  },
  {
    id: "even",
    name: "Even Values",
    text: "how many of its values are even",
    run: (l) => l.filter((v) => v % 2 === 0).length,
  },
  {
    id: "spread",
    name: "Spread",
    text: "its largest minus its smallest value",
    run: (l) => Math.max(...l) - Math.min(...l),
  },
  {
    id: "distinct",
    name: "Different Values",
    text: "how many different values it has",
    run: (l) => new Set(l).size,
  },
];
const LINE_ASKS: {
  id: string;
  name: string;
  text: string;
  returns: "int" | "int[]" | "bool";
  run: (l: number[]) => JsonValue;
  level: Difficulty;
}[] = [
  {
    id: "list",
    name: "of Every Level",
    text: "Return these numbers for all levels, from the root down.",
    returns: "int[]",
    run: (l) => l,
    level: "easy",
  },
  {
    id: "best",
    name: ": Which Level Has the Most?",
    text: "Return the level for which this number is largest, where the root is on level 0; of several, the one nearest to the root.",
    returns: "int",
    run: (l) => l.indexOf(Math.max(...l)),
    level: "medium",
  },
  {
    id: "up",
    name: "of Every Level, From the Bottom",
    text: "Return these numbers for all levels, from the deepest one up to the root.",
    returns: "int[]",
    run: (l) => [...l].reverse(),
    level: "easy",
  },
  {
    id: "deepest",
    name: "of the Deepest Level",
    text: "Return this number for the deepest level.",
    returns: "int",
    run: (l) => l.at(-1) ?? 0,
    level: "medium",
  },
  {
    id: "rise",
    name: ": Does It Grow Downwards?",
    text: "Return true if this number is larger on each level than on the one above it.",
    returns: "bool",
    run: (l) => l.every((v, i) => !i || v > (l[i - 1] ?? 0)),
    level: "medium",
  },
];
const byLevel = (): Problem[] =>
  LINES.flatMap((line) =>
    LINE_ASKS.map((ask) =>
      problem<[Flat]>({
        slug: `tree-level-${line.id}-${ask.id}`,
        title: `${line.name}${ask.name.startsWith(":") ? "" : " "}${ask.name}`,
        level: ask.level,
        module: 1,
        tags: ["trees", "level order"],
        text: `${ROOT} For each level, take ${line.text}. ${ask.text}`,
        name: "solve",
        params: [["root", "tree", ask.id === "rise" ? tree(1, 30, { small: [2, 7] }) : plain]],
        returns: ask.returns,
        solve: (t) => ask.run(levels(toTree(t)).map(line.run)),
        hints: [
          "Go through the tree level by level with a queue.",
          "At the start of a round, the queue's length says how many nodes the level has.",
          "Work out the level's number while you take exactly those nodes out.",
        ],
        mistake: "Reading the queue's length again while it grows.",
        aim: "O(n)",
      }),
    ),
  );

/* ------------------------------------------------------------------------------------- Orders of a walk */

const pre = (n: T | null): number[] => (n ? [n.val, ...pre(n.left), ...pre(n.right)] : []);
const ino = (n: T | null): number[] => (n ? [...ino(n.left), n.val, ...ino(n.right)] : []);
const post = (n: T | null): number[] => (n ? [...post(n.left), ...post(n.right), n.val] : []);
const columns = (r: T | null): Map<number, [number, number][]> => {
  const by = new Map<number, [number, number][]>();
  let row: [T, number][] = r ? [[r, 0]] : [];
  let d = 0;
  while (row.length) {
    for (const [n, c] of row) by.set(c, [...(by.get(c) ?? []), [d, n.val]]);
    row = row.flatMap(([n, c]) => [
      ...(n.left ? [[n.left, c - 1] as [T, number]] : []),
      ...(n.right ? [[n.right, c + 1] as [T, number]] : []),
    ]);
    d += 1;
  }
  return new Map([...by].sort((a, b) => a[0] - b[0]));
};
const walks = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (r: T | null) => number[],
    hint: string,
  ) =>
    problem<[Flat]>({
      slug: `tree-walk-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["trees", "traversal"],
      text: `${ROOT} ${text}`,
      name: "walk",
      params: [["root", "tree", tree(1, 60, { least: 0, small: [6, 9] })]],
      returns: "int[]",
      solve: (t) => run(toTree(t)),
      hints: [
        "Write the expected answer for a tree of seven nodes by hand.",
        hint,
        "Test a tree with one node and an empty one.",
      ],
      mistake: "Forgetting the empty tree.",
      aim: "O(n)",
    });
  const zig = (r: T | null) => levels(r).flatMap((l, i) => (i % 2 ? [...l].reverse() : l));
  const col = (r: T | null, f: (l: [number, number][]) => number) =>
    [...columns(r).values()].map(f);
  const border = (r: T | null): number[] => {
    if (!r) return [];
    if (leaf(r)) return [r.val];
    const a: number[] = [];
    for (let n: T | null = r.left; n && !leaf(n); n = n.left ?? n.right) a.push(n.val);
    const b: number[] = [];
    for (let n: T | null = r.right; n && !leaf(n); n = n.right ?? n.left) b.push(n.val);
    return [
      r.val,
      ...a,
      ...every(r)
        .filter((x) => leaf(x.n))
        .map((x) => x.n.val),
      ...b.reverse(),
    ];
  };
  return [
    one(
      "pre",
      "Node, Left, Right",
      "easy",
      "Return all values: a node first, then its left side, then its right side.",
      pre,
      "The three parts of the answer stand in the name. Without recursion: a stack; put the right child on first.",
    ),
    one(
      "in",
      "Left, Node, Right",
      "easy",
      "Return all values: first a node's left side, then the node, then its right side.",
      ino,
      "Without recursion: go left as far as you can and remember the way on a stack.",
    ),
    one(
      "post",
      "Left, Right, Node",
      "easy",
      "Return all values: first a node's left side, then its right side, then the node.",
      post,
      "Without recursion: build node, right, left and turn the list round.",
    ),
    one(
      "mirror-pre",
      "Node, Right, Left",
      "easy",
      "Return all values: a node first, then its right side, then its left side.",
      (r) => {
        const f = (n: T | null): number[] => (n ? [n.val, ...f(n.right), ...f(n.left)] : []);
        return f(r);
      },
      "Swap two lines of the usual walk.",
    ),
    one(
      "in-down",
      "Right, Node, Left",
      "easy",
      "Return all values: first a node's right side, then the node, then its left side.",
      (r) => ino(r).reverse(),
      "It's the usual middle walk, backwards.",
    ),
    one(
      "level",
      "Level by Level",
      "easy",
      "Return all values, level by level from the root down, each level from left to right.",
      (r) => levels(r).flat(),
      "A queue: take a node out at the front, put its children in at the back.",
    ),
    one(
      "level-up",
      "From the Bottom Up",
      "easy",
      "Return all values, level by level from the deepest one up, each level from left to right.",
      (r) => levels(r).reverse().flat(),
      "Collect the levels, then turn the list of levels round.",
    ),
    one(
      "zigzag",
      "Level by Level in Zigzag",
      "medium",
      "Return all values level by level from the root down: the first level from left to right, the second from right to left, and so on.",
      zig,
      "Turn every second level round.",
    ),
    one(
      "right-view",
      "Seen From the Right",
      "medium",
      "Look at the tree from its right side. Return the value you see on each level, from the root down.",
      (r) => levels(r).map((l) => l.at(-1) ?? 0),
      "The last node of each level.",
    ),
    one(
      "left-view",
      "Seen From the Left",
      "medium",
      "Look at the tree from its left side. Return the value you see on each level, from the root down.",
      (r) => levels(r).map((l) => l[0] ?? 0),
      "The first node of each level.",
    ),
    one(
      "top-view",
      "Seen From Above",
      "medium",
      "The root stands in column 0; a left child is one column to the left of its parent, a right child one to the right. Return for each column, from left to right, the value nearest to the root; of several on one level, the leftmost.",
      (r) => col(r, (l) => l[0]?.[1] ?? 0),
      "Go level by level and note a column only the first time.",
    ),
    one(
      "bottom-view",
      "Seen From Below",
      "medium",
      "The root stands in column 0; a left child is one column to the left of its parent, a right child one to the right. Return for each column, from left to right, the value furthest from the root; of several on one level, the rightmost.",
      (r) => col(r, (l) => l.at(-1)?.[1] ?? 0),
      "Go level by level and overwrite a column every time.",
    ),
    one(
      "columns",
      "Column by Column",
      "hard",
      "The root stands in column 0; a left child is one column to the left of its parent, a right child one to the right. Return all values column by column from left to right, each column from top to bottom; values of one column and one level in ascending order.",
      (r) =>
        [...columns(r).values()].flatMap((l) =>
          [...l].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]),
        ),
      "Collect column, level and value for each node, then sort.",
    ),
    one(
      "column-sums",
      "The Sum of Every Column",
      "medium",
      "The root stands in column 0; a left child is one column to the left of its parent, a right child one to the right. Return the sum of each column, from left to right.",
      (r) => col(r, (l) => sum(l.map((x) => x[1]))),
      "A map from column to sum.",
    ),
    one(
      "diagonal",
      "Diagonal Sums",
      "medium",
      "A right child is on the same diagonal as its parent; a left child is on the next one. Return the sum of each diagonal, beginning with the root's.",
      (r) => {
        const out: number[] = [];
        const go = (n: T | null, d: number) => {
          if (!n) return;
          out[d] = (out[d] ?? 0) + n.val;
          go(n.left, d + 1);
          go(n.right, d);
        };
        go(r, 0);
        return out;
      },
      "Pass the number of the diagonal down.",
    ),
    one(
      "border",
      "Around the Border",
      "hard",
      "Return the border of the tree against the clock: the root; then from its left child down, always to the left child or, without one, to the right one, without the leaf at the end; then all leaves from left to right; then the same on the right side from its right child, from bottom to top.",
      border,
      "Three separate parts. No leaf may come twice.",
    ),
    one(
      "leaves",
      "The Row of Leaves",
      "easy",
      "Return the values of all leaves from left to right.",
      (r) =>
        every(r)
          .filter((a) => leaf(a.n))
          .map((a) => a.n.val),
      "Any of the three deep walks meets the leaves in this order.",
    ),
    one(
      "strip",
      "Pick the Leaves, Again and Again",
      "medium",
      "Pick all leaves from left to right and remove them. New leaves appear; pick them too, and so on until nothing is left. Return the values in the order you picked them.",
      (r) => {
        const by: number[][] = [];
        const go = (n: T | null): number => {
          if (!n) return 0;
          const h = Math.max(go(n.left), go(n.right));
          (by[h] ??= []).push(n.val);
          return h + 1;
        };
        go(r);
        return by.flat();
      },
      "In which round a node goes depends on how tall the tree below it is.",
    ),
  ];
};

/* ---------------------------------------------------------------------------------- Ways down and across */

const down = (r: T | null): number[][] =>
  !r ? [] : leaf(r) ? [[r.val]] : [...down(r.left), ...down(r.right)].map((p) => [r.val, ...p]);
const chains = (r: T | null): number[][] => {
  const from = (n: T | null): number[][] =>
    n ? [[n.val], ...[...from(n.left), ...from(n.right)].map((p) => [n.val, ...p])] : [];
  return nodesOf(r).flatMap(from);
};
const WORTHS: { id: string; name: string; text: string; of: (p: number[]) => number }[] = [
  { id: "sum", name: "Sum", text: "the sum of its values", of: sum },
  { id: "max", name: "Largest Value", text: "its largest value", of: (p) => Math.max(...p) },
  { id: "min", name: "Smallest Value", text: "its smallest value", of: (p) => Math.min(...p) },
  { id: "length", name: "Length", text: "its number of nodes", of: (p) => p.length },
  {
    id: "number",
    name: "Number",
    text: "the number its values form when they're written one after the other",
    of: (p) => p.reduce((a, v) => a * 10 + v, 0),
  },
  {
    id: "alternate",
    name: "Changing Signs",
    text: "its first value minus the second plus the third, and so on",
    of: (p) => p.reduce((a, v, i) => a + (i % 2 ? -v : v), 0),
  },
  {
    id: "distinct",
    name: "Different Values",
    text: "how many different values it has",
    of: (p) => new Set(p).size,
  },
  {
    id: "ends",
    name: "Both Ends",
    text: "the sum of its first and its last value",
    of: (p) => (p[0] ?? 0) + (p.at(-1) ?? 0),
  },
  {
    id: "odd",
    name: "Odd Values",
    text: "how many of its values are odd",
    of: (p) => p.filter((v) => v % 2).length,
  },
  {
    id: "spread",
    name: "Spread",
    text: "its largest minus its smallest value",
    of: (p) => Math.max(...p) - Math.min(...p),
  },
];
const WAY_ASKS: {
  id: string;
  name: string;
  text: string;
  run: (l: number[], k: number) => JsonValue;
  k?: boolean;
  returns: "int" | "bool" | "int[]";
  level: Difficulty;
}[] = [
  {
    id: "best",
    name: "Best Way Down",
    text: "Return the largest worth of a way.",
    run: (l) => Math.max(...l),
    returns: "int",
    level: "easy",
  },
  {
    id: "least",
    name: "Cheapest Way Down",
    text: "Return the smallest worth of a way.",
    run: (l) => Math.min(...l),
    returns: "int",
    level: "easy",
  },
  {
    id: "all",
    name: "Every Way Down",
    text: "Return the worth of every way, the leftmost leaf first.",
    run: (l) => l,
    returns: "int[]",
    level: "medium",
  },
  {
    id: "total",
    name: "All Ways Together",
    text: "Return the sum of the worths of all ways.",
    run: (l) => sum(l),
    returns: "int",
    level: "medium",
  },
  {
    id: "has",
    name: "Is There a Way Worth K?",
    text: "Return true if some way is worth exactly `k`.",
    run: (l, k) => l.includes(k),
    k: true,
    returns: "bool",
    level: "easy",
  },
  {
    id: "count",
    name: "How Many Ways Are Worth K or More?",
    text: "Return how many ways are worth at least `k`.",
    run: (l, k) => l.filter((v) => v >= k).length,
    k: true,
    returns: "int",
    level: "medium",
  },
];
const ways = (): Problem[] => [
  ...WORTHS.flatMap((worth) =>
    WAY_ASKS.map((ask) => {
      const g: Gen<Flat> =
        worth.id === "number"
          ? tree(1, 9, { small: [5, 9], most: 40 })
          : tree(1, 9, { small: [6, 9] });
      const base = {
        slug: `tree-way-${worth.id}-${ask.id}`,
        title: `${ask.name} (${worth.name})`,
        level: ask.level,
        module: 2 as const,
        tags: ["trees", "root to leaf"],
        text: `${ROOT} A way goes from the root down to a leaf. It's worth ${worth.text}. ${ask.text}`,
        name: "solve",
        returns: ask.returns,
        hints: [
          "Pass down what you know about the way so far.",
          "Only a **leaf** ends a way: a node with one child doesn't.",
          "Join what comes back from the left and the right side.",
        ] as [string, string, string],
        mistake: "Ending a way at a node that still has one child.",
        aim: "O(n)",
      };
      const run = (t: Flat, k: number) => ask.run(down(toTree(t)).map(worth.of), k);
      return ask.k
        ? problem<[Flat, number]>({
            ...base,
            params: [
              ["root", "tree", g],
              [
                "k",
                "int",
                worth.id === "number"
                  ? whole(11, 999, 99999)
                  : whole(
                      ...((
                        {
                          sum: [12, 26],
                          max: [5, 9],
                          min: [1, 4],
                          length: [2, 5],
                          odd: [1, 4],
                          alternate: [1, 9],
                          distinct: [2, 4],
                          ends: [6, 14],
                          spread: [2, 7],
                        } as Record<string, [number, number]>
                      )[worth.id] ?? [1, 9]),
                    ),
              ],
            ],
            solve: run,
            fit: ([t, k]) => {
              const l = down(toTree(t)).map(worth.of);
              return [t, k % 2 ? (l[k % l.length] ?? k) : k];
            },
          })
        : problem<[Flat]>({
            ...base,
            params: [
              ["root", "tree", worth.id === "number" ? tree(1, 9, { small: [5, 9], most: 30 }) : g],
            ],
            solve: (t) => run(t, 0),
          });
    }),
  ),
];
const across = (): Problem[] => {
  const g = tree(-9, 12, { small: [6, 9], most: 90 });
  const p = tree(1, 5, { small: [7, 10], most: 90 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (r: T) => JsonValue,
    hint: string,
    gen: Gen<Flat> = g,
    returns: "int" | "bool" = "int",
  ) =>
    problem<[Flat]>({
      slug: `tree-across-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["trees", "paths"],
      text: `${ROOT} ${text}`,
      name: "solve",
      params: [["root", "tree", gen]],
      returns,
      solve: (t) => run(toTree(t) ?? node(0)),
      hints: [
        "A path goes up to one highest node and down again. Treat each node as that highest one.",
        hint,
        "What a call gives its parent is another thing than what it notes as the answer.",
      ],
      mistake: "Giving the parent a path that uses both sides.",
      aim: "O(n)",
    });
  const bend = (f: (l: number[][], v: number, r: number[][]) => number) => (r: T) =>
    Math.max(
      ...nodesOf(r).map((n) => {
        const go = (x: T | null): number[][] =>
          x ? [[x.val], ...[...go(x.left), ...go(x.right)].map((q) => [x.val, ...q])] : [];
        return f([[], ...go(n.left)], n.val, [[], ...go(n.right)]);
      }),
    );
  const best = (l: number[][], score: (q: number[]) => number) => Math.max(...l.map(score));
  const mono =
    (v: number, up: boolean, same = false) =>
    (q: number[]) =>
      [v, ...q].every(
        (x, i, a) => !i || (same ? x === v : up ? x > (a[i - 1] ?? 0) : x < (a[i - 1] ?? 0)),
      )
        ? q.length
        : -Infinity;
  return [
    one(
      "diameter",
      "The Longest Path",
      "easy",
      "A path joins any two nodes. Return the number of **edges** of the longest one.",
      bend((l, _, r) => best(l, (q) => q.length) + best(r, (q) => q.length)),
      "The height of the left side plus the height of the right side.",
    ),
    one(
      "diameter-nodes",
      "Nodes on the Longest Path",
      "easy",
      "A path joins any two nodes. Return the number of **nodes** on the longest one.",
      bend((l, _, r) => 1 + best(l, (q) => q.length) + best(r, (q) => q.length)),
      "Both heights plus one.",
    ),
    one(
      "max-sum",
      "The Richest Path",
      "hard",
      "A path joins any two nodes, or is a single node. Return the largest sum of the values on a path.",
      bend((l, v, r) => v + best(l, sum) + best(r, sum)),
      "A side with a negative sum is better left out.",
    ),
    one(
      "same-value",
      "The Longest Path of One Value",
      "medium",
      "Return the number of edges of the longest path on which all values are equal.",
      bend(
        (l, v, r) =>
          Math.max(0, best(l, mono(v, true, true))) + Math.max(0, best(r, mono(v, true, true))),
      ),
      "A side counts only if the child has the same value.",
      p,
    ),
    one(
      "leaf-leaf",
      "From Leaf to Leaf",
      "hard",
      "Return the largest sum of a path between two different leaves, or -1000 if the tree has only one leaf.",
      (r) =>
        Math.max(
          -1000,
          ...nodesOf(r)
            .filter((n) => n.left && n.right)
            .map(
              (n) =>
                n.val + Math.max(...down(n.left).map(sum)) + Math.max(...down(n.right).map(sum)),
            ),
        ),
      "Only nodes with two children can be the highest one.",
    ),
    one(
      "chain-up",
      "The Longest Rise Downwards",
      "medium",
      "Go down from any node, from parent to child, as long as each value is exactly 1 more than the one above it. Return the largest number of nodes on such a way.",
      (r) =>
        Math.max(
          ...chains(r)
            .filter((q) => q.every((v, i) => !i || v === (q[i - 1] ?? 0) + 1))
            .map((q) => q.length),
        ),
      "Pass down how long the row is that ends here.",
      p,
    ),
    one(
      "down-sum",
      "The Richest Way Down",
      "medium",
      "Go down from any node, from parent to child, and stop anywhere. Return the largest sum.",
      (r) => Math.max(...chains(r).map(sum)),
      "Either begin anew here, or go on from the parent.",
    ),
    one(
      "ancestor",
      "Far From an Ancestor",
      "medium",
      "Return the largest difference, without its sign, between a node's value and the value of a node above it on the way to the root. With one node, return 0.",
      (r) => Math.max(0, ...every(r).flatMap((a) => a.up.map((v) => Math.abs(v - a.n.val)))),
      "Pass the smallest and the largest value of the way down.",
    ),
    one(
      "zigzag",
      "The Longest Zigzag",
      "medium",
      "Go down from any node and change direction with every step: left, right, left, or right, left, right. Return the largest number of steps.",
      (r) => {
        const go = (n: T | null, left: boolean): number =>
          n ? 1 + go(left ? n.left : n.right, !left) : -1;
        return Math.max(...nodesOf(r).flatMap((n) => [go(n, true), go(n, false)]));
      },
      "Keep two numbers for each node: the best zigzag that goes left first, and the one that goes right first.",
      tree(1, 9, { small: [7, 11], most: 90 }),
    ),
    ...([5, 8] as const).map((k) =>
      one(
        `count-${k}`,
        `Ways Down With the Sum ${k}`,
        "medium",
        `Go down from any node, from parent to child, and stop anywhere. Return how many such ways have the sum ${k}.`,
        (r) => chains(r).filter((q) => sum(q) === k).length,
        "Running sums from the root: which earlier sum would leave the right rest?",
        tree(-3, 6, { small: [7, 10], most: 90 }),
      ),
    ),
    one(
      "count-even",
      "Ways Down With an Even Sum",
      "medium",
      "Go down from any node, from parent to child, and stop anywhere. Return how many such ways have an even sum. A single node is a way too.",
      (r) => chains(r).filter((q) => sum(q) % 2 === 0).length,
      "Two counters for each node: ways that end here with an even and with an odd sum.",
      p,
    ),
    one(
      "pairs",
      "Leaves That Are Close",
      "medium",
      "Return how many pairs of leaves are at most 3 edges apart.",
      (r) => {
        const go = (n: T | null): [number[], number] => {
          if (!n) return [[], 0];
          if (leaf(n)) return [[1], 0];
          const [a, x] = go(n.left),
            [b, y] = go(n.right);
          return [
            [...a, ...b].map((d) => d + 1),
            x + y + a.flatMap((i) => b.filter((j) => i + j <= 3)).length,
          ];
        };
        return go(r)[1];
      },
      "Each call gives back how far its leaves are away.",
      tree(1, 9, { small: [7, 11], most: 90 }),
    ),
    one(
      "palindrome",
      "Ways That Could Be Palindromes",
      "medium",
      "Return how many ways from the root to a leaf have values that could be put in an order that reads the same backwards.",
      (r) =>
        down(r).filter(
          (q) => [...new Set(q)].filter((v) => q.filter((x) => x === v).length % 2).length < 2,
        ).length,
      "At most one value may come an odd number of times.",
      p,
    ),
  ];
};

/* ------------------------------------------------------------------------------------ What kind of tree is it? */

const same = (a: T | null, b: T | null): boolean =>
  !a || !b ? a === b : a.val === b.val && same(a.left, b.left) && same(a.right, b.right);
const mir = (a: T | null, b: T | null): boolean =>
  !a || !b ? a === b : a.val === b.val && mir(a.left, b.right) && mir(a.right, b.left);
const shapeMir = (a: T | null, b: T | null): boolean =>
  !a || !b ? a === b : shapeMir(a.left, b.right) && shapeMir(a.right, b.left);
const rising = (l: number[]) => l.every((v, i) => !i || v > (l[i - 1] ?? 0));
const complete = (n: T | null) => !fromTree(n).includes(null);
const all = (n: T | null, f: (x: T) => boolean) => nodesOf(n).every(f);
const KINDS: {
  id: string;
  name: string;
  text: string;
  ok: (n: T) => boolean;
  hint: string;
  gen: (r: Rng, large: boolean) => T;
}[] = (() => {
  const rand =
    (low: number, high: number, small: [number, number] = [4, 8]) =>
    (r: Rng, large: boolean) =>
      toTree(tree(low, high, { small, most: 60 })[large ? "big" : "small"](r)) ?? node(1);
  const bst = (r: Rng, large: boolean) =>
    toTree(tree(1, 90, { small: [4, 7], most: 60, search: true })[large ? "big" : "small"](r)) ??
    node(1);
  const spoil =
    (f: (r: Rng, large: boolean) => T, odds: number, change: (n: T, r: Rng) => void) =>
    (r: Rng, large: boolean) => {
      const t = f(r, large);
      if (r.int(1, 10) <= odds) change(r.pick(nodesOf(t)), r);
      return t;
    };
  const full = (r: Rng, d: number, v: () => number): T => {
    const n = node(v());
    if (d > 0) {
      n.left = full(r, d - 1, v);
      n.right = full(r, d - 1, v);
    }
    return n;
  };
  const twin = (r: Rng, large: boolean) => {
    const half = rand(1, 6, [1, 4])(r, large);
    const m = (n: T | null): T | null => (n ? node(n.val, m(n.right), m(n.left)) : null);
    return node(r.int(1, 9), half, m(half));
  };
  const compl = (r: Rng, large: boolean) =>
    toTree(r.many(large ? 60 : r.int(3, 8), () => r.int(1, 40))) ?? node(1);
  const heapy = (r: Rng, large: boolean) =>
    toTree(r.many(large ? 60 : r.int(3, 8), () => r.int(1, 40)).sort((a, b) => b - a)) ?? node(1);
  const sums = (r: Rng, large: boolean) => {
    const build = (d: number): T => {
      if (!d || !r.int(0, 3)) return node(r.int(1, 9));
      const a = build(d - 1),
        b = build(d - 1);
      return node(a.val + b.val, a, b);
    };
    return build(large ? 5 : 2);
  };
  const wreck = (n: T, r: Rng) => {
    n.val += r.pick([3, -2, 40]);
  };
  const prune = (n: T) => {
    n.left = null;
  };
  return [
    {
      id: "search",
      name: "a Search Tree",
      text: "every node is greater than all values on its left and less than all values on its right",
      ok: (n) => rising(ino(n)),
      hint: "Pass the allowed range down. Comparing with the children alone isn't enough.",
      gen: spoil(bst, 5, wreck),
    },
    {
      id: "symmetric",
      name: "a Mirror of Itself",
      text: "its left and its right side are mirror images, values included",
      ok: (n) => mir(n.left, n.right),
      hint: "Compare two nodes at once: the left child of one with the right child of the other.",
      gen: spoil(twin, 5, wreck),
    },
    {
      id: "shape",
      name: "Symmetric in Shape",
      text: "its left and its right side are mirror images when you look only at the shape, not at the values",
      ok: (n) => shapeMir(n.left, n.right),
      hint: "The same walk with two nodes, without comparing values.",
      gen: spoil(twin, 5, prune),
    },
    {
      id: "balanced",
      name: "Balanced",
      text: "at every node the heights of the two sides differ by at most 1",
      ok: (n) => all(n, (x) => Math.abs(tall(x.left) - tall(x.right)) < 2),
      hint: "Let each call give back its height, or a sign that something below is out of balance.",
      gen: (r, large) => (r.int(0, 1) ? rand(1, 9, [3, 6])(r, large) : compl(r, large)),
    },
    {
      id: "complete",
      name: "Complete",
      text: "every level is full, except perhaps the last one, which is filled from the left",
      ok: complete,
      hint: "Go level by level. After the first gap no node may follow.",
      gen: (r, large) => {
        const t = compl(r, large);
        if (r.int(0, 1)) prune(r.pick(nodesOf(t)));
        return t;
      },
    },
    {
      id: "full",
      name: "Full",
      text: "every node has two children or none",
      ok: (n) => all(n, (x) => Boolean(x.left) === Boolean(x.right)),
      hint: "One child is one too few.",
      gen: spoil((r, large) => sums(r, large), 5, prune),
    },
    {
      id: "perfect",
      name: "Perfect",
      text: "every inner node has two children, and all leaves are on the same level",
      ok: (n) => size(n) === 2 ** tall(n) - 1,
      hint: "Compare the number of nodes with 2 to the height, minus 1.",
      gen: spoil((r, large) => full(r, large ? 5 : r.int(1, 2), () => r.int(1, 9)), 5, prune),
    },
    {
      id: "heap",
      name: "a Heap",
      text: "it's complete (every level is full except perhaps the last, which is filled from the left) and no child is greater than its parent",
      ok: (n) =>
        complete(n) && all(n, (x) => (x.left?.val ?? 0) <= x.val && (x.right?.val ?? 0) <= x.val),
      hint: "Two separate questions: the shape and the order.",
      gen: spoil(heapy, 5, (n, r) => {
        if (r.int(0, 1)) prune(n);
        else n.val += 50;
      }),
    },
    {
      id: "univalue",
      name: "of a Single Value",
      text: "all its values are equal",
      ok: (n) => all(n, (x) => x.val === n.val),
      hint: "Compare each node with its children.",
      gen: spoil(
        (r, large) => {
          const v = r.int(1, 9);
          const t = rand(1, 1)(r, large);
          nodesOf(t).forEach((x) => {
            x.val = v;
          });
          return t;
        },
        5,
        wreck,
      ),
    },
    {
      id: "sum-tree",
      name: "a Sum Tree",
      text: "every inner node's value is the sum of its children's values, where a missing child counts as 0",
      ok: (n) => all(n, (x) => leaf(x) || x.val === (x.left?.val ?? 0) + (x.right?.val ?? 0)),
      hint: "Leaves are always fine.",
      gen: spoil(sums, 5, wreck),
    },
    {
      id: "same-depth",
      name: "With Leaves on One Level",
      text: "all its leaves are on the same level",
      ok: (n) =>
        new Set(
          every(n)
            .filter((a) => leaf(a.n))
            .map((a) => a.depth),
        ).size === 1,
      hint: "Remember the level of the first leaf you meet.",
      gen: (r, large) =>
        r.int(0, 1) ? full(r, large ? 4 : 2, () => r.int(1, 9)) : rand(1, 9, [3, 6])(r, large),
    },
    {
      id: "different",
      name: "Without a Repeated Value",
      text: "no value stands in it twice",
      ok: (n) => new Set(nodesOf(n).map((x) => x.val)).size === size(n),
      hint: "A set of the values so far.",
      gen: rand(1, 30, [4, 8]),
    },
  ];
})();
const kinds = (): Problem[] =>
  KINDS.flatMap((kind) => {
    const gen = made<Flat>(
      "a binary tree of 1 to 200 nodes",
      (r, large) => fromTree(kind.gen(r, large)),
      [[1], [2, 1], [5, 3, 8, null, 4]],
    );
    const mixedGen = made<Flat>(
      "a binary tree of 1 to 200 nodes",
      (r, large) => {
        const t = kind.gen(r, large);
        const u = kind.gen(r, false);
        return fromTree(node(r.int(1, 40), t, u));
      },
      [[1], [3, 1, 2]],
    );
    const base = {
      module: 2 as const,
      tags: ["trees", "checking"],
      mistake:
        "Checking a node against its children only, when the rule is about everything below.",
      aim: "O(n)",
    };
    const hints = (last: string): [string, string, string] => [
      "First: when is a single node, or an empty tree, right?",
      kind.hint,
      last,
    ];
    return [
      problem<[Flat]>({
        ...base,
        slug: `tree-is-${kind.id}`,
        title: `Is the Tree ${kind.name.replace(/^./, (c) => c.toUpperCase())}?`,
        level: ["univalue", "full", "different", "shape", "symmetric"].includes(kind.id)
          ? "easy"
          : "medium",
        text: `${ROOT} Return true if this holds: ${kind.text}.`,
        name: "check",
        params: [["root", "tree", gen]],
        returns: "bool",
        solve: (t) => kind.ok(toTree(t) ?? node(0)),
        hints: hints("Stop as soon as one place breaks the rule."),
      }),
      problem<[Flat]>({
        ...base,
        slug: `tree-is-${kind.id}-count`,
        title: `Subtrees ${kind.id === "same-depth" || kind.id === "different" ? kind.name : `That Are ${kind.name.replace(/^./, (c) => c.toUpperCase())}`}`,
        level: "medium",
        text: `${ROOT} A subtree is a node with everything below it. Return for how many of them this holds: ${kind.text}.`,
        name: "count",
        params: [["root", "tree", mixedGen]],
        returns: "int",
        solve: (t) => nodesOf(toTree(t)).filter(kind.ok).length,
        hints: hints(
          "Let each call give back enough about its subtree that the parent needn't look into it again.",
        ),
      }),
      problem<[Flat]>({
        ...base,
        slug: `tree-is-${kind.id}-largest`,
        title: `The Largest Subtree ${kind.id === "same-depth" || kind.id === "different" ? kind.name : `That's ${kind.name.replace(/^./, (c) => c.toUpperCase())}`}`,
        level: "hard",
        text: `${ROOT} A subtree is a node with everything below it. Return the number of nodes of the largest one for which this holds: ${kind.text}.`,
        name: "largest",
        params: [["root", "tree", mixedGen]],
        returns: "int",
        solve: (t) => Math.max(...nodesOf(toTree(t)).filter(kind.ok).map(size)),
        hints: hints("Give back whether it holds, and the size."),
      }),
    ];
  });

/* ------------------------------------------------------------------------------------------ Changing a tree */

const changes = (): Problem[] => {
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (r: T | null) => T | null,
    hint: string,
    gen: Gen<Flat> = plain,
    module: 1 | 2 | 3 = 2,
  ) =>
    problem<[Flat]>({
      slug: `tree-change-${id}`,
      title: name,
      level,
      module,
      tags: ["trees", "changing"],
      text: `${ROOT} ${text} Return the root.`,
      name: "change",
      params: [["root", "tree", gen]],
      returns: "tree",
      solve: (t) => fromTree(run(toTree(t))),
      hints: [
        "Let the function give back the new root of the subtree it was asked about.",
        hint,
        "Then `node.left = change(node.left)` does the rest.",
      ],
      mistake: "Changing one side and then using the changed side where the old one is needed.",
      aim: "O(n)",
    });
  const rebuild = (f: (n: T) => T | null) =>
    function go(n: T | null): T | null {
      if (!n) return null;
      n.left = go(n.left);
      n.right = go(n.right);
      return f(n);
    };
  const flat = (l: number[]) => l.reduceRight<T | null>((rest, v) => node(v, null, rest), null);
  const later = (r: T | null, f: (v: number, l: number[]) => number) => {
    const l = nodesOf(r).map((n) => n.val);
    nodesOf(r).forEach((n) => {
      n.val = f(n.val, l);
    });
    return r;
  };
  const low = tree(1, 6, { small: [6, 9] });
  return [
    one(
      "mirror",
      "Turn the Tree Round",
      "easy",
      "Swap the left and the right side of every node.",
      rebuild((n) => node(n.val, n.right, n.left)),
      "Swap the two children of one node, then do the same below.",
    ),
    one(
      "mirror-odd",
      "Swap on Odd Levels",
      "medium",
      "The tree is perfect: all levels are full. Turn the **values** of every odd level round; the root is on level 0.",
      (r) => {
        const l = levels(r)
          .map((x, i) => (i % 2 ? x.reverse() : x))
          .flat();
        return toTree(l);
      },
      "Walk with two nodes at once, one from each side.",
      made(
        "a perfect binary tree of 1 to 255 nodes",
        (r, large) => r.many(large ? 127 : r.pick([3, 7]), () => r.int(1, 30)),
        [[1]],
      ),
    ),
    one(
      "cut-leaves",
      "Cut Off the Leaves",
      "easy",
      "Remove all leaves. If the root is a leaf, nothing is left.",
      (r) => {
        const go = (n: T | null): T | null =>
          !n || leaf(n) ? null : node(n.val, go(n.left), go(n.right));
        return go(r);
      },
      "Test the leaf **before** you go down, or new leaves go too.",
    ),
    one(
      "skip-single",
      "No Lonely Children",
      "medium",
      "Replace every node with exactly one child by that child, until none is left.",
      rebuild((n) => (n.left && n.right ? n : leaf(n) ? n : (n.left ?? n.right))),
      "Work on the children first, then look at the node.",
    ),
    one(
      "double",
      "A Twin on the Left",
      "medium",
      "Give every node a copy of itself as its left child; the old left child becomes the left child of the copy.",
      (r) => {
        const go = (n: T | null): T | null =>
          n ? node(n.val, node(n.val, go(n.left)), go(n.right)) : null;
        return go(r);
      },
      "Go down first, then insert.",
    ),
    one(
      "sums",
      "Everything Below Me",
      "medium",
      "Replace each value by the sum of all values **below** it. A leaf becomes 0.",
      (r) => {
        const go = (n: T | null): number => {
          if (!n) return 0;
          const old = n.val;
          n.val = go(n.left) + go(n.right);
          return n.val + old;
        };
        go(r);
        return r;
      },
      "Give back the old value plus the new one.",
    ),
    one(
      "greater",
      "Add Everything Larger",
      "medium",
      "Add to each value all values in the tree that are greater than it.",
      (r) => later(r, (v, l) => v + sum(l.filter((x) => x > v))),
      "In a search tree a walk right, node, left does it with one running sum. Here, sort first.",
    ),
    one(
      "depth",
      "Levels Instead of Values",
      "easy",
      "Replace each value by the level of its node; the root is on level 0.",
      (r) => {
        every(r).forEach((a) => {
          a.n.val = a.depth;
        });
        return r;
      },
      "Pass the level down.",
      plain,
      1,
    ),
    one(
      "size",
      "Sizes Instead of Values",
      "easy",
      "Replace each value by the number of nodes in the subtree that begins there, itself included.",
      (r) => {
        nodesOf(r)
          .map((n) => [n, size(n)] as const)
          .forEach(([n, s]) => {
            n.val = s;
          });
        return r;
      },
      "One plus the sizes of both sides.",
      plain,
      1,
    ),
    one(
      "path-sum",
      "The Sum From the Root",
      "easy",
      "Replace each value by the sum of all values on the way from the root to it, both included.",
      (r) => {
        every(r).forEach((a) => {
          a.n.val = sum(a.up) + (a.n.val - 0);
        });
        return r;
      },
      "Pass the sum so far down.",
      plain,
      1,
    ),
    one(
      "siblings",
      "My Sibling's Value",
      "medium",
      "Replace each value by its sibling's old value, or by 0 if there is no sibling.",
      (r) => {
        const v = every(r).map(
          (a) =>
            [
              a.n,
              a.parent ? ((a.parent.left === a.n ? a.parent.right : a.parent.left)?.val ?? 0) : 0,
            ] as const,
        );
        v.forEach(([n, x]) => {
          n.val = x;
        });
        return r;
      },
      "Change both children from their parent, at once.",
    ),
    one(
      "cousins",
      "The Sum of My Cousins",
      "medium",
      "Two nodes on the same level with different parents are cousins. Replace each value by the sum of its cousins' values.",
      (r) => {
        const a = every(r);
        const v = a.map((x) =>
          sum(a.filter((y) => y.depth === x.depth && y.parent !== x.parent).map((y) => y.n.val)),
        );
        a.forEach((x, i) => {
          x.n.val = v[i] ?? 0;
        });
        return r;
      },
      "The level's sum minus the node's own and its sibling's value.",
    ),
    one(
      "flatten",
      "Flatten to the Right",
      "medium",
      "Turn the tree into a chain: every node has only a right child, in the order node, left side, right side.",
      (r) => flat(pre(r)),
      "Walk backwards: right, left, node. Hang each node in front of what you have.",
    ),
    one(
      "flatten-in",
      "A Chain in the Middle Order",
      "medium",
      "Turn the tree into a chain: every node has only a right child, in the order left side, node, right side.",
      (r) => flat(ino(r)),
      "Keep the last node of the chain and hang the next one on it.",
    ),
    one(
      "no-value",
      "Remove One Value",
      "medium",
      "Remove all leaves with the value 1. If their parent then becomes a leaf with the value 1, it goes too, and so on.",
      rebuild((n) => (leaf(n) && n.val === 1 ? null : n)),
      "Children first: only then do you know whether the node is a leaf.",
      tree(1, 3, { small: [6, 9] }),
    ),
    one(
      "no-low",
      "Only What Leads Somewhere",
      "medium",
      "Remove every subtree that has no value greater than 3.",
      rebuild((n) => (leaf(n) && n.val <= 3 ? null : n)),
      "Children first. A node without children that's too small goes.",
      low,
    ),
    one(
      "short-ways",
      "Cut the Poor Ways",
      "medium",
      "Remove every node that lies on no way from the root to a leaf with a sum of at least 15. If nothing is left, return an empty tree.",
      (r) => {
        const go = (n: T | null, s: number): T | null => {
          if (!n) return null;
          if (leaf(n)) return s + n.val >= 15 ? n : null;
          const a = go(n.left, s + n.val),
            b = go(n.right, s + n.val);
          return a || b ? node(n.val, a, b) : null;
        };
        return go(r, 0);
      },
      "Pass the sum down. A node stays when one of its sides stays.",
      tree(1, 9, { small: [6, 9] }),
    ),
    ...RULES.filter((x) => ["even", "odd", "prime"].includes(x.id)).map((x) =>
      one(
        `prune-${x.id}`,
        title(`Cut subtrees without ${x.adj} numbers`),
        harder("medium", x.level),
        `Remove every subtree that has no value for which this holds: values that ${x.that}.`,
        rebuild((n) => (leaf(n) && !x.test(n.val) ? null : n)),
        "Children first. A node without children that doesn't fit goes.",
      ),
    ),
  ];
};

/* --------------------------------------------------------------------------------------- Search trees */

const search = (): Problem[] => {
  const bst = tree(1, 60, { search: true, small: [6, 9] });
  const S =
    "`root` is the root of a binary search tree: everything on a node's left is smaller, everything on its right is larger.";
  const nb = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "bool" | "tree",
    run: (r: T | null, x: number) => JsonValue,
    hint: string,
    inside = false,
  ) =>
    problem<[Flat, number]>({
      slug: `bst-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["search trees"],
      text: `${S} ${text}`,
      name: "solve",
      params: [
        ["root", "tree", bst],
        ["x", "int", whole(1, 40, 60)],
      ],
      returns,
      fit: ([t, x]) => {
        const l = nodesOf(toTree(t)).map((n) => n.val);
        return [t, inside || x % 2 ? (l[x % l.length] ?? x) : x];
      },
      solve: (t, x) => run(toTree(t), x),
      hints: [
        "Compare x with the node: one whole side is out at once.",
        hint,
        "So you need only as many steps as the tree is tall.",
      ],
      mistake: "Walking through the whole tree, as if it had no order.",
      aim: "O(height)",
    });
  const range = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "tree",
    run: (r: T | null, a: number, b: number) => JsonValue,
    hint: string,
  ) =>
    problem<[Flat, number, number]>({
      slug: `bst-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["search trees", "ranges"],
      text: `${S} ${text}`,
      name: "solve",
      params: [
        ["root", "tree", bst],
        ["low", "int", whole(1, 30, 60)],
        ["high", "int", whole(20, 60)],
      ],
      returns,
      fit: ([t, a, b]) => (a <= b ? [t, a, b] : [t, b, a]),
      solve: (t, a, b) => run(toTree(t), a, b),
      hints: [
        "When is there no need to go left? When no need to go right?",
        hint,
        "The walk visits only what lies in the range, and a few nodes at its borders.",
      ],
      mistake: "Visiting every node.",
      aim: "O(height + number of matches)",
    });
  const pairs = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "tree",
    run: (r: T | null, a: number, b: number) => JsonValue,
    hint: string,
    any = false,
  ) =>
    problem<[Flat, number, number]>({
      slug: `${any ? "tree-two" : "bst"}-${id}`,
      title: name,
      level,
      module: any ? 2 : 3,
      tags: [any ? "trees" : "search trees", "ancestors"],
      text: `${any ? `${ROOT} All values are different.` : S} \`a\` and \`b\` stand in it. ${text}`,
      name: "solve",
      params: [
        [
          "root",
          "tree",
          any
            ? made(
                "a binary tree of 1 to 200 nodes, all values different",
                (r, large) => {
                  const t = toTree(plain[large ? "big" : "small"](r));
                  const v = r.shuffle(Array.from({ length: 300 }, (_, i) => i + 1));
                  nodesOf(t).forEach((n, i) => {
                    n.val = v[i] ?? 0;
                  });
                  return fromTree(t);
                },
                [[1]],
              )
            : bst,
        ],
        ["a", "int", whole(1, 40)],
        ["b", "int", whole(1, 40)],
      ],
      returns,
      fit: ([t, a, b]) => {
        const l = nodesOf(toTree(t)).map((n) => n.val);
        return [t, l[a % l.length] ?? a, l[b % l.length] ?? b];
      },
      solve: (t, a, b) => run(toTree(t), a, b),
      hints: [
        "Where do the ways from the root to a and to b part?",
        hint,
        "a may stand right above b, or they may be equal.",
      ],
      mistake: "Forgetting that a node can be its own ancestor here.",
      aim: any ? "O(n)" : "O(height)",
    });
  const way = (r: T | null, x: number) => {
    const f = every(r).find((e) => e.n.val === x);
    return f ? [...f.up, x] : [];
  };
  const lca = (r: T | null, a: number, b: number) => {
    const p = way(r, a),
      q = way(r, b);
    let v = 0;
    p.forEach((x, i) => {
      if (x === q[i] && p.slice(0, i).join() === q.slice(0, i).join()) v = x;
    });
    return v;
  };
  const dist = (r: T | null, a: number, b: number) => {
    const c = lca(r, a, b);
    return way(r, a).length + way(r, b).length - 2 * way(r, c).length;
  };
  const ins = (n: T | null, x: number): T =>
    !n
      ? node(x)
      : x < n.val
        ? node(n.val, ins(n.left, x), n.right)
        : x > n.val
          ? node(n.val, n.left, ins(n.right, x))
          : n;
  const del = (n: T | null, x: number): T | null => {
    if (!n) return null;
    if (x < n.val) return node(n.val, del(n.left, x), n.right);
    if (x > n.val) return node(n.val, n.left, del(n.right, x));
    if (!n.left) return n.right;
    if (!n.right) return n.left;
    const m = Math.min(...nodesOf(n.right).map((k) => k.val));
    return node(m, n.left, del(n.right, m));
  };
  const trim = (n: T | null, a: number, b: number): T | null =>
    !n
      ? null
      : n.val < a
        ? trim(n.right, a, b)
        : n.val > b
          ? trim(n.left, a, b)
          : node(n.val, trim(n.left, a, b), trim(n.right, a, b));
  const vals = (r: T | null) => ino(r);
  const build = (l: number[]): T | null => {
    if (!l.length) return null;
    const m = Math.floor((l.length - 1) / 2);
    return node(l[m] ?? 0, build(l.slice(0, m)), build(l.slice(m + 1)));
  };
  const sortedList = ints(-20, 60, { small: [4, 8], sorted: true, distinct: true, most: 300 });
  const single = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "tree",
    run: (r: T | null) => JsonValue,
    hint: string,
    gen: Gen<Flat> = bst,
  ) =>
    problem<[Flat]>({
      slug: `bst-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["search trees"],
      text: `${S} ${text}`,
      name: "solve",
      params: [["root", "tree", gen]],
      returns,
      solve: (t) => run(toTree(t)),
      hints: [
        "The walk left, node, right meets the values in ascending order.",
        hint,
        "So most questions about a sorted list become questions about this walk.",
      ],
      mistake: "Comparing only parents with their children.",
      aim: "O(n)",
    });
  return [
    nb(
      "find",
      "Is X in the Tree?",
      "easy",
      "Return true if `x` stands in it.",
      "bool",
      (r, x) => vals(r).includes(x),
      "Go left when x is smaller, right when it's larger.",
    ),
    nb(
      "steps",
      "How Many Steps to X?",
      "easy",
      "Search for `x` from the root. Return how many nodes you look at, x's own included; if `x` isn't there, until you run out of nodes.",
      "int",
      (r, x) => {
        let n = r,
          k = 0;
        while (n) {
          k += 1;
          if (n.val === x) break;
          n = x < n.val ? n.left : n.right;
        }
        return k;
      },
      "Count while you go down.",
    ),
    nb(
      "floor",
      "The Largest Not Above X",
      "medium",
      "Return the largest value that isn't greater than `x`, or -1.",
      "int",
      (r, x) => Math.max(-1, ...vals(r).filter((v) => v <= x)),
      "Every value up to x is a candidate; then go right for a larger one.",
    ),
    nb(
      "ceil",
      "The Smallest Not Below X",
      "medium",
      "Return the smallest value that isn't less than `x`, or -1.",
      "int",
      (r, x) => vals(r).find((v) => v >= x) ?? -1,
      "Every value from x on is a candidate; then go left for a smaller one.",
    ),
    nb(
      "next",
      "The Next Larger Value",
      "medium",
      "`x` stands in the tree. Return the smallest value greater than it, or -1.",
      "int",
      (r, x) => vals(r).find((v) => v > x) ?? -1,
      "Each time you go left, the node is a candidate.",
      true,
    ),
    nb(
      "previous",
      "The Next Smaller Value",
      "medium",
      "`x` stands in the tree. Return the largest value less than it, or -1.",
      "int",
      (r, x) => Math.max(-1, ...vals(r).filter((v) => v < x)),
      "Each time you go right, the node is a candidate.",
      true,
    ),
    nb(
      "near",
      "The Value Nearest to X",
      "easy",
      "Return the value nearest to `x`; if two are equally near, the smaller one.",
      "int",
      (r, x) => vals(r).sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || a - b)[0] ?? 0,
      "Compare every node on the way down.",
    ),
    nb(
      "rank",
      "How Many Are Smaller Than X?",
      "medium",
      "Return how many values are less than `x`.",
      "int",
      (r, x) => vals(r).filter((v) => v < x).length,
      "When you go right, the node and its whole left side count.",
    ),
    nb(
      "insert",
      "Insert X",
      "medium",
      "Insert `x` as a new leaf where a search for it would end. If it's already there, change nothing. Return the root.",
      "tree",
      (r, x) => fromTree(ins(r, x)),
      "Go down until there's no node, and hang the new one there.",
    ),
    nb(
      "delete",
      "Delete X",
      "hard",
      "Delete `x`, if it's there. A node with one child is replaced by that child. A node with two children takes the smallest value of its right side, which is then deleted there. Return the root.",
      "tree",
      (r, x) => fromTree(del(r, x)),
      "Three cases: no child, one child, two children.",
    ),
    nb(
      "kth",
      "The K-th Smallest",
      "medium",
      "Let k be `x` modulo the number of nodes, plus 1. Return the k-th smallest value.",
      "int",
      (r, x) => {
        const l = vals(r);
        return l[x % l.length] ?? 0;
      },
      "Count down in the walk left, node, right, and stop at 0.",
    ),
    nb(
      "kth-large",
      "The K-th Largest",
      "medium",
      "Let k be `x` modulo the number of nodes, plus 1. Return the k-th largest value.",
      "int",
      (r, x) => {
        const l = vals(r).reverse();
        return l[x % l.length] ?? 0;
      },
      "The walk right, node, left.",
    ),
    nb(
      "two-sum",
      "Two Values With the Sum X",
      "medium",
      "Return true if two different nodes have values that add up to `x`.",
      "bool",
      (r, x) => {
        const l = vals(r);
        return l.some((v) => 2 * v !== x && l.includes(x - v));
      },
      "A set of the values so far, or two walks from both ends.",
    ),
    range(
      "range-sum",
      "The Sum in a Range",
      "easy",
      "Return the sum of all values from `low` to `high`, both included.",
      "int",
      (r, a, b) => sum(vals(r).filter((v) => v >= a && v <= b)),
      "A node below the range: only its right side can help.",
    ),
    range(
      "range-count",
      "How Many in a Range?",
      "easy",
      "Return how many values lie from `low` to `high`, both included.",
      "int",
      (r, a, b) => vals(r).filter((v) => v >= a && v <= b).length,
      "A node below the range: only its right side can help.",
    ),
    range(
      "range-list",
      "All in a Range",
      "easy",
      "Return all values from `low` to `high`, both included, in ascending order.",
      "int[]",
      (r, a, b) => vals(r).filter((v) => v >= a && v <= b),
      "Left, node, right, with two conditions.",
    ),
    range(
      "trim",
      "Trim the Tree",
      "medium",
      "Remove all values outside `low` to `high`. What stays keeps its place above and below each other. Return the root.",
      "tree",
      (r, a, b) => fromTree(trim(r, a, b)),
      "A node that's too small is replaced by its trimmed right side.",
    ),
    pairs(
      "lca",
      "Where the Ways Part",
      "medium",
      "Return the value of the lowest node that has both below it; a node counts as below itself.",
      "int",
      lca,
      "The first node with a value between the two.",
    ),
    pairs(
      "distance",
      "Steps Between Two Values",
      "medium",
      "Return the number of edges on the path between them.",
      "int",
      dist,
      "From the lowest common node down to each.",
    ),
    pairs(
      "lca",
      "The Lowest Common Ancestor",
      "medium",
      "Return the value of the lowest node that has both below it; a node counts as below itself.",
      "int",
      lca,
      "Each call says whether it found one of them. The node where both sides say yes is the answer.",
      true,
    ),
    pairs(
      "distance",
      "How Far Apart?",
      "medium",
      "Return the number of edges on the path between them.",
      "int",
      dist,
      "Find the lowest common ancestor, then both depths below it.",
      true,
    ),
    pairs(
      "same-level",
      "Cousins?",
      "easy",
      "Return 1 if they're on the same level and have different parents, otherwise 0.",
      "int",
      (r, a, b) => {
        const l = every(r);
        const x = l.find((e) => e.n.val === a),
          y = l.find((e) => e.n.val === b);
        return x && y && x.depth === y.depth && x.parent !== y.parent ? 1 : 0;
      },
      "Note level and parent of both in one walk.",
      true,
    ),
    pairs(
      "on-the-way",
      "Values on the Path",
      "medium",
      "Return the sum of all values on the path between them, both included.",
      "int",
      (r, a, b) => {
        const c = lca(r, a, b),
          p = way(r, a),
          q = way(r, b);
        return sum(p.slice(p.indexOf(c))) + sum(q.slice(q.indexOf(c))) - c;
      },
      "The common ancestor counts once.",
      true,
    ),
    single(
      "min-diff",
      "The Two Closest Values",
      "easy",
      "It has at least two nodes. Return the smallest difference between two values.",
      "int",
      (r) => {
        const l = vals(r);
        return Math.min(...l.slice(1).map((v, i) => v - (l[i] ?? 0)));
      },
      "Compare each value with the one before it.",
      tree(1, 60, { search: true, small: [4, 7], least: 2 }),
    ),
    single(
      "greater",
      "Add All That's Larger, in Order",
      "medium",
      "Add to each value all values greater than it. Return the root.",
      "tree",
      (r) => {
        let s = 0;
        const go = (n: T | null) => {
          if (!n) return;
          go(n.right);
          s += n.val;
          n.val = s;
          go(n.left);
        };
        go(r);
        return fromTree(r);
      },
      "The walk right, node, left with a running sum.",
    ),
    single(
      "middle",
      "The Middle Value",
      "medium",
      "Return the middle value in ascending order; of two middle ones, the smaller.",
      "int",
      (r) => {
        const l = vals(r);
        return l[Math.floor((l.length - 1) / 2)] ?? 0;
      },
      "Count the nodes first, then walk half way.",
    ),
    single(
      "missing",
      "The Smallest Missing",
      "medium",
      "Return the smallest whole number from 1 on that isn't in it.",
      "int",
      (r) => {
        const l = vals(r);
        let v = 1;
        while (l.includes(v)) v += 1;
        return v;
      },
      "Compare with a counter while you walk.",
      tree(1, 9, { search: true, small: [4, 7], most: 9 }),
    ),
    single(
      "sorted",
      "Out of the Tree, in Order",
      "easy",
      "Return all values in ascending order.",
      "int[]",
      vals,
      "Left, node, right.",
    ),
    single(
      "swapped",
      "Two Values Swapped",
      "hard",
      "Somebody has swapped two values, so it's no longer a search tree. Return the two values, the smaller first.",
      "int[]",
      (r) => {
        const l = vals(r),
          s = [...l].sort((a, b) => a - b);
        return s.filter((v, i) => v !== l[i]);
      },
      "In the walk, find the first value that's larger than the next, and the last that's smaller than the one before.",
      made(
        "a search tree of 2 to 200 nodes in which two values were swapped",
        (r, large) => {
          const t = toTree(bst[large ? "big" : "small"](r));
          const l = nodesOf(t);
          const a = r.pick(l),
            b = r.pick(l.filter((n) => n !== a));
          [a.val, b.val] = [b.val, a.val];
          return fromTree(t);
        },
        [[1, 2]],
      ),
    ),
    problem<[number[]]>({
      slug: "bst-from-sorted",
      title: "A Tree From a Sorted List",
      level: "easy",
      module: 3,
      tags: ["search trees", "building"],
      text: "`nums` is sorted and all numbers are different. Build a search tree: the middle number (of two middle ones, the left) is the root; the numbers before it form its left side in the same way, those after it its right side. Return the root.",
      name: "build",
      params: [["nums", "int[]", sortedList]],
      returns: "tree",
      solve: (l) => fromTree(build(l)),
      hints: [
        "The root is the middle.",
        "Left and right are the same question with shorter lists.",
        "Pass two borders in place of copying the list.",
      ],
      mistake: "Taking the other middle one when there are two.",
      aim: "O(n)",
    }),
    problem<[number[]]>({
      slug: "bst-from-order",
      title: "Insert One by One",
      level: "medium",
      module: 3,
      tags: ["search trees", "building"],
      text: "Insert the numbers of `nums` one after the other into an empty search tree, each as a new leaf. Return the height of the tree: the number of levels.",
      name: "height",
      params: [["nums", "int[]", ints(1, 60, { small: [5, 8], distinct: true, most: 60 })]],
      returns: "int",
      solve: (l) => tall(l.reduce<T | null>((r, v) => ins(r, v), null)),
      hints: [
        "Insert as you would search.",
        "Count the levels at the end, or note the depth of each new leaf.",
        "A sorted list gives the tallest tree of all.",
      ],
      mistake: "Building a balanced tree in place of what the order gives.",
      aim: "O(n × height)",
    }),
    problem<[number[]]>({
      slug: "bst-from-pre",
      title: "Rebuild a Search Tree",
      level: "medium",
      module: 3,
      tags: ["search trees", "building"],
      text: "`nums` are the values of a search tree in the order node, left side, right side. Return its root.",
      name: "rebuild",
      params: [
        [
          "nums",
          "int[]",
          made(
            "the values of a search tree of 1 to 200 nodes in that order",
            (r, large) => pre(toTree(bst[large ? "big" : "small"](r))),
            [[1], [2, 1, 3]],
          ),
        ],
      ],
      returns: "tree",
      solve: (l) => fromTree(l.reduce<T | null>((r, v) => ins(r, v), null)),
      hints: [
        "The first value is the root.",
        "All following values smaller than it form the left side.",
        "Or walk once, with a limit up to which a side may take values.",
      ],
      mistake: "Splitting at the wrong place when a side is empty.",
      aim: "O(n)",
    }),
    problem<[number]>({
      slug: "bst-how-many",
      title: "How Many Search Trees?",
      level: "medium",
      module: 3,
      tags: ["search trees", "counting"],
      text: "Return how many different search trees with the values 1 to `n` there are, as the remainder by 1,000,003.",
      name: "count",
      params: [["n", "int", whole(1, 9, 200)]],
      returns: "int",
      solve: (n) => {
        const c = [1];
        for (let i = 1; i <= n; i += 1)
          c.push(c.reduce((a, _, j) => (a + (c[j] ?? 0) * (c[i - 1 - j] ?? 0)) % 1000003, 0));
        return c[n] ?? 0;
      },
      hints: [
        "Choose the root: k values go left, n - 1 - k go right.",
        "Multiply the ways of both sides, and add over all roots.",
        "Remember the answers for smaller n.",
      ],
      mistake: "Forgetting that an empty side is one way.",
      aim: "O(n²)",
    }),
  ];
};

/* ----------------------------------------------------------------------------------- Two trees, and building */

const twoTrees = (): Problem[] => {
  const small = tree(1, 4, { small: [3, 6], least: 0, most: 200 });
  const pair = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "bool" | "tree" | "int",
    run: (a: T | null, b: T | null) => JsonValue,
    hint: string,
    both?: (r: Rng, large: boolean) => [Flat, Flat],
  ) => {
    const p = problem<[Flat, Flat]>({
      slug: `tree-pair-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["trees", "two trees"],
      text: `\`a\` and \`b\` are the roots of two binary trees. ${text}`,
      name: "solve",
      params: [
        ["a", "tree", small],
        ["b", "tree", small],
      ],
      returns,
      solve: (x, y) => run(toTree(x), toTree(y)),
      hints: [
        "Walk through both at once.",
        hint,
        "Four cases: both there, only one of them, neither.",
      ],
      mistake: "Comparing the values before testing that both nodes exist.",
      aim: "O(n + m)",
    });
    if (!both) return p;
    // Two trees that have something to do with each other: made together, handed over one by one.
    let kept: Flat = [];
    const first: Gen<Flat> = {
      say: small.say,
      small: (r) => {
        const [x, y] = both(r, false);
        kept = y;
        return x;
      },
      big: (r) => {
        const [x, y] = both(r, true);
        kept = y;
        return x;
      },
      edges: [[1], []],
    };
    const second: Gen<Flat> = {
      say: small.say,
      small: () => kept,
      big: () => kept,
      edges: [[1], [1]],
    };
    return {
      ...p,
      params: [
        ["a", "tree", first],
        ["b", "tree", second],
      ],
    } as Problem;
  };
  const related =
    (change: (t: T | null, r: Rng) => T | null) =>
    (r: Rng, large: boolean): [Flat, Flat] => {
      const f = tree(1, 5, { small: [4, 7], most: 60 })[large ? "big" : "small"](r);
      const t = change(toTree(f), r);
      if (t && r.int(0, 1)) {
        const n = r.pick(nodesOf(t));
        if (r.int(0, 1)) n.val += 1;
        else n.left = null;
      }
      return [f, fromTree(t)];
    };
  const swap = (n: T | null): T | null => (n ? node(n.val, swap(n.right), swap(n.left)) : null);
  const shuffled = (n: T | null, r: Rng): T | null =>
    n
      ? r.int(0, 1)
        ? node(n.val, shuffled(n.right, r), shuffled(n.left, r))
        : node(n.val, shuffled(n.left, r), shuffled(n.right, r))
      : null;
  const flipEq = (a: T | null, b: T | null): boolean =>
    !a || !b
      ? a === b
      : a.val === b.val &&
        ((flipEq(a.left, b.left) && flipEq(a.right, b.right)) ||
          (flipEq(a.left, b.right) && flipEq(a.right, b.left)));
  const inside = (a: T | null, b: T | null): boolean =>
    !b || (a !== null && a.val === b.val && inside(a.left, b.left) && inside(a.right, b.right));
  const add = (a: T | null, b: T | null, f: (x: number, y: number) => number): T | null =>
    a && b ? node(f(a.val, b.val), add(a.left, b.left, f), add(a.right, b.right, f)) : (a ?? b);
  const both = (a: T | null, b: T | null): T | null =>
    a && b ? node(a.val + b.val, both(a.left, b.left), both(a.right, b.right)) : null;
  const row = (n: T | null) =>
    every(n)
      .filter((x) => leaf(x.n))
      .map((x) => x.n.val)
      .join();
  const from = (p: number[], i: number[]): T | null => {
    const [v] = p;
    if (v === undefined) return null;
    const at = i.indexOf(v);
    return node(
      v,
      from(p.slice(1, at + 1), i.slice(0, at)),
      from(p.slice(at + 1), i.slice(at + 1)),
    );
  };
  const orderGen = (
    first: (n: T | null) => number[],
    second: (n: T | null) => number[],
  ): [Gen<number[]>, Gen<number[]>] => {
    let kept: number[] = [];
    const make = (r: Rng, large: boolean) => {
      const t = toTree(plain[large ? "big" : "small"](r));
      const v = r.shuffle(Array.from({ length: 300 }, (_, i) => i + 1));
      nodesOf(t).forEach((n, i) => {
        n.val = v[i] ?? 0;
      });
      kept = second(t);
      return first(t);
    };
    return [
      {
        say: "the values of a tree of 1 to 200 nodes, all different",
        small: (r) => make(r, false),
        big: (r) => make(r, true),
        edges: [[1]],
      },
      {
        say: "the same values in the other order",
        small: () => kept,
        big: () => kept,
        edges: [[1]],
      },
    ];
  };
  const build = (
    id: string,
    name: string,
    text: string,
    gens: [Gen<number[]>, Gen<number[]>],
    names: [string, string],
    run: (a: number[], b: number[]) => T | null,
    hint: string,
  ) =>
    problem<[number[], number[]]>({
      slug: `tree-build-${id}`,
      title: name,
      level: "medium",
      module: 3,
      tags: ["trees", "building"],
      text: `${text} All values are different. Return the root.`,
      name: "build",
      params: [
        [names[0], "int[]", gens[0]],
        [names[1], "int[]", gens[1]],
      ],
      returns: "tree",
      solve: (a, b) => fromTree(run(a, b)),
      hints: [
        "Which value must be the root?",
        hint,
        "The left side of the middle order tells you how many values go left. A map from value to place makes it fast.",
      ],
      mistake: "Searching the root's place anew each time, which is slow for a chain.",
      aim: "O(n)",
    });
  const maxTree = (l: number[]): T | null => {
    if (!l.length) return null;
    const i = l.indexOf(Math.max(...l));
    return node(l[i] ?? 0, maxTree(l.slice(0, i)), maxTree(l.slice(i + 1)));
  };
  return [
    pair(
      "same",
      "The Same Tree?",
      "easy",
      "Return true if they have the same shape and the same values.",
      "bool",
      same,
      "Both missing: fine. One missing: not the same.",
      related((t) => t),
    ),
    pair(
      "mirror",
      "Mirror Images?",
      "easy",
      "Return true if one is the mirror image of the other.",
      "bool",
      mir,
      "Compare left with right.",
      related((t) => swap(t)),
    ),
    pair(
      "flip",
      "The Same After Swapping?",
      "medium",
      "Return true if `a` becomes `b` when you swap the two sides at some nodes.",
      "bool",
      flipEq,
      "At each node there are two ways: as they are, or crosswise.",
      related(shuffled),
    ),
    pair(
      "leaves",
      "The Same Leaves?",
      "easy",
      "Return true if their leaves, read from left to right, have the same values.",
      "bool",
      (a, b) => row(a) === row(b),
      "Collect both rows of leaves.",
    ),
    pair(
      "subtree",
      "A Tree Inside a Tree",
      "easy",
      "Return true if some subtree of `a`, a node with **everything** below it, is the same as `b`.",
      "bool",
      (a, b) => !b || nodesOf(a).some((n) => same(n, b)),
      "For each node of a, ask whether the two are the same tree.",
      (r, large) => {
        const f = tree(1, 3, { small: [5, 8], most: 60 })[large ? "big" : "small"](r);
        const l = nodesOf(toTree(f));
        const n = r.pick(l.slice(1));
        return [f, r.int(0, 2) ? fromTree(n ?? null) : [1, 2, 2]];
      },
    ),
    pair(
      "part",
      "The Upper Part of a Subtree",
      "medium",
      "Return true if `b` can be laid onto `a` somewhere: its root on some node, and each of its nodes on a node with the same value. Below that, `a` may go on. An empty `b` always fits.",
      "bool",
      (a, b) => !b || nodesOf(a).some((n) => inside(n, b)),
      "A missing node of b fits everywhere.",
      (r, large) => {
        const f = tree(1, 3, { small: [5, 8], most: 60 })[large ? "big" : "small"](r);
        const n = r.pick(nodesOf(toTree(f)));
        const c = toTree(fromTree(n ?? null));
        if (c && r.int(0, 1)) c.left = null;
        return [f, r.int(0, 3) ? fromTree(c) : [2, 3, 3]];
      },
    ),
    pair(
      "merge",
      "Lay Two Trees Together",
      "easy",
      "Lay one onto the other. Where both have a node, the values are added; elsewhere the only node stays. Return the root.",
      "tree",
      (a, b) => fromTree(add(a, b, (x, y) => x + y)),
      "If one is missing, the other is the answer for the whole side.",
    ),
    pair(
      "merge-max",
      "The Larger of Two Trees",
      "easy",
      "Lay one onto the other. Where both have a node, the larger value stays; elsewhere the only node stays. Return the root.",
      "tree",
      (a, b) => fromTree(add(a, b, Math.max)),
      "If one is missing, the other is the answer for the whole side.",
    ),
    pair(
      "overlap",
      "Only Where Both Are",
      "easy",
      "Keep only the places at which both have a node, and add their values there. Return the root.",
      "tree",
      (a, b) => fromTree(both(a, b)),
      "If one is missing, nothing is there.",
    ),
    pair(
      "overlap-count",
      "How Much Do They Overlap?",
      "easy",
      "Lay one onto the other, root on root. Return at how many places both have a node.",
      "int",
      (a, b) => size(both(a, b)),
      "One, plus left on left, plus right on right.",
    ),
    build(
      "pre-in",
      "Build From Two Walks",
      "`before` holds the values of a tree in the order node, left, right; `middle` in the order left, node, right.",
      orderGen(pre, ino),
      ["before", "middle"],
      from,
      "The first value of `before` is the root.",
    ),
    build(
      "post-in",
      "Build From the Last Walk",
      "`after` holds the values of a tree in the order left, right, node; `middle` in the order left, node, right.",
      orderGen(post, ino),
      ["after", "middle"],
      (a, i) => {
        const f = (p: number[], m: number[]): T | null => {
          const v = p.at(-1);
          if (v === undefined) return null;
          const at = m.indexOf(v);
          return node(v, f(p.slice(0, at), m.slice(0, at)), f(p.slice(at, -1), m.slice(at + 1)));
        };
        return f(a, i);
      },
      "The last value of `after` is the root.",
    ),
    build(
      "level-in",
      "Build From the Levels",
      "`levels` holds the values of a tree level by level; `middle` in the order left, node, right.",
      orderGen((n) => levels(n).flat(), ino),
      ["levels", "middle"],
      (a, i) => {
        const f = (p: number[], m: number[]): T | null => {
          const v = p[0];
          if (v === undefined) return null;
          const at = m.indexOf(v);
          const l = m.slice(0, at);
          return node(
            v,
            f(
              p.slice(1).filter((x) => l.includes(x)),
              l,
            ),
            f(
              p.slice(1).filter((x) => !l.includes(x)),
              m.slice(at + 1),
            ),
          );
        };
        return f(a, i);
      },
      "The first value of `levels` is the root. The others go to the side on which they stand in `middle`.",
    ),
    problem<[number[]]>({
      slug: "tree-build-max",
      title: "The Largest on Top",
      level: "medium",
      module: 3,
      tags: ["trees", "building"],
      text: "All numbers of `nums` are different. Build a tree: the largest number is the root; the numbers before it form its left side in the same way, those after it its right side. Return the root.",
      name: "build",
      params: [["nums", "int[]", ints(1, 90, { small: [5, 8], distinct: true, most: 90 })]],
      returns: "tree",
      solve: (l) => fromTree(maxTree(l)),
      hints: [
        "Find the largest, split, and call yourself for both parts.",
        "That can take n² steps. A stack does it in one walk.",
        "On the stack stand nodes whose values fall; a new larger one takes the popped ones as its left side.",
      ],
      mistake: "Copying the list in every call.",
      aim: "O(n)",
    }),
  ];
};

export const TREES: Family[] = [
  family("dsa_trees", "Orders of a walk", walks),
  family("dsa_trees", "Nodes that fit a rule", fits),
  family("dsa_trees", "Level by level", byLevel),
  family("dsa_trees", "From the root to a leaf", ways),
  family("dsa_trees", "Paths across the tree", across),
  family("dsa_trees", "What kind of tree is it?", kinds),
  family("dsa_trees", "Changing a tree", changes),
  family("dsa_trees", "Two trees, and building one", twoTrees),
  family("dsa_trees", "Search trees", search),
];
