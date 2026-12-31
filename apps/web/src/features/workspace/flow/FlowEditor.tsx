import "@xyflow/react/dist/style.css";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChangeset,
  type Node,
  type NodeChangeset,
  type NodeProps,
} from "@xyflow/react";
import {
  flowchartProblems,
  MAX_LABEL,
  MAX_NODES,
  NODE_SHAPES,
  type Flowchart,
  type FlowEdge,
  type FlowNode,
  type NodeKind,
} from "@witness/shared";
import { memo, useCallback, useId, useMemo, useState } from "react";
import { boxOf, outline } from "./geometry";

type Props = {
  chart: Flowchart | null;
  onChange: (chart: Flowchart) => void;
  /** Read-only: a lesson's given flowchart, or a submitted task. */
  readOnly: boolean;
  /** The line the editor's cursor is on, so a box can be linked to it. */
  cursorLine: number;
  /** A box was picked: light up its lines in the editor. */
  onSelect: (node: FlowNode | null) => void;
  /** Boxes lit from outside: the step being replayed. */
  active?: readonly string[];
};

type BoxData = { node: FlowNode; lit: boolean };
type BoxNode = Node<BoxData, "box">;

const KINDS: NodeKind[] = ["start", "io", "process", "decision", "end"];

/** One box in the shape of its kind, with its words, and handles to draw arrows from and to. */
const BoxView = memo(function BoxView({ data, selected }: NodeProps<BoxNode>) {
  const box = boxOf({ ...data.node, x: 0, y: 0 });
  const left = -box.w / 2;
  const top = -box.h / 2;
  return (
    <div style={{ width: box.w, height: box.h }} className="relative">
      <svg
        aria-hidden="true"
        width={box.w}
        height={box.h}
        viewBox={`${left - 1} ${top - 1} ${box.w + 2} ${box.h + 2}`}
        className="absolute inset-0 overflow-visible"
      >
        <path
          d={outline(box)}
          className={
            data.lit
              ? "fill-signal-soft stroke-signal"
              : selected
                ? "fill-canvas stroke-signal"
                : "fill-canvas stroke-ink"
          }
          strokeWidth={selected || data.lit ? 2.2 : 1.6}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center px-4 text-center text-[12px] leading-tight text-ink"
        style={{ paddingInline: data.node.kind === "decision" ? box.w * 0.2 : 14 }}
      >
        {data.node.label || <span className="text-muted">(no words)</span>}
      </span>
      {data.node.kind !== "start" && (
        <Handle type="target" position={Position.Top} className="flow-handle" />
      )}
      {data.node.kind !== "end" && (
        <Handle type="source" position={Position.Bottom} id="bottom" className="flow-handle" />
      )}
      {data.node.kind === "decision" && (
        <>
          <Handle type="source" position={Position.Left} id="left" className="flow-handle" />
          <Handle type="source" position={Position.Right} id="right" className="flow-handle" />
        </>
      )}
    </div>
  );
});

const nodeTypes = { box: BoxView };

const toNodes = (chart: Flowchart, active: readonly string[], selected: string | null): BoxNode[] =>
  chart.nodes.map((node) => {
    const box = boxOf(node);
    return {
      id: node.id,
      type: "box",
      position: { x: node.x - box.w / 2, y: node.y - box.h / 2 },
      data: { node, lit: active.includes(node.id) },
      selected: node.id === selected,
      ariaLabel: `${NODE_SHAPES[node.kind].label}: ${node.label}`,
    };
  });

const toEdges = (chart: Flowchart): Edge[] =>
  chart.edges.map((edge) => ({
    id: edge.id,
    source: edge.from,
    target: edge.to,
    type: "smoothstep",
    label: edge.label === "yes" ? "Yes" : edge.label === "no" ? "No" : undefined,
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    className: "flow-edge",
  }));

let counter = 0;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

/**
 * The flowchart beside the code. Students draw their plan here: add boxes, drag them, join them
 * with arrows, and link each box to the lines that do it. The rules a valid flowchart follows are
 * checked as they go.
 */
export function FlowEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <FlowCanvas {...props} />
    </ReactFlowProvider>
  );
}

function FlowCanvas({ chart, onChange, readOnly, cursorLine, onSelect, active = [] }: Props) {
  const current = useMemo<Flowchart>(() => chart ?? { nodes: [], edges: [] }, [chart]);
  const [selected, setSelected] = useState<string | null>(null);
  const labelId = useId();
  const nodes = useMemo(() => toNodes(current, active, selected), [current, active, selected]);
  const edges = useMemo(() => toEdges(current), [current]);
  const problems = useMemo(
    () => (current.nodes.length ? flowchartProblems(current) : []),
    [current],
  );
  const picked = current.nodes.find((node) => node.id === selected) ?? null;

  const update = useCallback((next: Flowchart) => onChange(next), [onChange]);
  const flow = useReactFlow<BoxNode, Edge>();

  const onNodesChange = useCallback(
    (changeset: NodeChangeset<BoxNode>) => {
      const changes = changeset.toArray();
      if (readOnly) {
        const pick = changes.find((change) => change.type === "select" && change.selected);
        if (pick && "id" in pick) select(pick.id);
        return;
      }
      const moved = changeset.applyTo(toNodes(current, active, selected));
      const removed = new Set(
        changes.filter((change) => change.type === "remove").map((change) => change.id),
      );
      const next: Flowchart = {
        nodes: current.nodes
          .filter((node) => !removed.has(node.id))
          .map((node) => {
            const position = moved.find((entry) => entry.id === node.id)?.position;
            if (!position) return node;
            const box = boxOf(node);
            return {
              ...node,
              x: Math.round(position.x + box.w / 2),
              y: Math.round(position.y + box.h / 2),
            };
          }),
        edges: current.edges.filter((edge) => !removed.has(edge.from) && !removed.has(edge.to)),
      };
      const pick = changes.find((change) => change.type === "select");
      if (pick && "id" in pick) select(pick.selected ? pick.id : null);
      if (changes.some((change) => change.type === "position" || change.type === "remove"))
        update(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, readOnly, active, selected, update],
  );

  const onEdgesChange = useCallback(
    (changeset: EdgeChangeset<Edge>) => {
      if (readOnly) return;
      const changes = changeset.toArray();
      const kept = changeset.applyTo(toEdges(current));
      if (changes.some((change) => change.type === "remove")) {
        update({
          ...current,
          edges: current.edges.filter((edge) => kept.some((entry) => entry.id === edge.id)),
        });
      }
    },
    [current, readOnly, update],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (
        readOnly ||
        !connection.source ||
        !connection.target ||
        connection.source === connection.target
      )
        return;
      const from = current.nodes.find((node) => node.id === connection.source);
      if (!from) return;
      const outgoing = current.edges.filter((edge) => edge.from === from.id);
      if (from.kind !== "decision" && outgoing.length >= 1) return;
      if (from.kind === "decision" && outgoing.length >= 2) return;
      // A decision's first arrow is Yes and its second No; a click on an arrow swaps them.
      const label =
        from.kind === "decision"
          ? outgoing.some((edge) => edge.label === "yes")
            ? "no"
            : "yes"
          : undefined;
      const edge: FlowEdge = label
        ? { id: newId("e"), from: from.id, to: connection.target, label }
        : { id: newId("e"), from: from.id, to: connection.target };
      update({ ...current, edges: [...current.edges, edge] });
    },
    [current, readOnly, update],
  );

  function select(id: string | null) {
    setSelected(id);
    onSelect(current.nodes.find((node) => node.id === id) ?? null);
  }

  function add(kind: NodeKind) {
    if (current.nodes.length >= MAX_NODES) return;
    const lowest = current.nodes.reduce((max, node) => Math.max(max, node.y), -70);
    const label = kind === "start" ? "Start" : kind === "end" ? "Stop" : "";
    const node: FlowNode = { id: newId("n"), kind, label, x: 240, y: lowest + 110 };
    update({ ...current, nodes: [...current.nodes, node] });
    select(node.id);
    // Bring the new box into view once it's drawn.
    setTimeout(() => void flow.fitView({ padding: "9%", maxZoom: 1, duration: 200 }), 50);
  }

  function edit(change: Partial<FlowNode>) {
    if (!picked) return;
    update({
      ...current,
      nodes: current.nodes.map((node) => (node.id === picked.id ? { ...node, ...change } : node)),
    });
  }

  function remove() {
    if (!picked) return;
    update({
      nodes: current.nodes.filter((node) => node.id !== picked.id),
      edges: current.edges.filter((edge) => edge.from !== picked.id && edge.to !== picked.id),
    });
    select(null);
  }

  const linked = picked?.lines ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      {!readOnly && (
        <div
          role="toolbar"
          aria-label="Add a box"
          className="flex shrink-0 flex-wrap gap-1 border-b border-line bg-surface p-1.5"
        >
          {KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => add(kind)}
              title={NODE_SHAPES[kind].use}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-canvas px-2 text-[0.75rem] text-ink hover:border-ink"
            >
              <KindIcon kind={kind} />
              {NODE_SHAPES[kind].label}
            </button>
          ))}
        </div>
      )}
      <div className="relative min-h-0 flex-1" aria-label="Flowchart canvas" role="group">
        <ReactFlow<BoxNode, Edge>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeClick={(_, edge) => {
            if (readOnly) return;
            const found = current.edges.find((entry) => entry.id === edge.id);
            if (!found?.label) return;
            const swapped = current.edges.map((entry) =>
              entry.from === found.from && entry.label
                ? { ...entry, label: entry.label === "yes" ? ("no" as const) : ("yes" as const) }
                : entry,
            );
            update({ ...current, edges: swapped });
          }}
          onPaneClick={() => select(null)}
          connectionMode={ConnectionMode.Loose}
          nodesDraggable={!readOnly}
          nodesConnectable={!readOnly}
          elementsSelectable
          deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
          // The canvas sits beside the code editor: it must never take Space, Shift or Ctrl from typing.
          panActivationKeyCode={null}
          selectionKeyCode={null}
          multiSelectionKeyCode={null}
          zoomActivationKeyCode={null}
          fitView
          fitViewOptions={{ padding: "9%", maxZoom: 1 }}
          minZoom={0.3}
          maxZoom={1.6}
          proOptions={{ hideAttribution: true }}
          className="flow-canvas"
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
        {current.nodes.length === 0 && (
          <p className="pointer-events-none absolute inset-x-14 top-6 text-center text-[0.8125rem] text-muted">
            {readOnly
              ? "No flowchart."
              : "Plan before you code: add a Start box, then a box for each step."}
          </p>
        )}
      </div>

      {picked && !readOnly && (
        <div className="shrink-0 border-t border-line bg-canvas p-2.5">
          <label htmlFor={labelId} className="text-[0.75rem] font-medium text-muted">
            {NODE_SHAPES[picked.kind].label}: what happens here
          </label>
          <div className="mt-1 flex gap-1.5">
            <input
              id={labelId}
              value={picked.label}
              maxLength={MAX_LABEL}
              onChange={(event) => edit({ label: event.target.value })}
              className="h-9 min-w-0 flex-1 rounded-md border border-line-strong bg-canvas px-2.5 text-[0.875rem] text-ink outline-none focus:border-ink"
              placeholder={picked.kind === "decision" ? "A yes or no question" : "In a few words"}
            />
            <button
              type="button"
              onClick={remove}
              aria-label="Remove this box"
              className="h-9 shrink-0 rounded-md border border-line-strong px-2.5 text-[0.8125rem] text-ink hover:border-signal hover:text-signal"
            >
              Remove
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.75rem] text-muted">
            <span>Lines: {linked.length ? linked.join(", ") : "none yet"}</span>
            <button
              type="button"
              onClick={() =>
                edit({
                  lines: linked.includes(cursorLine)
                    ? linked.filter((line) => line !== cursorLine)
                    : [...linked, cursorLine].sort((a, b) => a - b),
                })
              }
              className="h-7 rounded-md border border-line px-2 text-ink hover:border-ink"
            >
              {linked.includes(cursorLine)
                ? `Unlink line ${cursorLine}`
                : `Link line ${cursorLine}`}
            </button>
          </div>
        </div>
      )}

      {problems.length > 0 && !readOnly && (
        <details className="shrink-0 border-t border-line bg-surface px-3 py-2 text-[0.8125rem]">
          <summary className="cursor-pointer font-medium text-ink">
            {problems.length} {problems.length === 1 ? "thing" : "things"} to fix in the flowchart
          </summary>
          <ul className="mt-1.5 grid gap-1 text-muted">
            {problems.slice(0, 6).map((problem) => (
              <li key={`${problem.rule}-${problem.nodeIds.join()}`} className="break-words">
                {problem.message}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function KindIcon({ kind }: { kind: NodeKind }) {
  const box = boxOf({ id: kind, kind, label: "", x: 0, y: 0 });
  const scale = 22 / box.w;
  return (
    <svg
      aria-hidden="true"
      viewBox={`${-box.w / 2 - 2} ${-box.h / 2 - 2} ${box.w + 4} ${box.h + 4}`}
      className="h-3.5 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6 / scale}
    >
      <path d={outline(box)} />
    </svg>
  );
}
