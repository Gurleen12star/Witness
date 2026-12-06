import type { ReactNode } from "react";
import type { Progress } from "./coach";
import type { Exercise, RunResult } from "./exercises";

type Props = { exercise: Exercise; progress: Progress; result: RunResult | null };

/**
 * What the program does, drawn as the student types. Steps around their line are always shown;
 * the ideas inside their line start as faded outlines and are drawn in as the typed code reaches
 * them. After a run, the last step shows the output.
 */
export function FlowChart({ exercise, progress, result }: Props) {
  const { flow } = exercise;
  const complete = progress.reached === progress.total;
  const line = exercise.before.length + 1;
  const ran = result && result.verdict !== "empty";
  const solved = result?.verdict === "correct" || result?.verdict === "almost";

  return (
    <figure className="rounded-xl border border-line bg-canvas p-4 sm:p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-[0.875rem] font-medium text-ink">How your code runs</span>
        <span className="text-[0.75rem] text-muted">
          {progress.reached} of {progress.total} ideas in your line
        </span>
      </figcaption>

      <ol className="mt-4 flex flex-col items-stretch">
        {flow.before.map((step) => (
          <Step key={step}>{step}</Step>
        ))}

        <li className="relative">
          <div
            className={`rounded-lg border-2 px-3 py-3 transition-colors duration-300 ${
              solved
                ? "border-success bg-success-soft"
                : complete
                  ? "border-ink"
                  : "border-dashed border-signal/60"
            }`}
          >
            <p className="text-[0.75rem] text-muted">Line {line}: your code</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {flow.line.map((stage, index) => {
                const drawn = index < progress.reached;
                return (
                  <span key={stage.label} className="flex items-center gap-1.5">
                    {index > 0 && (
                      <span aria-hidden="true" className={drawn ? "text-ink" : "text-muted/40"}>
                        →
                      </span>
                    )}
                    <span
                      key={drawn ? "on" : "off"}
                      className={`rounded-md px-2 py-1 text-[0.8125rem] ${
                        drawn
                          ? "animate-chip-in bg-ink font-medium text-canvas"
                          : "border border-dashed border-line-strong text-muted"
                      }`}
                    >
                      {stage.label}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
          <Connector drawn={complete} />
        </li>

        {flow.after.map((step, index) => {
          const last = index === flow.after.length - 1;
          return (
            <Step key={step} connector={!last} dim={!complete}>
              {step}
              {last && ran && (
                <span
                  className={`animate-fade-in mt-2 block rounded-md px-2 py-1.5 font-mono text-[0.78rem] whitespace-pre-wrap ${
                    solved ? "bg-success-soft text-success" : "bg-signal-soft text-signal"
                  }`}
                >
                  {result.output.join("\n")}
                </span>
              )}
            </Step>
          );
        })}
      </ol>
    </figure>
  );
}

function Step({
  children,
  connector = true,
  dim = false,
}: {
  children: ReactNode;
  connector?: boolean;
  dim?: boolean;
}) {
  return (
    <li className="relative">
      <div
        className={`rounded-lg border border-line bg-surface px-3 py-2 text-[0.8125rem] transition-opacity duration-300 ${
          dim ? "text-muted" : "text-ink"
        }`}
      >
        {children}
      </div>
      {connector && <Connector drawn />}
    </li>
  );
}

function Connector({ drawn }: { drawn: boolean }) {
  return (
    <span aria-hidden="true" className="relative mx-auto block h-5 w-px">
      <span className="absolute inset-0 border-l border-dashed border-line-strong" />
      {drawn && <span className="animate-draw-down absolute inset-0 origin-top bg-ink" />}
    </span>
  );
}
