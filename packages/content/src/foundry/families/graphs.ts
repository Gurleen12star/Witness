import type { Difficulty, JsonValue } from "@witness/shared";
import {
  family,
  grid,
  isPrime,
  made,
  problem,
  RULES,
  sum,
  title,
  whole,
  type Family,
  type Gen,
  type Problem,
  type Rng,
} from "../kit.js";

const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const up = (a: number, b: number) => a - b;
const FOUR = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;
const EIGHT = [...FOUR, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** One cell up, down, left or right. */
export const DIRS4: readonly (readonly number[])[] = FOUR;
type Dirs = readonly (readonly [number, number])[];

/* --------------------------------------------------------------------------------------- Regions of a grid */

type Region = { cells: [number, number][]; vals: number[] };
const regions = (
  g: number[][],
  dirs: Dirs,
  joins: (a: number, b: number) => boolean,
  part: (v: number) => boolean,
): Region[] => {
  const seen = g.map((r) => r.map(() => false));
  const out: Region[] = [];
  g.forEach((row, r) =>
    row.forEach((v, c) => {
      if (seen[r]?.[c] || !part(v)) return;
      const cells: [number, number][] = [],
        q: [number, number][] = [[r, c]];
      (seen[r] ?? [])[c] = true;
      for (let p = q.pop(); p; p = q.pop()) {
        cells.push(p);
        for (const [a, b] of dirs) {
          const x = p[0] + a,
            y = p[1] + b,
            w = g[x]?.[y];
          if (w !== undefined && !seen[x]?.[y] && part(w) && joins(g[p[0]]?.[p[1]] ?? 0, w)) {
            (seen[x] ?? [])[y] = true;
            q.push([x, y]);
          }
        }
      }
      out.push({ cells, vals: cells.map(([x, y]) => g[x]?.[y] ?? 0) });
    }),
  );
  return out;
};
/** The cells of every region of a grid whose numbers pass a test, joined up, down, left or right. */
export const onlyRegions = (g: number[][], ok: (v: number) => boolean): number[][][] =>
  regions(g, FOUR, () => true, ok).map((r) => r.cells);
const onEdge = (g: number[][], [r, c]: [number, number]) =>
  !r || !c || r === g.length - 1 || c === (g[0]?.length ?? 0) - 1;
const WORLDS: {
  id: string;
  name: string;
  text: string;
  gen: Gen<number[][]>;
  dirs: Dirs;
  joins: (a: number, b: number) => boolean;
  part: (v: number) => boolean;
  hint: string;
}[] = [
  {
    id: "land",
    name: "Island",
    text: "In `grid`, 1 is land and 0 is water. An island is land joined up, down, left or right.",
    gen: grid(0, 1, { small: [4, 5], chance: 0.45 }),
    dirs: FOUR,
    joins: () => true,
    part: (v) => v === 1,
    hint: "Start a search at every land cell that hasn't been visited.",
  },
  {
    id: "land-8",
    name: "Island With Corners",
    text: "In `grid`, 1 is land and 0 is water. An island is land joined in any of the eight directions, corners too.",
    gen: grid(0, 1, { small: [4, 5], chance: 0.35 }),
    dirs: EIGHT,
    joins: () => true,
    part: (v) => v === 1,
    hint: "The same search with eight neighbours.",
  },
  {
    id: "colour",
    name: "Patch of Colour",
    text: "Each number in `grid` is a colour. A patch is made of cells of one colour joined up, down, left or right.",
    gen: grid(1, 3, { small: [3, 4] }),
    dirs: FOUR,
    joins: (a, b) => a === b,
    part: () => true,
    hint: "Go on only to neighbours with the same number.",
  },
  {
    id: "hollow",
    name: "Lake",
    text: "In `grid`, 1 is land and 0 is water. A lake is water joined up, down, left or right.",
    gen: grid(0, 1, { small: [4, 5], chance: 0.55 }),
    dirs: FOUR,
    joins: () => true,
    part: (v) => v === 0,
    hint: "Start a search at every water cell that hasn't been visited.",
  },
  {
    id: "parity",
    name: "Odd or Even Patch",
    text: "Each number in `grid` is odd or even. A patch is made of cells that are all odd or all even, joined up, down, left or right.",
    gen: grid(1, 9, { small: [3, 4] }),
    dirs: FOUR,
    joins: (a, b) => (a + b) % 2 === 0,
    part: () => true,
    hint: "Go on only to neighbours of the same kind.",
  },
  {
    id: "hill",
    name: "Gentle Area",
    text: "Each number in `grid` is a height. Neighbouring cells (up, down, left, right) belong to the same area when their heights differ by at most 1.",
    gen: grid(0, 6, { small: [3, 4] }),
    dirs: FOUR,
    joins: (a, b) => Math.abs(a - b) <= 1,
    part: () => true,
    hint: "Go on only to neighbours whose height is close enough.",
  },
];
const REGION_ASKS: {
  id: string;
  name: (n: string) => string;
  text: (n: string) => string;
  run: (l: Region[], g: number[][]) => JsonValue;
  returns: "int" | "int[]";
  hint: string;
  level: Difficulty;
}[] = [
  {
    id: "count",
    name: (n) => `Count Every ${n}`,
    text: (n) => `Return how many ${n} there are.`,
    run: (l) => l.length,
    returns: "int",
    hint: "Count how often you had to start a new search.",
    level: "easy",
  },
  {
    id: "largest",
    name: (n) => `The Largest ${n}`,
    text: (n) => `Return the number of cells of the largest ${n}, or 0.`,
    run: (l) => Math.max(0, ...l.map((x) => x.cells.length)),
    returns: "int",
    hint: "Let the search give back how many cells it found.",
    level: "medium",
  },
  {
    id: "smallest",
    name: (n) => `The Smallest ${n}`,
    text: (n) => `Return the number of cells of the smallest ${n}, or 0 if there is none.`,
    run: (l) => (l.length ? Math.min(...l.map((x) => x.cells.length)) : 0),
    returns: "int",
    hint: "Let the search give back how many cells it found.",
    level: "medium",
  },
  {
    id: "sizes",
    name: (n) => `Sizes of Every ${n}`,
    text: (n) => `Return the number of cells of every ${n}, in ascending order.`,
    run: (l) => l.map((x) => x.cells.length).sort(up),
    returns: "int[]",
    hint: "Collect one number for each search.",
    level: "medium",
  },
  {
    id: "edge",
    name: (n) => `Border Lines of Every ${n}`,
    text: (n) =>
      `The border of a cell is each of its four sides that doesn't touch a cell of the same ${n}. Return the total length of all borders.`,
    run: (l) =>
      sum(
        l.map((x) => {
          const k = new Set(x.cells.map((c) => c.join()));
          return sum(
            x.cells.map(([r, c]) => FOUR.filter(([a, b]) => !k.has(`${r + a},${c + b}`)).length),
          );
        }),
      ),
    returns: "int",
    hint: "Look at the four sides of each cell. No search is needed if you can tell two regions apart.",
    level: "medium",
  },
  {
    id: "inside",
    name: (n) => `${n} Away From the Edge`,
    text: (n) => `Return how many ${n} have no cell on the edge of the grid.`,
    run: (l, g) => l.filter((x) => !x.cells.some((c) => onEdge(g, c))).length,
    returns: "int",
    hint: "Search from the edge first and mark what you reach.",
    level: "medium",
  },
  {
    id: "single",
    name: (n) => `${n} of a Single Cell`,
    text: (n) => `Return how many ${n} have exactly one cell.`,
    run: (l) => l.filter((x) => x.cells.length === 1).length,
    returns: "int",
    hint: "A cell without a neighbour that belongs to it.",
    level: "easy",
  },
  {
    id: "wide",
    name: (n) => `The Widest ${n}`,
    text: (n) =>
      `Return the largest number of columns, from its leftmost to its rightmost cell, that one ${n} spans, or 0.`,
    run: (l) =>
      Math.max(
        0,
        ...l.map((x) => {
          const c = x.cells.map((p) => p[1]);
          return Math.max(...c) - Math.min(...c) + 1;
        }),
      ),
    returns: "int",
    hint: "Keep the smallest and the largest column of a search.",
    level: "medium",
  },
  {
    id: "shape",
    name: (n) => `Different Shapes: ${n}`,
    text: (n) =>
      `Two ${n} have the same shape when one can be moved onto the other without turning. Return how many different shapes there are.`,
    run: (l) =>
      new Set(
        l.map((x) => {
          const r = Math.min(...x.cells.map((p) => p[0])),
            c = Math.min(...x.cells.map((p) => p[1]));
          return x.cells
            .map(([a, b]) => `${a - r},${b - c}`)
            .sort()
            .join(" ");
        }),
      ).size,
    returns: "int",
    hint: "Write each cell as its distance from the region's upper left corner, sort, and use that as a key.",
    level: "hard",
  },
];
const inGrids = (): Problem[] =>
  WORLDS.flatMap((world) =>
    REGION_ASKS.map((ask) => {
      const n =
        world.id === "colour" || world.id === "parity"
          ? "patches"
          : world.id === "hollow"
            ? "lakes"
            : world.id === "hill"
              ? "areas"
              : "islands";
      const one = n === "patches" ? "patch" : n.slice(0, -1);
      const many = ["count", "inside", "single", "shape"].includes(ask.id);
      return problem<[number[][]]>({
        slug: `gra-${world.id}-${ask.id}`,
        title: ask.name(world.name),
        level: ask.level,
        module: 1,
        tags: ["grid", "search"],
        text: `${world.text} ${ask.text(many ? n : one)}`,
        name: "solve",
        params: [["grid", "int[][]", world.gen]],
        returns: ask.returns,
        solve: (g) => ask.run(regions(g, world.dirs, world.joins, world.part), g),
        hints: [
          "A search from one cell finds everything that belongs to it.",
          world.hint,
          ask.hint,
        ],
        mistake:
          "Forgetting to mark a cell when you put it into the queue, so that it gets in twice.",
        aim: "O(rows × columns)",
      });
    }),
  );

const regionMore = (): Problem[] => {
  const land = grid(0, 1, { small: [4, 5], chance: 0.5 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (g: number[][]) => JsonValue,
    hint: string,
    returns: "int" | "int[][]" | "int[]" = "int",
    gen: Gen<number[][]> = land,
  ) =>
    problem<[number[][]]>({
      slug: `gra-map-${id}`,
      title: name,
      level,
      module: 1,
      tags: ["grid", "search"],
      text,
      name: "solve",
      params: [["grid", "int[][]", gen]],
      returns,
      solve: run,
      hints: [
        "From where should the search start: from every cell, or from the edge?",
        hint,
        "Mark cells as you go.",
      ],
      mistake: "Changing the grid while other searches still need the old values.",
      aim: "O(rows × columns)",
    });
  const isl = (g: number[][]) =>
    regions(
      g,
      FOUR,
      () => true,
      (v) => v === 1,
    );
  const paint = (g: number[][], cells: [number, number][], v: number) => {
    const o = g.map((r) => [...r]);
    cells.forEach(([r, c]) => {
      (o[r] ?? [])[c] = v;
    });
    return o;
  };
  const wet = (g: number[][], from: (r: number, c: number) => boolean) => {
    const R = g.length,
      C = g[0]?.length ?? 0;
    const ok = g.map((r, i) => r.map((_, j) => from(i, j)));
    const q = g.flatMap((r, i) => r.flatMap((_, j) => (from(i, j) ? [[i, j]] : [])));
    for (let p = q.pop(); p; p = q.pop())
      for (const [a, b] of FOUR) {
        const x = (p[0] ?? 0) + a,
          y = (p[1] ?? 0) + b;
        if (
          x >= 0 &&
          y >= 0 &&
          x < R &&
          y < C &&
          !ok[x]?.[y] &&
          (g[x]?.[y] ?? 0) >= (g[p[0] ?? 0]?.[p[1] ?? 0] ?? 0)
        ) {
          (ok[x] ?? [])[y] = true;
          q.push([x, y]);
        }
      }
    return ok;
  };
  return [
    one(
      "fill",
      "The Paint Bucket",
      "easy",
      "Each number of `grid` is a colour. Pour colour 9 onto the upper left cell: it and everything of its colour joined to it up, down, left or right becomes 9. Return the new grid.",
      (g) =>
        paint(
          g,
          regions(
            g,
            FOUR,
            (a, b) => a === b,
            () => true,
          )[0]?.cells ?? [],
          9,
        ),
      "One search from one cell.",
      "int[][]",
      grid(1, 3, { small: [3, 4] }),
    ),
    one(
      "closed",
      "Fill the Lakes",
      "medium",
      "0 is water, 1 is land. Water joined up, down, left or right that doesn't reach the edge of the grid is a lake. Turn all lakes into land and return the new grid.",
      (g) =>
        paint(
          g,
          regions(
            g,
            FOUR,
            () => true,
            (v) => v === 0,
          )
            .filter((x) => !x.cells.some((c) => onEdge(g, c)))
            .flatMap((x) => x.cells),
          1,
        ),
      "Find the water that reaches the edge. The rest is a lake.",
      "int[][]",
      grid(0, 1, { small: [4, 5], chance: 0.65 }),
    ),
    one(
      "lakes",
      "Count the Lake Cells",
      "medium",
      "0 is water, 1 is land. Water joined up, down, left or right that doesn't reach the edge of the grid is a lake. Return how many cells all lakes have together.",
      (g) =>
        sum(
          regions(
            g,
            FOUR,
            () => true,
            (v) => v === 0,
          )
            .filter((x) => !x.cells.some((c) => onEdge(g, c)))
            .map((x) => x.cells.length),
        ),
      "Find the water that reaches the edge. The rest is a lake.",
      "int",
      grid(0, 1, { small: [4, 5], chance: 0.65 }),
    ),
    one(
      "enclave",
      "No Way to the Sea",
      "medium",
      "1 is land, 0 is water. From land you go up, down, left or right to other land. Return from how many land cells you can never reach the edge of the grid.",
      (g) =>
        sum(
          isl(g)
            .filter((x) => !x.cells.some((c) => onEdge(g, c)))
            .map((x) => x.cells.length),
        ),
      "Search from the land on the edge.",
    ),
    one(
      "bridge",
      "One More Cell of Land",
      "hard",
      "1 is land, 0 is water. You may turn one water cell into land. Return the number of cells of the largest island you can get.",
      (g) => {
        const l = isl(g);
        let b = Math.max(0, ...l.map((x) => x.cells.length));
        g.forEach((r, i) =>
          r.forEach((v, j) => {
            if (!v)
              b = Math.max(
                b,
                1 +
                  sum(
                    l
                      .filter((x) =>
                        x.cells.some(([a, c]) => Math.abs(a - i) + Math.abs(c - j) === 1),
                      )
                      .map((x) => x.cells.length),
                  ),
              );
          }),
        );
        return b;
      },
      "Number the islands and note their sizes. For each water cell, add up the **different** islands around it.",
    ),
    one(
      "two",
      "The Shortest Bridge",
      "medium",
      "1 is land, 0 is water. Return the fewest water cells you must turn into land so that two different islands become one, or -1 if there are fewer than two islands.",
      (g) => {
        const l = isl(g);
        let b = Infinity;
        l.forEach((x, i) =>
          l.slice(i + 1).forEach((y) =>
            x.cells.forEach(([a, c]) =>
              y.cells.forEach(([d, e]) => {
                b = Math.min(b, Math.abs(a - d) + Math.abs(c - e) - 1);
              }),
            ),
          ),
        );
        return b === Infinity ? -1 : b;
      },
      "Let all islands grow at once, step by step. Where do two meet first?",
      "int",
      grid(0, 1, { small: [4, 5], chance: 0.3 }),
    ),
    one(
      "both-seas",
      "Rain to Both Seas",
      "medium",
      "Each number is a height. The upper and the left edge touch one sea, the lower and the right edge another. Rain runs up, down, left or right to cells that aren't higher. Return how many cells send rain to both.",
      (g) => {
        const a = wet(g, (r, c) => !r || !c),
          b = wet(g, (r, c) => r === g.length - 1 || c === (g[0]?.length ?? 0) - 1);
        return sum(g.map((r, i) => r.filter((_, j) => a[i]?.[j] && b[i]?.[j]).length));
      },
      "Go backwards: from each sea uphill.",
      "int",
      grid(1, 9, { small: [3, 4] }),
    ),
    one(
      "sea",
      "Rain to the Upper Left Sea",
      "medium",
      "Each number is a height. The upper and the left edge touch a sea. Rain runs up, down, left or right to cells that aren't higher. Return how many cells send rain to that sea.",
      (g) => sum(wet(g, (r, c) => !r || !c).map((r) => r.filter(Boolean).length)),
      "Go backwards: from the sea uphill.",
      "int",
      grid(1, 9, { small: [3, 4] }),
    ),
    one(
      "cycle",
      "A Ring of One Colour",
      "medium",
      "Each number is a colour. Return 1 if you can go from some cell up, down, left or right over cells of its colour and come back without walking the same way back, otherwise 0. (The ring has at least four cells.)",
      (g) =>
        regions(
          g,
          FOUR,
          (a, b) => a === b,
          () => true,
        ).some((x) => {
          const k = new Set(x.cells.map((c) => c.join()));
          return (
            sum(
              x.cells.map(
                ([r, c]) =>
                  [
                    [0, 1],
                    [1, 0],
                  ].filter(([a = 0, b = 0]) => k.has(`${r + a},${c + b}`)).length,
              ),
            ) >= x.cells.length
          );
        })
          ? 1
          : 0,
      "While you search, a neighbour that's already visited and isn't where you came from closes a ring.",
      "int",
      grid(1, 2, { small: [3, 4] }),
    ),
    one(
      "days",
      "Days Until It Falls Apart",
      "hard",
      "1 is land, 0 is water. Each day you may turn one land cell into water. Return the fewest days after which there isn't exactly one island: 0, 1 or 2.",
      (g) => {
        const bad = (x: number[][]) => isl(x).length !== 1;
        if (bad(g)) return 0;
        return g.some((r, i) => r.some((v, j) => v === 1 && bad(paint(g, [[i, j]], 0)))) ? 1 : 2;
      },
      "Two days are always enough: think of a corner. So test 0 and 1.",
      "int",
      grid(0, 1, { small: [3, 4], chance: 0.7, most: 8 }),
    ),
    one(
      "sick",
      "How Many Are Left Fresh?",
      "easy",
      "0 is empty, 1 is a fresh fruit, 2 a rotten one. Rot spreads up, down, left and right from fruit to fruit. Return how many fresh ones never rot.",
      (g) =>
        sum(
          regions(
            g,
            FOUR,
            () => true,
            (v) => v > 0,
          )
            .filter((x) => !x.vals.includes(2))
            .map((x) => x.cells.length),
        ),
      "Search from all rotten ones at once.",
      "int",
      grid(0, 2, { small: [3, 4] }),
    ),
  ];
};

/* ----------------------------------------------------------------------------------- Steps through a grid */

const spread = (
  g: number[][],
  starts: [number, number][],
  dirs: Dirs,
  ok: (v: number, from: number) => boolean,
) => {
  const d = g.map((r) => r.map(() => -1));
  starts.forEach(([r, c]) => {
    (d[r] ?? [])[c] = 0;
  });
  const q = [...starts];
  for (let h = 0; h < q.length; h += 1) {
    const [r, c] = q[h] ?? [0, 0];
    for (const [a, b] of dirs) {
      const x = r + a,
        y = c + b,
        v = g[x]?.[y];
      if (v !== undefined && d[x]?.[y] === -1 && ok(v, g[r]?.[c] ?? 0)) {
        (d[x] ?? [])[y] = (d[r]?.[c] ?? 0) + 1;
        q.push([x, y]);
      }
    }
  }
  return d;
};
const MOVES: { id: string; name: string; text: string; dirs: Dirs }[] = [
  {
    id: "straight",
    name: "Up, Down, Left, Right",
    text: "one cell up, down, left or right",
    dirs: FOUR,
  },
  {
    id: "king",
    name: "In Eight Directions",
    text: "one cell in any of the eight directions",
    dirs: EIGHT,
  },
  { id: "corner", name: "Only Diagonally", text: "one cell diagonally", dirs: EIGHT.slice(4) },
  {
    id: "knight",
    name: "Like a Knight",
    text: "a knight's jump: two cells in one direction and one to the side, over anything",
    dirs: [
      [1, 2],
      [2, 1],
      [-1, 2],
      [-2, 1],
      [1, -2],
      [2, -1],
      [-1, -2],
      [-2, -1],
    ],
  },
  {
    id: "two",
    name: "In Jumps of Two",
    text: "a jump of exactly two cells up, down, left or right, over anything",
    dirs: FOUR.map(([a, b]) => [2 * a, 2 * b] as [number, number]),
  },
  {
    id: "down",
    name: "Never Up",
    text: "one cell down, left or right",
    dirs: [
      [1, 0],
      [0, 1],
      [0, -1],
    ],
  },
  {
    id: "camel",
    name: "Like a Camel",
    text: "a jump of three cells in one direction and one to the side, over anything",
    dirs: [
      [1, 3],
      [3, 1],
      [-1, 3],
      [-3, 1],
      [1, -3],
      [3, -1],
      [-1, -3],
      [-3, -1],
    ],
  },
  {
    id: "one-two",
    name: "One or Two Cells",
    text: "one or two cells up, down, left or right, over anything",
    dirs: [...FOUR, ...FOUR.map(([a, b]) => [2 * a, 2 * b] as [number, number])],
  },
];
const maze: Gen<number[][]> = {
  say: "1 to 20 rows and columns; 0 is free, 1 is a wall, and the first cell is free",
  small: (r) => {
    const n = r.int(3, 5),
      m = r.int(3, 5);
    const g = r.many(n, () => r.many(m, () => (r.next() < 0.25 ? 1 : 0)));
    (g[0] ?? [])[0] = 0;
    if (r.int(0, 3)) (g[n - 1] ?? [])[m - 1] = 0;
    return g;
  },
  big: (r) => {
    const g = r.many(20, () => r.many(20, () => (r.next() < 0.2 ? 1 : 0)));
    (g[0] ?? [])[0] = 0;
    (g[19] ?? [])[19] = 0;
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
const STEP_ASKS: {
  id: string;
  name: string;
  text: string;
  run: (d: number[][], g: number[][]) => number;
  hint: string;
}[] = [
  {
    id: "goal",
    name: "The Fewest Moves",
    text: "Return the fewest moves from the upper left to the lower right cell, or -1.",
    run: (d) => d.at(-1)?.at(-1) ?? -1,
    hint: "A queue visits the cells in order of their distance. The first time you're at the goal is the best.",
  },
  {
    id: "reach",
    name: "How Many Cells Can You Reach?",
    text: "Return how many cells you can reach from the upper left one, itself included.",
    run: (d) => d.flat().filter((v) => v >= 0).length,
    hint: "Count what the search marks.",
  },
  {
    id: "far",
    name: "The Farthest Cell",
    text: "You always take the shortest way. Return the number of moves to the cell that's farthest from the upper left one, of those you can reach.",
    run: (d) => Math.max(...d.flat()),
    hint: "The last cell that leaves the queue is the farthest.",
  },
  {
    id: "exact",
    name: "Cells Exactly Three Moves Away",
    text: "Return how many cells are exactly 3 moves away from the upper left one when you take the shortest way.",
    run: (d) => d.flat().filter((v) => v === 3).length,
    hint: "Stop the search after three rounds.",
  },
  {
    id: "even",
    name: "Cells at an Even Distance",
    text: "Return how many cells you can reach whose shortest distance from the upper left one is even, itself included.",
    run: (d) => d.flat().filter((v) => v >= 0 && v % 2 === 0).length,
    hint: "Keep the distance beside each cell.",
  },
];
const steps = (): Problem[] =>
  MOVES.flatMap((move) =>
    STEP_ASKS.map((ask) =>
      problem<[number[][]]>({
        slug: `gra-step-${move.id}-${ask.id}`,
        title: `${ask.name}: ${move.name}`,
        level: ask.id === "goal" && move.id === "straight" ? "easy" : "medium",
        module: 1,
        tags: ["breadth-first search", "grid"],
        text: `In \`grid\`, 0 is free and 1 is a wall you can't stand on. A move is ${move.text}. ${ask.text}`,
        name: "solve",
        params: [["grid", "int[][]", maze]],
        returns: "int",
        solve: (g) =>
          ask.run(
            spread(g, [[0, 0]], move.dirs, (v) => v === 0),
            g,
          ),
        hints: [
          "Every move costs the same: that calls for a breadth-first search.",
          ask.hint,
          "Write the moves as a list of pairs, so that the loop stays short.",
        ],
        mistake: "Using a depth-first search, which finds some way and not the shortest.",
        aim: "O(rows × columns)",
      }),
    ),
  );
const waves = (): Problem[] => {
  const g3 = grid(0, 2, { small: [3, 4] });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (g: number[][]) => JsonValue,
    hint: string,
    returns: "int" | "int[][]" = "int",
    gen: Gen<number[][]> = g3,
  ) =>
    problem<[number[][]]>({
      slug: `gra-wave-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["breadth-first search", "grid"],
      text,
      name: "solve",
      params: [["grid", "int[][]", gen]],
      returns,
      solve: run,
      hints: [
        "Many starts at once: put them all into the queue before you begin.",
        hint,
        "Then every cell is reached first from the start nearest to it.",
      ],
      mistake: "Starting one search after the other, which is slow.",
      aim: "O(rows × columns)",
    });
  const at = (g: number[][], v: number) =>
    g.flatMap((r, i) => r.flatMap((x, j) => (x === v ? [[i, j] as [number, number]] : [])));
  const bin = grid(0, 1, { small: [3, 4], chance: 0.7 });
  const cost = (
    g: number[][],
    step: (from: number, to: number) => number,
    join: (a: number, b: number) => number,
    start: number,
  ) => {
    const d = g.map((r) => r.map(() => Infinity));
    (d[0] ?? [])[0] = start;
    const q: [number, number, number][] = [[start, 0, 0]];
    while (q.length) {
      q.sort((a, b) => b[0] - a[0]);
      const [c, r, k] = q.pop() ?? [0, 0, 0];
      if (c > (d[r]?.[k] ?? 0)) continue;
      for (const [a, b] of FOUR) {
        const x = r + a,
          y = k + b,
          v = g[x]?.[y];
        if (v === undefined) continue;
        const n = join(c, step(g[r]?.[k] ?? 0, v));
        if (n < (d[x]?.[y] ?? 0)) {
          (d[x] ?? [])[y] = n;
          q.push([n, x, y]);
        }
      }
    }
    return d.at(-1)?.at(-1) ?? 0;
  };
  const h = grid(0, 9, { small: [3, 4] });
  return [
    one(
      "rot",
      "Rotten Fruit",
      "medium",
      "0 is empty, 1 a fresh fruit, 2 a rotten one. Every minute, each fruit beside a rotten one (up, down, left, right) rots. Return after how many minutes nothing is fresh, or -1 if that never happens.",
      (g) => {
        const d = spread(g, at(g, 2), FOUR, (v) => v === 1);
        let t = 0;
        for (const [r, c] of at(g, 1)) {
          const v = d[r]?.[c] ?? -1;
          if (v < 0) return -1;
          t = Math.max(t, v);
        }
        return t;
      },
      "All rotten ones start at minute 0.",
    ),
    one(
      "zero",
      "How Far to the Next Zero?",
      "medium",
      "Return a grid with the distance from each cell to the nearest 0, moving up, down, left or right. There's at least one 0, or all cells become -1.",
      (g) => spread(g, at(g, 0), FOUR, () => true),
      "Search from all zeros at once.",
      "int[][]",
      bin,
    ),
    one(
      "sea",
      "Far From Land",
      "medium",
      "1 is land, 0 is water. Return the largest distance of a water cell to its nearest land, in moves up, down, left or right; -1 if there's no land or no water.",
      (g) => {
        const a = at(g, 1),
          b = at(g, 0);
        if (!a.length || !b.length) return -1;
        return Math.max(...spread(g, a, FOUR, () => true).flat());
      },
      "Search from all land cells at once.",
      "int",
      grid(0, 1, { small: [3, 5], chance: 0.25 }),
    ),
    one(
      "rooms",
      "The Nearest Door",
      "medium",
      "0 is a room, 1 a wall, 2 a door. Return a grid with the distance from each room to its nearest door, -1 where no door can be reached or where there's a wall; doors get 0. You move up, down, left or right, not through walls.",
      (g) => spread(g, at(g, 2), FOUR, (v) => v === 0),
      "Search from all doors at once.",
      "int[][]",
    ),
    one(
      "effort",
      "The Smallest Climb",
      "medium",
      "Each number is a height. Go from the upper left to the lower right cell, up, down, left or right. The effort of a way is the largest difference between two neighbouring cells on it. Return the smallest effort.",
      (g) => cost(g, (a, b) => Math.abs(a - b), Math.max, 0),
      "A heap by effort. The effort of a way is a maximum, not a sum.",
      "int",
      h,
    ),
    one(
      "water",
      "When Does the Water Reach?",
      "hard",
      "Each number is a height, and the water rises by 1 each day, beginning at 0. You can swim between neighbouring cells (up, down, left, right) once both are not above the water. Return the first day on which you get from the upper left to the lower right cell.",
      (g) => cost(g, (_, b) => b, Math.max, g[0]?.[0] ?? 0),
      "Look for the way whose highest cell is as low as possible.",
      "int",
      h,
    ),
    one(
      "toll",
      "The Cheapest Way",
      "medium",
      "Each number is what it costs to step onto that cell. Go from the upper left to the lower right cell, up, down, left or right; the first cell costs too. Return the smallest total.",
      (g) =>
        cost(
          g,
          (_, b) => b,
          (a, b) => a + b,
          g[0]?.[0] ?? 0,
        ),
      "A heap by cost so far (Dijkstra). Going back can be worth it, so filling a table row by row isn't enough.",
      "int",
      h,
    ),
    one(
      "walls",
      "The Fewest Walls",
      "medium",
      "0 is free, 1 is a wall. Go from the upper left to the lower right cell, up, down, left or right. Return the fewest walls you must break, those on the first and the last cell included.",
      (g) =>
        cost(
          g,
          (_, b) => b,
          (a, b) => a + b,
          g[0]?.[0] ?? 0,
        ),
      "Steps cost 0 or 1: with a deque, free steps go to the front and walls to the back.",
      "int",
      grid(0, 1, { small: [3, 5], chance: 0.55 }),
    ),
  ];
};

/* --------------------------------------------------------------------------------------- Points and lines */

type Net = { n: number; adj: number[][] };
const net = (n: number, edges: number[][], both = true): Net => {
  const adj = span(0, n - 1).map(() => [] as number[]);
  for (const [a = 0, b = 0] of edges) {
    adj[a]?.push(b);
    if (both) adj[b]?.push(a);
  }
  adj.forEach((l) => l.sort(up));
  return { n, adj };
};
const edgesOf = (r: Rng, n: number, m: number, weight?: number): number[][] => {
  const seen = new Set<string>(),
    out: number[][] = [];
  for (let i = 0; i < m * 4 && out.length < m; i += 1) {
    const a = r.int(0, n - 1),
      b = r.int(0, n - 1);
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    if (a === b || seen.has(k)) continue;
    seen.add(k);
    out.push(weight ? [a, b, r.int(1, weight)] : [a, b]);
  }
  return out;
};
/** n first, then lines between 0 and n - 1: made together, handed over one by one. */
const netGen = (weight?: number, dense = 1.1, acyclic = false): [Gen<number>, Gen<number[][]>] => {
  let n = 4;
  const lines = (r: Rng, large: boolean) => {
    const e = edgesOf(r, n, Math.round(n * (large ? 1.5 : dense)), weight);
    return acyclic ? e.map(([a = 0, b = 0, ...w]) => [Math.min(a, b), Math.max(a, b), ...w]) : e;
  };
  return [
    {
      say: "a whole number from 1 to 100",
      small: (r) => (n = r.int(4, 7)),
      big: (r) => (n = r.int(60, 100)),
      edges: [1],
    },
    {
      say: `up to 300 lines \`${weight ? "[a, b, w]" : "[a, b]"}\` between different points from 0 to n - 1${weight ? `, w from 1 to ${weight}` : ""}${acyclic ? ", a always less than b" : ""}; no two points are joined twice`,
      small: (r) => lines(r, false),
      big: (r) => lines(r, true),
      edges: [[]],
    },
  ];
};
const dist = (g: Net, s: number) => {
  const d = Array<number>(g.n).fill(-1);
  d[s] = 0;
  const q = [s];
  for (let h = 0; h < q.length; h += 1)
    for (const v of g.adj[q[h] ?? 0] ?? [])
      if (d[v] === -1) {
        d[v] = (d[q[h] ?? 0] ?? 0) + 1;
        q.push(v);
      }
  return d;
};
const comps = (g: Net) => {
  const seen = Array<boolean>(g.n).fill(false),
    out: number[][] = [];
  for (let i = 0; i < g.n; i += 1)
    if (!seen[i]) {
      const c = [i];
      seen[i] = true;
      for (let h = 0; h < c.length; h += 1)
        for (const v of g.adj[c[h] ?? 0] ?? [])
          if (!seen[v]) {
            seen[v] = true;
            c.push(v);
          }
      out.push(c.sort(up));
    }
  return out;
};
const ONE =
  "There are `n` points, numbered from 0, and `lines` join them: `[a, b]` joins a and b in both directions.";
const ARROW =
  "There are `n` points, numbered from 0. Each `[a, b]` in `arrows` leads from a to b, in that direction only.";
const undirected = (): Problem[] => {
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "bool",
    run: (g: Net, e: number[][]) => JsonValue,
    hint: string,
    dense = 1.1,
  ) => {
    const [a, b] = netGen(undefined, dense);
    return problem<[number, number[][]]>({
      slug: `gra-net-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["graphs"],
      text: `${ONE} ${text}`,
      name: "solve",
      params: [
        ["n", "int", a],
        ["lines", "int[][]", b],
      ],
      returns,
      solve: (n, e) => run(net(n, e), e),
      hints: [
        "Build a list of neighbours for every point first.",
        hint,
        "Points without a line exist too.",
      ],
      mistake: "Putting a line into the neighbour list of only one of its ends.",
      aim: "O(points + lines)",
    });
  };
  const deg = (g: Net) => g.adj.map((l) => l.length);
  const two = (g: Net) => {
    const c = Array<number>(g.n).fill(-1);
    for (let i = 0; i < g.n; i += 1)
      if (c[i] === -1) {
        c[i] = 0;
        const q = [i];
        for (const u of q)
          for (const v of g.adj[u] ?? []) {
            if (c[v] === -1) {
              c[v] = 1 - (c[u] ?? 0);
              q.push(v);
            } else if (c[v] === c[u]) return null;
          }
      }
    return c;
  };
  const without = (g: Net, x: number, y?: number): Net => ({
    n: g.n,
    adj: g.adj.map((l, i) =>
      l.filter((v) =>
        y === undefined ? i !== x && v !== x : !((i === x && v === y) || (i === y && v === x)),
      ),
    ),
  });
  const girth = (g: Net) => {
    let b = Infinity;
    g.adj.forEach((l, u) =>
      l.forEach((v) => {
        if (u < v) {
          const d = dist(without(g, u, v), u)[v] ?? -1;
          if (d > 0) b = Math.min(b, d + 1);
        }
      }),
    );
    return b === Infinity ? -1 : b;
  };
  return [
    mk(
      "groups",
      "How Many Groups?",
      "easy",
      "Points that can reach each other form a group. Return how many groups there are.",
      "int",
      (g) => comps(g).length,
      "Start a search at each point that hasn't been visited.",
      0.7,
    ),
    mk(
      "largest",
      "The Largest Group",
      "easy",
      "Points that can reach each other form a group. Return the size of the largest one.",
      "int",
      (g) => Math.max(...comps(g).map((c) => c.length)),
      "Let the search count its points.",
      0.7,
    ),
    mk(
      "sizes",
      "The Size of My Group",
      "medium",
      "Points that can reach each other form a group. Return for each point the size of its group.",
      "int[]",
      (g) => {
        const c = comps(g);
        return span(0, g.n - 1).map((i) => c.find((x) => x.includes(i))?.length ?? 0);
      },
      "Number the groups, then look the size up.",
      0.7,
    ),
    mk(
      "leader",
      "The Head of Each Group",
      "medium",
      "Points that can reach each other form a group. Return for each point the smallest number in its group.",
      "int[]",
      (g) => {
        const c = comps(g);
        return span(0, g.n - 1).map((i) => c.find((x) => x.includes(i))?.[0] ?? i);
      },
      "If you start the searches at 0, 1, 2 and so on, the start is the smallest.",
      0.7,
    ),
    mk(
      "pairs-apart",
      "Pairs That Can't Meet",
      "medium",
      "Return how many pairs of points can't reach each other.",
      "int",
      (g) => {
        const c = comps(g).map((x) => x.length);
        return (g.n * (g.n - 1)) / 2 - sum(c.map((x) => (x * (x - 1)) / 2));
      },
      "All pairs minus the pairs inside groups.",
      0.7,
    ),
    mk(
      "missing",
      "Lines to Join All",
      "medium",
      "You may take lines away and put them somewhere else. Return how many you must move so that all points can reach each other, or -1 if there are too few lines.",
      "int",
      (g, e) => (e.length < g.n - 1 ? -1 : comps(g).length - 1),
      "g groups need g - 1 lines. Is there a line to spare whenever there are n - 1 lines?",
      1.2,
    ),
    mk(
      "connected",
      "Is Everything Joined?",
      "easy",
      "Return true if every point can reach every other one.",
      "bool",
      (g) => comps(g).length === 1,
      "One search from point 0 must reach all.",
      1.2,
    ),
    mk(
      "tree",
      "Is It a Tree?",
      "medium",
      "Return true if every point can reach every other one and there's no way round in a circle.",
      "bool",
      (g, e) => comps(g).length === 1 && e.length === g.n - 1,
      "Joined, and exactly n - 1 lines.",
      0.9,
    ),
    mk(
      "cycle",
      "Is There a Circle?",
      "medium",
      "Return true if you can go along different lines and come back to where you began.",
      "bool",
      (g, e) => e.length > g.n - comps(g).length,
      "In a search, meeting a visited point that isn't the one you came from closes a circle.",
      0.8,
    ),
    mk(
      "shortest-cycle",
      "The Shortest Circle",
      "hard",
      "Return the number of lines of the shortest circle, or -1 if there is none.",
      "int",
      girth,
      "A breadth-first search from every point: when two branches meet, add their depths and 1.",
      1.3,
    ),
    mk(
      "two-sides",
      "Two Teams",
      "medium",
      "Return true if the points can be split into two teams so that every line joins two different teams.",
      "bool",
      (g) => two(g) !== null,
      "Colour by turns while you search. A line between equal colours ends it.",
    ),
    mk(
      "teams",
      "Who Plays Where?",
      "medium",
      "Split the points into teams 0 and 1 so that every line joins two different teams; in each group the point with the smallest number is in team 0. Return the team of each point, or an empty list if it can't be done.",
      "int[]",
      (g) => two(g) ?? [],
      "Colour by turns while you search, beginning with 0 at the smallest point.",
      0.8,
    ),
    mk(
      "from-zero",
      "How Far From Point 0?",
      "easy",
      "Return for each point the fewest lines from point 0 to it, or -1 if it can't be reached.",
      "int[]",
      (g) => dist(g, 0),
      "A breadth-first search with distances.",
    ),
    mk(
      "shortest",
      "From the First to the Last",
      "easy",
      "Return the fewest lines from point 0 to point n - 1, or -1.",
      "int",
      (g) => dist(g, 0)[g.n - 1] ?? -1,
      "Stop as soon as the goal leaves the queue.",
    ),
    mk(
      "count-shortest",
      "How Many Shortest Ways?",
      "medium",
      "Return how many different shortest ways there are from point 0 to point n - 1, or 0.",
      "int",
      (g) => {
        const d = dist(g, 0);
        const w = Array<number>(g.n).fill(0);
        w[0] = 1;
        [...span(0, g.n - 1)]
          .filter((i) => (d[i] ?? -1) > 0)
          .sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0))
          .forEach((v) => {
            w[v] =
              sum((g.adj[v] ?? []).filter((u) => d[u] === (d[v] ?? 0) - 1).map((u) => w[u] ?? 0)) %
              1000003;
          });
        return g.n === 1 ? 1 : (w[g.n - 1] ?? 0);
      },
      "The ways to a point are the sum of the ways to its neighbours that are one step nearer.",
      1.6,
    ),
    mk(
      "widest",
      "The Two Farthest Points",
      "medium",
      "Return the largest number of lines on a shortest way between two points that can reach each other.",
      "int",
      (g) => Math.max(...span(0, g.n - 1).map((i) => Math.max(...dist(g, i)))),
      "A breadth-first search from every point.",
      1,
    ),
    mk(
      "centre",
      "The Best Meeting Point",
      "medium",
      "For each point, take the distance to the farthest point it can reach. Return the point for which this is smallest among the points of the largest group; of several, the smallest number. (Of several largest groups, take the one with the smallest point.)",
      "int",
      (g) => {
        const c = comps(g).sort((a, b) => b.length - a.length || (a[0] ?? 0) - (b[0] ?? 0))[0] ?? [
          0,
        ];
        return (
          c
            .map((i) => [Math.max(...dist(g, i)), i] as const)
            .sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]?.[1] ?? 0
        );
      },
      "A breadth-first search from every point of the group.",
    ),
    mk(
      "degree",
      "How Many Neighbours?",
      "easy",
      "Return for each point how many lines it has.",
      "int[]",
      deg,
      "Each line counts for both of its ends.",
    ),
    mk(
      "hub",
      "The Best Connected Point",
      "easy",
      "Return the point with the most lines; of several, the smallest number.",
      "int",
      (g) => {
        const d = deg(g);
        return d.indexOf(Math.max(...d));
      },
      "Count for both ends of each line.",
    ),
    mk(
      "lonely",
      "Points Without a Line",
      "easy",
      "Return the points that have no line at all, in ascending order.",
      "int[]",
      (g) => span(0, g.n - 1).filter((i) => !g.adj[i]?.length),
      "Mark both ends of each line; who's left?",
      0.6,
    ),
    mk(
      "ends",
      "Dead Ends",
      "easy",
      "Return how many points have exactly one line.",
      "int",
      (g) => deg(g).filter((v) => v === 1).length,
      "Count the lines of each point.",
    ),
    mk(
      "star",
      "Is There a Middle?",
      "easy",
      "Return the point that's joined directly to all others, or -1; of several, the smallest number.",
      "int",
      (g) => deg(g).indexOf(g.n - 1),
      "It has n - 1 lines.",
      1.8,
    ),
    mk(
      "network",
      "The Best Pair of Towns",
      "medium",
      "The worth of two different points is the number of lines that touch at least one of them. Return the largest worth of a pair, or 0 if n is 1.",
      "int",
      (g) => {
        const d = deg(g);
        let b = 0;
        for (let i = 0; i < g.n; i += 1)
          for (let j = i + 1; j < g.n; j += 1)
            b = Math.max(b, (d[i] ?? 0) + (d[j] ?? 0) - (g.adj[i]?.includes(j) ? 1 : 0));
        return b;
      },
      "Both numbers of lines, minus 1 if they're joined directly.",
    ),
    mk(
      "triangles",
      "Triangles",
      "medium",
      "Return how many sets of three points are all joined to each other.",
      "int",
      (g) => {
        let k = 0;
        g.adj.forEach((l, a) =>
          l.forEach((b) => {
            if (b > a) k += (g.adj[b] ?? []).filter((c) => c > b && l.includes(c)).length;
          }),
        );
        return k;
      },
      "For each line, count the neighbours both ends share.",
      1.8,
    ),
    mk(
      "two-steps",
      "Friends of Friends",
      "medium",
      "Return for each point how many points are exactly two lines away on the shortest way.",
      "int[]",
      (g) => span(0, g.n - 1).map((i) => dist(g, i).filter((v) => v === 2).length),
      "Neighbours of neighbours, without yourself and your neighbours.",
    ),
    mk(
      "bridges",
      "Lines That Hold It Together",
      "hard",
      "Return how many lines there are whose removal leaves more groups than before.",
      "int",
      (g, e) => {
        const k = comps(g).length;
        return e.filter(([a = 0, b = 0]) => comps(without(g, a, b)).length > k).length;
      },
      "A line is one of them when nothing below it in the search tree leads back above it.",
    ),
    mk(
      "cut-points",
      "Points That Hold It Together",
      "hard",
      "Return, in ascending order, the points whose removal (with their lines) leaves more groups among the other points than before.",
      "int[]",
      (g) => {
        const k = comps(g).length;
        return span(0, g.n - 1).filter((i) => comps(without(g, i)).length - 1 > k);
      },
      "Compare when a point was first seen with the earliest point its branches can reach.",
    ),
    mk(
      "complete",
      "Groups Where Everybody Knows Everybody",
      "medium",
      "Return how many groups there are in which every two points are joined directly. A single point counts.",
      "int",
      (g) => comps(g).filter((c) => c.every((i) => g.adj[i]?.length === c.length - 1)).length,
      "In a group of k, everybody then has k - 1 lines.",
      0.7,
    ),
    mk(
      "trees-count",
      "How Many Trees?",
      "medium",
      "Return how many groups have no circle in them.",
      "int",
      (g) =>
        comps(g).filter((c) => sum(c.map((i) => g.adj[i]?.length ?? 0)) / 2 === c.length - 1)
          .length,
      "A group of k points without a circle has k - 1 lines.",
      0.8,
    ),
    mk(
      "extra",
      "Lines You Can Spare",
      "medium",
      "Return how many lines you can take away at most without anybody losing the way to anybody.",
      "int",
      (g, e) => e.length - (g.n - comps(g).length),
      "Each group of k points needs k - 1 lines.",
      1.4,
    ),
    mk(
      "redundant",
      "The First Line Too Many",
      "medium",
      "The lines are drawn one after the other. Return the index of the first one that joins two points which could already reach each other, or -1.",
      "int",
      (g, e) => {
        const p = span(0, g.n - 1);
        const f = (x: number): number => (p[x] === x ? x : f(p[x] ?? x));
        return e.findIndex(([a = 0, b = 0]) => {
          const x = f(a),
            y = f(b);
          p[x] = y;
          return x === y;
        });
      },
      "Union-find: do both ends already have the same head?",
      1.2,
    ),
    mk(
      "euler",
      "Without Lifting the Pen",
      "hard",
      "Return true if you can draw all lines in one go without lifting the pen and without drawing a line twice. (No lines at all: true.)",
      "bool",
      (g) => {
        const c = comps(g).filter((x) => x.length > 1);
        return c.length < 2 && deg(g).filter((v) => v % 2).length <= 2;
      },
      "All lines in one group, and at most two points with an odd number of lines.",
      1,
    ),
    mk(
      "odd",
      "Points With an Odd Number of Lines",
      "easy",
      "Return how many points have an odd number of lines.",
      "int",
      (g) => deg(g).filter((v) => v % 2).length,
      "Can this number ever be odd? Think of the sum of all.",
    ),
    mk(
      "order-bfs",
      "The Order of a Wide Search",
      "easy",
      "Start at point 0 and search breadth-first. Of several neighbours, the smaller number goes into the queue first. Return the points in the order in which they leave the queue.",
      "int[]",
      (g) => {
        const s = new Set([0]);
        for (const u of s) for (const v of g.adj[u] ?? []) s.add(v);
        return [...s];
      },
      "Sort the neighbour lists.",
    ),
    mk(
      "order-dfs",
      "The Order of a Deep Search",
      "easy",
      "Start at point 0 and search depth-first. Of several neighbours, go to the smaller number first. Return the points in the order in which you first visit them.",
      "int[]",
      (g) => {
        const s: number[] = [];
        const go = (u: number) => {
          if (s.includes(u)) return;
          s.push(u);
          (g.adj[u] ?? []).forEach(go);
        };
        go(0);
        return s;
      },
      "Sort the neighbour lists. Mark a point when you **enter** it.",
    ),
  ];
};

/* ----------------------------------------------------------------------------------------------- Arrows */

const directed = (): Problem[] => {
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]" | "bool",
    run: (g: Net, back: Net, e: number[][]) => JsonValue,
    hint: string,
    dense = 1.2,
    acyclic = false,
  ) => {
    const [a, b] = netGen(undefined, dense, acyclic);
    return problem<[number, number[][]]>({
      slug: `gra-arrow-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["graphs", "directed"],
      text: `${ARROW} ${text}`,
      name: "solve",
      params: [
        ["n", "int", a],
        ["arrows", "int[][]", b],
      ],
      returns,
      solve: (n, e) =>
        run(
          net(n, e, false),
          net(
            n,
            e.map(([x = 0, y = 0]) => [y, x]),
            false,
          ),
          e,
        ),
      hints: [
        "Build a list of followers for every point, and count how many arrows come in.",
        hint,
        "Test a point without any arrow.",
      ],
      mistake: "Treating an arrow like a line in both directions.",
      aim: "O(points + arrows)",
    });
  };
  const topo = (g: Net) => {
    const into = Array<number>(g.n).fill(0);
    g.adj.forEach((l) =>
      l.forEach((v) => {
        into[v] = (into[v] ?? 0) + 1;
      }),
    );
    const out: number[] = [];
    const free = span(0, g.n - 1).filter((i) => !into[i]);
    while (free.length) {
      free.sort((a, b) => b - a);
      const u = free.pop() ?? 0;
      out.push(u);
      for (const v of g.adj[u] ?? []) if ((into[v] = (into[v] ?? 0) - 1) === 0) free.push(v);
    }
    return out;
  };
  const reach = (g: Net, s: number) => span(0, g.n - 1).filter((i) => (dist(g, s)[i] ?? -1) >= 0);
  const longest = (g: Net) => {
    const d = Array<number>(g.n).fill(0);
    for (const u of topo(g))
      for (const v of g.adj[u] ?? []) d[v] = Math.max(d[v] ?? 0, (d[u] ?? 0) + 1);
    return d;
  };
  const scc = (g: Net, b: Net) => {
    const seen = new Set<number>(),
      out: number[][] = [];
    for (let i = 0; i < g.n; i += 1)
      if (!seen.has(i)) {
        const back = new Set(reach(b, i));
        const c = reach(g, i).filter((v) => back.has(v));
        c.forEach((v) => seen.add(v));
        out.push(c);
      }
    return out;
  };
  const pre = "Read `[a, b]` as: a must be done before b.";
  const list = [
    mk(
      "order",
      "An Order for Everything",
      "medium",
      `${pre} Return an order in which all can be done; when several could be next, the smallest number. If it's impossible, return an empty list.`,
      "int[]",
      (g) => {
        const t = topo(g);
        return t.length === g.n ? t : [];
      },
      "Begin with what has no arrow coming in. Doing it takes its arrows away.",
      1,
      true,
    ),
    mk(
      "possible",
      "Can It All Be Done?",
      "medium",
      `${pre} Return true if there's an order in which everything can be done.`,
      "bool",
      (g) => topo(g).length === g.n,
      "It fails exactly when the arrows run in a circle.",
      0.9,
    ),
    mk(
      "rounds",
      "How Many Terms?",
      "medium",
      `${pre} In one term you may do as many as you like, but only those whose requirements were done in earlier terms. Return the fewest terms, or -1 if it's impossible.`,
      "int",
      (g) => (topo(g).length < g.n ? -1 : Math.max(...longest(g)) + 1),
      "Take out everything that's free, round after round.",
      0.9,
      true,
    ),
    mk(
      "stuck",
      "What Can Never Be Done",
      "medium",
      `${pre} Return, in ascending order, what can never be done because of a circle.`,
      "int[]",
      (g) => {
        const t = new Set(topo(g));
        return span(0, g.n - 1).filter((i) => !t.has(i));
      },
      "What never becomes free is on a circle or behind one.",
      1.1,
    ),
    mk(
      "requirements",
      "How Many Come First?",
      "medium",
      `${pre} Return for each point how many others must be done before it, directly or not. (There's no circle.)`,
      "int[]",
      (_, b) => span(0, b.n - 1).map((i) => reach(b, i).length - 1),
      "Search backwards from each point, or pass sets along the order.",
      1,
      true,
    ),
    mk(
      "longest",
      "The Longest Chain of Arrows",
      "medium",
      "There's no circle. Return the number of arrows of the longest way.",
      "int",
      (g) => Math.max(...longest(g)),
      "Go through the points in an order that follows the arrows. Each passes on its longest way plus 1.",
      1.1,
      true,
    ),
    mk(
      "longest-each",
      "The Longest Way to Each",
      "medium",
      "There's no circle. Return for each point the number of arrows of the longest way that ends there.",
      "int[]",
      longest,
      "Go through the points in an order that follows the arrows.",
      1.1,
      true,
    ),
    mk(
      "ways",
      "How Many Ways Lead There?",
      "medium",
      "There's no circle. Return the number of different ways from point 0 to point n - 1, as the remainder by 1,000,003.",
      "int",
      (g) => {
        const w = Array<number>(g.n).fill(0);
        w[0] = 1;
        for (const u of topo(g))
          for (const v of g.adj[u] ?? []) w[v] = ((w[v] ?? 0) + (w[u] ?? 0)) % 1000003;
        return w[g.n - 1] ?? 0;
      },
      "Each point passes its number of ways on to its followers.",
      1.6,
      true,
    ),
    mk(
      "circle",
      "Do the Arrows Run in a Circle?",
      "medium",
      "Return true if you can follow arrows from some point and come back to it.",
      "bool",
      (g) => topo(g).length < g.n,
      "Three colours: not visited, on the way I'm on, finished. An arrow to the second kind closes a circle.",
      0.9,
    ),
    mk(
      "safe",
      "Every Way Ends",
      "medium",
      "A point is safe when no way that begins there goes on forever. Return the safe points in ascending order.",
      "int[]",
      (_, b) => topo(b).sort(up),
      "Turn all arrows round and take out what has no arrow coming in.",
      1.1,
    ),
    mk(
      "reach",
      "What Can 0 Reach?",
      "easy",
      "Return, in ascending order, all points you can reach from point 0, itself included.",
      "int[]",
      (g) => reach(g, 0),
      "A search that follows the arrows.",
    ),
    mk(
      "reach-count",
      "Who Reaches Whom?",
      "medium",
      "Return how many pairs (a, b) of different points there are for which b can be reached from a.",
      "int",
      (g) => sum(span(0, g.n - 1).map((i) => reach(g, i).length - 1)),
      "A search from every point.",
    ),
    mk(
      "short",
      "The Fewest Arrows",
      "easy",
      "Return for each point the fewest arrows from point 0 to it, or -1.",
      "int[]",
      (g) => dist(g, 0),
      "A breadth-first search along the arrows.",
    ),
    mk(
      "source",
      "Where Must You Start?",
      "medium",
      "There's no circle. Return, in ascending order, the smallest set of points from which all others can be reached.",
      "int[]",
      (_, b) => span(0, b.n - 1).filter((i) => !b.adj[i]?.length),
      "A point with no arrow coming in can't be reached from anywhere.",
      0.9,
      true,
    ),
    mk(
      "sink",
      "Where Does It End?",
      "easy",
      "Return, in ascending order, all points with no arrow leading away.",
      "int[]",
      (g) => span(0, g.n - 1).filter((i) => !g.adj[i]?.length),
      "Look at the length of the follower lists.",
    ),
    mk(
      "judge",
      "Trusted by Everyone",
      "easy",
      "Read `[a, b]` as: a trusts b. Return the point that all others trust and that trusts nobody, or -1.",
      "int",
      (g, b) =>
        span(0, g.n - 1).find((i) => !g.adj[i]?.length && b.adj[i]?.length === g.n - 1) ?? -1,
      "Arrows in minus arrows out must be n - 1.",
      1,
    ),
    mk(
      "balance",
      "Arrows In and Out",
      "easy",
      "Return for each point the number of arrows that come in minus the number that lead away.",
      "int[]",
      (g, b) => span(0, g.n - 1).map((i) => (b.adj[i]?.length ?? 0) - (g.adj[i]?.length ?? 0)),
      "One walk over the arrows, two changes each.",
    ),
    mk(
      "strong",
      "Groups in Both Directions",
      "hard",
      "Two points belong together when each can be reached from the other. Return how many such groups there are.",
      "int",
      (g, b) => scc(g, b).length,
      "Two searches: the first notes when each point is finished, the second runs over the turned arrows in the opposite order.",
      1.3,
    ),
    mk(
      "strong-largest",
      "The Largest Group in Both Directions",
      "hard",
      "Two points belong together when each can be reached from the other. Return the size of the largest such group.",
      "int",
      (g, b) => Math.max(...scc(g, b).map((c) => c.length)),
      "Two searches: the first notes when each point is finished, the second runs over the turned arrows in the opposite order.",
      1.3,
    ),
    mk(
      "strong-one",
      "Can Everybody Reach Everybody?",
      "medium",
      "Return true if every point can be reached from every other one along the arrows.",
      "bool",
      (g, b) => scc(g, b).length === 1,
      "Point 0 must reach all, and all must reach point 0.",
      2.2,
    ),
    mk(
      "mother",
      "One That Reaches All",
      "medium",
      "Return the smallest point from which all points can be reached, or -1.",
      "int",
      (g) => span(0, g.n - 1).find((i) => reach(g, i).length === g.n) ?? -1,
      "The point where the last search began is the only candidate. Test it once more.",
      1.4,
    ),
    mk(
      "two-way",
      "Arrows That Are Part of a Circle",
      "hard",
      "Return how many arrows lie on some circle.",
      "int",
      (g, _, e) => e.filter(([a = 0, b = 0]) => reach(g, b).includes(a)).length,
      "An arrow from a to b lies on a circle when a can be reached from b.",
      1.3,
    ),
  ];
  return list;
};

/* ------------------------------------------------------------------------------------- Lines with a weight */

const weighted = (): Problem[] => {
  type E = { n: number; e: number[][]; adj: [number, number][][] };
  const build = (n: number, e: number[][]): E => {
    const adj = span(0, n - 1).map(() => [] as [number, number][]);
    for (const [a = 0, b = 0, w = 0] of e) {
      adj[a]?.push([b, w]);
      adj[b]?.push([a, w]);
    }
    return { n, e, adj };
  };
  const run = (
    g: E,
    s: number,
    join: (d: number, w: number) => number,
    start: number,
    better: (a: number, b: number) => boolean,
    none: number,
  ) => {
    const d = Array<number>(g.n).fill(none);
    d[s] = start;
    const done = new Set<number>();
    for (;;) {
      let u = -1;
      for (let i = 0; i < g.n; i += 1)
        if (!done.has(i) && d[i] !== none && (u < 0 || better(d[i] ?? 0, d[u] ?? 0))) u = i;
      if (u < 0) return d;
      done.add(u);
      for (const [v, w] of g.adj[u] ?? []) {
        const x = join(d[u] ?? 0, w);
        if (!done.has(v) && (d[v] === none || better(x, d[v] ?? 0))) d[v] = x;
      }
    }
  };
  const less = (a: number, b: number) => a < b,
    more = (a: number, b: number) => a > b;
  const short = (g: E, s = 0) => run(g, s, (a, w) => a + w, 0, less, -1);
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "int" | "int[]",
    solve: (g: E) => JsonValue,
    hint: string,
    dense = 1.4,
    last = "A heap gives the nearest unfinished point; a stale entry is skipped.",
  ) => {
    const [a, b] = netGen(9, dense);
    return problem<[number, number[][]]>({
      slug: `gra-road-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["graphs", "weights"],
      text: `There are \`n\` towns, numbered from 0. A road \`[a, b, w]\` in \`roads\` joins a and b in both directions and is w km long. ${text}`,
      name: "solve",
      params: [
        ["n", "int", a],
        ["roads", "int[][]", b],
      ],
      returns,
      solve: (n, e) => solve(build(n, e)),
      hints: ["The fewest roads aren't always the fewest kilometres.", hint, last],
      mistake: "Using a plain breadth-first search although roads have lengths.",
      aim: "O(roads × log towns)",
    });
  };
  const mst = (g: E, sign: 1 | -1) => {
    const p = span(0, g.n - 1);
    const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x] ?? x)));
    const used: number[] = [];
    for (const [a = 0, b = 0, w = 0] of [...g.e].sort(
      (x, y) => sign * ((x[2] ?? 0) - (y[2] ?? 0)),
    )) {
      const x = f(a),
        y = f(b);
      if (x !== y) {
        p[x] = y;
        used.push(w);
      }
    }
    return { used, parts: new Set(p.map((_, i) => f(i))).size };
  };
  const kr = "Sort the roads by length and take each that joins two groups (union-find).";
  return [
    mk(
      "each",
      "The Shortest Way to Each Town",
      "medium",
      "Return for each town the length of the shortest way from town 0, or -1.",
      "int[]",
      (g) => short(g),
      "Always finish the nearest town next (Dijkstra).",
    ),
    mk(
      "last",
      "The Shortest Way to the Last Town",
      "medium",
      "Return the length of the shortest way from town 0 to town n - 1, or -1.",
      "int",
      (g) => short(g)[g.n - 1] ?? -1,
      "Always finish the nearest town next, and stop at the goal.",
    ),
    mk(
      "all",
      "When Has Everybody Heard?",
      "medium",
      "News starts in town 0 and travels 1 km a minute along all roads. Return after how many minutes every town has heard it, or -1.",
      "int",
      (g) => {
        const d = short(g);
        return d.includes(-1) ? -1 : Math.max(...d);
      },
      "The largest of all shortest distances.",
    ),
    mk(
      "bottleneck",
      "The Longest Road on the Way",
      "medium",
      "Of all ways from town 0 to town n - 1, choose the one whose longest road is as short as possible. Return the length of that road, or -1.",
      "int",
      (g) => (g.n === 1 ? 0 : (run(g, 0, Math.max, 0, less, -1)[g.n - 1] ?? -1)),
      "The same walk with a maximum in place of a sum.",
    ),
    mk(
      "strongest",
      "The Heaviest Truck",
      "medium",
      "Here w is the weight a road can carry. Return the heaviest truck that can go from town 0 to town n - 1, or -1. With one town, return 0.",
      "int",
      (g) => (g.n === 1 ? 0 : (run(g, 0, Math.min, 1000, more, -1)[g.n - 1] ?? -1)),
      "Take the town with the **largest** possible load next; a way carries as much as its weakest road.",
    ),
    mk(
      "ways",
      "How Many Shortest Ways in Kilometres?",
      "hard",
      "Return how many different ways from town 0 to town n - 1 have the smallest length, as the remainder by 1,000,003, or 0.",
      "int",
      (g) => {
        const d = short(g);
        const w = Array<number>(g.n).fill(0);
        w[0] = 1;
        span(0, g.n - 1)
          .filter((i) => (d[i] ?? -1) > 0)
          .sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0))
          .forEach((v) => {
            w[v] =
              sum(
                (g.adj[v] ?? [])
                  .filter(([u, x]) => (d[u] ?? -1) >= 0 && (d[u] ?? 0) + x === d[v])
                  .map(([u]) => w[u] ?? 0),
              ) % 1000003;
          });
        return w[g.n - 1] ?? 0;
      },
      "When a way is as short as the best so far, add its number of ways.",
      1.8,
    ),
    mk(
      "few-roads",
      "Shortest, With at Most Three Roads",
      "medium",
      "Return the length of the shortest way from town 0 to town n - 1 that uses at most 3 roads, or -1.",
      "int",
      (g) => {
        let d = Array<number>(g.n).fill(Infinity);
        d[0] = 0;
        for (let i = 0; i < 3; i += 1) {
          const x = [...d];
          for (const [a = 0, b = 0, w = 0] of g.e) {
            x[a] = Math.min(x[a] ?? 0, (d[b] ?? 0) + w);
            x[b] = Math.min(x[b] ?? 0, (d[a] ?? 0) + w);
          }
          d = x;
        }
        const v = d[g.n - 1] ?? Infinity;
        return v === Infinity ? -1 : v;
      },
      "Three rounds over all roads, each starting from the round before.",
      1.6,
      "Copy the distances before each round, or a round may use two roads.",
    ),
    mk(
      "half",
      "One Road at Half Price",
      "hard",
      "You may count one road of your way as half its length, rounded down. Return the smallest length from town 0 to town n - 1, or -1.",
      "int",
      (g) => {
        const a = short(g),
          b = short(g, g.n - 1);
        if ((a[g.n - 1] ?? -1) < 0) return -1;
        let m = a[g.n - 1] ?? 0;
        for (const [x = 0, y = 0, w = 0] of g.e)
          for (const [u, v] of [
            [x, y],
            [y, x],
          ] as const)
            if ((a[u] ?? -1) >= 0 && (b[v] ?? -1) >= 0)
              m = Math.min(m, (a[u] ?? 0) + Math.floor(w / 2) + (b[v] ?? 0));
        return m;
      },
      "The distance from the start to one end, plus half the road, plus the distance from the other end to the goal.",
    ),
    mk(
      "near",
      "The Quietest Town",
      "medium",
      "Return the town from which the fewest other towns can be reached within 8 km; of several, the largest number.",
      "int",
      (g) => {
        const c = span(0, g.n - 1).map((i) => short(g, i).filter((v) => v > 0 && v <= 8).length);
        return c.lastIndexOf(Math.min(...c));
      },
      "Shortest distances between all pairs.",
      1.4,
      "With up to 100 towns, three nested loops (Floyd-Warshall) are short and fast enough.",
    ),
    mk(
      "pairs",
      "The Two Towns Farthest Apart",
      "medium",
      "Return the largest shortest distance between two towns that can reach each other.",
      "int",
      (g) => Math.max(...span(0, g.n - 1).map((i) => Math.max(...short(g, i)))),
      "Shortest distances between all pairs.",
      1.4,
      "With up to 100 towns, three nested loops (Floyd-Warshall) are short and fast enough.",
    ),
    mk(
      "sum",
      "The Best Place for a Hospital",
      "medium",
      "Return the town whose shortest distances to all others have the smallest sum; of several, the smallest number. If not all towns can reach each other, return -1.",
      "int",
      (g) => {
        const d = span(0, g.n - 1).map((i) => short(g, i));
        return d[0]?.includes(-1) ? -1 : d.map(sum).indexOf(Math.min(...d.map(sum)));
      },
      "Shortest distances between all pairs.",
      1.7,
      "With up to 100 towns, three nested loops (Floyd-Warshall) are short and fast enough.",
    ),
    mk(
      "tree",
      "The Cheapest Net",
      "medium",
      "Keep some roads so that every town can reach every other one. Return the smallest total length, or -1 if that's impossible.",
      "int",
      (g) => {
        const t = mst(g, 1);
        return t.parts > 1 ? -1 : sum(t.used);
      },
      kr,
      1.6,
      "Stop after n - 1 roads.",
    ),
    mk(
      "forest",
      "The Cheapest Nets",
      "medium",
      "Keep some roads so that towns that can reach each other now still can. Return the smallest total length.",
      "int",
      (g) => sum(mst(g, 1).used),
      kr,
      1.1,
      "There may be several groups.",
    ),
    mk(
      "tree-max",
      "The Longest Net Without a Circle",
      "medium",
      "Keep as many roads as possible without a circle. Return the largest total length.",
      "int",
      (g) => sum(mst(g, -1).used),
      "The same method, longest roads first.",
      1.5,
      "There may be several groups.",
    ),
    mk(
      "tree-longest",
      "The Longest Road You Need",
      "medium",
      "Keep some roads so that every town can reach every other one, and the longest road is as short as possible. Return its length, or -1; with one town, 0.",
      "int",
      (g) => {
        const t = mst(g, 1);
        return t.parts > 1 ? -1 : Math.max(0, ...t.used);
      },
      kr,
      1.6,
      "The last road you take is the longest.",
    ),
    mk(
      "saved",
      "How Much Can Be Closed?",
      "medium",
      "Close roads so that towns that can reach each other now still can. Return the largest total length you can close.",
      "int",
      (g) => sum(g.e.map((x) => x[2] ?? 0)) - sum(mst(g, 1).used),
      kr,
      1.5,
      "All roads minus the cheapest net.",
    ),
    mk(
      "clusters",
      "Two Regions Far Apart",
      "medium",
      "Split the towns into two groups, neither empty, so that the shortest road between the groups is as long as possible. Return its length, or -1 if the towns aren't all joined or there's only one.",
      "int",
      (g) => {
        const t = mst(g, 1);
        return t.parts > 1 || g.n < 2 ? -1 : (t.used.at(-1) ?? -1);
      },
      "Join the nearest towns until two groups are left. The next road is the answer.",
      1.6,
      "It's the last road of the cheapest net.",
    ),
    mk(
      "wells",
      "Wells or Pipes",
      "hard",
      "Every town needs water: it digs a well for i + 3 (i is its number), or gets a pipe along a road to a town that has water, for the road's length. Return the smallest total cost.",
      "int",
      (g) =>
        sum(mst(build(g.n + 1, [...g.e, ...span(0, g.n - 1).map((i) => [g.n, i, i + 3])]), 1).used),
      "Add a point “water” that's joined to every town for the price of its well.",
      1.3,
      "Then it's the cheapest net.",
    ),
  ];
};

/* ---------------------------------------------------------------------------- Numbers and words as a graph */

const states = (): Problem[] => {
  const go = (from: number, to: number, next: (v: number) => number[], top: number) => {
    if (from === to) return 0;
    const seen = new Set([from]);
    let row = [from];
    for (let d = 1; row.length; d += 1) {
      const after: number[] = [];
      for (const u of row)
        for (const v of next(u)) {
          if (v < 0 || v > top || seen.has(v)) continue;
          if (v === to) return d;
          seen.add(v);
          after.push(v);
        }
      row = after;
    }
    return -1;
  };
  const OPS: [string, string, string, (v: number) => number[]][] = [
    ["double-minus", "Double or Minus One", "2v or v - 1", (v) => [2 * v, v - 1]],
    ["double-plus", "Double or Plus One", "2v or v + 1", (v) => [2 * v, v + 1]],
    ["triple-plus", "Triple or Plus One", "3v or v + 1", (v) => [3 * v, v + 1]],
    [
      "triple-half",
      "Triple or Half",
      "3v or v divided by 2, rounded down",
      (v) => [3 * v, Math.floor(v / 2)],
    ],
    ["square-minus", "Square or Minus One", "v² or v - 1", (v) => [v * v, v - 1]],
    ["three-five", "Plus Three or Minus Five", "v + 3 or v - 5", (v) => [v + 3, v - 5]],
    [
      "digit",
      "Add or Drop a Digit",
      "v with a 1 written behind it, v without its last digit, or v + 1",
      (v) => [10 * v + 1, Math.floor(v / 10), v + 1],
    ],
    [
      "digit-sum",
      "Add the Digit Sum",
      "v plus the sum of its digits, or v - 1",
      (v) => [v + sum([...String(v)].map(Number)), v - 1],
    ],
    [
      "halves",
      "Half, or Three More",
      "v / 2 if v is even, or v + 3",
      (v) => [...(v % 2 ? [] : [v / 2]), v + 3],
    ],
    [
      "mirror",
      "Turn It Round",
      "v with its digits backwards, or v + 1",
      (v) => [Number([...String(v)].reverse().join("")), v + 1],
    ],
    ["teleport", "Walk or Jump", "v - 1, v + 1 or 2v", (v) => [v - 1, v + 1, 2 * v]],
    ["triple-minus", "Triple or Minus Two", "3v or v - 2", (v) => [3 * v, v - 2]],
    [
      "half-plus",
      "Half or Plus Five",
      "v divided by 2, rounded down, or v + 5",
      (v) => [Math.floor(v / 2), v + 5],
    ],
    [
      "largest-digit",
      "Add the Largest Digit",
      "v plus its largest digit, or v - 1",
      (v) => [v + Math.max(...[...String(v)].map(Number)), v - 1],
    ],
    [
      "double-triple",
      "Double, Triple or Minus One",
      "2v, 3v or v - 1",
      (v) => [2 * v, 3 * v, v - 1],
    ],
    ["six-four", "Plus Six or Minus Four", "v + 6 or v - 4", (v) => [v + 6, v - 4]],
    [
      "rotate",
      "Turn the Digits",
      "v with its first digit moved to the end, or v + 1",
      (v) => [Number(String(v).slice(1) + String(v).charAt(0)), v + 1],
    ],
    ["sevens", "Plus Seven or Minus Four", "v + 7 or v - 4", (v) => [v + 7, v - 4]],
  ];
  const ops = OPS.flatMap(([id, name, text, next]) => [
    problem<[number, number]>({
      slug: `gra-num-${id}`,
      title: `From A to B: ${name}`,
      level: "medium",
      module: 2,
      tags: ["breadth-first search", "states"],
      text: `From a number v you go to ${text}, but never below 0 or above 5,000. Return the fewest steps from \`a\` to \`b\`, or -1.`,
      name: "steps",
      params: [
        ["a", "int", whole(1, 30, 2000)],
        ["b", "int", whole(1, 90, 2000)],
      ],
      returns: "int",
      solve: (a, b) => go(a, b, next, 5000),
      hints: [
        "The numbers are the points, the steps are the arrows.",
        "Search breadth-first and remember which numbers you've seen.",
        "Sometimes it's simpler to go backwards from b.",
      ],
      mistake: "Not limiting the numbers, so that the search never ends.",
      aim: "O(limit)",
    }),
    problem<[number, number]>({
      slug: `gra-num-${id}-reach`,
      title: `How Many in K Steps: ${name}`,
      level: "medium",
      module: 2,
      tags: ["breadth-first search", "states"],
      text: `From a number v you go to ${text}, but never below 0 or above 5,000. Return how many different numbers you can reach from \`a\` in at most \`k\` steps, \`a\` included.`,
      name: "reach",
      params: [
        ["a", "int", whole(1, 30, 2000)],
        ["k", "int", whole(1, 5, 30)],
      ],
      returns: "int",
      solve: (a, k) => {
        let row = [a];
        const seen = new Set(row);
        for (let i = 0; i < k; i += 1) {
          const after: number[] = [];
          for (const u of row)
            for (const v of next(u))
              if (v >= 0 && v <= 5000 && !seen.has(v)) {
                seen.add(v);
                after.push(v);
              }
          row = after;
        }
        return seen.size;
      },
      hints: [
        "Go round by round: all numbers after one step, after two, and so on.",
        "Numbers you've seen don't go into the next round.",
        "The answer is the size of the set.",
      ],
      mistake: "Counting a number twice.",
      aim: "O(limit)",
    }),
  ]);
  const words =
    "hit hot dot dog lot log cog cat cot bat bag big pig pit pot rot rat hat ham him dim dig".split(
      " ",
    );
  const near = (a: string, b: string) =>
    a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1;
  const ladder = (from: string, to: string, l: string[]) => {
    const seen = new Set([from]);
    let row = [from];
    for (let d = 1; row.length; d += 1) {
      if (row.includes(to)) return d;
      row = l.filter((w) => !seen.has(w) && row.some((u) => near(u, w)));
      row.forEach((w) => seen.add(w));
    }
    return 0;
  };
  const list: Gen<string[]> = {
    say: "1 to 22 different words of three lowercase letters",
    small: (r) => r.shuffle(words).slice(0, r.int(9, 13)),
    big: (r) => r.shuffle(words),
    edges: [["hot"]],
  };
  const pick = made<string>("a word of three lowercase letters", (r) => r.pick(words), [
    "hit",
    "cog",
  ]);
  const jug = (a: number, b: number, t: number) => {
    const seen = new Set(["0,0"]);
    let row: [number, number][] = [[0, 0]];
    for (let d = 0; row.length; d += 1) {
      if (row.some(([x, y]) => x === t || y === t)) return d;
      row = row
        .flatMap(([x, y]): [number, number][] => {
          const p = Math.min(x, b - y),
            q = Math.min(y, a - x);
          return [
            [a, y],
            [x, b],
            [0, y],
            [x, 0],
            [x - p, y + p],
            [x + q, y - q],
          ];
        })
        .filter(([x, y]) => !seen.has(`${x},${y}`) && Boolean(seen.add(`${x},${y}`)));
    }
    return -1;
  };
  const lock = (s: string, t: string, dead: string[]) => {
    if (dead.includes(s)) return -1;
    const seen = new Set([s, ...dead]);
    let row = [s];
    for (let d = 0; row.length; d += 1) {
      if (row.includes(t)) return d;
      const after: string[] = [];
      for (const u of row)
        for (let i = 0; i < u.length; i += 1)
          for (const k of [1, 9]) {
            const v = u.slice(0, i) + ((Number(u[i]) + k) % 10) + u.slice(i + 1);
            if (!seen.has(v)) {
              seen.add(v);
              after.push(v);
            }
          }
      row = after;
    }
    return -1;
  };
  const code = made<string>("three digits", (r) => r.many(3, () => r.int(0, 9)).join(""), [
    "000",
    "999",
  ]);
  const jumps: Gen<number[]> = {
    say: "1 to 300 whole numbers from 0 to 20",
    small: (r) => r.many(r.int(5, 8), () => r.int(0, 4)),
    big: (r) => r.many(300, () => r.int(0, 20)),
    edges: [[0], [3, 0]],
  };
  const jl = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    run: (l: number[]) => number,
    hint: string,
  ) =>
    problem<[number[]]>({
      slug: `gra-jump-${id}`,
      title: name,
      level,
      module: 2,
      tags: ["breadth-first search", "states"],
      text,
      name: "solve",
      params: [["nums", "int[]", jumps]],
      returns: "int",
      solve: run,
      hints: [
        "The indexes are the points, the jumps are the arrows.",
        hint,
        "Mark indexes you've visited, or you'll jump in circles.",
      ],
      mistake: "Jumping out of the list.",
      aim: "O(n)",
    });
  const seek = (l: number[], next: (i: number) => number[], end: (i: number) => boolean) => {
    const seen = new Set([0]);
    let row = [0];
    for (let d = 0; row.length; d += 1) {
      if (row.some(end)) return d;
      row = row
        .flatMap(next)
        .filter((v) => v >= 0 && v < l.length && !seen.has(v) && Boolean(seen.add(v)));
    }
    return -1;
  };
  return [
    ...ops,
    problem<[string, string, string[]]>({
      slug: "gra-word-ladder",
      title: "From Word to Word",
      level: "hard",
      module: 2,
      tags: ["breadth-first search", "strings"],
      text: "In a step you change one letter of a word, and the result must stand in `words`. Return how many words the shortest row from `start` to `goal` has, both included, or 0 if there is none. `start` needn't stand in `words`.",
      name: "ladder",
      params: [
        ["start", "string", pick],
        ["goal", "string", pick],
        ["words", "string[]", list],
      ],
      returns: "int",
      solve: (a, b, l) => (a === b ? 1 : ladder(a, b, l)),
      hints: [
        "Words are points; two words that differ in one letter are joined.",
        "Breadth-first from `start`.",
        "To find neighbours quickly, try all letters at each place, or group words by patterns such as `h*t`.",
      ],
      mistake: "Counting the steps in place of the words.",
      aim: "O(words × length × 26)",
    }),
    problem<[string, string[]]>({
      slug: "gra-word-reach",
      title: "Words Within Reach",
      level: "medium",
      module: 2,
      tags: ["breadth-first search", "strings"],
      text: "In a step you change one letter of a word, and the result must stand in `words`. Return how many words of `words` you can reach from `start`. `start` itself counts if it stands there.",
      name: "reach",
      params: [
        ["start", "string", pick],
        ["words", "string[]", list],
      ],
      returns: "int",
      solve: (a, l) => {
        const seen = new Set([a]);
        for (const u of seen) for (const w of l) if (near(u, w)) seen.add(w);
        return l.filter((w) => seen.has(w)).length;
      },
      hints: [
        "Two words that differ in one letter are joined.",
        "Any search does it: distances don't matter.",
        "Mark the words you've reached.",
      ],
      mistake: "Forgetting whether `start` stands in the list.",
      aim: "O(words² × length)",
    }),
    problem<[string[]]>({
      slug: "gra-word-groups",
      title: "Families of Words",
      level: "medium",
      module: 2,
      tags: ["graphs", "strings"],
      text: "Two words are joined when they differ in exactly one letter. Words that are joined directly or through others form a family. Return how many families `words` has.",
      name: "families",
      params: [["words", "string[]", list]],
      returns: "int",
      solve: (l) => {
        const g = net(
          l.length,
          l.flatMap((a, i) =>
            l.slice(i + 1).flatMap((b, j) => (near(a, b) ? [[i, i + 1 + j]] : [])),
          ),
        );
        return comps(g).length;
      },
      hints: [
        "Which words are joined? Compare each two.",
        "Then count the groups.",
        "Union-find or a search from each unvisited word.",
      ],
      mistake: "Comparing words of different lengths.",
      aim: "O(words² × length)",
    }),
    problem<[number, number, number]>({
      slug: "gra-jugs",
      title: "Two Jugs",
      level: "medium",
      module: 2,
      tags: ["breadth-first search", "states"],
      text: "Two empty jugs hold `a` and `b` litres. In a step you fill one to the brim, empty one, or pour from one into the other until that one is full or the first is empty. Return the fewest steps until one of them holds exactly `t` litres, or -1.",
      name: "steps",
      params: [
        ["a", "int", whole(1, 9, 30)],
        ["b", "int", whole(1, 9, 30)],
        ["t", "int", whole(0, 9, 30)],
      ],
      returns: "int",
      solve: jug,
      hints: [
        "A state is a pair: how much is in each jug.",
        "Six steps lead away from each state.",
        "There are at most (a + 1)(b + 1) states.",
      ],
      mistake: "Forgetting to pour in both directions.",
      aim: "O(a × b)",
    }),
    problem<[string, string, string[]]>({
      slug: "gra-lock",
      title: "Open the Lock",
      level: "medium",
      module: 2,
      tags: ["breadth-first search", "states"],
      text: "A lock has three wheels with the digits 0 to 9; after 9 comes 0. In a step you turn one wheel by one, up or down. The lock jams at the numbers in `dead`. Return the fewest steps from `start` to `goal`, or -1.",
      name: "open_lock",
      params: [
        ["start", "string", code],
        ["goal", "string", code],
        [
          "dead",
          "string[]",
          made(
            "1 to 30 numbers of three digits",
            (r, large) =>
              r.many(large ? 30 : r.int(2, 4), () => r.many(3, () => r.int(0, 9)).join("")),
            [["123"]],
          ),
        ],
      ],
      returns: "int",
      solve: lock,
      hints: [
        "Each number is a point with six neighbours.",
        "Breadth-first, and treat dead numbers as already visited.",
        "The start may be dead.",
      ],
      mistake: "Forgetting that 0 and 9 are neighbours.",
      aim: "O(10³)",
    }),
    jl(
      "both",
      "Jump Left or Right",
      "medium",
      "From index i you jump exactly `nums[i]` places to the left or to the right. You start at index 0. Return the fewest jumps to an index whose number is 0, or -1.",
      (l) =>
        seek(
          l,
          (i) => [i - (l[i] ?? 0), i + (l[i] ?? 0)],
          (i) => l[i] === 0,
        ),
      "Two arrows lead away from each index.",
    ),
    jl(
      "equal",
      "Jump to Your Equals",
      "hard",
      "From index i you go to i - 1, to i + 1, or to any index with the same number. You start at index 0. Return the fewest steps to the last index.",
      (l) =>
        seek(
          l,
          (i) => [i - 1, i + 1, ...l.flatMap((v, j) => (v === l[i] ? [j] : []))],
          (i) => i === l.length - 1,
        ),
      "Group the indexes by number, and use each group only once.",
    ),
    jl(
      "prime",
      "Jump Up to a Prime",
      "medium",
      "From index i you go to i + 1, or, if `nums[i]` is a prime, `nums[i]` places to the right or to the left. You start at index 0. Return the fewest steps to the last index.",
      (l) =>
        seek(
          l,
          (i) => [i + 1, ...(isPrime(l[i] ?? 0) ? [i + (l[i] ?? 0), i - (l[i] ?? 0)] : [])],
          (i) => i === l.length - 1,
        ),
      "One or three arrows lead away from each index.",
    ),
  ];
};

/* ------------------------------------------------------------------------------------ Groups and their values */

const valued = (): Problem[] => {
  const VAL: [string, string, string, (l: number[]) => number][] = [
    ["sum", "Richest", "the sum of its values", sum],
    ["max", "Strongest Member", "its largest value", (l) => Math.max(...l)],
    [
      "spread",
      "Widest Spread",
      "its largest minus its smallest value",
      (l) => Math.max(...l) - Math.min(...l),
    ],
    [
      "product",
      "Size Times Smallest",
      "its number of points times its smallest value",
      (l) => l.length * Math.min(...l),
    ],
    ...RULES.filter((r) =>
      ["even", "prime", "square", "three", "palindrome", "power-two"].includes(r.id),
    ).map((r): [string, string, string, (l: number[]) => number] => [
      r.id,
      `Most ${title(r.adj)} Values`,
      `how many of its values ${r.that}`,
      (l) => l.filter(r.test).length,
    ]),
  ];
  const ASK: [string, string, string, (l: number[]) => number][] = [
    ["best", "The Best Group", "Return the largest worth of a group.", (l) => Math.max(...l)],
    ["worst", "The Weakest Group", "Return the smallest worth of a group.", (l) => Math.min(...l)],
    ["total", "All Groups Together", "Return the sum of the worths of all groups.", sum],
  ];
  return VAL.flatMap(([id, name, text, f]) =>
    ASK.map(([ask, title, say, run]) => {
      let n = 4;
      const vals: Gen<number[]> = {
        say: "1 to 100 whole numbers from 1 to 40",
        small: (r) => {
          n = r.int(4, 7);
          return r.many(n, () => r.int(1, 40));
        },
        big: (r) => {
          n = 90;
          return r.many(n, () => r.int(1, 40));
        },
        edges: [[7]],
      };
      const lines: Gen<number[][]> = {
        say: "up to 300 pairs of different indexes of `nums`",
        small: (r) => edgesOf(r, n, Math.round(n * 0.7)),
        big: (r) => edgesOf(r, n, 70),
        edges: [[]],
      };
      return problem<[number[], number[][]]>({
        slug: `gra-worth-${id}-${ask}`,
        title: `${title}: ${name}`,
        level: "medium",
        module: 2,
        tags: ["graphs", "groups"],
        text: `Point i has the value \`nums[i]\`. Each \`[a, b]\` in \`lines\` joins two points in both directions, and points that can reach each other form a group. A group is worth ${text}. ${say}`,
        name: "solve",
        params: [
          ["nums", "int[]", vals],
          ["lines", "int[][]", lines],
        ],
        returns: "int",
        solve: (l, e) => run(comps(net(l.length, e)).map((c) => f(c.map((i) => l[i] ?? 0)))),
        hints: [
          "Find the groups first, then judge each.",
          "A search from each unvisited point, or union-find.",
          "A point without a line is a group of one.",
        ],
        mistake: "Forgetting points that have no line.",
        aim: "O(points + lines)",
      });
    }),
  );
};

export const GRAPHS: Family[] = [
  family("dsa_graphs", "Regions of a grid", inGrids),
  family("dsa_graphs", "Lakes, bridges and rain", regionMore),
  family("dsa_graphs", "Steps through a grid", steps),
  family("dsa_graphs", "Waves from many starts", waves),
  family("dsa_graphs", "Points and lines", undirected),
  family("dsa_graphs", "Groups and their values", valued),
  family("dsa_graphs", "Arrows", directed),
  family("dsa_graphs", "Numbers and words as a graph", states),
  family("dsa_graphs", "Roads with a length", weighted),
];
