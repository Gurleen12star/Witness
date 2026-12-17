import { formatDuration } from "@witness/shared";
import { useEffect } from "react";
import { useActiveSeconds } from "./clock";

/**
 * The time on this task, shown quietly beside Run. It counts only while the page is open and in
 * use, stops when the task is solved, and is saved with the student's work.
 */
export function TaskClock({
  startAt,
  paused,
  onTick,
  className = "",
}: {
  startAt: number;
  paused: boolean;
  onTick: (seconds: number) => void;
  className?: string;
}) {
  const seconds = useActiveSeconds(startAt, paused, onTick);
  // A new task starts from its own saved time, not the last task's.
  useEffect(() => {
    onTick(startAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when this task's clock starts
  }, []);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const rest = String(seconds % 60).padStart(2, "0");
  return (
    <span
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-[0.8125rem] text-muted tabular-nums ${className}`}
      title={`Time on this task: ${formatDuration(seconds)}${paused ? " (stopped: solved)" : ""}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <circle cx="8" cy="9" r="5.5" />
        <path d="M8 6.2V9l1.8 1.2M6.5 1.5h3" />
      </svg>
      <span aria-hidden="true">
        {minutes}:{rest}
      </span>
      <span className="sr-only">Time on this task: {formatDuration(seconds)}</span>
    </span>
  );
}
