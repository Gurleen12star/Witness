import type { Block } from "@witness/shared";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { layoutDiagram, type Placed } from "./diagram-layout";
import { RichText } from "./RichText";

function shapeOf(box: Placed): string {
  const { x, y, w, h } = box;
  if (box.shape === "choice")
    return `M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z`;
  if (box.shape === "store")
    return `M${x} ${y + 7}C${x} ${y - 2} ${x + w} ${y - 2} ${x + w} ${y + 7}V${y + h - 7}C${x + w} ${y + h + 2} ${x} ${y + h + 2} ${x} ${y + h - 7}Z`;
  const r = box.shape === "round" ? h / 2 : 10;
  return `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 -${r} ${r}H${x + r}a${r} ${r} 0 0 1 -${r} -${r}V${y + r}a${r} ${r} 0 0 1 ${r} -${r}Z`;
}

/** Boxes and arrows: across where there's room for it, and from top to bottom on a phone. */
export function Diagram({ block }: { block: Extract<Block, { type: "diagram" }> }) {
  const arrow = useId();
  const frame = useRef<HTMLElement>(null);
  const [room, setRoom] = useState(640);
  useEffect(() => {
    const node = frame.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(([entry]) => entry && setRoom(entry.contentRect.width));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  const { across, down } = useMemo(
    () => ({
      across: layoutDiagram(block.nodes, block.edges, true),
      down: layoutDiagram(block.nodes, block.edges, false),
    }),
    [block],
  );
  // Text under about 12 pixels can't be read, so a wide chain turns instead of shrinking.
  const drawn = across.width * 0.86 <= room ? across : down;
  const said = block.edges
    .map(
      (edge) =>
        `${edge.from} ${edge.both ? "is joined with" : "leads to"} ${edge.to}${edge.label ? ` (${edge.label})` : ""}`,
    )
    .join("; ");
  return (
    <figure ref={frame} className="min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <svg
        role="img"
        aria-label={`${block.caption}. ${said}.`}
        viewBox={`${drawn.left} 0 ${drawn.width} ${drawn.height}`}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: drawn.width }}
      >
        <defs>
          <marker
            id={arrow}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 1 9 5 0 9Z" className="fill-muted" />
          </marker>
        </defs>
        {drawn.lines.map((line, at) => (
          <g key={at}>
            <path
              d={line.path}
              fill="none"
              className="stroke-muted"
              strokeOpacity="0.6"
              strokeWidth="1.8"
              markerEnd={`url(#${arrow})`}
              markerStart={line.both ? `url(#${arrow})` : undefined}
            />
            {line.label && (
              <text
                x={line.tx}
                y={line.ty}
                textAnchor="middle"
                className="fill-muted stroke-surface text-[13px] font-medium [paint-order:stroke] [stroke-width:5px]"
              >
                {line.label}
              </text>
            )}
          </g>
        ))}
        {drawn.boxes.map((box) => (
          <g key={box.id}>
            <path
              d={shapeOf(box)}
              strokeWidth="1.6"
              className={
                box.shape === "round"
                  ? "fill-ink stroke-ink"
                  : box.shape === "choice"
                    ? "fill-signal-soft stroke-signal"
                    : box.shape === "store"
                      ? "fill-success-soft stroke-success"
                      : "fill-canvas stroke-line-strong"
              }
            />
            <text
              textAnchor="middle"
              className={`text-[14px] font-medium ${box.shape === "round" ? "fill-canvas" : "fill-ink"}`}
            >
              {box.lines.map((line, at) => (
                <tspan
                  key={at}
                  x={box.x + box.w / 2}
                  y={box.y + box.h / 2 + 5 + (at - (box.lines.length - 1) / 2) * 19}
                >
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 text-center text-[0.8125rem] text-pretty text-muted">
        <RichText text={block.caption} />
      </figcaption>
    </figure>
  );
}
