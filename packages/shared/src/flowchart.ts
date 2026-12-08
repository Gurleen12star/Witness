/**
 * Flowcharts in the standard shapes a practical file uses, and the rules every flowchart must
 * follow. The website checks them as the student draws; the server checks them again on submit.
 */

export const NODE_KINDS = ["start", "end", "io", "process", "decision"] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

/** The shape and the word for each kind of step. */
export const NODE_SHAPES: Record<NodeKind, { shape: string; label: string; use: string }> = {
  start: { shape: "oval", label: "Start", use: "Where the program begins" },
  end: { shape: "oval", label: "Stop", use: "Where the program ends" },
  io: { shape: "parallelogram", label: "Input or output", use: "Reading or printing a value" },
  process: { shape: "rectangle", label: "Process", use: "A calculation or an assignment" },
  decision: { shape: "diamond", label: "Decision", use: "A yes-or-no question" },
};

export type FlowNode = {
  id: string;
  kind: NodeKind;
  label: string;
  x: number;
  y: number;
  /** The lines of code this box stands for (1-based), for linking and replay. */
  lines?: number[];
};

export type FlowEdge = {
  id: string;
  from: string;
  to: string;
  /** Exits of a decision are labelled. */
  label?: "yes" | "no";
};

export type Flowchart = { nodes: FlowNode[]; edges: FlowEdge[] };

export const MAX_NODES = 60;
export const MAX_LABEL = 80;

/** One broken rule, with the boxes it concerns so the editor can point at them. */
export type FlowProblem = { rule: FlowRule; message: string; nodeIds: string[] };

export type FlowRule =
  | "one-start"
  | "one-end"
  | "labels"
  | "start-exit"
  | "end-no-exit"
  | "decision-exits"
  | "single-exit"
  | "reachable"
  | "reaches-end"
  | "dangling-edge"
  | "too-big";

/**
 * Every rule a flowchart breaks, in plain words. An empty list means it follows them all:
 * one Start, one Stop, every box labelled, every decision with a Yes and a No exit, every other
 * box with one way out, and every box on a path from Start to Stop.
 */
export function flowchartProblems(chart: Flowchart): FlowProblem[] {
  const problems: FlowProblem[] = [];
  const add = (rule: FlowRule, message: string, nodeIds: string[] = []) =>
    problems.push({ rule, message, nodeIds });

  if (chart.nodes.length > MAX_NODES) {
    add("too-big", `A flowchart can have at most ${MAX_NODES} boxes.`);
    return problems;
  }
  const ids = new Set(chart.nodes.map((node) => node.id));
  const starts = chart.nodes.filter((node) => node.kind === "start");
  const ends = chart.nodes.filter((node) => node.kind === "end");

  if (starts.length !== 1) {
    add(
      "one-start",
      starts.length === 0 ? "Add a Start oval." : "Keep just one Start oval.",
      starts.map((node) => node.id),
    );
  }
  if (ends.length !== 1) {
    add(
      "one-end",
      ends.length === 0 ? "Add a Stop oval." : "Keep just one Stop oval.",
      ends.map((node) => node.id),
    );
  }
  const unlabelled = chart.nodes.filter(
    (node) => node.kind !== "start" && node.kind !== "end" && node.label.trim() === "",
  );
  if (unlabelled.length > 0) {
    add(
      "labels",
      "Write what each box does.",
      unlabelled.map((node) => node.id),
    );
  }

  const dangling = chart.edges.filter((edge) => !ids.has(edge.from) || !ids.has(edge.to));
  if (dangling.length > 0) add("dangling-edge", "An arrow points at a box that isn't there.");

  const exits = new Map<string, { to: string; label?: "yes" | "no" | undefined }[]>();
  for (const edge of chart.edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) continue;
    exits.set(edge.from, [...(exits.get(edge.from) ?? []), { to: edge.to, label: edge.label }]);
  }

  for (const node of chart.nodes) {
    const out = exits.get(node.id) ?? [];
    if (node.kind === "end") {
      if (out.length > 0) add("end-no-exit", "Nothing comes after Stop.", [node.id]);
    } else if (node.kind === "decision") {
      const labels = out.map((exit) => exit.label).sort();
      if (out.length !== 2 || labels[0] !== "no" || labels[1] !== "yes") {
        add("decision-exits", `"${node.label || "A decision"}" needs one Yes and one No arrow.`, [
          node.id,
        ]);
      }
    } else if (out.length !== 1) {
      add(
        node.kind === "start" ? "start-exit" : "single-exit",
        out.length === 0
          ? `"${labelOf(node)}" needs an arrow to the next step.`
          : `"${labelOf(node)}" can only lead to one next step.`,
        [node.id],
      );
    }
  }

  const start = starts[0];
  if (start) {
    const reached = walk(start.id, (id) => (exits.get(id) ?? []).map((exit) => exit.to));
    const lost = chart.nodes.filter((node) => !reached.has(node.id));
    if (lost.length > 0) {
      add(
        "reachable",
        "Some boxes can't be reached from Start.",
        lost.map((node) => node.id),
      );
    }
  }
  const end = ends[0];
  if (end) {
    const into = new Map<string, string[]>();
    for (const edge of chart.edges) into.set(edge.to, [...(into.get(edge.to) ?? []), edge.from]);
    const leads = walk(end.id, (id) => into.get(id) ?? []);
    const stuck = chart.nodes.filter((node) => !leads.has(node.id));
    if (stuck.length > 0) {
      add(
        "reaches-end",
        "Some boxes never lead to Stop.",
        stuck.map((node) => node.id),
      );
    }
  }
  return problems;
}

const labelOf = (node: FlowNode) => node.label.trim() || NODE_SHAPES[node.kind].label;

function walk(from: string, next: (id: string) => string[]): Set<string> {
  const seen = new Set<string>([from]);
  const queue = [from];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    for (const to of next(id)) {
      if (!seen.has(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return seen;
}

/** Reads a flowchart sent by a browser: the right shape, sane sizes, or null. */
export function readFlowchart(input: unknown): Flowchart | null {
  if (!isRecord(input) || !Array.isArray(input.nodes) || !Array.isArray(input.edges)) return null;
  if (input.nodes.length > MAX_NODES || input.edges.length > MAX_NODES * 3) return null;
  const nodes: FlowNode[] = [];
  for (const raw of input.nodes) {
    if (!isRecord(raw)) return null;
    const { id, kind, label, x, y, lines } = raw;
    if (typeof id !== "string" || id.length === 0 || id.length > 40) return null;
    if (typeof kind !== "string" || !(NODE_KINDS as readonly string[]).includes(kind)) return null;
    if (typeof label !== "string" || label.length > MAX_LABEL) return null;
    if (!isFiniteNumber(x) || !isFiniteNumber(y)) return null;
    const node: FlowNode = { id, kind: kind as NodeKind, label, x, y };
    if (lines !== undefined) {
      if (!Array.isArray(lines) || lines.length > 200) return null;
      if (!lines.every((line) => Number.isInteger(line) && (line as number) > 0)) return null;
      node.lines = lines as number[];
    }
    nodes.push(node);
  }
  const edges: FlowEdge[] = [];
  for (const raw of input.edges) {
    if (!isRecord(raw)) return null;
    const { id, from, to, label } = raw;
    if (typeof id !== "string" || typeof from !== "string" || typeof to !== "string") return null;
    if (id.length > 80 || from.length > 40 || to.length > 40) return null;
    if (label !== undefined && label !== "yes" && label !== "no") return null;
    edges.push(label ? { id, from, to, label } : { id, from, to });
  }
  return { nodes, edges };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** The flowchart's boxes that stand for a line of code, for highlighting during replay. */
export const nodesForLine = (chart: Flowchart, line: number): string[] =>
  chart.nodes.filter((node) => node.lines?.includes(line)).map((node) => node.id);
