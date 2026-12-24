import type { CSSProperties, ReactNode } from "react";
import { Bar, Pill } from "@/features/dashboard/parts";
import { lookOf, type Look } from "./look";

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
