import { ScrollPre } from "@/components/ui/ScrollPre";
import type { SubmitResult } from "@witness/content";
import {
  INTEGRITY_INFO,
  type CheckResult,
  type Difficulty,
  type IntegrityKind,
} from "@witness/shared";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CountUp } from "@/features/dashboard/charts";
import { fixSteps } from "./feedback";
import { diagnose } from "./insight";
import { ProgressTimeChart, TimeMeter } from "./SubmissionChart";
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
  difficulty: Difficulty;
  /** The question after this one, for the Next question button. */
  next?: { title: string; onOpen: () => void } | undefined;
  /** How far through the course or practice set, counting this question. */
  progress?: { label: string; done: number; total: number } | undefined;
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
export function SubmissionPage({
  open,
  onClose,
  source,
  taskId,
  title,
  maxPoints,
  latest,
  difficulty,
  next,
  progress,
}: Props) {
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
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium hover:border-ink hover:bg-surface"
            >
              Back to code
            </button>
            {next && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  next.onOpen();
                }}
                className="hidden h-9 items-center rounded-lg bg-ink px-3 text-[0.875rem] font-semibold text-canvas hover:opacity-90 sm:inline-flex"
              >
                Next question
              </button>
            )}
          </div>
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
                  {(next || progress) && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      {progress ? (
                        <p className="min-w-0 text-[0.8125rem] text-muted">
                          {progress.label}:{" "}
                          <span className="font-semibold text-ink">
                            {progress.done} of {progress.total}
                          </span>{" "}
                          done
                        </p>
                      ) : (
                        <span />
                      )}
                      {next && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            next.onOpen();
                          }}
                          className={`inline-flex h-10 max-w-full items-center gap-2 rounded-xl px-4 text-[0.875rem] font-semibold ${passed ? "bg-ink text-canvas hover:opacity-90" : "border border-line-strong hover:border-ink"}`}
                        >
                          <span className="truncate">
                            {passed ? "Next question" : "Skip to next"}: {next.title}
                          </span>
                          <span aria-hidden="true">›</span>
                        </button>
                      )}
                    </div>
                  )}
                </section>

                {isLatest && latest && <Review submission={latest} />}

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

                {isLatest && latest && latest.seconds > 0 && (
                  <TimeMeter seconds={latest.seconds} difficulty={difficulty} />
                )}

                <ProgressTimeChart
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
                          {!result.passed && (
                            <p className="mt-1 text-[0.8125rem] text-ink/80">
                              <span className="font-medium">{diagnose(result).title}.</span>{" "}
                              {diagnose(result).tip}
                            </p>
                          )}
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
                      <span className="sr-only">Submission {submits.length - index}: </span>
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

/**
 * Witty's review of the submission just made: on a pass, what went well and how clean the
 * attempt was; otherwise the fixes in the order that unblocks the most. Words only, no code.
 */
function Review({ submission }: { submission: SubmitResult }) {
  const flags = (Object.entries(submission.integrity) as [IntegrityKind, number][]).filter(
    ([, count]) => count > 0,
  );
  const steps = fixSteps(submission);
  const failedVisible = submission.results.filter((result) => !result.passed && !result.hidden);
  const hintCost = submission.score.parts.find((part) => /hint/i.test(part.label));
  return (
    <section
      aria-labelledby="witty-review"
      className="mt-5 rounded-2xl border border-line bg-surface/60 p-4 sm:p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-[0.8125rem] font-bold text-canvas"
        >
          W
        </span>
        <div className="min-w-0">
          <h3 id="witty-review" className="text-[0.9375rem] font-semibold">
            Witty's review
          </h3>
          <p className="text-[0.75rem] text-muted">
            {submission.passed ? "What went well, and what to keep" : "What to fix, in order"}
          </p>
        </div>
      </div>
      {submission.passed ? (
        <ul className="mt-3 grid gap-1.5 text-[0.875rem]">
          <li>
            {submission.results.some((result) => result.hidden)
              ? "Every test passed, the hidden edge cases included."
              : "Every test passed."}
          </li>
          <li>
            {hintCost && hintCost.points < 0
              ? `You used hints, which cost ${-hintCost.points} points. Next time, try the stuck-steps first.`
              : "No hints used, so you kept every point for the code."}
          </li>
          <li>
            {flags.length === 0
              ? "A clean attempt: nothing was pasted and you stayed on the page."
              : `Noted while you worked: ${flags.map(([kind, count]) => `${INTEGRITY_INFO[kind].label.toLowerCase()} (${count})`).join(", ")}.`}
          </li>
        </ul>
      ) : (
        <ol className="mt-3 grid list-decimal gap-1.5 pl-5 text-[0.875rem] marker:font-semibold marker:text-signal">
          {steps.map((step) => (
            <li key={step} className="break-words">
              {step}
            </li>
          ))}
        </ol>
      )}
      {!submission.passed && failedVisible[0] && (
        <p className="mt-3 text-[0.8125rem] text-muted">
          Most likely: {diagnose(failedVisible[0]).title.toLowerCase()}.
        </p>
      )}
    </section>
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
          <ScrollPre
            label={`The code of ${current}`}
            className="max-h-[28rem] overflow-auto p-3 font-mono text-[0.8125rem] leading-relaxed"
          >
            {run.files[current] ? (
              <code>{run.files[current]}</code>
            ) : (
              <span className="text-muted">This file was empty.</span>
            )}
          </ScrollPre>
        </div>
      )}
    </section>
  );
}
