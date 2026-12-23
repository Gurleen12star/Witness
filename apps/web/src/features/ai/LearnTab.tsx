import type { AiTrackState } from "@witness/content";
import { AI_COURSES_INFO, isAiCourseId, type AiCourseId, type AiTrackId } from "@witness/shared";
import { useMemo, useState } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { ShelfCard } from "./cards";
import { CourseView } from "./CourseView";
import { courseById, courseProgress, doneSets, stagesForTrack, type AiRoute } from "./model";
import { ViewHead } from "./parts";

type Done = { lessons: ReadonlySet<string>; tasks: ReadonlySet<string> };

/** The Learn tab: the track's courses in the order they're learned, or one course as a road. */
export function LearnTab({
  state,
  track,
  course,
  onNavigate,
}: {
  state: AiTrackState;
  track: AiTrackId;
  course: AiCourseId | undefined;
  onNavigate: (route: AiRoute) => void;
}) {
  const done = useMemo(() => doneSets(state), [state]);
  const [mine, setMine] = useState(false);
  const open = course ? courseById(course) : undefined;
  if (open && isAiCourseId(open.id))
    return <CourseView course={open} id={open.id} done={done} onNavigate={onNavigate} />;
  const inPlan = new Set(state.plan?.courses.map((c) => c.id) ?? []);
  const stages = stagesForTrack(track)
    .map((stage) => ({
      ...stage,
      courses: mine ? stage.courses.filter((id) => inPlan.has(id)) : stage.courses,
    }))
    .filter((stage) => stage.courses.length > 0);
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title={track === "ai_ml" ? "AI and Machine Learning Courses" : "Data Science Courses"}
        lead="From your first line of code to a job. Take a stage at a time, or jump to the course you need."
        action={
          <div role="group" aria-label="Which courses" className="flex rounded-lg bg-surface p-1">
            {[
              { label: "All courses", on: !mine, set: false },
              { label: "In my plan", on: mine, set: true },
            ].map((choice) => (
              <button
                key={choice.label}
                type="button"
                aria-pressed={choice.on}
                onClick={() => setMine(choice.set)}
                className="h-9 rounded-md px-3.5 text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {choice.label}
              </button>
            ))}
          </div>
        }
      />
      {stages.map((stage, index) => (
        <section
          key={stage.id}
          aria-label={stage.title}
          className="stage-lane relative grid min-w-0 gap-5 md:pl-14"
        >
          <span
            aria-hidden="true"
            className="absolute top-0 left-0 hidden size-9 place-items-center rounded-full border border-line-strong bg-canvas font-mono text-[0.875rem] font-semibold md:grid"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <HoverHeading className="text-[1.375rem] font-semibold tracking-[-0.01em]">
              {stage.title}
            </HoverHeading>
            <p className="mt-1 text-[0.9375rem] text-muted">{stage.lead}</p>
          </div>
          <CourseGrid ids={stage.courses} done={done} inPlan={inPlan} onNavigate={onNavigate} />
        </section>
      ))}
    </div>
  );
}

function CourseGrid({
  ids,
  done,
  inPlan,
  onNavigate,
}: {
  ids: AiCourseId[];
  done: Done;
  inPlan: ReadonlySet<string>;
  onNavigate: (route: AiRoute) => void;
}) {
  return (
    <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {ids.map((id, i) => {
        const course = courseById(id);
        if (!course) return null;
        const info = AI_COURSES_INFO[id];
        const p = courseProgress(course, done);
        const modules = course.levels.reduce((sum, level) => sum + level.modules.length, 0);
        const pill =
          p.total && p.finished === p.total
            ? { label: "Finished", tone: "success" as const }
            : inPlan.has(id)
              ? { label: "In your plan", tone: "signal" as const }
              : undefined;
        return (
          <li key={id} className="min-w-0">
            <ShelfCard
              id={id}
              title={course.title}
              summary={info.blurb}
              index={i}
              pill={pill}
              left={
                p.ready === modules
                  ? `${modules} modules`
                  : p.ready
                    ? `${p.ready} of ${modules} modules open`
                    : "Being written"
              }
              right={p.total ? `${p.finished}/${p.total} done` : undefined}
              meta={`About ${info.hours} hours`}
              share={p.share}
              href={`?tab=learn&course=${id}`}
              onOpen={() => onNavigate({ tab: "learn", course: id })}
            />
          </li>
        );
      })}
    </ul>
  );
}
