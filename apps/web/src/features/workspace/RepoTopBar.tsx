import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

type Props = {
  /** The round browser on the dashboard. */
  back: string;
  /** The repository's name, as a clone would call it. */
  repo: string;
  /** Practice or a timed test, shown beside the repository's name. */
  round?: "practice" | "test";
  /** The task's clock. */
  clock: ReactNode;
  /** Hint, Run checks and Submit. */
  controls: ReactNode;
  /** Whether the AI assistant's panel is open (wide screens). */
  assistant: boolean;
  onAssistant: () => void;
  onShortcuts: () => void;
};

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink aria-pressed:text-ink";

/**
 * A repo round's top bar, like an interview's: the way back to the rounds and the repository's
 * name, the clock in the middle, and the round's actions on the right. Nothing else.
 */
export function RepoTopBar({
  back,
  repo,
  round,
  clock,
  controls,
  assistant,
  onAssistant,
  onShortcuts,
}: Props) {
  return (
    <header
      className={`grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-line bg-canvas px-2 sm:px-3 md:h-14 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:py-0 ${round === "test" ? "min-h-14 py-1.5" : "h-14"}`}
    >
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex min-w-0 items-center gap-1 text-[0.875rem]">
          <li className="shrink-0">
            <a
              href={back}
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
              <span className="hidden sm:inline">Repo rounds</span>
              <span className="sr-only sm:hidden">Repo rounds</span>
            </a>
          </li>
          <li aria-hidden="true" className="hidden shrink-0 text-line-strong sm:block">
            /
          </li>
          <li className="flex min-w-0 items-center gap-1.5 px-1" aria-current="page">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="hidden size-4 shrink-0 text-muted sm:block"
              fill="currentColor"
            >
              <path d="M2 2.75A1.75 1.75 0 0 1 3.75 1h8.5c.41 0 .75.34.75.75v10.5a.75.75 0 0 1-.75.75H4.5a.5.5 0 0 0 0 1h7.75a.75.75 0 0 1 0 1.5H4.5A2 2 0 0 1 2.5 13.5zM4.5 11.5h7V2.5H3.75a.25.25 0 0 0-.25.25v8.84c.32-.06.66-.09 1-.09z" />
            </svg>
            <span className="min-w-0 truncate font-mono text-[0.8125rem] font-semibold text-ink">
              {repo}
            </span>
            {round && (
              <span
                className={`ml-1 shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${round === "test" ? "bg-signal text-on-signal" : "hidden bg-surface-strong text-ink sm:inline"}`}
              >
                {round === "test" ? "Test" : "Practice"}
              </span>
            )}
          </li>
        </ol>
      </nav>

      {/* A test's countdown shows on phones too: time left must always be in sight. */}
      <div className={`justify-center ${round === "test" ? "flex" : "hidden md:flex"}`}>
        <div className="rounded-full border border-line bg-surface/60 px-1.5">{clock}</div>
      </div>

      <div
        className={`flex min-w-0 items-center justify-end gap-1 sm:gap-1.5 ${round === "test" ? "max-md:col-span-2" : ""}`}
      >
        <div className="hidden items-center lg:flex">
          <button
            type="button"
            onClick={onShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts"
            className={iconButton}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <rect x="2.5" y="5" width="15" height="10" rx="2" />
              <path d="M6 8.5h.01M9 8.5h.01M12 8.5h.01M15 8.5h-.01M6.5 12h7" />
            </svg>
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={onAssistant}
            aria-pressed={assistant}
            aria-label="AI assistant"
            title={assistant ? "Hide the AI assistant" : "Show the AI assistant"}
            className={iconButton}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
              <path d="M12.5 3.5v13" />
              {assistant && <path d="M14 7h2M14 9.5h2" strokeLinecap="round" />}
            </svg>
          </button>
          <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-line" />
        </div>
        {controls}
      </div>
    </header>
  );
}
