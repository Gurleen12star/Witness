import type { Flowchart, FlowEdge, FlowNode } from "@witness/shared";

/**
 * Sizes, outlines and arrow routes for flowchart boxes, shared by the drawing in lessons and the
 * editor beside the code. A node's x and y are its centre.
 */
export type Box = { node: FlowNode; w: number; h: number; lines: string[] };

const CHAR = 7.1;
const MAX_LINE = 22;

/** Splits a label into at most two lines near the middle, at a space. */
export function wrapLabel(label: string): string[] {
  if (label.length <= MAX_LINE) return [label];
  const middle = Math.floor(label.length / 2);
  let cut = -1;
  for (let offset = 0; offset < middle; offset += 1) {
    if (label[middle - offset] === " ") {
      cut = middle - offset;
      break;
    }
    if (label[middle + offset] === " ") {
      cut = middle + offset;
      break;
    }
  }
  return cut === -1 ? [label] : [label.slice(0, cut), label.slice(cut + 1)];
}

export function boxOf(node: FlowNode): Box {
  const lines = wrapLabel(node.label);
  const longest = Math.max(...lines.map((line) => line.length));
  const text = longest * CHAR;
  if (node.kind === "decision") {
    return {
      node,
      lines,
      w: Math.max(130, Math.min(230, text * 1.45 + 36)),
      h: lines.length > 1 ? 82 : 64,
    };
  }
  const pad = node.kind === "io" ? 44 : 32;
  return {
    node,
    lines,
    w: Math.max(104, Math.min(210, text + pad)),
    h: lines.length > 1 ? 52 : 38,
  };
}

/** The outline of a box as an SVG path, in the shape its kind takes. */
export function outline({ node, w, h }: Box): string {
  const left = node.x - w / 2;
  const top = node.y - h / 2;
  const right = left + w;
  const bottom = top + h;
  switch (node.kind) {
    case "start":
    case "end": {
      const r = h / 2;
      return `M${left + r} ${top}H${right - r}A${r} ${r} 0 0 1 ${right - r} ${bottom}H${left + r}A${r} ${r} 0 0 1 ${left + r} ${top}Z`;
    }
    case "process":
      return `M${left + 4} ${top}H${right - 4}Q${right} ${top} ${right} ${top + 4}V${bottom - 4}Q${right} ${bottom} ${right - 4} ${bottom}H${left + 4}Q${left} ${bottom} ${left} ${bottom - 4}V${top + 4}Q${left} ${top} ${left + 4} ${top}Z`;
    case "io":
      return `M${left + 14} ${top}H${right}L${right - 14} ${bottom}H${left}Z`;
    case "decision":
      return `M${node.x} ${top}L${right} ${node.y}L${node.x} ${bottom}L${left} ${node.y}Z`;
  }
}

export type Route = { edge: FlowEdge; d: string; label?: { text: string; x: number; y: number } };

/**
 * Arrow paths with right angles: down from the bottom of a box into the top of the next, out of a
 * decision's side when its branch sits to that side, and round the right for a loop back up.
 */
export function routes(
  chart: Flowchart,
  boxes: Map<string, Box>,
): { routes: Route[]; loops: number } {
  const rightmost = Math.max(...[...boxes.values()].map((box) => box.node.x + box.w / 2));
  let loops = 0;
  const list = chart.edges.flatMap((edge) => {
    const from = boxes.get(edge.from);
    const to = boxes.get(edge.to);
    if (!from || !to) return [];
    const a = from.node;
    const b = to.node;
    const label = edge.label === "yes" ? "Yes" : edge.label === "no" ? "No" : undefined;
    const bottomA = a.y + from.h / 2;
    const topB = b.y - to.h / 2;
    let d: string;
    let at: { x: number; y: number };
    if (b.y - to.h / 2 <= a.y) {
      // Back up the chart: a loop. Out of the right side, round and into the target's right.
      loops += 1;
      const lane = rightmost + 28 * loops;
      const startX = a.x + from.w / 2;
      const endX = b.x + to.w / 2;
      d = `M${startX} ${a.y}H${lane}V${b.y}H${endX}`;
      at = { x: startX + 14, y: a.y - 7 };
    } else if (a.kind === "decision" && Math.abs(b.x - a.x) > 4) {
      // A branch to one side: out of the diamond's corner on that side, then down.
      const side = Math.sign(b.x - a.x);
      const startX = a.x + (side * from.w) / 2;
      d = `M${startX} ${a.y}H${b.x}V${topB}`;
      at = { x: startX + side * 16, y: a.y - 8 };
    } else if (Math.abs(b.x - a.x) <= 4) {
      d = `M${a.x} ${bottomA}V${topB}`;
      at = { x: a.x + 14, y: bottomA + 14 };
    } else {
      // Rejoining the main line from a side branch: down, across, then down into the box.
      const mid = topB - 18;
      d = `M${a.x} ${bottomA}V${mid}H${b.x}V${topB}`;
      at = { x: a.x + 14, y: bottomA + 14 };
    }
    return [label ? { edge, d, label: { text: label, ...at } } : { edge, d }];
  });
  return { routes: list, loops };
}

/** The area the drawing needs, with a margin. */
export function extent(boxes: Box[], loops: number) {
  const left = Math.min(...boxes.map((box) => box.node.x - box.w / 2)) - 16;
  const right = Math.max(...boxes.map((box) => box.node.x + box.w / 2)) + 16 + loops * 28;
  const top = Math.min(...boxes.map((box) => box.node.y - box.h / 2)) - 12;
  const bottom = Math.max(...boxes.map((box) => box.node.y + box.h / 2)) + 12;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/** A sentence describing the chart for screen readers. */
export function describe(chart: Flowchart): string {
  return chart.nodes.map((node) => node.label).join(", then ");
}
