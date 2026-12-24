import type { AiCourseId } from "@witness/shared";
import type { CourseQuestion } from "@witness/content/questions";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckQuestion } from "@/features/workspace/blocks/CheckQuestion";
import { WrittenQuestion } from "@/features/workspace/blocks/WrittenQuestion";
import { plainClick, searchFor, type AiRoute } from "./model";
import { Arrow } from "./parts";
import type { QuestionNote } from "./questions-store";
import { primaryButton, quietButton } from "./styles";

type Status = "todo" | "again" | "missed" | "right";
const statusOf = (note: QuestionNote | undefined): Status =>
  !note ? "todo" : !note.done ? "again" : note.misses ? "missed" : "right";
const SAYS: Record<Status, string> = {
  todo: "not answered",
  again: "not right yet",
  missed: "right after a miss",
  right: "right at once",
};
const DOT: Record<Status, string> = {
  todo: "border-line-strong bg-canvas text-ink hover:border-ink",
  again: "border-signal bg-signal-soft text-ink",
  missed: "border-success bg-canvas text-ink",
  right: "border-success bg-success-soft text-ink",
};

type Filter = "all" | "todo" | "missed" | "written";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "todo", label: "To do" },
  { id: "missed", label: "Missed" },
  { id: "written", label: "In your words" },
];

/** A set's questions, one at a time, with a map of all of them beside it. */
export function SetQuestions({
  id,
  notes,
  onNote,
  onClear,
  onNavigate,
}: {
  id: AiCourseId;
  notes: Record<string, QuestionNote>;
  onNote: (question: string, right: boolean) => void;
  onClear: () => void;
  onNavigate: (route: AiRoute) => void;
}) {
  const [all, setAll] = useState<CourseQuestion[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    import("@witness/content/questions")
      .then(({ courseQuestions }) => courseQuestions(id))
      .then(
        (list) => live && setAll(list),
        () => live && setFailed(true),
      );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (failed)
    return (
      <div role="alert" className="rounded-2xl border border-line px-5 py-10 text-center">
        <p className="font-medium">The questions couldn't be loaded.</p>
        <button
          type="button"
          className={`${quietButton} mt-4`}
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  if (!all)
    return (
      <div role="status" className="h-72 animate-pulse rounded-2xl bg-surface">
        <span className="sr-only">Loading the questions</span>
      </div>
    );
  return <Questions {...{ id, all, notes, onNote, onClear, onNavigate }} />;
}

function Questions({
  id,
  all,
  notes,
  onNote,
  onClear,
  onNavigate,
}: {
  id: AiCourseId;
  all: CourseQuestion[];
  notes: Record<string, QuestionNote>;
  onNote: (question: string, right: boolean) => void;
  onClear: () => void;
  onNavigate: (route: AiRoute) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  // Clearing starts every question afresh, the open one too.
  const [round, setRound] = useState(0);
  const [asking, setAsking] = useState(false);
  const [open, setOpen] = useState(
    () => (all.find((question) => !notes[question.id]?.done) ?? all[0])?.id,
  );
  const card = useRef<HTMLElement>(null);
  const numbers = useMemo(() => new Map(all.map((question, i) => [question.id, i + 1])), [all]);
  const matches = (question: CourseQuestion, by: Filter) => {
    const note = notes[question.id];
    if (by === "todo") return !note?.done;
    if (by === "missed") return Boolean(note?.misses);
    if (by === "written") return question.block.type === "written";
    return true;
  };
  const shown = all.filter((question) => matches(question, filter));
  const now = all.find((question) => question.id === open);
  const at = now ? all.indexOf(now) : -1;
  // The next one that fits the filter, from here on and then from the start.
  const after = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))].find((question) =>
    matches(question, filter),
  );
  const before = all
    .slice(0, Math.max(at, 0))
    .filter((question) => matches(question, filter))
    .at(-1);
  const go = (question: CourseQuestion | undefined) => {
    if (!question) return;
    setOpen(question.id);
    // Below the map on a phone, the question may be out of sight.
    requestAnimationFrame(() => {
      card.current?.focus({ preventScroll: true });
      card.current?.scrollIntoView({ block: "nearest" });
    });
  };
  const groups = [...new Set(shown.map((question) => question.module))].map((module) => {
    const own = shown.filter((question) => question.module === module);
    return { module, title: own[0]?.moduleTitle ?? "", own };
  });
  const done = all.filter((question) => notes[question.id]?.done).length;
  const lesson: AiRoute | null = now ? { tab: "learn", course: id, view: `m${now.module}` } : null;

  return (
    <section
      aria-label="Questions"
      className="dash-rise grid min-w-0 items-start gap-5 [--dash-delay:120ms] lg:grid-cols-[minmax(0,1fr)_19rem]"
    >
      <article
        ref={card}
        tabIndex={-1}
        aria-label={now ? `Question ${at + 1} of ${all.length}` : "Question"}
        className="min-w-0 scroll-mt-28 outline-none"
      >
        {now && (
          <div key={`${now.id}-${round}`} className="ai-rise min-w-0">
            <div className="mb-4 flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-mono text-[0.875rem] font-semibold tabular-nums">
                {at + 1}
                <span className="font-normal text-muted"> of {all.length}</span>
              </p>
              {lesson && (
                <a
                  href={searchFor(lesson)}
                  onClick={(event) => {
                    if (!plainClick(event)) return;
                    event.preventDefault();
                    onNavigate(lesson);
                  }}
                  className="min-w-0 text-[0.8125rem] break-words text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  Module {now.module}: {now.moduleTitle}
                </a>
              )}
            </div>
            {now.block.type === "check" ? (
              <CheckQuestion
                question={now.block.question}
                options={now.block.options}
                answer={now.block.answer}
                why={now.block.why}
                done={Boolean(notes[now.id]?.done)}
                onPick={(right) => onNote(now.id, right)}
                onCorrect={() => undefined}
              />
            ) : (
              <WrittenQuestion
                block={now.block}
                done={Boolean(notes[now.id]?.done)}
                onAnswered={() => onNote(now.id, true)}
              />
            )}
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={quietButton}
            disabled={!before}
            onClick={() => go(before)}
          >
            Back
          </button>
          <button
            type="button"
            className={`${notes[now?.id ?? ""]?.done ? primaryButton : quietButton} group`}
            disabled={!after}
            onClick={() => go(after)}
          >
            Next question
            <Arrow />
          </button>
        </div>
      </article>

      <aside aria-label="All questions" className="min-w-0 rounded-2xl border border-line">
        <div className="border-b border-line p-4">
          <p className="text-[0.875rem] font-semibold tabular-nums">
            {done} of {all.length} answered
          </p>
          <div role="group" aria-label="Show" className="mt-3 flex flex-wrap gap-1.5">
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={filter === entry.id}
                onClick={() => {
                  setFilter(entry.id);
                  if (now && !matches(now, entry.id))
                    setOpen((all.find((q) => matches(q, entry.id)) ?? now).id);
                }}
                className="h-8 rounded-lg border border-line px-2.5 text-[0.8125rem] font-medium text-muted transition-colors hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-[26rem] overflow-y-auto overscroll-contain p-4">
          {groups.map((group) => (
            <div key={group.module} className="mb-4 last:mb-0">
              <p className="text-[0.75rem] leading-snug break-words text-muted">
                {group.module}. {group.title}
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {group.own.map((question) => {
                  const status = statusOf(notes[question.id]);
                  return (
                    <li key={question.id}>
                      <button
                        type="button"
                        aria-current={question.id === open ? "true" : undefined}
                        aria-label={`Question ${numbers.get(question.id)}, ${SAYS[status]}`}
                        onClick={() => go(question)}
                        className={`grid size-8 place-items-center rounded-lg border font-mono text-[0.75rem] tabular-nums transition-[border-color,background-color,transform] active:scale-95 aria-[current=true]:ring-2 aria-[current=true]:ring-ink ${DOT[status]}`}
                      >
                        {numbers.get(question.id)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {!shown.length && (
            <p className="py-4 text-[0.875rem] text-muted">
              {filter === "missed" ? "You haven't missed any." : "All of them are answered."}
            </p>
          )}
        </div>
        {Object.keys(notes).length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line p-4 text-[0.8125rem]">
            {asking ? (
              <>
                <span>Clear every answer of this set?</span>
                <button
                  type="button"
                  className="font-semibold text-signal underline-offset-4 hover:underline"
                  onClick={() => {
                    onClear();
                    setAsking(false);
                    setFilter("all");
                    setOpen(all[0]?.id);
                    setRound((n) => n + 1);
                  }}
                >
                  Clear them
                </button>
                <button
                  type="button"
                  className="font-medium text-muted hover:text-ink"
                  onClick={() => setAsking(false)}
                >
                  Keep them
                </button>
              </>
            ) : (
              <button
                type="button"
                className="font-medium text-muted hover:text-ink"
                onClick={() => setAsking(true)}
              >
                Start over
              </button>
            )}
          </div>
        )}
      </aside>
    </section>
  );
}
