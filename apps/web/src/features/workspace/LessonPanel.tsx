import type { Files, Flowchart, Lesson } from "@witness/shared";
import { useState } from "react";
import { LessonBlocks } from "./blocks/LessonBlocks";
import { RichText } from "./blocks/RichText";

type Props = {
  lesson: Lesson;
  done: boolean;
  onComplete: () => Promise<void>;
  onTry: (files: Files, flowchart?: Flowchart) => void;
  onNext: (() => void) | undefined;
  nextLabel: string | undefined;
};

/**
 * A lesson to read: its blocks, quick checks to answer, and a "your turn" that loads into the
 * editor. Finishing needs every check answered correctly.
 */
export function LessonPanel({ lesson, done, onComplete, onTry, onNext, nextLabel }: Props) {
  const checks = lesson.blocks.flatMap((block) => (block.type === "check" ? [block.id] : []));
  const [answered, setAnswered] = useState<Set<string>>(() => new Set(done ? checks : []));
  const [saving, setSaving] = useState<"idle" | "saving" | "failed">("idle");
  const remaining = checks.filter((id) => !answered.has(id)).length;

  async function finish() {
    setSaving("saving");
    try {
      await onComplete();
      setSaving("idle");
    } catch {
      setSaving("failed");
    }
  }

  return (
    <article aria-labelledby="lesson-title" className="min-w-0">
      <header className="mb-5">
        <p className="text-[0.75rem] font-medium text-muted">Lesson · {lesson.minutes} min</p>
        <h1
          id="lesson-title"
          tabIndex={-1}
          className="mt-1 text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-balance text-ink outline-none"
        >
          {lesson.title}
        </h1>
      </header>
      <LessonBlocks
        blocks={lesson.blocks}
        answered={answered}
        onAnswered={(id) => setAnswered((set) => new Set(set).add(id))}
        onTry={onTry}
      />

      {lesson.practice && (
        <section
          aria-labelledby="practice-title"
          className="mt-6 rounded-xl border border-signal/40 bg-signal-soft p-4"
        >
          <h2 id="practice-title" className="text-[0.9375rem] font-semibold text-ink">
            Your turn
          </h2>
          <p className="mt-1 text-[0.9375rem] break-words text-ink/90">
            <RichText text={lesson.practice.goal} />
          </p>
          {lesson.practice.flowchart && (
            <p className="mt-1 text-[0.8125rem] text-muted">
              The flowchart is beside the editor: turn each box into code.
            </p>
          )}
          <button
            type="button"
            onClick={() =>
              lesson.practice && onTry(lesson.practice.files, lesson.practice.flowchart)
            }
            className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas transition-colors hover:bg-ink/85"
          >
            Start in the editor
          </button>
        </section>
      )}

      <footer className="mt-8 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.875rem] text-muted" aria-live="polite">
          {done
            ? "Lesson done."
            : remaining > 0
              ? `Answer ${remaining === 1 ? "the quick check" : `${remaining} quick checks`} to finish.`
              : saving === "failed"
                ? "Couldn't save. Try again."
                : "Ready to finish."}
        </p>
        <div className="flex flex-wrap gap-2">
          {!done && (
            <button
              type="button"
              onClick={() => void finish()}
              disabled={remaining > 0 || saving === "saving"}
              className="inline-flex h-10 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving === "saving" ? "Saving…" : "Finish lesson"}
            </button>
          )}
          {done && onNext && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex h-10 max-w-full items-center gap-2 rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas transition-colors hover:bg-ink/85"
            >
              <span className="truncate">Next: {nextLabel}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              >
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
