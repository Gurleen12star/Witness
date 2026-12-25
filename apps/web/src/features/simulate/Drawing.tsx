import { useEffect, useRef, type ReactNode } from "react";
import type { Cell, Drawing as Shape, Mark, NodeBox } from "./scene";

/**
 * The pictures beside the code: one for each thing in memory that has a shape. Every picture keeps
 * its place from step to step, so what moved is what the eye sees.
 */
export function Drawing({ shape }: { shape: Shape }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-[0.75rem]">
        <span className="font-mono font-semibold text-ink">{shape.name}</span>
        {shape.name !== shape.type && <span className="text-muted">{WHAT[shape.type](shape)}</span>}
      </figcaption>
      {draw(shape)}
    </figure>
  );
}

const WHAT: { [K in Shape["type"]]: (shape: Shape) => string } = {
  cells: (s) =>
    s.type === "cells"
      ? s.as === "string"
        ? "text, letter by letter"
        : s.as === "tuple"
          ? "pair"
          : "array"
      : "",
  grid: () => "rows and columns",
  stack: () => "stack: last in, first out",
  queue: () => "queue: first in, first out",
  set: () => "set: no repeats",
  heap: () => "heap: the root is always next out",
  map: () => "map: key and value",
  chain: () => "linked list",
  tree: () => "tree",
  graph: () => "graph",
  object: (s) => (s.type === "object" ? `object of ${s.kind}` : ""),
  table: () => "table",
};

function draw(shape: Shape): ReactNode {
  switch (shape.type) {
    case "cells":
      return <Cells {...shape} />;
    case "grid":
      return <Grid {...shape} />;
    case "stack":
      return <Stack cells={shape.cells} more={shape.more} />;
    case "queue":
      return <Queue cells={shape.cells} more={shape.more} />;
    case "set":
      return shape.cells.length === 0 ? (
        <Empty />
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {shape.cells.map((cell, i) => (
            <li
              key={`${cell.text}-${String(i)}`}
              className="sim-cell rounded-full px-3"
              data-new={cell.changed}
            >
              {cell.text}
            </li>
          ))}
          <More n={shape.more} />
        </ul>
      );
    case "heap":
      return <Heap cells={shape.cells} more={shape.more} />;
    case "map":
      return shape.entries.length === 0 ? (
        <Empty />
      ) : (
        <ul className="grid gap-1">
          {shape.entries.map((e) => (
            <li key={e.key} className="flex items-stretch gap-1.5">
              <span className="sim-cell min-w-14 justify-end bg-surface">{e.key}</span>
              <span aria-hidden="true" className="self-center text-muted">
                →
              </span>
              <span className="sim-cell min-w-10 justify-start" data-new={e.changed}>
                {e.value}
              </span>
            </li>
          ))}
          <More n={shape.more} />
        </ul>
      );
    case "chain":
      return <Chain nodes={shape.nodes} both={shape.both} loop={shape.loop} />;
    case "tree":
      return <Tree {...shape} />;
    case "graph":
      return <Graph nodes={shape.nodes} edges={shape.edges} />;
    case "object":
      return (
        <dl className="inline-grid min-w-40 grid-cols-[auto_1fr] overflow-hidden rounded-lg border border-line-strong text-[0.8125rem]">
          {shape.boxes.length === 0 && (
            <dd className="col-span-2 px-3 py-1.5 text-muted">no fields yet</dd>
          )}
          {shape.boxes.map((box) => (
            <div
              key={box.name}
              className="col-span-2 grid grid-cols-subgrid border-t border-line first:border-t-0"
            >
              <dt className="border-r border-line bg-surface px-3 py-1.5 font-mono text-muted">
                {box.name}
              </dt>
              <dd key={box.text} className="sim-value px-3 py-1.5 font-mono" data-new={box.changed}>
                {box.text}
              </dd>
            </div>
          ))}
        </dl>
      );
    case "table":
      return (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left font-mono text-[0.75rem]">
            <thead className="bg-surface">
              <tr>
                {shape.columns.map((c) => (
                  <th key={c} scope="col" className="px-2.5 py-1.5 font-semibold whitespace-nowrap">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shape.rows.map((row, r) => (
                <tr key={r} className="border-t border-line">
                  {row.map((v, c) => (
                    <td key={c} className="px-2.5 py-1 whitespace-nowrap">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {shape.more > 0 && (
            <p className="border-t border-line px-2.5 py-1 text-[0.75rem] text-muted">
              and {shape.more} more rows
            </p>
          )}
        </div>
      );
  }
}

const Empty = () => <p className="sim-empty">empty</p>;
const More = ({ n }: { n: number }) =>
  n > 0 ? <li className="self-center text-[0.75rem] text-muted">and {n} more</li> : null;

/** Keeps the marked cell in view when a row is wider than its box. */
function useMarkInView(at: number | undefined) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = box.current;
    if (!row || at === undefined || row.scrollWidth <= row.clientWidth) return;
    const cell = row.querySelector<HTMLElement>(`[data-i="${String(at)}"]`);
    if (cell)
      row.scrollTo({ left: cell.offsetLeft - row.clientWidth / 2 + 20, behavior: "smooth" });
  }, [at]);
  return box;
}

function Cells({ cells, marks, look, range, more, as }: Extract<Shape, { type: "cells" }>) {
  const box = useMarkInView(look[0] ?? marks[0]?.i);
  if (cells.length === 0) return <Empty />;
  const at = (i: number) => marks.filter((m) => m.i === i).map((m) => m.name);
  const count = cells.length;
  const slots = marks.some((m) => m.i === count) ? count + 1 : count;
  return (
    <div ref={box} className="overflow-x-auto pb-1">
      <ol className="flex w-max">
        {marks.some((m) => m.i === -1) && (
          <li className="mr-1 flex flex-col items-center">
            <span className="sim-cell border-dashed opacity-60">&nbsp;</span>
            <span className="sim-index">-1</span>
            <Marks names={at(-1)} />
          </li>
        )}
        {Array.from({ length: slots }, (_, i) => {
          const cell = cells[i];
          const out = range !== null && (i < range[0] || i > range[1]);
          return (
            <li key={i} data-i={i} className="flex flex-col items-center">
              <span
                className={`sim-cell -ml-px rounded-none ${i === 0 ? "rounded-l-md" : ""} ${i === count - 1 ? "rounded-r-md" : ""} ${cell ? "" : "ml-1 border-dashed"}`}
                data-new={cell?.changed ?? false}
                data-on={at(i).length > 0 || look.includes(i)}
                data-out={out}
              >
                {cell?.text ?? "\u00a0"}
              </span>
              {as !== "tuple" && <span className="sim-index">{i}</span>}
              <Marks names={at(i)} />
            </li>
          );
        })}
        {more > 0 && <li className="ml-2 text-[0.75rem] leading-9 text-muted">and {more} more</li>}
      </ol>
    </div>
  );
}

function Marks({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <span className="sim-mark" key={names.join()}>
      <svg aria-hidden="true" viewBox="0 0 10 8" className="mx-auto h-2 w-2.5" fill="currentColor">
        <path d="M5 0 10 8H0z" />
      </svg>
      {names.map((name) => (
        <span key={name} className="block px-1">
          {name}
        </span>
      ))}
    </span>
  );
}

function Grid({ rows, row, column, more }: Extract<Shape, { type: "grid" }>) {
  const wide = Math.max(0, ...rows.map((r) => r.length));
  const names = (list: Mark[], i: number) =>
    list
      .filter((m) => m.i === i)
      .map((m) => m.name)
      .join(", ");
  if (rows.length === 0) return <Empty />;
  return (
    <div className="overflow-x-auto pb-1">
      <table className="border-separate border-spacing-0">
        <thead>
          <tr>
            <td />
            {Array.from({ length: wide }, (_, c) => (
              <th key={c} scope="col" className="sim-index h-9 align-bottom font-normal">
                <span className="block text-signal">{names(column, c)}</span>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, r) => (
            <tr key={r}>
              <th scope="row" className="sim-index pr-1.5 text-right font-normal whitespace-nowrap">
                <span className="text-signal">{names(row, r)}</span> {r}
              </th>
              {cells.map((cell, c) => (
                <td key={c} className="p-0">
                  <span
                    className="sim-cell -mt-px -ml-px rounded-none"
                    data-new={cell.changed}
                    data-on={
                      row.some((m) => m.i === r) &&
                      (column.length === 0 ? false : column.some((m) => m.i === c))
                    }
                  >
                    {cell.text}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {more > 0 && <p className="text-[0.75rem] text-muted">and {more} more rows</p>}
    </div>
  );
}

function Stack({ cells, more }: { cells: Cell[]; more: number }) {
  return (
    <div className="inline-flex items-end gap-2">
      <ol className="flex min-h-14 w-28 flex-col-reverse gap-1 rounded-b-lg border-2 border-t-0 border-line-strong p-1.5">
        {cells.map((cell, i) => (
          <li
            key={i}
            className="sim-cell sim-drop w-full"
            data-new={cell.changed}
            data-on={i === cells.length - 1}
          >
            {cell.text}
          </li>
        ))}
      </ol>
      <span className="pb-2 text-[0.75rem] text-muted">
        {cells.length === 0
          ? "empty"
          : more > 0
            ? `${String(cells.length + more)} items`
            : "the top is the next one out"}
      </span>
    </div>
  );
}

function Queue({ cells, more }: { cells: Cell[]; more: number }) {
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex w-max items-center gap-2 text-[0.75rem] text-muted">
        <span>out ←</span>
        <ol className="flex min-h-12 min-w-28 items-center gap-1 border-y-2 border-line-strong px-1.5">
          {cells.length === 0 && <li className="px-2">empty</li>}
          {cells.map((cell, i) => (
            <li key={i} className="sim-cell" data-new={cell.changed} data-on={i === 0}>
              {cell.text}
            </li>
          ))}
          <More n={more} />
        </ol>
        <span>← in</span>
      </div>
    </div>
  );
}

function Heap({ cells, more }: { cells: Cell[]; more: number }) {
  if (cells.length === 0) return <Empty />;
  const shown = cells.slice(0, 15);
  const levels = Math.floor(Math.log2(shown.length)) + 1;
  const width = 2 ** (levels - 1);
  const place = (i: number) => {
    const y = Math.floor(Math.log2(i + 1));
    const span = width / 2 ** y;
    return { x: (i + 1 - 2 ** y) * span + span / 2 - 0.5, y };
  };
  return (
    <TreePicture
      nodes={shown.map((cell, i) => ({
        id: i,
        text: cell.text,
        changed: cell.changed,
        names: i === 0 ? ["next out"] : [],
        ...place(i),
      }))}
      edges={shown.flatMap((_, i) =>
        i === 0 ? [] : [[Math.floor((i - 1) / 2), i] as [number, number]],
      )}
      width={width}
      depth={levels - 1}
      note={
        more + cells.length - shown.length > 0
          ? `and ${String(more + cells.length - shown.length)} more`
          : undefined
      }
    />
  );
}

const Tree = (shape: Extract<Shape, { type: "tree" }>) => <TreePicture {...shape} />;

function TreePicture({
  nodes,
  edges,
  width,
  depth,
  note,
}: {
  nodes: (NodeBox & { x: number; y: number })[];
  edges: [number, number][];
  width: number;
  depth: number;
  note?: string | undefined;
}) {
  const dx = 46;
  const dy = 62;
  const w = Math.max(width * dx, 90);
  const h = depth * dy + 66;
  const at = (n: { x: number; y: number }) => ({ cx: n.x * dx + dx / 2, cy: n.y * dy + 34 });
  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${String(w)} ${String(h)}`}
        width={w}
        height={h}
        role="img"
        aria-label={`A tree of ${String(nodes.length)} nodes: ${nodes.map((n) => n.text).join(", ")}`}
        className="block"
      >
        {edges.map(([a, b]) => {
          const from = at(nodes[a] as (typeof nodes)[number]);
          const to = at(nodes[b] as (typeof nodes)[number]);
          return (
            <line
              key={`${String(a)}-${String(b)}`}
              x1={from.cx}
              y1={from.cy}
              x2={to.cx}
              y2={to.cy}
              className="sim-edge"
            />
          );
        })}
        {nodes.map((n) => {
          const { cx, cy } = at(n);
          return (
            <g key={n.id} className="sim-node" data-new={n.changed} data-on={n.names.length > 0}>
              <circle cx={cx} cy={cy} r={17} />
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize={n.text.length > 4 ? 9 : 12}>
                {n.text.length > 7 ? `${n.text.slice(0, 6)}…` : n.text}
              </text>
              {n.names.length > 0 && (
                <text x={cx} y={cy - 22} textAnchor="middle" fontSize={10} className="sim-name">
                  {n.names.join(", ")}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {note && <p className="text-[0.75rem] text-muted">{note}</p>}
    </div>
  );
}

function Chain({ nodes, both, loop }: { nodes: NodeBox[]; both: boolean; loop: number | null }) {
  const first = nodes.findIndex((n) => n.changed);
  const box = useMarkInView(first < 0 ? undefined : first);
  return (
    <div ref={box} className="overflow-x-auto pb-1">
      <ol className="flex w-max items-end">
        {nodes.map((node, i) => (
          <li key={node.id} data-i={i} className="flex items-end">
            <span className="flex flex-col items-center">
              <span className="sim-pointer" aria-hidden={node.names.length === 0}>
                {node.names.join(", ")}
              </span>
              <span className="flex overflow-hidden rounded-md">
                <span
                  className="sim-cell rounded-r-none"
                  data-new={node.changed}
                  data-on={node.names.length > 0}
                >
                  {node.text || "·"}
                </span>
                <span
                  aria-hidden="true"
                  className="sim-cell -ml-px min-w-5 rounded-l-none bg-surface px-1"
                >
                  •
                </span>
              </span>
            </span>
            <span aria-hidden="true" className="px-1 pb-1.5 text-muted">
              {both && i < nodes.length - 1 ? "⇄" : "→"}
            </span>
          </li>
        ))}
        <li className="pb-1.5 font-mono text-[0.75rem] text-muted">
          {loop === null ? "null" : `back to ${nodes[loop]?.text ?? ""}: a loop`}
        </li>
      </ol>
    </div>
  );
}

function Graph({ nodes, edges }: Omit<Extract<Shape, { type: "graph" }>, "type" | "name">) {
  const size = nodes.length > 8 ? 300 : 230;
  const r = size / 2 - 30;
  const at = (i: number) => {
    const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    return { x: size / 2 + r * Math.cos(a), y: size / 2 + r * Math.sin(a) };
  };
  return (
    <div>
      <svg
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        className="block w-full max-w-[19rem]"
        role="img"
        aria-label={`A graph: ${edges.map((e) => `${nodes[e.from]?.key ?? ""} to ${nodes[e.to]?.key ?? ""}`).join(", ")}`}
      >
        <defs>
          <marker
            id="sim-arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 8 4 0 8z" fill="var(--muted)" />
          </marker>
        </defs>
        {edges.map((e) => {
          const a = at(e.from);
          const b = at(e.to);
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
          return (
            <g key={`${String(e.from)}-${String(e.to)}`}>
              <line
                x1={a.x + ux * 17}
                y1={a.y + uy * 17}
                x2={b.x - ux * 19}
                y2={b.y - uy * 19}
                className="sim-edge"
                {...(e.both ? {} : { markerEnd: "url(#sim-arrow)" })}
              />
              {e.label && (
                <text
                  x={(a.x + b.x) / 2 - uy * 9}
                  y={(a.y + b.y) / 2 + ux * 9 + 3}
                  textAnchor="middle"
                  fontSize={11}
                  className="sim-name"
                >
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map((n, i) => {
          const { x, y } = at(i);
          return (
            <g key={n.key} className="sim-node" data-state={n.state}>
              <circle cx={x} cy={y} r={16} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={n.key.length > 3 ? 9 : 12}>
                {n.key.length > 6 ? `${n.key.slice(0, 5)}…` : n.key}
              </text>
            </g>
          );
        })}
      </svg>
      {nodes.some((n) => n.state !== "plain") && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-[0.75rem] text-muted">
          <Key state="now">here now</Key>
          <Key state="seen">visited</Key>
          <Key state="waiting">waiting</Key>
        </p>
      )}
    </div>
  );
}
const Key = ({ state, children }: { state: string; children: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <svg aria-hidden="true" viewBox="0 0 12 12" className="sim-node size-3" data-state={state}>
      <circle cx="6" cy="6" r="5" />
    </svg>
    {children}
  </span>
);

/** The functions that are open: the newest on top, as the machine keeps them. */
export function Calls({ calls }: { calls: string[] }) {
  if (calls.length < 2) return null;
  const shown = calls.slice(-7);
  return (
    <figure>
      <figcaption className="mb-1.5 text-[0.75rem]">
        <span className="font-semibold text-ink">Open functions</span>{" "}
        <span className="text-muted">the call stack: the top one is running</span>
      </figcaption>
      <ol className="flex flex-col-reverse gap-1">
        {calls.length > shown.length && (
          <li className="order-last text-[0.75rem] text-muted">
            {calls.length - shown.length} more below
          </li>
        )}
        {shown.map((call, i) => (
          <li
            key={`${String(i)}-${call}`}
            className="sim-cell sim-drop h-7 w-full justify-start truncate px-2.5 text-[0.75rem]"
            data-on={i === shown.length - 1}
          >
            {call}
          </li>
        ))}
      </ol>
    </figure>
  );
}
