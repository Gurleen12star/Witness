import type { PublicTask, TaskProgress } from "@witness/content";
import type { ReactNode } from "react";
import { LessonBlocks } from "./blocks/LessonBlocks";
import { Difficulty } from "./Difficulty";
import { ExampleCards, TestCases } from "./statement/StatementParts";

type Props = {
  task: PublicTask;
  progress: TaskProgress;
  /** Hints, results and the submit button, added by the task's controls. */
  children?: ReactNode;
  /** How the pattern moves through the examples. */
  visual?: ReactNode;
};

/** A task's statement: what to build, examples, and the tests it's checked against. */
export function TaskPanel({ task, progress, children, visual }: Props) {
  return (
    <article aria-labelledby="task-title" className="@container min-w-0">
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
      <h2 className="sr-only">Problem</h2>
      <div className="statement">
        <LessonBlocks
          blocks={task.statement}
          answered={new Set()}
          onAnswered={() => undefined}
          onTry={() => undefined}
        />
      </div>

      {visual}
      <ExampleCards examples={task.examples} />
      <TestCases checks={task.visibleChecks} />
      {children}
    </article>
  );
}
