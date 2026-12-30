import type { Difficulty } from "@witness/shared";
import type { CSSProperties, ReactNode } from "react";
import { CountUp } from "./charts";
import { useHeadingFocus } from "./focus";
import type { Attendance } from "@witness/content";
import { heatmap, longDate, monthLabels, type HeatCell } from "./model";

/** A panel on the dashboard. `delay` staggers its entrance with its neighbours (in steps). */
export function Panel({
  children,
  className = "",
  delay = 0,
  as: Tag = "section",
  label,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "section" | "div" | "article";
  label?: string;
}) {
  return (
    <Tag
      aria-label={label}
      className={`dash-rise min-w-0 rounded-xl border border-line bg-canvas ${className}`}
      style={{ "--dash-delay": `${delay * 60}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** A tab's title and one line about it. */
export function TabHeading({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children?: ReactNode;
}) {
  useHeadingFocus();
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1
          id="tab-title"
          data-view-heading
          tabIndex={-1}
          aria-label={title}
          className="text-[1.875rem] leading-tight font-semibold tracking-[-0.025em] text-balance outline-none sm:text-[2.25rem]"
        >
          <Words text={title} />
        </h1>
        <span aria-hidden="true" className="fx-underline mt-2.5" />
        <p className="dash-rise mt-3 max-w-[62ch] text-[0.9375rem] text-pretty text-muted [--dash-delay:220ms]">
          {lead}
        </p>
      </div>
      {children}
    </div>
  );
}

/** Text that writes itself in word by word. Screen readers get the whole text from the parent. */
export function Words({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <span aria-hidden="true">
      {text.split(" ").map((word, index) => (
        <span key={`${word}-${index}`}>
          <span className="fx-word" style={{ "--i": index + start } as CSSProperties}>
            {word}
          </span>
          {index < text.split(" ").length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

/** A thin bar that fills to a share, from 0 to 1. */
export function Bar({
  share,
  label,
  tone = "signal",
}: {
  share: number;
  label: string;
  tone?: "signal" | "ink" | "success";
}) {
  const percent = Math.round(Math.max(0, Math.min(1, share)) * 100);
  const fill = tone === "signal" ? "bg-signal" : tone === "success" ? "bg-success" : "bg-ink";
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-strong"
    >
      <div
        className={`dash-fill h-full rounded-full ${fill}`}
        style={{ "--dash-share": `${percent}%` } as CSSProperties}
      />
    </div>
  );
}

/** A ring that fills to a share, with the percentage in the middle. */
export function Ring({
  share,
  size = 56,
  label,
  colour,
}: {
  share: number;
  size?: number;
  label: string;
  /** A stroke colour of its own; brand orange when left out. */
  colour?: string;
}) {
  const percent = Math.round(Math.max(0, Math.min(1, share)) * 100);
  const r = 15.5;
  const circumference = 2 * Math.PI * r;
  return (
    <div
      role="img"
      aria-label={`${label}: ${percent}% done`}
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          strokeWidth="3"
          className="stroke-surface-strong"
        />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="dash-ring stroke-signal"
          strokeDasharray={circumference}
          style={
            {
              "--dash-offset": `${circumference * (1 - percent / 100)}`,
              "--dash-full": `${circumference}`,
              ...(colour ? { stroke: colour } : {}),
            } as CSSProperties
          }
        />
      </svg>
      <span
        aria-hidden="true"
        className={`font-mono font-medium tabular-nums ${size >= 96 ? "text-[1.5rem] font-semibold" : "text-[0.75rem]"}`}
      >
        {percent}%
      </span>
    </div>
  );
}

const DIFFICULTY: Record<Difficulty, { label: string; className: string }> = {
  easy: { label: "Easy", className: "text-success" },
  medium: { label: "Medium", className: "text-[#b45309] dark:text-[#fbbf24]" },
  hard: { label: "Hard", className: "text-[#b91c1c] dark:text-[#f87171]" },
};

export function DifficultyLabel({ difficulty }: { difficulty: Difficulty }) {
  const { label, className } = DIFFICULTY[difficulty];
  return <span className={`text-[0.8125rem] font-medium ${className}`}>{label}</span>;
}

/** A small rounded label, such as "In your plan". */
export function Pill({
  children,
  tone = "plain",
}: {
  children: ReactNode;
  tone?: "plain" | "signal" | "success" | "muted";
}) {
  const tones = {
    plain: "border-line-strong text-ink",
    signal: "border-transparent bg-signal-soft text-signal",
    success: "border-transparent bg-success-soft text-success",
    muted: "border-line text-muted",
  } as const;
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center rounded-full border px-2.5 text-[0.75rem] font-medium whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** A tick in a circle for done, a ring for not yet. */
export function DoneMark({
  done,
  size = 18,
  label,
}: {
  done: boolean;
  size?: number;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      className={`shrink-0 ${done ? "text-success" : "text-line-strong"}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {done ? (
        <>
          <circle cx="10" cy="10" r="9" fill="currentColor" />
          <path
            d="M6 10.4 8.7 13 14 7.6"
            fill="none"
            stroke="var(--canvas)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------------------ Attendance */

const CELL = [
  "bg-surface-strong",
  "bg-signal/25",
  "bg-signal/50",
  "bg-signal/75",
  "bg-signal",
] as const;

const DAY_NAMES = ["Mon", "", "Wed", "", "Fri", "", ""];

/**
 * The attendance calendar: a square per day, darker for busier days, a column per week. It
 * scrolls sideways on narrow screens, starting at today's end.
 */
export function Heatmap({
  attendance,
  weeks = 53,
  caption,
}: {
  attendance: Attendance;
  weeks?: number;
  caption: string;
}) {
  const columns = heatmap(attendance, weeks);
  const months = monthLabels(columns);
  return (
    <figure className="min-w-0">
      <div
        className="overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:thin]"
        ref={(element) => {
          // Open at today, the right-hand end.
          if (element) element.scrollLeft = element.scrollWidth;
        }}
        // A region that scrolls sideways must be reachable by keyboard, to scroll it with arrows.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <div className="inline-grid grid-cols-[auto_1fr] gap-x-2">
          <span aria-hidden="true" />
          <div className="relative mb-1 h-4" style={{ width: weeks * 14 - 3 }} aria-hidden="true">
            {months.map((month) => (
              <span
                key={`${month.index}-${month.label}`}
                className="absolute top-0 text-[0.6875rem] text-muted"
                style={{ left: month.index * 14 }}
              >
                {month.label}
              </span>
            ))}
          </div>
          <div
            className="grid grid-rows-7 gap-[3px] pr-0.5 text-[0.625rem] leading-[11px] text-muted"
            aria-hidden="true"
          >
            {DAY_NAMES.map((name, index) => (
              <span key={index} className="h-[11px]">
                {name}
              </span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
            {columns.flatMap((column, x) =>
              column.map((cell, y) => <Day key={cell.date} cell={cell} order={x + y} />),
            )}
          </div>
        </div>
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-muted">
        <span>{caption}</span>
        <span className="flex items-center gap-1" aria-hidden="true">
          Less
          {CELL.map((tone) => (
            <span key={tone} className={`size-[11px] rounded-[3px] ${tone}`} />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  );
}

function Day({ cell, order }: { cell: HeatCell; order: number }) {
  if (cell.future) return <span className="size-[11px]" aria-hidden="true" />;
  const label = `${longDate(cell.date)}: ${cell.count === 0 ? "no activity" : `${cell.count} ${cell.count === 1 ? "thing" : "things"} done`}`;
  // Each square names its day on hover; screen readers get the summary in the caption instead
  // of 371 squares one by one.
  return (
    <span
      title={label}
      aria-hidden="true"
      className={`dash-cell size-[11px] rounded-[3px] ${CELL[cell.level]}`}
      style={{ "--dash-cell": `${Math.min(order, 60) * 12}ms` } as CSSProperties}
    />
  );
}

/** One figure with its name, for the report. */
export function Figure({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[1.75rem] leading-none font-semibold tracking-[-0.02em] tabular-nums">
        {/^[\d,]+$/.test(value) ? <CountUp value={Number(value.replace(/,/g, ""))} /> : value}
      </p>
      <p className="mt-2 text-[0.8125rem] text-ink">{label}</p>
      {hint && <p className="mt-0.5 text-[0.75rem] text-muted">{hint}</p>}
    </div>
  );
}
