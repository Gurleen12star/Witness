import { SOLVE_IN, solveLanguage, type Files, type SolveFn, type SolveIn } from "@witness/shared";
import { keepDraft, openIn, preferLanguage, SOLVE_NAMES } from "./solve-in";

/** Which language to solve this problem in. Each keeps its own draft, so nothing is lost. */
export function SolvePicker({
  task,
  fn,
  files,
  disabled,
  onFiles,
}: {
  task: string;
  fn: SolveFn;
  files: Files;
  disabled: boolean;
  onFiles: (files: Files) => void;
}) {
  const now = solveLanguage(files);
  const change = (next: SolveIn) => {
    if (next === now) return;
    keepDraft(task, now, files);
    preferLanguage(next);
    onFiles(openIn(task, fn, next));
  };
  return (
    <label className="flex shrink-0 items-center gap-2 border-l border-line px-2 text-[0.8125rem] text-muted">
      <span className="sr-only">Solve in</span>
      <select
        value={now}
        disabled={disabled}
        onChange={(event) => change(event.currentTarget.value as SolveIn)}
        className="h-8 rounded-md border border-line-strong bg-canvas px-2 text-[0.8125rem] font-medium text-ink disabled:opacity-60"
      >
        {SOLVE_IN.map((language) => (
          <option key={language} value={language}>
            {SOLVE_NAMES[language]}
          </option>
        ))}
      </select>
    </label>
  );
}
