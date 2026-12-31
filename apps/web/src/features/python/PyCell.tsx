import { ScrollPre } from "@/components/ui/ScrollPre";
import type { ExecResult } from "@witness/content";
import type { Files } from "@witness/shared";
import { useEffect, useState } from "react";
import { PlainEditor } from "../workspace/editor/PlainEditor";
import { RichText } from "../workspace/blocks/RichText";
import { onPyStatus, runPython, type PyStatus } from "./runtime";

type Output = {
  printed: string[];
  figures: string[];
  error: boolean;
  ms: number | null;
  where: "browser" | "server";
};

/** Where a cell can run when Python can't start in this browser. */
export type ServerRun = (files: Files) => Promise<ExecResult>;

const STATUS: Record<PyStatus, string> = {
  idle: "",
  loading: "Getting Python ready. Only the first run has to download it.",
  packages: "Loading NumPy, pandas and matplotlib…",
  running: "Running…",
};

/**
 * A runnable Python cell in a lesson: edit it, run it in the browser, see what it printed and any
 * chart it drew. Nothing is graded here, so mistakes are free.
 */
export function PyCell({
  code,
  prompt,
  server,
}: {
  code: string;
  prompt: string;
  server?: ServerRun | undefined;
}) {
  const [text, setText] = useState(code);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<PyStatus>("idle");
  const [output, setOutput] = useState<Output | null>(null);

  useEffect(() => (busy ? onPyStatus(setStatus) : undefined), [busy]);

  async function run() {
    setBusy(true);
    const files: Files = { "main.py": text };
    const local = await runPython(files, [], { limitMs: 30_000, figures: true });
    if (!local.unavailable) {
      setOutput({
        printed: local.printed.length || !local.error ? local.printed : [local.error],
        figures: local.figures,
        error: Boolean(local.error),
        ms: local.timedOut ? null : local.ms,
        where: "browser",
      });
    } else if (server) {
      try {
        const remote = await server(files);
        setOutput({
          printed: [...remote.printed, ...remote.problems],
          figures: remote.figures ?? [],
          error: remote.problems.length > 0,
          ms: null,
          where: "server",
        });
      } catch (error) {
        setOutput({
          printed: [error instanceof Error ? error.message : "It could not run."],
          figures: [],
          error: true,
          ms: null,
          where: "server",
        });
      }
    } else {
      setOutput({
        printed: [
          local.error ?? "Python could not start here. Check your connection and try again.",
        ],
        figures: [],
        error: true,
        ms: null,
        where: "browser",
      });
    }
    setBusy(false);
  }

  const changed = text !== code;
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-canvas">
      <div className="flex min-w-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 py-1.5">
        <p className="min-w-0 truncate font-mono text-[0.75rem] text-muted">main.py</p>
        <div className="flex shrink-0 items-center gap-1">
          {changed && (
            <button
              type="button"
              onClick={() => {
                setText(code);
                setOutput(null);
              }}
              className="h-7 rounded-md px-2 text-[0.78rem] font-medium text-muted hover:text-ink"
            >
              Undo my edits
            </button>
          )}
          <button
            type="button"
            onClick={() => void run()}
            disabled={busy}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-ink px-2.5 text-[0.78rem] font-semibold text-canvas transition-opacity disabled:opacity-60"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M4.5 3v10l8-5z" />
            </svg>
            {busy ? "Running" : "Run"}
          </button>
        </div>
      </div>
      <div className="max-h-[42rem] overflow-auto">
        <PlainEditor value={text} onChange={setText} label="Python cell" fontSize={14} indent={4} />
      </div>
      {(busy || output) && (
        <div
          className="grid min-w-0 gap-2 border-t border-line bg-surface px-3 py-2"
          aria-live="polite"
        >
          {busy ? (
            <p className="text-[0.8125rem] text-muted">{STATUS[status] || "Running…"}</p>
          ) : output ? (
            <>
              <ScrollPre
                label="What the cell printed"
                className={`max-h-60 min-w-0 overflow-auto whitespace-pre-wrap break-words font-mono text-[0.8125rem] leading-relaxed ${
                  output.error ? "text-signal" : "text-ink"
                }`}
              >
                {output.printed.length ? output.printed.join("\n") : "(Nothing printed.)"}
              </ScrollPre>
              {output.figures.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`Chart ${i + 1} drawn by the cell`}
                  className="max-w-full rounded-lg border border-line bg-white"
                />
              ))}
              <p className="text-[0.6875rem] text-muted">
                {output.where === "browser"
                  ? `Ran in your browser${output.ms !== null ? ` in ${Math.max(1, Math.round(output.ms))} ms` : ""}.`
                  : "Ran on Witness's server."}
              </p>
            </>
          ) : null}
        </div>
      )}
      <p className="border-t border-line px-3 py-2 text-[0.8125rem] text-muted">
        <span className="font-medium text-ink">Your turn: </span>
        <RichText text={prompt} />
      </p>
    </div>
  );
}
