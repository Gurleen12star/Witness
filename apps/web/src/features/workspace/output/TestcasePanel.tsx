import { useId, useState } from "react";
import { readArg, type GivenCase, type OwnCase } from "@witness/shared";

/** The visible cases to look at, and the student's own to try: each argument in its own box. */
export function TestcasePanel({
  given: calls,
  names,
  own,
  onOwn,
}: {
  given: readonly GivenCase[];
  /** The function's parameter names, when they're known. */
  names: readonly string[];
  own: OwnCase[];
  onOwn: (cases: OwnCase[]) => void;
}) {
  const [at, setAt] = useState(0);
  const ids = useId();
  const total = calls.length + own.length;
  const shown = Math.min(at, total - 1);
  const given = calls[shown];
  const mine = own[shown - calls.length];
  const args = given ? given.args.map((arg) => JSON.stringify(arg)) : (mine?.args ?? []);
  return (
    <div className="grid content-start gap-4 p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={
              i < calls.length ? `given-${String(i)}` : `own-${String(own[i - calls.length]?.id)}`
            }
            className={`inline-flex items-center rounded-lg ${i === shown ? "bg-surface-strong" : ""}`}
          >
            <button
              type="button"
              aria-pressed={i === shown}
              onClick={() => setAt(i)}
              className="min-h-9 rounded-lg px-3 text-[0.875rem] font-medium text-muted hover:text-ink aria-pressed:text-ink"
            >
              Case {i + 1}
            </button>
            {i >= calls.length && (
              <button
                type="button"
                aria-label={`Remove case ${String(i + 1)}`}
                onClick={() => {
                  onOwn(own.filter((_, j) => j !== i - calls.length));
                  setAt(Math.max(0, i - 1));
                }}
                className="mr-1 grid size-6 place-items-center rounded text-muted hover:bg-canvas hover:text-ink"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="size-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </button>
            )}
          </span>
        ))}
        {own.length < 6 && calls[0] && (
          <button
            type="button"
            aria-label="Add a case of your own"
            onClick={() => {
              const id = Math.max(0, ...own.map((entry) => entry.id)) + 1;
              onOwn([...own, { id, args }]);
              setAt(total);
            }}
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M8 3v10M3 8h10" />
            </svg>
          </button>
        )}
      </div>
      {args.map((arg, i) => {
        const bad = mine !== undefined && !readArg(arg).ok;
        const id = `${ids}-${String(i)}`;
        return (
          <div key={i} className="grid min-w-0 gap-1.5">
            <label htmlFor={id} className="font-mono text-[0.8125rem] text-muted">
              {names[i] ?? `argument ${String(i + 1)}`} =
            </label>
            <textarea
              id={id}
              value={arg}
              readOnly={!mine}
              rows={arg.length > 70 ? 3 : 1}
              spellCheck={false}
              aria-invalid={bad || undefined}
              aria-describedby={bad ? `${id}-bad` : undefined}
              onChange={(event) => {
                const value = event.currentTarget.value;
                onOwn(
                  own.map((entry) =>
                    entry === mine
                      ? { ...entry, args: entry.args.map((old, j) => (j === i ? value : old)) }
                      : entry,
                  ),
                );
              }}
              className={`w-full resize-y rounded-xl border bg-surface px-3.5 py-2.5 font-mono text-[0.875rem] text-ink read-only:border-line ${bad ? "border-signal" : "border-line-strong"}`}
            />
            {bad && (
              <p id={`${id}-bad`} className="text-[0.8125rem] text-signal-strong">
                Write a number, a list like [1, 2, 3], or a text in &quot;quotes&quot;.
              </p>
            )}
          </div>
        );
      })}
      <p className="text-[0.8125rem] text-muted">
        {mine
          ? "Run shows what your code returns for this case."
          : "This case is checked on every run. Press + to copy it and try your own values."}
      </p>
    </div>
  );
}
