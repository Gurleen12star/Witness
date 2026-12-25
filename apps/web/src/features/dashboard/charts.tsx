import type { ActivityDay } from "@witness/content";
import { addDays } from "@witness/content";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "@/lib/motion";

/** A number that counts up to its value once, as it appears. Still under reduced motion. */
export function CountUp({
  value,
  format = (n) => n.toLocaleString("en-IN"),
}: {
  value: number;
  format?: (n: number) => string;
}) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (still || value === 0) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1100);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  return (
    <span ref={ref}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true">{format(still ? value : shown)}</span>
    </span>
  );
}

const SHORT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const dayLabel = (date: string) => SHORT.format(new Date(`${date}T00:00:00Z`));

/**
 * Activity over the last `span` days as an area that draws itself in, in the brand orange. One
 * series, so no legend; hover or focus shows the day and its count, and the caption under it
 * says the same in words.
 */
export function ActivityChart({
  days,
  today,
  span = 30,
  height = 160,
  label = "Activity, last 30 days",
}: {
  days: ActivityDay[];
  today: string;
  span?: number;
  height?: number;
  label?: string;
}) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const series = useMemo(() => {
    const counts = new Map(days.map((day) => [day.date, day.count]));
    return Array.from({ length: span }, (_, index) => {
      const date = addDays(today, index - span + 1);
      return { date, count: counts.get(date) ?? 0 };
    });
  }, [days, today, span]);
  const max = Math.max(4, ...series.map((point) => point.count));
  const width = 600;
  const pad = { top: 12, bottom: 22 };
  const plot = height - pad.top - pad.bottom;
  const x = (index: number) => (index / (span - 1)) * width;
  const y = (count: number) => pad.top + plot - (count / max) * plot;
  const line = series
    .map(
      (point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point.count).toFixed(1)}`,
    )
    .join(" ");
  const area = `${line} L${width},${pad.top + plot} L0,${pad.top + plot} Z`;
  const total = series.reduce((sum, point) => sum + point.count, 0);
  const active = series.filter((point) => point.count > 0).length;
  const shown = hover === null ? null : series[hover];

  return (
    <figure className="min-w-0">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <figcaption className="text-[0.9375rem] font-semibold">{label}</figcaption>
        <p className="text-[0.75rem] text-muted" aria-live="polite">
          {shown
            ? `${dayLabel(shown.date)}: ${shown.count} ${shown.count === 1 ? "thing" : "things"} done`
            : `${total} things on ${active} ${active === 1 ? "day" : "days"}`}
        </p>
      </div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="block h-[160px] w-full overflow-visible"
          role="img"
          aria-label={`${label}: ${total} things done on ${active} of the last ${span} days.`}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--signal)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--signal)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((share) => (
            <line
              key={share}
              x1="0"
              x2={width}
              y1={pad.top + plot * share}
              y2={pad.top + plot * share}
              stroke="var(--line)"
              strokeDasharray={share === 1 ? undefined : "3 5"}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path d={area} fill={`url(#${id}-fill)`} className="fx-fade" />
          <path
            d={line}
            pathLength={1}
            fill="none"
            stroke="var(--signal)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            className="fx-draw"
          />
          {shown && hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={pad.top}
              y2={pad.top + plot}
              stroke="var(--ink)"
              strokeOpacity="0.35"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {series.map((point, index) => (
            <rect
              key={point.date}
              x={x(index) - width / span / 2}
              y={0}
              width={width / span}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHover(index)}
            />
          ))}
        </svg>
        {shown && hover !== null && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-signal shadow"
            style={{
              left: `${(x(hover) / width) * 100}%`,
              top: `${(y(shown.count) / height) * 100}%`,
            }}
          />
        )}
        <div className="mt-1 flex justify-between font-mono text-[0.6875rem] text-muted">
          <span>{dayLabel(series[0]?.date ?? today)}</span>
          <span>{dayLabel(series[Math.floor(span / 2)]?.date ?? today)}</span>
          <span>Today</span>
        </div>
      </div>
    </figure>
  );
}

export type Slice = { label: string; value: number; total: number; color: string; text: string };

/**
 * A ring per difficulty: how much of each is solved, drawn in as the page opens. The labels and
 * numbers sit beside it in text, so colour is never the only way to tell them apart.
 */
export function DifficultyRings({ slices }: { slices: Slice[] }) {
  const solved = slices.reduce((sum, slice) => sum + slice.value, 0);
  const total = slices.reduce((sum, slice) => sum + slice.total, 0);
  const size = 150;
  const stroke = 10;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
          {slices.map((slice, index) => {
            const r = size / 2 - stroke / 2 - index * (stroke + 4);
            const share = slice.total ? slice.value / slice.total : 0;
            return (
              <g key={slice.label}>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth={stroke}
                />
                {share > 0 && (
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray={`${Math.max(share, 0.02)} 1`}
                    className="fx-ring-in"
                    style={{ "--i": index } as CSSProperties}
                  />
                )}
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-mono text-[1.375rem] font-semibold leading-none">
              <CountUp value={solved} />
            </p>
            <p className="mt-1 text-[0.6875rem] text-muted">of {total.toLocaleString("en-IN")}</p>
          </div>
        </div>
      </div>
      <ul className="grid min-w-0 flex-1 basis-44 gap-2.5">
        {slices.map((slice) => (
          <li key={slice.label} className="flex min-w-0 items-center gap-2.5 text-[0.875rem]">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: slice.color }}
            />
            <span className={`min-w-0 flex-1 font-medium ${slice.text}`}>{slice.label}</span>
            <span className="shrink-0 font-mono">
              {slice.value}/{slice.total}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal bars that grow in one after another, each with its name and value in text. */
export function GrowBars({
  rows,
  unit = "%",
}: {
  rows: { label: string; value: number; max: number; note?: string }[];
  unit?: "%" | "pts";
}) {
  return (
    <ul className="grid gap-3">
      {rows.map((row, index) => {
        const share = row.max ? Math.max(0, Math.min(1, row.value / row.max)) : 0;
        return (
          <li key={row.label} className="min-w-0">
            <div className="flex items-baseline justify-between gap-3 text-[0.875rem]">
              <span className="min-w-0 truncate font-medium">{row.label}</span>
              <span className="shrink-0 font-mono text-[0.8125rem]">
                {unit === "%"
                  ? `${Math.round(share * 100)}%`
                  : `${row.value.toLocaleString("en-IN")} pts`}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-strong">
              <div
                className="fx-grow-x h-full rounded-full"
                style={
                  {
                    width: `${Math.max(share * 100, share > 0 ? 3 : 0)}%`,
                    background: "linear-gradient(90deg, var(--signal), #f59e0b)",
                    "--i": index,
                  } as CSSProperties
                }
              />
            </div>
            {row.note && <p className="mt-1 text-[0.75rem] text-muted">{row.note}</p>}
          </li>
        );
      })}
    </ul>
  );
}
