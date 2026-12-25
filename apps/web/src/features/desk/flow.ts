import {
  DESK_COURSES_INFO,
  DESK_STAGES,
  type DeskCourseId,
  type DeskStageId,
} from "@witness/shared";

/** What a course needs inside this plan. The first Python course leads into Python for data. */
export function needsInside(id: DeskCourseId, wanted: ReadonlySet<DeskCourseId>): DeskCourseId[] {
  const needs: DeskCourseId[] = DESK_COURSES_INFO[id].needs.filter((need) => wanted.has(need));
  if (id === "python_ml" && wanted.has("python_zero")) needs.push("python_zero");
  // Something further back that is already reached through a nearer course needs no arrow.
  const reach = (from: DeskCourseId): Set<DeskCourseId> => {
    const seen = new Set<DeskCourseId>();
    const visit = (at: DeskCourseId) => {
      for (const need of DESK_COURSES_INFO[at].needs)
        if (!seen.has(need)) {
          seen.add(need);
          visit(need);
        }
    };
    visit(from);
    return seen;
  };
  return needs.filter((need) => !needs.some((other) => other !== need && reach(other).has(need)));
}

export type FlowNode = {
  id: DeskCourseId;
  layer: number;
  needs: DeskCourseId[];
  stage: DeskStageId;
};

/** The stage a course belongs to; it decides the shape and colour of its box. */
export const stageOf = (id: DeskCourseId): DeskStageId =>
  DESK_STAGES.find((stage) => (stage.courses as readonly DeskCourseId[]).includes(id))?.id ?? "ml";

/**
 * Places courses in layers: a course sits one step after the last thing it needs, so everything
 * in one layer can be learned in any order.
 */
export function layersOf(courses: readonly DeskCourseId[]): FlowNode[][] {
  const wanted = new Set(courses);
  const depth = new Map<DeskCourseId, number>();
  const depthOf = (id: DeskCourseId): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    const needs = needsInside(id, wanted);
    const value = needs.length ? 1 + Math.max(...needs.map(depthOf)) : 0;
    depth.set(id, value);
    return value;
  };
  courses.forEach(depthOf);
  // A course nothing leads to waits until just before the first course that uses it.
  for (const id of courses) {
    if (needsInside(id, wanted).length) continue;
    const users = courses.filter((other) => needsInside(other, wanted).includes(id));
    if (users.length)
      depth.set(id, Math.max(0, Math.min(...users.map((user) => depthOf(user))) - 1));
  }
  const layers: FlowNode[][] = [];
  for (const id of courses) {
    const layer = depth.get(id) ?? 0;
    (layers[layer] ??= []).push({
      id,
      layer,
      needs: needsInside(id, wanted),
      stage: stageOf(id),
    });
  }
  return layers.filter((layer) => layer.length > 0);
}

/** Every course before or after this one, along the arrows. */
export function lineOf(id: DeskCourseId, nodes: readonly FlowNode[]): Set<DeskCourseId> {
  const line = new Set<DeskCourseId>([id]);
  const back = (at: DeskCourseId) => {
    for (const need of nodes.find((node) => node.id === at)?.needs ?? [])
      if (!line.has(need)) {
        line.add(need);
        back(need);
      }
  };
  back(id);
  const ahead = (at: DeskCourseId) => {
    for (const node of nodes)
      if (node.needs.includes(at) && !line.has(node.id)) {
        line.add(node.id);
        ahead(node.id);
      }
  };
  ahead(id);
  return line;
}

export type Box = { x: number; y: number; w: number; h: number };

/** The outline of a box of each kind, drawn to fit `box`. */
export function outline(kind: DeskStageId, { x, y, w, h }: Box): { edge: string; detail?: string } {
  const r = 14;
  const right = x + w;
  const bottom = y + h;
  switch (kind) {
    case "zero":
    case "machine": {
      const round = Math.min(h / 2, 34);
      return {
        edge: `M${x + round},${y}H${right - round}A${round},${round} 0 0 1 ${right},${y + round}V${bottom - round}A${round},${round} 0 0 1 ${right - round},${bottom}H${x + round}A${round},${round} 0 0 1 ${x},${bottom - round}V${y + round}A${round},${round} 0 0 1 ${x + round},${y}Z`,
      };
    }
    case "foundations":
    case "linear":
      return {
        edge: `M${x + r},${y}H${right - r}L${right},${y + h / 2}L${right - r},${bottom}H${x + r}L${x},${y + h / 2}Z`,
      };
    case "data":
    case "analyst": {
      const lid = 9;
      return {
        edge: `M${x},${y + lid}A${w / 2},${lid} 0 0 1 ${right},${y + lid}V${bottom - lid}A${w / 2},${lid} 0 0 1 ${x},${bottom - lid}Z`,
        detail: `M${x},${y + lid}A${w / 2},${lid} 0 0 0 ${right},${y + lid}`,
      };
    }
    case "ml":
    case "markets": {
      const cut = 16;
      return {
        edge: `M${x + cut},${y}H${right - cut}L${right},${y + cut}V${bottom - cut}L${right - cut},${bottom}H${x + cut}L${x},${bottom - cut}V${y + cut}Z`,
      };
    }
    case "deep":
    case "branching": {
      const back = 7;
      const card = (dx: number, dy: number) =>
        `M${x + 8 + dx},${y + dy}H${right - back * 2 - 8 + dx}a8,8 0 0 1 8,8V${bottom - back * 2 - 8 + dy}a8,8 0 0 1 -8,8H${x + 8 + dx}a8,8 0 0 1 -8,-8V${y + 8 + dy}a8,8 0 0 1 8,-8Z`;
      return {
        edge: card(0, back * 2),
        detail: `M${x + back},${y + back * 2}V${y + back + 6}a6,6 0 0 1 6,-6H${right - back - 6}a6,6 0 0 1 6,6V${bottom - back - 6}a6,6 0 0 1 -6,6h-1M${x + back * 2},${y + back}V${y + 6}a6,6 0 0 1 6,-6H${right - 6}a6,6 0 0 1 6,6V${bottom - back * 2 - 6}a6,6 0 0 1 -6,6h-1`,
      };
    }
    case "llm":
    case "optimising": {
      const tail = 10;
      return {
        edge: `M${x + r},${y}H${right - r}a${r},${r} 0 0 1 ${r},${r}V${bottom - tail - r}a${r},${r} 0 0 1 -${r},${r}H${x + 44}l-12,${tail}v-${tail}H${x + r}a${r},${r} 0 0 1 -${r},-${r}V${y + r}a${r},${r} 0 0 1 ${r},-${r}Z`,
      };
    }
    case "production":
    case "lowlevel":
      return {
        edge: `M${x + 6},${y}H${right - 18}L${right},${y + h / 2}L${right - 18},${bottom}H${x + 6}a6,6 0 0 1 -6,-6V${y + 6}a6,6 0 0 1 6,-6Z`,
      };
    case "career":
    case "design": {
      const fold = 18;
      return {
        edge: `M${x + 8},${y}H${right - fold}L${right},${y + fold}V${bottom - 8}a8,8 0 0 1 -8,8H${x + 8}a8,8 0 0 1 -8,-8V${y + 8}a8,8 0 0 1 8,-8Z`,
        detail: `M${right - fold},${y}V${y + fold}H${right}`,
      };
    }
  }
}

/**
 * An arrow between two boxes: sideways inside a band, downwards to the next band. When another
 * box stands in the way of a downward arrow, it goes round the side, so it never looks as if it
 * came from the box in between.
 */
export function arrow(
  from: Box,
  to: Box,
  others: readonly Box[] = [],
  /** True when both boxes are known to be side by side, however far apart in height. */
  sideways = false,
): string {
  const gap = 5;
  const middle = to.x + to.w / 2;
  const blocked = others.some(
    (box) =>
      box !== from &&
      box !== to &&
      box.x < middle &&
      box.x + box.w > middle &&
      box.y > from.y + from.h - 2 &&
      box.y + box.h < to.y + 2,
  );
  if (blocked && !sideways) {
    const x1 = from.x + from.w / 2;
    const y1 = from.y + from.h;
    const lane = to.x - 16;
    const y2 = to.y + to.h / 2;
    return `M${x1},${y1}C${x1},${y1 + 26} ${lane},${y1 + 10} ${lane},${y1 + 46}V${y2 - 12}Q${lane},${y2} ${to.x - gap},${y2}`;
  }
  const sameBand = from.x + from.w <= to.x + 4 || to.x + to.w <= from.x + 4;
  const down = to.y > from.y + from.h - 2;
  // Boxes in the same column, or a band below: leave from the bottom and arrive at the top.
  if (!sideways && down && (!sameBand || to.y - (from.y + from.h) > 30)) {
    const x1 = from.x + from.w / 2;
    const y1 = from.y + from.h;
    const x2 = to.x + to.w / 2;
    const y2 = to.y - gap;
    const mid = (y1 + y2) / 2;
    return `M${x1},${y1}C${x1},${mid} ${x2},${mid} ${x2},${y2}`;
  }
  const forward = to.x >= from.x;
  const x1 = forward ? from.x + from.w : from.x;
  const y1 = from.y + from.h / 2;
  const x2 = forward ? to.x - gap : to.x + to.w + gap;
  const y2 = to.y + to.h / 2;
  const bend = Math.max(14, Math.abs(x2 - x1) / 2) * (forward ? 1 : -1);
  return `M${x1},${y1}C${x1 + bend},${y1} ${x2 - bend},${y2} ${x2},${y2}`;
}

/** Each kind of course has its own colour, from the palette the code editor uses. */
export const STAGE_TONE: Record<DeskStageId, string> = {
  zero: "var(--code-operator)",
  foundations: "var(--code-keyword)",
  data: "var(--code-type)",
  ml: "var(--signal)",
  deep: "var(--code-function)",
  llm: "var(--code-parameter)",
  production: "var(--success)",
  career: "var(--code-operator)",
  analyst: "var(--code-type)",
  machine: "var(--code-operator)",
  design: "var(--signal)",
  linear: "var(--code-keyword)",
  branching: "var(--code-function)",
  optimising: "var(--signal)",
  markets: "var(--success)",
  lowlevel: "var(--code-parameter)",
};

/** What a course needs and what it opens, in words, for the panel under the flow. */
export function linksOf(id: DeskCourseId, courses: readonly DeskCourseId[]) {
  const nodes = layersOf(courses).flat();
  const title = (other: DeskCourseId) => DESK_COURSES_INFO[other].title;
  return {
    needs: (nodes.find((node) => node.id === id)?.needs ?? []).map(title),
    opens: nodes.filter((node) => node.needs.includes(id)).map((node) => title(node.id)),
    stage: DESK_STAGES.find((stage) => stage.id === stageOf(id))?.title ?? "",
  };
}

/** The small picture on a box, by the kind of course; drawn on a 24 by 24 grid. */
export const STAGE_ICON: Record<DeskStageId, string> = {
  zero: "M4 6l5 5-5 5M12 17h7",
  foundations: "M5 5h14M9 5v14M15 5v11a3 3 0 0 0 3 3",
  data: "M4 19V11M10 19V5M16 19v-6M21 19H3",
  ml: "M4 18L20 6M7 9h.01M11 7h.01M13 16h.01M18 13h.01",
  deep: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  llm: "M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z",
  production: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  career: "M4 8h16v11H4zM9 8V5h6v3",
  analyst: "M4 4h16v16H4zM4 10h16M10 4v16",
  machine: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  design: "M4 5h7v5H4zM13 14h7v5h-7zM7.5 10v6.500H13M16.500 14V7.500H11",
  linear: "M3 9h18v6H3zM9 9v6M15 9v6",
  branching:
    "M12 5v4M12 9l-6 5M12 9l6 5M12 3h.01M6 17h.01M18 17h.01M4 16h4v4H4zM16 16h4v4h-4zM10 2h4v4h-4z",
  optimising: "M4 19l5-6 4 3 7-10M15 6h5v5",
  markets: "M7 4v4M7 15v5M5 8h4v7H5zM16 3v3M16 13v5M14 6h4v7h-4z",
  lowlevel: "M8 6l-5 6 5 6M16 6l5 6-5 6M13 4l-2 16",
};
