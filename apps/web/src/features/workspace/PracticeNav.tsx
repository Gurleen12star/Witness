import type { PracticeEntry, PracticeStatus } from "@witness/content";
import { useEffect } from "react";

/** Where a practice problem sits in its set: the set's problems, in order, and their status. */
export type PracticeSet = {
  courseId: string;
  title: string;
  problems: Pick<PracticeEntry, "id" | "title" | "difficulty" | "section">[];
  status: PracticeStatus;
  /** The headings its list is split into, and the page the whole set is on. */
  sections: string[];
  href: string;
};

/**
 * The bar above a practice problem: back to its set, where it is in the set, and arrows to the
 * problems either side. Alt+[ and Alt+] move too, as in an editor's tab history.
 */
export function PracticeBar({
  set,
  current,
  onOpen,
  onList,
}: {
  set: PracticeSet | null;
  current: string;
  onOpen: (id: string) => void;
  onList: () => void;
}) {
  const at = set ? set.problems.findIndex((problem) => problem.id === current) : -1;
  const previous = at > 0 ? set?.problems[at - 1] : undefined;
  const next = set && at >= 0 ? set.problems[at + 1] : undefined;

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!event.altKey) return;
      if (event.key === "[" && previous) onOpen(previous.id);
      else if (event.key === "]" && next) onOpen(next.id);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [previous, next, onOpen]);

  return (
    <nav
      aria-label="Practice problems"
      className="mb-5 flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5"
    >
      <button
        type="button"
        onClick={onList}
        className="inline-flex h-9 min-w-0 items-center gap-2 rounded-lg px-2.5 text-[0.8125rem] font-medium hover:bg-canvas"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M4 6h12M4 10h12M4 14h8" />
        </svg>
        <span className="truncate">{set?.title ?? "Practice"}</span>
      </button>
      <span className="ml-auto font-mono text-[0.75rem] whitespace-nowrap text-muted tabular-nums">
        {set && at >= 0 ? `${at + 1} / ${set.problems.length}` : ""}
      </span>
      <Arrow
        label={previous ? `Previous: ${previous.title}` : "No previous problem"}
        disabled={!previous}
        onClick={() => previous && onOpen(previous.id)}
        direction="back"
      />
      <Arrow
        label={next ? `Next: ${next.title}` : "No next problem"}
        disabled={!next}
        onClick={() => next && onOpen(next.id)}
        direction="on"
      />
    </nav>
  );
}

function Arrow({
  label,
  disabled,
  onClick,
  direction,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  direction: "back" | "on";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="group grid size-9 shrink-0 place-items-center rounded-lg border border-line-strong bg-canvas transition-colors hover:border-ink disabled:opacity-35 disabled:hover:border-line-strong"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className={`size-4 transition-transform ${direction === "back" ? "group-enabled:group-hover:-translate-x-0.5" : "group-enabled:group-hover:translate-x-0.5"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={direction === "back" ? "M12 5 7 10l5 5" : "m8 5 5 5-5 5"} />
      </svg>
    </button>
  );
}
