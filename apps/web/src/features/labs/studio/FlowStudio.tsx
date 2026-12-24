import { useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { PlayerBar } from "../player";
import { usePlayer } from "../use-player";
import { ALGORITHMS, type Algorithm, type FlowArrow, type FlowBox } from "./flows";
import { Bench, Group } from "./parts";

const COL = 218;
const ROW = 92;
const BOX = { w: 176, h: 54 };

/** Algorithms as flowcharts you can run: the lit box is where it is, with its numbers beside it. */
export function FlowStudio() {
  const [id, setId] = useState(ALGORITHMS[0]?.id ?? "");
  const algorithm = ALGORITHMS.find((entry) => entry.id === id) ?? ALGORITHMS[0];
  if (!algorithm) return null;
  return (
    <div className="grid min-w-0 gap-4">
      <div role="radiogroup" aria-label="Algorithm" className="flex min-w-0 flex-wrap gap-2">
        {ALGORITHMS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="radio"
            aria-checked={entry.id === id}
            onClick={() => setId(entry.id)}
            className="min-h-10 rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-canvas"
          >
            {entry.title}
          </button>
        ))}
      </div>
      <Run key={algorithm.id} algorithm={algorithm} />
    </div>
  );
}

function Run({ algorithm }: { algorithm: Algorithm }) {
  const player = usePlayer(algorithm.run.length, 2400);
  const now = algorithm.run[player.step];
  const before = algorithm.run[player.step - 1];
  const visits = algorithm.run.slice(0, player.step + 1).filter((entry) => entry.at === now?.at);
  return (
    <Bench
      stage={
        <>
          <p className="border-b border-line bg-surface px-4 py-3 text-[0.9375rem]">
            {algorithm.idea}
          </p>
          <div className="overflow-x-auto p-4">
            <Chart
              algorithm={algorithm}
              at={now?.at ?? ""}
              from={before?.at ?? null}
              seen={new Set(algorithm.run.slice(0, player.step).map((entry) => entry.at))}
              onPick={(box) => {
                const next = algorithm.run.findIndex(
                  (entry, i) => i > player.step && entry.at === box,
                );
                const first = algorithm.run.findIndex((entry) => entry.at === box);
                if (first !== -1) player.go(next === -1 ? first : next);
              }}
            />
          </div>
          <div className="border-t border-line px-3 py-3">
            <PlayerBar player={player} />
          </div>
        </>
      }
      side={
        <Group title={algorithm.boxes.find((box) => box.id === now?.at)?.text ?? ""}>
          <p aria-live="polite" className="min-h-20 text-[0.9375rem] leading-relaxed text-pretty">
            {now?.say}
          </p>
          {now && now.values.length > 0 && (
            <dl key={player.step} className="ai-rise grid gap-1.5">
              {now.values.map(([name, value]) => (
                <div
                  key={name}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg bg-surface px-3 py-2"
                >
                  <dt className="text-[0.8125rem] text-muted">{name}</dt>
                  <dd className="font-mono text-[0.875rem] font-semibold break-words tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {visits.length > 1 && (
            <p className="text-[0.8125rem] text-muted">
              It has been here {visits.length} times: this is the loop.
            </p>
          )}
        </Group>
      }
    />
  );
}

const centre = (box: FlowBox, left: number) => ({
  x: (box.col - left) * COL + BOX.w / 2 + 26,
  y: box.row * ROW + BOX.h / 2 + 6,
});

/** The way an arrow goes: straight when the boxes line up, round the outside when it loops back. */
function route(arrow: FlowArrow, boxes: FlowBox[], left: number, right: number) {
  const from = boxes.find((box) => box.id === arrow.from);
  const to = boxes.find((box) => box.id === arrow.to);
  if (!from || !to) return null;
  const [a, b] = [centre(from, left), centre(to, left)];
  const [w, h] = [BOX.w / 2, BOX.h / 2];
  const gap = 5;
  if (from.col === to.col) {
    const free = !boxes.some(
      (box) =>
        box.col === from.col &&
        box.row > Math.min(from.row, to.row) &&
        box.row < Math.max(from.row, to.row),
    );
    if (to.row > from.row && free)
      return { d: `M${a.x} ${a.y + h}V${b.y - h - gap}`, label: { x: a.x + 10, y: a.y + h + 17 } };
    if (to.row < from.row && free)
      return { d: `M${a.x} ${a.y - h}V${b.y + h + gap}`, label: { x: a.x + 10, y: a.y - h - 9 } };
    // Back up the same column: out on the side with nothing beside it, and round.
    const beside = (side: number) =>
      boxes.some(
        (box) =>
          box.col === from.col + side &&
          box.row >= Math.min(from.row, to.row) &&
          box.row <= Math.max(from.row, to.row),
      );
    const side = from.col === left || beside(-1) ? (from.col === right || beside(1) ? -1 : 1) : -1;
    const lane = a.x + side * (w + 21);
    return {
      d: `M${a.x + side * w} ${a.y}H${lane - side * 8}Q${lane} ${a.y} ${lane} ${a.y - 8}V${b.y + 8}Q${lane} ${b.y} ${lane - side * 8} ${b.y}H${b.x + side * (w + gap)}`,
      label: { x: a.x + side * (w + 6), y: a.y - 8 },
    };
  }
  const side = to.col > from.col ? 1 : -1;
  if (from.row === to.row)
    return {
      d: `M${a.x + side * w} ${a.y}H${b.x - side * (w + gap)}`,
      label: { x: a.x + side * (w + 6), y: a.y - 8 },
    };
  // Something stands beside it: up or down first, then along into the side.
  if (boxes.some((box) => box.col === to.col && box.row === from.row)) {
    const down = to.row > from.row ? 1 : -1;
    return {
      d: `M${a.x} ${a.y + down * h}V${b.y - down * 8}Q${a.x} ${b.y} ${a.x + side * 8} ${b.y}H${b.x - side * (w + gap)}`,
      label: { x: a.x + 10, y: a.y + down * (h + 17) },
    };
  }
  // Another column and another row: along first, then up or down into the top or bottom.
  const down = to.row > from.row ? 1 : -1;
  return {
    d: `M${a.x + side * w} ${a.y}H${b.x - side * 8}Q${b.x} ${a.y} ${b.x} ${a.y + down * 8}V${b.y - down * (h + gap)}`,
    label: { x: a.x + side * (w + 6), y: a.y - 8 },
  };
}

function Chart({
  algorithm,
  at,
  from,
  seen,
  onPick,
}: {
  algorithm: Algorithm;
  at: string;
  from: string | null;
  seen: ReadonlySet<string>;
  onPick: (box: string) => void;
}) {
  const still = useReducedMotion();
  const { boxes, arrows } = algorithm;
  const left = Math.min(...boxes.map((box) => box.col));
  const right = Math.max(...boxes.map((box) => box.col));
  const width = (right - left) * COL + BOX.w + 52;
  const height = Math.max(...boxes.map((box) => box.row)) * ROW + BOX.h + 14;
  return (
    <svg
      role="group"
      aria-label={`${algorithm.title}, as a flowchart`}
      viewBox={`0 0 ${width} ${height}`}
      style={{ width, minWidth: Math.min(width, 640) }}
      className="mx-auto block h-auto max-w-full"
    >
      <defs>
        {["quiet", "live"].map((name) => (
          <marker
            key={name}
            id={`studio-tip-${name}`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="8"
            markerHeight="8"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M1 1L9 5L1 9z" fill={name === "live" ? "var(--signal)" : "var(--muted)"} />
          </marker>
        ))}
      </defs>
      {arrows.map((arrow) => {
        const way = route(arrow, boxes, left, right);
        if (!way) return null;
        const live = arrow.from === from && arrow.to === at;
        return (
          <g key={`${arrow.from}-${arrow.to}`}>
            <path
              d={way.d}
              fill="none"
              stroke={live ? "var(--signal)" : "var(--line-strong)"}
              strokeWidth={live ? 3 : 1.6}
              markerEnd={`url(#studio-tip-${live ? "live" : "quiet"})`}
            />
            {live && !still && (
              <circle r="5" fill="var(--signal)">
                <animateMotion dur="0.9s" repeatCount="indefinite" path={way.d} />
              </circle>
            )}
            {arrow.label && (
              <text
                x={way.label.x}
                y={way.label.y}
                textAnchor={
                  way.d.startsWith("M") && way.label.x < centreOf(boxes, arrow.from, left)
                    ? "end"
                    : "start"
                }
                fontSize="12"
                fontWeight="600"
                fill={live ? "var(--signal)" : "var(--muted)"}
              >
                {arrow.label}
              </text>
            )}
          </g>
        );
      })}
      {boxes.map((box) => {
        const { x, y } = centre(box, left);
        const here = box.id === at;
        const [w, h] = [BOX.w / 2, BOX.h / 2];
        const shape =
          box.kind === "ask"
            ? `M${x - w} ${y}L${x - w + 20} ${y - h}H${x + w - 20}L${x + w} ${y}L${x + w - 20} ${y + h}H${x - w + 20}Z`
            : box.kind === "data"
              ? `M${x - w + 14} ${y - h}H${x + w}L${x + w - 14} ${y + h}H${x - w}Z`
              : `M${x - w + r(box)} ${y - h}H${x + w - r(box)}a${r(box)} ${r(box)} 0 0 1 ${r(box)} ${r(box)}V${y + h - r(box)}a${r(box)} ${r(box)} 0 0 1 -${r(box)} ${r(box)}H${x - w + r(box)}a${r(box)} ${r(box)} 0 0 1 -${r(box)} -${r(box)}V${y - h + r(box)}a${r(box)} ${r(box)} 0 0 1 ${r(box)} -${r(box)}Z`;
        const tone = {
          end: "var(--success)",
          step: "var(--code-function)",
          data: "var(--code-type)",
          ask: "var(--code-parameter)",
        }[box.kind];
        return (
          <g
            key={box.id}
            role="button"
            tabIndex={0}
            aria-label={`${box.text}${here ? ", now" : ""}`}
            aria-current={here ? "step" : undefined}
            onClick={() => onPick(box.id)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onPick(box.id);
            }}
            className="studio-node cursor-pointer"
          >
            <path
              d={shape}
              fill={
                here
                  ? "var(--signal)"
                  : `color-mix(in srgb, ${tone} ${seen.has(box.id) ? 18 : 7}%, var(--canvas))`
              }
              stroke={here ? "var(--signal)" : tone}
              strokeWidth={here ? 3 : 1.6}
              strokeLinejoin="round"
              className="transition-[fill] duration-200"
            />
            <foreignObject
              x={x - w + 14}
              y={y - h}
              width={BOX.w - 28}
              height={BOX.h}
              className="pointer-events-none"
            >
              <div
                className={`flex h-full items-center justify-center text-center text-[13px] leading-[1.2] font-semibold ${here ? "text-on-signal" : "text-ink"}`}
              >
                {box.text}
              </div>
            </foreignObject>
          </g>
        );
      })}
    </svg>
  );
}

const r = (box: FlowBox) => (box.kind === "end" ? BOX.h / 2 : 9);
const centreOf = (boxes: FlowBox[], id: string, left: number) => {
  const box = boxes.find((entry) => entry.id === id);
  return box ? centre(box, left).x : 0;
};
