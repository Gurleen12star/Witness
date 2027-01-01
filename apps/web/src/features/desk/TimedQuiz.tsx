import { rememberQuestion } from "@/features/revision/store";
import type { DeskCourseId } from "@witness/shared";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Ring } from "@/features/dashboard/parts";
import { QuestionText } from "@/features/workspace/blocks/QuestionText";
import { RichText } from "@/features/workspace/blocks/RichText";
import { timeText } from "./levels";
import type { DeskRoute } from "./model";
import { Arrow } from "./parts";
import { reportOf, type Marked } from "./quiz-report";
import { noteQuiz, type QuizNote } from "./quiz-store";
import { Go } from "./RolePathView";
import { primaryButton, quietButton } from "./styles";
import { TrendLine } from "./TrendLine";
import type { Choice } from "./use-choices";

export type QuizSize = { questions: number; minutes: number };

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** A set's questions with one right option, in a new order for every quiz. */
function draw(all: readonly Choice[], count: number): Choice[] {
  const pool = [...all];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const at = Math.floor(Math.random() * (i + 1));
    const [a, b] = [pool[i], pool[at]];
    if (a && b) [pool[i], pool[at]] = [b, a];
  }
  return pool.slice(0, count);
}

/** A quiz on the clock: nothing is marked until it's handed in, then everything is explained. */
export function TimedQuiz({
  course,
  title,
  all,
  size,
  history,
  onDone,
  onClose,
  onNavigate,
}: {
  course: DeskCourseId;
  title: string;
  all: readonly Choice[];
  size: QuizSize;
  history: readonly QuizNote[];
  onDone: (notes: QuizNote[]) => void;
  onClose: () => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [questions] = useState(() => draw(all, size.questions));
  const total = size.minutes * 60;
  const [ends] = useState(() => Date.now() + total * 1000);
  const [left, setLeft] = useState(total);
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<{ list: Marked[]; used: number } | null>(null);
  // Seconds spent on each question, counted while it's the one on screen.
  const spent = useRef<Record<string, number>>({});
  const top = useRef<HTMLElement>(null);
  const now = questions[at];

  const finish = () => {
    if (marked) return;
    const used = Math.min(total, total - Math.max(0, Math.round((ends - Date.now()) / 1000)));
    const list = questions.map((question): Marked => {
      const answer = chosen[question.id];
      const block = question.block;
      return {
        question,
        code: question.code,
        chosen: answer ?? null,
        right: answer !== undefined && block.type === "check" && answer === block.answer,
        seconds: spent.current[question.id] ?? 0,
      };
    });
    for (const { question, right } of list)
      if (!right && question.block.type === "check")
        rememberQuestion({ ...question.block, id: question.id });
    setMarked({ list, used });
    const right = list.filter((entry) => entry.right).length;
    onDone(
      noteQuiz(course, {
        at: new Date().toISOString(),
        right,
        of: list.length,
        seconds: used,
      })[course] ?? [],
    );
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    });
  };
  const finishNow = useRef(finish);
  const current = useRef<string | undefined>(undefined);
  useEffect(() => {
    finishNow.current = finish;
    current.current = now?.id;
  });
  useEffect(() => {
    if (marked) return;
    // From the end time, not by counting: a sleeping tab doesn't stop the clock.
    const timer = window.setInterval(() => {
      const rest = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      setLeft(rest);
      const id = current.current;
      if (id) spent.current[id] = (spent.current[id] ?? 0) + 1;
      if (rest === 0) finishNow.current();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ends, marked]);

  if (marked)
    return (
      <section
        ref={top}
        tabIndex={-1}
        aria-label="Your report"
        className="scroll-mt-28 outline-none"
      >
        <Report
          course={course}
          title={title}
          marked={marked.list}
          size={size}
          used={marked.used}
          history={history}
          onClose={onClose}
          onNavigate={onNavigate}
        />
      </section>
    );
  if (!now || now.block.type !== "check") return null;
  const answered = questions.filter((question) => chosen[question.id] !== undefined).length;
  const go = (to: number) => {
    setAt(to);
    requestAnimationFrame(() => top.current?.focus({ preventScroll: true }));
  };
  const block = now.block;
  return (
    <section
      ref={top}
      tabIndex={-1}
      aria-label={`${title}, question ${at + 1} of ${questions.length}`}
      className="mx-auto grid w-full max-w-[52rem] min-w-0 scroll-mt-28 gap-5 outline-none"
    >
      <div className="sticky top-[6.75rem] z-20 -mx-1 flex min-w-0 items-center justify-between gap-3 rounded-xl border border-line bg-canvas/95 px-4 py-2.5 backdrop-blur md:top-16">
        <p className="min-w-0 truncate text-[0.9375rem] font-semibold">{title}</p>
        <span className="flex shrink-0 items-center gap-3">
          <span
            role="timer"
            className={`text-[1.0625rem] font-semibold tabular-nums ${left <= 60 ? "sim-low text-signal" : ""}`}
          >
            <span className="sr-only">Time left </span>
            {clock(left)}
          </span>
          <button type="button" className={primaryButton} onClick={finish}>
            Hand in
          </button>
        </span>
      </div>
      <nav aria-label="Questions" className="flex min-w-0 flex-wrap gap-1.5">
        {questions.map((question, i) => (
          <button
            key={question.id}
            type="button"
            aria-current={i === at ? "step" : undefined}
            aria-label={`Question ${i + 1}${chosen[question.id] === undefined ? "" : ", answered"}`}
            onClick={() => go(i)}
            className={`grid size-9 place-items-center rounded-lg border text-[0.8125rem] font-medium tabular-nums transition-colors hover:border-ink aria-[current=step]:border-ink aria-[current=step]:ring-1 aria-[current=step]:ring-ink ${
              chosen[question.id] === undefined
                ? "border-line-strong"
                : "border-signal/60 bg-signal-soft"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <div
        key={now.id}
        className="ai-rise min-w-0 rounded-2xl border border-line bg-canvas p-5 sm:p-7"
      >
        <p className="text-[0.8125rem] text-muted">
          Question {at + 1} of {questions.length}
        </p>
        <div className="mt-2 text-[1.125rem] leading-relaxed font-medium break-words">
          <QuestionText text={block.question} />
        </div>
        <div role="radiogroup" aria-label="Your answer" className="mt-5 grid gap-2.5">
          {block.options.map((option, i) => {
            const on = chosen[now.id] === i;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setChosen((all) => ({ ...all, [now.id]: i }))}
                className={`flex min-h-12 min-w-0 items-center gap-3 rounded-xl border px-4 py-3 text-left text-[0.9375rem] transition-colors hover:border-ink ${on ? "border-signal bg-signal-soft" : "border-line-strong"}`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-signal" : "border-line-strong"}`}
                >
                  {on && <span className="size-2.5 rounded-full bg-signal" />}
                </span>
                <span className="min-w-0 break-words">
                  <RichText text={option} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className={quietButton}
          disabled={at === 0}
          onClick={() => go(at - 1)}
        >
          Back
        </button>
        <span role="status" className="text-[0.8125rem] text-muted tabular-nums">
          {answered} of {questions.length} answered
        </span>
        {at < questions.length - 1 ? (
          <button type="button" className={`${primaryButton} group`} onClick={() => go(at + 1)}>
            Next
            <Arrow />
          </button>
        ) : (
          <button type="button" className={primaryButton} onClick={finish}>
            Hand in
          </button>
        )}
      </div>
    </section>
  );
}

/** What went right, what didn't and why, by topic and by pace, with the way back into the lessons. */
function Report({
  course,
  title,
  marked,
  size,
  used,
  history,
  onClose,
  onNavigate,
}: {
  course: DeskCourseId;
  title: string;
  marked: readonly Marked[];
  size: QuizSize;
  used: number;
  history: readonly QuizNote[];
  onClose: () => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const report = useMemo(() => reportOf(marked, size.minutes, used), [marked, size.minutes, used]);
  const [show, setShow] = useState<"missed" | "all">(report.right === report.of ? "all" : "missed");
  const share = report.right / Math.max(1, report.of);
  const list = marked.filter((entry) => show === "all" || !entry.right);
  return (
    <div className="grid min-w-0 gap-6">
      <div className="dash-rise grid min-w-0 gap-6 rounded-2xl border border-line bg-canvas p-5 sm:p-7 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
        <Ring share={share} size={128} label="Score" />
        <div className="min-w-0">
          <p className="text-[0.875rem] text-muted">{title}</p>
          <h2 className="mt-1 text-[1.75rem] leading-tight font-semibold tabular-nums">
            {report.right} of {report.of} right
          </h2>
          <p className="mt-1 text-[0.9375rem] text-muted tabular-nums">
            {timeText(Math.max(1, used))} of {size.minutes} minutes,{" "}
            {Math.round(used / Math.max(1, report.of))} seconds a question
          </p>
          <ul className="mt-4 grid gap-2">
            {report.advice.map((line) => (
              <li key={line} className="flex min-w-0 gap-2.5 text-[0.9375rem]">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-signal"
                />
                <span className="min-w-0 text-pretty">{line}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={primaryButton} onClick={onClose}>
              Take another
            </button>
            {report.weak[0] && (
              <Go
                to={{ tab: "learn", course, view: `m${report.weak[0].module}` }}
                onNavigate={onNavigate}
                className={quietButton}
              >
                Revise {report.weak[0].title}
              </Go>
            )}
          </div>
        </div>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="by-topic"
          className="dash-rise min-w-0 rounded-2xl border border-line bg-canvas p-5 [--dash-delay:80ms] sm:p-6"
        >
          <h3 id="by-topic" className="text-[1.0625rem] font-semibold">
            Topic by topic
          </h3>
          <ul className="mt-4 grid gap-3.5">
            {report.topics.map((topic, i) => (
              <li key={topic.module} className="min-w-0">
                <span className="flex min-w-0 items-baseline justify-between gap-3 text-[0.875rem]">
                  <span className="min-w-0 truncate">{topic.title}</span>
                  <span className="shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums">
                    {topic.right}/{topic.of}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1.5 block h-2 rounded-full bg-surface-strong"
                >
                  <span
                    className={`fx-grow-x block h-full rounded-full ${topic.right / topic.of >= 0.6 ? "bg-success" : "bg-signal"}`}
                    style={
                      {
                        width: `${Math.max(3, (topic.right / topic.of) * 100)}%`,
                        "--i": i,
                      } as CSSProperties
                    }
                  />
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-labelledby="your-trend"
          className="dash-rise min-w-0 rounded-2xl border border-line bg-canvas p-5 [--dash-delay:140ms] sm:p-6"
        >
          <h3 id="your-trend" className="text-[1.0625rem] font-semibold">
            Your quizzes on this set
          </h3>
          <TrendLine
            points={history.map((note) => ({
              label: note.at,
              value: Math.round((note.right / note.of) * 100),
            }))}
          />
        </section>
      </div>

      <section aria-labelledby="each-one" className="grid min-w-0 gap-4">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <h3 id="each-one" className="text-[1.125rem] font-semibold">
            Every answer, explained
          </h3>
          <div role="group" aria-label="Show" className="flex gap-1 rounded-lg bg-surface p-1">
            {(
              [
                ["missed", `Missed (${report.of - report.right})`],
                ["all", `All (${report.of})`],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={show === value}
                onClick={() => setShow(value)}
                className={`h-8 rounded-md px-3 text-[0.8125rem] font-medium ${show === value ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {list.length === 0 && <p className="text-[0.9375rem] text-muted">Nothing missed.</p>}
        <ol className="grid min-w-0 gap-3">
          {list.map(({ question, code, chosen, right, seconds }) => {
            const block = question.block;
            if (block.type !== "check") return null;
            const best = block.options[block.answer];
            return (
              <li
                key={question.id}
                className={`min-w-0 rounded-2xl border bg-canvas p-5 ${right ? "border-success/40" : "border-signal/50"}`}
              >
                <p className="flex flex-wrap gap-x-3 text-[0.8125rem] text-muted">
                  <span className={`font-semibold ${right ? "text-success" : "text-signal"}`}>
                    {right ? "Right" : chosen === null ? "Left open" : "Not right"}
                  </span>
                  <span className="font-mono">{code}</span>
                  <span className="tabular-nums">{timeText(Math.max(1, seconds))}</span>
                  <span>{question.moduleTitle}</span>
                </p>
                <div className="mt-2 font-medium break-words">
                  <QuestionText text={block.question} />
                </div>
                {!right && chosen !== null && (
                  <p className="mt-2 text-[0.9375rem] break-words text-muted">
                    You chose: <RichText text={block.options[chosen] ?? ""} />
                  </p>
                )}
                <p className="mt-2 text-[0.9375rem] break-words">
                  <span className="font-semibold">
                    <RichText text={best ?? ""} />
                  </span>
                </p>
                <p className="mt-1 text-[0.9375rem] text-pretty break-words text-muted">
                  <RichText text={block.why} />
                </p>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
