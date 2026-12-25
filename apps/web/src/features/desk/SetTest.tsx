import { setTestId } from "@witness/content/tests";
import { isDeskCourseId } from "@witness/shared";
import { useState, type CSSProperties } from "react";
import { testPage, type DeskRoute } from "./model";
import { Arrow } from "./parts";
import { loadQuizzes, type QuizNote } from "./quiz-store";
import { primaryButton } from "./styles";
import { TimedQuiz, type QuizSize } from "./TimedQuiz";
import { TrendLine } from "./TrendLine";
import { useChoices } from "./use-choices";

const SIZES: readonly (QuizSize & { name: string; line: string })[] = [
  { name: "Sprint", questions: 10, minutes: 8, line: "One coffee long. Good for a single topic." },
  { name: "Full quiz", questions: 25, minutes: 20, line: "The usual length of a screening round." },
  { name: "Marathon", questions: 50, minutes: 40, line: "Everything mixed, for the last week." },
];

/** A set as a test: problems in the editor on a clock, or its questions as a timed quiz. */
export function SetTest({
  id,
  title,
  problems,
  questions,
  minutes,
  onNavigate,
}: {
  id: string;
  title: string;
  /** Problems and questions the set has: without any, that kind of test isn't offered. */
  problems: number;
  questions: number;
  /** The clock of the code test. */
  minutes: number;
  onNavigate: (route: DeskRoute) => void;
}) {
  return (
    <div className="grid min-w-0 gap-6">
      {problems > 0 && <CodeTest id={id} title={title} minutes={minutes} />}
      {questions > 0 && isDeskCourseId(id) && (
        <Quizzes id={id} title={title} onNavigate={onNavigate} />
      )}
    </div>
  );
}

function CodeTest({ id, title, minutes }: { id: string; title: string; minutes: number }) {
  return (
    <section
      aria-labelledby="code-test"
      className="dash-rise grid min-w-0 gap-5 rounded-2xl border border-line bg-canvas p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
    >
      <div className="min-w-0">
        <h2 id="code-test" className="text-[1.25rem] font-semibold">
          Three problems, {minutes} minutes
        </h2>
        <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
          Drawn from {title}, in the test room: full screen, no hints, and Witty stays out. Your
          code is graded on hidden tests, and the report shows what passed, which kind of input
          broke it, and what to practise next.
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.875rem] text-muted">
          <li>Part marks for every test passed</li>
          <li>60% to pass</li>
          <li>New problems each time</li>
        </ul>
      </div>
      <a href={testPage(setTestId(id))} className={`${primaryButton} group h-11 px-5`}>
        Open the test room
        <Arrow />
      </a>
    </section>
  );
}

function Quizzes({
  id,
  title,
  onNavigate,
}: {
  id: Parameters<typeof useChoices>[0];
  title: string;
  onNavigate: (route: DeskRoute) => void;
}) {
  const { list, failed } = useChoices(id);
  const [history, setHistory] = useState<QuizNote[]>(() => loadQuizzes()[id] ?? []);
  const [size, setSize] = useState<QuizSize | null>(null);
  if (failed)
    return (
      <p role="alert" className="rounded-2xl border border-line p-5 text-[0.9375rem]">
        The questions couldn't be loaded. Check your connection and open this page again.
      </p>
    );
  if (!list) return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  if (size)
    return (
      <TimedQuiz
        course={id}
        title={`${title} Quiz`}
        all={list}
        size={size}
        history={history}
        onDone={setHistory}
        onClose={() => setSize(null)}
        onNavigate={onNavigate}
      />
    );
  // A set smaller than a quiz gets the shorter ones only, or one with all it has.
  const fits = SIZES.filter((entry) => entry.questions <= list.length);
  const sizes = fits.length
    ? fits
    : [{ ...SIZES[0], name: "Quiz", line: "All of them.", questions: list.length, minutes: 8 }];
  return (
    <section
      aria-labelledby="quiz-test"
      className="dash-rise grid min-w-0 gap-6 rounded-2xl border border-line bg-canvas p-5 [--dash-delay:80ms] sm:p-7"
    >
      <div className="min-w-0">
        <h2 id="quiz-test" className="text-[1.25rem] font-semibold">
          A quiz on the clock
        </h2>
        <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
          Drawn from {list.length} questions, in a new order each time. Nothing is marked until you
          hand it in; then you see your score by topic, where you rushed, and why each answer is
          right.
        </p>
      </div>
      <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sizes.map((entry, i) => (
          <li key={entry.name} className="min-w-0">
            <button
              type="button"
              onClick={() => setSize(entry)}
              className="dash-rise dash-lift group flex h-full w-full min-w-0 flex-col rounded-2xl border border-line bg-canvas p-5 text-left"
              style={{ "--dash-delay": `${140 + i * 70}ms` } as CSSProperties}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-[1.0625rem] font-semibold">{entry.name}</span>
                <span className="font-mono text-[0.8125rem] text-muted tabular-nums">
                  {entry.minutes} min
                </span>
              </span>
              <span className="mt-3 font-mono text-[2rem] leading-none font-semibold tabular-nums">
                {entry.questions}
                <span className="ml-1.5 font-sans text-[0.875rem] font-normal text-muted">
                  questions
                </span>
              </span>
              <span className="mt-3 text-[0.875rem] text-pretty text-muted">{entry.line}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[0.875rem] font-medium text-signal">
                Start the clock
                <Arrow />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {history.length > 0 && (
        <div className="min-w-0 border-t border-line pt-5">
          <h3 className="text-[1rem] font-semibold">Your quizzes on this set</h3>
          <TrendLine
            points={history.map((note) => ({
              label: note.at,
              value: Math.round((note.right / note.of) * 100),
            }))}
          />
        </div>
      )}
    </section>
  );
}
