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
      <header className="mb-4">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-muted">
          <Difficulty level={task.difficulty} />
          <span aria-hidden="true">·</span>
          <span>{task.points} points</span>
          {task.flowchartRequired && (
            <>
              <span aria-hidden="true">·</span>
              <span>Flowchart needed</span>
            </>
          )}
          {progress.solved && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-success">Solved, {progress.bestPoints} points</span>
            </>
          )}
        </p>
        <h1
          id="task-title"
          tabIndex={-1}
          className="mt-1 text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-balance text-ink outline-none"
        >
          {task.title}
        </h1>
      </header>
      <LessonBlocks
        blocks={task.statement}
        answered={new Set()}
        onAnswered={() => undefined}
        onTry={() => undefined}
      />

      {task.examples.length > 0 && (
        <section aria-labelledby="examples-title" className="mt-5">
          <h2 id="examples-title" className="text-[0.875rem] font-semibold text-ink">
            Examples
          </h2>
          <div className="mt-2 grid gap-2">
            {task.examples.map((example, index) => (
              <dl
                key={index}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-lg border border-line bg-surface p-3 font-mono text-[0.8125rem]"
              >
                <dt className="text-muted">In</dt>
                <dd className="break-words whitespace-pre-wrap text-ink">{example.input}</dd>
                <dt className="text-muted">Out</dt>
                <dd className="break-words whitespace-pre-wrap text-ink">{example.output}</dd>
                {example.explanation && (
                  <dd className="col-span-2 font-sans text-[0.8125rem] break-words text-muted">
                    {example.explanation}
                  </dd>
                )}
              </dl>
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
        <ul className="mt-2 grid gap-1.5">
          {task.visibleChecks.map((check) => (
            <li
              key={check.label}
              className="flex min-w-0 items-start gap-2 text-[0.875rem] text-ink/90"
            >
              <span
                aria-hidden="true"
                className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-line-strong"
              />
              <span className="min-w-0 break-words">{check.label}</span>
            </li>
          ))}
        </ul>
      </section>
      {children}
    </article>
  );
}
