import type { PairRound, PairStep } from "./types.js";

/** What the student did about one step. */
export type PairWork = {
  /** The offer that's open or was shown last. */
  offered: number | null;
  /** They told the assistant what was wrong. */
  found: boolean;
  /** Offers they put into their code, in order. */
  kept: number[];
  /** Offers they sent back without saying why. */
  rejected: number[];
  /** They ran a test of their own before they decided. */
  tested: boolean;
  prompts: string[];
  done: boolean;
};
export const freshWork = (): PairWork => ({
  offered: null,
  found: false,
  kept: [],
  rejected: [],
  tested: false,
  prompts: [],
  done: false,
});

/** How a step's planted mistake ended. */
export type FaultEnd = "caught" | "repaired" | "shipped" | "none" | "open";

/** `passed` says which of the step's final tests pass in the code that was handed in. */
export function faultEnd(step: PairStep, work: PairWork, passed: boolean): FaultEnd {
  if (!step.offers[0].fault) return "none";
  if (work.kept.includes(0)) return passed ? "repaired" : "shipped";
  if (passed) return "caught";
  return work.offered === null && !work.done ? "open" : "shipped";
}

const CHECKING: Record<FaultEnd, number> = {
  caught: 1,
  repaired: 0.6,
  shipped: 0,
  none: 1,
  open: 0,
};

export type PairScore = {
  total: number;
  parts: {
    id: "read" | "code" | "check" | "steer" | "explain";
    label: string;
    got: number;
    of: number;
  }[];
  ends: FaultEnd[];
};

/**
 * A hundred points: reading 20, working code 30, checking 30, steering 10, explaining 10. Checking
 * counts as much as the code itself, because that's what these rounds are for.
 */
export function pairScore(
  round: PairRound,
  {
    answers,
    works,
    passed,
    steer,
    explain,
  }: {
    answers: (number | null)[];
    works: PairWork[];
    /** Per step: how many of all its tests pass at the end. */
    passed: { ok: number; of: number }[];
    /** From 0 to 1, the best requests. */
    steer: number | null;
    /** From 0 to 10. */
    explain: number;
  },
): PairScore {
  const right = round.read.filter((question, i) => answers[i] === question.answer).length;
  const ok = passed.reduce((sum, step) => sum + step.ok, 0);
  const of = passed.reduce((sum, step) => sum + step.of, 0);
  const full = passed.map((step) => step.of > 0 && step.ok === step.of);
  const ends = round.steps.map((step, i) =>
    faultEnd(step, works[i] ?? freshWork(), full[i] ?? false),
  );
  const checks = round.steps.map((step, i) =>
    step.offers[0].fault ? CHECKING[ends[i] ?? "open"] : full[i] ? 1 : 0,
  );
  const mean = checks.reduce((sum, value) => sum + value, 0) / Math.max(1, checks.length);
  const parts: PairScore["parts"] = [
    {
      id: "read",
      label: "Reading the code",
      got: Math.round((right / round.read.length) * 20),
      of: 20,
    },
    { id: "code", label: "Code that works", got: Math.round((of ? ok / of : 0) * 30), of: 30 },
    { id: "check", label: "Checking the assistant", got: Math.round(mean * 30), of: 30 },
    // Whoever writes everything alone gets half: the round asks for working with it.
    { id: "steer", label: "Steering it", got: Math.round((steer ?? (ok ? 0.5 : 0)) * 10), of: 10 },
    { id: "explain", label: "Explaining", got: Math.round(explain), of: 10 },
  ];
  return { total: parts.reduce((sum, part) => sum + part.got, 0), parts, ends };
}
