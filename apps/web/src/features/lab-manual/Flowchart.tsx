import { useId } from "react";
import type { Shape } from "./experiment";

type Node = { id: string; label: string; shape: Shape; x: number; y: number; w: number; h: number };

/** The flowchart for "largest of three", in the standard shapes a practical file uses. */
const NODES: readonly Node[] = [
  { id: "start", label: "Start", shape: "terminal", x: 140, y: 22, w: 96, h: 32 },
  { id: "read", label: "Read a, b, c", shape: "io", x: 140, y: 82, w: 132, h: 34 },
  { id: "first", label: "a > b and a > c?", shape: "decision", x: 140, y: 160, w: 168, h: 66 },
  { id: "isA", label: "largest = a", shape: "process", x: 316, y: 160, w: 104, h: 34 },
  { id: "second", label: "b > c?", shape: "decision", x: 140, y: 252, w: 120, h: 56 },
  { id: "isB", label: "largest = b", shape: "process", x: 316, y: 252, w: 104, h: 34 },
  { id: "isC", label: "largest = c", shape: "process", x: 140, y: 330, w: 104, h: 34 },
  { id: "print", label: "Print largest", shape: "io", x: 140, y: 398, w: 132, h: 34 },
  { id: "stop", label: "Stop", shape: "terminal", x: 140, y: 456, w: 96, h: 32 },
];

/** Arrows between the boxes, with yes and no on the questions. */
const ARROWS: readonly {
  d: string;
  /** False for a line that joins another instead of ending at a box. */
  head?: false;
  label?: { text: string; x: number; y: number };
}[] = [
  { d: "M140 38V65" },
  { d: "M140 99V127" },
  { d: "M224 160H264", label: { text: "Yes", x: 242, y: 152 } },
  { d: "M140 193V224", label: { text: "No", x: 152, y: 212 } },
  { d: "M200 252H264", label: { text: "Yes", x: 230, y: 244 } },
  { d: "M140 280V313", label: { text: "No", x: 152, y: 300 } },
  { d: "M140 347V381" },
  // Both "largest =" boxes on the right join the line down to Print.
  { d: "M368 160H384V362H140", head: false },
  { d: "M368 252H384", head: false },
  { d: "M140 415V440" },
];

function ShapePath({
  shape,
  x,
  y,
  w,
  h,
}: {
  shape: Shape;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  const left = x - w / 2;
  const top = y - h / 2;
  switch (shape) {
    case "terminal":
      return <rect x={left} y={top} width={w} height={h} rx={h / 2} />;
    case "process":
      return <rect x={left} y={top} width={w} height={h} rx={3} />;
    case "io":
      return <path d={`M${left + 12} ${top}H${left + w}L${left + w - 12} ${top + h}H${left}Z`} />;
    case "decision":
      return <path d={`M${x} ${top}L${left + w} ${y}L${x} ${top + h}L${left} ${y}Z`} />;
  }
}

/** A small drawing of a shape, for the buttons that pick one. */
export function ShapeIcon({ shape }: { shape: Shape }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 24"
      className="h-5 w-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <ShapePath
        shape={shape}
        x={20}
        y={12}
        w={shape === "decision" ? 34 : 32}
        h={shape === "decision" ? 20 : 16}
      />
    </svg>
  );
}

type Props = {
  /** Boxes the student still has to place; drawn as dashed outlines. */
  pending: readonly string[];
  /** The box being asked about now, outlined in orange. */
  asking?: string | undefined;
};

/**
 * The flowchart, drawn in ink so it follows the theme. Boxes the student hasn't placed yet show
 * as dashed outlines holding their words, so they can see where each shape goes.
 */
export function Flowchart({ pending, asking }: Props) {
  // Each flowchart on the page needs its own arrowhead id.
  const arrowId = useId();
  return (
    <svg
      viewBox="0 0 400 476"
      role="img"
      aria-label="Flowchart: Start, read a, b and c. If a is greater than b and c, largest is a. Otherwise if b is greater than c, largest is b, otherwise largest is c. Print largest, then Stop."
      className="mx-auto block h-auto w-full max-w-[22rem] text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0L8 4L0 8Z" className="fill-current" stroke="none" />
        </marker>
      </defs>
      {ARROWS.map((arrow) => (
        <g key={arrow.d}>
          <path
            d={arrow.d}
            markerEnd={arrow.head === false ? undefined : `url(#${arrowId})`}
            className="text-muted"
            stroke="currentColor"
          />
          {arrow.label && (
            <text
              x={arrow.label.x}
              y={arrow.label.y}
              textAnchor="middle"
              className="fill-muted text-[11px]"
              stroke="none"
            >
              {arrow.label.text}
            </text>
          )}
        </g>
      ))}
      {NODES.map((node) => {
        const waiting = pending.includes(node.id);
        const current = node.id === asking;
        return (
          <g key={node.id}>
            {waiting ? (
              <rect
                x={node.x - node.w / 2}
                y={node.y - node.h / 2}
                width={node.w}
                height={node.h}
                rx={6}
                strokeDasharray="4 4"
                className={
                  current ? "fill-signal-soft stroke-signal" : "fill-canvas stroke-line-strong"
                }
              />
            ) : (
              <g className="fill-canvas">
                <ShapePath {...node} />
              </g>
            )}
            <text
              x={node.x}
              y={node.y + 4}
              textAnchor="middle"
              className={`text-[13px] ${waiting && !current ? "fill-muted" : "fill-ink"}`}
              stroke="none"
            >
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
