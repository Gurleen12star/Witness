import { setMotionChoice, useReducedMotion } from "@/lib/motion";

/**
 * Plays or pauses the page's animations. It starts from the system setting (Windows "Animation
 * effects", macOS "Reduce motion"), so a student whose computer turned animations off can still
 * turn them on here, and anyone can turn them off.
 */
export function MotionToggle({ className = "inline-flex" }: { className?: string }) {
  const still = useReducedMotion();
  return (
    <button
      type="button"
      onClick={() => setMotionChoice(still ? "on" : "off")}
      aria-label={still ? "Play animations" : "Pause animations"}
      title={still ? "Play animations" : "Pause animations"}
      className={`${className} size-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink`}
    >
      {still ? (
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[18px]" fill="none">
          <path
            d="M6.5 4.5v11l9-5.5-9-5.5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[18px]" fill="none">
          <path
            d="M7 4.5v11M13 4.5v11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}
