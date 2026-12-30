import {
  SOLVE_FILE,
  SOLVE_IN,
  solveStarter,
  type Files,
  type SolveFn,
  type SolveIn,
  type Task,
} from "@witness/shared";
import { lastTrack } from "@/features/desk/desk-home";

export const SOLVE_NAMES: Record<SolveIn, string> = {
  python: "Python",
  java: "Java",
  cpp: "C++",
  javascript: "JavaScript",
};
const CHOICE = "witness-solve-in";
const draftKey = (task: string, language: SolveIn) => `witness-solve-${task}-${language}`;

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private windows can refuse storage; the choice then lasts for this problem.
  }
};

/**
 * The language problems open in: the one the student chose last. Until they choose, it's C++ on the
 * HFT track, where the work is in C++, and Python on the others.
 */
export function preferredLanguage(otherwise?: SolveIn): SolveIn {
  const saved = read(CHOICE);
  return (
    SOLVE_IN.find((language) => language === saved) ??
    otherwise ??
    (lastTrack() === "hft" ? "cpp" : "python")
  );
}
export const preferLanguage = (language: SolveIn) => write(CHOICE, language);

/** What a problem's editor starts with in a language: the student's own draft, or empty code. */
export function openIn(task: string, fn: SolveFn, language: SolveIn): Files {
  const kept = read(draftKey(task, language));
  return kept ? { [SOLVE_FILE[language]]: kept } : solveStarter(fn, language);
}
export const keepDraft = (task: string, language: SolveIn, files: Files) =>
  write(draftKey(task, language), files[SOLVE_FILE[language]] ?? "");

/** A task's first files: a problem that takes any language starts in the student's. */
export const firstFiles = (task: Pick<Task, "starter" | "solve">, otherwise?: SolveIn): Files =>
  task.solve ? solveStarter(task.solve.fn, preferredLanguage(otherwise)) : task.starter;
