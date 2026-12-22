import type { PublicTask, SubmitResult } from "@witness/content";
import { flowchartProblems, HINT_COSTS, type Flowchart } from "@witness/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RichText } from "./blocks/RichText";
import { WorkReport } from "./WorkReport";
import { fixSteps } from "./feedback";

type Props = {
  task: PublicTask;
  flowchart: Flowchart | null;
  busy: "hint" | "submit" | null;
  onHint: () => void;
  onSubmit: () => void;
  /** Opens the submissions page: the verdicts, chart and code of every past submission. */
  onSubmissions: () => void;
  /**
   * A repo round's top bar: Run checks sits between Hint and Submit, and the submissions live
   * in the brief's own tab instead of a button here.
   */
  onRunChecks?: (() => void) | undefined;
  running?: boolean;
  /** A timed test: no hints. */
  noHints?: boolean;
};

/** Hint and Submit, beside Run. Each asks first, because each has a cost or is final. */
export function TaskControls({
  task,
  flowchart,
  busy,
  onHint,
  onSubmit,
  onSubmissions,
  onRunChecks,
  running = false,
  noHints = false,
}: Props) {
  const bar = onRunChecks !== undefined;
  const [asking, setAsking] = useState<"hint" | "submit" | null>(null);
  const nextCost = HINT_COSTS[task.hintsTaken.length] ?? 0;
  const problems = task.flowchartRequired
    ? flowchart && flowchart.nodes.length > 0
      ? flowchartProblems(flowchart).length
      : -1
    : 0;
  const flowPoints = Math.round(task.points * 0.2);

  return (
    <>
      <button
        type="button"
        onClick={() => setAsking("hint")}
        disabled={noHints || task.hintsLeft === 0 || busy !== null}
        title={noHints ? "Hint: none in a test" : bar ? `Hint (${task.hintsLeft} left)` : undefined}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-md text-[0.8125rem] font-medium text-ink disabled:opacity-45 ${bar ? "h-9 px-2.5 hover:bg-surface" : "h-8 border border-line-strong bg-canvas px-2.5 hover:border-ink"}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d="M6 13h4M6.5 15h3M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.7.6 1.2V11h4v-.1c0-.5.2-.9.6-1.2A4.5 4.5 0 0 0 8 1.5Z" />
        </svg>
        <span className={bar ? "hidden 2xl:inline" : undefined}>
          {busy === "hint"
            ? "Getting a hint…"
            : task.hintsLeft === 0
              ? "No hints left"
              : `Hint (${task.hintsLeft} left)`}
        </span>
        {bar && (
          <span className="hidden sm:inline 2xl:hidden">
            Hint<span className="sr-only"> ({task.hintsLeft} left)</span>
          </span>
        )}
      </button>
      {bar && (
        <button
          type="button"
          onClick={onRunChecks}
          disabled={running || busy !== null}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-semibold text-ink transition-colors hover:border-ink disabled:opacity-50"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            <path d="M4.5 3v10l8-5z" />
          </svg>
          {running ? "Running…" : "Run checks"}
        </button>
      )}
      <button
        type="button"
        onClick={() => setAsking("submit")}
        disabled={busy !== null}
        className={`inline-flex shrink-0 items-center gap-1.5 bg-signal text-[0.8125rem] font-semibold text-on-signal shadow-sm transition hover:opacity-90 active:translate-y-px disabled:opacity-45 ${bar ? "h-9 rounded-lg px-4" : "order-[99] h-8 rounded-md px-3.5"}`}
      >
        {!bar && (
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 12.5V3.5M4.5 7 8 3.5 11.5 7" />
          </svg>
        )}
        {busy === "submit" ? "Grading…" : "Submit"}
      </button>
      {!bar && (
        <button
          type="button"
          onClick={onSubmissions}
          aria-label="Submissions"
          title="Submissions"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-2.5 text-[0.8125rem] font-medium hover:border-ink hover:bg-surface"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M2.5 13.5h11M4.5 11V8M8 11V4M11.5 11V6.5" />
          </svg>
          <span className="hidden 2xl:inline">Submissions</span>
        </button>
      )}
      <Confirm
        open={asking === "hint"}
        title="Take a hint?"
        confirm="Take the hint"
        onConfirm={() => {
          setAsking(null);
          onHint();
        }}
        onCancel={() => setAsking(null)}
      >
        This hint costs <strong>{Math.round(nextCost * 100)}%</strong> of this task's {task.points}{" "}
        points, taken off when you solve it. Try Run first: the tests often say what's missing.
      </Confirm>
      <Confirm
        open={asking === "submit"}
        title="Submit for grading?"
        confirm="Submit"
        onConfirm={() => {
          setAsking(null);
          onSubmit();
        }}
        onCancel={() => setAsking(null)}
      >
        Your code is checked against the tests you can see and hidden ones.
        {problems !== 0 && (
          <span className="mt-2 block rounded-md bg-signal-soft px-2.5 py-1.5 text-ink">
            {problems === -1
              ? `There's no flowchart yet: submitting now gives none of its ${flowPoints} points.`
              : `Your flowchart has ${problems} ${problems === 1 ? "thing" : "things"} to fix: submitting now gives none of its ${flowPoints} points.`}
          </span>
        )}
      </Confirm>
    </>
  );
}

function Confirm({
  open,
  title,
  confirm,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  confirm: string;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      onClose={onCancel}
      aria-label={title}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-line bg-canvas p-5 text-ink backdrop:bg-black/40"
    >
      <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
      <p className="mt-2 text-[0.9375rem] text-ink/85">{children}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium hover:border-ink"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-10 rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas hover:bg-ink/85"
        >
          {confirm}
        </button>
      </div>
    </dialog>
  );
}

/** The hints taken so far, in the task panel. */
export function HintList({ hints }: { hints: string[] }) {
  if (hints.length === 0) return null;
  return (
    <section aria-labelledby="hints-title" className="mt-5">
      <h2 id="hints-title" className="text-[0.875rem] font-semibold text-ink">
        Hints you took
      </h2>
      <ol className="mt-2 grid gap-2">
        {hints.map((hint, index) => (
          <li
            key={hint}
            className="flex gap-2.5 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-ink/90"
          >
            <span className="font-mono text-[0.75rem] text-signal">{index + 1}</span>
            <span className="min-w-0 break-words">
              <RichText text={hint} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** How a submission went: passed or not, and where each point came from or went. */
export function SubmissionCard({
  submission,
  preview,
  onOpen,
}: {
  submission: SubmitResult;
  preview: boolean;
  onOpen: () => void;
}) {
  const hidden = submission.results.filter((result) => result.hidden);
  const visible = submission.results.filter((result) => !result.hidden);
  const passedVisible = visible.filter((result) => result.passed).length;
  const passedHidden = hidden.filter((result) => result.passed).length;
  return (
    <section
      aria-labelledby="submission-title"
      aria-live="polite"
      className={`mt-5 rounded-xl border p-4 ${submission.passed ? "border-success/50 bg-success-soft" : "border-signal/40 bg-signal-soft"}`}
    >
      <h2 id="submission-title" className="text-[1rem] font-semibold text-ink">
        {submission.passed
          ? `Solved: ${submission.score.points} of ${submission.score.max} points`
          : "Not yet: some tests failed"}
      </h2>
      <p className="mt-1 text-[0.875rem] text-ink/85">
        {passedVisible} of {visible.length} tests you can see passed
        {hidden.length > 0 ? `, and ${passedHidden} of ${hidden.length} hidden ones` : ""}.
        {!submission.passed && " Open Replay to step through your run and jump to the difference."}
      </p>
      {submission.passed && (
        <ul className="mt-3 grid gap-1 text-[0.875rem]">
          {submission.score.parts.map((part) => (
            <li key={part.label} className="flex justify-between gap-3">
              <span className="min-w-0 text-ink/85">{part.label}</span>
              <span
                className={`shrink-0 font-mono ${part.points < 0 ? "text-signal" : "text-ink"}`}
              >
                {part.points > 0 ? `+${part.points}` : part.points}
              </span>
            </li>
          ))}
        </ul>
      )}
      {submission.passed && submission.flowchartProblems.length > 0 && (
        <p className="mt-2 text-[0.8125rem] text-ink/80">
          Flowchart: {submission.flowchartProblems[0]}
        </p>
      )}
      {!submission.passed && (
        <div className="mt-3">
          <p className="text-[0.875rem] font-semibold text-ink">Fix it step by step</p>
          <ol className="mt-1.5 grid list-decimal gap-1 pl-5 text-[0.8125rem] text-ink/85">
            {fixSteps(submission).map((step) => (
              <li key={step} className="break-words">
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}
      {submission.solved && !submission.passed && (
        <p className="mt-2 text-[0.8125rem] text-ink/80">
          You solved this earlier ({submission.bestPoints} points); practice is free.
        </p>
      )}
      <WorkReport seconds={submission.seconds} integrity={submission.integrity} label="task" />
      <button
        type="button"
        onClick={onOpen}
        className="mt-3 inline-flex h-9 items-center rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium hover:border-ink"
      >
        View submission and past attempts
      </button>
      {preview && (
        <p className="mt-2 text-[0.75rem] text-muted">
          Preview: only the tests you can see are graded here. With an account, hidden tests run on
          the server.
        </p>
      )}
    </section>
  );
}
