import type { Check } from "@witness/shared";
import { useEffect, useId, useMemo, useState } from "react";
import { changedAt, findDifference, firstFailure, pageAt, printedBy } from "../run/replay";
import type { RunResult } from "../run/runner";
import type { RunSummary } from "../source";

type Props = {
  result: RunResult;
  step: number;
  onStep: (step: number) => void;
  checks: readonly Check[];
  /** The page's stylesheet, so snapshots look as they did. */
  css: string;
  history: RunSummary[];
  onOpenRun: (id: string) => void;
  /** Set while an earlier run is shown instead of the student's current code. */
  viewing: { label: string; onBack: () => void } | null;
};

const SPEEDS = [1, 2, 4] as const;

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });

/**
 * A run, step by step: the line it was on (lit in the editor and the flowchart), its variables,
 * what it had printed, and the page as it was. Play it, step through it, or jump to where it went
 * wrong.
 */
export function ReplayPanel({
  result,
  step,
  onStep,
  checks,
  css,
  history,
  onOpenRun,
  viewing,
}: Props) {
  const slider = useId();
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const total = result.steps.length;
  const current = result.steps[step];
  const difference = useMemo(() => findDifference(result, checks), [result, checks]);
  const failure = useMemo(() => firstFailure(result.results), [result.results]);
  const changed = changedAt(result.steps, step);
  const printed = printedBy(result, step);
  const page = pageAt(result.steps, step);
  const hasPage = result.files["index.html"] !== undefined;

  // Playing stops by itself at the last step.
  const atEnd = step >= total - 1;
  if (playing && atEnd) setPlaying(false);
  useEffect(() => {
    if (!playing || atEnd) return;
    const timer = setTimeout(() => onStep(step + 1), 700 / speed);
    return () => clearTimeout(timer);
  }, [playing, atEnd, step, speed, onStep]);

  const button =
    "inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink hover:border-ink disabled:opacity-40";

  return (
    <div className="grid gap-3 p-3 text-[0.875rem]">
      {viewing && (
        <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-signal/40 bg-signal-soft px-3 py-2 text-ink">
          <span>
            Replaying your run from {viewing.label}. The editor shows that run's code, read-only.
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

      {total === 0 ? (
        <p className="text-muted">
          {result.problems.length
            ? "This run stopped before it started: fix the syntax error in the console, then run again."
            : "This run had no script to step through. Replay shows scripts line by line; the page itself is in Preview."}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              className={button}
              onClick={() => onStep(0)}
              disabled={step === 0}
              aria-label="First step"
            >
              <Icon d="M4 3v10M13 3 6 8l7 5z" />
            </button>
            <button
              type="button"
              className={button}
              onClick={() => onStep(step - 1)}
              disabled={step === 0}
              aria-label="Previous step"
            >
              <Icon d="M11 3 5 8l6 5z" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (step >= total - 1) onStep(0);
                setPlaying((value) => !value);
              }}
              aria-pressed={playing}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-ink px-3 text-[0.8125rem] font-semibold text-canvas"
            >
              {playing ? <Icon d="M5 3h2v10H5zM9 3h2v10H9z" /> : <Icon d="M5 3v10l8-5z" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => onStep(step + 1)}
              disabled={step >= total - 1}
              aria-label="Next step"
            >
              <Icon d="m5 3 6 5-6 5z" />
            </button>
            <button
              type="button"
              className={button}
              onClick={() => onStep(total - 1)}
              disabled={step >= total - 1}
              aria-label="Last step"
            >
              <Icon d="M12 3v10M3 3l7 5-7 5z" />
            </button>
            <button
              type="button"
              onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1)}
              aria-label={`Speed: ${speed} times`}
              className="h-8 shrink-0 rounded-md border border-line px-2 font-mono text-[0.75rem] text-ink hover:border-ink"
            >
              {speed}×
            </button>
            {difference && (
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onStep(difference.step);
                }}
                className="ml-auto h-8 shrink-0 rounded-md border border-signal px-3 text-[0.8125rem] font-medium text-signal hover:bg-signal-soft"
              >
                Jump to the difference
              </button>
            )}
          </div>
          <div className="grid gap-1">
            <label
              htmlFor={slider}
              className="flex flex-wrap justify-between gap-2 text-[0.8125rem] text-muted"
            >
              <span>
                Step <span className="font-mono text-ink">{step + 1}</span> of {total}
                {result.steps.length >= 10_000 ? " (the first 10,000 are kept)" : ""}
              </span>
              {current && (
                <span className="font-mono">
                  {current.f}, line {current.l}
                </span>
              )}
            </label>
            <input
              id={slider}
              type="range"
              min={0}
              max={Math.max(0, total - 1)}
              value={step}
              onChange={(event) => {
                setPlaying(false);
                onStep(Number(event.target.value));
              }}
              className="w-full accent-[var(--signal)]"
            />
          </div>
          {(difference ?? failure) && (
            <p
              className="rounded-lg bg-signal-soft px-3 py-2 break-words text-ink"
              aria-live="polite"
            >
              <span className="font-semibold">The difference: </span>
              {difference?.why ?? failure}
            </p>
          )}

          <div className="grid gap-3 @xl:grid-cols-2">
            <section aria-label="Variables" className="min-w-0 rounded-lg border border-line">
              <h3 className="border-b border-line bg-surface px-3 py-1.5 text-[0.75rem] font-semibold text-muted">
                Variables
              </h3>
              {current && Object.keys(current.v).length > 0 ? (
                <table className="w-full font-mono text-[0.8125rem]">
                  <tbody>
                    {Object.entries(current.v).map(([name, value]) => (
                      <tr key={name} className={changed.has(name) ? "bg-signal-soft" : ""}>
                        <th
                          scope="row"
                          className="w-1/3 px-3 py-1 text-left font-medium break-all text-code-type"
                        >
                          {name}
                        </th>
                        <td className="px-3 py-1 break-all whitespace-pre-wrap text-ink">
                          {value}
                          {changed.has(name) && <span className="sr-only"> (just changed)</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="px-3 py-2 text-muted">No variables yet.</p>
              )}
            </section>
            <section aria-label="Printed so far" className="min-w-0 rounded-lg border border-line">
              <h3 className="border-b border-line bg-surface px-3 py-1.5 text-[0.75rem] font-semibold text-muted">
                Printed so far
              </h3>
              {printed.length ? (
                <ol className="max-h-40 overflow-auto font-mono text-[0.8125rem]">
                  {printed.map((line, index) => (
                    <li
                      key={index}
                      className={`border-b border-line/60 px-3 py-1 break-words whitespace-pre-wrap ${index === printed.length - 1 && result.steps[step + 1]?.o !== current?.o ? "bg-signal-soft" : ""}`}
                    >
                      {line.text}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="px-3 py-2 text-muted">Nothing printed yet.</p>
              )}
            </section>
            {hasPage && page !== null && (
              <section
                aria-label="The page at this step"
                className="min-w-0 rounded-lg border border-line @xl:col-span-2"
              >
                <h3 className="border-b border-line bg-surface px-3 py-1.5 text-[0.75rem] font-semibold text-muted">
                  The page at this step
                </h3>
                {/* No scripts: a picture of the page as it was, never run again. */}
                <iframe
                  sandbox=""
                  title="The page at this step"
                  srcDoc={`<style>body{font-family:serif;margin:8px}${css.replace(/<\/style/gi, "")}</style>${page}`}
                  className="h-40 w-full bg-white"
                />
              </section>
            )}
          </div>
        </>
      )}

      {history.length > 0 && (
        <details className="rounded-lg border border-line">
          <summary className="cursor-pointer px-3 py-2 font-medium text-ink">
            Replay an earlier run ({history.length})
          </summary>
          <ul className="grid gap-0.5 p-1.5">
            {history.slice(0, 30).map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onOpenRun(entry.id)}
                  className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-surface"
                >
                  <span
                    className={`size-2 shrink-0 rounded-full ${entry.passed === null ? "bg-line-strong" : entry.passed ? "bg-success" : "bg-signal"}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    {entry.kind === "submit" ? "Submitted" : "Ran"} at {time(entry.createdAt)}
                  </span>
                  <span className="shrink-0 text-[0.75rem] text-muted">
                    {entry.passed === null ? "" : entry.passed ? "passed" : "failed"}
                    {entry.points !== null ? ` · ${entry.points} pts` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}
