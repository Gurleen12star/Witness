import type { DiagramEdge, DiagramNode } from "@witness/shared";

/** Where each box of a diagram goes: a layered layout, worked out from the arrows alone. */
export type Placed = DiagramNode & {
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
};
export type Line = DiagramEdge & { path: string; tx: number; ty: number };
export type Layout = {
  boxes: Placed[];
  lines: Line[];
  /** Where the picture begins: a little before 0 when words stand out on the left. */
  left: number;
  width: number;
  height: number;
};

const LINE = 19;
/** A box is never narrower than its longest word. */
export function wrapText(text: string, room: number): string[] {
  const out: string[] = [];
  for (const word of text.split(" ")) {
    const last = out.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= room)
      out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}

/** The layer of each box: one more than the furthest box before it; loops back don't count. */
export function layersOf(nodes: readonly DiagramNode[], edges: readonly DiagramEdge[]) {
  const layer = new Map(nodes.map((node) => [node.id, 0]));
  const next = new Map(
    nodes.map((node) => [node.id, edges.filter((edge) => edge.from === node.id)]),
  );
  const back = new Set<DiagramEdge>();
  const state = new Map<string, "open" | "done">();
  const walk = (id: string) => {
    state.set(id, "open");
    for (const edge of next.get(id) ?? []) {
      if (state.get(edge.to) === "open") back.add(edge);
      else if (!state.has(edge.to)) walk(edge.to);
    }
    state.set(id, "done");
  };
  for (const node of nodes) if (!state.has(node.id)) walk(node.id);
  // As many rounds as there are boxes always settle a graph without loops.
  for (let round = 0; round < nodes.length; round++)
    for (const edge of edges) {
      if (back.has(edge)) continue;
      const at = (layer.get(edge.from) ?? 0) + 1;
      if (at > (layer.get(edge.to) ?? 0)) layer.set(edge.to, at);
    }
  return { layer, back };
}

/** A box's place in a row, or a long arrow's: an arrow passes a row as if it were a thin box. */
type Spot = { id: string; box: Placed | null; size: number; deep: number; mid: number };
/** An arrow's way, row by row; `back` ones run against the reading direction. */
type Way = { edge: DiagramEdge; spots: Spot[]; back: boolean };

const GAP = 24;
const LETTER = 7;
const labelWidth = (label: string | undefined) => (label ? label.length * LETTER + 10 : 0);

/** Puts the spots of a row as near to where they'd like to be as their sizes and order allow. */
function settle(row: Spot[], wish: (spot: Spot) => number) {
  // Without their sizes, "in order and apart" is just "never smaller than the one before".
  const shift: number[] = [];
  row.reduce((sum, spot, at) => {
    const before = row[at - 1];
    const next = before ? sum + before.size / 2 + GAP + spot.size / 2 : 0;
    shift.push(next);
    return next;
  }, 0);
  const pools: { sum: number; count: number }[] = [];
  row.forEach((spot, at) => {
    pools.push({ sum: wish(spot) - (shift[at] ?? 0), count: 1 });
    for (;;) {
      const [a, b] = [pools.at(-2), pools.at(-1)];
      if (!a || !b || a.sum / a.count <= b.sum / b.count) break;
      pools.splice(-2, 2, { sum: a.sum + b.sum, count: a.count + b.count });
    }
  });
  let at = 0;
  for (const pool of pools)
    for (let i = 0; i < pool.count; i++, at++) {
      const spot = row[at];
      if (spot) spot.mid = pool.sum / pool.count + (shift[at] ?? 0);
    }
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** How often the arrows between two rows cross. */
function crossings(links: readonly (readonly [Spot, Spot])[], order: Map<Spot, number>) {
  let count = 0;
  links.forEach(([a, b], i) =>
    links.slice(i + 1).forEach(([c, d]) => {
      const left = (order.get(a) ?? 0) - (order.get(c) ?? 0);
      const right = (order.get(b) ?? 0) - (order.get(d) ?? 0);
      if (left * right < 0) count++;
    }),
  );
  return count;
}

export function layoutDiagram(
  nodes: readonly DiagramNode[],
  edges: readonly DiagramEdge[],
  across: boolean,
): Layout {
  const { layer, back } = layersOf(nodes, edges);
  const rows: Spot[][] = [];
  const spotOf = new Map<string, Spot>();
  const put = (at: number, spot: Spot) => {
    (rows[at] ??= []).push(spot);
    return spot;
  };
  for (const node of nodes) {
    const lines = wrapText(node.text, across ? 17 : 20);
    const longest = Math.max(...lines.map((line) => line.length));
    const choice = node.shape === "choice";
    const w = Math.max(112, longest * 8.1 + 30) * (choice ? 1.35 : 1);
    const h = Math.max(46, lines.length * LINE + 24) * (choice ? 1.5 : 1);
    const box: Placed = { ...node, x: 0, y: 0, w, h, lines };
    const [size, deep] = across ? [h, w] : [w, h];
    spotOf.set(node.id, put(layer.get(node.id) ?? 0, { id: node.id, box, size, deep, mid: 0 }));
  }
  const ways = edges.flatMap((edge, number): Way[] => {
    const [a, b] = [spotOf.get(edge.from), spotOf.get(edge.to)];
    if (!a || !b) return [];
    if (back.has(edge)) return [{ edge, spots: [a, b], back: true }];
    const spots = [a];
    for (let at = (layer.get(edge.from) ?? 0) + 1; at < (layer.get(edge.to) ?? 0); at++)
      spots.push(put(at, { id: `${number}:${at}`, box: null, size: 10, deep: 0, mid: 0 }));
    return [{ edge, spots: [...spots, b], back: false }];
  });

  // Which spots of neighbouring rows are joined.
  const links = ways.flatMap(({ spots, back: loop }) =>
    loop ? [] : spots.slice(1).map((spot, at) => [spots[at] as Spot, spot] as const),
  );
  const above = (spot: Spot) => links.filter(([, b]) => b === spot).map(([a]) => a);
  const below = (spot: Spot) => links.filter(([a]) => a === spot).map(([, b]) => b);

  // The order within a row: near what each is joined with, for the fewest crossings found.
  const place = new Map<Spot, number>();
  const note = (row: Spot[]) =>
    row.forEach((spot, at) => place.set(spot, (at + 1) / (row.length + 1)));
  rows.forEach(note);
  let best = rows.map((row) => [...row]);
  let fewest = crossings(links, place);
  for (let sweep = 0; sweep < 8 && fewest > 0; sweep++) {
    const down = sweep % 2 === 0;
    for (const row of down ? rows : [...rows].reverse()) {
      const pull = new Map(
        row.map((spot) => {
          const near = (down ? above(spot) : below(spot)).map((other) => place.get(other) ?? 0);
          return [spot, near.length ? mean(near) : (place.get(spot) ?? 0)];
        }),
      );
      row.sort((a, b) => (pull.get(a) ?? 0) - (pull.get(b) ?? 0));
      note(row);
    }
    const now = crossings(links, place);
    if (now < fewest) {
      fewest = now;
      best = rows.map((row) => [...row]);
    }
  }

  // Where they stand: as straight under each other as their sizes allow.
  for (const row of best) settle(row, () => 0);
  for (let round = 0; round < 12; round++)
    for (const row of round % 2 ? [...best].reverse() : best)
      settle(row, (spot) => {
        const near = [...above(spot), ...below(spot)];
        return near.length ? mean(near.map((other) => other.mid)) : spot.mid;
      });
  const all = best.flat();
  const first = Math.min(...all.map((spot) => spot.mid - spot.size / 2));
  for (const spot of all) spot.mid += 8 - first;
  const cross = Math.max(...all.map((spot) => spot.mid + spot.size / 2));

  // The gaps between the rows hold the arrows' bends and their words.
  const rowOf = new Map(best.flatMap((row, at) => row.map((spot) => [spot, at] as const)));
  const loops = ways.filter((way) => way.back);
  const starts: number[] = [];
  const ends: number[] = [];
  let main = 8 + (loops.some(({ spots }) => rowOf.get(spots[1] as Spot) === 0) ? 24 : 0);
  best.forEach((row, at) => {
    const deep = Math.max(...row.map((spot) => spot.deep));
    starts.push(main);
    ends.push(main + deep);
    const said = ways
      .filter((way) => !way.back && rowOf.get(way.spots[0] as Spot) === at)
      .map((way) => labelWidth(way.edge.label));
    const longest = Math.max(0, ...said);
    const words = across ? longest + 14 : longest ? 60 : 0;
    const leaving = loops.some(({ spots }) => rowOf.get(spots[0] as Spot) === at);
    const coming = loops.some(({ spots }) => rowOf.get(spots[1] as Spot) === at + 1);
    main += deep + Math.max(44, words) + (leaving ? 20 : 0) + (coming ? 12 : 0);
  });
  for (const [spot, at] of rowOf) {
    if (!spot.box) continue;
    const [from, to] = [starts[at] ?? 0, ends[at] ?? 0];
    const lead = (from + to - spot.deep) / 2;
    if (across) [spot.box.x, spot.box.y] = [lead, spot.mid - spot.size / 2];
    else [spot.box.x, spot.box.y] = [spot.mid - spot.size / 2, lead];
  }

  /** A point, from how far along and how far across it is. */
  const xy = (along: number, aside: number) => (across ? `${along} ${aside}` : `${aside} ${along}`);
  type Mark = { x: number; y: number; half: number };
  const marks: Mark[] = [];
  /** The first of some places where a label covers no other. */
  const free = (label: string | undefined, places: { x: number; y: number }[]) => {
    const half = labelWidth(label) / 2;
    const clear = places.find(({ x, y }) =>
      marks.every((mark) => Math.abs(mark.y - y) >= 15 || Math.abs(mark.x - x) >= half + mark.half),
    );
    const spot = clear ?? places[0] ?? { x: 0, y: 0 };
    if (label) marks.push({ ...spot, half });
    return spot;
  };
  const startOf = (spot: Spot) => {
    const at = rowOf.get(spot) ?? 0;
    return ((starts[at] ?? 0) + (ends[at] ?? 0) - spot.deep) / 2;
  };
  /** Through some corners, each turned in a small curve. */
  const bend = (corners: readonly (readonly [number, number])[]) => {
    const toward = (a: readonly [number, number], b: readonly [number, number]) => {
      const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const t = Math.min(8, far / 2) / far;
      return xy(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
    };
    return corners
      .map((corner, at) => {
        const [before, next] = [corners[at - 1], corners[at + 1]];
        if (!before) return `M${xy(...corner)}`;
        return next
          ? `L${toward(corner, before)}Q${xy(...corner)} ${toward(corner, next)}`
          : `L${xy(...corner)}`;
      })
      .join("");
  };
  let lane = cross + 20;
  /** Loops with nothing written on them share a way back to the same box. */
  const shared = new Map<Spot, number>();
  const lines = ways.map(({ edge, spots, back: loop }): Line => {
    const [a, b] = [spots[0] as Spot, spots.at(-1) as Spot];
    const row = (spot: Spot) => rowOf.get(spot) ?? 0;
    if (loop) {
      // Out of its box, along the gap to the outside, back past every row, and in from the front.
      const out = (ends[row(a)] ?? 0) + 16;
      const into = (starts[row(b)] ?? 0) - 18;
      const known = edge.label ? undefined : shared.get(b);
      const mine = known ?? lane;
      if (known === undefined) lane += 18;
      if (!edge.label) shared.set(b, mine);
      const path = bend([
        [startOf(a) + a.deep, a.mid],
        [out, a.mid],
        [out, mine],
        [into, mine],
        [into, b.mid],
        [startOf(b), b.mid],
      ]);
      const aside = Math.max((a.mid + mine) / 2, a.mid + labelWidth(edge.label) / 2 + 4);
      const { x, y } = free(edge.label, [
        ...(across
          ? [{ x: (out + into) / 2, y: mine - 6 }]
          : [
              { x: aside, y: out - 5 },
              { x: aside, y: out + 14 },
            ]),
      ]);
      return { ...edge, path, tx: x, ty: y };
    }
    let path = `M${xy(startOf(a) + a.deep, a.mid)}`;
    spots.slice(1).forEach((spot, at) => {
      const before = spots[at] as Spot;
      const leave = ends[row(before)] ?? 0;
      const reach = starts[row(spot)] ?? 0;
      const half = (leave + reach) / 2;
      path += `L${xy(leave, before.mid)}C${xy(half, before.mid)} ${xy(half, spot.mid)} ${xy(reach, spot.mid)}`;
    });
    // A stretch of no length would leave the arrow's head without a direction.
    if (startOf(b) - (starts[row(b)] ?? 0) > 1) path += `L${xy(startOf(b), b.mid)}`;
    const next = spots[1] as Spot;
    const [leave, reach] = [ends[row(a)] ?? 0, starts[row(next)] ?? 0];
    const along = (t: number) => {
      const u = 1 - t;
      const far = leave * u ** 3 + 1.5 * (leave + reach) * (u * u * t + u * t * t) + reach * t ** 3;
      const aside = a.mid * (u ** 3 + 3 * u * u * t) + next.mid * (3 * u * t * t + t ** 3);
      return across ? { x: (leave + reach) / 2, y: aside - 7 } : { x: aside, y: far + 4 };
    };
    const { x, y } = free(edge.label, [0.5, 0.65, 0.35, 0.78, 0.25, 0.9, 0.14].map(along));
    return { ...edge, path, tx: x, ty: y };
  });

  const boxes = [...spotOf.values()].flatMap((spot) => (spot.box ? [spot.box] : []));
  const last = ends.at(-1) ?? 0;
  const long =
    last +
    8 +
    (loops.some(({ spots }) => rowOf.get(spots[0] as Spot) === best.length - 1) ? 16 : 0);
  const wide = (loops.length ? lane - 10 : cross) + 8;
  const right = Math.max(0, ...marks.map((mark) => mark.x + mark.half));
  const left = Math.min(0, ...marks.map((mark) => mark.x - mark.half));
  const low = Math.max(0, ...marks.map((mark) => mark.y + 8));
  return {
    boxes,
    lines,
    left,
    width: Math.max(across ? long : wide, right) - left,
    height: Math.max(across ? wide : long, low),
  };
}
