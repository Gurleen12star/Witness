import type { ReactNode } from "react";
import { Words } from "@/features/dashboard/parts";

/**
 * A view's heading, in the dashboard's language: the title writes itself in word by word, an
 * orange line sweeps under it, and the lead rises in after. The title takes focus on a new view.
 */
export function ViewHead({
  title,
  lead,
  action,
  eyebrow,
}: {
  title: string;
  lead?: ReactNode;
  action?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-[48rem]">
        {eyebrow && (
          <div className="dash-rise mb-2 min-w-0 text-[0.8125rem] text-muted">{eyebrow}</div>
        )}
        <h1
          tabIndex={-1}
          data-view-heading
          aria-label={title}
          className="text-[1.875rem] leading-tight font-semibold tracking-[-0.025em] text-balance break-words outline-none sm:text-[2.25rem]"
        >
          <Words text={title} />
        </h1>
        <span aria-hidden="true" className="fx-underline mt-2.5" />
        {lead && (
          <p className="dash-rise mt-3 max-w-[62ch] text-[0.9375rem] leading-relaxed text-pretty text-muted [--dash-delay:220ms]">
            {lead}
          </p>
        )}
      </div>
      {action && (
        <div className="dash-rise flex shrink-0 flex-wrap gap-2 [--dash-delay:280ms]">{action}</div>
      )}
    </div>
  );
}

/** A thin progress bar that fills as it appears. */
export function Meter({ share, label }: { share: number; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, share)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="ai-meter h-1.5 w-full overflow-hidden rounded-full bg-line"
    >
      <span className="block h-full rounded-full bg-signal" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Tag({
  children,
  tone = "plain",
}: {
  children: ReactNode;
  tone?: "plain" | "signal" | "success";
}) {
  const tones = {
    plain: "border-line-strong text-muted",
    signal: "border-signal/40 bg-signal-soft text-ink",
    success: "border-success/40 bg-success-soft text-ink",
  } as const;
  return (
    <span
      className={`inline-flex h-6 max-w-full items-center truncate rounded-full border px-2 text-[0.72rem] font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** A tick in a circle, filled when done. */
export function DoneMark({ done, label }: { done: boolean; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${
        done ? "border-success bg-success text-on-success" : "border-line-strong text-transparent"
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m4 8.5 2.5 2.5L12 5.5" />
      </svg>
    </span>
  );
}

/** A course's mark: two letters in a rounded tile, coloured by the course's family. */
export function CourseMark({ id, title }: { id: string; title: string }) {
  const family =
    id.startsWith("python") || id === "sql_ds"
      ? "var(--code-function)"
      : id.startsWith("maths") || id.startsWith("stats")
        ? "var(--code-keyword)"
        : id === "data_analysis" || id === "data_viz" || id === "time_series"
          ? "var(--code-type)"
          : id === "mlops" || id === "agents"
            ? "var(--success)"
            : "var(--signal)";
  const letters = title
    .replace(/[^A-Za-z/ ]/g, "")
    .split(/[ /]+/)
    .filter((word) => word.length > 1 && !["for", "and", "the"].includes(word.toLowerCase()))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-xl font-mono text-[0.8125rem] font-semibold"
      style={{
        color: "var(--ink)",
        background: `color-mix(in srgb, ${family} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${family} 30%, transparent)`,
      }}
    >
      {letters || "AI"}
    </span>
  );
}

/** The small arrow that nudges forward when its button or link is pointed at. */
export function Arrow({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={`${className} transition-transform group-hover:translate-x-0.5`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
    </svg>
  );
}
