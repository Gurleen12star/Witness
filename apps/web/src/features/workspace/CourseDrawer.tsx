import type { CourseOutline, PlacementView, Workspace } from "@witness/content";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

import { courseShare, locate, testState, type View } from "./progress";
import { paceLabel } from "./pace";
import { SetupCard } from "./SetupCard";
import type { LearnSource } from "./source";

const GitHubCard = lazy(() =>
  import("./GitHubCard").then((module) => ({ default: module.GitHubCard })),
);

type Props = {
  open: boolean;
  onClose: () => void;
  workspace: Workspace;
  current: View | null;
  onOpen: (view: View) => void;
  /** For the GitHub card; without one, no card. */
  source?: LearnSource | undefined;
};

/**
 * The course map, behind the menu button: every course on the student's path, its levels and
 * modules, with what's done, what's open and what's coming. A modal dialog: focus stays inside
 * until it closes, and Escape closes it.
 */
export function CourseDrawer({ open, onClose, workspace, current, onOpen, source }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const here = current ? locate(workspace.courses, current) : undefined;
  const hereCourse = here?.course.id ?? null;
  const [expanded, setExpanded] = useState<string | null>(
    hereCourse ?? workspace.courses[0]?.id ?? null,
  );
  // Moving to another course opens it in the map (adjusted while rendering, not after).
  const [shownFor, setShownFor] = useState(hereCourse);
  if (hereCourse !== shownFor) {
    setShownFor(hereCourse);
    if (hereCourse) setExpanded(hereCourse);
  }

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      const here = element.querySelector<HTMLElement>("[aria-current='page']");
      (here ?? element.querySelector<HTMLElement>("nav button"))?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  return (
    // A click on the backdrop closes the map; keyboards close it with Escape, built into dialogs.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-labelledby="drawer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      className="drawer m-0 h-dvh max-h-none w-[min(24rem,100vw)] max-w-none border-r border-line bg-canvas p-0 text-ink backdrop:bg-black/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <h2 id="drawer-title" className="text-[1rem] font-semibold">
            Your courses
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the course map"
            className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        <nav
          aria-label="Courses"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3"
        >
          <SetupCard workspace={workspace} />
          {source && open && (
            <Suspense fallback={null}>
              <GitHubCard source={source} />
            </Suspense>
          )}
          <ol className="grid gap-1">
            {workspace.courses.map((course, index) => (
              <CourseItem
                key={course.id}
                course={course}
                step={index + 1}
                expanded={expanded === course.id}
                onToggle={() => setExpanded(expanded === course.id ? null : course.id)}
                progress={workspace.progress}
                placement={workspace.placements.find((entry) => entry.courseId === course.id)}
                pace={workspace.setup.paces[course.id]}
                level={workspace.setup.level}
                current={current}
                onOpen={(view) => {
                  onOpen(view);
                  onClose();
                }}
              />
            ))}
          </ol>
        </nav>
      </div>
    </dialog>
  );
}

function CourseItem({
  course,
  step,
  expanded,
  onToggle,
  progress,
  placement,
  pace,
  level: studentLevel,
  current,
  onOpen,
}: {
  course: CourseOutline;
  pace: Workspace["setup"]["paces"][string] | undefined;
  level: Workspace["setup"]["level"];
  step: number;
  expanded: boolean;
  onToggle: () => void;
  progress: Workspace["progress"];
  placement: PlacementView | undefined;
  current: View | null;
  onOpen: (view: View) => void;
}) {
  const share = courseShare(course, progress);
  const testedOut = placement?.testedOut ?? false;
  const written = course.levels.some((level) => level.modules.some((module) => module.ready));
  const panel = `course-${course.id}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panel}
        onClick={onToggle}
        className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-surface"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong font-mono text-[0.75rem] text-muted">
          {step}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-medium">{course.title}</span>
          <span className="block text-[0.75rem] text-muted">
            {!written
              ? "Coming soon"
              : testedOut
                ? "Tested out"
                : `${Math.round(share * 100)}% done${paceLabel(pace) ? ` · ${paceLabel(pace)}` : ""}`}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`size-4 shrink-0 text-muted transition-transform ${expanded ? "rotate-90" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M6 3.5 10.5 8 6 12.5" />
        </svg>
      </button>
      <div id={panel} hidden={!expanded} className="pb-2 pl-5">
        {placement && (
          <button
            type="button"
            onClick={() => onOpen({ kind: "test", id: placement.testId })}
            aria-current={current?.id === placement.testId ? "page" : undefined}
            className="mt-2 flex w-full items-center gap-2 rounded-md border border-dashed border-line-strong px-2 py-1.5 text-left text-[0.8125rem] hover:border-ink aria-[current=page]:bg-signal-soft"
          >
            <TestIcon />
            <span className="min-w-0 flex-1">
              Placement test
              <span className="block text-[0.75rem] text-muted">
                {placement.status === "done" && placement.score
                  ? `${Math.round((placement.score.points / Math.max(1, placement.score.max)) * 100)}% · ${placement.testedOut ? "tested out" : `${placement.skippedModules.length} module${placement.skippedModules.length === 1 ? "" : "s"} skipped`}`
                  : placement.status === "running"
                    ? "Under way"
                    : `${placement.minutes} min · skip what you know`}
              </span>
            </span>
          </button>
        )}
        {course.levels.map((level) => {
          const test = testState(level);
          return (
            <details
              key={level.id}
              open={levelOpen(level, course, studentLevel, progress, current)}
              aria-label={`${course.title}, ${level.title}`}
              className="group mt-2 border-l border-line pl-3"
            >
              <summary className="flex cursor-pointer list-none items-center gap-1.5 py-1 text-[0.75rem] font-semibold text-muted marker:hidden hover:text-ink [&::-webkit-details-marker]:hidden">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="size-3 transition-transform group-open:rotate-90"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <path d="M6 3.5 10.5 8 6 12.5" />
                </svg>
                {level.title}
              </summary>
              <ol className="grid gap-0.5">
                {level.modules.map((module) => (
                  <li key={module.id}>
                    <p
                      className={`flex items-baseline gap-2 py-1 text-[0.875rem] ${module.ready ? "font-medium text-ink" : "text-muted"}`}
                    >
                      <span className="font-mono text-[0.75rem] text-muted">{module.number}</span>
                      <span className="min-w-0 flex-1 break-words">{module.title}</span>
                      {progress.skipped.includes(module.id) && (
                        <span className="shrink-0 rounded-full bg-success-soft px-2 text-[0.6875rem] font-medium text-success">
                          Skipped
                        </span>
                      )}
                      {!module.ready && (
                        <span className="shrink-0 rounded-full bg-surface px-2 text-[0.6875rem] text-muted">
                          Soon
                        </span>
                      )}
                    </p>
                    {module.ready && (
                      <ul className="mb-1 grid gap-0.5 pl-5">
                        {module.lessonIds.map((id) => (
                          <Entry
                            key={id}
                            label={course.titles[id] ?? id}
                            kind="lesson"
                            state={progress.lessons.includes(id) ? "done" : "open"}
                            current={current?.id === id}
                            onOpen={() => onOpen({ kind: "lesson", id })}
                          />
                        ))}
                        {module.taskIds.map((id) => {
                          const solved = progress.tasks[id]?.solved;
                          return (
                            <Entry
                              key={id}
                              label={course.titles[id] ?? id}
                              difficulty={course.difficulties[id]}
                              kind="task"
                              state={solved ? "done" : "open"}
                              points={progress.tasks[id]?.points}
                              current={current?.id === id}
                              onOpen={() => onOpen({ kind: "task", id })}
                            />
                          );
                        })}
                      </ul>
                    )}
                  </li>
                ))}
                <li className="mt-1">
                  <button
                    type="button"
                    onClick={() => onOpen({ kind: "test", id: level.test.id })}
                    aria-current={current?.id === level.test.id ? "page" : undefined}
                    className="flex w-full items-center gap-2 rounded-md bg-surface px-2 py-1.5 text-left text-[0.8125rem] hover:bg-surface-strong aria-[current=page]:bg-signal-soft"
                  >
                    <TestIcon />
                    <span className="min-w-0 flex-1">
                      {level.test.title}
                      <span className="block text-[0.75rem] text-muted">
                        {test === "soon"
                          ? "Coming soon"
                          : `${level.test.minutes} min · ${level.test.passMark}% to pass`}
                      </span>
                    </span>
                  </button>
                </li>
              </ol>
            </details>
          );
        })}
      </div>
    </li>
  );
}

/**
 * Which levels of a course the map shows open: a beginner sees the first level, and the next
 * opens as the one before it is done; someone further on sees the next level too. Whatever holds
 * the current lesson is always open.
 */
function levelOpen(
  level: CourseOutline["levels"][number],
  course: CourseOutline,
  student: Workspace["setup"]["level"],
  progress: Workspace["progress"],
  current: View | null,
): boolean {
  if (current && locate([course], current)?.level.id === level.id) return true;
  const index = course.levels.findIndex((entry) => entry.id === level.id);
  if (index <= 0) return true;
  const before = course.levels[index - 1];
  const finished =
    before !== undefined &&
    before.modules.some((module) => module.ready) &&
    before.modules
      .filter((module) => module.ready)
      .every(
        (module) =>
          progress.skipped.includes(module.id) ||
          module.taskIds.every((id) => progress.tasks[id]?.solved),
      );
  if (finished) return true;
  if (student === "advanced") return true;
  return student === "fast_track" && index === 1;
}

function Entry({
  label,
  kind,
  difficulty,
  state,
  points,
  current,
  onOpen,
}: {
  label: string;
  kind: "lesson" | "task";
  difficulty?: "easy" | "medium" | "hard" | undefined;
  state: "done" | "open";
  points?: number | undefined;
  current: boolean;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={current ? "page" : undefined}
        className={`flex min-h-9 w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[0.8125rem] transition-colors ${
          current ? "bg-signal-soft text-ink" : "text-ink/85 hover:bg-surface"
        }`}
      >
        <StatusIcon state={state} kind={kind} />
        <span className="min-w-0 flex-1 break-words">{label}</span>
        {difficulty && <Difficulty level={difficulty} />}
        {state === "done" && <span className="sr-only">(done)</span>}
        {kind === "task" && points !== undefined && points > 0 && (
          <span className="shrink-0 font-mono text-[0.6875rem] text-muted">{points}</span>
        )}
      </button>
    </li>
  );
}

function StatusIcon({ state, kind }: { state: "done" | "open"; kind: "lesson" | "task" }) {
  if (state === "done") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-4 shrink-0 text-success"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="8" cy="8" r="6.5" />
        <path d="m5.2 8.2 1.9 1.9 3.7-4" />
      </svg>
    );
  }
  return kind === "lesson" ? (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M2.5 3.5h4a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 0-1.5-1.5h-4zM13.5 3.5h-4A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5h4z" />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5.5 5-3 3 3 3M10.5 5l3 3-3 3" />
    </svg>
  );
}

const DIFFICULTY_STYLE = {
  easy: "text-success",
  medium: "text-code-number",
  hard: "text-signal",
} as const;

/** Easy, medium or hard, in words and colour. */
export function Difficulty({ level }: { level: "easy" | "medium" | "hard" }) {
  return (
    <span className={`shrink-0 text-[0.6875rem] font-medium capitalize ${DIFFICULTY_STYLE[level]}`}>
      {level}
    </span>
  );
}

function TestIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="8" cy="9" r="5.5" />
      <path d="M8 6v3l2 1.5M6.5 1.5h3" />
    </svg>
  );
}
