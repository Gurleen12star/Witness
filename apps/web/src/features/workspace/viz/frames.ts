import type { JsonValue } from "@witness/shared";

/**
 * Pictures of how a pattern walks through a problem's own example: two fingers that close in, a
 * window that slides, a stack that grows. Each function takes the example's input and returns the
 * frames of its film. They show the movement, never the problem's answer.
 */
export type Tone = "now" | "in" | "done" | "off" | "hit";
export type Cell = { text: string; tone?: Tone | undefined };
export type Row = { label?: string; cells: Cell[]; marks?: Record<number, string> };
export type Node = Cell & { x: number; y: number };
export type Frame = {
  rows: Row[];
  /** A tree or a graph, instead of rows. */
  nodes?: Node[];
  links?: [number, number][];
  side?: { label: string; items: string[] };
  say: string;
};
export type Film = { title: string; frames: Frame[] };

const show = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value));
const numbers = (value: unknown): value is number[] =>
  Array.isArray(value) && value.length > 1 && value.every((v) => typeof v === "number");
const words = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 1 && value.every((v) => typeof v === "string");
const MOST = 12;
const cells = (list: readonly unknown[], tone: (i: number) => Tone | undefined): Cell[] =>
  list.map((value, i) => ({ text: show(value), tone: tone(i) }));

function scan(list: readonly (number | string)[]): Film {
  let total = 0;
  const count = new Map<string, number>();
  const frames = list.map((value, i): Frame => {
    if (typeof value === "number") total += value;
    count.set(show(value), (count.get(show(value)) ?? 0) + 1);
    return {
      rows: [
        {
          cells: cells(list, (j) => (j === i ? "now" : j < i ? "done" : undefined)),
          marks: { [i]: "i" },
        },
      ],
      side:
        typeof value === "number"
          ? { label: "Running total", items: [String(total)] }
          : { label: "Seen so far", items: [...count.keys()] },
      say:
        i === 0
          ? "Start at the first item. One value outside the loop remembers what matters."
          : `Item ${String(i)}: look at ${show(value)}, update what you remember, and move on. Nothing is looked at twice.`,
    };
  });
  return { title: "One pass from left to right", frames };
}

function prefix(list: readonly number[]): Film {
  const sums = [0];
  const frames: Frame[] = [
    {
      rows: [
        { label: "list", cells: cells(list, () => undefined) },
        { label: "prefix", cells: [{ text: "0", tone: "done" }] },
      ],
      say: "The prefix list starts with 0: the sum of no items at all.",
    },
  ];
  list.forEach((value, i) => {
    sums.push((sums[i] ?? 0) + value);
    frames.push({
      rows: [
        {
          label: "list",
          cells: cells(list, (j) => (j === i ? "now" : j < i ? "done" : undefined)),
        },
        { label: "prefix", cells: cells(sums, (j) => (j === i + 1 ? "now" : "done")) },
      ],
      say: `${String(sums[i])} + ${String(value)} = ${String(sums[i + 1])}. Each sum is made from the one before it.`,
    });
  });
  const from = Math.min(1, list.length - 1);
  frames.push({
    rows: [
      { label: "list", cells: cells(list, (j) => (j >= from ? "in" : "off")) },
      {
        label: "prefix",
        cells: cells(sums, (j) => (j === from || j === list.length ? "hit" : "off")),
      },
    ],
    say: `The sum of items ${String(from)} to ${String(list.length - 1)} is ${String(sums.at(-1))} − ${String(sums[from])} = ${String((sums.at(-1) ?? 0) - (sums[from] ?? 0))}: two look-ups, no loop.`,
  });
  return { title: "Prefix sums: add once, ask for ever", frames };
}

function twoEnds(list: readonly (number | string)[]): Film {
  const frames: Frame[] = [];
  let l = 0;
  let r = list.length - 1;
  while (l < r) {
    const [a, b] = [l, r];
    frames.push({
      rows: [
        {
          cells: cells(list, (j) =>
            j === a || j === b ? "now" : j < a || j > b ? "off" : undefined,
          ),
          marks: { [a]: "l", [b]: "r" },
        },
      ],
      say: `Compare ${show(list[a])} on the left with ${show(list[b])} on the right. One comparison decides which finger may move.`,
    });
    if ((list[a] ?? 0) < (list[b] ?? 0)) l++;
    else r--;
  }
  frames.push({
    rows: [{ cells: cells(list, (j) => (j === l ? "hit" : "off")), marks: { [l]: "l = r" } }],
    say: `The fingers met after ${String(frames.length)} comparisons. Every pair would have been ${String((list.length * (list.length - 1)) / 2)}.`,
  });
  return { title: "Two fingers from both ends", frames };
}

function window_(list: readonly (number | string)[]): Film {
  const k = Math.min(3, list.length);
  const frames: Frame[] = [];
  for (let i = 0; i + k <= list.length; i++) {
    const inside = list.slice(i, i + k);
    frames.push({
      rows: [
        {
          cells: cells(list, (j) =>
            j >= i && j < i + k ? (j === i + k - 1 ? "now" : "in") : j < i ? "off" : undefined,
          ),
          marks: { [i]: "left", [i + k - 1]: "right" },
        },
      ],
      side: { label: "Inside the window", items: inside.map(show) },
      say:
        i === 0
          ? `The window holds the first ${String(k)} items.`
          : `${show(list[i + k - 1])} comes in on the right, ${show(list[i - 1])} leaves on the left. The items between them are not touched again.`,
    });
  }
  return { title: "A window that slides", frames };
}

function halve(list: readonly number[]): Film {
  const sorted = [...list].sort((a, b) => a - b);
  const target = sorted[Math.floor(sorted.length * 0.72)] ?? 0;
  const frames: Frame[] = [];
  let low = 0;
  let high = sorted.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const [a, b] = [low, high];
    const value = sorted[mid] ?? 0;
    const found = value === target;
    frames.push({
      rows: [
        {
          cells: cells(sorted, (j) =>
            j === mid ? (found ? "hit" : "now") : j < a || j > b ? "off" : undefined,
          ),
          marks: {
            [a]: a === mid ? "low, mid" : "low",
            ...(b === a ? {} : { [b]: b === mid ? "mid, high" : "high" }),
            ...(mid !== a && mid !== b ? { [mid]: "mid" } : {}),
          },
        },
      ],
      say: found
        ? `${String(value)} is what we look for. ${String(frames.length + 1)} looks were enough for ${String(sorted.length)} items.`
        : `Look for ${String(target)}. The middle is ${String(value)}, too ${value < target ? "small" : "large"}: the whole ${value < target ? "left" : "right"} half can go.`,
    });
    if (found) break;
    if (value < target) low = mid + 1;
    else high = mid - 1;
  }
  return { title: "Halving an ordered range", frames };
}

function stack(list: readonly (number | string)[]): Film {
  const kept: (number | string)[] = [];
  const frames: Frame[] = [];
  const closes: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  list.forEach((value, i) => {
    let popped = 0;
    if (typeof value === "string" && closes[value]) {
      if (kept.at(-1) === closes[value]) {
        kept.pop();
        popped = 1;
      } else kept.push(value);
    } else {
      while (
        typeof value === "number" &&
        kept.length &&
        typeof kept.at(-1) === "number" &&
        (kept.at(-1) as number) < value
      ) {
        kept.pop();
        popped++;
      }
      kept.push(value);
    }
    frames.push({
      rows: [
        {
          cells: cells(list, (j) => (j === i ? "now" : j < i ? "done" : undefined)),
          marks: { [i]: "i" },
        },
      ],
      side: { label: "Stack, top first", items: [...kept].reverse().map(show) },
      say: popped
        ? `${show(value)} takes ${String(popped)} ${popped === 1 ? "item" : "items"} off the top: they found their partner.`
        : `${show(value)} goes on top. It waits there until something later answers it.`,
    });
  });
  return { title: "A stack of what still waits", frames };
}

function buckets(list: readonly (number | string)[]): Film {
  const seen = new Map<string, number>();
  const frames = list.map((value, i): Frame => {
    const key = show(value);
    const before = seen.get(key) ?? 0;
    seen.set(key, before + 1);
    return {
      rows: [
        {
          cells: cells(list, (j) =>
            j === i ? (before ? "hit" : "now") : j < i ? "done" : undefined,
          ),
          marks: { [i]: "i" },
        },
      ],
      side: { label: "Map", items: [...seen].map(([k, v]) => `${k} → ${String(v)}`) },
      say: before
        ? `${key} is in the map already: found in one step, without looking back through the list.`
        : `${key} is new: put it into the map.`,
    };
  });
  return { title: "A map that remembers", frames };
}

function table(list: readonly number[]): Film {
  const best: number[] = [];
  const frames = list.map((value, i): Frame => {
    const before = best[i - 1];
    const now = before === undefined ? value : Math.max(value, before + value);
    best.push(now);
    return {
      rows: [
        { label: "list", cells: cells(list, (j) => (j === i ? "now" : undefined)) },
        {
          label: "best ending here",
          cells: list.map((_, j) => ({
            text: j <= i ? String(best[j]) : "",
            tone: j === i ? "now" : j === i - 1 ? "in" : j < i ? "done" : undefined,
          })),
        },
      ],
      say:
        before === undefined
          ? "The smallest question has an answer of its own: write it down."
          : `Box ${String(i)} asks only box ${String(i - 1)}: the larger of ${String(value)} alone and ${String(before)} + ${String(value)}.`,
    };
  });
  return { title: "A table filled from small to large", frames };
}

function hops(list: readonly (number | string)[]): Film {
  const frames: Frame[] = [];
  let slow = 0;
  for (let fast = 0; fast < list.length; fast += 2, slow++) {
    const [s, f] = [slow, fast];
    frames.push({
      rows: [
        {
          cells: cells(list, (j) => (j === s ? "in" : j === f ? "now" : undefined)),
          marks: s === f ? { [s]: "slow, fast" } : { [s]: "slow", [f]: "fast" },
        },
      ],
      say:
        fast === 0
          ? "Both start at the head. A node knows only the next one, so we hop."
          : "Slow took one step, fast took two. When fast is at the end, slow is in the middle.",
    });
  }
  return { title: "Hopping along the links", frames };
}

const placeTree = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const depth = Math.floor(Math.log2(i + 1));
    const first = 2 ** depth - 1;
    return { x: (i - first + 0.5) / 2 ** depth, y: depth };
  });

function heap(list: readonly number[]): Film {
  const kept: number[] = [];
  const frames: Frame[] = [];
  const at = placeTree(list.length);
  const push = (hot: number, say: string) =>
    frames.push({
      rows: [{ label: "as a list", cells: cells(kept, (j) => (j === hot ? "now" : "done")) }],
      nodes: kept.map((value, j) => ({
        text: String(value),
        tone: j === hot ? "now" : j === 0 ? "hit" : undefined,
        x: at[j]?.x ?? 0,
        y: at[j]?.y ?? 0,
      })),
      links: kept.flatMap((_, j) => (j ? [[Math.floor((j - 1) / 2), j] as [number, number]] : [])),
      say,
    });
  for (const value of list.slice(0, 9)) {
    kept.push(value);
    let i = kept.length - 1;
    push(i, `${String(value)} goes to the first free place at the bottom.`);
    while (i > 0) {
      const up = Math.floor((i - 1) / 2);
      if ((kept[up] ?? 0) <= (kept[i] ?? 0)) break;
      [kept[up], kept[i]] = [kept[i] ?? 0, kept[up] ?? 0];
      i = up;
      push(i, `It's smaller than its parent, so they swap. The smallest is always on top.`);
    }
  }
  return { title: "A heap keeps the smallest on top", frames };
}

function levels(list: readonly (number | null)[]): Film | null {
  // Rows with null for a missing child, as the problems give a tree.
  type T = { value: number; x: number; y: number; id: number; parent: number };
  const nodes: T[] = [];
  const open: { id: number; low: number; high: number; y: number }[] = [];
  const add = (value: number, low: number, high: number, y: number, parent: number) => {
    const id = nodes.length;
    nodes.push({ value, x: (low + high) / 2, y, id, parent });
    open.push({ id, low, high, y });
  };
  if (typeof list[0] !== "number") return null;
  add(list[0], 0, 1, 0, -1);
  for (let i = 1; i < list.length;) {
    const up = open.shift();
    if (!up) break;
    const mid = (up.low + up.high) / 2;
    for (const [low, high] of [
      [up.low, mid],
      [mid, up.high],
    ] as const) {
      const value = list[i++];
      if (typeof value === "number") add(value, low, high, up.y + 1, up.id);
    }
  }
  if (nodes.length > 15) return null;
  const queue = [0];
  const seen: number[] = [];
  const frames: Frame[] = [];
  while (queue.length) {
    const now = queue.shift() ?? 0;
    const children = nodes.filter((node) => node.parent === now).map((node) => node.id);
    queue.push(...children);
    frames.push({
      rows: [],
      nodes: nodes.map((node) => ({
        text: String(node.value),
        x: node.x,
        y: node.y,
        tone:
          node.id === now
            ? "now"
            : seen.includes(node.id)
              ? "done"
              : queue.includes(node.id)
                ? "in"
                : undefined,
      })),
      links: nodes.flatMap((node) =>
        node.parent >= 0 ? [[node.parent, node.id] as [number, number]] : [],
      ),
      side: { label: "Queue", items: queue.map((id) => String(nodes[id]?.value)) },
      say: `Visit ${String(nodes[now]?.value)}. ${children.length ? `Its ${children.length === 1 ? "child joins" : "children join"} the end of the queue.` : "It has no children: a leaf."}`,
    });
    seen.push(now);
  }
  return { title: "Level by level with a queue", frames };
}

function flood(grid: readonly (readonly (number | string)[])[]): Film {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const far = new Map<string, number>([["0,0", 0]]);
  let edge: [number, number][] = [[0, 0]];
  const frames: Frame[] = [];
  for (let step = 0; edge.length && step < 14; step++) {
    const now = new Set(edge.map(([r, c]) => `${String(r)},${String(c)}`));
    frames.push({
      rows: grid.map((row, r) => ({
        cells: row.map((value, c) => ({
          text: show(value),
          tone: now.has(`${String(r)},${String(c)}`)
            ? "now"
            : far.has(`${String(r)},${String(c)}`)
              ? "done"
              : undefined,
        })),
      })),
      say:
        step === 0
          ? "Start in one cell. All its neighbours are one step away."
          : `Wave ${String(step)}: every cell that is ${String(step)} ${step === 1 ? "step" : "steps"} from the start, reached together.`,
    });
    const next: [number, number][] = [];
    for (const [r, c] of edge)
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ] as const) {
        const [a, b] = [r + dr, c + dc];
        const key = `${String(a)},${String(b)}`;
        if (a < 0 || b < 0 || a >= rows || b >= cols || far.has(key)) continue;
        far.set(key, step + 1);
        next.push([a, b]);
      }
    edge = next;
  }
  return { title: "A wave that spreads over the grid", frames };
}

function split(list: readonly number[]): Film {
  const frames: Frame[] = [];
  let runs = [list.slice()];
  const row = (parts: number[][], tone: Tone, say: string) =>
    frames.push({
      rows: parts.map((part) => ({ cells: cells(part, () => tone) })),
      say,
    });
  row(runs, "in", "One question that looks too large.");
  while (runs.some((run) => run.length > 1)) {
    runs = runs.flatMap((run) =>
      run.length > 1
        ? [run.slice(0, Math.ceil(run.length / 2)), run.slice(Math.ceil(run.length / 2))]
        : [run],
    );
    row(runs, "now", "Cut each part in two: the same question, half the size.");
  }
  while (runs.length > 1) {
    const next: number[][] = [];
    for (let i = 0; i < runs.length; i += 2)
      next.push([...(runs[i] ?? []), ...(runs[i + 1] ?? [])].sort((a, b) => a - b));
    runs = next;
    row(runs, runs.length === 1 ? "hit" : "done", "Join the answers of the parts, in order.");
  }
  return { title: "Split, solve, join", frames };
}

function bits(value: number): Film {
  const text = (Math.abs(Math.trunc(value)) >>> 0).toString(2).padStart(8, "0").slice(-16);
  let ones = 0;
  const frames = [...text].map((_, k): Frame => {
    const at = text.length - 1 - k;
    if (text[at] === "1") ones++;
    return {
      rows: [
        {
          cells: [...text].map((bit, j) => ({
            text: bit,
            tone: j === at ? (bit === "1" ? "hit" : "now") : j > at ? "done" : undefined,
          })),
          marks: { [at]: `2^${String(k)}` },
        },
      ],
      side: { label: "Ones so far", items: [String(ones)] },
      say: `Bit ${String(k)} is ${text[at] ?? "0"}: \`x & 1\` reads it, \`x >> 1\` brings the next one.`,
    };
  });
  return { title: `${String(value)}, bit by bit`, frames };
}

const picked = (list: readonly number[]): Film => {
  const sorted = [...list].sort((a, b) => a - b);
  return {
    title: "Sort, then take the best that's left",
    frames: [
      {
        rows: [{ label: "as given", cells: cells(list, () => undefined) }],
        say: "In this order it's hard to say what to take first.",
      },
      ...sorted.map((value, i): Frame => ({
        rows: [
          {
            label: "sorted",
            cells: cells(sorted, (j) => (j === i ? "now" : j < i ? "done" : undefined)),
            marks: { [i]: "take?" },
          },
        ],
        say: `After sorting, ${String(value)} is the best candidate that's left. Decide once, and never come back.`,
      })),
    ],
  };
};

/** The film for one example of a problem, by the course it belongs to; null when none fits. */
export function filmFor(course: string, id: string, args: readonly JsonValue[]): Film | null {
  const first = args.find((arg) => Array.isArray(arg) || typeof arg === "string") ?? args[0];
  if (
    Array.isArray(first) &&
    first.length > 0 &&
    first.length <= 8 &&
    first.every((row) => Array.isArray(row) && row.length === (first[0] as JsonValue[]).length) &&
    (first[0] as JsonValue[]).length > 0 &&
    (first[0] as JsonValue[]).length <= 10 &&
    first.length > 1 &&
    (first[0] as JsonValue[]).length > 1
  )
    return /grid|flood|island|path|matrix|maze/.test(id) || course === "dsa_graphs"
      ? flood(first as (number | string)[][])
      : null;
  if (typeof first === "number" && course === "dsa_bits") return bits(first);
  const list: readonly (number | string)[] | null = numbers(first)
    ? first
    : words(first)
      ? first
      : typeof first === "string" && first.length > 1 && !first.includes(" ")
        ? [...first]
        : null;
  if (course === "dsa_trees" && Array.isArray(first)) return levels(first as (number | null)[]);
  if (!list || list.length > MOST) return null;
  const all = numbers(list) ? list : null;
  if (/window|longest|stretch/.test(id) && course !== "dsa_dp") return window_(list);
  switch (course) {
    case "dsa_pointers":
      return twoEnds(list);
    case "dsa_search":
      return all ? halve(all) : scan(list);
    case "dsa_stacks":
      return stack(list);
    case "dsa_hashing":
      return buckets(list);
    case "dsa_heaps":
      return all ? heap(all) : scan(list);
    case "dsa_dp":
      return all ? table(all) : scan(list);
    case "dsa_lists":
      return hops(list);
    case "dsa_recursion":
      return all ? split(all) : twoEnds(list);
    case "dsa_greedy":
      return all ? picked(all) : scan(list);
    case "dsa_arrays":
    case "dsa_advanced":
      return all && /prefix|range|between|balance|pivot|sub|runs?-/.test(id)
        ? prefix(all)
        : scan(list);
    case "dsa_strings":
      return /palin|mirror|revers/.test(id) ? twoEnds(list) : buckets(list);
    default:
      return scan(list);
  }
}
