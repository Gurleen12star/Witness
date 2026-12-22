import type { Files } from "@witness/shared";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import {
  LAYER_LABEL,
  LAYER_ORDER,
  repoGraph,
  requestPath,
  type Layer,
  type RepoNode,
} from "./repo-graph";

const NODE_W = 128;
const NODE_H = 34;
const GAP_X = 12;
/** A layer's row: its label, then its boxes. */
const ROW_H = NODE_H + 52;
const LABEL_H = 16;

const LAYER_TONE: Record<Layer, string> = {
  entry: "var(--ink)",
  routes: "var(--code-function)",
  middleware: "var(--code-type)",
  services: "var(--code-keyword)",
  data: "var(--success)",
  tests: "var(--muted)",
  other: "var(--line-strong)",
};

const base = (path: string) => path.split("/").pop() ?? path;
const folder = (path: string) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");

/**
 * The repository as a picture: one column per layer (entry, routes, services, data), a box per
 * file and an arrow for each require. Hovering or focusing a box lights its arrows; clicking opens
 * the file. A second view walks the path each API route's request takes through the files.
 */
export function RepoArchitecture({
  files,
  routes,
  onOpenFile,
}: {
  files: Files;
  routes: { method: string; path: string }[];
  onOpenFile: (path: string) => void;
}) {
  const ids = useId();
  const [view, setView] = useState<"diagram" | "flow">("diagram");
  const [hover, setHover] = useState<string | null>(null);
  const graph = useMemo(() => repoGraph(files), [files]);
  const tests = graph.nodes.filter((node) => node.layer === "tests");
  const columns = LAYER_ORDER.map((layer) => ({
    layer,
    nodes: graph.nodes.filter((node) => node.layer === layer),
  })).filter((column) => column.nodes.length > 0);
  // Layers run top to bottom, entry first, so the picture fits the narrow brief.
  const place = new Map<string, { x: number; y: number }>();
  const width = Math.max(
    NODE_W,
    ...columns.map((column) => column.nodes.length * (NODE_W + GAP_X) - GAP_X),
  );
  columns.forEach((column, row) => {
    const span = column.nodes.length * (NODE_W + GAP_X) - GAP_X;
    const left = (width - span) / 2;
    column.nodes.forEach((node, index) =>
      place.set(node.path, { x: left + index * (NODE_W + GAP_X), y: row * ROW_H + LABEL_H }),
    );
  });
  const height = Math.max(1, columns.length) * ROW_H - (ROW_H - NODE_H - LABEL_H) + 4;
  const linked = (path: string) =>
    hover !== null &&
    (path === hover ||
      graph.edges.some(
        (edge) =>
          (edge.from === hover && edge.to === path) || (edge.to === hover && edge.from === path),
      ));
  const onKey = (event: KeyboardEvent, path: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpenFile(path);
    }
  };
  const flows = routes
    .map((route) => ({ route, chain: requestPath(graph, files, route.path) }))
    .filter((entry) => entry.chain.length > 0);

  return (
    <section aria-labelledby={`${ids}-title`} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`${ids}-title`} className="text-[0.9375rem] font-semibold text-ink">
          How the code fits together
        </h3>
        <div role="radiogroup" aria-label="View" className="flex rounded-lg bg-surface p-0.5">
          {(
            [
              ["diagram", "Diagram"],
              ["flow", "Request flow"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => setView(id)}
              className="h-7 rounded-md px-2.5 text-[0.75rem] font-semibold text-muted aria-checked:bg-canvas aria-checked:text-ink aria-checked:shadow-sm"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-[0.75rem] text-muted">
        {view === "diagram"
          ? "Read from the files' own requires. Hover a box to see what it uses; click to open it."
          : "The files each request passes through, from the entry to the data."}
      </p>

      {view === "diagram" ? (
        graph.nodes.length === 0 ? (
          <p className="mt-3 text-[0.8125rem] text-muted">No code files yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface/40 p-3">
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label="Files by layer, with arrows for what each requires"
              className="mx-auto block max-w-none"
            >
              <defs>
                <marker
                  id={`${ids}-arrow`}
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0 8 4 0 8Z" fill="var(--muted)" />
                </marker>
              </defs>
              {columns.map((column, row) => (
                <text
                  key={column.layer}
                  x={0}
                  y={row * ROW_H + 11}
                  className="fill-muted text-[10px] font-semibold"
                >
                  {LAYER_LABEL[column.layer]}
                </text>
              ))}
              {graph.edges.map((edge) => {
                const from = place.get(edge.from);
                const to = place.get(edge.to);
                if (!from || !to) return null;
                const down = to.y > from.y;
                const x1 = from.x + NODE_W / 2;
                const x2 = to.x + NODE_W / 2;
                const y1 = down ? from.y + NODE_H : from.y;
                const y2 = down ? to.y : to.y + NODE_H;
                const bend = down ? 26 : -26;
                const lit = hover !== null && (edge.from === hover || edge.to === hover);
                return (
                  <path
                    key={`${edge.from}->${edge.to}`}
                    d={
                      to.y === from.y
                        ? `M${from.x + NODE_W} ${from.y + NODE_H / 2} C${from.x + NODE_W + 20} ${from.y - 18} ${to.x - 20} ${to.y - 18} ${to.x} ${to.y + NODE_H / 2}`
                        : `M${x1} ${y1} C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`
                    }
                    fill="none"
                    stroke={lit ? "var(--signal)" : "var(--line-strong)"}
                    strokeWidth={lit ? 2 : 1.4}
                    markerEnd={`url(#${ids}-arrow)`}
                    className="transition-[stroke] duration-150"
                  />
                );
              })}
              {graph.nodes
                .filter((node) => node.layer !== "tests")
                .map((node: RepoNode) => {
                  const spot = place.get(node.path);
                  if (!spot) return null;
                  const dim = hover !== null && !linked(node.path);
                  return (
                    <g
                      key={node.path}
                      role="button"
                      tabIndex={0}
                      aria-label={`${base(node.path).slice(0, 20)} ${(folder(node.path) || "/").slice(0, 24)}`}
                      aria-describedby={`${ids}-${node.path.replace(/[^a-z0-9]/gi, "-")}`}
                      transform={`translate(${spot.x} ${spot.y})`}
                      onClick={() => onOpenFile(node.path)}
                      onKeyDown={(event) => onKey(event, node.path)}
                      onMouseEnter={() => setHover(node.path)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(node.path)}
                      onBlur={() => setHover(null)}
                      className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-ink [&:focus-visible>rect]:stroke-2"
                      opacity={dim ? 0.4 : 1}
                    >
                      <rect
                        width={NODE_W}
                        height={NODE_H}
                        rx={8}
                        fill="var(--canvas)"
                        stroke={hover === node.path ? "var(--signal)" : "var(--line-strong)"}
                      />
                      <rect width={4} height={NODE_H} rx={2} fill={LAYER_TONE[node.layer]} />
                      <text className="font-mono">
                        <tspan x={12} y={15} className="fill-ink text-[11px] font-semibold">
                          {base(node.path).slice(0, 20)}
                        </tspan>{" "}
                        <tspan x={12} y={27} className="fill-muted text-[9px]">
                          {(folder(node.path) || "/").slice(0, 24)}
                        </tspan>
                      </text>
                      <desc id={`${ids}-${node.path.replace(/[^a-z0-9]/gi, "-")}`}>
                        {`Opens ${node.path}.${node.imports.length ? ` It uses ${node.imports.join(", ")}.` : ""}`}
                      </desc>
                    </g>
                  );
                })}
            </svg>
            {tests.length > 0 && (
              <p className="mt-2 text-[0.75rem] text-muted">
                Tests:{" "}
                {tests.map((node, index) => (
                  <span key={node.path}>
                    {index > 0 && ", "}
                    <button
                      type="button"
                      onClick={() => onOpenFile(node.path)}
                      className="font-mono text-ink underline-offset-2 hover:underline"
                    >
                      {node.path}
                    </button>
                  </span>
                ))}
              </p>
            )}
          </div>
        )
      ) : flows.length === 0 ? (
        <p className="mt-3 text-[0.8125rem] text-muted">
          No routes to follow yet. The Diagram shows every file.
        </p>
      ) : (
        <ol className="mt-3 grid gap-2.5">
          {flows.map(({ route, chain }) => (
            <li
              key={`${route.method} ${route.path}`}
              className="rounded-xl border border-line bg-surface/40 p-3"
            >
              <p className="font-mono text-[0.75rem]">
                <span className="font-semibold text-signal">{route.method}</span>{" "}
                <span className="text-ink">{route.path}</span>
              </p>
              <ol
                aria-label={`Files for ${route.method} ${route.path}`}
                className="mt-2 flex flex-wrap items-center gap-1.5"
              >
                <li className="rounded-md bg-ink px-2 py-1 text-[0.6875rem] font-semibold text-canvas">
                  Client
                </li>
                {chain.map((path) => (
                  <li key={path} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="text-muted">
                      →
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenFile(path)}
                      className="rounded-md border border-line-strong bg-canvas px-2 py-1 font-mono text-[0.6875rem] text-ink hover:border-signal"
                    >
                      {path}
                    </button>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
