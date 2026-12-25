import { ALONGSIDE, LAB_CARDS, SIM_CARDS } from "@witness/content";
import type { CSSProperties } from "react";
import { lessonsById, plainClick, searchFor, tasksById, type DeskRoute } from "./model";
import { Arrow, DoneMark } from "./parts";
import { isDone, moduleProgress, partsOf, type Done, type ModuleOf, type PartId } from "./steps";
import { StepLink } from "./StepLink";
import { DIFFICULTY_TONE, primaryButton } from "./styles";

const ICON: Record<PartId, string> = {
  theory:
    "M4 4.5h4.5A1.5 1.5 0 0 1 10 6v10a1.5 1.5 0 0 0-1.5-1.5H4zM16 4.5h-4.5A1.5 1.5 0 0 0 10 6v10a1.5 1.5 0 0 1 1.5-1.5H16z",
  lab: "M8 3.5h4M8.75 3.5v4.2L4.6 14.6A1.3 1.3 0 0 0 5.7 16.5h8.6a1.3 1.3 0 0 0 1.1-1.9L11.25 7.7V3.5M6.6 12h6.8",
  questions:
    "M7.6 7.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.7M10 14.4v.1M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z",
  tasks: "m7.2 6.5-3.7 3.6 3.7 3.6M12.8 6.5l3.7 3.6-3.7 3.6M11.2 5l-2.4 10",
};

export function PartIcon({ id, className = "size-5" }: { id: PartId; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICON[id]} />
    </svg>
  );
}

/** What's inside a module: theory, then its lab, its questions and its tasks, each with its steps. */
export function ModuleSteps({
  module,
  done,
  onNavigate,
}: {
  module: ModuleOf;
  done: Done;
  onNavigate: (route: DeskRoute) => void;
}) {
  const progress = moduleProgress(module, done);
  return (
    <div className="grid min-w-0 gap-5">
      {progress.next && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <StepLink
            step={progress.next}
            onNavigate={onNavigate}
            className={`group ${primaryButton}`}
          >
            {progress.finished ? "Continue" : "Start"}
            <Arrow />
          </StepLink>
          <span className="text-[0.875rem] text-muted tabular-nums">
            {progress.finished} of {progress.total} steps done
          </span>
        </div>
      )}
      <ol className="grid min-w-0">
        {partsOf(module, done).map((part, index, all) => {
          const full = part.finished === part.steps.length;
          return (
            <li
              key={part.id}
              className="module-part relative grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0 sm:gap-x-4"
              data-part={part.id}
              style={{ "--i": index } as CSSProperties}
            >
              {index < all.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-11 bottom-1 left-[1.1875rem] w-0.5 rounded-full ${full ? "bg-[var(--part)]" : "bg-line"}`}
                />
              )}
              <span
                aria-hidden="true"
                className={`module-part-icon grid size-10 place-items-center rounded-xl ${full ? "module-part-full" : ""}`}
              >
                <PartIcon id={part.id} />
              </span>
              <div className="min-w-0">
                <h3 className="flex min-h-10 min-w-0 flex-wrap items-center gap-x-2.5 text-[1rem] font-semibold">
                  {part.title}
                  <span className="text-[0.8125rem] font-normal text-muted">{part.hint}</span>
                  <span className="ml-auto font-mono text-[0.8125rem] font-normal text-muted tabular-nums">
                    <span className="sr-only">Done: </span>
                    {part.finished}/{part.steps.length}
                  </span>
                </h3>
                <ul
                  className={
                    part.id === "tasks"
                      ? "mt-1 grid min-w-0 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]"
                      : "mt-1 grid min-w-0 overflow-hidden rounded-xl border border-line"
                  }
                >
                  {part.steps.map((step) => {
                    const finished = isDone(step, done);
                    const mark = (
                      <DoneMark done={finished} label={finished ? "Done" : "Not done yet"} />
                    );
                    const task = step.kind === "task" ? tasksById.get(step.id) : undefined;
                    const lesson = step.kind === "lesson" ? lessonsById.get(step.id) : undefined;
                    if (part.id === "tasks")
                      return (
                        <li key={step.id} className="min-w-0">
                          <StepLink
                            step={step}
                            onNavigate={onNavigate}
                            className="ai-lift group flex h-full min-w-0 flex-col gap-2 rounded-xl border border-line p-3.5 hover:border-line-strong"
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[0.8125rem] font-semibold capitalize ${task ? DIFFICULTY_TONE[task.difficulty] : ""}`}
                              >
                                {task?.difficulty}
                              </span>
                              {mark}
                            </span>
                            <span className="text-[0.9375rem] leading-snug font-medium break-words">
                              {task?.title ?? "Problem"}
                            </span>
                          </StepLink>
                        </li>
                      );
                    return (
                      <li key={step.id} className="min-w-0 border-t border-line first:border-t-0">
                        <StepLink
                          step={step}
                          onNavigate={onNavigate}
                          className="group flex min-w-0 items-center gap-3 px-3.5 py-3 transition-colors hover:bg-surface"
                        >
                          {mark}
                          <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug break-words">
                            {lesson?.title ?? "Lesson"}
                          </span>
                          {lesson && (
                            <span className="shrink-0 text-[0.8125rem] whitespace-nowrap text-muted">
                              {lesson.minutes} min
                            </span>
                          )}
                        </StepLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
      <Alongside id={module.id} onNavigate={onNavigate} />
    </div>
  );
}

/** Visualizations and rounds that go with a module. */
function Alongside({ id, onNavigate }: { id: string; onNavigate: (route: DeskRoute) => void }) {
  const found = ALONGSIDE[id];
  if (!found) return null;
  const links = [
    ...found.labs.flatMap((lab) => {
      const card = LAB_CARDS.find((entry) => entry.id === lab);
      return card
        ? [{ kind: "See it move", title: card.title, to: { tab: "lab", lab } as DeskRoute }]
        : [];
    }),
    ...found.rounds.flatMap((round) => {
      const card = SIM_CARDS.find((entry) => entry.id === round);
      return card
        ? [{ kind: "Repo round", title: card.title, to: { tab: "simulation", round } as DeskRoute }]
        : [];
    }),
  ];
  return (
    <div className="grid min-w-0 gap-2 border-t border-line pt-4">
      <p className="text-[0.8125rem] text-muted">Goes well with this module</p>
      <ul className="flex min-w-0 flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.title} className="min-w-0">
            <a
              href={searchFor(link.to)}
              onClick={(event) => {
                if (!plainClick(event)) return;
                event.preventDefault();
                onNavigate(link.to);
              }}
              className="inline-flex min-h-9 max-w-full flex-wrap items-center gap-x-1.5 rounded-lg border border-line-strong px-3 py-1 text-[0.8125rem] font-medium transition-colors hover:border-ink"
            >
              <span className="text-muted">{link.kind}:</span>
              <span className="min-w-0 break-words">{link.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
