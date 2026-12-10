import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

type Props = {
  onMenu: () => void;
  menuOpen: boolean;
  /** Where the student is: course, module and item. */
  trail: string[];
  /** Share of the current course done, 0 to 1. */
  share: number;
  home: string;
  /** The dashboard, where the student came from: courses, practice, progress and profile. */
  dashboard: string;
  quiet: boolean;
  onQuiet: () => void;
  onTour: () => void;
  onShortcuts: () => void;
  children?: ReactNode;
};

const iconButton =
  "size-9 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink";

/** The workspace's top bar: the course map, where you are, progress and the view switches. */
export function TopBar({
  onMenu,
  menuOpen,
  trail,
  share,
  home,
  dashboard,
  quiet,
  onQuiet,
  onTour,
  onShortcuts,
  children,
}: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-canvas px-2 sm:gap-3 sm:px-3">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open the course map"
        aria-expanded={menuOpen}
        aria-haspopup="dialog"
        data-tour="menu"
        className="group inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-colors hover:border-ink hover:bg-surface"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path
            d="M4.5 6h11M4.5 10h11M4.5 14h11"
            className="origin-center transition-transform group-hover:scale-x-90"
          />
        </svg>
      </button>
      <a
        href={dashboard}
        aria-label="Back to your dashboard"
        className="group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-[0.8125rem] md:px-3 font-medium text-ink transition-colors hover:border-ink hover:bg-surface"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 transition-transform group-hover:-translate-x-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" />
          <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" />
          <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" />
          <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" />
        </svg>
        <span aria-hidden="true" className="hidden md:inline">
          Dashboard
        </span>
      </a>
      <span className="hidden shrink-0 xl:block">
        <Logo href={home} />
      </span>
      <nav aria-label="You are here" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] text-muted">
          {trail.map((part, index) => (
            <li
              key={`${index}-${part}`}
              className={`flex min-w-0 items-center gap-1.5 ${index === trail.length - 1 ? "font-medium text-ink" : index === 0 ? "hidden shrink-0 md:flex" : "hidden min-w-0 overflow-hidden lg:flex"}`}
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`shrink-0 text-line-strong ${index === trail.length - 1 ? "hidden md:inline" : ""}`}
                >
                  /
                </span>
              )}
              <span
                className={
                  index === trail.length - 1 ? "line-clamp-2 leading-tight break-words" : "truncate"
                }
              >
                {part}
              </span>
            </li>
          ))}
        </ol>
      </nav>
      {children}
      <ProgressRing share={share} />
      <button
        type="button"
        onClick={onTour}
        aria-label="Show the tour again"
        className={`${iconButton} hidden sm:inline-flex`}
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
          <circle cx="10" cy="10" r="7.5" />
          <path d="M7.8 7.8a2.3 2.3 0 1 1 3.1 2.2c-.6.2-.9.7-.9 1.3v.4M10 14.2v.1" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onShortcuts}
        aria-label="Keyboard shortcuts"
        aria-keyshortcuts="?"
        className={`${iconButton} hidden lg:inline-flex`}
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
          <path d="M5.5 8h1M9.5 8h1M13.5 8h1M5.5 12h9" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onQuiet}
        aria-pressed={quiet}
        aria-label="Quiet mode: hide everything but the work"
        className={`${iconButton} hidden sm:inline-flex`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 7V4.5A1.5 1.5 0 0 1 4.5 3H7M13 3h2.5A1.5 1.5 0 0 1 17 4.5V7M17 13v2.5a1.5 1.5 0 0 1-1.5 1.5H13M7 17H4.5A1.5 1.5 0 0 1 3 15.5V13" />
        </svg>
      </button>
      <ThemeToggle />
    </header>
  );
}

function ProgressRing({ share }: { share: number }) {
  const percent = Math.round(share * 100);
  const r = 13;
  const circumference = 2 * Math.PI * r;
  return (
    <div
      className="hidden shrink-0 items-center gap-1.5 sm:flex"
      role="img"
      aria-label={`Course ${percent}% done`}
    >
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 -rotate-90">
        <circle cx="16" cy="16" r={r} fill="none" strokeWidth="3" className="stroke-line" />
        <circle
          cx="16"
          cy="16"
          r={r}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-signal transition-[stroke-dashoffset] duration-700"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - share)}
        />
      </svg>
      <span aria-hidden="true" className="hidden font-mono text-[0.75rem] text-muted md:inline">
        {percent}%
      </span>
    </div>
  );
}
