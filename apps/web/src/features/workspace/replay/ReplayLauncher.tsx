import type { RunResult } from "../run/runner";
import type { RunSummary } from "../source";

type Props = {
  result: RunResult | null;
  history: RunSummary[];
  onOpen: (atMistake: boolean) => void;
  onOpenRun: (id: string) => void;
  /** Set while an earlier run is shown instead of the student's current code. */
  viewing: { label: string; onBack: () => void } | null;
};

/**
 * The Simulation tab of the output dock: what the last run did in one line, and the way into the
 * replay studio, from the start or straight at the mistake. Earlier runs open there too.
 */
export function ReplayLauncher({ result, history, onOpen, onOpenRun, viewing }: Props) {
  const crashed = result?.logs.some((line) => line.uncaught) ?? false;
  const failed = crashed || (result?.results.some((entry) => !entry.passed) ?? false);
  const steps = result?.steps.length ?? 0;
  return (
    <div className="grid gap-3 p-3 text-[0.875rem]">
      {viewing && (
        <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-signal/40 bg-signal-soft px-3 py-2">
          <span>
            Showing your run from {viewing.label}. The editor shows that run's code, read-only.
          </span>
          <button
            type="button"
            onClick={viewing.onBack}
            className="h-8 rounded-md bg-ink px-3 text-[0.8125rem] font-medium text-canvas"
          >
            Back to my code
          </button>
        </p>
      )}
      {result ? (
        <div className="replay-launch flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
          <span
            aria-hidden="true"
            className={`grid size-10 shrink-0 place-items-center rounded-full ${failed ? "bg-signal-soft text-ink" : "bg-success-soft text-ink"}`}
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {crashed
                ? "Your last run stopped with an error"
                : failed
                  ? "Your last run didn't pass every test"
                  : "Your last run"}
            </p>
            <p className="text-[0.8125rem] text-muted">
              {steps > 0
                ? `${steps.toLocaleString("en-IN")} steps recorded: the running line, what is in memory and what was printed.`
                : "Watch each line run, with what it does to memory drawn beside it."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {failed && (
              <button
                type="button"
                onClick={() => onOpen(true)}
                className="h-9 rounded-lg border border-signal px-3 text-[0.8125rem] font-semibold hover:bg-signal-soft"
              >
                Jump to the mistake
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpen(false)}
              className="h-9 rounded-lg bg-ink px-3.5 text-[0.8125rem] font-semibold text-canvas"
            >
              Play it line by line
            </button>
          </div>
        </div>
      ) : (
        <p className="text-muted">
          Run your code, then play it line by line here. Earlier runs stay here too.
        </p>
      )}
      {history.length > 0 && (
        <div>
          <p className="text-[0.75rem] font-semibold text-muted">Earlier runs</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {history.slice(0, 10).map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onOpenRun(entry.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-strong px-3 text-[0.75rem] font-medium hover:border-ink"
                >
                  <span
                    aria-hidden="true"
                    className={entry.kind === "submit" ? "text-signal" : "text-muted"}
                  >
                    ●
                  </span>
                  {entry.kind === "submit" ? "Submitted" : "Ran"} at{" "}
                  {new Date(entry.createdAt).toLocaleTimeString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
