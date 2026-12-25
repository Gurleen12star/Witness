import { useEffect, useRef, useState } from "react";

type Point = { label: string; value: number };

/** Scores over time as one line: the newest is marked and written out, the rest say it on hover. */
export function TrendLine({ points, target = 60 }: { points: readonly Point[]; target?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(420);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const last = points.length - 1;
  const newest = points[last];
  if (!newest) return <p className="mt-3 text-[0.9375rem] text-muted">Nothing taken yet.</p>;
  const height = 168;
  const pad = { left: 34, right: 18, top: 14, bottom: 22 };
  const w = Math.max(60, width - pad.left - pad.right);
  const h = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (last ? (i / last) * w : w / 2);
  const y = (value: number) => pad.top + h - (value / 100) * h;
  const at = active ?? last;
  const shown = points[at] ?? newest;
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <div ref={box} className="mt-3 min-w-0">
      <p className="text-[0.875rem] text-muted" aria-live="polite">
        <span className="font-mono text-[1.125rem] font-semibold text-ink tabular-nums">
          {shown.value}%
        </span>{" "}
        {active === null || active === last
          ? last
            ? `in the newest of ${points.length}`
            : "in your first one"
          : `on ${day(shown.label)}`}
      </p>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`Scores in order: ${points.map((point) => `${point.value}%`).join(", ")}`}
        className="mt-1 block max-w-full overflow-visible"
        onPointerMove={(event) => {
          const from = event.currentTarget.getBoundingClientRect().left;
          const near = Math.round(((event.clientX - from - pad.left) / w) * last);
          setActive(Math.min(last, Math.max(0, Number.isFinite(near) ? near : 0)));
        }}
        onPointerLeave={() => setActive(null)}
      >
        {[0, 50, 100].map((mark) => (
          <g key={mark}>
            <line
              x1={pad.left}
              x2={pad.left + w}
              y1={y(mark)}
              y2={y(mark)}
              className="stroke-line"
            />
            <text
              x={pad.left - 8}
              y={y(mark) + 4}
              textAnchor="end"
              className="fill-muted text-[0.6875rem] tabular-nums"
            >
              {mark}
            </text>
          </g>
        ))}
        <line
          x1={pad.left}
          x2={pad.left + w}
          y1={y(target)}
          y2={y(target)}
          className="stroke-success"
          strokeDasharray="4 5"
        />
        <text
          x={pad.left + w}
          y={y(target) - 5}
          textAnchor="end"
          className="fill-muted text-[0.6875rem]"
        >
          Pass, {target}%
        </text>
        {last > 0 && (
          <polyline
            points={points.map((point, i) => `${x(i)},${y(point.value)}`).join(" ")}
            fill="none"
            className="stroke-signal"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {points.map((point, i) => (
          <circle
            key={point.label}
            cx={x(i)}
            cy={y(point.value)}
            r={i === at ? 5.5 : 4}
            className={`stroke-canvas ${i === at ? "fill-signal" : "fill-signal/70"}`}
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}
