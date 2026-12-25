import { loadStudioNotes, type StudioLevel } from "@witness/content/labs";
import type { Files } from "@witness/shared";
import type { ExecResult } from "@witness/content";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { DEPTH_NAMES } from "../../desk/model";
import type { StudioId } from "./registry";

const WHO = {
  start: "No maths needed. Every word on the screen, explained.",
  core: "How it's computed and used, with numbers and code.",
  deep: "Proofs, limits and the papers behind them.",
} as const;

/** What stands behind a studio, told three times: for a beginner, for work, and for research. */
export function StudioNotes({
  id,
  serverRun,
}: {
  id: StudioId;
  serverRun: ((files: Files) => Promise<ExecResult>) | undefined;
}) {
  const [levels, setLevels] = useState<StudioLevel[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [at, setAt] = useState(0);
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  const tabs = useRef<HTMLDivElement>(null);
  const name = useId();
  useEffect(() => {
    let live = true;
    loadStudioNotes(id).then(
      (found) => live && setLevels(found),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (failed)
    return (
      <p className="rounded-2xl border border-line p-5 text-[0.9375rem]">
        The theory didn&apos;t load.{" "}
        <button
          type="button"
          className="font-semibold text-signal underline-offset-4 hover:underline"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </p>
    );
  if (!levels)
    return <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl bg-surface" />;
  const level = levels[at];
  if (!level) return null;
  const onKey = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = (at + by + levels.length) % levels.length;
    setAt(next);
    tabs.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };
  return (
    <section aria-labelledby={`${name}-title`} className="min-w-0">
      <h2 id={`${name}-title`} className="text-[1.25rem] font-semibold">
        What stands behind it
      </h2>
      <div
        ref={tabs}
        role="tablist"
        aria-label="How deep"
        className="mt-3 grid min-w-0 gap-2 sm:grid-cols-3"
      >
        {levels.map((entry, i) => (
          <button
            key={entry.depth}
            type="button"
            role="tab"
            id={`${name}-tab-${i}`}
            aria-selected={i === at}
            aria-controls={`${name}-panel`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            onKeyDown={onKey}
            className="min-w-0 rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-ink aria-selected:border-signal aria-selected:bg-signal-soft"
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-[0.9375rem] font-semibold">{DEPTH_NAMES[entry.depth]}</span>
              <span className="shrink-0 text-[0.75rem] text-muted tabular-nums">
                {entry.minutes} min
              </span>
            </span>
            <span className="mt-0.5 block text-[0.8125rem] text-pretty text-muted">
              {WHO[entry.depth]}
            </span>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${name}-panel`}
        aria-labelledby={`${name}-tab-${at}`}
        key={level.depth}
        className="ai-rise mt-6 max-w-[48rem] min-w-0"
      >
        <h3 className="mb-4 text-[1.375rem] leading-tight font-semibold text-balance">
          {level.title}
        </h3>
        <LessonBlocks
          blocks={level.blocks}
          answered={answered}
          onAnswered={(check) => setAnswered((set) => new Set(set).add(check))}
          onTry={() => undefined}
          inlinePython
          serverRun={serverRun}
        />
      </div>
    </section>
  );
}
