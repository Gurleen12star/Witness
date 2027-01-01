import { useEffect, useMemo, useRef, useState } from "react";
import type { DeskCourseId } from "@witness/shared";
import type { CourseQuestion } from "@witness/content/questions";
import { CheckQuestion } from "@/features/workspace/blocks/CheckQuestion";
import { RichText } from "@/features/workspace/blocks/RichText";
import { WrittenQuestion } from "@/features/workspace/blocks/WrittenQuestion";
import { plainClick, searchFor, type DeskRoute } from "./model";
import { Arrow } from "./parts";
import { codeFor } from "./problems";
import type { QuestionNote } from "./questions-store";
import { primaryButton, quietButton } from "./styles";

/** Questions in one round: short enough to finish in a break. */
export const ROUND = 10;

type Asked = CourseQuestion & { code: string };
type Notes = Record<string, QuestionNote>;
/** `anew`: always from the first question, whatever was answered before. */
type Round = { title: string; questions: Asked[]; anew?: boolean };

/** A set's questions as short quizzes: pick a round, answer it, see your score and what to revise. */
export function SetQuestions({
  id,
  notes,
  onNote,
  onClear,
  onNavigate,
}: {
  id: DeskCourseId;
  notes: Notes;
  onNote: (question: string, right: boolean) => void;
  onClear: () => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [all, setAll] = useState<Asked[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState<Round | null>(null);
  useEffect(() => {
    let live = true;
    import("@witness/content/questions")
      .then(({ courseQuestions }) => courseQuestions(id))
      .then(
        (list) => live && setAll(list.map((q, at) => ({ ...q, code: codeFor(id, "Q", at + 1) }))),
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
  if (playing)
    return (
      <Quiz
        key={playing.title}
        course={id}
        round={playing}
        notes={notes}
        onNote={onNote}
        onNavigate={onNavigate}
        onClose={() => setPlaying(null)}
      />
    );
  return <Rounds all={all} notes={notes} onClear={onClear} onPlay={setPlaying} />;
}

/** The rounds of a set, and one made of what the student got wrong. */
function Rounds({
  all,
  notes,
  onPlay,
  onClear,
}: {
  all: Asked[];
  notes: Notes;
  onPlay: (round: Round) => void;
  onClear: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const rounds = useMemo(
    () =>
      Array.from({ length: Math.ceil(all.length / ROUND) }, (_, i): Round => ({
        title: `Quiz ${i + 1}`,
        questions: all.slice(i * ROUND, (i + 1) * ROUND),
      })),
    [all],
  );
  const missed = all.filter((question) => notes[question.id]?.misses);
  const done = all.filter((question) => notes[question.id]?.done).length;
  const next = rounds.find((round) => round.questions.some((q) => !notes[q.id]?.done));
  return (
    <section aria-label="Quizzes" className="dash-rise grid min-w-0 gap-5 [--dash-delay:120ms]">
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
        {next && (
          <button type="button" className={`${primaryButton} group`} onClick={() => onPlay(next)}>
            {done ? `Go on with ${next.title}` : `Start ${next.title}`}
            <Arrow />
          </button>
        )}
        {missed.length > 0 && (
          <button
            type="button"
            className={quietButton}
            onClick={() =>
              onPlay({
                title: "What you missed",
                questions: missed.slice(0, ROUND * 2),
                anew: true,
              })
            }
          >
            Repeat {missed.length} you missed
          </button>
        )}
        <p className="text-[0.875rem] text-muted tabular-nums">
          {done} of {all.length} answered
        </p>
      </div>
      <ol className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rounds.map((round) => {
          const answered = round.questions.filter((q) => notes[q.id]?.done);
          const clean = answered.filter((q) => !notes[q.id]?.misses).length;
          const topics = [...new Set(round.questions.map((q) => q.moduleTitle))];
          return (
            <li key={round.title} className="min-w-0">
              <button
                type="button"
                onClick={() => onPlay(round)}
                className="dash-lift flex h-full w-full min-w-0 flex-col rounded-2xl border border-line bg-canvas p-5 text-left"
              >
                <span className="flex min-w-0 items-baseline justify-between gap-3">
                  <span className="text-[1.0625rem] font-semibold">{round.title}</span>
                  <span className="shrink-0 font-mono text-[0.75rem] text-muted">
                    {round.questions[0]?.code} to {round.questions.at(-1)?.code.split("-")[1]}
                  </span>
                </span>
                <span className="mt-1.5 text-[0.875rem] text-pretty break-words text-muted">
                  {topics.join(", ")}
                </span>
                <span aria-hidden="true" className="mt-auto flex gap-1 pt-5">
                  {round.questions.map((q) => (
                    <span
                      key={q.id}
                      className={`h-1.5 flex-1 rounded-full ${
                        !notes[q.id]?.done
                          ? "bg-surface-strong"
                          : notes[q.id]?.misses
                            ? "bg-[#d97706]"
                            : "bg-success"
                      }`}
                    />
                  ))}
                </span>
                <span className="mt-2 text-[0.8125rem] text-muted tabular-nums">
                  {answered.length === 0
                    ? `${round.questions.length} questions`
                    : `${answered.length} of ${round.questions.length} answered, ${clean} at the first try`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {Object.keys(notes).length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.8125rem]">
          {asking ? (
            <>
              <span>Clear every answer of this set?</span>
              <button
                type="button"
                className="font-semibold text-signal underline-offset-4 hover:underline"
                onClick={() => {
                  onClear();
                  setAsking(false);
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
    </section>
  );
}

/** One round, a question at a time, then a score with the answers that need another look. */
function Quiz({
  course,
  round,
  notes,
  onNote,
  onNavigate,
  onClose,
}: {
  course: DeskCourseId;
  round: Round;
  notes: Notes;
  onNote: (question: string, right: boolean) => void;
  onNavigate: (route: DeskRoute) => void;
  onClose: () => void;
}) {
  // A quiz that was left goes on at its first open question, with what was answered before. One
  // that's finished, or made of what was missed, begins anew.
  const [before] = useState(() => {
    const answered = round.questions.filter((q) => notes[q.id]?.done);
    return round.anew || answered.length === round.questions.length ? [] : answered;
  });
  const [at, setAt] = useState(() => round.questions.findIndex((q) => !before.includes(q)));
  /** By question: right at the first try, or not; missing while it's open. */
  const [marks, setMarks] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(before.map((q) => [q.id, !notes[q.id]?.misses])),
  );
  const [solved, setSolved] = useState<ReadonlySet<string>>(() => new Set(before.map((q) => q.id)));
  const [run, setRun] = useState(0);
  const top = useRef<HTMLElement>(null);
  const now = round.questions[at];
  const right = Object.values(marks).filter(Boolean).length;
  const go = (to: number) => {
    setAt(to);
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "nearest" });
    });
  };
  const mark = (question: Asked, good: boolean) => {
    setMarks((all) => (question.id in all ? all : { ...all, [question.id]: good }));
    if (good) setSolved((set) => new Set(set).add(question.id));
    onNote(question.id, good);
  };

  if (!now) {
    const again = round.questions.filter((q) => !marks[q.id]);
    const share = right / round.questions.length;
    return (
      <section
        ref={top}
        tabIndex={-1}
        aria-label="Your score"
        className="ai-rise min-w-0 rounded-2xl border border-line p-5 outline-none sm:p-8"
      >
        <p className="text-[0.875rem] text-muted">{round.title}</p>
        <h2 className="mt-1 text-[1.75rem] font-semibold tabular-nums">
          {right} of {round.questions.length} at the first try
        </h2>
        <p className="mt-2 text-[0.9375rem] text-muted">
          {share === 1
            ? "All of them. Take the next quiz while it's warm."
            : share >= 0.7
              ? "Good. Read up on the ones below and you're ready for the tasks."
              : "Read the lessons below again, then repeat this quiz tomorrow."}
        </p>
        {again.length > 0 && (
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {again.map((question) => {
              const to: DeskRoute = { tab: "learn", course, view: `m${question.module}` };
              return (
                <li key={question.id} className="grid min-w-0 gap-1 py-3 sm:grid-cols-[5rem_1fr]">
                  <span className="font-mono text-[0.8125rem] leading-6 text-muted">
                    {question.code}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.9375rem] break-words">
                      <RichText text={question.block.question.split("\n")[0] ?? ""} />
                    </span>
                    <a
                      href={searchFor(to)}
                      onClick={(event) => {
                        if (!plainClick(event)) return;
                        event.preventDefault();
                        onNavigate(to);
                      }}
                      className="text-[0.8125rem] font-medium text-signal underline-offset-4 hover:underline"
                    >
                      Revise: {question.moduleTitle}
                    </a>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={primaryButton} onClick={onClose}>
            All quizzes
          </button>
          <button
            type="button"
            className={quietButton}
            onClick={() => {
              setMarks({});
              setSolved(new Set());
              setRun((n) => n + 1);
              go(0);
            }}
          >
            Take it again
          </button>
        </div>
      </section>
    );
  }

  const answered = now.id in marks && (solved.has(now.id) || now.block.type === "written");
  return (
    <section
      ref={top}
      tabIndex={-1}
      aria-label={`${round.title}, question ${at + 1} of ${round.questions.length}`}
      className="mx-auto w-full max-w-[46rem] min-w-0 scroll-mt-28 outline-none"
    >
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-[0.875rem] font-medium text-muted hover:text-ink"
        >
          Leave quiz
        </button>
        <div aria-hidden="true" className="flex min-w-0 flex-1 gap-1">
          {round.questions.map((question, i) => (
            <span
              key={question.id}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                question.id in marks
                  ? marks[question.id]
                    ? "bg-success"
                    : "bg-[#d97706]"
                  : i === at
                    ? "bg-ink"
                    : "bg-surface-strong"
              }`}
            />
          ))}
        </div>
        <p className="shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums">
          {at + 1}/{round.questions.length}
        </p>
      </div>
      <div key={`${now.id}-${run}`} className="ai-rise mt-5 min-w-0">
        <p className="mb-2 flex min-w-0 flex-wrap justify-between gap-x-4 text-[0.8125rem] text-muted">
          <span className="font-mono">{now.code}</span>
          <span className="min-w-0 break-words">{now.moduleTitle}</span>
        </p>
        {now.block.type === "check" ? (
          <CheckQuestion
            id={now.id}
            question={now.block.question}
            options={now.block.options}
            answer={now.block.answer}
            why={now.block.why}
            onPick={(good) => mark(now, good)}
            onCorrect={() => undefined}
          />
        ) : (
          <WrittenQuestion block={now.block} onAnswered={() => mark(now, true)} />
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className={quietButton}
          disabled={at === 0}
          onClick={() => go(at - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className={`${answered ? primaryButton : quietButton} group`}
          onClick={() => go(at + 1)}
        >
          {at + 1 === round.questions.length ? "See my score" : answered ? "Next" : "Skip"}
          <Arrow />
        </button>
      </div>
    </section>
  );
}
