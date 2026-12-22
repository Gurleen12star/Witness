import { formatDuration } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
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

/** When this test started, kept for the tab's session so a reload doesn't reset the clock. */
function testStart(key: string): number {
  try {
    const saved = Number(sessionStorage.getItem(key));
    if (Number.isFinite(saved) && saved > 0) return saved;
    const now = Date.now();
    sessionStorage.setItem(key, String(now));
    return now;
  } catch {
    return Date.now();
  }
}

/**
 * A timed round's clock: real time left, counting down, turning orange in the last five minutes.
 * At zero it calls `onExpire` once, which submits what's there.
 */
export function Countdown({
  id,
  minutes,
  onExpire,
}: {
  /** Names this test, so its start time survives a reload. */
  id: string;
  minutes: number;
  onExpire: () => void;
}) {
  const [start] = useState(() => testStart(`witness-test-start-${id}`));
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.round(minutes * 60 - (now - start) / 1000));
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      expire.current();
    }
  }, [left]);
  const low = left <= 300;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <span
      role="timer"
      aria-label={`Time left: ${formatDuration(left)}`}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 font-mono text-[0.8125rem] font-semibold tabular-nums ${low ? "bg-signal-soft text-signal" : "bg-surface text-ink"}`}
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
        {mm}:{ss}
      </span>
    </span>
  );
}
