import { isOwnResult as isOwn, type CheckResult } from "@witness/shared";
import { useId, useRef, type KeyboardEvent, type ReactNode, type Ref } from "react";
import type { LogLine, RunResult } from "../run/runner";

export type OutputTab = "preview" | "request" | "result" | "console" | "cases" | "tests" | "replay";

type Props = {
  tab: OutputTab;
  onTab: (tab: OutputTab) => void;
  tabs: OutputTab[];
  /** The runner's frame: always mounted, shown on the Preview tab. */
  frameRef: Ref<HTMLIFrameElement>;
  runnerSrc: string;
  result: RunResult | null;
  /** Lines printed after the run, from clicks on the page. */
  live: LogLine[];
  running: boolean;
  minimised: boolean;
  onMinimise: (minimised: boolean) => void;
  /** Jumps the editor to a line, from a console message. */
  onLine: (file: string, line: number) => void;
  /** The replay controls, when that tab is open. */
  replay?: ReactNode;
  /** The Request tab (Express tasks) and the Result tab (SQL tasks). */
  request?: ReactNode;
  /** The Testcase tab: the cases that are shown, and the student's own. */
  cases?: ReactNode;
  resultView?: ReactNode;
  /** What the tests tab says before any run. */
  emptyTests: string;
};

const NAMES: Record<OutputTab, string> = {
  preview: "Preview",
  request: "Request",
  result: "Result",
  console: "Console",
  cases: "Testcase",
  tests: "Test Result",
  replay: "Simulation",
};

/**
 * Below the editor: the page as it runs, what it printed, and how the tests went. Tabs follow the
 * ARIA tabs pattern (arrow keys move between them).
 */
export function OutputDock({
  tab,
  onTab,
  tabs,
  frameRef,
  runnerSrc,
  result,
  live,
  running,
  minimised,
  onMinimise,
  onLine,
  replay,
  request,
  cases,
  resultView,
  emptyTests,
}: Props) {
  const base = useId();
  const list = useRef<HTMLDivElement>(null);
  const logs = [...(result?.logs ?? []), ...live];
  const errors =
    logs.filter((line) => line.level === "error").length + (result?.problems.length ?? 0);
  const graded = result?.results ?? [];
  const passed = graded.filter((check) => check.passed).length;
  const total = graded.length;

  function onKey(event: KeyboardEvent<HTMLButtonElement>) {
    const index = tabs.indexOf(tab);
    const next =
      event.key === "ArrowRight"
        ? tabs[(index + 1) % tabs.length]
        : event.key === "ArrowLeft"
          ? tabs[(index - 1 + tabs.length) % tabs.length]
          : undefined;
    if (!next) return;
    event.preventDefault();
    onTab(next);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus();
  }

  return (
    <section
      aria-label="Output"
      data-tour="output"
      className="flex h-full min-h-0 flex-col bg-canvas"
    >
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-line bg-surface pr-1 pl-2">
        <div
          ref={list}
          role="tablist"
          aria-label="Output"
          className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto"
        >
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`${base}-${id}`}
              data-tab={id}
              aria-selected={tab === id && !minimised}
              aria-controls={`${base}-${id}-panel`}
              tabIndex={tab === id ? 0 : -1}
              onKeyDown={onKey}
              onClick={() => {
                onTab(id);
                onMinimise(false);
              }}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted hover:text-ink aria-selected:bg-canvas aria-selected:text-ink aria-selected:shadow-[inset_0_-2px_0_var(--signal)]"
            >
              {NAMES[id]}
              {id === "console" && errors > 0 && <Count tone="error">{errors}</Count>}
              {id === "tests" && total > 0 && (
                <Count tone={passed === total ? "ok" : "error"}>{`${passed}/${total}`}</Count>
              )}
            </button>
          ))}
        </div>
        {running && (
          <span
            className="flex shrink-0 items-center gap-1.5 px-2 text-[0.75rem] text-muted"
            aria-live="polite"
          >
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-signal" />
            Running
          </span>
        )}
        <button
          type="button"
          onClick={() => onMinimise(!minimised)}
          aria-expanded={!minimised}
          aria-label={minimised ? "Show the output" : "Hide the output"}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-ink"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className={`size-4 transition-transform ${minimised ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </div>

      <div className={`relative min-h-0 flex-1 ${minimised ? "hidden" : ""}`}>
        {/* The frame stays mounted on every tab, so a run never waits for it to load. */}
        <div
          role="tabpanel"
          id={`${base}-preview-panel`}
          aria-labelledby={`${base}-preview`}
          hidden={tab !== "preview"}
          className="absolute inset-0"
        >
          <iframe
            ref={frameRef}
            src={runnerSrc}
            title="Your page"
            sandbox="allow-scripts"
            className="size-full border-0 bg-white"
          />
        </div>
        {tab === "request" && (
          <div
            role="tabpanel"
            id={`${base}-request-panel`}
            aria-labelledby={`${base}-request`}
            className="absolute inset-0"
          >
            {request}
          </div>
        )}
        {tab === "result" && (
          <div
            role="tabpanel"
            id={`${base}-result-panel`}
            aria-labelledby={`${base}-result`}
            // Room at the end, so the last test can be scrolled clear of the Ask Witty button.
            className="absolute inset-0 overflow-auto lg:pb-14"
          >
            {resultView}
          </div>
        )}
        {tab === "console" && (
          <div
            role="tabpanel"
            id={`${base}-console-panel`}
            aria-labelledby={`${base}-console`}
            className="absolute inset-0 overflow-auto p-2 font-mono text-[0.8125rem] lg:pb-14"
          >
            {result?.problems.map((problem) => (
              <ConsoleLine
                key={`${problem.file}-${problem.line}`}
                line={{
                  level: "error",
                  text: `SyntaxError: ${problem.message}`,
                  at: { f: problem.file, l: problem.line },
                }}
                onLine={onLine}
              />
            ))}
            {logs.length === 0 && !result?.problems.length ? (
              <p className="p-2 font-sans text-muted">
                {result
                  ? "Your code ran and printed nothing."
                  : "Run your code to see what it prints."}
              </p>
            ) : (
              logs.map((line, index) => <ConsoleLine key={index} line={line} onLine={onLine} />)
            )}
          </div>
        )}
        {tab === "cases" && (
          <div
            role="tabpanel"
            id={`${base}-cases-panel`}
            aria-labelledby={`${base}-cases`}
            className="absolute inset-0 overflow-auto"
          >
            {cases}
          </div>
        )}
        {tab === "tests" && (
          <div
            role="tabpanel"
            id={`${base}-tests-panel`}
            aria-labelledby={`${base}-tests`}
            className="absolute inset-0 overflow-auto p-3"
          >
            {result && total > 0 ? (
              <TestList results={[...result.results, ...(result.own ?? [])]} />
            ) : (
              <p className="text-[0.875rem] text-muted">{emptyTests}</p>
            )}
          </div>
        )}
        {tab === "replay" && (
          <div
            role="tabpanel"
            id={`${base}-replay-panel`}
            aria-labelledby={`${base}-replay`}
            className="absolute inset-0 overflow-auto"
          >
            {replay}
          </div>
        )}
      </div>
    </section>
  );
}

function Count({ tone, children }: { tone: "ok" | "error"; children: ReactNode }) {
  return (
    <span
      className={`rounded-full px-1.5 font-mono text-[0.6875rem] leading-[1.4] ${tone === "ok" ? "bg-success-soft text-success" : "bg-signal-soft text-signal"}`}
    >
      {children}
    </span>
  );
}

const LEVEL_STYLE: Record<LogLine["level"], string> = {
  log: "text-ink",
  debug: "text-muted",
  info: "text-code-function",
  warn: "bg-signal-soft/60 text-ink",
  error: "bg-signal-soft text-signal",
};

function ConsoleLine({
  line,
  onLine,
}: {
  line: LogLine;
  onLine: (file: string, line: number) => void;
}) {
  return (
    <div
      className={`flex min-w-0 items-start gap-2 border-b border-line/60 px-2 py-1 ${LEVEL_STYLE[line.level]}`}
    >
      <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">{line.text}</span>
      {line.at && (
        <button
          type="button"
          onClick={() => line.at && onLine(line.at.f, line.at.l)}
          className="shrink-0 font-sans text-[0.75rem] text-muted underline-offset-2 hover:text-ink hover:underline"
        >
          {line.at.f}:{line.at.l}
        </button>
      )}
    </div>
  );
}

/** Each check, passed or not, with what was expected and what the code gave. */
export function TestList({ results }: { results: CheckResult[] }) {
  return (
    <ul className="grid gap-2">
      {results.map((result, index) =>
        isOwn(result) ? (
          <li
            key={`${index}-${result.label}`}
            className="rounded-lg border border-line-strong bg-canvas p-2.5 text-[0.875rem]"
          >
            <p className="font-medium text-ink">{result.label}</p>
            <p className="mt-1 font-mono text-[0.8125rem] break-words whitespace-pre-wrap text-ink">
              <span className="font-sans text-muted">Your code returned </span>
              {result.got ?? "nothing"}
            </p>
          </li>
        ) : (
          <li
            key={`${index}-${result.label}`}
            className={`rounded-lg border p-2.5 text-[0.875rem] ${result.passed ? "border-success/40 bg-success-soft" : "border-signal/40 bg-signal-soft"}`}
          >
            <p className="flex items-start gap-2 text-ink">
              <span
                aria-hidden="true"
                className={`mt-0.5 shrink-0 font-semibold ${result.passed ? "text-success" : "text-signal"}`}
              >
                {result.passed ? "✓" : "✗"}
              </span>
              <span className="min-w-0 flex-1 break-words">
                <span className="sr-only">{result.passed ? "Passed: " : "Failed: "}</span>
                {result.hidden && result.label !== "Hidden test"
                  ? `Hidden test: ${result.label}`
                  : result.label}
              </span>
            </p>
            {!result.passed &&
              !result.hidden &&
              (result.expected !== undefined || result.got !== undefined) && (
                <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 pl-6 font-mono text-[0.75rem]">
                  {result.expected !== undefined && (
                    <>
                      <dt className="text-muted">Expected</dt>
                      <dd className="break-words whitespace-pre-wrap text-ink">
                        {result.expected}
                      </dd>
                    </>
                  )}
                  {result.got !== undefined && (
                    <>
                      <dt className="text-muted">Got</dt>
                      <dd className="break-words whitespace-pre-wrap text-ink">{result.got}</dd>
                    </>
                  )}
                </dl>
              )}
          </li>
        ),
      )}
    </ul>
  );
}
