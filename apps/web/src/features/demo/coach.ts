import { normalise, type Exercise, type Verdict } from "./exercises";

/**
 * Witness as a coach while the student types: how far their line has got, what to think about
 * next, and a ghost of the next few characters. Pure functions, no DOM.
 */

export type Progress = {
  /** How many of the line's ideas the typed text already contains. */
  reached: number;
  total: number;
  /** The typed text still matches the start of a correct line. */
  onTrack: boolean;
  /** The next few characters, shown faded after the cursor; empty when off track or complete. */
  ghost: string;
  /** The side comment beside the line. */
  comment: string;
};

/**
 * Walks the typed text against the solution, allowing different spacing. Returns the rest of the
 * solution, or null if the typed text has left it.
 */
export function remainder(input: string, exercise: Pick<Exercise, "solution" | "ignoreCase">) {
  const fold = (c: string) => (exercise.ignoreCase ? c.toLowerCase() : c);
  const solution = exercise.solution;
  let j = 0;
  for (const raw of input) {
    if (raw === " ") {
      if (solution[j] === " ") j++;
      continue;
    }
    while (solution[j] === " ") j++;
    const expected = solution[j];
    const c = raw === "'" ? '"' : raw;
    if (expected === undefined || fold(c) !== fold(expected)) return null;
    j++;
  }
  return solution.slice(j);
}

/** The next word or symbol group of what is left, with the spaces before it. */
export function nextChunk(rest: string) {
  return /^\s*(\w+|[^\w\s]+)/.exec(rest)?.[0] ?? "";
}

export function coach(exercise: Exercise, input: string): Progress {
  const text = normalise(input, exercise);
  const stages = exercise.flow.line;
  let reached = 0;
  while (reached < stages.length && stages[reached]?.match.test(text)) reached++;

  const rest = remainder(input, exercise);
  const onTrack = rest !== null;
  const complete = reached === stages.length;
  const ghost = onTrack && !complete ? nextChunk(rest) : "";

  let comment: string;
  if (!input.trim()) comment = stages[0]?.tip ?? "";
  else if (complete) comment = "Looks complete. Press Run to check it.";
  else if (!onTrack)
    comment = "That doesn't look right yet. Run it to see what happens, or take a hint.";
  else comment = stages[reached]?.tip ?? "";

  return { reached, total: stages.length, onTrack, ghost, comment };
}

/** Points lost for each piece of ghost writing the student accepted. */
export const GHOST_COST = 5;
const HINT_SCORES = [100, 80, 60, 30] as const;

export type Score = { points: number; label: string };

/**
 * No hints scores 100, one hint 80, two hints 60, and seeing the answer 30. Each accepted piece
 * of ghost writing costs 5 more, and a line that works but could be better costs 10.
 */
export function score(verdict: Verdict, hints: number, ghostAccepts: number): Score | null {
  if (verdict !== "correct" && verdict !== "almost") return null;
  const base = HINT_SCORES[Math.min(hints, HINT_SCORES.length - 1)] ?? 30;
  const points = Math.max(10, base - ghostAccepts * GHOST_COST - (verdict === "almost" ? 10 : 0));
  const label =
    points === 100
      ? "Perfect. You wrote it entirely yourself."
      : points >= 80
        ? "Great. Almost all your own work."
        : points >= 55
          ? "Good. You got there with some help."
          : "You saw the answer. Try the next one without it.";
  return { points, label };
}
