import { LAB_CARDS, MEANWHILE, SIM_CARDS } from "@witness/content";
import { AI_COURSES_INFO, prerequisitesOf, type AiCourseId, type Course } from "@witness/shared";
import { useId, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { JourneyMap } from "@/features/dashboard/JourneyMap";
import { Panel, Ring } from "@/features/dashboard/parts";
import { Monogram } from "./cards";
import {
  courseById,
  courseProgress,
  lessonsById,
  plainClick,
  searchFor,
  tasksById,
  type AiRoute,
} from "./model";
import { Arrow, DoneMark, Tag, ViewHead } from "./parts";
import { StepLink } from "./StepLink";
import { DIFFICULTY_TONE, primaryButton } from "./styles";

type Done = { lessons: ReadonlySet<string>; tasks: ReadonlySet<string> };
type Module = Course["levels"][number]["modules"][number];

const stepsOf = (module: Module) => [
  ...module.lessonIds.map((id) => ({ kind: "lesson" as const, id })),
  ...module.taskIds.map((id) => ({ kind: "task" as const, id })),
];

/** One course as a road: three stops, then every module along the way with its steps inside. */
export function CourseView({
  course,
  id,
  done,
  onNavigate,
}: {
  course: Course;
  id: AiCourseId;
  done: Done;
  onNavigate: (route: AiRoute) => void;
}) {
  const info = AI_COURSES_INFO[id];
  const p = courseProgress(course, done);
  const needs = prerequisitesOf(id);
  const finished = (step: { kind: "lesson" | "task"; id: string }) =>
    step.kind === "lesson" ? done.lessons.has(step.id) : done.tasks.has(step.id);
  const next = course.levels
    .flatMap((level) => level.modules)
    .filter((module) => module.ready)
    .flatMap((module) => stepsOf(module).map((step) => ({ module, step })))
    .find(({ step }) => !finished(step));

  const levels = course.levels.map((level) => {
    const steps = level.modules.filter((module) => module.ready).flatMap(stepsOf);
    const all = steps.length > 0 && steps.every(finished);
    return { level, all };
  });
  const now = levels.findIndex((entry) => !entry.all);

  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={
          <button
            type="button"
            onClick={() => onNavigate({ tab: "learn" })}
            className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium hover:text-ink"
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
            All courses
          </button>
        }
        title={course.title}
        lead={info.blurb}
        action={
          <div className="flex items-center gap-4">
            <Monogram id={id} size="lg" />
            <Ring share={p.share} size={84} label={course.title} />
          </div>
        }
      />
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
        {next && (
          <StepLink step={next.step} onNavigate={onNavigate} className={`group ${primaryButton}`}>
            {p.finished > 0 ? "Continue the course" : "Start the course"}
            <Arrow />
          </StepLink>
        )}
        <p className="text-[0.875rem] text-muted tabular-nums">
          {p.total > 0
            ? `${p.finished} of ${p.total} steps done, about ${info.hours} hours`
            : "These lessons are being written. Until then, the Lab modules and rounds below teach much of it."}
        </p>
        {needs.length > 0 && (
          <p className="flex min-w-0 flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
            Builds on
            {needs.map((need) => (
              <button
                key={need}
                type="button"
                onClick={() => onNavigate({ tab: "learn", course: need })}
                className="rounded-full border border-line-strong px-2.5 py-1 font-medium text-ink transition-colors hover:border-ink"
              >
                {courseById(need)?.title ?? need}
              </button>
            ))}
          </p>
        )}
      </div>

      <JourneyMap
        levels={levels.map(({ level, all }, index) => ({
          title: level.title,
          state: all ? "done" : index === now ? "current" : "ahead",
        }))}
        onPick={(index) => {
          const level = course.levels[index];
          if (level)
            document
              .getElementById(`ai-level-${level.id}`)
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {course.levels.map((level) => (
        <section
          key={level.id}
          id={`ai-level-${level.id}`}
          aria-label={level.title}
          className="grid min-w-0 scroll-mt-32 gap-4"
        >
          <HoverHeading className="text-[1.25rem] font-semibold">{level.title}</HoverHeading>
          <ol className="module-road relative grid min-w-0 gap-3">
            {level.modules.map((module, index) => (
              <ModuleRow
                key={module.id}
                module={module}
                index={index}
                last={index === level.modules.length - 1}
                here={next?.module.id === module.id}
                finished={finished}
                onNavigate={onNavigate}
              />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function ModuleRow({
  module,
  index,
  last,
  here,
  finished,
  onNavigate,
}: {
  module: Module;
  index: number;
  last: boolean;
  here: boolean;
  finished: (step: { kind: "lesson" | "task"; id: string }) => boolean;
  onNavigate: (route: AiRoute) => void;
}) {
  const [open, setOpen] = useState(here);
  const list = useId();
  const steps = stepsOf(module);
  const done = steps.filter(finished).length;
  const all = module.ready && steps.length > 0 && done === steps.length;
  return (
    <li className="relative min-w-0 pl-12 sm:pl-16" style={{ "--i": index } as CSSProperties}>
      {!last && (
        <span
          aria-hidden="true"
          className={`module-road-line absolute top-9 -bottom-3 left-[1.0625rem] w-1.5 rounded-full sm:left-[1.3125rem] ${all ? "bg-signal" : "bg-line"}`}
        />
      )}
      <span
        aria-hidden="true"
        className={`absolute top-3 left-0 z-10 grid size-10 place-items-center rounded-full border-2 font-mono text-[0.875rem] font-semibold tabular-nums sm:size-12 ${
          all
            ? "border-signal bg-signal text-on-signal"
            : here
              ? "dash-station-live border-signal bg-canvas text-ink"
              : "border-line-strong bg-canvas text-muted"
        }`}
      >
        {module.number}
      </span>
      <Panel as="article" className="min-w-0" delay={Math.min(index + 1, 9)} label={module.title}>
        <h3>
          <button
            type="button"
            disabled={!module.ready}
            aria-expanded={module.ready ? open : undefined}
            aria-controls={module.ready ? list : undefined}
            onClick={() => setOpen((value) => !value)}
            className="flex w-full min-w-0 items-start gap-4 rounded-xl p-4 text-left transition-colors enabled:hover:bg-surface sm:p-5"
          >
            <span className="min-w-0 flex-1">
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="sr-only">Module {module.number}: </span>
                <span className="min-w-0 text-[1.0625rem] leading-snug font-semibold break-words">
                  {module.title}
                </span>
                {!module.ready && <Tag>Being written</Tag>}
                {here && <Tag tone="signal">You&apos;re here</Tag>}
              </span>
              <span className="mt-1 block text-[0.875rem] font-normal text-pretty text-muted">
                {module.summary}
              </span>
            </span>
            {module.ready && (
              <span className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-[0.8125rem] text-muted tabular-nums">
                  {done}/{steps.length}
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className={`size-5 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                  fill="currentColor"
                >
                  <path d="M5.5 8 10 12.5 14.5 8Z" />
                </svg>
              </span>
            )}
          </button>
        </h3>
        {!module.ready && <Meanwhile id={module.id} onNavigate={onNavigate} />}
        {module.ready && (
          <div id={list} className="module-steps" data-open={open} inert={!open}>
            <ul className="min-h-0 overflow-hidden">
              {steps.map((step) => {
                const lesson = step.kind === "lesson" ? lessonsById.get(step.id) : undefined;
                const task = step.kind === "task" ? tasksById.get(step.id) : undefined;
                const title = lesson?.title ?? task?.title ?? "Step";
                const kind = lesson
                  ? lesson.practice
                    ? "Lab"
                    : lesson.id.endsWith("-check")
                      ? "Questions"
                      : "Theory"
                  : task
                    ? `${task.difficulty[0]?.toUpperCase()}${task.difficulty.slice(1)}`
                    : "";
                return (
                  <li key={step.id} className="border-t border-line first:border-t">
                    <StepLink
                      step={step}
                      onNavigate={onNavigate}
                      className="group flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface sm:px-5"
                    >
                      <DoneMark
                        done={finished(step)}
                        label={finished(step) ? "Done" : "Not done yet"}
                      />
                      <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug break-words group-hover:underline group-hover:underline-offset-4">
                        {title}
                      </span>
                      {lesson && (
                        <span className="hidden shrink-0 text-[0.8125rem] text-muted sm:inline">
                          {lesson.minutes} min
                        </span>
                      )}
                      <span
                        className={`w-20 shrink-0 text-right text-[0.8125rem] font-medium ${task ? DIFFICULTY_TONE[task.difficulty] : "text-muted"}`}
                      >
                        {kind}
                      </span>
                    </StepLink>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Panel>
    </li>
  );
}

/** What already teaches part of a module that isn't written yet. */
function Meanwhile({ id, onNavigate }: { id: string; onNavigate: (route: AiRoute) => void }) {
  const found = MEANWHILE[id];
  if (!found) return null;
  const links = [
    ...found.labs.flatMap((lab) => {
      const card = LAB_CARDS.find((entry) => entry.id === lab);
      return card ? [{ kind: "Lab", title: card.title, to: { tab: "lab", lab } as AiRoute }] : [];
    }),
    ...found.rounds.flatMap((round) => {
      const card = SIM_CARDS.find((entry) => entry.id === round);
      return card
        ? [{ kind: "Round", title: card.title, to: { tab: "simulation", round } as AiRoute }]
        : [];
    }),
  ];
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 px-4 pb-4 sm:px-5 sm:pb-5">
      <span className="text-[0.8125rem] text-muted">Learn it here meanwhile:</span>
      {links.map((link) => (
        <a
          key={link.title}
          href={searchFor(link.to)}
          onClick={(event) => {
            if (!plainClick(event)) return;
            event.preventDefault();
            onNavigate(link.to);
          }}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-strong px-3 py-1 text-[0.8125rem] font-medium transition-colors hover:border-ink"
        >
          <span className="text-muted">{link.kind}</span> {link.title}
        </a>
      ))}
    </div>
  );
}
