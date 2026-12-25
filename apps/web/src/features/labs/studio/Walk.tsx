import { useState, type ReactNode } from "react";
import { RichText } from "@/features/workspace/blocks/RichText";
import { shuffled } from "./shuffled";
import { SPEEDS, type Ask, type SaidStep, type SpeedId, type WalkState } from "./use-walk";

const small =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors hover:border-ink disabled:opacity-50";

/** The step in words, a question when there is one, and the buttons to move. */
export function Walk({
  walk,
  steps,
  label,
  children,
}: {
  walk: WalkState;
  steps: readonly SaidStep[];
  label: string;
  /** More about this step, such as what the frame carries. */
  children?: ReactNode;
}) {
  const { step } = walk;
  if (!step) return null;
  const pick = walk.picked[walk.at];
  return (
    <section
      aria-label={label}
      className="min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
    >
      <div
        role="progressbar"
        aria-label="Steps"
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={walk.at + 1}
        className="h-1 overflow-hidden rounded-full bg-line"
      >
        <span
          className="block h-full origin-left rounded-full bg-signal transition-transform duration-300"
          style={{ transform: `scaleX(${String((walk.at + 1) / steps.length)})` }}
        />
      </div>
      <div aria-live="polite" className="mt-3 min-h-[6.5rem] min-w-0">
        <p className="text-[0.75rem] font-medium text-muted tabular-nums">
          Step {walk.at + 1} of {steps.length}
        </p>
        <h2
          className={`mt-0.5 font-semibold text-pretty break-words ${step.code ? "font-mono text-[0.9375rem]" : "text-[1.0625rem]"}`}
        >
          {step.title}
        </h2>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-pretty">
          <RichText text={step.text} />
        </p>
      </div>
      {children}
      {step.ask && <Question key={walk.at} ask={step.ask} pick={pick} onPick={walk.answer} />}
      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          className={small}
          disabled={walk.at === 0}
          onClick={() => walk.go(walk.at - 1)}
        >
          Back
        </button>
        <button
          type="button"
          onClick={walk.toggle}
          className="inline-flex h-9 min-w-20 items-center justify-center rounded-lg bg-signal px-4 text-[0.8125rem] font-semibold text-on-signal"
        >
          {walk.last ? "Again" : walk.playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          className={small}
          disabled={walk.last}
          onClick={() => walk.go(walk.at + 1)}
        >
          Next
        </button>
        <button
          type="button"
          className={small}
          disabled={walk.last}
          onClick={() => walk.go(steps.length - 1)}
        >
          Skip to the end
        </button>
        <label className="ml-auto flex items-center gap-2 text-[0.8125rem] text-muted">
          Speed
          <select
            value={walk.speed}
            onChange={(event) => walk.setSpeed(event.currentTarget.value as SpeedId)}
            className="h-9 rounded-lg border border-line-strong bg-canvas px-2 font-medium text-ink"
          >
            {SPEEDS.map((one) => (
              <option key={one.id} value={one.id}>
                {one.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}

function Question({
  ask,
  pick,
  onPick,
}: {
  ask: Ask;
  pick: number | undefined;
  onPick: (option: number) => void;
}) {
  // The right one is written first; on the page the order is mixed, always the same way.
  const [order] = useState(() => shuffled(ask.options.length, ask.question));
  const answered = pick !== undefined;
  return (
    <fieldset className="ai-rise mt-3 min-w-0 rounded-xl border border-signal/50 bg-signal-soft p-4">
      <legend className="sr-only">A question about this step</legend>
      <p className="text-[0.9375rem] font-semibold text-pretty">{ask.question}</p>
      <div className="mt-3 grid gap-2">
        {order.map((option) => (
          <button
            key={option}
            type="button"
            disabled={answered}
            onClick={() => onPick(option)}
            data-right={(answered && option === 0) || undefined}
            data-wrong={(answered && option === pick && option !== 0) || undefined}
            className="min-w-0 rounded-lg border border-line-strong bg-canvas px-3 py-2 text-left text-[0.875rem] text-pretty text-ink transition-colors hover:border-ink disabled:hover:border-line-strong data-right:border-success data-right:font-semibold data-wrong:border-signal data-wrong:line-through"
          >
            {ask.options[option]}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {answered && (
          <p className="mt-3 text-[0.875rem] text-pretty">
            <span className="font-semibold">
              {pick === 0 ? "Right. " : pick < 0 ? "" : "Not quite. "}
            </span>
            {ask.why}
          </p>
        )}
      </div>
      {!answered && (
        <button
          type="button"
          onClick={() => onPick(-1)}
          className="mt-3 text-[0.8125rem] font-medium underline underline-offset-4"
        >
          Tell me
        </button>
      )}
    </fieldset>
  );
}
