import { useId } from "react";
import type { Run } from "./scenario";

type Props = { run: Run; moment: number; onChange: (moment: number) => void; disabled: boolean };

/**
 * Time travel through the recording: drag or step to any moment of the run and see every value
 * at that point.
 */
export function Timeline({ run, moment, onChange, disabled }: Props) {
  const id = useId();
  const last = run.moments.length - 1;
  const at = run.moments[moment];
  return (
    <div className="rounded-xl border border-line bg-canvas p-4">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[0.875rem] font-medium text-ink">
          Time travel through the run
        </label>
        <span className="text-[0.75rem] text-muted tabular-nums">
          Moment {moment + 1} of {run.moments.length}
          {at ? `, line ${at.line}` : ""}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, moment - 1))}
          disabled={disabled || moment === 0}
          aria-label="Previous moment"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-line-strong text-ink hover:border-ink disabled:opacity-40"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        <input
          id={id}
          type="range"
          min={0}
          max={last}
          step={1}
          value={moment}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-2 w-full cursor-pointer accent-[var(--signal)] disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(last, moment + 1))}
          disabled={disabled || moment === last}
          aria-label="Next moment"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-line-strong text-ink hover:border-ink disabled:opacity-40"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </div>
      <dl className="mt-3 grid grid-cols-[minmax(0,auto)_1fr] gap-x-4 gap-y-1 font-mono text-[0.8125rem]">
        {(at?.values ?? []).map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="truncate text-muted">{name}</dt>
            <dd
              className={
                value === "False"
                  ? "text-signal"
                  : value === "True"
                    ? "text-success"
                    : "text-code-number"
              }
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
