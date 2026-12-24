import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type SVGProps,
} from "react";
import { createPortal } from "react-dom";
import { INK, fmt, type Plot } from "./math";

/** Light axes through zero (or along the edges), with a few ticks. */
export function Axes({ p, ticks = 4, grid = true }: { p: Plot; ticks?: number; grid?: boolean }) {
  const xs = Array.from({ length: ticks + 1 }, (_, i) => p.x[0] + ((p.x[1] - p.x[0]) * i) / ticks);
  const ys = Array.from({ length: ticks + 1 }, (_, i) => p.y[0] + ((p.y[1] - p.y[0]) * i) / ticks);
  const x0 = p.y[0] <= 0 && p.y[1] >= 0 ? p.sy(0) : p.sy(p.y[0]);
  const y0 = p.x[0] <= 0 && p.x[1] >= 0 ? p.sx(0) : p.sx(p.x[0]);
  return (
    <g aria-hidden="true" fontSize="9" fill={INK.muted}>
      {grid &&
        xs.map((v) => (
          <line
            key={`gx${v}`}
            x1={p.sx(v)}
            x2={p.sx(v)}
            y1={p.sy(p.y[0])}
            y2={p.sy(p.y[1])}
            stroke={INK.line}
          />
        ))}
      {grid &&
        ys.map((v) => (
          <line
            key={`gy${v}`}
            y1={p.sy(v)}
            y2={p.sy(v)}
            x1={p.sx(p.x[0])}
            x2={p.sx(p.x[1])}
            stroke={INK.line}
          />
        ))}
      <line x1={p.sx(p.x[0])} x2={p.sx(p.x[1])} y1={x0} y2={x0} stroke={INK.strong} />
      <line y1={p.sy(p.y[0])} y2={p.sy(p.y[1])} x1={y0} x2={y0} stroke={INK.strong} />
      {xs.map((v) => (
        <text key={`tx${v}`} x={p.sx(v)} y={p.h - p.pad + 13} textAnchor="middle">
          {fmt(v, Math.abs(p.x[1] - p.x[0]) < 5 ? 1 : 0)}
        </text>
      ))}
      {ys.map((v) => (
        <text key={`ty${v}`} x={p.pad - 5} y={p.sy(v) + 3} textAnchor="end">
          {fmt(v, Math.abs(p.y[1] - p.y[0]) < 5 ? 1 : 0)}
        </text>
      ))}
    </g>
  );
}

/** An arrow from one point to another, in drawing coordinates. */
export function Arrow({
  from,
  to,
  color,
  width = 2.25,
  label,
}: {
  from: [number, number];
  to: [number, number];
  color: string;
  width?: number;
  label?: string;
}) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const head = Math.min(9, length * 0.45);
  const left: [number, number] = [
    x2 - head * Math.cos(angle - 0.42),
    y2 - head * Math.sin(angle - 0.42),
  ];
  const right: [number, number] = [
    x2 - head * Math.cos(angle + 0.42),
    y2 - head * Math.sin(angle + 0.42),
  ];
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      {length > 2 && <path d={`M${left.join(",")}L${x2},${y2}L${right.join(",")}Z`} fill={color} />}
      {label && (
        <text
          x={x2 + 7 * Math.cos(angle) + 3}
          y={y2 + 7 * Math.sin(angle) + 3}
          fontSize="11"
          fontWeight="600"
          fill={color}
        >
          {label}
        </text>
      )}
    </g>
  );
}

/** What a point says about itself: its values, then what they mean. */
export type Tale = { title: string; values: string; means: string };
type Teller = {
  /** The point that's being read: the one under the pointer, else the one last chosen. */
  told: string | null;
  /** Where its words go. A point writes them itself, so they follow every slider. */
  card: HTMLElement | null;
  over: (id: string | null) => void;
  keep: (id: string) => void;
  join: () => () => void;
};
const TellerContext = createContext<Teller | null>(null);

/** The drawing area: scales with its column, never wider than it. */
export function Canvas({
  w = 360,
  h = 220,
  label,
  children,
  onPointer,
}: {
  w?: number;
  h?: number;
  label: string;
  children: ReactNode;
  /** Pointer position in viewBox coordinates, while pressed. */
  onPointer?: (x: number, y: number) => void;
}) {
  const [over, setOver] = useState<string | null>(null);
  const [kept, setKept] = useState<string | null>(null);
  const [card, setCard] = useState<HTMLElement | null>(null);
  /** How many points of the drawing can speak. */
  const [speakers, setSpeakers] = useState(0);
  const join = useCallback(() => {
    setSpeakers((n) => n + 1);
    return () => setSpeakers((n) => n - 1);
  }, []);
  const told = over ?? kept;
  const teller = useMemo<Teller>(
    () => ({ told, card, over: setOver, keep: setKept, join }),
    [told, card, join],
  );
  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!onPointer) return;
    if (event.type === "pointermove" && event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    onPointer(
      ((event.clientX - box.left) / box.width) * w,
      ((event.clientY - box.top) / box.height) * h,
    );
  };
  return (
    <TellerContext.Provider value={teller}>
      <svg
        role={speakers ? "group" : "img"}
        aria-label={label}
        viewBox={`0 0 ${w} ${h}`}
        className={`lab-canvas block h-auto w-full select-none ${onPointer ? "cursor-crosshair touch-none" : ""}`}
        onPointerDown={move}
        onPointerMove={move}
      >
        {children}
      </svg>
      {speakers > 0 && (
        <TaleBox ref={setCard}>
          {told === null && (
            <span className="text-muted">Point at or tap any point to read it.</span>
          )}
        </TaleBox>
      )}
    </TellerContext.Provider>
  );
}

/** Where a point's words appear. It keeps its height, so nothing jumps. */
function TaleBox({
  ref,
  children,
}: {
  ref?: (element: HTMLElement | null) => void;
  children: ReactNode;
}) {
  return (
    <p
      ref={ref}
      aria-live="polite"
      className="mx-1 mt-1 mb-1 min-h-[4.25rem] rounded-lg bg-surface px-3 py-2 text-[0.8125rem] leading-relaxed"
    >
      {children}
    </p>
  );
}

function TaleWords({ tale }: { tale: Tale }) {
  return (
    <>
      <span className="font-semibold">{tale.title}</span>{" "}
      <span className="font-mono text-[0.78rem] tabular-nums">{tale.values}</span>
      <span className="block text-pretty text-muted">{tale.means}</span>
    </>
  );
}

/** What the chosen point of a studio says. */
export function TaleCard({ tale, hint }: { tale: Tale | null; hint: string }) {
  return (
    <TaleBox>
      {tale ? <TaleWords tale={tale} /> : <span className="text-muted">{hint}</span>}
    </TaleBox>
  );
}

/**
 * A point that can be read: pointing at it, tapping it or reaching it with the keyboard says what
 * it is. One Tab stop for them all; the arrow keys walk from point to point.
 */
export function Dot({
  tale,
  r,
  ...circle
}: Omit<SVGProps<SVGCircleElement>, "r"> & { r: number; tale: Tale }) {
  const teller = useContext(TellerContext);
  const id = useId();
  const [first, setFirst] = useState(false);
  const join = teller?.join;
  useEffect(() => join?.(), [join]);
  const place = useCallback((element: SVGCircleElement | null) => {
    if (element) setFirst(element.ownerSVGElement?.querySelector("[data-dot]") === element);
  }, []);
  const walk = (event: KeyboardEvent<SVGCircleElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const all = [
      ...(event.currentTarget.ownerSVGElement?.querySelectorAll<SVGCircleElement>("[data-dot]") ??
        []),
    ];
    all.at((all.indexOf(event.currentTarget) + by) % all.length)?.focus();
  };
  const told = teller?.told === id;
  return (
    <>
      <circle
        {...circle}
        ref={place}
        data-dot=""
        r={r}
        role="button"
        tabIndex={first ? 0 : -1}
        aria-label={`${tale.title} ${tale.values}`}
        className={`lab-dot ${circle.className ?? ""}`}
        data-told={told || undefined}
        onPointerDown={(event) => event.stopPropagation()}
        onPointerEnter={() => teller?.over(id)}
        onPointerLeave={() => teller?.over(null)}
        onClick={() => teller?.keep(id)}
        onFocus={() => teller?.keep(id)}
        onKeyDown={walk}
      />
      {told && teller?.card && createPortal(<TaleWords tale={tale} />, teller.card)}
    </>
  );
}

/** A labelled slider with its value beside it. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  digits = 2,
  suffix = "",
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  digits?: number;
  suffix?: string;
  display?: string;
}) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="grid min-w-0 gap-1">
      <div className="flex min-w-0 items-baseline justify-between gap-2 text-[0.8125rem]">
        <label htmlFor={id} className="min-w-0 truncate text-muted">
          {label}
        </label>
        <output htmlFor={id} className="shrink-0 font-mono text-[0.78rem] tabular-nums text-ink">
          {display ?? `${fmt(value, digits)}${suffix}`}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="lab-range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
    </div>
  );
}

/** One number the lab reads out, with a name. */
export function Readout({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "a" | "b" | "c" | "d" | undefined;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-canvas px-2.5 py-1.5">
      <p className="truncate text-[0.6875rem] text-muted">{label}</p>
      <p
        className="lab-value truncate font-mono text-[0.875rem] font-semibold tabular-nums"
        style={{ color: tone ? INK[tone] : INK.ink }}
      >
        {value}
      </p>
    </div>
  );
}

/** A row of choices, one picked. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex min-w-0 flex-wrap gap-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={`h-7 rounded-md border px-2.5 text-[0.78rem] font-medium transition-colors ${
            value === option.id
              ? "border-ink bg-ink text-canvas"
              : "border-line-strong bg-canvas text-ink hover:border-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const labButton =
  "inline-flex h-7 items-center rounded-md border border-line-strong bg-canvas px-2.5 text-[0.78rem] font-medium text-ink transition-colors hover:border-ink disabled:opacity-50";

/** A lab's layout: the drawing, its controls, and what it reads out. */
export function LabBody({
  canvas,
  controls,
  readouts,
}: {
  canvas: ReactNode;
  controls: ReactNode;
  readouts?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="min-w-0 rounded-lg border border-line bg-canvas p-1.5">{canvas}</div>
      <div className="grid min-w-0 content-start gap-3">
        <div className="grid min-w-0 gap-3">{controls}</div>
        {readouts && <div className="grid min-w-0 grid-cols-2 gap-2">{readouts}</div>}
      </div>
    </div>
  );
}
