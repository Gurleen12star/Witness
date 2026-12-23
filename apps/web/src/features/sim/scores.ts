import type { SimDecision, SimScore } from "@witness/shared";
import { SIM_DECISIONS } from "@witness/shared";

/** The best timed result of each simulation, and how many times it was taken. */
export type SimResult = {
  best: number;
  decision: SimDecision;
  at: string;
  attempts: number;
  practised: number;
};

const KEY = "witness-sim-results";

const isResult = (value: unknown): value is SimResult => {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.best === "number" &&
    typeof entry.decision === "string" &&
    entry.decision in SIM_DECISIONS &&
    typeof entry.attempts === "number"
  );
};

export function simResults(): Record<string, SimResult> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>).filter(
          (entry): entry is [string, SimResult] => isResult(entry[1]),
        ),
      );
  } catch {
    // Nothing saved, or storage is off.
  }
  return {};
}

export function keepResult(id: string, mode: "practice" | "timed", score: SimScore) {
  const all = simResults();
  const before = all[id];
  const timed = mode === "timed";
  const better = timed && score.total > (before?.best ?? -1);
  all[id] = {
    best: better ? score.total : (before?.best ?? -1),
    decision: better ? score.decision : (before?.decision ?? "not_yet"),
    at: new Date().toISOString(),
    attempts: (before?.attempts ?? 0) + (timed ? 1 : 0),
    practised: (before?.practised ?? 0) + (timed ? 0 : 1),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Kept for this visit only.
  }
}

/** Timed results only: the average of the best scores, as a share. Practice never counts. */
export function simReadiness(ids: readonly string[]): { share: number; taken: number } {
  const all = simResults();
  const best = ids.flatMap((id) => (all[id] && all[id].best >= 0 ? [all[id].best] : []));
  return {
    taken: best.length,
    share: best.length ? best.reduce((sum, n) => sum + n, 0) / (100 * best.length) : 0,
  };
}
