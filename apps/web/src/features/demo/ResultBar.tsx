import type { Score } from "./coach";
import type { RunResult } from "./exercises";

type Props = {
  result: RunResult;
  points: Score | null;
  hints: number;
  ghostAccepts: number;
  line: number;
  nextName: string;
  onNext: () => void;
};

/**
 * The run's result in one compact bar above the task: green with the score when the code works,
 * orange with what to change when it does not. What the program printed shows in the flowchart.
 */
export function ResultBar({ result, points, hints, ghostAccepts, line, nextName, onNext }: Props) {
  if (result.verdict === "empty") {
    return <p className="animate-fade-in mb-3 text-[0.875rem] text-muted">{result.explanation}</p>;
  }
  const help = [
    hints === 0 ? "no hints" : `${hints} hint${hints > 1 ? "s" : ""}`,
    ghostAccepts > 0 ? `faded text ${ghostAccepts}×` : "",
  ]
    .filter(Boolean)
    .join(", ");

  if (points) {
    return (
      <div className="animate-panel-in mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-success/50 bg-success/10 px-3.5 py-2.5">
        <span className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink">
          <span
            aria-hidden="true"
            className="flex size-5 items-center justify-center rounded-full bg-success text-[0.75rem] text-on-success"
          >
            ✓
          </span>
          {result.verdict === "correct"
            ? "Correct. Your code works."
            : "It works. One thing to improve."}
        </span>
        <span
          role="meter"
          aria-label="Score"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={points.points}
          className="rounded-full bg-success px-2.5 py-0.5 text-[0.8125rem] font-semibold text-on-success tabular-nums"
        >
          {points.points}/100
        </span>
        <span className="text-[0.8125rem] text-muted">{help}</span>
        <button
          type="button"
          onClick={onNext}
          className="ml-auto inline-flex h-8 items-center rounded-md border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium text-ink hover:border-ink"
        >
          Try {nextName}
        </button>
        <p className="basis-full text-[0.8125rem] text-ink">{result.explanation}</p>
      </div>
    );
  }

  return (
    <div className="animate-panel-in mb-4 rounded-lg border border-signal/50 bg-signal-soft px-3.5 py-2.5">
      <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink">
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-full bg-signal text-[0.75rem] text-on-signal"
        >
          ✕
        </span>
        Not yet. Line {line} needs a fix.
      </p>
      <p className="mt-1 text-[0.8125rem] text-ink">{result.explanation}</p>
    </div>
  );
}
