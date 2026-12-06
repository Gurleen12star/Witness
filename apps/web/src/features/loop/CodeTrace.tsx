import { CodeText } from "@/features/demo/CodeText";
import type { CodeLine } from "./scenario";

type Props = {
  fileName: string;
  lines: readonly CodeLine[];
  /** Lines that have run so far. */
  ran: ReadonlySet<number>;
  /** Lines the finished run never reached. */
  skipped: readonly number[];
  /** The line running at the current moment. */
  current: number | null;
  /** A line an answer is pointing at. */
  cited: number | null;
  understood: readonly number[];
  fixedLine: number | null;
};

/** The program with what the recording knows about each line, shown beside it. */
export function CodeTrace({
  fileName,
  lines,
  ran,
  skipped,
  current,
  cited,
  understood,
  fixedLine,
}: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <span className="font-mono text-[0.8125rem] text-ink">{fileName}</span>
        <span className="flex items-center gap-3 text-[0.6875rem] text-muted">
          <span className="flex items-center gap-1">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-ink" /> ran
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" /> never ran
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden="true" className="text-success">
              ✓
            </span>{" "}
            understood
          </span>
        </span>
      </div>
      <div
        // Focusable so keyboard users can scroll long lines on narrow screens.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="group"
        aria-label={`${fileName} source with run markers`}
        className="overflow-x-auto py-2 font-mono text-[0.8rem] leading-[1.75rem] sm:text-[0.84rem]"
      >
        {lines.map((line) => {
          const isCurrent = current === line.number;
          const isCited = cited === line.number;
          const isSkipped = skipped.includes(line.number);
          const isUnderstood = understood.includes(line.number);
          return (
            <div
              key={line.number}
              data-line={line.number}
              className={`flex min-w-max items-center pr-4 transition-colors duration-200 ${
                isCited
                  ? "bg-signal/15 shadow-[inset_3px_0_0_var(--signal)]"
                  : isCurrent
                    ? "bg-ink/[0.07] shadow-[inset_3px_0_0_var(--ink)]"
                    : ""
              }`}
            >
              <span className="flex w-14 shrink-0 items-center justify-end gap-1.5 pr-3 text-muted select-none">
                {isUnderstood ? (
                  <span aria-label="understood" className="font-sans text-success">
                    ✓
                  </span>
                ) : isSkipped ? (
                  <span aria-label="never ran" className="size-1.5 rounded-full bg-signal" />
                ) : ran.has(line.number) ? (
                  <span aria-label="ran" className="size-1.5 rounded-full bg-ink" />
                ) : null}
                {line.number}
              </span>
              <span className={`whitespace-pre ${isSkipped ? "opacity-60" : ""}`}>
                <CodeText code={line.code} language="Python" />
              </span>
              {isSkipped && (
                <span className="ml-3 rounded bg-signal-soft px-1.5 font-sans text-[0.6875rem] text-signal">
                  never ran
                </span>
              )}
              {fixedLine === line.number && (
                <span className="animate-chip-in ml-3 rounded bg-success/15 px-1.5 font-sans text-[0.6875rem] font-medium text-success">
                  your fix
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
