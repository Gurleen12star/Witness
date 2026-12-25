import { useCallback, useEffect, useState } from "react";
import { readNote, writeNote } from "@/lib/notebook";

export type Ask = { question: string; options: string[]; why: string };
export type SaidStep = {
  title: string;
  text: string;
  ask?: Ask | undefined;
  /** The title is a command: shown letter by letter as it was typed. */
  code?: boolean;
};
export const SPEEDS = [
  { id: "slow", label: "Slow", by: 1.6 },
  { id: "normal", label: "Normal", by: 1 },
  { id: "fast", label: "Fast", by: 0.5 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]["id"];
const KEY = "witness-lab-walk";
const keptSpeed = (): SpeedId => SPEEDS.find((one) => one.id === readNote(KEY))?.id ?? "slow";

/**
 * Where a walk through steps is. It plays slowly by itself, long enough to read each step, and
 * stops where a step asks something. Back, next and skip are always there.
 */
export function useWalk(steps: readonly SaidStep[]) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeedState] = useState<SpeedId>(keptSpeed);
  /** Questions answered, by step: the option chosen, or -1 when it was passed over. */
  const [picked, setPicked] = useState<Record<number, number>>({});
  const step = steps[Math.min(at, steps.length - 1)];
  const last = at >= steps.length - 1;
  const open = Boolean(step?.ask) && picked[at] === undefined;
  const words = (step?.text.length ?? 0) + (step?.title.length ?? 0);
  const by = SPEEDS.find((one) => one.id === speed)?.by ?? 1;
  const wait = (1500 + words * 34) * by;
  useEffect(() => {
    if (!playing || last || open) return;
    const timer = window.setTimeout(() => setAt((now) => now + 1), wait);
    return () => window.clearTimeout(timer);
  }, [playing, last, open, wait, at]);
  const go = useCallback(
    (to: number) => {
      setPlaying(false);
      setAt(Math.max(0, Math.min(steps.length - 1, to)));
    },
    [steps.length],
  );
  return {
    at,
    step,
    last,
    playing: playing && !last,
    open,
    speed,
    picked,
    go,
    toggle: () => {
      if (last) {
        setAt(0);
        setPlaying(true);
      } else setPlaying((on) => !on);
    },
    setSpeed: (next: SpeedId) => {
      setSpeedState(next);
      writeNote(KEY, next);
    },
    answer: (option: number) => setPicked((all) => ({ ...all, [at]: option })),
  };
}
export type WalkState = ReturnType<typeof useWalk>;
