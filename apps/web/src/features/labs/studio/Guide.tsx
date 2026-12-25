import { useState, type ReactNode } from "react";
import { RichText } from "@/features/workspace/blocks/RichText";

export type GuideStep = { text: string; why: string; how: readonly string[] };

/**
 * The left side of a guided lab: the aim, the theory, and the steps one after another. A step ticks
 * itself off when the machine says so; “Show me how” and “Do it for me” help whoever is stuck.
 */
export function Guide({
  number,
  title,
  aim,
  theory,
  steps,
  at,
  viva,
  onDo,
  onNext,
  children,
}: {
  number: number;
  title: string;
  aim: string;
  theory: readonly string[];
  steps: readonly GuideStep[];
  /** The step that's open; as many as there are steps when all is done. */
  at: number;
  viva: readonly { question: string; answer: string }[];
  onDo: (step: number) => void;
  onNext: (() => void) | undefined;
  children?: ReactNode;
}) {
  const done = at >= steps.length;
  return (
    <section
      aria-label="The lab, step by step"
      className="min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
    >
      <p className="text-[0.8125rem] text-muted">Lab {number}</p>
      <h2 className="mt-0.5 text-[1.25rem] leading-tight font-semibold text-balance">{title}</h2>
      <p className="mt-1.5 text-[0.9375rem] text-pretty text-muted">{aim}</p>
      {children}
      <details className="mt-4 rounded-xl bg-surface px-4 py-3" open={at === 0 || undefined}>
        <summary className="cursor-pointer text-[0.9375rem] font-semibold">
          The theory first
        </summary>
        <div className="mt-2.5 grid gap-2.5 pb-1 text-[0.9375rem] leading-relaxed text-pretty">
          {theory.map((text) => (
            <p key={text}>
              <RichText text={text} />
            </p>
          ))}
        </div>
      </details>
      <p role="status" className="mt-4 text-[0.875rem] font-medium">
        {done ? "All steps are done." : `Step ${String(at + 1)} of ${String(steps.length)}`}
      </p>
      <ol className="mt-2 grid min-w-0 gap-2">
        {steps.map((step, i) => (
          <Step
            key={step.text}
            step={step}
            at={i + 1}
            state={i < at ? "done" : i === at ? "now" : "later"}
            onDo={() => onDo(i)}
          />
        ))}
      </ol>
      {done && (
        <div className="ai-rise mt-5 border-t border-line pt-4">
          <h3 className="text-[1.0625rem] font-semibold">What an examiner asks now</h3>
          <ul className="mt-2 grid gap-2">
            {viva.map((one) => (
              <li key={one.question} className="min-w-0">
                <details className="rounded-xl border border-line px-3.5 py-2.5">
                  <summary className="cursor-pointer text-[0.9375rem] font-medium text-pretty">
                    {one.question}
                  </summary>
                  <p className="mt-2 text-[0.9375rem] text-pretty">{one.answer}</p>
                </details>
              </li>
            ))}
          </ul>
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal"
            >
              Next lab
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function Step({
  step,
  at,
  state,
  onDo,
}: {
  step: GuideStep;
  at: number;
  state: "done" | "now" | "later";
  onDo: () => void;
}) {
  const [how, setHow] = useState(false);
  const small =
    "inline-flex h-8 items-center rounded-lg border border-line-strong bg-canvas px-2.5 text-[0.8125rem] font-medium transition-colors hover:border-ink";
  return (
    <li
      aria-current={state === "now" ? "step" : undefined}
      className={`flex min-w-0 gap-3 rounded-xl border p-3 ${state === "now" ? "border-signal bg-signal-soft" : "border-transparent"}`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 grid size-6 shrink-0 place-content-center rounded-full text-[0.75rem] font-semibold tabular-nums ${state === "done" ? "bg-success text-on-success" : state === "now" ? "bg-signal text-on-signal" : "border border-line-strong text-muted"}`}
      >
        {state === "done" ? "✓" : at}
      </span>
      <div className="min-w-0 flex-1 text-[0.9375rem]">
        <p className={`text-pretty break-words ${state === "later" ? "text-muted" : ""}`}>
          <RichText text={step.text} />
        </p>
        {state === "done" && (
          <p className="ai-rise mt-1.5 text-[0.875rem] text-pretty text-muted">
            <RichText text={step.why} />
          </p>
        )}
        {state === "now" && (
          <>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                aria-expanded={how}
                className={small}
                onClick={() => setHow(!how)}
              >
                {how ? "Hide the lines" : "Show me how"}
              </button>
              <button type="button" className={small} onClick={onDo}>
                Do it for me
              </button>
            </div>
            {how && (
              <pre className="ai-rise mt-2.5 overflow-x-auto rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-[0.78rem] leading-relaxed">
                {step.how.join("\n").replace(/;\s*/g, "\n  ")}
              </pre>
            )}
          </>
        )}
      </div>
    </li>
  );
}
