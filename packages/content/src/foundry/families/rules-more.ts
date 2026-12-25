import type { Difficulty, JsonValue } from "@witness/shared";
import {
  digits,
  family,
  harder,
  ints,
  made,
  nodesOf,
  problem,
  ruled,
  RULES,
  sum,
  title,
  toTree,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
  type Rng,
  type Rule,
  type T,
} from "../kit.js";
import { DIRS4, onlyRegions } from "./graphs.js";

/** Trees, grids, lists of nodes, numbers and texts in which one rule about a number decides. */

const cap = (text: string) => title(text).replace(/^./, (c) => c.toUpperCase());
const pick = (...ids: string[]): Rule[] => RULES.filter((rule) => ids.includes(rule.id));
const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const soft = (rule: Rule, base: Difficulty) =>
  harder(base, rule.level === "hard" ? "medium" : rule.level);
const M = 1000003;

/* ----------------------------------------------------------------------------------------- Grids by a rule */

const GRID = pick(
  "even",
  "odd",
  "three",
  "prime",
  "square",
  "palindrome",
  "ends-seven",
  "digit-sum-even",
  "power-two",
  "two-digit",
);
const field = (rule: Rule, most = 20): Gen<number[][]> => {
  const fits = span(1, 60).filter(rule.test);
  const cell = (r: Rng) => (r.next() < 0.28 ? r.pick(fits) : r.int(1, 60));
  return {
    say: `a grid of 1 to ${most} rows and columns, each cell from 1 to 60`,
    small: (r) => {
      const m = r.int(3, 4);
      return r.many(r.int(3, 4), () => r.many(m, () => cell(r)));
    },
    big: (r) => r.many(most, () => r.many(most, () => cell(r))),
    edges: [
      [[fits[0] ?? 1]],
      [
        [1, 4],
        [9, 12],
      ],
    ],
  };
};
const AXES: [string, string, (g: number[][]) => number[][]][] = [
  ["row", "Row", (g) => g],
  ["column", "Column", (g) => (g[0] ?? []).map((_, c) => g.map((r) => r[c] ?? 0))],
];
const gridRules = (): Problem[] =>
  GRID.flatMap((rule) => {
    const adj = cap(rule.adj),
      g = field(rule);
    const c = (l: number[]) => l.filter(rule.test).length;
    const rare = ["prime", "square", "power-two", "ends-seven", "palindrome"].includes(rule.id);
    const lines = AXES.flatMap(([id, name, of]) => {
      const mk = (
        ask: string,
        t: string,
        text: string,
        returns: "int" | "int[]",
        run: (l: number[][]) => JsonValue,
        hint: string,
      ) =>
        problem<[number[][]]>({
          slug: `arr-field-${rule.id}-${id}-${ask}`,
          title: t,
          level: soft(rule, "easy"),
          module: 3,
          tags: ["matrix", rule.tag],
          text,
          name: "solve",
          params: [["grid", "int[][]", g]],
          returns,
          solve: (x) => run(of(x)),
          hints: [
            rule.hint,
            id === "column"
              ? "For columns the outer loop walks over the column's index."
              : "One loop over the rows, one inside.",
            hint,
          ],
          mistake: "Assuming the grid is square.",
          aim: "O(rows × columns)",
        });
      const low = name.toLowerCase();
      return [
        mk(
          "most",
          `Which ${name} Has the Most ${adj} Numbers?`,
          `Return the index of the ${low} of \`grid\` with the most numbers that ${rule.that}; of several, the first.`,
          "int",
          (l) => {
            const k = l.map(c);
            return k.indexOf(Math.max(...k));
          },
          "Replace the best only when the new count is larger.",
        ),
        mk(
          "counts",
          `${adj} Numbers in Every ${name}`,
          `Return for every ${low} of \`grid\`, in order, how many of its numbers ${rule.that}.`,
          "int[]",
          (l) => l.map(c),
          "One counter for each line.",
        ),
        ...(rare
          ? [
              mk(
                "none",
                `${name}s Without ${adj} Numbers`,
                `Return how many ${low}s of \`grid\` hold none of the numbers that ${rule.that}.`,
                "int",
                (l) => l.filter((x) => !c(x)).length,
                "A single match is enough to rule a line out.",
              ),
            ]
          : []),
        mk(
          "sum",
          `The Best ${name} of ${adj} Numbers`,
          `In every ${low} of \`grid\`, add up the numbers that ${rule.that}. Return the largest of these sums.`,
          "int",
          (l) => Math.max(...l.map((x) => sum(x.filter(rule.test)))),
          "A line without a match has the sum 0.",
        ),
      ];
    });
    const cells = (
      id: string,
      name: string,
      level: Difficulty,
      text: string,
      run: (x: number[][]) => number,
      hint: string,
    ) =>
      problem<[number[][]]>({
        slug: `arr-field-${rule.id}-${id}`,
        title: name,
        level: soft(rule, level),
        module: 3,
        tags: ["matrix", rule.tag],
        text,
        name: "solve",
        params: [["grid", "int[][]", g]],
        returns: "int",
        solve: run,
        hints: [rule.hint, "Mark first which cells fit, then forget the numbers.", hint],
        mistake: "Reading cells outside the grid.",
        aim: "O(rows × columns)",
      });
    const near = (x: number[][], r: number, k: number, all = false) =>
      (all ? [...DIRS4, [1, 1], [1, -1], [-1, 1], [-1, -1]] : DIRS4).filter(([a = 0, b = 0]) => {
        const v = x[r + a]?.[k + b];
        return v !== undefined && rule.test(v);
      }).length;
    const tally = (x: number[][], f: (r: number, k: number, v: number) => boolean) =>
      sum(x.map((row, r) => row.filter((v, k) => f(r, k, v)).length));
    return [
      ...lines,
      cells(
        "lonely",
        `Lonely ${adj} Cells`,
        "easy",
        `Return how many cells of \`grid\` hold a number that fits and have no neighbour (up, down, left, right) that fits. The numbers that fit ${rule.that}.`,
        (x) => tally(x, (r, k, v) => rule.test(v) && !near(x, r, k)),
        "Look at up to four neighbours.",
      ),
      cells(
        "surrounded",
        `Beside Two ${adj} Cells`,
        "easy",
        `Return how many cells of \`grid\`, whatever they hold, have at least two neighbours (up, down, left, right) with numbers that ${rule.that}.`,
        (x) => tally(x, (r, k) => near(x, r, k) > 1),
        "Look at up to four neighbours.",
      ),
      cells(
        "square",
        `The Largest Square of ${adj} Numbers`,
        "medium",
        `Return the side of the largest square in \`grid\` in which all numbers ${rule.that}, or 0.`,
        (x) => {
          let b = 0;
          const d: number[][] = x.map(() => []);
          x.forEach((row, r) =>
            row.forEach((v, k) => {
              (d[r] ?? [])[k] = rule.test(v)
                ? 1 +
                  (r && k
                    ? Math.min(d[r - 1]?.[k] ?? 0, d[r]?.[k - 1] ?? 0, d[r - 1]?.[k - 1] ?? 0)
                    : 0)
                : 0;
              b = Math.max(b, d[r]?.[k] ?? 0);
            }),
          );
          return b;
        },
        "side(cell): 1 plus the smallest of the three cells left, above and diagonal.",
      ),
    ];
  });

const LAND = pick("even", "three", "prime", "square", "palindrome", "digit-sum-even", "ends-seven");
const islands = (): Problem[] =>
  LAND.flatMap((rule) => {
    const g = field(rule);
    const adj = cap(rule.adj);
    const mk = (
      id: string,
      name: string,
      level: Difficulty,
      text: string,
      run: (x: number[][]) => JsonValue,
      hint: string,
      returns: "int" | "int[]" = "int",
    ) =>
      problem<[number[][]]>({
        slug: `gra-kind-${rule.id}-${id}`,
        title: name,
        level,
        module: 1,
        tags: ["grid", "search", rule.tag],
        text: `In \`grid\`, a cell is land when its number is one of those that ${rule.that}; everything else is water. ${text}`,
        name: "solve",
        params: [["grid", "int[][]", g]],
        returns,
        solve: run,
        hints: [rule.hint, "Turn the grid into land and water first.", hint],
        mistake: "Testing the rule again and again during the search.",
        aim: "O(rows × columns)",
      });
    const R = (x: number[][]) => onlyRegions(x, rule.test);
    const from = (x: number[][]) => {
      const d = x.map((r) => r.map(() => -1));
      if (!rule.test(x[0]?.[0] ?? 0)) return d;
      (d[0] ?? [])[0] = 0;
      const q = [[0, 0]];
      for (const [r = 0, c = 0] of q)
        for (const [a = 0, b = 0] of DIRS4) {
          const v = x[r + a]?.[c + b];
          if (v !== undefined && rule.test(v) && d[r + a]?.[c + b] === -1) {
            (d[r + a] ?? [])[c + b] = (d[r]?.[c] ?? 0) + 1;
            q.push([r + a, c + b]);
          }
        }
      return d;
    };
    const ways = (x: number[][]) => {
      const w: number[][] = x.map(() => []);
      x.forEach((row, r) =>
        row.forEach((v, c) => {
          (w[r] ?? [])[c] = !rule.test(v)
            ? 0
            : !r && !c
              ? 1
              : ((w[r - 1]?.[c] ?? 0) + (w[r]?.[c - 1] ?? 0)) % M;
        }),
      );
      return w.at(-1)?.at(-1) ?? 0;
    };
    return [
      mk(
        "count",
        `Islands of ${adj} Numbers`,
        "medium",
        "An island is land joined up, down, left or right. Return how many islands there are.",
        (x) => R(x).length,
        "Start a search at every land cell that hasn't been visited.",
      ),
      mk(
        "largest",
        `The Largest Island of ${adj} Numbers`,
        "medium",
        "An island is land joined up, down, left or right. Return the number of cells of the largest one, or 0.",
        (x) => Math.max(0, ...R(x).map((l) => l.length)),
        "Let the search count its cells.",
      ),
      mk(
        "richest",
        `The Richest Island of ${adj} Numbers`,
        "medium",
        "An island is land joined up, down, left or right, and it's worth the sum of its numbers. Return the largest worth, or 0.",
        (x) => Math.max(0, ...R(x).map((l) => sum(l.map(([r = 0, c = 0]) => x[r]?.[c] ?? 0)))),
        "Let the search add up its numbers.",
      ),
      mk(
        "shore",
        `Shores of ${adj} Numbers`,
        "medium",
        "A shore is a side of a land cell that touches water or the edge of the grid. Return how many shores there are.",
        (x) =>
          sum(
            x.flatMap((row, r) =>
              row.map((v, c) =>
                rule.test(v)
                  ? DIRS4.filter(([a = 0, b = 0]) => {
                      const w = x[r + a]?.[c + b];
                      return w === undefined || !rule.test(w);
                    }).length
                  : 0,
              ),
            ),
          ),
        "Each land cell has four sides.",
      ),
      mk(
        "walk",
        `Walk Over ${adj} Numbers`,
        "medium",
        "You start at the upper left cell and step up, down, left or right, only on land. Return the fewest steps to the lower right cell, or -1, also when you'd start in the water.",
        (x) => from(x).at(-1)?.at(-1) ?? -1,
        "Breadth-first from the first cell.",
      ),
      mk(
        "reach",
        `How Far Over ${adj} Numbers?`,
        "medium",
        "You start at the upper left cell and step up, down, left or right, only on land. Return how many cells you can reach, the first one included; 0 if you'd start in the water.",
        (x) =>
          from(x)
            .flat()
            .filter((v) => v >= 0).length,
        "Count what the search marks.",
      ),
      problem<[number[][]]>({
        slug: `dp-kind-${rule.id}-ways`,
        title: `Ways Over ${adj} Numbers`,
        level: "medium",
        module: 1,
        tags: ["dynamic programming", "grid", rule.tag],
        text: `You go through \`grid\` from the upper left to the lower right cell, one cell right or down at a time, and only over cells whose numbers ${rule.that}, the first and the last included. Return in how many ways that's possible, as the remainder by 1,000,003.`,
        name: "ways",
        params: [
          [
            "grid",
            "int[][]",
            {
              ...g,
              small: (r) => {
                const f = span(1, 60).filter(rule.test);
                return r.many(r.int(3, 4), () =>
                  r.many(4, () => (r.next() < 0.85 ? r.pick(f) : r.int(1, 60))),
                );
              },
              big: (r) => {
                const f = span(1, 60).filter(rule.test);
                return r.many(20, () =>
                  r.many(20, () => (r.next() < 0.95 ? r.pick(f) : r.int(1, 60))),
                );
              },
            },
          ],
        ],
        returns: "int",
        solve: ways,
        hints: [
          rule.hint,
          "ways(cell) is the sum of the ways to the cell above and the one on the left.",
          "A cell that doesn't fit has 0 ways.",
        ],
        mistake: "Forgetting to test the first cell.",
        aim: "O(rows × columns)",
      }),
    ];
  });

/* ---------------------------------------------------------------------------------------- Trees by a rule */

const TREE = pick(
  "odd",
  "square",
  "ends-seven",
  "power-two",
  "two-digit",
  "harshad",
  "even",
  "prime",
  "three",
  "palindrome",
);
const woods = (): Problem[] =>
  TREE.flatMap((rule) => {
    const adj = cap(rule.adj);
    const fits = span(1, 60).filter(rule.test);
    const gen: Gen<(number | null)[]> = made(
      "a binary tree of 1 to 300 nodes, values from 1 to 60",
      (r, large) => {
        const n = large ? 200 : r.int(6, 9);
        const out: (number | null)[] = [1];
        let open = 2,
          made1 = 1;
        const val = () => (r.next() < 0.5 ? r.pick(fits) : r.int(1, 60));
        out[0] = val();
        while (made1 < n && open > 0) {
          open -= 1;
          if (r.next() < 0.8 || (open === 0 && made1 < n)) {
            out.push(val());
            open += 2;
            made1 += 1;
          } else out.push(null);
        }
        while (out.at(-1) === null) out.pop();
        return out;
      },
      [[fits[0] ?? 1], [2, 3, 4]],
    );
    const mk = (
      id: string,
      name: string,
      level: Difficulty,
      text: string,
      run: (r: T) => JsonValue,
      hint: string,
      returns: "int" | "int[]" = "int",
    ) =>
      problem<[(number | null)[]]>({
        slug: `tree-kind-${rule.id}-${id}`,
        title: name,
        level: soft(rule, level),
        module: 2,
        tags: ["trees", rule.tag],
        text: `\`root\` is the root of a binary tree. Call a node special when its value is one of those that ${rule.that}. ${text}`,
        name: "solve",
        params: [["root", "tree", gen]],
        returns,
        solve: (t) => run(toTree(t) as T),
        hints: [
          rule.hint,
          hint,
          "What must a node hear from its children, and what does it pass on?",
        ],
        mistake: "Forgetting that a missing child has nothing to add.",
        aim: "O(n)",
      });
    const ok = (n: T | null) => Boolean(n && rule.test(n.val));
    const down = (n: T | null): number =>
      n && ok(n) ? 1 + Math.max(down(n.left), down(n.right)) : 0;
    const most = (n: T | null): number =>
      n ? (ok(n) ? 1 : 0) + Math.max(most(n.left), most(n.right)) : 0;
    const rows = (r: T) => {
      const o: T[][] = [];
      let l = [r];
      while (l.length) {
        o.push(l);
        l = l.flatMap((n) => [n.left, n.right].filter((x): x is T => x !== null));
      }
      return o;
    };
    const groups = (n: T | null, up: boolean): number =>
      n ? (ok(n) && !up ? 1 : 0) + groups(n.left, ok(n)) + groups(n.right, ok(n)) : 0;
    return [
      mk(
        "chain",
        `Longest Chain of ${adj} Nodes`,
        "medium",
        "Go down from any node, from parent to child, over special nodes only. Return the largest number of nodes on such a way, or 0.",
        (r) => Math.max(...nodesOf(r).map(down)),
        "chain(node) is 0 if it isn't special, otherwise 1 plus the longer chain of its children.",
      ),
      mk(
        "path",
        `Longest Path of ${adj} Nodes`,
        "medium",
        "A path joins any two nodes, going up and down again. Return the largest number of nodes on a path of special nodes only, or 0.",
        (r) => Math.max(...nodesOf(r).map((n) => (ok(n) ? 1 + down(n.left) + down(n.right) : 0))),
        "At its highest node a path has a chain on each side.",
      ),
      mk(
        "way",
        `The Way With the Most ${adj} Nodes`,
        "easy",
        "Return the largest number of special nodes on a way from the root to a leaf.",
        most,
        "Take the better of both children, and count yourself if you're special.",
      ),
      mk(
        "levels",
        `${adj} Nodes on Every Level`,
        "easy",
        "Return for each level, from the root down, how many special nodes it has.",
        (r) => rows(r).map((l) => l.filter(ok).length),
        "Go level by level with a queue.",
        "int[]",
      ),
      mk(
        "groups",
        `Clusters of ${adj} Nodes`,
        "medium",
        "Special nodes that are parent and child belong to one cluster. Return how many clusters there are.",
        (r) => groups(r, false),
        "A cluster begins at a special node whose parent isn't special.",
      ),
      mk(
        "subtrees",
        `Subtrees of Only ${adj} Nodes`,
        "medium",
        "A subtree is a node with everything below it. Return how many subtrees have only special nodes.",
        (r) => nodesOf(r).filter((n) => nodesOf(n).every(ok)).length,
        "It holds for a node when it's special and holds for both children.",
      ),
    ];
  });

/* ------------------------------------------------------------------------------------- Lists of nodes by a rule */

const chains = (): Problem[] =>
  pick(
    "even",
    "odd",
    "three",
    "prime",
    "square",
    "palindrome",
    "ends-seven",
    "digit-sum-even",
    "power-two",
    "two-digit",
    "harshad",
  ).flatMap((rule) => {
    const adj = cap(rule.adj);
    const g: Gen<number[]> = {
      ...ruled(rule, 1, 60, { small: [5, 8], most: 500 }),
      edges: [[], [7]],
      say: "0 to 500 whole numbers from 1 to 60",
    };
    const mk = (
      id: string,
      name: string,
      level: Difficulty,
      text: string,
      run: (l: number[], ok: (v: number) => boolean) => JsonValue,
      hint: string,
      returns: "list" | "int" = "list",
    ) =>
      problem<[number[]]>({
        slug: `ll-kind-${rule.id}-${id}`,
        title: name,
        level: soft(rule, level),
        module: 2,
        tags: ["linked list", rule.tag],
        text: `\`head\` is the first node of a linked list. Call a node special when its value is one of those that ${rule.that}. ${text}`,
        name: "solve",
        params: [["head", "list", g]],
        returns,
        solve: (l) => run(l, rule.test),
        hints: [
          "Draw four boxes and the arrows between them. Which arrow changes?",
          rule.hint,
          hint,
        ],
        mistake: "Losing the rest of the list by changing `next` too early.",
        aim: "O(n)",
      });
    return [
      mk(
        "reverse",
        `Reverse Only the ${adj} Nodes`,
        "medium",
        "Turn round the order of the special values; all other nodes keep theirs. Return the first node.",
        (l, ok) => {
          const v = l.filter(ok);
          return l.map((x) => (ok(x) ? (v.pop() ?? 0) : x));
        },
        "Collect the special values, then walk again and hand them out from the back.",
      ),
      mk(
        "mark",
        `A Zero After Every ${adj} Node`,
        "easy",
        "Behind every special node insert a new node with the value 0. Return the first node.",
        (l, ok) => l.flatMap((v) => (ok(v) ? [v, 0] : [v])),
        "After inserting, go on behind the new node.",
      ),
      mk(
        "cut",
        `Up to the First ${adj} Node`,
        "easy",
        "Cut the list off right before its first special node. Return the first node of what's left, maybe an empty list.",
        (l, ok) => {
          const i = l.findIndex(ok);
          return i < 0 ? l : l.slice(0, i);
        },
        "The node before the cut must point to nothing.",
      ),
      mk(
        "runs",
        `Sum Up Runs of ${adj} Nodes`,
        "medium",
        "Replace every run of special neighbours by a single node with their sum. Return the first node.",
        (l, ok) => {
          const o: number[] = [];
          let open = false;
          for (const v of l) {
            if (ok(v) && open) o[o.length - 1] = (o.at(-1) ?? 0) + v;
            else o.push(v);
            open = ok(v);
          }
          return o;
        },
        "While the next node is special too, add it and jump over it.",
      ),
      mk(
        "longest",
        `Longest Run of ${adj} Nodes`,
        "easy",
        "Return the length of the longest run of special neighbours.",
        (l, ok) => {
          let b = 0,
            r = 0;
          for (const v of l) b = Math.max(b, (r = ok(v) ? r + 1 : 0));
          return b;
        },
        "Count up while it fits, back to 0 when it doesn't.",
        "int",
      ),
      mk(
        "alternate",
        `${adj} Nodes and Others by Turns`,
        "medium",
        "Take the special nodes and the others by turns, beginning with a special one, each kind in its old order. When one kind has run out, the rest of the other follows. Return the first node.",
        (l, ok) => {
          const a = l.filter(ok),
            b = l.filter((v) => !ok(v));
          return span(0, Math.max(a.length, b.length) - 1).flatMap((i) => [
            ...a.slice(i, i + 1),
            ...b.slice(i, i + 1),
          ]);
        },
        "Split into two chains first, then merge them by turns.",
      ),
    ];
  });

/* -------------------------------------------------------------------------------- Numbers that lead to a rule */

const journeys = (): Problem[] => {
  const steps: [string, string, string, (v: number) => number][] = [
    [
      "digit-sum",
      "Add the Digit Sum",
      "add the sum of its digits to it",
      (v) => v + sum(digits(v)),
    ],
    [
      "mirror",
      "Add the Mirror",
      "add its digits read backwards to it",
      (v) => v + Number([...String(v)].reverse().join("")),
    ],
    ["double", "Double Plus One", "double it and add 1", (v) => 2 * v + 1],
    [
      "largest",
      "Add the Largest Digit",
      "add its largest digit to it",
      (v) => v + Math.max(...digits(v)),
    ],
  ];
  const ends = pick("prime", "square", "palindrome", "ends-seven", "harshad", "digit-sum-even");
  const go = steps.flatMap(([id, name, text, f]) =>
    ends.map((rule) =>
      problem<[number]>({
        slug: `bas-until-${id}-${rule.id}`,
        title: `${name} Until It's ${cap(rule.adj)}`,
        level: "medium",
        module: 2,
        tags: ["loops", rule.tag],
        text: `Take \`n\` and ${text}, again and again. Return how many steps it takes until you get one of the numbers that ${rule.that}. \`n\` itself doesn't count, so the answer is at least 1. If it takes more than 20 steps, return -1.`,
        name: "steps",
        params: [["n", "int", whole(1, 200, 9999)]],
        returns: "int",
        solve: (n) => {
          let v = n;
          for (let k = 1; k <= 20; k += 1) {
            v = f(v);
            if (rule.test(v)) return k;
          }
          return -1;
        },
        hints: [
          "One function for a step, another for the rule.",
          rule.hint,
          "Count the steps, and stop at 20.",
        ],
        mistake: "Testing n before the first step.",
        aim: "at most 20 steps",
      }),
    ),
  );
  const both = pick(
    "even",
    "odd",
    "three",
    "prime",
    "square",
    "palindrome",
    "semi",
    "digit-sum-even",
    "harshad",
    "ends-seven",
  ).flatMap((rule) => {
    const adj = cap(rule.adj);
    const mk = (
      id: string,
      name: string,
      text: string,
      run: (p: [number, number][]) => number,
      hint: string,
    ) =>
      problem<[number]>({
        slug: `bas-split-${rule.id}-${id}`,
        title: name,
        level: soft(rule, "medium"),
        module: 3,
        tags: ["loops", rule.tag],
        text: `Write \`n\` as a + b with whole numbers 1 ≤ a ≤ b that both ${rule.that}. ${text}`,
        name: "solve",
        params: [["n", "int", whole(2, 120, 2000)]],
        returns: "int",
        solve: (n) =>
          run(
            span(1, Math.floor(n / 2))
              .filter((a) => rule.test(a) && rule.test(n - a))
              .map((a) => [a, n - a]),
          ),
        hints: [rule.hint, "a goes up to n / 2; then b is fixed.", hint],
        mistake: "Counting a + b and b + a twice.",
        aim: "O(n)",
      });
    const list = [
      mk(
        "ways",
        `Two ${adj} Numbers That Make N`,
        "Return in how many ways that's possible.",
        (p) => p.length,
        "Count the pairs.",
      ),
      mk(
        "smallest",
        `The Smallest ${adj} Part of N`,
        "Return the smallest possible a, or -1 if it can't be done.",
        (p) => p[0]?.[0] ?? -1,
        "The first a that works is the smallest.",
      ),
      mk(
        "product",
        `The Best Product of Two ${adj} Parts`,
        "Return the largest product a × b, or -1 if it can't be done.",
        (p) => Math.max(-1, ...p.map(([a, b]) => a * b)),
        "The closer a and b are, the larger the product: begin in the middle.",
      ),
    ];
    // For these the smallest part is the same for every n that works.
    return ["even", "odd", "three", "ends-seven"].includes(rule.id)
      ? list.filter((p) => !p.slug.endsWith("-smallest"))
      : list;
  });
  return [...go, ...both];
};

/* ------------------------------------------------------------------------------------------- Choices by a rule */

const chosen = (): Problem[] => {
  const g = ints(1, 12, { small: [3, 5], distinct: true, sorted: true, most: 10 });
  const all = (l: number[]) =>
    l.reduce<number[][]>((o, v) => [...o, ...o.map((s) => [...s, v])], [[]]).slice(1);
  const subs = pick(
    "prime",
    "square",
    "palindrome",
    "three",
    "power-two",
    "ends-seven",
    "digit-sum-even",
  ).flatMap((rule) => {
    const adj = cap(rule.adj);
    const mk = (
      id: string,
      name: string,
      text: string,
      returns: "int" | "int[][]",
      run: (s: number[][]) => JsonValue,
      hint: string,
    ) =>
      problem<[number[]]>({
        slug: `rec-kind-${rule.id}-${id}`,
        title: name,
        level: "medium",
        module: 2,
        tags: ["backtracking", rule.tag],
        text: `\`nums\` holds different numbers in ascending order. Choose one or more of them so that their **sum** is one of the numbers that ${rule.that}. ${text}`,
        name: "solve",
        params: [["nums", "int[]", g]],
        returns,
        ...(returns === "int[][]" ? { any: "sets" as const } : {}),
        solve: (l) => run(all(l).filter((s) => rule.test(sum(s)))),
        hints: ["For each number: in or out. Pass the sum on.", rule.hint, hint],
        mistake: "Counting the empty choice.",
        aim: "O(2ⁿ)",
      });
    return [
      mk(
        "count",
        `Choices With a ${adj} Sum`,
        "Return how many choices there are.",
        "int",
        (s) => s.length,
        "Test the sum when every number has been decided.",
      ),
      mk(
        "list",
        `Show the Choices With a ${adj} Sum`,
        "Return all of them, in any order.",
        "int[][]",
        (s) => s,
        "Write down a copy of the choice.",
      ),
      mk(
        "largest",
        `The Largest ${adj} Sum`,
        "Return the largest such sum, or -1.",
        "int",
        (s) => Math.max(-1, ...s.map(sum)),
        "Compare whenever a sum fits.",
      ),
    ];
  });
  const num = word("0123456789", { small: [3, 5], most: 9, say: "digits" });
  const cut = (s: string): string[][] =>
    s ? span(1, s.length).flatMap((k) => cut(s.slice(k)).map((t) => [s.slice(0, k), ...t])) : [[]];
  const cuts = pick("even", "odd", "prime", "square", "digit-sum-even", "harshad", "three").flatMap(
    (rule) => {
      const adj = cap(rule.adj);
      const ways = (s: string) =>
        cut(s).filter((p) => p.every((w) => (w === "0" || w[0] !== "0") && rule.test(Number(w))));
      const mk = (
        id: string,
        name: string,
        text: string,
        returns: "int" | "bool",
        run: (p: string[][]) => JsonValue,
        hint: string,
      ) =>
        problem<[string]>({
          slug: `rec-digits-${rule.id}-${id}`,
          title: name,
          level: "medium",
          module: 3,
          tags: ["backtracking", rule.tag],
          text: `Cut the digits \`s\` into one or more numbers that all ${rule.that}. No number begins with 0, unless it's \`0\` itself. ${text}`,
          name: "solve",
          params: [["s", "string", num]],
          returns,
          solve: (s) => run(ways(s)),
          hints: ["Choose the first number, then cut the rest in the same way.", rule.hint, hint],
          mistake: "Allowing `07` as a number.",
          aim: "O(2ⁿ), or O(n²) with remembered answers",
        });
      return [
        mk(
          "ways",
          `Cut Into ${adj} Numbers: Ways`,
          "Return in how many ways that's possible.",
          "int",
          (p) => p.length,
          "Add up what every first number gives.",
        ),
        mk(
          "can",
          `Cut Into ${adj} Numbers: Possible?`,
          "Return true if it's possible.",
          "bool",
          (p) => p.length > 0,
          "Stop at the first way that works.",
        ),
        mk(
          "largest",
          `Cut Into ${adj} Numbers: The Largest Piece`,
          "Return the largest number that stands in any such cut, or -1 if there is none.",
          "int",
          (p) => Math.max(-1, ...p.flat().map(Number)),
          "Compare the numbers of every way that works.",
        ),
      ];
    },
  );
  return [...subs, ...cuts];
};

/* --------------------------------------------------------------------------------------- Rows and stairs by rule */

const rowsBy = (): Problem[] => {
  const R = pick(
    "prime",
    "square",
    "palindrome",
    "power-two",
    "ends-seven",
    "digit-sum-even",
    "three",
    "harshad",
  );
  const g = ints(1, 30, { small: [6, 9], most: 300 });
  const links = R.flatMap((rule) => {
    const adj = cap(rule.adj);
    const best = (l: number[], worth: (v: number) => number) => {
      const d: number[] = [];
      l.forEach((v, i) =>
        d.push(
          worth(v) +
            Math.max(0, ...l.slice(0, i).map((w, j) => (rule.test(w + v) ? (d[j] ?? 0) : 0))),
        ),
      );
      return Math.max(...d);
    };
    const mk = (
      id: string,
      name: string,
      text: string,
      run: (l: number[]) => number,
      hint: string,
    ) =>
      problem<[number[]]>({
        slug: `dp-link-${rule.id}-${id}`,
        title: name,
        level: "medium",
        module: 2,
        tags: ["dynamic programming", "subsequences", rule.tag],
        text: `Choose numbers of \`nums\` without changing their order; they needn't stand side by side. In the row you get, every two neighbours have a sum that's one of the numbers that ${rule.that}. A single number is always a row. ${text}`,
        name: "solve",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: run,
        hints: ["Think of the last number of the row.", hint, rule.hint],
        mistake: "Comparing with the neighbour in the list, not with the number chosen before.",
        aim: "O(n²)",
      });
    return [
      mk(
        "length",
        `Neighbours With ${adj} Sums: Longest Row`,
        "Return the largest number of numbers in such a row.",
        (l) => best(l, () => 1),
        "longest[i]: the longest row that ends with number i.",
      ),
      mk(
        "sum",
        `Neighbours With ${adj} Sums: Richest Row`,
        "Return the largest sum of such a row.",
        (l) => best(l, (v) => v),
        "richest[i]: the largest sum of a row that ends with number i.",
      ),
      mk(
        "count",
        `Neighbours With ${adj} Sums: How Many Rows?`,
        "Return how many such rows there are, as the remainder by 1,000,003. Single numbers count; rows at different places are different.",
        (l) => {
          const d: number[] = [];
          l.forEach((v, i) =>
            d.push(
              (1 + sum(l.slice(0, i).map((w, j) => (rule.test(w + v) ? (d[j] ?? 0) : 0)))) % M,
            ),
          );
          return sum(d) % M;
        },
        "count[i]: how many rows end with number i.",
      ),
    ];
  });
  const stairs = (
    [
      [1, 2],
      [1, 2, 3],
      [1, 3],
    ] as const
  ).flatMap((s) =>
    pick(
      ...(s.length > 2
        ? ["prime", "square", "palindrome", "three", "ends-seven", "power-two"]
        : ["square", "three", "ends-seven"]),
    ).map((rule) => {
      const bad = (v: number) => rule.test(v);
      return problem<[number]>({
        slug: `dp-skip-${s.join("-")}-${rule.id}`,
        title: `Stairs of ${s.slice(0, -1).join(", ")} or ${s.at(-1)}, Never on ${cap(rule.adj)} Ones`,
        level: "medium",
        module: 1,
        tags: ["dynamic programming", "steps", rule.tag],
        text: `The stairs are numbered from 1. You go up ${s.slice(0, -1).join(", ")} or ${s.at(-1)} at a time and must never step on a stair whose number is one of those that ${rule.that}, except the last one, \`n\`. Return in how many ways you can get from the ground to stair \`n\`, as the remainder by 1,000,003.`,
        name: "ways",
        params: [["n", "int", whole(1, 30, 900)]],
        returns: "int",
        solve: (n) => {
          const d = [1];
          for (let i = 1; i <= n; i += 1)
            d.push(i < n && bad(i) ? 0 : sum(s.map((k) => d[i - k] ?? 0)) % M);
          return d[n] ?? 0;
        },
        hints: ["What was the last step?", "A forbidden stair has 0 ways.", rule.hint],
        mistake: "Forbidding stair n itself.",
        aim: "O(n)",
      });
    }),
  );
  return [...links, ...stairs];
};

/* --------------------------------------------------------------------------------------------- Steps by a rule */

const reaching = (): Problem[] =>
  pick(
    "three",
    "prime",
    "square",
    "palindrome",
    "ends-seven",
    "power-two",
    "harshad",
    "same-digits",
  ).flatMap((rule) => {
    const adj = cap(rule.adj);
    const gap = (v: number, both: boolean) => {
      for (let d = 0; ; d += 1)
        if (rule.test(v + d) || (both && v - d > 0 && rule.test(v - d))) return d;
    };
    const g = ints(1, 60, { small: [4, 7], most: 300 });
    return [
      problem<[number[]]>({
        slug: `gre-reach-${rule.id}-up`,
        title: `Raise Until All Are ${adj}`,
        level: "medium",
        module: 1,
        tags: ["greedy", rule.tag],
        text: `In one step you may add 1 to one number of \`nums\`. Return the fewest steps after which all numbers ${rule.that}.`,
        name: "fewest_steps",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: (l) => sum(l.map((v) => gap(v, false))),
        hints: [
          "Each number is a question of its own.",
          rule.hint,
          "Count up from each number to the next one that fits.",
        ],
        mistake: "Counting a step for numbers that already fit.",
        aim: "O(n × gap)",
      }),
      problem<[number[]]>({
        slug: `gre-reach-${rule.id}-near`,
        title: `Up or Down Until All Are ${adj}`,
        level: "medium",
        module: 1,
        tags: ["greedy", rule.tag],
        text: `In one step you may add 1 to one number of \`nums\` or take 1 away; no number may fall below 1. Return the fewest steps after which all numbers ${rule.that}.`,
        name: "fewest_steps",
        params: [["nums", "int[]", g]],
        returns: "int",
        solve: (l) => sum(l.map((v) => gap(v, true))),
        hints: [
          "Each number is a question of its own.",
          rule.hint,
          "Look 0, 1, 2, … steps away in both directions.",
        ],
        mistake: "Looking in one direction only.",
        aim: "O(n × gap)",
      }),
      problem<[number[], number]>({
        slug: `gre-reach-${rule.id}-many`,
        title: `As Many ${adj} Numbers as Possible`,
        level: "medium",
        module: 1,
        tags: ["greedy", "sorting", rule.tag],
        text: `You have \`k\` steps. In one step you may add 1 to one number of \`nums\` or take 1 away; no number may fall below 1. Return the largest number of numbers that can be among those that ${rule.that}.`,
        name: "most",
        params: [
          ["nums", "int[]", g],
          ["k", "int", whole(1, 9, 300)],
        ],
        returns: "int",
        solve: (l, k) => {
          let left = k,
            n = 0;
          for (const d of l.map((v) => gap(v, true)).sort((a, b) => a - b)) {
            if (d > left) break;
            left -= d;
            n += 1;
          }
          return n;
        },
        hints: ["What does each number cost?", "The cheapest first.", rule.hint],
        mistake: "Spending steps on a number that's far away.",
        aim: "O(n log n)",
      }),
    ];
  });

/* -------------------------------------------------------------------------------------------- Heaps by a rule */

const streams = (): Problem[] =>
  pick("even", "three", "prime", "square", "palindrome", "digit-sum-even", "two-digit").flatMap(
    (rule) => {
      const adj = cap(rule.adj);
      const g = ruled(rule, 1, 60, { small: [6, 9], most: 400 });
      const mk = (
        id: string,
        name: string,
        text: string,
        run: (l: number[], k: number) => number,
        hint: string,
      ) =>
        problem<[number[], number]>({
          slug: `heap-kind-${rule.id}-${id}`,
          title: name,
          level: "medium",
          module: 3,
          tags: ["heap", "streams", rule.tag],
          text: `The numbers of \`nums\` arrive one after the other. Only those count that ${rule.that}. After each arrival, note ${text} Return your notes.`,
          name: "notes",
          params: [
            ["nums", "int[]", g],
            ["k", "int", whole(1, 3, 60)],
          ],
          returns: "int[]",
          solve: (l, k) =>
            l.map((_, i) =>
              run(
                l
                  .slice(0, i + 1)
                  .filter(rule.test)
                  .sort((a, b) => a - b),
                k,
              ),
            ),
          hints: [rule.hint, hint, "A number that doesn't count repeats the last note."],
          mistake: "Writing no note for numbers that don't count.",
          aim: "O(n log k)",
        });
      return [
        mk(
          "kth-large",
          `The K-th Largest ${adj} Number So Far`,
          "the `k`-th largest of those that count, copies included, or -1 while there are fewer.",
          (s, k) => s.at(-k) ?? -1,
          "A heap of the k largest, the smallest of them on top.",
        ),
        mk(
          "kth-small",
          `The K-th Smallest ${adj} Number So Far`,
          "the `k`-th smallest of those that count, copies included, or -1 while there are fewer.",
          (s, k) => s[k - 1] ?? -1,
          "A heap of the k smallest, the largest of them on top.",
        ),
        mk(
          "sum-large",
          `The K Largest ${adj} Numbers Together`,
          "the sum of the `k` largest of those that count (of all, while there are fewer).",
          (s, k) => sum(s.slice(-k)),
          "Keep the heap's sum as numbers come and go.",
        ),
      ];
    },
  );

export const RULED_MORE: Record<
  "arrays" | "graphs" | "trees" | "lists" | "basics" | "recursion" | "dp" | "greedy" | "heaps",
  Family[]
> = {
  arrays: [family("dsa_arrays", "Grids by a rule", gridRules)],
  graphs: [
    family("dsa_graphs", "Land by a rule", () =>
      islands().filter((p) => p.slug.startsWith("gra-")),
    ),
  ],
  dp: [
    family("dsa_dp", "Ways by a rule", () => islands().filter((p) => p.slug.startsWith("dp-"))),
    family("dsa_dp", "Rows and stairs by a rule", rowsBy),
  ],
  trees: [family("dsa_trees", "Special nodes", woods)],
  lists: [family("dsa_lists", "Special nodes", chains)],
  basics: [family("dsa_basics", "Numbers that lead to a rule", journeys)],
  recursion: [family("dsa_recursion", "Choices by a rule", chosen)],
  greedy: [family("dsa_greedy", "Steps to a rule", reaching)],
  heaps: [family("dsa_heaps", "Only some of them count", streams)],
};
