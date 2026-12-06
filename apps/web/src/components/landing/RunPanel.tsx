import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The hero's product moment: a recorded run plays through step by step, stops, and Witness
 * answers a why-not question with citations into the code and the run.
 */

type Line = { number: number; code: string };

const lines: Line[] = [
  { number: 1, code: "def checkout(cart, code):" },
  { number: 2, code: "    total = sum(item.price for item in cart)" },
  { number: 3, code: "    discount = 0" },
  { number: 4, code: '    if code == "STUDENT10":' },
  { number: 5, code: "        discount = total * 0.10" },
  { number: 6, code: "    return total - discount" },
  { number: 7, code: "" },
  { number: 8, code: 'checkout(cart, code="student10")' },
];

type Step = { line: number; values: [string, string][] };

const steps: Step[] = [
  { line: 8, values: [["code", '"student10"']] },
  {
    line: 2,
    values: [
      ["code", '"student10"'],
      ["total", "1200"],
    ],
  },
  {
    line: 3,
    values: [
      ["code", '"student10"'],
      ["total", "1200"],
      ["discount", "0"],
    ],
  },
  {
    line: 4,
    values: [
      ["code", '"student10"'],
      ["total", "1200"],
      ["discount", "0"],
      ['code == "STUDENT10"', "False"],
    ],
  },
  {
    line: 6,
    values: [
      ["code", '"student10"'],
      ["total", "1200"],
      ["discount", "0"],
      ["returned", "1200"],
    ],
  },
];

/** Lines the recording shows were never executed in this run. */
const skippedLines = new Set([5]);

type Phase = "ready" | "playing" | "answered";

const STEP_MS = 520;

export function RunPanel() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [stepIndex, setStepIndex] = useState(0);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const reduceMotion = prefersReducedMotion();
    const timers: number[] = [];
    const schedule = (fn: () => void, delay: number) => {
      timers.push(window.setTimeout(fn, delay));
    };

    if (reduceMotion) {
      schedule(() => {
        setStepIndex(steps.length - 1);
        setPhase("answered");
      }, 0);
    } else {
      schedule(() => {
        setStepIndex(0);
        setPhase("playing");
      }, 0);
      steps.forEach((_, index) => schedule(() => setStepIndex(index), 600 + index * STEP_MS));
      schedule(() => setPhase("answered"), 600 + steps.length * STEP_MS + 300);
    }

    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [runId]);

  const step: Step = steps[stepIndex] ?? { line: 8, values: [] };
  const activeLine = highlight ?? (phase === "ready" ? null : step.line);
  const answered = phase === "answered";

  return (
    <figure
      aria-label="Example: Witness explains why a discount did not apply"
      className="overflow-hidden rounded-xl border border-line bg-canvas shadow-[0_1px_0_var(--line),0_24px_48px_-24px_rgb(0_0_0/0.25)]"
    >
      <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5 text-[0.8125rem]">
        <span className="font-mono text-ink">checkout.py</span>
        <span className="flex items-center gap-2 text-muted">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full bg-signal ${phase === "playing" ? "animate-pulse" : ""}`}
          />
          Run 12 recorded
        </span>
      </div>

      <div className="grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col border-b border-line md:border-r md:border-b-0">
          <pre
            // Focusable so keyboard users can scroll long lines on narrow screens.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            aria-label="checkout.py source"
            data-scroll-x
            className="flex-1 overflow-x-auto py-3 font-mono text-[0.8125rem] leading-6"
          >
            <code>
              {lines.map((line) => {
                const isActive = activeLine === line.number;
                const isSkipped = answered && skippedLines.has(line.number);
                return (
                  <span
                    key={line.number}
                    className={`flex border-l-2 pr-4 transition-colors duration-200 ${
                      isActive ? "border-signal bg-signal-soft" : "border-transparent"
                    }`}
                  >
                    <span className="w-10 shrink-0 pr-3 text-right text-muted/70 select-none">
                      {line.number}
                    </span>
                    <span className={isSkipped ? "text-muted" : "text-ink"}>
                      {leadingSpace(line.code)}
                      <span className={isSkipped ? "line-through decoration-muted/60" : undefined}>
                        {line.code.trimStart() || " "}
                      </span>
                    </span>
                    {isSkipped && (
                      <span className="ml-3 shrink-0 font-sans text-[0.75rem] text-muted">
                        never ran
                      </span>
                    )}
                  </span>
                );
              })}
            </code>
          </pre>

          <div className="border-t border-line px-4 py-3">
            <div className="flex items-center justify-between text-[0.75rem] text-muted">
              <span>Timeline</span>
              <span>
                Step {phase === "ready" ? 0 : stepIndex + 1} of {steps.length}
              </span>
            </div>
            <ol className="mt-2 flex gap-1.5" aria-label="Recorded steps">
              {steps.map((s, index) => {
                const reached = phase !== "ready" && index <= stepIndex;
                const current = phase !== "ready" && index === stepIndex;
                return (
                  <li
                    key={index}
                    aria-current={current ? "step" : undefined}
                    aria-label={`Step ${index + 1}, line ${s.line}`}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                      current ? "bg-signal" : reached ? "bg-ink/70" : "bg-line-strong/60"
                    }`}
                  />
                );
              })}
            </ol>
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="border-b border-line px-4 py-3">
            <p className="text-[0.75rem] text-muted">
              Values at step {phase === "ready" ? 0 : stepIndex + 1}
            </p>
            <dl className="mt-2 space-y-1 font-mono text-[0.8125rem]">
              {(phase === "ready" ? [] : step.values).map(([name, value]) => (
                <div key={name} className="flex justify-between gap-3">
                  <dt className="truncate text-muted">{name}</dt>
                  <dd className={value === "False" ? "text-signal" : "text-ink"}>{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-1 flex-col px-4 py-3">
            <p className="self-end rounded-lg bg-surface-strong px-3 py-2 text-[0.875rem] text-ink">
              Why didn't the discount apply?
            </p>
            <div
              className={`mt-3 text-[0.875rem] leading-6 text-ink transition-opacity duration-500 ${
                answered ? "opacity-100" : "opacity-0"
              }`}
              data-answer
            >
              <p>
                <code className="font-mono">code</code> was{" "}
                <code className="font-mono">"student10"</code>{" "}
                <Cite label="step 1" line={8} onHighlight={setHighlight} />, but{" "}
                <Cite label="line 4" line={4} onHighlight={setHighlight} /> compares it with{" "}
                <code className="font-mono">"STUDENT10"</code>. The match is case-sensitive, so the
                condition was False and <Cite label="line 5" line={5} onHighlight={setHighlight} />{" "}
                never ran.
              </p>
              <button
                type="button"
                onClick={() => setRunId((id) => id + 1)}
                className="mt-3 text-[0.8125rem] text-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
              >
                Replay the run
              </button>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

function leadingSpace(code: string): string {
  return code.slice(0, code.length - code.trimStart().length);
}

function Cite({
  label,
  line,
  onHighlight,
}: {
  label: string;
  line: number;
  onHighlight: (line: number | null) => void;
}) {
  return (
    <button
      type="button"
      className="rounded border border-signal/40 bg-signal-soft px-1.5 py-px font-mono text-[0.75rem] text-signal align-[1px]"
      onMouseEnter={() => onHighlight(line)}
      onMouseLeave={() => onHighlight(null)}
      onFocus={() => onHighlight(line)}
      onBlur={() => onHighlight(null)}
      aria-label={`Show ${label} in the code`}
    >
      {label}
    </button>
  );
}
