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
  BOARD_COLOURS,
  BOARD_HEADS,
  BOARD_LINES,
  BOARD_PATHS,
  BOARD_SHAPES,
  reviewBoard,
  type Board,
  type BoardEdge,
  type BoardKind,
  type BoardNeed,
  type BoardNode,
  type BoardShape,
} from "@witness/shared";
import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { readAppliedTheme, subscribeToTheme } from "@/lib/theme";
import { primaryButton, quietButton } from "../desk/styles";
import { runBoard, type FlowRun } from "./flow-run";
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
  shape: { label: "Shape", icon: "M3 3h8v8H3zM13 9a4 4 0 1 1-4 4" },
};
const ORDER = (Object.keys(KINDS) as BoardKind[]).filter((kind) => kind !== "shape");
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
  shape: "Anything else",
};
const SHAPE_NAMES: Record<BoardShape, string> = {
  card: "Card",
  rect: "Rectangle",
  pill: "Rounded",
  diamond: "Decision",
  circle: "Circle",
  store: "Database",
  sticky: "Sticky note",
};
const SHAPE_ICONS: Record<BoardShape, string> = {
  card: "M3 5h14v10H3z",
  rect: "M3 5h14v10H3z",
  pill: "M7 5h6a5 5 0 0 1 0 10H7A5 5 0 0 1 7 5z",
  diamond: "M10 3l7 7-7 7-7-7z",
  circle: "M10 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z",
  store:
    "M4 5.500c0-1.200 2.700-2 6-2s6 .8 6 2v9c0 1.200-2.700 2-6 2s-6-.8-6-2zM4 5.500c0 1.200 2.700 2 6 2s6-.8 6-2",
  sticky: "M4 4h12v8l-4 4H4zM12 16v-4h4",
};
const LINE_NAMES = { solid: "Solid", dashed: "Dashed", dotted: "Dotted" } as const;
const PATH_NAMES = { curve: "Curved", straight: "Straight", step: "Elbow" } as const;
const HEAD_NAMES = { end: "One way", both: "Both ways", none: "No arrow" } as const;
const DASHES = { solid: "0", dashed: "9 6", dotted: "1.5 6" } as const;
const PATH_TYPES = { curve: "default", straight: "straight", step: "smoothstep" } as const;
/** What a board is about: the same kinds of box carry the names people use for that drawing. */
export type BoardSubject = "ai" | "web" | "system" | "tables" | "classes";
type Subject = {
  /** Kinds left out: a drawing of tables has no model. */
  without: readonly BoardKind[];
  labels: Partial<Record<BoardKind, string>>;
  means: Partial<Record<BoardKind, string>>;
  /** A first line of boxes to build on, for someone who doesn't know where to begin. */
  sketch: readonly BoardKind[];
  /** The two boxes of the little film on an empty board. */
  demo: readonly [string, string];
  title: string;
  lead: string;
};
const HOW_IT_WORKS = {
  demo: ["Customer", "Chat app"],
  title: "Draw how the answer gets made",
  lead: "Say it as a sentence first: who asks, what your code does, what it reads, and what checks the answer. Each of those is a box.",
} as const;
const SUBJECTS: Record<BoardSubject, Subject> = {
  ai: { without: [], labels: {}, means: {}, sketch: ["user", "app", "model"], ...HOW_IT_WORKS },
  web: {
    without: ["model"],
    labels: {
      app: "Page or route",
      tool: "Function or request",
      memory: "State",
      data: "Data store",
    },
    means: {
      app: "A page people see, or an address on the server",
      tool: "A function, or a request to the server",
      memory: "What the page remembers right now",
      data: "Where records are kept",
      check: "What must be true before you save",
    },
    sketch: ["user", "app", "tool", "data"],
    ...HOW_IT_WORKS,
  },
  system: {
    without: ["model", "human"],
    labels: {
      user: "Client",
      app: "Service",
      tool: "Queue or worker",
      memory: "Cache",
      data: "Database or storage",
      check: "Gateway or limit",
    },
    means: {
      user: "A phone, a browser or another company's system",
      app: "A program of yours that answers requests",
      tool: "Work that waits in line, or an outside service",
      memory: "Copies kept close, to answer quickly",
      data: "Where the truth is kept",
      check: "Load balancer, gateway, sign-in, rate limit",
    },
    sketch: ["user", "check", "app", "data"],
    demo: ["Phone", "Order service"],
    title: "Draw the way of one request",
    lead: "Follow one request from the phone to the place where the data lives, and back. Then ask what breaks when a thousand times as many arrive.",
  },
  tables: {
    without: ["model", "memory", "tool", "human", "user"],
    labels: { app: "Relationship", data: "Table", check: "Key or rule" },
    means: {
      app: "How two tables belong together: places, has, attends",
      data: "One kind of thing, with its columns",
      check: "A key, or what must always be true",
    },
    sketch: ["data", "app", "data"],
    demo: ["students", "courses"],
    title: "Draw the tables",
    lead: "Every kind of thing that you store many of becomes a table. Write its columns into the box, then join the tables that belong together.",
  },
  classes: {
    without: ["model", "memory", "tool", "human", "data"],
    labels: { user: "Who uses it", app: "Class", check: "Interface" },
    means: {
      user: "The code that calls these classes",
      app: "What it knows and what it does",
      check: "What several classes promise to do",
    },
    sketch: ["check", "app", "app"],
    demo: ["Vehicle", "Car"],
    title: "Draw the classes",
    lead: "Take the nouns of the story as classes and its verbs as methods. An arrow says is a, or has a: write which.",
  },
};
const SubjectOfBoard = createContext<BoardSubject>("ai");
/** What a kind of box is called on this board. */
function useLabels() {
  const subject = SUBJECTS[useContext(SubjectOfBoard)];
  return useCallback((kind: BoardKind) => subject.labels[kind] ?? KINDS[kind].label, [subject]);
}

/** Places around the middle of the board, nearest first. */
const SLOTS = [0, -1, 1, -2, 2]
  .flatMap((dy) => [0, -1, 1, -2, 2].map((dx) => [dx, dy] as const))
  .sort((a, b) => Math.hypot(a[0], a[1] * 1.2) - Math.hypot(b[0], b[1] * 1.2));

/** Whether the run is at this box, has been there, or the box is switched off. */
type Glow = "now" | "been" | "off" | undefined;
type Data = {
  node: BoardNode;
  readOnly: boolean;
  glow: Glow;
  onText: (id: string, text: string) => void;
};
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
  const { node, readOnly, glow, onText } = data;
  const labelOf = useLabels();
  return (
    <div
      className="board-part"
      data-kind={node.kind}
      data-shape={node.shape ?? "card"}
      data-colour={node.colour}
      data-selected={selected || undefined}
      data-glow={glow}
    >
      <Handle type="source" position={Position.Top} id="t" isConnectable={!readOnly} />
      <Handle type="source" position={Position.Left} id="l" isConnectable={!readOnly} />
      {node.kind !== "shape" && (
        <p className="flex items-center gap-1.5 text-[0.75rem] font-medium opacity-80">
          <KindIcon kind={node.kind} className="size-3.5" />
          {labelOf(node.kind)}
        </p>
      )}
      {readOnly ? (
        <p className="mt-0.5 text-[0.875rem] leading-tight font-semibold break-words">
          {node.text}
        </p>
      ) : (
        <textarea
          aria-label={`${labelOf(node.kind)}: what is it?`}
          value={node.text}
          maxLength={160}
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
/** Where a run is: the step shown, whether it moves by itself, and a box that's switched off. */
type Playing = { at: number; playing: boolean; off: string | null };

/** The drawing at work: one step at a time, said in words, with a box to switch off. */
function RunBar({
  run,
  flow,
  boxes,
  onChange,
}: {
  run: Playing;
  flow: FlowRun;
  boxes: readonly BoardNode[];
  onChange: (run: Playing | null) => void;
}) {
  const step = flow.steps[run.at];
  const done = run.at >= flow.steps.length;
  // Long enough to read what the step says.
  const wait = 1800 + ((step?.text.length ?? 0) + (step?.why.length ?? 0)) * 32;
  useEffect(() => {
    if (!run.playing || done) return;
    const timer = window.setTimeout(() => onChange({ ...run, at: run.at + 1 }), wait);
    return () => window.clearTimeout(timer);
  }, [run, done, wait, onChange]);
  const go = (at: number) =>
    onChange({ ...run, playing: false, at: Math.max(0, Math.min(flow.steps.length, at)) });
  return (
    <section
      aria-label="The flow, step by step"
      className="min-w-0 rounded-xl border border-signal/50 bg-signal-soft p-3 sm:p-4"
    >
      <div aria-live="polite" className="min-h-[4.5rem] min-w-0">
        <p className="text-[0.75rem] font-medium text-muted">
          {done ? "The end" : `Step ${String(run.at + 1)} of ${String(flow.steps.length)}`}
        </p>
        {step ? (
          <>
            <p className="mt-0.5 text-[1rem] font-semibold text-pretty break-words">{step.text}</p>
            <p className="mt-1 text-[0.875rem] text-pretty">{step.why}</p>
          </>
        ) : (
          <>
            <p className="mt-0.5 text-[1rem] font-semibold text-pretty break-words">{flow.end}</p>
            {flow.missed.length > 0 && (
              <p className="mt-1 text-[0.875rem] text-pretty">
                Never reached: {flow.missed.join(", ")}. An arrow is missing, or they aren't needed.
              </p>
            )}
            {flow.single.length > 0 && !run.off && (
              <p className="mt-1 text-[0.875rem] text-pretty">
                Most of it depends on {flow.single.join(" and ")}. Switch one off below and run it
                again.
              </p>
            )}
          </>
        )}
      </div>
      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          className={quietButton}
          disabled={run.at === 0}
          onClick={() => go(run.at - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className={primaryButton}
          onClick={() =>
            onChange(done ? { ...run, at: 0, playing: true } : { ...run, playing: !run.playing })
          }
        >
          {done ? "Run it again" : run.playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          className={quietButton}
          disabled={done}
          onClick={() => go(run.at + 1)}
        >
          Next
        </button>
        <button
          type="button"
          className={quietButton}
          disabled={done}
          onClick={() => go(flow.steps.length)}
        >
          Skip to the end
        </button>
        <label className="flex min-w-0 items-center gap-2 text-[0.8125rem]">
          What if this fails?
          <select
            value={run.off ?? ""}
            onChange={(event) =>
              onChange({ at: 0, playing: true, off: event.currentTarget.value || null })
            }
            className="h-10 max-w-44 min-w-0 rounded-lg border border-line-strong bg-canvas px-2"
          >
            <option value="">Everything works</option>
            {boxes.map((box) => (
              <option key={box.id} value={box.id}>
                {box.text.trim().slice(0, 40) || "A box without a name"}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className={`${quietButton} ml-auto`} onClick={() => onChange(null)}>
          Back to drawing
        </button>
      </div>
    </section>
  );
}

const HEAD = { type: MarkerType.ArrowClosed, color: "var(--muted)" };

const getServerTheme = () => "light" as const;

export function BoardEditor(props: {
  board: Board;
  onChange: (board: Board) => void;
  readOnly?: boolean;
  /** Practice checks a design on request; a timed round says nothing until its report. */
  needs?: BoardNeed[] | undefined;
  model?: Board | undefined;
  subject?: BoardSubject;
  /** Between two other columns: the parts lie above the board, not beside it. */
  narrow?: boolean;
}) {
  return (
    <SubjectOfBoard value={props.subject ?? "ai"}>
      <ReactFlowProvider>
        <Canvas {...props} />
      </ReactFlowProvider>
    </SubjectOfBoard>
  );
}

function Canvas({
  board,
  onChange,
  readOnly = false,
  needs,
  model,
  subject: about = "ai",
  narrow = false,
}: Parameters<typeof BoardEditor>[0]) {
  const labelOf = useLabels();
  const subject = SUBJECTS[about];
  const flow = useReactFlow();
  const theme = useSyncExternalStore(subscribeToTheme, readAppliedTheme, getServerTheme);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [review, setReview] = useState(false);
  const [example, setExample] = useState(false);
  const [run, setRun] = useState<Playing | null>(null);
  const shown = example && model ? model : board;
  const locked = readOnly || example || run !== null;
  const flowRun = useMemo<FlowRun | null>(
    () => (run ? runBoard(shown, run.off, labelOf) : null),
    [run, shown, labelOf],
  );
  const step = run && flowRun ? flowRun.steps[run.at] : undefined;
  const been = useMemo(
    () => new Set(flowRun?.steps.slice(0, run?.at ?? 0).flatMap((one) => [one.from, one.to])),
    [flowRun, run?.at],
  );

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
        data: {
          node,
          readOnly: locked,
          onText,
          glow:
            run?.off === node.id
              ? "off"
              : step?.to === node.id
                ? "now"
                : been.has(node.id) || step?.from === node.id
                  ? "been"
                  : undefined,
        },
        selected: selected.has(node.id),
        draggable: !locked,
      })),
    [shown.nodes, locked, onText, selected, run?.off, step, been],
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
          type: PATH_TYPES[edge.path ?? "curve"],
          ...(step?.edge === edge.id
            ? { animated: true, className: `board-live${step.back ? " board-live-back" : ""}` }
            : {}),
          style: {
            strokeDasharray: DASHES[edge.line ?? "solid"],
            strokeWidth: 1.8,
            strokeLinecap: "round" as const,
          },
          ...(edge.head === "none" ? {} : { markerEnd: HEAD }),
          ...(edge.head === "both"
            ? { markerStart: { ...HEAD, orient: "auto-start-reverse" } }
            : {}),
          selected: selected.has(edge.id),
        };
      }),
    [shown, selected, step],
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
  const add = (kind: BoardKind, shape?: BoardShape) => {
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
      ...(shape ? { shape, colour: shape === "sticky" ? "yellow" : "white" } : {}),
    };
    onChange({ ...board, nodes: [...board.nodes, node] });
    setSelected(new Set([node.id]));
  };
  const sketch = () => {
    const made = subject.sketch.map((kind, i) => ({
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
    window.setTimeout(() => void flow.fitView({ maxZoom: 1, padding: "9%" }), 30);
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
  const styleNodes = (change: Partial<BoardNode>) =>
    onChange({
      ...board,
      nodes: board.nodes.map((node) => (selected.has(node.id) ? { ...node, ...change } : node)),
    });
  const styleEdges = (change: Partial<BoardEdge>) =>
    onChange({
      ...board,
      edges: board.edges.map((edge) => (selected.has(edge.id) ? { ...edge, ...change } : edge)),
    });
  const copySelected = () => {
    const ids = new Map<string, string>();
    const copies = board.nodes
      .filter((node) => selected.has(node.id))
      .map((node) => {
        const id = `n${freshId()}`;
        ids.set(node.id, id);
        return { ...node, id, x: node.x + 36, y: node.y + 36 };
      });
    const joined = board.edges
      .filter((edge) => ids.has(edge.from) && ids.has(edge.to))
      .map((edge) => ({
        ...edge,
        id: `e${freshId()}`,
        from: ids.get(edge.from) ?? "",
        to: ids.get(edge.to) ?? "",
      }));
    onChange({ nodes: [...board.nodes, ...copies], edges: [...board.edges, ...joined] });
    setSelected(new Set(ids.values()));
  };
  const theNode = board.nodes.find((node) => selected.has(node.id));
  const theEdge = theNode ? undefined : board.edges.find((edge) => selected.has(edge.id));
  const picked = [...selected].filter((id) => board.nodes.some((node) => node.id === id));
  const found = needs ? reviewBoard(board, needs) : null;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3">
      {!readOnly && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-[0.875rem] text-muted">
            {run
              ? "Your drawing at work."
              : selected.size === 0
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
            {picked.length > 0 && !example && (
              <button type="button" className={quietButton} onClick={copySelected}>
                Copy
              </button>
            )}
            {selected.size > 0 && !example && (
              <button type="button" className={quietButton} onClick={removeSelected}>
                Delete
              </button>
            )}
            {!run && (
              <button
                type="button"
                className={quietButton}
                disabled={board.edges.length === 0}
                title={board.edges.length === 0 ? "Join two boxes first" : undefined}
                onClick={() => {
                  setSelected(new Set());
                  setRun({ at: 0, playing: true, off: null });
                  window.setTimeout(() => void flow.fitView({ maxZoom: 1, padding: "9%" }), 30);
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="size-3.5"
                  fill="currentColor"
                >
                  <path d="M4 2.500v11l9-5.500z" />
                </svg>
                Run the flow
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
      {run && flowRun && (
        <RunBar
          run={run}
          flow={flowRun}
          boxes={shown.nodes.filter((node) => node.kind !== "note" && node.kind !== "user")}
          onChange={setRun}
        />
      )}
      <div
        className={`grid min-w-0 flex-none gap-3 lg:min-h-0 lg:flex-1 ${readOnly || run ? "" : narrow ? "grid-rows-[auto_minmax(0,1fr)]" : needs ? "lg:grid-cols-[13rem_minmax(0,1fr)_15rem]" : "lg:grid-cols-[13rem_minmax(0,1fr)]"}`}
      >
        {!readOnly && !run && (
          <div
            role="group"
            aria-label="Add a part"
            className={`flex min-w-0 gap-2 overflow-x-auto pb-1 ${narrow ? "" : "lg:flex-col lg:overflow-y-auto lg:pb-0"}`}
          >
            {ORDER.filter((kind) => !subject.without.includes(kind)).map((kind) => (
              <button
                key={kind}
                type="button"
                disabled={example}
                onClick={() => add(kind)}
                title={subject.means[kind] ?? MEANS[kind]}
                className={`board-add flex shrink-0 items-start gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2 text-left transition-colors hover:border-ink disabled:opacity-50 ${narrow ? "" : "w-44 lg:w-auto"}`}
                data-kind={kind}
              >
                <KindIcon kind={kind} className="mt-0.5 size-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[0.8125rem] leading-tight font-semibold">
                    {labelOf(kind)}
                  </span>
                  <span
                    className={`mt-0.5 block text-[0.75rem] leading-tight text-muted ${narrow ? "sr-only" : ""}`}
                  >
                    {subject.means[kind] ?? MEANS[kind]}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        <div className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] gap-2">
          {!readOnly && !run && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface px-3 py-2">
              {theEdge ? (
                <>
                  <Pick
                    label="Line"
                    names={LINE_NAMES}
                    items={BOARD_LINES}
                    value={theEdge.line ?? "solid"}
                    onPick={(line) => styleEdges({ line })}
                  />
                  <Pick
                    label="Path"
                    names={PATH_NAMES}
                    items={BOARD_PATHS}
                    value={theEdge.path ?? "curve"}
                    onPick={(path) => styleEdges({ path })}
                  />
                  <Pick
                    label="Arrow"
                    names={HEAD_NAMES}
                    items={BOARD_HEADS}
                    value={theEdge.head ?? "end"}
                    onPick={(head) => styleEdges({ head })}
                  />
                  <label className="flex items-center gap-2 text-[0.8125rem] text-muted">
                    Label
                    <input
                      value={theEdge.label ?? ""}
                      maxLength={40}
                      placeholder="yes, no, retry…"
                      onChange={(event) => styleEdges({ label: event.currentTarget.value })}
                      className="nokey h-8 w-32 rounded-md border border-line-strong bg-canvas px-2 text-ink"
                    />
                  </label>
                </>
              ) : (
                <>
                  <div
                    role="group"
                    aria-label={theNode ? "Shape" : "Add a shape"}
                    className="flex gap-1"
                  >
                    {BOARD_SHAPES.filter((shape) => theNode || shape !== "card").map((shape) => (
                      <button
                        key={shape}
                        type="button"
                        title={theNode ? SHAPE_NAMES[shape] : `Add: ${SHAPE_NAMES[shape]}`}
                        aria-label={SHAPE_NAMES[shape]}
                        aria-pressed={theNode ? (theNode.shape ?? "card") === shape : undefined}
                        disabled={example}
                        onClick={() => (theNode ? styleNodes({ shape }) : add("shape", shape))}
                        className="grid size-9 place-items-center rounded-lg border border-transparent text-ink transition-colors hover:border-line-strong hover:bg-canvas aria-pressed:border-ink aria-pressed:bg-canvas"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          className="size-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        >
                          <path d={SHAPE_ICONS[shape]} />
                          {shape === "card" && <path d="M5.500 8h5" />}
                        </svg>
                      </button>
                    ))}
                  </div>
                  {theNode && (
                    <div role="group" aria-label="Colour" className="flex gap-1.5">
                      {BOARD_COLOURS.map((colour) => (
                        <button
                          key={colour}
                          type="button"
                          aria-label={colour}
                          aria-pressed={theNode.colour === colour}
                          onClick={() => styleNodes({ colour })}
                          data-colour={colour}
                          className="board-swatch size-7 rounded-full border border-line-strong transition-transform hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-surface"
                        />
                      ))}
                    </div>
                  )}
                  {!theNode && (
                    <p className="text-[0.8125rem] text-muted">
                      Add a shape. Choose a box for its colour, or an arrow for its line.
                    </p>
                  )}
                </>
              )}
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
              fitViewOptions={{ maxZoom: 1, padding: "9%" }}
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
                  <BoardDemo subject={subject} />
                  <p className="mt-4 text-[1.0625rem] font-semibold">{subject.title}</p>
                  <p className="mx-auto mt-1.5 max-w-[46ch] text-[0.9375rem] text-pretty text-muted">
                    {subject.lead}
                  </p>
                  {!readOnly && !run && (
                    <button
                      type="button"
                      onClick={sketch}
                      className={`${primaryButton} pointer-events-auto mt-4`}
                    >
                      Start me off with {subject.sketch.length === 4 ? "four" : "three"} boxes
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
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

/** A small row of choices for the thing that's selected. */
function Pick<T extends string>({
  label,
  items,
  names,
  value,
  onPick,
}: {
  label: string;
  items: readonly T[];
  names: Record<T, string>;
  value: T;
  onPick: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-lg border border-line bg-canvas p-0.5"
    >
      {items.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={item === value}
          onClick={() => onPick(item)}
          className="h-8 rounded-md px-2.5 text-[0.8125rem] text-muted transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-canvas"
        >
          {names[item]}
        </button>
      ))}
    </div>
  );
}

/** How to draw, shown on the empty board: a box comes in, gets its name, and joins the next. */
function BoardDemo({ subject }: { subject: Subject }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 92"
      className="board-demo mx-auto h-24 w-full max-w-[24rem]"
      fill="none"
    >
      <g className="board-part-ink" data-kind={subject.sketch[0]}>
        <rect x="14" y="24" width="112" height="44" rx="10" className="bd-box" />
        <text x="70" y="51" textAnchor="middle" className="bd-name">
          {subject.demo[0]}
        </text>
      </g>
      <g className="board-part-ink bd-second" data-kind={subject.sketch[1]}>
        <rect x="234" y="24" width="112" height="44" rx="10" className="bd-box" />
        <text x="290" y="51" textAnchor="middle" className="bd-name">
          {subject.demo[1]}
        </text>
      </g>
      <path d="M128 46 H226" pathLength={1} className="bd-join" />
      <path d="M220 40 l9 6 -9 6" className="bd-tip" />
      <path d="M0 0 v15 l4 -3.5 3 6.5 3 -1.5 -3 -6 5.5 -.5z" className="bd-cursor" />
    </svg>
  );
}
