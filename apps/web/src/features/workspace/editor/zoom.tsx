import { CODE_FONTS, setCodeFont, useCodeFont } from "./font-state";
import { SIZES } from "./zoom-state";

const button =
  "inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-ink disabled:opacity-40";

/** The three coding fonts, as a small menu. */
export function FontPicker({ className = "" }: { className?: string }) {
  const font = useCodeFont();
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">Code font</span>
      <select
        value={font}
        onChange={(event) => {
          const next = CODE_FONTS.find((entry) => entry.id === event.currentTarget.value);
          if (next) setCodeFont(next.id);
        }}
        className="h-8 max-w-[9.5rem] cursor-pointer appearance-none truncate rounded-md bg-transparent pr-6 pl-2 text-[0.8125rem] text-muted hover:bg-canvas hover:text-ink"
      >
        {CODE_FONTS.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.label}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute right-1.5 size-3.5 text-muted"
        fill="currentColor"
      >
        <path d="M5.5 8 10 12.5 14.5 8Z" />
      </svg>
    </label>
  );
}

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
