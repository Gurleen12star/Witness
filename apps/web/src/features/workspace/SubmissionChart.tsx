import type { Difficulty } from "@witness/shared";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { TARGET_MINUTES, paceOf, ticks, timeline, type TimelinePoint } from "./insight";
import type { RunSummary } from "./source";

/** The width of an element, kept up to date as it resizes. */
function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const minuteLabel = (minutes: number) =>
  minutes < 1
    ? `${Math.round(minutes * 60)}s`
    : minutes < 60
      ? `${Math.round(minutes)}m`
      : `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m`;

/**
 * Points against time: each submission where it happened, minutes after the first, and a step
 * line for the best score so far. One series and one axis, so no legend; an accepted answer is a
 * filled dot with a tick, a wrong one a hollow dot with a cross, so colour is never the only cue.
 * Hover, focus or arrow keys move a crosshair with the numbers; Enter opens that submission.
 */
export function ProgressTimeChart({
  submits,
  maxPoints,
  selected,
  onSelect,
}: {
  submits: RunSummary[];
  maxPoints: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const id = useId();
  const [box, width] = useWidth<HTMLDivElement>(560);
  const points = useMemo(() => timeline(submits), [submits]);
  const [active, setActive] = useState<number | null>(null);
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return null;

  const height = 200;
  const pad = { left: 40, right: 16, top: 14, bottom: 28 };
  const plotW = Math.max(80, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;
  const span = Math.max(1, last.minute);
  const scale = Math.max(1, maxPoints);
  const x = (minute: number) =>
    pad.left + (points.length === 1 ? plotW / 2 : (minute / span) * plotW);
  const y = (value: number) => pad.top + plotH - (Math.min(scale, value) / scale) * plotH;
  const yTicks = ticks(scale, 4);
  const xTicks = points.length === 1 ? [] : ticks(span, Math.max(2, Math.floor(plotW / 110)));

  // The best score so far, as a step line, and the area under it.
  let best = 0;
  const steps: string[] = [];
  points.forEach((point, index) => {
    const before = best;
    best = Math.max(best, point.points);
    if (index === 0) steps.push(`M${x(point.minute)},${y(best)}`);
    else steps.push(`L${x(point.minute)},${y(before)}`, `L${x(point.minute)},${y(best)}`);
  });
  const end = points.length === 1 ? x(last.minute) : pad.left + plotW;
  steps.push(`L${end},${y(best)}`);
  const line = steps.join(" ");
  const area = `${line} L${end},${y(0)} L${x(first.minute)},${y(0)} Z`;

  const shownIndex =
    active ??
    Math.max(
      0,
      points.findIndex((point) => point.id === selected),
    );
  const shown: TimelinePoint = points[shownIndex] ?? last;
  const describe = (point: TimelinePoint) =>
    `Attempt ${point.attempt}, ${point.attempt === 1 ? "first submission" : `${minuteLabel(point.minute)} after the first`}: ${point.points} of ${maxPoints} points, ${point.passed ? "accepted" : "not accepted"}`;

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      setActive(Math.max(0, Math.min(points.length - 1, shownIndex + delta)));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(shown.id);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActive(event.key === "Home" ? 0 : points.length - 1);
    }
  };

  const tipX = x(shown.minute);
  const tipLeft = Math.max(4, Math.min(width - 196, tipX - 96));

  return (
    <section aria-labelledby={`${id}-title`} className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${id}-title`} className="text-[0.9375rem] font-semibold">
          Your progress over time
        </h3>
        <p className="text-[0.75rem] text-muted">
          {points.length} {points.length === 1 ? "submission" : "submissions"} over{" "}
          {minuteLabel(span)}
        </p>
      </div>
      <div
        ref={box}
        className="relative mt-3 min-w-0 rounded-xl border border-line bg-surface/50 p-2"
      >
        <svg
          role="img"
          aria-label={`Points against time. ${describe(shown)}. Use the arrow keys to move between submissions.`}
          tabIndex={0}
          width="100%"
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          onMouseLeave={() => setActive(null)}
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const px = ((event.clientX - rect.left) / rect.width) * width;
            let nearest = 0;
            points.forEach((point, index) => {
              const current = points[nearest] ?? first;
              if (Math.abs(x(point.minute) - px) < Math.abs(x(current.minute) - px))
                nearest = index;
            });
            setActive(nearest);
          }}
          onClick={() => onSelect(shown.id)}
          className="block cursor-pointer overflow-visible rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--signal)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--signal)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {yTicks.map((value) => (
            <g key={`y${value}`}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y(value)}
                y2={y(value)}
                stroke="var(--line)"
                strokeDasharray={value === 0 ? undefined : "3 4"}
              />
              <text
                x={pad.left - 8}
                y={y(value)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted font-mono text-[10px]"
              >
                {value}
              </text>
            </g>
          ))}
          {xTicks.map((value) => (
            <text
              key={`x${value}`}
              x={x(value)}
              y={height - 8}
              textAnchor="middle"
              className="fill-muted font-mono text-[10px]"
            >
              {minuteLabel(value)}
            </text>
          ))}
          <path d={area} fill={`url(#${id}-fill)`} className="chart-draw-fade" />
          <path
            d={line}
            fill="none"
            stroke="var(--signal)"
            strokeWidth={2}
            strokeLinejoin="round"
            pathLength={1}
            className="chart-draw"
          />
          <line
            x1={tipX}
            x2={tipX}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="var(--ink)"
            strokeOpacity={0.35}
            strokeDasharray="2 3"
          />
          {points.map((point) => {
            const cx = x(point.minute);
            const cy = y(point.points);
            const on = point.id === shown.id;
            const picked = point.id === selected;
            return (
              <g key={point.id} aria-hidden="true">
                <circle
                  cx={cx}
                  cy={cy}
                  r={on ? 9 : 7}
                  fill={point.passed ? "var(--success)" : "var(--canvas)"}
                  stroke={point.passed ? "var(--canvas)" : "var(--signal)"}
                  strokeWidth={2}
                />
                {picked && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={12}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth={1.5}
                  />
                )}
                {point.passed ? (
                  <path
                    d={`M${cx - 3.2},${cy} l2.2,2.3 l4.2,-4.6`}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d={`M${cx - 2.6},${cy - 2.6} l5.2,5.2 M${cx + 2.6},${cy - 2.6} l-5.2,5.2`}
                    stroke="var(--signal)"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </svg>
        {active !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 w-48 rounded-lg border border-line bg-canvas px-3 py-2 text-[0.75rem] shadow-md"
            style={{ left: tipLeft }}
          >
            <p className="font-semibold">
              #{shown.attempt}
              <span className={`ml-2 ${shown.passed ? "text-success" : "text-signal"}`}>
                {shown.passed ? "Accepted" : "Not yet"}
              </span>
            </p>
            <p className="text-muted">
              {shown.attempt === 1 ? "First submission" : `${minuteLabel(shown.minute)} in`} ·{" "}
              <span className="font-mono text-ink">
                {shown.points}/{maxPoints}
              </span>
            </p>
          </div>
        )}
      </div>
      <p className="mt-2 text-[0.75rem] text-muted">
        Showing #{shown.attempt}: {shown.points} of {maxPoints} points,{" "}
        {shown.passed ? "accepted" : "not accepted yet"}. Filled dots were accepted; hover, or use
        the arrow keys, to see each one.
      </p>
      <p className="sr-only" aria-live="polite">
        {active !== null ? describe(shown) : ""}
      </p>
    </section>
  );
}

/**
 * Time on this question against the usual time for its difficulty: one bar with a mark where
 * the usual time falls. Words say the same, so the colour is only a cue.
 */
export function TimeMeter({ seconds, difficulty }: { seconds: number; difficulty: Difficulty }) {
  const target = TARGET_MINUTES[difficulty] * 60;
  const pace = paceOf(seconds, difficulty);
  const max = Math.max(seconds, target) * 1.15;
  const yours = Math.max(2, (seconds / max) * 100);
  const mark = (target / max) * 100;
  const tone =
    pace.tone === "quick" ? "var(--success)" : pace.tone === "steady" ? "var(--signal)" : "#d97706";
  const minutes = (value: number) =>
    value < 60
      ? `${value}s`
      : `${Math.floor(value / 60)}m ${value % 60 ? `${value % 60}s` : ""}`.trim();
  return (
    <section aria-label="Time on this question" className="mt-5 rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[0.9375rem] font-semibold">Time on this question</p>
        <p className="text-[0.8125rem] text-muted">{pace.label}</p>
      </div>
      <div className="relative mt-3 h-3 rounded-full bg-surface-strong" aria-hidden="true">
        <div
          className="fx-grow-x h-full rounded-full"
          style={{ width: `${yours}%`, background: tone }}
        />
        <span
          className="absolute -top-1 h-5 w-0.5 rounded bg-ink"
          style={{ left: `calc(${mark}% - 1px)` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-[0.75rem]">
        <span>
          You: <span className="font-mono font-semibold">{minutes(seconds)}</span>
        </span>
        <span className="text-muted">
          Usual for {difficulty}: <span className="font-mono">{TARGET_MINUTES[difficulty]}m</span>
        </span>
      </div>
    </section>
  );
}
