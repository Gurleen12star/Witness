import { useEffect, useId, useRef, useState } from "react";

/** How long a playground run may take before it's stopped. */
const LIMIT_MS = 3000;

const STARTER = `// Try an idea here before you change the repository.
// Nothing here is submitted. console.log shows below.
const prices = [499, 1299, 250];
const total = prices.reduce((sum, price) => sum + price, 0);
console.log("Total:", total);
`;

/**
 * The worker's own source: it runs the code it's sent with console captured, then posts back
 * what was printed. A worker has no page to touch, and it is ended after each run.
 */
const WORKER = `
const lines = [];
const show = (value) => {
  if (typeof value === "string") return value;
  try { return JSON.stringify(value); } catch { return String(value); }
};
const log = (kind) => (...values) => lines.push({ kind, text: values.map(show).join(" ") });
self.console = { log: log("log"), info: log("log"), warn: log("warn"), error: log("error") };
self.fetch = undefined;
self.XMLHttpRequest = undefined;
self.importScripts = undefined;
self.onmessage = async (event) => {
  try {
    const run = new Function("return (async () => {\\n" + event.data + "\\n})()");
    await run();
    self.postMessage({ lines, ok: true });
  } catch (problem) {
    lines.push({ kind: "error", text: (problem && problem.name ? problem.name + ": " : "") + (problem && problem.message ? problem.message : String(problem)) });
    self.postMessage({ lines, ok: false });
  }
};
`;

type Line = { kind: "log" | "warn" | "error"; text: string };

/**
 * A scratchpad beside a repo round: try an array method, a date sum or a regex without touching
 * the repository. Runs in a worker with no network, stopped after three seconds.
 */
export function Playground({ storageKey }: { storageKey: string }) {
  const ids = useId();
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(storageKey) ?? STARTER;
    } catch {
      return STARTER;
    }
  });
  const [lines, setLines] = useState<Line[] | null>(null);
  const [running, setRunning] = useState(false);
  const worker = useRef<Worker | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      worker.current?.terminate();
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  function save(next: string) {
    setCode(next);
    try {
      localStorage.setItem(storageKey, next.slice(0, 20_000));
    } catch {
      // The scratchpad works without storage; it just won't be kept.
    }
  }

  function run() {
    worker.current?.terminate();
    const url = URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" }));
    const next = new Worker(url);
    URL.revokeObjectURL(url);
    worker.current = next;
    setRunning(true);
    const finish = (result: Line[]) => {
      if (timer.current) window.clearTimeout(timer.current);
      next.terminate();
      if (worker.current === next) worker.current = null;
      setLines(result);
      setRunning(false);
    };
    next.onmessage = (event: MessageEvent<{ lines: Line[] }>) => finish(event.data.lines);
    next.onerror = (event) => {
      event.preventDefault();
      finish([{ kind: "error", text: event.message || "The code couldn't run." }]);
    };
    timer.current = window.setTimeout(
      () =>
        finish([
          {
            kind: "error",
            text: `Stopped after ${LIMIT_MS / 1000} seconds. Is there a loop that never ends?`,
          },
        ]),
      LIMIT_MS,
    );
    next.postMessage(code);
  }

  return (
    <section aria-labelledby={`${ids}-title`} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`${ids}-title`} className="text-[0.9375rem] font-semibold text-ink">
          Playground
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              save(STARTER);
              setLines(null);
            }}
            className="h-8 rounded-md px-2.5 text-[0.75rem] font-medium text-muted hover:text-ink"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={run}
            disabled={running}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-[0.75rem] font-semibold text-canvas disabled:opacity-50"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M4.5 3v10l8-5z" />
            </svg>
            {running ? "Running…" : "Run"}
          </button>
        </div>
      </div>
      <p className="mt-1 text-[0.75rem] text-muted">
        JavaScript, away from the repository: nothing here is submitted, and it can't reach the
        network.
      </p>
      <label htmlFor={`${ids}-code`} className="sr-only">
        Playground code
      </label>
      <textarea
        id={`${ids}-code`}
        value={code}
        onChange={(event) => save(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            run();
          }
          if (event.key === "Tab" && !event.shiftKey) {
            event.preventDefault();
            const target = event.currentTarget;
            const at = target.selectionStart;
            save(`${code.slice(0, at)}  ${code.slice(target.selectionEnd)}`);
            window.requestAnimationFrame(() => target.setSelectionRange(at + 2, at + 2));
          }
        }}
        spellCheck={false}
        rows={10}
        className="mt-2 block w-full resize-y rounded-xl border border-line-strong bg-[var(--code-bg)] p-3 font-mono text-[0.8125rem] leading-relaxed text-ink"
      />
      <div
        role="log"
        aria-label="Playground output"
        aria-live="polite"
        className="mt-2 min-h-16 rounded-xl border border-line bg-surface/60 p-3 font-mono text-[0.75rem]"
      >
        {lines === null ? (
          <span className="text-muted">Press Run (or Ctrl+Enter) to see what it prints.</span>
        ) : lines.length === 0 ? (
          <span className="text-muted">It ran, and printed nothing.</span>
        ) : (
          lines.map((line, index) => (
            <p
              key={index}
              className={`break-words whitespace-pre-wrap ${line.kind === "error" ? "text-signal" : line.kind === "warn" ? "text-code-number" : "text-ink"}`}
            >
              {line.text}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
