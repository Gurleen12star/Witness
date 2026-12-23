import type { SectionKind, VideoLink } from "@witness/shared";
import type { ReactNode } from "react";
import { RichText } from "./RichText";

/** What each part of a lesson is called, and its colour. Colour is never the only sign. */
const PARTS: Record<SectionKind, { label: string; colour: string; icon: ReactNode }> = {
  question: {
    label: "The question",
    colour: "var(--signal)",
    icon: <path d="M7.4 7.6a2.7 2.7 0 1 1 3.7 2.5c-.7.3-1.1.8-1.1 1.6M10 14.6v.1" />,
  },
  simple: {
    label: "The simple version",
    colour: "var(--success)",
    icon: (
      <path d="M10 3.2a4.8 4.8 0 0 0-2.6 8.8c.4.3.6.7.6 1.2h4c0-.5.2-.9.6-1.2A4.8 4.8 0 0 0 10 3.2ZM8.4 16h3.2" />
    ),
  },
  hand: {
    label: "By hand",
    colour: "var(--code-number)",
    icon: <path d="m4 13.2-.6 3.4 3.4-.6 8.9-8.9a1.9 1.9 0 0 0-2.8-2.8zM11.6 5.6l2.8 2.8" />,
  },
  graph: {
    label: "See it move",
    colour: "var(--code-function)",
    icon: <path d="M3.5 3.5v13h13M6 13l3-4 2.5 2L16 5.5" />,
  },
  maths: {
    label: "The university version",
    colour: "var(--code-keyword)",
    icon: <path d="M14.5 5V3.8h-9l4.6 6.2-4.6 6.2h9V15" />,
  },
  code: {
    label: "In code",
    colour: "var(--code-type)",
    icon: <path d="m7 6-4 4 4 4M13 6l4 4-4 4" />,
  },
  limits: {
    label: "Where it fails",
    colour: "var(--signal)",
    icon: <path d="M10 3.5 17.3 16H2.7zM10 8.4v3.4M10 13.8v.1" />,
  },
  interview: {
    label: "In an interview",
    colour: "var(--code-keyword)",
    icon: <path d="M3.5 4.5h13v8.5H9l-3.5 3v-3h-2zM7 8h6M7 10.3h4" />,
  },
  notes: {
    label: "Notes to keep",
    colour: "var(--success)",
    icon: <path d="M5 3.5h10v13l-5-3-5 3z" />,
  },
};

/** A lesson part's heading: its icon and name, then the title. Each kind looks like itself. */
export function PartHeading({ kind, text }: { kind: SectionKind; text: string }) {
  const part = PARTS[kind];
  return (
    <div
      className="lesson-part mt-5 flex min-w-0 items-start gap-3 rounded-xl py-3 pr-4 pl-3"
      style={{ "--part": part.colour } as React.CSSProperties}
    >
      <span
        aria-hidden="true"
        className="lesson-part-mark grid size-9 shrink-0 place-items-center rounded-lg"
      >
        <svg
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {part.icon}
        </svg>
      </span>
      <div className="min-w-0">
        <p className="text-[0.75rem] leading-tight font-semibold text-muted">{part.label}</p>
        <h3 className="mt-0.5 text-[1.125rem] leading-snug font-semibold break-words text-ink">
          <RichText text={text} />
        </h3>
      </div>
    </div>
  );
}

/** Reading a graph: each thing you can see, and what it means. */
export function Meaning({ items }: { items: { see: string; means: string }[] }) {
  return (
    <section
      aria-label="What does this graph mean?"
      className="min-w-0 overflow-hidden rounded-xl border border-line bg-canvas"
    >
      <p className="border-b border-line bg-surface px-4 py-2.5 text-[0.875rem] font-semibold text-ink">
        What does this graph mean?
      </p>
      <dl className="grid min-w-0">
        {items.map((item) => (
          <div
            key={item.see}
            className="grid min-w-0 gap-x-5 gap-y-1 border-b border-line px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            <dt className="min-w-0 text-[0.9rem] font-semibold break-words text-ink">
              <RichText text={item.see} />
            </dt>
            <dd className="min-w-0 text-[0.9rem] break-words text-ink/85">
              <RichText text={item.means} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Two videos to watch as well, each labelled with its language. */
export function Videos({ items }: { items: VideoLink[] }) {
  return (
    <section aria-label="Prefer a video?" className="min-w-0">
      <p className="text-[0.9375rem] font-semibold text-ink">Prefer a video as well?</p>
      <p className="mt-0.5 text-[0.8125rem] text-muted">
        This lesson is complete without one. These open on another site.
      </p>
      <ul className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.url} className="min-w-0">
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer noopener"
              className="ai-lift group flex h-full min-w-0 items-center gap-3 rounded-xl border border-line bg-canvas p-3 hover:border-line-strong"
            >
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-signal text-on-signal transition-transform group-hover:scale-105"
              >
                <svg viewBox="0 0 16 16" className="ml-0.5 size-4" fill="currentColor">
                  <path d="M4 2.8v10.4L13 8z" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-[0.9rem] leading-snug font-semibold break-words text-ink">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] break-words text-muted">
                  {item.by} ({item.language} language)
                  <span className="sr-only">, opens in a new tab</span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
