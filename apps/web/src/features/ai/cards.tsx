import type { AiCourseId } from "@witness/shared";
import { useState, type CSSProperties, type ReactNode } from "react";
import { MagnifyTitle } from "@/components/effects/MagnifyTitle";
import { TopicScene } from "@/features/dashboard/TopicScene";
import { Bar, Pill, Ring } from "@/features/dashboard/parts";
import { themeFor } from "@/features/dashboard/roadmap-theme";

/** Each course's colour and monogram, the way the full-stack practice shelf has them. */
const LOOK: Record<AiCourseId, { colour: string; ink: "dark" | "light"; monogram: string }> = {
  python_ml: { colour: "#3776ab", ink: "light", monogram: "Py" },
  maths_ml: { colour: "#7c3aed", ink: "light", monogram: "∑x" },
  stats_ml: { colour: "#0f766e", ink: "light", monogram: "σ²" },
  sql_ds: { colour: "#336791", ink: "light", monogram: "SQL" },
  data_analysis: { colour: "#150458", ink: "light", monogram: "pd" },
  data_viz: { colour: "#c2470a", ink: "light", monogram: "Viz" },
  ml: { colour: "#f7931e", ink: "dark", monogram: "ML" },
  dl: { colour: "#c2381c", ink: "light", monogram: "DL" },
  nlp: { colour: "#ffd21e", ink: "dark", monogram: "Aa" },
  cv: { colour: "#5c3ee8", ink: "light", monogram: "CV" },
  genai: { colour: "#0b7a5f", ink: "light", monogram: "Gen" },
  agents: { colour: "#1f2937", ink: "light", monogram: "AG" },
  mlops: { colour: "#006fae", ink: "light", monogram: "Ops" },
  time_series: { colour: "#b45309", ink: "light", monogram: "t→" },
  recsys: { colour: "#be185d", ink: "light", monogram: "★" },
  rl: { colour: "#166534", ink: "light", monogram: "RL" },
  python_zero: { colour: "#ffd43b", ink: "dark", monogram: ">_" },
  dev_tools: { colour: "#334155", ink: "light", monogram: "git" },
  data_eng: { colour: "#0e7490", ink: "light", monogram: "ETL" },
  llm_scratch: { colour: "#9f1239", ink: "light", monogram: "GPT" },
  llm_eval: { colour: "#4d7c0f", ink: "light", monogram: "✓%" },
  ml_design: { colour: "#1d4ed8", ink: "light", monogram: "Sys" },
  ai_safety: { colour: "#b91c1c", ink: "light", monogram: "Safe" },
  cloud_devops: { colour: "#2563eb", ink: "light", monogram: "K8s" },
  dl_ops: { colour: "#3f6212", ink: "light", monogram: "GPU" },
  ai_pm: { colour: "#a21caf", ink: "light", monogram: "PM" },
  ai_coding: { colour: "#fb923c", ink: "dark", monogram: "{ }" },
};

const lookOf = (id: string) =>
  LOOK[id as AiCourseId] ?? { colour: "#f97316", ink: "dark" as const, monogram: "AI" };

export type Look = { colour: string; ink: "dark" | "light"; monogram: string };

export function Monogram({
  id,
  size = "md",
  look: given,
}: {
  id: string;
  size?: "sm" | "md" | "lg";
  look?: Look | undefined;
}) {
  const look = given ?? lookOf(id);
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center font-mono font-bold ${
        size === "sm"
          ? "size-9 rounded-lg text-[0.6875rem]"
          : `practice-tile z-10 rounded-2xl border-4 border-canvas shadow-[0_8px_20px_-12px_rgb(0_0_0/0.6)] ${size === "lg" ? "size-20 text-[1.25rem]" : "size-16 text-[1rem]"}`
      }`}
      style={{ backgroundColor: look.colour, color: look.ink === "dark" ? "#1a1a1a" : "#ffffff" }}
    >
      {look.monogram}
    </span>
  );
}

const Stack = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    className="size-4 text-muted"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
  >
    <rect x="4.5" y="3" width="11" height="14" rx="1.5" />
    <path d="M7.5 7h5M7.5 10h5M7.5 13h3" strokeLinecap="round" />
  </svg>
);
const Bars = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">
    <rect x="4" y="11" width="2.6" height="5" rx="0.6" />
    <rect x="8.7" y="7" width="2.6" height="9" rx="0.6" />
    <rect x="13.4" y="3.5" width="2.6" height="12.5" rx="0.6" />
  </svg>
);

/**
 * A shelf card: a coloured band, the course's monogram tile, its title and summary, and a footer
 * with what's inside and a progress bar. The same card as the full-stack practice shelf.
 */
export function ShelfCard({
  id,
  title,
  summary,
  index,
  pill,
  left,
  right,
  meta,
  share,
  href,
  onOpen,
  look,
}: {
  look?: Look | undefined;
  id: string;
  title: string;
  summary: string;
  index: number;
  pill?: { label: string; tone: "plain" | "signal" | "success" | "muted" } | undefined;
  left: string;
  right?: string | undefined;
  meta: string;
  share: number;
  href?: string | undefined;
  onOpen: () => void;
}) {
  const body: ReactNode = (
    <>
      <span aria-hidden="true" className="practice-band block h-16 w-full" />
      <span className="-mt-9 flex flex-1 flex-col px-5 pb-5">
        <Monogram id={id} look={look} />
        <span className="mt-4 text-[1.25rem] leading-tight font-semibold break-words">{title}</span>
        {/* After the title in reading order, so the card is named by its title; drawn top right. */}
        {pill && (
          <span className="absolute top-[4.4rem] right-5">
            <Pill tone={pill.tone}>{pill.label}</Pill>
          </span>
        )}
        <span className="mt-2 line-clamp-3 text-[0.875rem] text-muted">{summary}</span>
        <span className="mt-auto block w-full pt-5">
          <span className="block border-t border-line pt-4" />
          <span className="flex items-center justify-between gap-3 text-[0.875rem]">
            <span className="inline-flex min-w-0 items-center gap-2">
              <Stack />
              <span className="truncate">{left}</span>
            </span>
            {right && (
              <span className="shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums">
                {right}
              </span>
            )}
          </span>
          <span className="mt-2 flex items-center gap-2 text-[0.8125rem] text-muted">
            <Bars />
            {meta}
          </span>
          <span className="mt-3 block">
            <Bar share={share} label={`${title}: progress`} />
          </span>
        </span>
      </span>
    </>
  );
  const className =
    "dash-rise dash-lift practice-card group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-left";
  const style = {
    "--dash-delay": `${Math.min(index + 1, 10) * 60}ms`,
    "--set-colour": (look ?? lookOf(id)).colour,
  } as CSSProperties;
  return href ? (
    <a
      href={href}
      className={className}
      style={style}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        onOpen();
      }}
    >
      {body}
    </a>
  ) : (
    <button type="button" onClick={onOpen} className={className} style={style}>
      {body}
    </button>
  );
}

/** A roadmap card: its own road with a checkpoint per course, then the title, ring and courses. */
export function RoadCard({
  id,
  title,
  tagline,
  courses,
  share,
  index,
  badge,
  facts,
  pill,
  onOpen,
}: {
  id: string;
  title: string;
  tagline: string;
  courses: string[];
  share: number;
  index: number;
  badge: string;
  facts: string[];
  pill?: string | undefined;
  onOpen: () => void;
}) {
  const theme = themeFor(id);
  const [sweep, setSweep] = useState(0);
  return (
    <button
      type="button"
      onClick={onOpen}
      onFocus={() => setSweep((value) => value + 1)}
      className="dash-rise fx-card roadmap-card group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-left"
      style={
        {
          "--dash-delay": `${Math.min(index + 1, 10) * 60}ms`,
          "--road": theme.accent,
        } as CSSProperties
      }
    >
      <span className="roadmap-sky relative block border-b border-line">
        <TopicScene
          roadmap={id}
          levels={Math.max(2, Math.min(6, courses.length))}
          share={share}
          label={`${title}: ${courses.length} courses, ${Math.round(share * 100)}% travelled`}
        />
        <span
          aria-hidden="true"
          className="absolute top-3 left-3 rounded-md border border-line bg-canvas/90 px-2 py-1 font-mono text-[0.75rem] font-semibold"
        >
          {badge}
        </span>
        {pill && (
          <span className="absolute top-3 right-3">
            <Pill tone="signal">{pill}</Pill>
          </span>
        )}
      </span>
      <span className="relative flex flex-1 flex-col p-5 sm:p-6">
        <span className="flex items-start justify-between gap-4">
          <span data-title-bounds="" className="block min-w-0 flex-1">
            <span className="block text-[1.25rem] leading-tight font-semibold text-balance">
              <MagnifyTitle text={title} sweep={sweep} />
            </span>
            <span className="mt-2 block text-[0.9375rem] text-pretty text-muted">{tagline}</span>
          </span>
          <Ring share={share} size={56} label={title} colour={theme.accent} />
        </span>
        <span className="mt-5 flex flex-wrap gap-1.5">
          {courses.map((course) => (
            <span
              key={course}
              className="rounded-full border border-line px-2.5 py-1 text-[0.75rem]"
            >
              {course}
            </span>
          ))}
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 pt-5 text-[0.8125rem] text-muted">
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
        </span>
      </span>
    </button>
  );
}
