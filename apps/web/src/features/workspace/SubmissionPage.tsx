import type { SubmitResult } from "@witness/content";
import type { CheckResult } from "@witness/shared";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CountUp } from "@/features/dashboard/charts";
import type { LearnSource, RunSummary, SavedRun } from "./source";

type Props = {
  open: boolean;
  onClose: () => void;
  source: LearnSource;
  taskId: string;
  title: string;
  /** Points a full solve is worth, for the chart's scale. */
  maxPoints: number;
  /** The submission just made, if the page opened because of one. */
  latest: SubmitResult | null;
};

const TIME = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

function ago(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return TIME.format(new Date(iso));
}

function duration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60
    ? `${minutes}m ${seconds % 60}s`
    : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

const tally = (results: CheckResult[]) => ({
  passed: results.filter((result) => result.passed).length,
  total: results.length,
});

/**
 * Every submission of one question, the way a judge shows it: the verdict of the latest, its
 * numbers, a chart of points across attempts, and each past submission with its code and tests.
 */
export function SubmissionPage({ open, onClose, source, taskId, title, maxPoints, latest }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Each answer is kept with the request it belongs to, so a stale one is never shown.
  const request = `${taskId}:${latest?.runId ?? ""}:${open ? "open" : "shut"}`;
  const [loaded, setLoaded] = useState<{
    request: string;
    runs: RunSummary[] | null;
    failed: boolean;
  } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [opened, setOpened] = useState<SavedRun | null>(null);
  const current = loaded?.request === request ? loaded : null;
  const history = current?.runs ?? null;
  const failed = current?.failed ?? false;
  const selected =
    picked && history?.some((entry) => entry.id === picked)
      ? picked
      : (latest?.runId ?? history?.[0]?.id ?? null);
  const setSelected = setPicked;
  const run = opened && opened.id === selected ? opened : null;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  // The list is read afresh each time the page opens, so the new submission is in it.
  useEffect(() => {
    if (!open) return;
    let live = true;
    source.runs(taskId).then(
      (runs) => {
        if (!live) return;
        const submits = runs
          .filter((entry) => entry.kind === "submit")
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        setLoaded({ request, runs: submits, failed: false });
      },
      () => live && setLoaded({ request, runs: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [open, source, taskId, request]);

  useEffect(() => {
    if (!open || !selected) return;
    let live = true;
    source.run(selected).then(
      (found) => live && setOpened(found),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [open, selected, source]);

  const submits = history ?? [];
  const chosen = submits.find((entry) => entry.id === selected) ?? null;
  const attempt = chosen ? submits.length - submits.indexOf(chosen) : submits.length;
  const isLatest = Boolean(latest && chosen && latest.runId === chosen.id);
  const results = isLatest && latest ? latest.results : (run?.results ?? []);
  const passed = chosen?.passed ?? latest?.passed ?? false;
  const points = chosen?.points ?? latest?.score.points ?? 0;
  const all = tally(results);
  const hidden = tally(results.filter((result) => result.hidden));
  const best = Math.max(0, ...submits.map((entry) => entry.points ?? 0));
  const accepted = submits.filter((entry) => entry.passed).length;

  return (
    // The backdrop closes it, like the other drawers; Escape does the same for the keyboard.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-labelledby="submission-page-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      className="submission-page m-auto h-[min(100dvh,56rem)] max-h-none w-[min(100vw,72rem)] max-w-none overflow-hidden rounded-none border-line bg-canvas p-0 text-ink backdrop:bg-black/50 sm:h-[min(94dvh,56rem)] sm:w-[min(96vw,72rem)] sm:rounded-2xl sm:border"
    >
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-[0.75rem] font-medium text-muted">Submissions</p>
            <h2 id="submission-page-title" className="truncate text-[1.0625rem] font-semibold">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium hover:border-ink hover:bg-surface"
          >
            Back to code
          </button>
        </header>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_20rem] lg:overflow-hidden">
          <div className="min-w-0 p-4 sm:p-6 lg:overflow-y-auto">
            {failed ? (
              <p role="alert" className="text-[0.9375rem]">
                Your submissions couldn't be loaded. Check your connection and open this again.
              </p>
            ) : history === null ? (
              <p className="text-[0.9375rem] text-muted" role="status">
                Loading your submissions…
              </p>
            ) : !chosen && !latest ? (
              <p className="text-[0.9375rem] text-muted">
                No submissions yet. Submit your answer to have it graded with the hidden tests.
              </p>
            ) : (
              <>
                <section
                  key={chosen?.id ?? "latest"}
                  aria-label="Verdict"
                  className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 ${passed ? "border-success/40" : "fx-shake border-signal/40"}`}
                  style={{
                    background: passed
                      ? "radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--success) 22%, transparent), transparent 60%), var(--canvas)"
                      : "radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--signal) 20%, transparent), transparent 60%), var(--canvas)",
                  }}
                >
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    <span
                      aria-hidden="true"
                      className="relative grid size-16 shrink-0 place-items-center"
                    >
                      {passed &&
                        Array.from({ length: 14 }, (_, index) => (
                          <span
                            key={index}
                            className="fx-spark"
                            style={
                              {
                                "--a": `${index * (360 / 14)}deg`,
                                "--d": `${44 + (index % 3) * 12}px`,
                                "--i": index,
                                background: index % 2 ? "#f59e0b" : "var(--success)",
                              } as CSSProperties
                            }
                          />
                        ))}
                      <span
                        className={`fx-pop grid size-16 place-items-center rounded-full text-[1.75rem] font-bold text-white shadow-lg ${passed ? "fx-pulse" : ""}`}
                        style={{
                          background: passed
                            ? "linear-gradient(135deg, var(--success), #16a34a)"
                            : "linear-gradient(135deg, var(--signal), #f59e0b)",
                        }}
                      >
                        {passed ? "✓" : "✕"}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[1.875rem] leading-tight font-bold tracking-[-0.02em] sm:text-[2.25rem] ${passed ? "text-success" : "text-signal"}`}
                      >
                        {(passed ? "Accepted" : "Wrong answer").split(" ").map((word, index) => (
                          <span
                            key={word}
                            className="fx-word mr-[0.25em]"
                            style={{ "--i": index + 2 } as CSSProperties}
                          >
                            {word}
                          </span>
                        ))}
                      </p>
                      <p className="text-[0.875rem] text-muted">
                        {isLatest ? "Submitted just now" : `Attempt ${attempt}`}
                        {chosen && ` · ${TIME.format(new Date(chosen.createdAt))}`}
                      </p>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="font-mono text-[1.75rem] leading-none font-semibold">
                        <CountUp value={all.passed} />
                        <span className="text-muted">/{all.total}</span>
                      </p>
                      <p className="mt-1 text-[0.8125rem] text-muted">tests passed</p>
                    </div>
                  </div>
                  <div
                    className="mt-4 h-2 overflow-hidden rounded-full bg-surface-strong"
                    aria-hidden="true"
                  >
                    <div
                      className="fx-grow-x h-full rounded-full"
                      style={{
                        width: `${all.total ? (all.passed / all.total) * 100 : 0}%`,
                        background: passed
                          ? "linear-gradient(90deg, var(--success), #4ade80)"
                          : "linear-gradient(90deg, var(--signal), #f59e0b)",
                      }}
                    />
                  </div>
                </section>

                <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat term="Points" value={`${points}`} detail={`of ${maxPoints}`} />
                  <Stat
                    term="Hidden tests"
                    value={hidden.total ? `${hidden.passed}/${hidden.total}` : "None"}
                    detail={hidden.total ? "passed" : "graded here"}
                  />
                  <Stat
                    term="Time spent"
                    value={isLatest && latest ? duration(latest.seconds) : "—"}
                    detail={isLatest ? "on this question" : "shown for the latest"}
                  />
                  <Stat
                    term="Attempts"
                    value={`${submits.length}`}
                    detail={`${accepted} accepted · best ${best}`}
                  />
                </dl>

                <PointsChart
                  submits={submits}
                  maxPoints={maxPoints}
                  selected={selected}
                  onSelect={setSelected}
                />

                {isLatest && latest && latest.passed && latest.score.parts.length > 0 && (
                  <section aria-labelledby="score-parts" className="mt-6">
                    <h3 id="score-parts" className="text-[0.9375rem] font-semibold">
                      Where the points came from
                    </h3>
                    <ul className="mt-2 grid gap-1 text-[0.875rem]">
                      {latest.score.parts.map((part) => (
                        <li key={part.label} className="flex justify-between gap-3">
                          <span className="min-w-0 text-ink/85">{part.label}</span>
                          <span
                            className={`shrink-0 font-mono ${part.points < 0 ? "text-signal" : ""}`}
                          >
                            {part.points > 0 ? `+${part.points}` : part.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section aria-labelledby="test-list" className="mt-6">
                  <h3 id="test-list" className="text-[0.9375rem] font-semibold">
                    Tests
                  </h3>
                  {results.length === 0 ? (
                    <p className="mt-2 text-[0.875rem] text-muted">Loading the tests…</p>
                  ) : (
                    <ul className="mt-2 grid gap-1.5">
                      {results.map((result, index) => (
                        <li
                          key={`${result.label}-${index}`}
                          className="fx-pop min-w-0 rounded-lg border border-line px-3 py-2 text-[0.875rem]"
                          style={{ "--i": Math.min(index, 12) } as CSSProperties}
                        >
                          <p className="flex items-start gap-2">
                            <span
                              className={`shrink-0 font-semibold ${result.passed ? "text-success" : "text-signal"}`}
                            >
                              {result.passed ? "Passed" : "Failed"}
                            </span>
                            <span className="min-w-0 break-words">
                              {result.hidden ? `Hidden test ${index + 1}` : result.label}
                            </span>
                          </p>
                          {!result.passed && !result.hidden && (result.expected || result.got) && (
                            <dl className="mt-1.5 grid gap-1 font-mono text-[0.75rem]">
                              {result.expected !== undefined && (
                                <div className="flex min-w-0 gap-2">
                                  <dt className="shrink-0 text-muted">Expected</dt>
                                  <dd className="min-w-0 break-all">{result.expected}</dd>
                                </div>
                              )}
                              {result.got !== undefined && (
                                <div className="flex min-w-0 gap-2">
                                  <dt className="shrink-0 text-muted">Got</dt>
                                  <dd className="min-w-0 break-all">{result.got}</dd>
                                </div>
                              )}
                            </dl>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <CodeView run={run} />
              </>
            )}
          </div>

          <aside
            aria-labelledby="past-submissions"
            className="min-w-0 border-t border-line p-4 sm:p-6 lg:overflow-y-auto lg:border-t-0 lg:border-l"
          >
            <h3 id="past-submissions" className="text-[0.9375rem] font-semibold">
              Past submissions
            </h3>
            {submits.length === 0 ? (
              <p className="mt-2 text-[0.875rem] text-muted">None yet.</p>
            ) : (
              <ol className="mt-3 grid gap-1.5">
                {submits.map((entry, index) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      aria-current={entry.id === selected ? "true" : undefined}
                      onClick={() => setSelected(entry.id)}
                      className="flex w-full min-w-0 items-center gap-3 rounded-lg border border-line px-3 py-2 text-left transition-colors hover:border-ink aria-[current]:border-ink aria-[current]:bg-surface"
                    >
                      <span className="w-7 shrink-0 font-mono text-[0.75rem] text-muted">
                        #{submits.length - index}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[0.875rem] font-semibold ${entry.passed ? "text-success" : "text-signal"}`}
                        >
                          {entry.passed ? "Accepted" : "Wrong answer"}
                        </span>
                        <span className="block truncate text-[0.75rem] text-muted">
                          {ago(entry.createdAt)}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[0.8125rem]">
                        {entry.points ?? 0} pts
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </div>
      </div>
    </dialog>
  );
}

function Stat({ term, value, detail }: { term: string; value: string; detail: string }) {
  return (
    <div className="fx-pop fx-card min-w-0 rounded-xl border border-line bg-surface px-3 py-2.5">
      <dt className="text-[0.75rem] text-muted">{term}</dt>
      <dd className="mt-0.5 truncate font-mono text-[1.375rem] font-semibold">
        {/^\d+$/.test(value) ? <CountUp value={Number(value)} /> : value}
      </dd>
      <dd className="truncate text-[0.75rem] text-muted">{detail}</dd>
    </div>
  );
}

/**
 * Points per submission, oldest on the left. One series, so no legend: accepted and wrong
 * answers carry a ✓ or ✕ under the bar as well as their colour, and the list beside it is the
 * table view. Hover or focus a bar for its numbers; click to open it.
 */
function PointsChart({
  submits,
  maxPoints,
  selected,
  onSelect,
}: {
  submits: RunSummary[];
  maxPoints: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const bars = useMemo(() => [...submits].reverse().slice(-20), [submits]);
  if (bars.length === 0) return null;
  const height = 140;
  const scale = Math.max(1, maxPoints);
  const shown = bars.find((bar) => bar.id === (hover ?? selected));
  return (
    <section aria-labelledby="points-chart" className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="points-chart" className="text-[0.9375rem] font-semibold">
          Points per submission
        </h3>
        <p className="text-[0.75rem] text-muted" aria-live="polite">
          {shown
            ? `#${bars.indexOf(shown) + 1 + (submits.length - bars.length)}: ${shown.points ?? 0} of ${maxPoints} points, ${shown.passed ? "accepted" : "wrong answer"}`
            : "Hover a bar for its points"}
        </p>
      </div>
      <div className="mt-3 flex min-w-0 gap-2">
        <div
          aria-hidden="true"
          className="flex shrink-0 flex-col justify-between pb-6 text-right font-mono text-[0.6875rem] text-muted"
          style={{ height: height + 24 }}
        >
          <span>{maxPoints}</span>
          <span>{Math.round(maxPoints / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0"
            style={{ height }}
          >
            <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" />
            <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
            <div className="absolute inset-x-0 bottom-0 border-t border-line-strong" />
          </div>
          <ol className="relative flex items-end gap-[2px]" style={{ height: height + 24 }}>
            {bars.map((bar, index) => {
              const value = Math.max(0, Math.min(scale, bar.points ?? 0));
              const tall = Math.max(4, (value / scale) * height);
              const active = bar.id === selected;
              return (
                <li
                  key={bar.id}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(bar.id)}
                    onMouseEnter={() => setHover(bar.id)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(bar.id)}
                    onBlur={() => setHover(null)}
                    aria-label={`Submission ${index + 1 + (submits.length - bars.length)}: ${bar.points ?? 0} points, ${bar.passed ? "accepted" : "wrong answer"}`}
                    aria-pressed={active}
                    className="flex h-[calc(100%-1.5rem)] w-full max-w-10 items-end justify-center"
                  >
                    <span
                      className={`fx-grow-y block w-full rounded-t ${bar.passed ? "bg-success" : "bg-signal"} ${active ? "opacity-100 ring-2 ring-ink ring-offset-2 ring-offset-canvas" : "opacity-80 hover:opacity-100"}`}
                      style={{ height: tall, "--i": index } as CSSProperties}
                    />
                  </button>
                  <span
                    aria-hidden="true"
                    className={`mt-1 h-5 text-[0.75rem] leading-5 font-semibold ${bar.passed ? "text-success" : "text-signal"}`}
                  >
                    {bar.passed ? "✓" : "✕"}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** The files of one submission, read-only, one tab per file. */
function CodeView({ run }: { run: SavedRun | null }) {
  const paths = run ? Object.keys(run.files) : [];
  const [path, setPath] = useState<string | null>(null);
  const current = path && run && path in run.files ? path : (paths[0] ?? null);
  return (
    <section aria-labelledby="submitted-code" className="mt-6">
      <h3 id="submitted-code" className="text-[0.9375rem] font-semibold">
        Submitted code
      </h3>
      {!run || !current ? (
        <p className="mt-2 text-[0.875rem] text-muted">Loading the code…</p>
      ) : (
        <div className="mt-2 min-w-0 overflow-hidden rounded-xl border border-line">
          {paths.length > 1 && (
            <div
              role="tablist"
              aria-label="Files"
              className="flex gap-1 overflow-x-auto border-b border-line bg-surface p-1"
            >
              {paths.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={name === current}
                  onClick={() => setPath(name)}
                  className="shrink-0 rounded-md px-2.5 py-1 font-mono text-[0.75rem] aria-selected:bg-canvas aria-selected:font-semibold"
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {paths.length === 1 && (
            <p className="border-b border-line bg-surface px-3 py-1.5 font-mono text-[0.75rem]">
              {current}
            </p>
          )}
          <pre className="max-h-[28rem] overflow-auto p-3 font-mono text-[0.8125rem] leading-relaxed">
            {run.files[current] ? (
              <code>{run.files[current]}</code>
            ) : (
              <span className="text-muted">This file was empty.</span>
            )}
          </pre>
        </div>
      )}
    </section>
  );
}
