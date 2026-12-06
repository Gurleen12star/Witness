import type { CSSProperties, ReactNode } from "react";
import { GHOST_COST, type Score } from "./coach";
import type { RunResult } from "./exercises";

type Props = {
  result: RunResult;
  points: Score | null;
  hints: number;
  ghostAccepts: number;
  line: number;
  onNext: () => void;
  nextName: string;
};

const HINT_COSTS = [0, 20, 40, 70] as const;

/**
 * What happened when the code ran, in plain words: a green bar and a score when it works, an
 * orange bar and what to change when it doesn't.
 */
export function ResultCard({ result, points, hints, ghostAccepts, line, onNext, nextName }: Props) {
  if (result.verdict === "empty") {
    return <p className="text-[0.875rem] text-muted">{result.explanation}</p>;
  }
  const solved = points !== null;

  return (
    <div
      className={`animate-panel-in overflow-hidden rounded-xl border ${
        solved ? "border-success/50" : "border-signal/50"
      }`}
    >
      <div
        className={`flex items-center gap-2 px-4 py-2.5 text-[0.9375rem] font-semibold ${
          solved ? "bg-success text-on-success" : "bg-signal text-on-signal"
        }`}
      >
        <span aria-hidden="true">{solved ? "✓" : "✕"}</span>
        {result.verdict === "correct"
          ? "Correct. Your code works."
          : result.verdict === "almost"
            ? "It works. One thing to improve."
            : `Not yet. Line ${line} needs a fix.`}
      </div>

      {points && (
        <div className="grid gap-4 border-b border-line px-4 py-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <p className="flex items-baseline gap-1">
            <span className="text-[2.75rem] leading-none font-semibold tracking-tight text-ink tabular-nums">
              {points.points}
            </span>
            <span className="text-muted">/100</span>
          </p>
          <div>
            <p className="text-[0.9375rem] font-medium text-ink">{points.label}</p>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-strong"
              role="meter"
              aria-label="Score"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={points.points}
            >
              <div
                className="animate-bar-fill h-full rounded-full bg-success"
                style={{ "--bar": `${points.points}%` } as CSSProperties}
              />
            </div>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-[0.75rem]">
              <Chip>
                {hints === 0
                  ? "No hints"
                  : `${hints} hint${hints > 1 ? "s" : ""} −${HINT_COSTS[hints] ?? 70}`}
              </Chip>
              {ghostAccepts > 0 && (
                <Chip>
                  Faded text used {ghostAccepts}× −{ghostAccepts * GHOST_COST}
                </Chip>
              )}
              {result.verdict === "almost" && <Chip>Could be better −10</Chip>}
            </ul>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2">
        <div className="bg-surface px-4 py-3">
          <p className="text-[0.75rem] text-muted">What your program printed</p>
          <pre className="mt-1 font-mono text-[0.8125rem] whitespace-pre-wrap text-ink">
            {result.output.join("\n")}
          </pre>
        </div>
        <div className="px-4 py-3">
          <p className="text-[0.75rem] text-muted">Why, from Witness</p>
          <p className="mt-1 text-[0.875rem] text-ink">{result.explanation}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="text-[0.8125rem] text-muted">
          {solved
            ? "Every line you write yourself is marked as understood."
            : `Change line ${line} and run it again, or take a hint.`}
        </p>
        {solved && (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-9 items-center rounded-md bg-ink px-3 text-[0.875rem] font-medium text-canvas hover:bg-ink/85"
          >
            Try {nextName}
          </button>
        )}
      </div>
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return <li className="rounded-full border border-line px-2 py-0.5 text-muted">{children}</li>;
}
