import { formatDuration, integrityReport, type IntegritySummary } from "@witness/shared";

/**
 * How long the work took and what the browser noted while it was done, on a result. It says what
 * was noted plainly, and, in tasks, that nothing is taken off the points for it.
 */
export function WorkReport({
  seconds,
  integrity,
  label,
  tone = "plain",
}: {
  seconds: number;
  integrity: IntegritySummary;
  /** "task" or "test", for the words. */
  label: "task" | "test";
  tone?: "plain" | "boxed";
}) {
  const report = integrityReport(integrity);
  const dot =
    report.level === "clean" ? "bg-success" : report.level === "noted" ? "bg-muted" : "bg-signal";
  return (
    <section
      aria-label={`How the ${label} went`}
      className={`mt-3 text-[0.8125rem] text-ink/85 ${tone === "boxed" ? "rounded-lg border border-line bg-canvas p-3" : ""}`}
    >
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>
          <span className="text-muted">Time </span>
          <span className="font-medium text-ink tabular-nums">{formatDuration(seconds)}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
          <span className="font-medium text-ink">
            {report.level === "clean"
              ? "Own work"
              : report.level === "noted"
                ? "A few things noted"
                : "Several things noted"}
          </span>
        </span>
      </p>
      <p className="mt-1 text-muted">{report.message}</p>
      {report.lines.length > 0 && (
        <ul className="mt-1.5 grid gap-0.5 text-muted">
          {report.lines.map((line) => (
            <li key={line.kind} className="flex justify-between gap-3">
              <span className="min-w-0">{line.label}</span>
              <span className="shrink-0 font-mono">{line.count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
