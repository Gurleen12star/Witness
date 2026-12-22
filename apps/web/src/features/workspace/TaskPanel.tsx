import type { PublicTask, TaskProgress } from "@witness/content";
import type { ReactNode } from "react";
import { LessonBlocks } from "./blocks/LessonBlocks";
import { Difficulty } from "./CourseDrawer";

type Props = {
  task: PublicTask;
  progress: TaskProgress;
  /** Hints, results and the submit button, added by the task's controls. */
  children?: ReactNode;
};

/** A task's statement: what to build, examples, and the tests it's checked against. */
export function TaskPanel({ task, progress, children }: Props) {
  return (
    <article aria-labelledby="task-title" className="min-w-0">
      <header className="mb-5">
        <h1
          id="task-title"
          tabIndex={-1}
          className="text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-balance text-ink outline-none"
        >
          {task.title}
        </h1>
        <ul aria-label="About this task" className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <li className={`task-chip task-chip-${task.difficulty}`}>
            <span className="sr-only">Difficulty: </span>
            <Difficulty level={task.difficulty} />
          </li>
          <li className="task-chip">{task.points} points</li>
          {task.flowchartRequired && <li className="task-chip">Flowchart needed</li>}
          {(task.tags ?? []).slice(0, 4).map((tag) => (
            <li key={tag} className="task-chip">
              {tag}
            </li>
          ))}
          {progress.solved && (
            <li className="task-chip task-chip-solved">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
              Solved, {progress.bestPoints} points
            </li>
          )}
        </ul>
      </header>
      <LessonBlocks
        blocks={task.statement}
        answered={new Set()}
        onAnswered={() => undefined}
        onTry={() => undefined}
      />

      {task.examples.length > 0 && (
        <section aria-labelledby="examples-title" className="mt-5">
          <h2 id="examples-title" className="sr-only">
            Examples
          </h2>
          <div className="mt-2 grid gap-3">
            {task.examples.map((example, index) => (
              <div key={index} className="min-w-0">
                <p className="text-[0.8125rem] font-semibold text-ink">Example {index + 1}</p>
                <dl className="task-example mt-1.5 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 font-mono text-[0.8125rem]">
                  <dt className="font-sans font-semibold text-ink">Input</dt>
                  <dd className="break-words whitespace-pre-wrap text-ink/85">{example.input}</dd>
                  <dt className="font-sans font-semibold text-ink">Output</dt>
                  <dd className="break-words whitespace-pre-wrap text-ink/85">{example.output}</dd>
                  {example.explanation && (
                    <>
                      <dt className="font-sans font-semibold text-ink">Why</dt>
                      <dd className="font-sans break-words text-ink/75">{example.explanation}</dd>
                    </>
                  )}
                </dl>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="tests-title" className="mt-5">
        <h2 id="tests-title" className="text-[0.875rem] font-semibold text-ink">
          Tests
        </h2>
        <p className="mt-0.5 text-[0.8125rem] text-muted">
          Run checks your code against these. Submit adds hidden tests too.
        </p>
        <ol className="mt-2 grid gap-1.5">
          {task.visibleChecks.map((check, index) => (
            <li
              key={check.label}
              className="flex min-w-0 items-start gap-2.5 rounded-lg border border-line bg-surface/60 px-3 py-2 text-[0.875rem] text-ink/90"
            >
              <span
                aria-hidden="true"
                className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-canvas font-mono text-[0.6875rem] text-muted ring-1 ring-line"
              >
                {index + 1}
              </span>
              <span className="min-w-0 break-words">{check.label}</span>
            </li>
          ))}
        </ol>
      </section>
      {children}
    </article>
  );
}
