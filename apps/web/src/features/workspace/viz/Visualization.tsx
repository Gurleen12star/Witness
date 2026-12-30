import type { GivenCase } from "@witness/shared";
import { useEffect, useId, useMemo, useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { RichText } from "../blocks/RichText";
import { filmFor, type Film, type Frame, type Tone } from "./frames";

const TONE: Record<Tone, string> = {
  now: "border-signal bg-signal text-on-signal",
  in: "border-signal/60 bg-signal-soft text-ink",
  done: "border-line-strong bg-surface-strong text-ink",
  off: "border-line bg-canvas text-muted opacity-45",
  hit: "border-success bg-success-soft text-ink",
};
const PLAIN = "border-line-strong bg-canvas text-ink";

/** How the pattern moves through the problem's own examples, played, paused or dragged by hand. */
export function Visualization({
  course,
  id,
  cases,
}: {
  course: string;
  id: string;
  cases: readonly GivenCase[];
}) {
  const films = useMemo(
    () =>
      cases
        .flatMap(({ args }) => {
          const film = filmFor(course, id, args);
          return film && film.frames.length > 1 ? [film] : [];
        })
        .slice(0, 2),
    [course, id, cases],
  );
  const [which, setWhich] = useState(0);
  const film = films[which] ?? films[0];
  if (!film) return null;
  return (
    <details open className="group/viz mt-6 overflow-hidden rounded-2xl border border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 bg-surface px-4 py-2 [&::-webkit-details-marker]:hidden">
        <h2 className="text-[0.9375rem] font-semibold">Visualization</h2>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 text-muted transition-transform group-open/viz:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </summary>
      {films.length > 1 && (
        <div
          role="group"
          aria-label="Which example"
          className="flex gap-1 border-t border-line px-3 pt-3"
        >
          {films.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === which}
              onClick={() => setWhich(i)}
              className="min-h-8 rounded-lg px-3 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-surface-strong aria-pressed:text-ink"
            >
              Example {i + 1}
            </button>
          ))}
        </div>
      )}
      <Player key={which} film={film} />
    </details>
  );
}

function Player({ film }: { film: Film }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const still = useReducedMotion();
  const label = useId();
  const last = film.frames.length - 1;
  const frame = film.frames[at] as Frame;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => {
        if (at >= last) setPlaying(false);
        else setAt(at + 1);
      },
      still ? 2600 : 1900,
    );
    return () => window.clearTimeout(timer);
  }, [playing, at, last, still]);
  const step = (to: number) => {
    setPlaying(false);
    setAt(Math.min(last, Math.max(0, to)));
  };
  const button =
    "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line-strong text-ink transition-colors hover:border-ink disabled:opacity-40";
  return (
    <div className="grid min-w-0 gap-3 border-t border-line p-4">
      <p id={label} className="text-[0.875rem] font-medium text-muted">
        {film.title}
      </p>
      <div className="grid min-h-[7.5rem] min-w-0 content-center gap-3 overflow-x-auto">
        {frame.nodes && <Tree frame={frame} />}
        {frame.rows.map((row, r) => (
          <div key={r} className="min-w-0">
            {row.label && <p className="mb-1 text-[0.75rem] text-muted">{row.label}</p>}
            <ol className="flex flex-wrap gap-1">
              {row.cells.map((cell, i) => (
                <li key={i} className="grid justify-items-center gap-0.5">
                  <span
                    className={`grid h-9 min-w-9 place-items-center rounded-lg border px-1.5 font-mono text-[0.8125rem] font-semibold transition-colors duration-300 ${cell.tone ? TONE[cell.tone] : PLAIN}`}
                  >
                    {cell.text}
                  </span>
                  {row.marks && (
                    <span className="min-h-4 font-mono text-[0.6875rem] whitespace-nowrap text-signal-strong">
                      {row.marks[i] ?? ""}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ))}
        {frame.side && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 rounded-lg bg-surface px-3 py-2 text-[0.8125rem]">
            <span className="text-muted">{frame.side.label}:</span>
            {frame.side.items.length === 0 && <span className="text-muted">empty</span>}
            {frame.side.items.map((item, i) => (
              <span
                key={`${String(i)}-${item}`}
                className="rounded border border-line-strong bg-canvas px-1.5 font-mono"
              >
                {item}
              </span>
            ))}
          </div>
        )}
      </div>
      <p aria-live="polite" className="min-h-[3.2em] text-[0.875rem] leading-relaxed text-ink/90">
        <RichText text={frame.say} />
      </p>
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className={button}
          disabled={at === 0}
          onClick={() => step(at - 1)}
          aria-label="Step back"
        >
          <Icon d="M10.5 3.5 6 8l4.5 4.5" />
        </button>
        <button
          type="button"
          className={`${button} w-auto gap-1.5 px-3 text-[0.8125rem] font-medium`}
          onClick={() => {
            if (at >= last) setAt(0);
            setPlaying((value) => !value || at >= last);
          }}
        >
          {playing ? "Pause" : at >= last ? "Replay" : "Play"}
        </button>
        <button
          type="button"
          className={button}
          disabled={at >= last}
          onClick={() => step(at + 1)}
          aria-label="Step forward"
        >
          <Icon d="M5.5 3.5 10 8l-4.5 4.5" />
        </button>
        <input
          type="range"
          min={0}
          max={last}
          value={at}
          aria-labelledby={label}
          aria-valuetext={`Step ${String(at + 1)} of ${String(last + 1)}`}
          onChange={(event) => step(Number(event.currentTarget.value))}
          className="h-6 min-w-0 flex-1 accent-[var(--signal)]"
        />
        <span className="shrink-0 font-mono text-[0.75rem] text-muted tabular-nums">
          {at + 1}/{last + 1}
        </span>
      </div>
      <p className="text-[0.75rem] text-muted">
        This shows how the pattern moves through the example. Turning it into the answer is your
        part.
      </p>
    </div>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    className="size-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

const NODE: Record<Tone, string> = {
  now: "fill-signal stroke-signal",
  in: "fill-signal-soft stroke-signal",
  done: "fill-surface-strong stroke-line-strong",
  off: "fill-canvas stroke-line",
  hit: "fill-success-soft stroke-success",
};
function Tree({ frame }: { frame: Frame }) {
  const nodes = frame.nodes ?? [];
  const deep = Math.max(...nodes.map((node) => node.y), 0);
  const [w, h] = [360, 34 + deep * 46 + 20];
  const x = (value: number) => 16 + value * (w - 32);
  const y = (value: number) => 20 + value * 46;
  return (
    <svg
      role="img"
      aria-label={`A tree of ${String(nodes.length)} nodes`}
      viewBox={`0 0 ${String(w)} ${String(h)}`}
      className="mx-auto block w-full max-w-[26rem]"
    >
      {frame.links?.map(([a, b]) => {
        const [from, to] = [nodes[a], nodes[b]];
        return (
          from &&
          to && (
            <line
              key={`${String(a)}-${String(b)}`}
              x1={x(from.x)}
              y1={y(from.y)}
              x2={x(to.x)}
              y2={y(to.y)}
              className="stroke-line-strong"
              strokeWidth="1.5"
            />
          )
        );
      })}
      {nodes.map((node, i) => (
        <g key={i}>
          <circle
            cx={x(node.x)}
            cy={y(node.y)}
            r="14"
            strokeWidth="1.5"
            className={node.tone ? NODE[node.tone] : "fill-canvas stroke-line-strong"}
          />
          <text
            x={x(node.x)}
            y={y(node.y) + 4}
            textAnchor="middle"
            className={`font-mono text-[11px] font-semibold ${node.tone === "now" ? "fill-on-signal" : "fill-ink"}`}
          >
            {node.text}
          </text>
        </g>
      ))}
    </svg>
  );
}
