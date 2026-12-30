import type { PlayId } from "@witness/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { highlight, TOKEN_CLASS, type Token } from "@/features/workspace/highlight";
import { useReducedMotion } from "@/lib/motion";
import { CODING, CORE } from "./coding";
import { DATA, MARKETS } from "./data";
import type { Concept } from "./kit";
import { LEARNING } from "./learning";
import { WEB } from "./web";

const ALL = new Map(
  [...LEARNING, ...CODING, ...CORE, ...DATA, ...MARKETS, ...WEB].map((entry) => [entry.id, entry]),
);

/** Ideas to play with, in a window with a tab for each: picture, formula, code and output together. */
export default function Playground({ ids, label }: { ids: readonly PlayId[]; label: string }) {
  const entries = ids.flatMap((id) => ALL.get(id) ?? []);
  const [at, setAt] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const entry = entries[at] ?? entries[0];
  if (!entry) return null;
  return (
    <section
      aria-label={label}
      className="@container min-w-0 overflow-hidden rounded-2xl border border-line-strong bg-canvas"
    >
      {entries.length > 1 && (
        <div
          ref={tabs}
          role="tablist"
          aria-label={label}
          className="flex gap-1 overflow-x-auto border-b border-line bg-surface p-1.5 [scrollbar-width:none]"
        >
          {entries.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={i === at}
              tabIndex={i === at ? 0 : -1}
              onClick={() => setAt(i)}
              onKeyDown={(event) => {
                const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
                if (!by) return;
                const next = (at + by + entries.length) % entries.length;
                setAt(next);
                tabs.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
              }}
              className="min-h-9 shrink-0 rounded-lg px-3 text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-selected:bg-surface-strong aria-selected:text-ink"
            >
              {tab.title}
            </button>
          ))}
        </div>
      )}
      <One key={entry.id} entry={entry} />
    </section>
  );
}

function One({ entry }: { entry: Concept<unknown> }) {
  const [s, setState] = useState<unknown>(entry.start);
  const [playing, setPlaying] = useState(false);
  const moved = s !== entry.start;
  const still = useReducedMotion();
  const { tick, every = 800, View } = entry;
  useEffect(() => {
    if (!playing || !tick) return;
    const timer = window.setInterval(
      () => setState((now: unknown) => tick(now)),
      still ? every * 2 : every,
    );
    return () => window.clearInterval(timer);
  }, [playing, tick, every, still]);
  const lines = useMemo(() => {
    const out: Token[][] = [[]];
    for (const token of highlight(entry.code, entry.language))
      token.text.split("\n").forEach((part, i) => {
        if (i) out.push([]);
        if (part) out.at(-1)?.push({ kind: token.kind, text: part });
      });
    return out;
  }, [entry]);
  // A goal stays ticked once it's been reached, whatever the student does next.
  const [met, setMet] = useState<ReadonlySet<number>>(new Set());
  const fresh = entry.goals.flatMap(([, reached], i) =>
    !met.has(i) && moved && reached(s) ? [i] : [],
  );
  if (fresh.length) setMet(new Set([...met, ...fresh]));
  const hot = new Set(entry.lines?.(s) ?? []);
  const button =
    "min-h-9 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink";
  return (
    <div className="grid min-w-0 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-[1.1875rem] font-semibold tracking-[-0.01em]">{entry.title}</h3>
            <p className="font-serif text-[0.9375rem] text-muted italic">{entry.formula}</p>
          </div>
          <p className="mt-1.5 max-w-[34rem] text-[0.875rem] text-pretty text-muted">
            {entry.blurb}
          </p>
        </div>
        <div className="grid min-w-0 flex-1 content-center">
          <View
            s={s}
            set={(next) => {
              setPlaying(false);
              setState(next);
            }}
          />
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {tick && (
            <>
              <button
                type="button"
                className={`${button} border-ink bg-ink text-canvas`}
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                className={button}
                onClick={() => {
                  setPlaying(false);
                  setState(tick(s));
                }}
              >
                Step
              </button>
            </>
          )}
          <button
            type="button"
            className={button}
            onClick={() => {
              setPlaying(false);
              setState(entry.start);
            }}
          >
            Reset
          </button>
          <p className="min-w-0 flex-1 basis-40 text-[0.8125rem] text-muted">{entry.hint}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col border-t border-line bg-[var(--code-bg)] @3xl:border-t-0 @3xl:border-l">
        <pre
          // Long lines scroll sideways, so keyboard users need to reach it to scroll it.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label={`${entry.title}, the code`}
          className="min-w-0 flex-1 overflow-x-auto py-4 text-[0.8125rem] leading-[1.75] [font-family:var(--font-code)]"
        >
          <code className="grid min-w-max">
            {lines.map((line, i) => (
              <span
                key={i}
                className={`grid grid-cols-[2.75rem_1fr] pr-4 transition-colors duration-200 ${hot.has(i + 1) ? "bg-signal-soft shadow-[inset_3px_0_0_var(--signal)]" : ""}`}
              >
                <span aria-hidden="true" className="pr-3 text-right text-muted select-none">
                  {i + 1}
                </span>
                <span>
                  {line.length === 0
                    ? " "
                    : line.map((token, k) => (
                        <span key={k} className={TOKEN_CLASS[token.kind]}>
                          {token.text}
                        </span>
                      ))}
                </span>
              </span>
            ))}
          </code>
        </pre>
        <div className="border-t border-line px-4 py-3">
          <p className="text-[0.75rem] text-muted">
            Try to, {met.size} of {entry.goals.length} done
          </p>
          <ul className="mt-1.5 grid gap-1">
            {entry.goals.map(([text], i) => (
              <li key={text} className="flex items-start gap-2 text-[0.8125rem]">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border text-[0.625rem] ${met.has(i) ? "border-success bg-success text-on-success" : "border-line-strong"}`}
                >
                  {met.has(i) && "✓"}
                </span>
                <span className={met.has(i) ? "text-muted line-through" : ""}>
                  {text}
                  {met.has(i) && <span className="sr-only"> (done)</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-line px-4 py-3.5" aria-live="polite">
          <p className="text-[0.75rem] text-muted">Output</p>
          <p className="mt-1 font-mono text-[0.8125rem] break-words whitespace-pre-wrap text-muted">
            &gt;&gt;&gt; {entry.call(s)}
          </p>
          <p className="mt-1 font-mono text-[1.0625rem] font-semibold break-words whitespace-pre-wrap text-success">
            {entry.out(s)}
          </p>
        </div>
      </div>
    </div>
  );
}
