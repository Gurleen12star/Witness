import { useCallback, useEffect, useState } from "react";

/** Playing a machine: which step it's on, and the ways to move it. */
export type Player = {
  step: number;
  last: number;
  playing: boolean;
  speed: number;
  go: (step: number) => void;
  toggle: () => void;
  setSpeed: (speed: number) => void;
};

/**
 * Drives a machine through its steps. It never starts by itself: movement on a page is something
 * the student asks for. Changing the machine's settings (a shorter run) keeps the step in range.
 */
export function usePlayer(length: number, msPerStep = 700): Player {
  const last = Math.max(0, length - 1);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const step = Math.min(at, last);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setAt((current) => Math.min(Math.min(current, last) + 1, last));
    }, msPerStep / speed);
    return () => window.clearInterval(timer);
  }, [playing, last, msPerStep, speed]);

  const running = playing && step < last;
  const go = useCallback((next: number) => {
    setPlaying(false);
    setAt(Math.max(0, next));
  }, []);
  const toggle = useCallback(() => {
    if (step >= last) setAt(0);
    setPlaying(!running);
  }, [running, step, last]);
  return { step, last, playing: running, speed, go, toggle, setSpeed };
}
