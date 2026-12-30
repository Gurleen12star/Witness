import type { CodeLanguage, PlayId } from "@witness/shared";
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

/**
 * One idea to play with. `View` draws the state and changes it; `call` and `out` are what a student
 * would type at a prompt and see, worked out from the same state as the picture.
 */
export type Concept<S> = {
  id: PlayId;
  title: string;
  blurb: string;
  formula: string;
  hint: string;
  language: CodeLanguage;
  code: string;
  start: S;
  View: (props: { s: S; set: (next: S) => void }) => ReactNode;
  call: (s: S) => string;
  out: (s: S) => string;
  /** Small things to bring about, ticked by themselves. */
  goals: readonly (readonly [text: string, reached: (s: S) => boolean])[];
  /** The lines of the code that matter right now, from 1. */
  lines?: (s: S) => number[];
  /** Moves the state on by itself, for ideas that run. */
  tick?: (s: S) => S;
  every?: number;
};
/** Keeps each concept's own state type inside, and one type for the list outside. */
export const concept = <S,>(entry: Concept<S>) => entry as unknown as Concept<unknown>;

export const num = (value: number, digits = 2) => String(Number(value.toFixed(digits)));
export const list = (values: readonly (number | string)[]) => `[${values.join(", ")}]`;

/** A point to drag, with the arrow keys as well. Positions are the drawing's own units. */
export function Handle({
  x,
  y,
  label,
  value,
  onMove,
  step = 4,
  r = 7,
}: {
  x: number;
  y: number;
  label: string;
  value: string;
  onMove: (x: number, y: number) => void;
  step?: number;
  r?: number;
}) {
  const ref = useRef<SVGGElement>(null);
  const move = (event: PointerEvent<SVGGElement>) => {
    const svg = ref.current?.ownerSVGElement;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    onMove(at.x, at.y);
  };
  const key = (event: KeyboardEvent) => {
    const by = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];
    if (!by) return;
    event.preventDefault();
    onMove(x + (by[0] ?? 0), y + (by[1] ?? 0));
  };
  return (
    <g
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={value}
      aria-valuenow={Math.round(x)}
      className="play-handle cursor-grab touch-none outline-none active:cursor-grabbing"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
      }}
      onKeyDown={key}
    >
      <circle cx={x} cy={y} r={r * 2.4} fill="transparent" />
      <circle cx={x} cy={y} r={r} className="fill-signal stroke-canvas" strokeWidth="2" />
    </g>
  );
}

export function Slide({
  label,
  value,
  min,
  max,
  step = 1,
  show,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  show?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid min-w-0 gap-1 text-[0.8125rem]">
      <span className="flex justify-between gap-3">
        <span className="text-muted">{label}</span>
        <span className="font-mono font-semibold tabular-nums">{show ?? num(value)}</span>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={show ?? num(value)}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className="h-6 w-full accent-[var(--signal)]"
      />
    </div>
  );
}

export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="min-h-8 rounded-lg border border-line-strong px-2.5 text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink aria-pressed:border-signal aria-pressed:bg-signal-soft aria-pressed:text-ink"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/** A row of boxes with their places under them. */
export function Boxes({
  items,
  tone,
  under,
  onPick,
}: {
  items: readonly (number | string)[];
  tone: (i: number) => "now" | "in" | "off" | "hit" | "done" | undefined;
  under?: (i: number) => string;
  onPick?: (i: number) => void;
}) {
  const COLOUR = {
    now: "border-signal bg-signal text-on-signal",
    in: "border-signal/60 bg-signal-soft",
    off: "border-line opacity-40",
    hit: "border-success bg-success-soft",
    done: "border-line-strong bg-surface-strong",
  };
  return (
    <ol className="flex flex-wrap justify-center gap-1.5">
      {items.map((item, i) => {
        const at = tone(i);
        const style = `grid h-10 min-w-10 place-items-center rounded-lg border px-1.5 font-mono text-[0.875rem] font-semibold transition-colors duration-200 ${at ? COLOUR[at] : "border-line-strong bg-canvas"}`;
        return (
          <li key={i} className="grid justify-items-center gap-0.5">
            {onPick ? (
              <button
                type="button"
                className={`${style} hover:border-ink`}
                onClick={() => onPick(i)}
              >
                {item}
              </button>
            ) : (
              <span className={style}>{item}</span>
            )}
            <span className="min-h-4 font-mono text-[0.6875rem] text-muted">
              {under?.(i) ?? ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
export const again =
  "min-h-9 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink";
