import type { Exercise } from "./exercises";

const STEPS = [
  { name: "A nudge", cost: 20 },
  { name: "The shape", cost: 20 },
  { name: "The answer", cost: 30 },
] as const;

type Props = { exercise: Exercise; used: number; onReveal: () => void; locked: boolean };

/**
 * Hints in three steps, each with its cost in points shown up front, so the student chooses how
 * much help to take. Opened hints stay visible; the rest wait their turn.
 */
export function HintLadder({ exercise, used, onReveal, locked }: Props) {
  const next = STEPS[used];
  return (
    <div className="rounded-xl border border-line bg-canvas p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.875rem] font-medium text-ink">
          Stuck? Hints cost points.{" "}
          <span className="font-normal text-muted">No hints scores 100.</span>
        </p>
        <button
          type="button"
          onClick={onReveal}
          disabled={!next || locked}
          className="inline-flex h-9 items-center rounded-md border border-line-strong px-3 text-[0.875rem] text-ink transition-colors hover:border-ink disabled:opacity-50 disabled:hover:border-line-strong"
        >
          {next ? `Show ${next.name.toLowerCase()} (−${next.cost})` : "All hints shown"}
        </button>
      </div>
      <ol className="mt-3 grid gap-2">
        {STEPS.map((step, index) => {
          const open = index < used;
          return (
            <li
              key={step.name}
              className={`flex gap-3 rounded-lg px-3 py-2 text-[0.8125rem] ${
                open ? "animate-fade-in bg-surface" : "border border-dashed border-line"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[0.6875rem] ${
                  open ? "bg-code-number text-canvas" : "border border-line-strong text-muted"
                }`}
              >
                {index + 1}
              </span>
              {open ? (
                <span className="text-ink">
                  <span className="font-medium">{step.name}: </span>
                  <span className="font-mono text-[0.78rem] whitespace-pre-wrap">
                    {exercise.hints[index]}
                  </span>
                </span>
              ) : (
                <span className="text-muted">
                  {step.name} <span className="text-muted">(−{step.cost} points)</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
