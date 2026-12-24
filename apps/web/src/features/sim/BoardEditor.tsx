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
  reviewBoard,
  type Board,
  type BoardEdge,
  type BoardKind,
  type BoardNeed,
  type BoardNode,
} from "@witness/shared";
import {
  createContext,
  memo,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { readAppliedTheme, subscribeToTheme } from "@/lib/theme";
import { primaryButton, quietButton } from "../ai/styles";
import { freshId } from "./session";

/** The whiteboard: boxes of nine kinds, joined with arrows, checked for the parts a design needs. */

const KINDS: Record<BoardKind, { label: string; icon: string }> = {
  user: { label: "Person", icon: "M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4 17a6 6 0 0 1 12 0" },
  app: { label: "Your code", icon: "m7 6-4 4 4 4M13 6l4 4-4 4" },
  model: { label: "Model", icon: "M10 2.5 12 8l5.5 2L12 12l-2 5.5L8 12l-5.5-2L8 8z" },
  tool: {
    label: "Tool",
    icon: "M12.5 3.5a4 4 0 0 0-4 5.4L3 14.4 5.6 17l5.5-5.5a4 4 0 0 0 5.4-4L14 9.5 10.5 6z",
  },
  memory: { label: "Memory", icon: "M5 3h10v14l-5-3-5 3z" },
  data: {
    label: "Data",
    icon: "M4 5c0-1.2 2.7-2 6-2s6 .8 6 2-2.7 2-6 2-6-.8-6-2v10c0 1.2 2.7 2 6 2s6-.8 6-2V5M4 10c0 1.2 2.7 2 6 2s6-.8 6-2",
  },
  check: {
    label: "Rule or limit",
    icon: "M10 2.5 16 5v5c0 4-2.7 6.5-6 7.5-3.3-1-6-3.5-6-7.500V5zM7.5 10l2 2 3.5-4",
  },
  human: {
    label: "Human step",
    icon: "M7 9.500V5a1.3 1.3 0 0 1 2.6 0v4-5.500a1.3 1.3 0 0 1 2.6 0V9v-4a1.3 1.3 0 0 1 2.6 0v7a5 5 0 0 1-5 5c-2.5 0-3.6-1.2-5-4l-1.3-2.600c-.8-1.6 1.3-2.5 2.2-1.200z",
  },
  note: { label: "Note", icon: "M4 4h12v9l-4 4H4zM12 17v-4h4" },
};
const ORDER = Object.keys(KINDS) as BoardKind[];
/** What each kind of box is for, in one line. */
const MEANS: Record<BoardKind, string> = {
  user: "Who asks, or who gets the answer",
  app: "The code you write",
  model: "The AI that predicts or writes",
  tool: "Something your code can call",
  memory: "What it remembers between steps",
  data: "Files, tables or documents it reads",
  check: "A rule that stops a wrong answer",
  human: "A person who approves or takes over",
  note: "A reminder for you",
};
const WEB_MEANS: Partial<Record<BoardKind, string>> = {
  app: "A page people see, or an address on the server",
  tool: "A function, or a request to the server",
  memory: "What the page remembers right now",
  data: "Where records are kept",
  check: "What must be true before you save",
};
/** A first line of boxes to build on, for someone who doesn't know where to begin. */
const SKETCH: BoardKind[] = ["user", "app", "model"];
const WEB_SKETCH: BoardKind[] = ["user", "app", "tool", "data"];
/** In a round about a website, the same boxes have the names of a website's parts. */
const WEB_LABELS: Partial<Record<BoardKind, string>> = {
  app: "Page or route",
  tool: "Function or request",
  memory: "State",
  data: "Data store",
};
const WebBoard = createContext(false);
/** What a kind of box is called in this round. */
function useLabels() {
  const web = useContext(WebBoard);
  return (kind: BoardKind) => (web && WEB_LABELS[kind]) || KINDS[kind].label;
}

/** Places around the middle of the board, nearest first. */
const SLOTS = [0, -1, 1, -2, 2]
  .flatMap((dy) => [0, -1, 1, -2, 2].map((dx) => [dx, dy] as const))
  .sort((a, b) => Math.hypot(a[0], a[1] * 1.2) - Math.hypot(b[0], b[1] * 1.2));

type Data = { node: BoardNode; readOnly: boolean; onText: (id: string, text: string) => void };
type BoxNode = Node<Data, "part">;

function KindIcon({ kind, className = "size-4" }: { kind: BoardKind; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={KINDS[kind].icon} />
    </svg>
  );
}

const PartView = memo(function PartView({ data, selected }: NodeProps<BoxNode>) {
  const { node, readOnly, onText } = data;
  const labelOf = useLabels();
  return (
    <div className="board-part" data-kind={node.kind} data-selected={selected || undefined}>
      <Handle type="source" position={Position.Top} id="t" isConnectable={!readOnly} />
      <Handle type="source" position={Position.Left} id="l" isConnectable={!readOnly} />
      <p className="flex items-center gap-1.5 text-[0.75rem] font-medium opacity-80">
        <KindIcon kind={node.kind} className="size-3.5" />
        {labelOf(node.kind)}
      </p>
      {readOnly ? (
        <p className="mt-0.5 text-[0.875rem] leading-tight font-semibold break-words">
          {node.text}
        </p>
      ) : (
        <textarea
          aria-label={`${labelOf(node.kind)}: what is it?`}
          value={node.text}
          maxLength={80}
          rows={Math.max(1, Math.ceil(node.text.length / 20))}
          onChange={(event) => onText(node.id, event.currentTarget.value)}
          placeholder="Name it"
          className="nodrag nokey mt-0.5 block w-full resize-none bg-transparent text-[0.875rem] leading-tight font-semibold outline-none placeholder:font-normal placeholder:opacity-60"
        />
      )}
      <Handle type="source" position={Position.Right} id="r" isConnectable={!readOnly} />
      <Handle type="source" position={Position.Bottom} id="b" isConnectable={!readOnly} />
    </div>
  );
});
const nodeTypes = { part: PartView };

const getServerTheme = () => "light" as const;

export function BoardEditor(props: {
  board: Board;
  onChange: (board: Board) => void;
  readOnly?: boolean;
  /** Practice checks a design on request; a timed round says nothing until its report. */
  needs?: BoardNeed[] | undefined;
  model?: Board | undefined;
  /** A round about a website: the boxes are called pages, requests and state. */
  web?: boolean;
}) {
  return (
    <WebBoard value={props.web ?? false}>
      <ReactFlowProvider>
        <Canvas {...props} />
      </ReactFlowProvider>
    </WebBoard>
  );
}

function Canvas({
  board,
  onChange,
  readOnly = false,
  needs,
  model,
  web = false,
}: Parameters<typeof BoardEditor>[0]) {
  const labelOf = useLabels();
  const flow = useReactFlow();
  const theme = useSyncExternalStore(subscribeToTheme, readAppliedTheme, getServerTheme);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [review, setReview] = useState(false);
  const [example, setExample] = useState(false);
  const shown = example && model ? model : board;
  const locked = readOnly || example;

  const onText = useCallback(
    (id: string, text: string) =>
      onChange({
        ...board,
        nodes: board.nodes.map((node) => (node.id === id ? { ...node, text } : node)),
      }),
    [board, onChange],
  );
  const nodes = useMemo<BoxNode[]>(
    () =>
      shown.nodes.map((node) => ({
        id: node.id,
        type: "part",
        position: { x: node.x, y: node.y },
        data: { node, readOnly: locked, onText },
        selected: selected.has(node.id),
        draggable: !locked,
      })),
    [shown.nodes, locked, onText, selected],
  );
  const edges = useMemo<Edge[]>(
    () =>
      shown.edges.map((edge) => {
        const from = shown.nodes.find((node) => node.id === edge.from);
        const to = shown.nodes.find((node) => node.id === edge.to);
        const across =
          Math.abs((to?.x ?? 0) - (from?.x ?? 0)) >= Math.abs((to?.y ?? 0) - (from?.y ?? 0));
        const forward = across ? (to?.x ?? 0) >= (from?.x ?? 0) : (to?.y ?? 0) >= (from?.y ?? 0);
        return {
          id: edge.id,
          source: edge.from,
          target: edge.to,
          sourceHandle: across ? (forward ? "r" : "l") : forward ? "b" : "t",
          targetHandle: across ? (forward ? "l" : "r") : forward ? "t" : "b",
          ...(edge.label ? { label: edge.label } : {}),
          markerEnd: { type: MarkerType.ArrowClosed, color: "var(--line-strong)" },
          selected: selected.has(edge.id),
        };
      }),
    [shown, selected],
  );

  const onNodesChange = (changeset: NodeChangeset<BoxNode>) => {
    const changes = changeset.toArray();
    let next = board.nodes;
    let picked: Set<string> | null = null;
    for (const change of changes) {
      if (change.type === "position" && change.position) {
        const { x, y } = change.position;
        next = next.map((node) => (node.id === change.id ? { ...node, x, y } : node));
      } else if (change.type === "select") {
        picked ??= new Set(selected);
        if (change.selected) picked.add(change.id);
        else picked.delete(change.id);
      } else if (change.type === "remove") next = next.filter((node) => node.id !== change.id);
    }
    if (picked) setSelected(picked);
    if (next !== board.nodes) {
      const ids = new Set(next.map((node) => node.id));
      onChange({
        nodes: next,
        edges: board.edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to)),
      });
    }
  };
  const onEdgesChange = (changeset: EdgeChangeset<Edge>) => {
    const changes = changeset.toArray();
    const gone = new Set(
      changes.flatMap((change) => (change.type === "remove" ? [change.id] : [])),
    );
    if (gone.size) onChange({ ...board, edges: board.edges.filter((edge) => !gone.has(edge.id)) });
    const picks = changes.filter((change) => change.type === "select");
    if (picks.length)
      setSelected((current) => {
        const next = new Set(current);
        for (const pick of picks) {
          if (pick.selected) next.add(pick.id);
          else next.delete(pick.id);
        }
        return next;
      });
  };
  const connect = ({ source, target }: Connection) => {
    if (!source || !target || source === target) return;
    if (board.edges.some((edge) => edge.from === source && edge.to === target)) return;
    const edge: BoardEdge = { id: `e${freshId()}`, from: source, to: target };
    onChange({ ...board, edges: [...board.edges, edge] });
  };
  const add = (kind: BoardKind) => {
    const box = document.querySelector("[data-board]")?.getBoundingClientRect();
    const centre = box
      ? flow.screenToFlowPosition({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
      : { x: 200, y: 120 };
    // The first free place, looking outwards from the middle, so a new box never hides another.
    const free = SLOTS.map(([dx, dy]) => ({
      x: Math.round(centre.x - 86 + dx * 210),
      y: Math.round(centre.y - 32 + dy * 105),
    })).find((at) =>
      board.nodes.every((node) => Math.abs(node.x - at.x) > 180 || Math.abs(node.y - at.y) > 80),
    ) ?? { x: Math.round(centre.x), y: Math.round(centre.y) };
    const node: BoardNode = {
      id: `n${freshId()}`,
      kind,
      text: "",
      ...free,
    };
    onChange({ ...board, nodes: [...board.nodes, node] });
    setSelected(new Set([node.id]));
  };
  const sketch = () => {
    const kinds = web ? WEB_SKETCH : SKETCH;
    const made = kinds.map((kind, i) => ({
      id: `n${freshId()}`,
      kind,
      text: kind === "user" ? "Who asks" : "",
      x: i * 230,
      y: 0,
    }));
    onChange({
      nodes: made,
      edges: made.slice(1).map((node, i) => ({
        id: `e${freshId()}`,
        from: made[i]?.id ?? "",
        to: node.id,
      })),
    });
    window.setTimeout(() => void flow.fitView({ maxZoom: 1, padding: 0.18 }), 30);
  };
  const removeSelected = () => {
    onChange({
      nodes: board.nodes.filter((node) => !selected.has(node.id)),
      edges: board.edges.filter(
        (edge) => !selected.has(edge.id) && !selected.has(edge.from) && !selected.has(edge.to),
      ),
    });
    setSelected(new Set());
  };
  const picked = [...selected].filter((id) => board.nodes.some((node) => node.id === id));
  const found = needs ? reviewBoard(board, needs) : null;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3">
      {!readOnly && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-[0.875rem] text-muted">
            {selected.size === 0
              ? "Add a box, name it, then drag from its edge to the next box."
              : picked.length === 2
                ? "Two boxes chosen: join them with an arrow."
                : "Hold Shift and choose a second box to join the two."}
          </p>
          <div className="ml-auto flex flex-wrap gap-2">
            {picked.length === 2 && (
              <button
                type="button"
                className={quietButton}
                onClick={() =>
                  connect({
                    source: picked[0] ?? "",
                    target: picked[1] ?? "",
                    sourceHandle: null,
                    targetHandle: null,
                  })
                }
              >
                Join the two
              </button>
            )}
            {selected.size > 0 && !example && (
              <button type="button" className={quietButton} onClick={removeSelected}>
                Delete
              </button>
            )}
            {needs && (
              <button type="button" className={primaryButton} onClick={() => setReview(true)}>
                Check my design
              </button>
            )}
          </div>
        </div>
      )}
      <div
        className={`grid min-w-0 flex-none gap-3 lg:min-h-0 lg:flex-1 ${readOnly ? "" : needs ? "lg:grid-cols-[13rem_minmax(0,1fr)_15rem]" : "lg:grid-cols-[13rem_minmax(0,1fr)]"}`}
      >
        {!readOnly && (
          <div
            role="group"
            aria-label="Add a part"
            className="flex min-w-0 gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-y-auto lg:pb-0"
          >
            {ORDER.filter((kind) => !web || kind !== "model").map((kind) => (
              <button
                key={kind}
                type="button"
                disabled={example}
                onClick={() => add(kind)}
                className="board-add flex w-44 shrink-0 items-start gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2 text-left transition-colors hover:border-ink disabled:opacity-50 lg:w-auto"
                data-kind={kind}
              >
                <KindIcon kind={kind} className="mt-0.5 size-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[0.8125rem] leading-tight font-semibold">
                    {labelOf(kind)}
                  </span>
                  <span className="mt-0.5 block text-[0.75rem] leading-tight text-muted">
                    {(web && WEB_MEANS[kind]) || MEANS[kind]}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        <div
          data-board=""
          className="nokey-outside relative min-h-[24rem] min-w-0 overflow-hidden rounded-2xl border border-line"
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            {...(locked ? {} : { onNodesChange, onEdgesChange, onConnect: connect })}
            connectionMode={ConnectionMode.Loose}
            nodesConnectable={!locked}
            deleteKeyCode={locked ? null : ["Backspace", "Delete"]}
            multiSelectionKeyCode={["Meta", "Control", "Shift"]}
            className={theme}
            fitView
            fitViewOptions={{ maxZoom: 1, padding: 0.18 }}
            minZoom={0.3}
            maxZoom={1.75}
            aria-label="Whiteboard"
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
            <Controls showInteractive={false} />
          </ReactFlow>
          {shown.nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-y-auto p-6">
              <div className="w-full max-w-[34rem] text-center">
                <BoardDemo />
                <p className="mt-4 text-[1.0625rem] font-semibold">Draw how the answer gets made</p>
                <p className="mx-auto mt-1.5 max-w-[46ch] text-[0.9375rem] text-pretty text-muted">
                  Say it as a sentence first: who asks, what your code does, what it reads, and what
                  checks the answer. Each of those is a box.
                </p>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={sketch}
                    className={`${primaryButton} pointer-events-auto mt-4`}
                  >
                    Start me off with {web ? "four" : "three"} boxes
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        {!readOnly && found && (
          <aside
            aria-label="Parts your design needs"
            className="min-w-0 rounded-2xl border border-line bg-surface p-4 lg:overflow-y-auto"
          >
            <h2 className="text-[0.9375rem] font-semibold">
              {found.needs.filter((entry) => entry.found).length} of {found.needs.length} parts
              there
            </h2>
            <ul className="mt-3 grid gap-2.5" aria-live="polite">
              {found.needs.map((entry) => (
                <li key={entry.label} className="flex min-w-0 gap-2 text-[0.8125rem] leading-snug">
                  <span
                    aria-hidden="true"
                    className={`mt-px grid size-4 shrink-0 place-items-center rounded-full text-[0.625rem] font-bold ${
                      entry.found
                        ? "bg-success text-on-success"
                        : "border-[1.5px] border-line-strong"
                    }`}
                  >
                    {entry.found ? "✓" : ""}
                  </span>
                  <span className={entry.found ? "" : "text-muted"}>
                    {entry.label}
                    <span className="sr-only">{entry.found ? ": there" : ": not yet"}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[0.75rem] text-muted">
              A tick means your drawing has that part. In a timed round you find out at the end.
            </p>
          </aside>
        )}
      </div>
      {!readOnly && review && found && (
        <section
          aria-label="Your design, checked"
          className="ai-rise min-w-0 rounded-2xl border border-line bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1rem] font-semibold">
              {found.needs.every((entry) => entry.found) && found.loose.length === 0
                ? "Every part is there, and they're all connected"
                : `${found.needs.filter((entry) => entry.found).length} of ${found.needs.length} parts found`}
            </h2>
            {model && (
              <button
                type="button"
                className={quietButton}
                aria-pressed={example}
                onClick={() => setExample((value) => !value)}
              >
                {example ? "Back to my design" : "Compare with one good design"}
              </button>
            )}
          </div>
          <ul className="mt-3 grid gap-x-6 gap-y-2 text-[0.9375rem] md:grid-cols-2">
            {found.needs.map((entry) => (
              <li key={entry.label} className="flex min-w-0 gap-2.5">
                <span
                  className={`w-14 shrink-0 text-[0.8125rem] leading-6 font-semibold ${entry.found ? "text-success" : "text-signal"}`}
                >
                  {entry.found ? "There" : "Missing"}
                </span>
                <span className="min-w-0">
                  {entry.label}
                  {!entry.found && (
                    <span className="block text-[0.875rem] text-muted">{entry.why}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {found.loose.length > 0 && (
            <p className="mt-3 text-[0.9375rem]">
              Not connected to anything:{" "}
              {found.loose
                .map((name) => (name in KINDS ? labelOf(name as BoardKind) : name))
                .join(", ")}
              .
            </p>
          )}
        </section>
      )}
    </div>
  );
}

/** How to draw, shown on the empty board: a box comes in, gets its name, and joins the next. */
function BoardDemo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 92"
      className="board-demo mx-auto h-24 w-full max-w-[24rem]"
      fill="none"
    >
      <g className="board-part-ink" data-kind="user">
        <rect x="14" y="24" width="112" height="44" rx="10" className="bd-box" />
        <text x="70" y="51" textAnchor="middle" className="bd-name">
          Customer
        </text>
      </g>
      <g className="board-part-ink bd-second" data-kind="app">
        <rect x="234" y="24" width="112" height="44" rx="10" className="bd-box" />
        <text x="290" y="51" textAnchor="middle" className="bd-name">
          Chat app
        </text>
      </g>
      <path d="M128 46 H226" pathLength={1} className="bd-join" />
      <path d="M220 40 l9 6 -9 6" className="bd-tip" />
      <path d="M0 0 v15 l4 -3.5 3 6.5 3 -1.5 -3 -6 5.5 -.5z" className="bd-cursor" />
    </svg>
  );
}
