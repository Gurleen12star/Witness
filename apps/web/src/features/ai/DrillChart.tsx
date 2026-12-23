import type { Chart } from "@witness/content/drills";
import { useId, type CSSProperties } from "react";

const W = 460;
const H = 280;
const PAD = { left: 52, right: 18, top: 16, bottom: 46 };
const COLOURS = ["var(--signal)", "var(--code-function)", "var(--success)"];
const DASH = [undefined, "7 4", "2 4"];

/** Round steps for an axis: 1, 2 or 5 times a power of ten. */
function ticks(from: number, to: number, about = 5): number[] {
  const raw = (to - from) / about;
  if (!(raw > 0)) return [from];
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((n) => n * size >= raw) ?? 10) * size;
  const out: number[] = [];
  for (let v = Math.ceil(from / step - 1e-9) * step; v <= to + step * 1e-6; v += step)
    out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** The chart of a "read the graph" drill: lines, dots or bars, drawn in as it appears. */
export function DrillChart({ chart }: { chart: Chart }) {
  const id = useId();
  const all = chart.series.flatMap((series) => series.points);
  const bars = Boolean(chart.labels);
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const x0 = bars ? -0.6 : Math.min(...xs);
  const x1 = bars ? (chart.labels?.length ?? 1) - 0.4 : Math.max(...xs);
  const low = chart.yFrom ?? Math.min(0, ...ys);
  const high = chart.yTo ?? Math.max(...ys) * 1.08;
  const px = (x: number) => PAD.left + ((x - x0) / (x1 - x0)) * (W - PAD.left - PAD.right);
  const py = (y: number) =>
    H - PAD.bottom - ((y - low) / (high - low)) * (H - PAD.top - PAD.bottom);
  const barSeries = chart.series.filter((series) => series.mark === "bars");
  const barWide = (px(1) - px(0)) * (barSeries.length > 1 ? 0.38 : 0.62);
  return (
    <figure className="grid min-w-0 gap-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={chart.alt}
        className="h-auto w-full text-[15px] sm:text-[11px]"
      >
        <clipPath id={id}>
          <rect
            className="drill-wipe"
            x={PAD.left - 8}
            y={0}
            width={W - PAD.left - PAD.right + 16}
            height={H}
          />
        </clipPath>
        {ticks(low, high).map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={py(v)}
              y2={py(v)}
              stroke={v === 0 ? "var(--line-strong)" : "var(--line)"}
            />
            <text x={PAD.left - 8} y={py(v) + 4} textAnchor="end" fill="var(--muted)">
              {v}
            </text>
          </g>
        ))}
        {(chart.labels ?? ticks(x0, x1, 6)).map((v, i) => (
          <text
            key={v}
            x={px(typeof v === "number" ? v : i)}
            y={H - PAD.bottom + 18}
            textAnchor="middle"
            fill="var(--muted)"
          >
            {v}
          </text>
        ))}
        <text x={(PAD.left + W - PAD.right) / 2} y={H - 8} textAnchor="middle" fill="var(--ink)">
          {chart.x}
        </text>
        <text
          transform={`translate(13 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`}
          textAnchor="middle"
          fill="var(--ink)"
        >
          {chart.y}
        </text>
        <g clipPath={`url(#${id})`}>
          {chart.series.map((series, s) => {
            const colour = COLOURS[s % COLOURS.length];
            if (series.mark === "line")
              return (
                <polyline
                  key={series.name}
                  points={series.points.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")}
                  fill="none"
                  stroke={colour}
                  strokeWidth="2.25"
                  strokeDasharray={DASH[s]}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              );
            if (series.mark === "dots")
              return series.points.map(([x, y], i) => (
                <circle
                  key={`${series.name}-${i}`}
                  cx={px(x)}
                  cy={py(y)}
                  r="4.5"
                  fill={colour}
                  stroke="var(--canvas)"
                  strokeWidth="1.5"
                />
              ));
            const place = barSeries.indexOf(series);
            const shift =
              barSeries.length > 1 ? (place - (barSeries.length - 1) / 2) * (barWide + 2) : 0;
            return series.points.map(([x, y], i) => (
              <rect
                key={`${series.name}-${i}`}
                className="drill-bar"
                style={{ "--i": i } as CSSProperties}
                x={px(x) + shift - barWide / 2}
                y={py(y)}
                width={barWide}
                height={Math.max(0, py(Math.max(low, 0)) - py(y))}
                rx="3"
                fill={colour}
              />
            ));
          })}
        </g>
      </svg>
      {chart.series.length > 1 && (
        <figcaption className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.8125rem]">
          {chart.series.map((series, s) => (
            <span key={series.name} className="inline-flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 24 10" className="h-2.5 w-6">
                {series.mark === "line" ? (
                  <line
                    x1="1"
                    x2="23"
                    y1="5"
                    y2="5"
                    stroke={COLOURS[s % COLOURS.length]}
                    strokeWidth="2.5"
                    strokeDasharray={DASH[s]}
                  />
                ) : series.mark === "dots" ? (
                  <circle cx="12" cy="5" r="4" fill={COLOURS[s % COLOURS.length]} />
                ) : (
                  <rect x="5" width="14" height="10" rx="2" fill={COLOURS[s % COLOURS.length]} />
                )}
              </svg>
              {series.name}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
