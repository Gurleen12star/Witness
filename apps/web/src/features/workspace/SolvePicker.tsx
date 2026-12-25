import {
  SOLVE_FILE,
  SOLVE_IN,
  solveLanguage,
  solveStarter,
  type Files,
  type SolveFn,
  type SolveIn,
} from "@witness/shared";

const NAMES: Record<SolveIn, string> = {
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

/** The language the student last solved in, for the next problem they open. */
export function preferredLanguage(): SolveIn {
  const saved = read(CHOICE);
  return SOLVE_IN.find((language) => language === saved) ?? "python";
}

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
    write(draftKey(task, now), files[SOLVE_FILE[now]] ?? "");
    write(CHOICE, next);
    const kept = read(draftKey(task, next));
    onFiles(kept ? { [SOLVE_FILE[next]]: kept } : solveStarter(fn, next));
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
            {NAMES[language]}
          </option>
        ))}
      </select>
    </label>
  );
}
