import { AI_COURSES_INFO, type AiCourseId, type Course } from "@witness/shared";
import { useId, useState, type CSSProperties } from "react";
import { Bar, Ring } from "@/features/dashboard/parts";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Monogram } from "./cards";
import { courseById, searchFor, type AiRoute } from "./model";
import { ModuleSteps, PartIcon } from "./ModuleSteps";
import { Arrow, ViewHead } from "./parts";
import { moduleProgress, partsOf, type Done, type ModuleOf } from "./steps";
import { StepLink } from "./StepLink";
import { primaryButton } from "./styles";

/** The way back to the shelf a view was opened from. */
export function BackTo({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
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
      {label}
    </button>
  );
}

/**
 * One course. Its modules stand on the left by level, and the chosen one opens beside them; on a
 * phone it opens in place. A module is always theory, lab, questions and tasks, in that order.
 */
export function CourseView({
  course,
  id,
  view,
  done,
  onNavigate,
}: {
  course: Course;
  id: AiCourseId;
  /** `m3` opens module 3. */
  view: string | undefined;
  done: Done;
  onNavigate: (route: AiRoute) => void;
}) {
  const wide = useMediaQuery("(min-width: 1024px)");
  const info = AI_COURSES_INFO[id];
  const needs = info.needs;
  const modules = course.levels.flatMap((level) => level.modules);
  const ready = modules.filter((module) => module.ready);
  const progress = new Map(ready.map((module) => [module.id, moduleProgress(module, done)]));
  const finished = [...progress.values()].reduce((sum, p) => sum + p.finished, 0);
  const total = [...progress.values()].reduce((sum, p) => sum + p.total, 0);
  const here = ready.find((module) => progress.get(module.id)?.next);
  const next = here && progress.get(here.id)?.next;
  const asked = view?.startsWith("m")
    ? ready.find((module) => module.number === Number(view.slice(1)))
    : undefined;
  const [picked, setPicked] = useState<string | null>((asked ?? here ?? ready[0])?.id ?? null);
  const open = ready.find((module) => module.id === picked);

  const pick = (module: ModuleOf | null) => {
    setPicked(module?.id ?? null);
    try {
      // The address follows without a new entry, so Back still leaves the course.
      const to = module ? { view: `m${module.number}` } : {};
      window.history.replaceState(null, "", searchFor({ tab: "learn", course: id, ...to }));
    } catch {
      // Some embedded views refuse history changes; the module still opens.
    }
  };

  return (
    <div className="grid min-w-0 gap-7">
      <ViewHead
        eyebrow={<BackTo label="All courses" onBack={() => onNavigate({ tab: "learn" })} />}
        title={course.title}
        lead={info.blurb}
        action={
          <div className="flex items-center gap-4">
            <Monogram id={id} size="lg" />
            <Ring share={total ? finished / total : 0} size={84} label={course.title} />
          </div>
        }
      />
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
        {next && (
          <StepLink step={next} onNavigate={onNavigate} className={`group ${primaryButton}`}>
            {finished > 0 ? "Continue the course" : "Start the course"}
            <Arrow />
          </StepLink>
        )}
        <p className="text-[0.875rem] text-muted tabular-nums">
          {modules.length} modules, about {info.hours} hours. {finished} of {total} steps done.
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

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[21rem_minmax(0,1fr)] xl:gap-8">
        <nav aria-label="Modules" className="grid min-w-0 gap-6">
          {course.levels.map((level, at) => {
            const inside = level.modules.filter((module) => module.ready);
            const sum = inside.reduce((n, module) => n + (progress.get(module.id)?.share ?? 0), 0);
            return (
              <section key={level.id} aria-label={level.title} className="grid min-w-0 gap-2.5">
                <div className="flex min-w-0 items-baseline justify-between gap-3 px-1">
                  <h2 className="min-w-0 text-[0.9375rem] font-semibold break-words">
                    {level.title}
                  </h2>
                  <span className="shrink-0 text-[0.8125rem] text-muted">
                    Level {at + 1} of {course.levels.length}
                  </span>
                </div>
                <Bar
                  share={inside.length ? sum / inside.length : 0}
                  label={`${level.title}: progress`}
                />
                <ol className="grid min-w-0 gap-1.5">
                  {level.modules.map((module, index) => (
                    <ModuleItem
                      key={module.id}
                      module={module}
                      index={index}
                      here={here?.id === module.id}
                      open={picked === module.id}
                      inPlace={!wide}
                      done={done}
                      onPick={() => pick(!wide && picked === module.id ? null : module)}
                      onNavigate={onNavigate}
                    />
                  ))}
                </ol>
              </section>
            );
          })}
        </nav>
        {wide && open && (
          <section
            key={open.id}
            aria-labelledby={`module-${open.id}`}
            aria-live="polite"
            className="module-pane sticky top-20 max-h-[calc(100dvh-6rem)] min-w-0 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-canvas p-6 xl:p-8"
          >
            <p className="text-[0.8125rem] text-muted">Module {open.number}</p>
            <h2
              id={`module-${open.id}`}
              className="mt-0.5 text-[1.5rem] leading-tight font-semibold tracking-[-0.015em] break-words"
            >
              {open.title}
            </h2>
            <p className="mt-1.5 mb-5 max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
              {open.summary}
            </p>
            <ModuleSteps module={open} done={done} onNavigate={onNavigate} />
          </section>
        )}
      </div>
    </div>
  );
}

function ModuleItem({
  module,
  index,
  here,
  open,
  inPlace,
  done,
  onPick,
  onNavigate,
}: {
  module: ModuleOf;
  index: number;
  here: boolean;
  open: boolean;
  /** On narrow screens the module opens under its own row. */
  inPlace: boolean;
  done: Done;
  onPick: () => void;
  onNavigate: (route: AiRoute) => void;
}) {
  const panel = useId();
  const progress = moduleProgress(module, done);
  const all = module.ready && progress.total > 0 && progress.finished === progress.total;
  return (
    <li
      className="ai-rise min-w-0"
      style={{ "--i": index } as CSSProperties}
      data-open={open || undefined}
    >
      <button
        type="button"
        disabled={!module.ready}
        aria-expanded={inPlace && module.ready ? open : undefined}
        aria-controls={inPlace && module.ready ? panel : undefined}
        aria-current={!inPlace && open ? "true" : undefined}
        onClick={onPick}
        className={`group flex w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
          open
            ? "border-ink/70 bg-surface"
            : "border-line hover:border-line-strong hover:bg-surface disabled:hover:bg-transparent"
        }`}
      >
        <span
          aria-hidden="true"
          className={`grid size-8 shrink-0 place-items-center rounded-full border font-mono text-[0.8125rem] font-semibold tabular-nums ${
            all
              ? "border-success bg-success text-on-success"
              : here
                ? "border-signal bg-signal-soft text-ink"
                : "border-line-strong text-muted"
          }`}
        >
          {module.number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] leading-snug font-medium break-words">
            <span className="sr-only">Module {module.number}: </span>
            {module.title}
          </span>
          <span className="mt-1 flex min-w-0 items-center gap-2.5 text-muted">
            {partsOf(module, done).map((part) => (
              <span
                key={part.id}
                title={`${part.title}: ${part.finished} of ${part.steps.length}`}
                className={`module-part inline-flex items-center gap-1 font-mono text-[0.75rem] tabular-nums ${part.finished === part.steps.length ? "text-[var(--part)]" : ""}`}
                data-part={part.id}
              >
                <PartIcon id={part.id} className="size-3.5" />
                <span className="sr-only">{part.title}: </span>
                {part.steps.length}
              </span>
            ))}
            {here && <span className="text-[0.75rem] font-medium text-signal">You're here</span>}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`size-4 shrink-0 text-muted transition-transform duration-300 ${inPlace ? (open ? "rotate-180" : "") : "-rotate-90"}`}
          fill="currentColor"
        >
          <path d="M5.5 8 10 12.5 14.5 8Z" />
        </svg>
      </button>
      {inPlace && module.ready && (
        <div id={panel} className="module-steps" data-open={open} inert={!open}>
          <div className="min-h-0 overflow-hidden">
            {open && (
              <div className="px-1 pt-4 pb-5">
                <p className="mb-4 text-[0.9375rem] text-pretty text-muted">{module.summary}</p>
                <ModuleSteps module={module} done={done} onNavigate={onNavigate} />
              </div>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
