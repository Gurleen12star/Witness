import type { ReactNode } from "react";
import { WittyFace, type WittyMood } from "./WittyFace";

type Props = {
  mood: WittyMood;
  /** What Witty may do here, said plainly. */
  rule: string;
  children?: ReactNode;
  onClose?: (() => void) | undefined;
};

/** Witty's column: its face, what it may do in this mode, and the conversation. */
export function CoachPanel({ mood, rule, children, onClose }: Props) {
  return (
    <section
      aria-labelledby="coach-title"
      data-tour="coach"
      className="flex h-full min-h-0 flex-col bg-canvas"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3">
        <WittyFace mood={mood} size={44} />
        <div className="min-w-0 flex-1">
          <h2 id="coach-title" className="text-[0.9375rem] font-semibold text-ink">
            Witty
          </h2>
          <p className="text-[0.75rem] break-words text-muted">{rule}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Witty"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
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
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}
