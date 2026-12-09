import { useEffect, useRef, useState } from "react";

/** Idle longer than this and the clock stops: reading the task or making tea isn't working on it. */
export const IDLE_MS = 90_000;

/**
 * Counts the seconds a student really spends on something: the page is visible and focused, and
 * they've typed, clicked or scrolled in the last minute and a half. Starts from what was already
 * recorded. `onTick` hears the running total every second, for saving it.
 */
export function useActiveSeconds(
  startAt: number,
  paused: boolean,
  onTick?: (seconds: number) => void,
): number {
  const [seconds, setSeconds] = useState(startAt);
  const total = useRef(startAt);
  const last = useRef(0);
  const tick = useRef(onTick);

  useEffect(() => {
    tick.current = onTick;
  });

  useEffect(() => {
    last.current = Date.now();
    const touch = () => {
      last.current = Date.now();
    };
    const events = ["keydown", "pointerdown", "pointermove", "wheel", "touchstart"] as const;
    for (const name of events) window.addEventListener(name, touch, { passive: true });
    const timer = setInterval(() => {
      const active =
        !paused &&
        document.visibilityState === "visible" &&
        document.hasFocus() &&
        Date.now() - last.current < IDLE_MS;
      if (!active) return;
      total.current += 1;
      setSeconds(total.current);
      tick.current?.(total.current);
    }, 1000);
    return () => {
      clearInterval(timer);
      for (const name of events) window.removeEventListener(name, touch);
    };
  }, [paused]);

  return seconds;
}
