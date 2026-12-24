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
export type Layout = { boxes: Placed[]; lines: Line[]; width: number; height: number };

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

export function layoutDiagram(
  nodes: readonly DiagramNode[],
  edges: readonly DiagramEdge[],
  across: boolean,
): Layout {
  const { layer, back } = layersOf(nodes, edges);
  const rows: Placed[][] = [];
  for (const node of nodes) {
    const lines = wrapText(node.text, across ? 17 : 20);
    const longest = Math.max(...lines.map((line) => line.length));
    const slant = node.shape === "choice" ? 1.35 : 1;
    const w = Math.max(112, longest * 8.1 + 30) * slant;
    const h = Math.max(46, lines.length * LINE + 24) * (node.shape === "choice" ? 1.5 : 1);
    (rows[layer.get(node.id) ?? 0] ??= []).push({ ...node, x: 0, y: 0, w, h, lines });
  }
  const layers = rows.filter(Boolean);
  // Boxes stand near the middle of what leads to them, so fewer arrows cross.
  const slot = new Map<string, number>();
  layers.forEach((row, at) => {
    if (at > 0) {
      const pull = (box: Placed) => {
        const from = edges.filter((edge) => edge.to === box.id && slot.has(edge.from));
        return from.length
          ? from.reduce((sum, edge) => sum + (slot.get(edge.from) ?? 0), 0) / from.length
          : 0.5;
      };
      const order = new Map(row.map((box) => [box.id, pull(box)]));
      row.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
    row.forEach((box, i) => slot.set(box.id, (i + 1) / (row.length + 1)));
  });
  const side = back.size ? 46 : 0;
  const gapMain = edges.some((edge) => edge.label) ? 62 : 44;
  const gapCross = 22;
  const crossOf = (row: Placed[]) =>
    row.reduce((sum, box) => sum + (across ? box.h : box.w), 0) + gapCross * (row.length - 1);
  const cross = Math.max(...layers.map(crossOf));
  let main = 8;
  for (const row of layers) {
    const deep = Math.max(...row.map((box) => (across ? box.w : box.h)));
    let at = (cross - crossOf(row)) / 2 + 8;
    for (const box of row) {
      if (across) {
        box.x = main + (deep - box.w) / 2;
        box.y = at;
        at += box.h + gapCross;
      } else {
        box.y = main + (deep - box.h) / 2;
        box.x = at;
        at += box.w + gapCross;
      }
    }
    main += deep + gapMain;
  }
  main -= gapMain;
  const boxes = layers.flat();
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const lines = edges.flatMap((edge): Line[] => {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) return [];
    if (back.has(edge)) {
      // A loop goes back around the outside.
      const out = cross + 8 + side * 0.62;
      if (across) {
        const [x1, x2] = [a.x + a.w / 2, b.x + b.w / 2];
        const path = `M${x1} ${a.y + a.h}C${x1} ${out + 14} ${x1} ${out} ${x1 - 24} ${out}H${x2 + 24}C${x2} ${out} ${x2} ${out + 14} ${x2} ${b.y + b.h}`;
        return [{ ...edge, path, tx: (x1 + x2) / 2, ty: out - 6 }];
      }
      const [y1, y2] = [a.y + a.h / 2, b.y + b.h / 2];
      const path = `M${a.x + a.w} ${y1}C${out + 14} ${y1} ${out} ${y1} ${out} ${y1 - 24}V${y2 + 24}C${out} ${y2} ${out + 14} ${y2} ${b.x + b.w} ${y2}`;
      return [{ ...edge, path, tx: out - 6, ty: (y1 + y2) / 2 }];
    }
    if (across) {
      const [x1, y1, x2, y2] = [a.x + a.w, a.y + a.h / 2, b.x, b.y + b.h / 2];
      const mid = (x1 + x2) / 2;
      return [
        {
          ...edge,
          path: `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`,
          tx: mid,
          ty: (y1 + y2) / 2 - 7,
        },
      ];
    }
    const [x1, y1, x2, y2] = [a.x + a.w / 2, a.y + a.h, b.x + b.w / 2, b.y];
    const mid = (y1 + y2) / 2;
    return [
      {
        ...edge,
        path: `M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`,
        tx: (x1 + x2) / 2,
        ty: mid + 4,
      },
    ];
  });
  const [long, wide] = [main + 8, cross + 16 + side];
  return { boxes, lines, width: across ? long : wide, height: across ? wide : long };
}
