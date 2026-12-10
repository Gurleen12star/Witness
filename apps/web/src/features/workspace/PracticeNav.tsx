import { PRACTICE_SECTIONS, type PracticeEntry, type PracticeStatus } from "@witness/content";
import { useEffect, useRef } from "react";
import { pageHref } from "@/config/site";

/** Where a practice problem sits in its set: the set's problems, in order, and their status. */
export type PracticeSet = {
  courseId: string;
  title: string;
  problems: PracticeEntry[];
  status: PracticeStatus;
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

/**
 * The practice set's problems in a side panel, topic by topic, instead of the course map while a
 * practice problem is open. A modal dialog: Escape or the backdrop closes it.
 */
export function PracticeDrawer({
  open,
  onClose,
  set,
  current,
  onOpen,
}: {
  open: boolean;
  onClose: () => void;
  set: PracticeSet | null;
  current: string;
  onOpen: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      const here = element.querySelector<HTMLElement>("[aria-current='page']");
      here?.scrollIntoView({ block: "center" });
      (here ?? element.querySelector<HTMLElement>("a, button"))?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const sections = set
    ? (PRACTICE_SECTIONS[set.courseId as keyof typeof PRACTICE_SECTIONS] ?? []).map((section) => ({
        title: section.title,
        problems: set.problems.filter((problem) => problem.section === section.title),
      }))
    : [];
  const solved = set ? set.problems.filter((problem) => set.status[problem.id]?.solved).length : 0;

  return (
    // A click on the backdrop closes the list; keyboards close it with Escape, built into dialogs.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-labelledby="practice-drawer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      className="drawer m-0 h-dvh max-h-none w-[min(24rem,100vw)] max-w-none border-r border-line bg-canvas p-0 text-ink backdrop:bg-black/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <div className="min-w-0">
            <h2 id="practice-drawer-title" className="truncate text-[1rem] font-semibold">
              {set?.title ?? "Practice"}
            </h2>
            {set && (
              <p className="text-[0.75rem] text-muted">
                {solved} of {set.problems.length} solved
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the problem list"
            className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        <nav
          aria-label="Problems in this set"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3"
        >
          {!set ? (
            <p className="px-3 py-6 text-[0.875rem] text-muted">Loading the problems…</p>
          ) : (
            sections
              .filter((section) => section.problems.length > 0)
              .map((section) => (
                <section key={section.title} className="mb-4">
                  <h3 className="px-3 pb-1.5 text-[0.75rem] font-semibold text-muted">
                    {section.title}
                  </h3>
                  <ul>
                    {section.problems.map((problem) => {
                      const status = set.status[problem.id];
                      const here = problem.id === current;
                      return (
                        <li key={problem.id}>
                          <button
                            type="button"
                            aria-current={here ? "page" : undefined}
                            onClick={() => {
                              onOpen(problem.id);
                              onClose();
                            }}
                            className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[0.875rem] hover:bg-surface aria-[current=page]:bg-signal-soft aria-[current=page]:font-medium"
                          >
                            <span
                              aria-hidden="true"
                              className={`size-2 shrink-0 rounded-full ${status?.solved ? "bg-success" : status ? "bg-signal" : "border border-line-strong"}`}
                            />
                            <span className="min-w-0 flex-1 truncate">{problem.title}</span>
                            <span className="sr-only">
                              {status?.solved ? ", solved" : status ? ", tried" : ""}
                            </span>
                            <span
                              className={`shrink-0 text-[0.6875rem] capitalize ${problem.difficulty === "easy" ? "text-success" : problem.difficulty === "medium" ? "text-[#b45309] dark:text-[#fbbf24]" : "text-[#b91c1c] dark:text-[#f87171]"}`}
                            >
                              {problem.difficulty}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
          )}
        </nav>
        <div className="shrink-0 border-t border-line p-3">
          <a
            href={pageHref("dashboard", {
              from: "learn",
              query: `?tab=practice${set ? `&topic=${encodeURIComponent(set.courseId)}` : ""}`,
            })}
            className="flex h-10 items-center justify-center rounded-lg border border-line-strong text-[0.875rem] font-medium hover:border-ink hover:bg-surface"
          >
            Open this set on the dashboard
          </a>
        </div>
      </div>
    </dialog>
  );
}
