import type { Flowchart } from "@witness/shared";
import { useId, useMemo } from "react";
import { boxOf, describe, extent, outline, routes, type Box } from "./geometry";

type Props = {
  chart: Flowchart;
  caption?: string;
  /** Boxes to light up, such as those for the line being run. */
  active?: readonly string[];
  /** Called with a box's id when it's clicked; boxes become buttons. */
  onSelect?: (nodeId: string) => void;
  className?: string;
};

/** A flowchart drawn in the standard shapes, in ink so it follows the theme. */
export function FlowchartView({ chart, caption, active = [], onSelect, className = "" }: Props) {
  const arrow = useId();
  const { boxes, paths, box } = useMemo(() => {
    const boxes = chart.nodes.map(boxOf);
    const byId = new Map(boxes.map((entry) => [entry.node.id, entry]));
    const { routes: paths, loops } = routes(chart, byId);
    return { boxes, paths, box: extent(boxes, loops) };
  }, [chart]);

  if (boxes.length === 0) return null;
  return (
    <figure className={`min-w-0 ${className}`}>
      <div className="overflow-x-auto">
        <svg
          viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
          role="img"
          aria-label={`Flowchart: ${describe(chart)}`}
          className="mx-auto block h-auto w-full text-ink"
          style={{ maxWidth: `${Math.max(box.w, 260)}px`, minWidth: `${Math.min(box.w, 300)}px` }}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        >
          <defs>
            <marker
              id={arrow}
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
          {paths.map((path) => (
            <g key={path.edge.id} className="text-muted">
              <path d={path.d} markerEnd={`url(#${arrow})`} stroke="currentColor" />
              {path.label && (
                <text
                  x={path.label.x}
                  y={path.label.y}
                  textAnchor="middle"
                  className="fill-muted text-[11px] font-medium"
                  stroke="none"
                >
                  {path.label.text}
                </text>
              )}
            </g>
          ))}
          {boxes.map((entry) => (
            <Node
              key={entry.node.id}
              box={entry}
              lit={active.includes(entry.node.id)}
              onSelect={onSelect}
            />
          ))}
        </svg>
      </div>
      {caption && (
        <figcaption className="mt-2 text-center text-[0.8125rem] text-muted">{caption}</figcaption>
      )}
    </figure>
  );
}

function Node({ box, lit, onSelect }: { box: Box; lit: boolean; onSelect: Props["onSelect"] }) {
  const { node, lines } = box;
  const shape = (
    <>
      <path
        d={outline(box)}
        className={lit ? "fill-signal-soft stroke-signal" : "fill-canvas"}
        strokeWidth={lit ? 2.2 : 1.6}
      />
      <text textAnchor="middle" className="fill-ink text-[12.5px]" stroke="none">
        {lines.map((line, index) => (
          <tspan key={index} x={node.x} y={node.y + 4.5 + (index - (lines.length - 1) / 2) * 15}>
            {line}
          </tspan>
        ))}
      </text>
    </>
  );
  if (!onSelect) return <g>{shape}</g>;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${node.label}: show its lines`}
      className="cursor-pointer outline-none focus-visible:[&>path]:stroke-signal"
      onClick={() => onSelect(node.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(node.id);
        }
      }}
    >
      {shape}
    </g>
  );
}
