import { SIZES } from "./zoom-state";

const button =
  "inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-ink disabled:opacity-40";

/** Smaller and bigger code. */
export function ZoomButtons({ size, onSize }: { size: number; onSize: (size: number) => void }) {
  return (
    <div
      role="group"
      aria-label={`Code size ${size}`}
      // In a narrow editor column the bar keeps Run, Submit and the save state; zoom also has
      // keyboard shortcuts.
      className="hidden shrink-0 items-center @[50rem]/code:flex"
    >
      <button
        type="button"
        onClick={() => onSize(size - 1)}
        disabled={size <= SIZES.min}
        aria-label="Smaller code"
        className={button}
      >
        <ZoomIcon plus={false} />
      </button>
      <button
        type="button"
        onClick={() => onSize(size + 1)}
        disabled={size >= SIZES.max}
        aria-label="Bigger code"
        className={button}
      >
        <ZoomIcon plus />
      </button>
    </div>
  );
}

function ZoomIcon({ plus }: { plus: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d={plus ? "M5 7h4M7 5v4M10.5 10.5 14 14" : "M5 7h4M10.5 10.5 14 14"} />
    </svg>
  );
}
