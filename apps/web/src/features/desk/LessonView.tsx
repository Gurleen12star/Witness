import { depthOf, type Lesson } from "@witness/shared";
import { useEffect, useState } from "react";
import { ChapterReader } from "@/features/reader/ChapterReader";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import type { LearnSource } from "@/features/workspace/source";
import {
  DEPTH_NAMES,
  lessonHref,
  lessonsById,
  nextStep,
  opensInEditor,
  placeForStep,
  placeOf,
  tasksById,
  type DeskRoute,
} from "./model";
import { PartIcon } from "./ModuleSteps";
import { DoneMark } from "./parts";
import { partsOf } from "./steps";
import { StepLink } from "./StepLink";
import { primaryButton, quietButton } from "./styles";

type ViewProps = {
  id: string;
  source: LearnSource;
  doneLessons: ReadonlySet<string>;
  solvedTasks: ReadonlySet<string>;
  onDone: (id: string) => Promise<void>;
  onNavigate: (route: DeskRoute) => void;
};

/** A module's theory opens as one chapter; its lab and its questions each on a page of their own. */
export function LessonView(props: ViewProps) {
  const place = placeOf(props.id);
  const theory = place
    ? (partsOf(place.module, { lessons: props.doneLessons, tasks: props.solvedTasks })
        .find((part) => part.id === "theory")
        ?.steps.map((step) => step.id) ?? [])
    : [];
  return place && theory.includes(props.id) ? (
    <Chapter key={place.module.id} {...props} place={place} ids={theory} />
  ) : (
    <OneLesson {...props} />
  );
}

function Chapter({
  id,
  source,
  doneLessons,
  solvedTasks,
  onDone,
  onNavigate,
  place,
  ids,
}: ViewProps & { place: NonNullable<ReturnType<typeof placeOf>>; ids: string[] }) {
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const wanted = ids.join(" ");
  useEffect(() => {
    let live = true;
    Promise.all(wanted.split(" ").map((lesson) => source.lesson(lesson))).then(
      (found) => live && setLessons(found),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [wanted, source]);

  const { module, course } = place;
  const parts = partsOf(module, { lessons: doneLessons, tasks: solvedTasks }).filter(
    (part) => part.id !== "theory",
  );
  const after = parts[0]?.steps[0];
  const courseId = course.id as DeskRoute["course"];
  if (failed) return <Missing onNavigate={onNavigate} />;
  return (
    <ChapterReader
      number={module.number}
      title={module.title}
      summary={module.summary}
      start={id}
      hindi={{ course: course.id, module: module.id }}
      crumbs={
        <button
          type="button"
          className="min-h-6 hover:text-ink"
          onClick={() => onNavigate({ tab: "learn", course: courseId })}
        >
          {course.title}
        </button>
      }
      sections={
        lessons?.map((lesson) => {
          const depth = depthOf(lesson.id);
          return {
            id: lesson.id,
            title: lesson.title,
            kind: depth ? DEPTH_NAMES[depth] : undefined,
            blocks: lesson.blocks,
            done: doneLessons.has(lesson.id),
          };
        }) ?? null
      }
      onRead={onDone}
      serverRun={source.local ? undefined : (files) => source.snippet("python", files)}
      finish={{
        label: after
          ? ((after.kind === "lesson" ? lessonsById.get(after.id) : tasksById.get(after.id))
              ?.title ?? "practice")
          : course.title,
        go: () => {
          const to = after ? placeForStep(after) : null;
          if (to?.route) onNavigate(to.route);
          else if (to) window.location.assign(to.href);
          else onNavigate({ tab: "learn", course: courseId });
        },
      }}
      beside={parts.map((part) => (
        <PartSteps
          key={part.id}
          part={part}
          id={id}
          doneLessons={doneLessons}
          solvedTasks={solvedTasks}
          onNavigate={onNavigate}
        />
      ))}
    />
  );
}

function Missing({ onNavigate }: Pick<ViewProps, "onNavigate">) {
  return (
    <div className="grid gap-3 py-10 text-center">
      <h1 tabIndex={-1} data-view-heading className="text-[1.5rem] font-semibold outline-none">
        There&apos;s no such lesson
      </h1>
      <p className="text-muted">The address may be old or mistyped.</p>
      <div>
        <button type="button" className={quietButton} onClick={() => onNavigate({ tab: "learn" })}>
          Back to courses
        </button>
      </div>
    </div>
  );
}

function PartSteps({
  part,
  id,
  doneLessons,
  solvedTasks,
  onNavigate,
}: Pick<ViewProps, "id" | "doneLessons" | "solvedTasks" | "onNavigate"> & {
  part: ReturnType<typeof partsOf>[number];
}) {
  return (
    <section aria-label={part.title} className="grid gap-0.5">
      <h2
        data-part={part.id}
        className="module-part flex items-center gap-2 px-2 pb-1 text-[0.8125rem] font-semibold"
      >
        <PartIcon id={part.id} className="size-4 text-[var(--part)]" />
        {part.title}
      </h2>
      {part.steps.map((step) => (
        <Step
          key={step.id}
          step={step}
          active={step.id === id}
          done={(step.kind === "lesson" ? doneLessons : solvedTasks).has(step.id)}
          title={
            (step.kind === "lesson" ? lessonsById.get(step.id) : tasksById.get(step.id))?.title ??
            "Step"
          }
          onNavigate={onNavigate}
        />
      ))}
    </section>
  );
}

/** A lab or a module's questions, with the module's steps beside it. */
function OneLesson({ id, source, doneLessons, solvedTasks, onDone, onNavigate }: ViewProps) {
  const [lesson, setLesson] = useState<Lesson | null | "missing">(null);
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const place = placeOf(id);
  const next = nextStep(id);

  useEffect(() => {
    let live = true;
    source.lesson(id).then(
      (found) => live && setLesson(found),
      () => live && setLesson("missing"),
    );
    return () => {
      live = false;
    };
  }, [id, source]);

  if (lesson === "missing" || !place) return <Missing onNavigate={onNavigate} />;

  const depth = depthOf(id);
  const finish = async () => {
    setSaving(true);
    try {
      await onDone(id);
      const to = next ? placeForStep(next) : null;
      if (to?.route) onNavigate(to.route);
      else if (to) window.location.assign(to.href);
      else onNavigate({ tab: "learn", course: place.course.id as DeskRoute["course"] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <article className="min-w-0">
        <nav
          aria-label="Where you are"
          className="mb-3 flex min-w-0 flex-wrap items-center gap-1.5 text-[0.8125rem] text-muted"
        >
          <button
            type="button"
            className="hover:text-ink"
            onClick={() =>
              onNavigate({ tab: "learn", course: place.course.id as DeskRoute["course"] })
            }
          >
            {place.course.title}
          </button>
          <span aria-hidden="true">/</span>
          <span className="min-w-0 truncate">
            Module {place.module.number}: {place.module.title}
          </span>
        </nav>
        {lesson ? (
          <div className="ai-rise min-w-0">
            <h1
              tabIndex={-1}
              data-view-heading
              className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] break-words outline-none sm:text-[2.125rem]"
            >
              {lesson.title}
            </h1>
            <p className="mt-1.5 mb-6 text-[0.8125rem] text-muted">
              {depth ? `${DEPTH_NAMES[depth]}, about` : "About"} {lesson.minutes} minutes
            </p>
            <div className="max-w-[54rem]">
              <LessonBlocks
                blocks={lesson.blocks}
                answered={answered}
                onAnswered={(check) => setAnswered((set) => new Set(set).add(check))}
                onTry={() => undefined}
                inlinePython
                serverRun={source.local ? undefined : (files) => source.snippet("python", files)}
              />
              <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-6">
                <button
                  type="button"
                  className={primaryButton}
                  onClick={() => void finish()}
                  disabled={saving}
                >
                  {doneLessons.has(id) ? "Continue" : "Mark done and continue"}
                </button>
                {opensInEditor(id) && (
                  <a href={lessonHref(id)} className={quietButton}>
                    Open it in the editor
                  </a>
                )}
                {next && (
                  <span className="min-w-0 text-[0.8125rem] text-muted">
                    Next:{" "}
                    {next.kind === "lesson"
                      ? lessonsById.get(next.id)?.title
                      : tasksById.get(next.id)?.title}
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div aria-live="polite" className="grid gap-3">
            <span className="sr-only">Opening the lesson…</span>
            <div className="h-9 w-2/3 animate-pulse rounded-lg bg-surface" />
            <div className="h-4 w-1/4 animate-pulse rounded bg-surface" />
            <div className="mt-4 h-40 animate-pulse rounded-xl bg-surface" />
          </div>
        )}
      </article>
      <aside aria-label="This module" className="hidden min-w-0 lg:block">
        <div className="sticky top-20 grid max-h-[calc(100dvh-6rem)] gap-4 overflow-y-auto rounded-2xl border border-line p-3">
          <p className="px-2 text-[0.8125rem] font-medium text-muted">
            Module {place.module.number}
          </p>
          {partsOf(place.module, { lessons: doneLessons, tasks: solvedTasks }).map((part) => (
            <PartSteps
              key={part.id}
              part={part}
              id={id}
              doneLessons={doneLessons}
              solvedTasks={solvedTasks}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </aside>
    </div>
  );
}

function Step({
  step,
  active,
  done,
  title,
  onNavigate,
}: {
  step: { kind: "lesson" | "task"; id: string };
  active: boolean;
  done: boolean;
  title: string;
  onNavigate: (route: DeskRoute) => void;
}) {
  const depth = depthOf(step.id);
  return (
    <StepLink
      step={step}
      onNavigate={onNavigate}
      className={`flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-2 text-[0.875rem] leading-snug transition-colors ${
        active ? "bg-surface font-semibold text-ink" : "text-muted hover:bg-surface hover:text-ink"
      }`}
    >
      <DoneMark done={done} label={done ? "Done" : "Not done yet"} />
      <span className="min-w-0 break-words">
        {title}
        {depth && (
          <span className="block text-[0.75rem] font-normal text-muted">{DEPTH_NAMES[depth]}</span>
        )}
      </span>
    </StepLink>
  );
}
