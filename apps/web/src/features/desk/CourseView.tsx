import { DESK_COURSES_INFO, depthOf, type DeskCourseId, type Course } from "@witness/shared";
import { ALONGSIDE, LAB_CARDS, SIM_CARDS } from "@witness/content";
import { useEffect } from "react";
import { DifficultyLabel, Panel, Pill, Ring } from "@/features/dashboard/parts";
import {
  courseById,
  DEPTH_NAMES,
  lessonsById,
  plainClick,
  searchFor,
  tasksById,
  type DeskRoute,
} from "./model";
import { Arrow, DoneMark } from "./parts";
import {
  isDone,
  moduleProgress,
  partOf,
  partsOf,
  type Done,
  type ModuleOf,
  type Step,
} from "./steps";
import { SaveCourse } from "@/features/offline/SaveCourse";
import { StepLink } from "./StepLink";
import { primaryButton } from "./styles";

/** The way back to the shelf a view was opened from. */
export function BackTo({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-4 transition-transform group-hover:-translate-x-0.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
      </svg>
      {label}
    </button>
  );
}

const LEVEL_NAMES = {
  foundation: { title: "Beginner", lead: "Start here: every idea from zero, in easy words." },
  intermediate: { title: "Intermediate", lead: "How it's done at work, with real tools and data." },
  advanced: { title: "Advanced", lead: "The maths, the hard cases and what research does now." },
} as const;

/**
 * One course, laid out like every course on Witness: where you are at the top, then its levels,
 * and in each level its modules with everything to read, build, answer and solve.
 */
export function CourseView({
  course,
  id,
  view,
  done,
  onNavigate,
}: {
  course: Course;
  id: DeskCourseId;
  /** `m3` scrolls to module 3. */
  view: string | undefined;
  done: Done;
  onNavigate: (route: DeskRoute) => void;
}) {
  const info = DESK_COURSES_INFO[id];
  const modules = course.levels.flatMap((level) => level.modules);
  const ready = modules.filter((module) => module.ready);
  const progress = ready.map((module) => moduleProgress(module, done));
  const finished = progress.reduce((sum, p) => sum + p.finished, 0);
  const total = progress.reduce((sum, p) => sum + p.total, 0);
  const next = progress.find((p) => p.next)?.next;
  const lessons = ready.reduce((sum, module) => sum + module.lessonIds.length, 0);
  const tasks = ready.reduce((sum, module) => sum + module.taskIds.length, 0);

  useEffect(() => {
    if (!view || !/^m\d+$/.test(view)) return;
    // After the page's own jump to its heading.
    const timer = setTimeout(
      () => document.getElementById(view)?.scrollIntoView({ block: "start" }),
      60,
    );
    return () => clearTimeout(timer);
  }, [view]);

  return (
    <div className="grid min-w-0 gap-8">
      <div className="dash-rise">
        <BackTo label="All courses" onBack={() => onNavigate({ tab: "learn" })} />
      </div>
      <Panel className="p-5 sm:p-7" delay={1} label={course.title}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Pill
              tone={finished === total && total > 0 ? "success" : finished ? "signal" : "muted"}
            >
              {finished === total && total > 0
                ? "Finished"
                : finished
                  ? "In progress"
                  : "Not started"}
            </Pill>
            <h1
              tabIndex={-1}
              data-view-heading
              className="mt-3 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance break-words outline-none sm:text-[2rem]"
            >
              {course.title}
            </h1>
            <p className="mt-2 max-w-[60ch] text-[0.9375rem] text-muted">{info.blurb}</p>
            <p className="mt-3 text-[0.875rem] text-muted">
              {modules.length} modules, {lessons} lessons and labs, {tasks} tasks, about{" "}
              {info.hours} hours
            </p>
          </div>
          <Ring share={total ? finished / total : 0} size={84} label={course.title} />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          {next && (
            <StepLink step={next} onNavigate={onNavigate} className={`group ${primaryButton}`}>
              {finished > 0 ? "Continue course" : "Start course"}
              <Arrow />
            </StepLink>
          )}
          <SaveCourse
            id={id}
            title={course.title}
            lessons={ready.flatMap((module) => module.lessonIds)}
          />
          {info.needs.length > 0 && (
            <p className="flex min-w-0 flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
              Take first:
              {info.needs.map((need) => (
                <button
                  key={need}
                  type="button"
                  onClick={() => onNavigate({ tab: "learn", course: need })}
                  className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                >
                  {courseById(need)?.title ?? need}
                </button>
              ))}
            </p>
          )}
        </div>
      </Panel>

      {course.levels.map((level) => (
        <section
          key={level.id}
          aria-labelledby={`level-${level.id}`}
          className="grid min-w-0 gap-4"
        >
          <div className="dash-rise">
            <h2 id={`level-${level.id}`} className="text-[1.25rem] font-semibold">
              {LEVEL_NAMES[level.id].title}
            </h2>
            <p className="mt-0.5 text-[0.875rem] text-muted">{LEVEL_NAMES[level.id].lead}</p>
          </div>
          <ol className="grid min-w-0 gap-4">
            {level.modules.map((module) => (
              <li key={module.id} id={`m${module.number}`} className="min-w-0 scroll-mt-28">
                <ModulePanel module={module} done={done} onNavigate={onNavigate} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** A module with all its steps as rows: what kind each is, how long it takes, and if it's done. */
export function ModulePanel({
  module,
  done,
  onNavigate,
}: {
  module: ModuleOf;
  done: Done;
  onNavigate: (route: DeskRoute) => void;
}) {
  const progress = moduleProgress(module, done);
  const all = progress.total > 0 && progress.finished === progress.total;
  return (
    <Panel as="article" className="p-5" label={module.title}>
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        <span
          aria-hidden="true"
          className={`grid size-9 shrink-0 place-items-center rounded-lg font-mono text-[0.875rem] font-medium tabular-nums ${all ? "bg-success text-on-success" : "bg-surface"}`}
        >
          {module.number}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <h3 className="min-w-0 text-[1.0625rem] leading-snug font-semibold break-words">
              <span className="sr-only">Module {module.number}: </span>
              {module.title}
            </h3>
            {module.ready ? (
              <span className="shrink-0 font-mono text-[0.75rem] leading-6 text-muted tabular-nums">
                {progress.finished}/{progress.total}
              </span>
            ) : (
              <Pill tone="muted">Coming soon</Pill>
            )}
          </div>
          <p className="mt-1 text-[0.875rem] text-pretty text-muted">{module.summary}</p>
        </div>
      </div>
      {module.ready && (
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {partsOf(module, done)
            .flatMap((part) => part.steps)
            .map((step) => (
              <Row key={step.id} step={step} done={isDone(step, done)} onNavigate={onNavigate} />
            ))}
        </ul>
      )}
      <Alongside id={module.id} onNavigate={onNavigate} />
    </Panel>
  );
}

const KINDS = { theory: "Lesson", lab: "Lab", questions: "Quiz", tasks: "Task" } as const;

function Row({
  step,
  done,
  onNavigate,
}: {
  step: Step;
  done: boolean;
  onNavigate: (route: DeskRoute) => void;
}) {
  const kind = partOf(step);
  const task = step.kind === "task" ? tasksById.get(step.id) : undefined;
  const lesson = step.kind === "lesson" ? lessonsById.get(step.id) : undefined;
  const depth = depthOf(step.id);
  return (
    <li className="min-w-0">
      <StepLink
        step={step}
        onNavigate={onNavigate}
        className="group -mx-2 flex min-w-0 items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-surface"
      >
        <DoneMark done={done} label={done ? "Done" : "Not done yet"} />
        <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug break-words group-hover:underline group-hover:underline-offset-4">
          {lesson?.title ?? task?.title ?? "Step"}
        </span>
        <span className="flex shrink-0 items-center gap-3 text-[0.8125rem] text-muted">
          {task ? (
            <DifficultyLabel difficulty={task.difficulty} />
          ) : (
            <span className="hidden tabular-nums sm:inline">{lesson?.minutes} min</span>
          )}
          <span
            className={`w-[4.75rem] text-right ${kind === "lab" ? "font-medium text-signal" : ""}`}
          >
            {depth ? DEPTH_NAMES[depth] : KINDS[kind]}
          </span>
        </span>
      </StepLink>
    </li>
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
  if (!links.length) return null;
  return (
    <p className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 border-t border-line pt-3 text-[0.8125rem] text-muted">
      {links.map((link) => (
        <span key={link.title} className="min-w-0 break-words">
          {link.kind}:{" "}
          <a
            href={searchFor(link.to)}
            onClick={(event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onNavigate(link.to);
            }}
            className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
          >
            {link.title}
          </a>
        </span>
      ))}
    </p>
  );
}
