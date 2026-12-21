import type { AiTrackState } from "@witness/content";
import {
  AI_COURSES_INFO,
  TRACKS,
  isAiCourseId,
  prerequisitesOf,
  type AiCourseId,
  type AiTrackId,
  type Course,
} from "@witness/shared";
import { useMemo } from "react";
import {
  courseById,
  courseProgress,
  coursesForTrack,
  doneSets,
  lessonsById,
  tasksById,
  type AiRoute,
} from "./model";
import { CourseMark, DoneMark, Meter, Tag, ViewHead } from "./parts";
import { DIFFICULTY_TONE } from "./styles";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { HoverHeading } from "@/components/effects/HoverHeading";

type Done = { lessons: ReadonlySet<string>; tasks: ReadonlySet<string> };

/** The Learn tab: the track's courses, or one course's modules. */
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
  const open = course ? courseById(course) : undefined;
  if (open && isAiCourseId(open.id))
    return <CourseView course={open} id={open.id} done={done} onNavigate={onNavigate} />;
  const courses = coursesForTrack(track);
  const inPlan = new Set(state.plan?.courses.map((c) => c.id) ?? []);
  const core = courses.filter((c) => isAiCourseId(c.id) && !AI_COURSES_INFO[c.id].elective);
  const electives = courses.filter((c) => isAiCourseId(c.id) && AI_COURSES_INFO[c.id].elective);
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title={`${TRACKS[track].label} courses`}
        lead="Each course is its own path: three levels, a test at the end of each. Orange marks the courses in your plan."
      />
      <CourseGrid title="Core" courses={core} done={done} inPlan={inPlan} onNavigate={onNavigate} />
      {electives.length > 0 && (
        <CourseGrid
          title="Electives"
          courses={electives}
          done={done}
          inPlan={inPlan}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

function CourseGrid({
  title,
  courses,
  done,
  inPlan,
  onNavigate,
}: {
  title: string;
  courses: Course[];
  done: Done;
  inPlan: ReadonlySet<string>;
  onNavigate: (route: AiRoute) => void;
}) {
  return (
    <section aria-label={title} className="grid min-w-0 gap-3">
      <HoverHeading className="text-[1.125rem] font-semibold">{title}</HoverHeading>
      <ul className="glow-grid grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((course, i) => {
          if (!isAiCourseId(course.id)) return null;
          const info = AI_COURSES_INFO[course.id];
          const p = courseProgress(course, done);
          const planned = inPlan.has(course.id);
          return (
            <GlowCard
              as="li"
              key={course.id}
              style={{ "--i": i } as React.CSSProperties}
              className={`ai-rise min-w-0 rounded-2xl border bg-canvas ${planned ? "border-signal/45" : "border-line hover:border-line-strong"}`}
            >
              <a
                href={`?tab=learn&course=${course.id}`}
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey)
                    return;
                  event.preventDefault();
                  onNavigate({ tab: "learn", course: course.id as AiCourseId });
                }}
                className="grid h-full gap-3 rounded-2xl p-4 sm:p-5"
              >
                <span className="flex min-w-0 items-start gap-3">
                  <CourseMark id={course.id} title={course.title} />
                  <span className="min-w-0">
                    <span className="block font-semibold break-words" data-title-bounds>
                      <GlowTitle text={course.title} />
                    </span>
                    <span className="block text-[0.78rem] text-muted">
                      About {info.hours} hours
                      {p.ready ? `, ${p.ready} modules ready` : ", being written"}
                    </span>
                  </span>
                </span>
                <span className="line-clamp-2 text-[0.8125rem] leading-snug text-muted">
                  {info.blurb}
                </span>
                <span className="mt-auto grid gap-1.5">
                  <Meter
                    share={p.share}
                    label={`${course.title}: ${Math.round(p.share * 100)}% done`}
                  />
                  <span className="flex justify-between text-[0.72rem] text-muted">
                    <span>{planned ? "In your plan" : info.elective ? "Elective" : "Core"}</span>
                    <span className="tabular-nums">
                      {p.total ? `${p.finished} of ${p.total}` : "Soon"}
                    </span>
                  </span>
                </span>
              </a>
            </GlowCard>
          );
        })}
      </ul>
    </section>
  );
}

function CourseView({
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
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={
          <button
            type="button"
            onClick={() => onNavigate({ tab: "learn" })}
            className="font-medium hover:text-ink"
          >
            ← All courses
          </button>
        }
        title={course.title}
        lead={info.blurb}
        action={
          <div className="grid w-52 gap-1.5 text-[0.78rem] text-muted">
            <Meter
              share={p.share}
              label={`${Math.round(p.share * 100)}% of ${course.title} done`}
            />
            <span className="tabular-nums">
              {p.finished} of {p.total} steps, about {info.hours} hours
            </span>
          </div>
        }
      />
      {needs.length > 0 && (
        <p className="flex min-w-0 flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
          Builds on
          {needs.map((need) => (
            <button
              key={need}
              type="button"
              onClick={() => onNavigate({ tab: "learn", course: need })}
              className="rounded-full border border-line-strong px-2.5 py-0.5 font-medium text-ink hover:border-ink"
            >
              {courseById(need)?.title ?? need}
            </button>
          ))}
        </p>
      )}
      {course.levels.map((level) => (
        <section key={level.id} aria-label={level.title} className="grid min-w-0 gap-3">
          <HoverHeading className="text-[1.125rem] font-semibold">{level.title}</HoverHeading>
          <ol className="grid min-w-0 gap-3">
            {level.modules.map((module, i) => (
              <li
                key={module.id}
                style={{ "--i": i } as React.CSSProperties}
                className="ai-rise min-w-0 rounded-2xl border border-line"
              >
                <div className="flex min-w-0 items-start gap-3 p-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface font-mono text-[0.8125rem] font-semibold">
                    {module.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 className="min-w-0 font-semibold break-words">{module.title}</h3>
                      {!module.ready && <Tag>Being written</Tag>}
                    </div>
                    <p className="mt-0.5 text-[0.8125rem] text-muted">{module.summary}</p>
                  </div>
                </div>
                {module.ready && (
                  <ul className="grid min-w-0 border-t border-line">
                    {module.lessonIds.map((lessonId) => {
                      const lesson = lessonsById.get(lessonId);
                      return (
                        <Row
                          key={lessonId}
                          done={done.lessons.has(lessonId)}
                          title={lesson?.title ?? "Lesson"}
                          meta={`Lesson, ${lesson?.minutes ?? 10} min`}
                          onOpen={() => onNavigate({ tab: "learn", lesson: lessonId })}
                        />
                      );
                    })}
                    {module.taskIds.map((taskId) => {
                      const task = tasksById.get(taskId);
                      return (
                        <Row
                          key={taskId}
                          done={done.tasks.has(taskId)}
                          title={task?.title ?? "Problem"}
                          meta={
                            task
                              ? task.difficulty[0]?.toUpperCase() + task.difficulty.slice(1)
                              : "Problem"
                          }
                          metaClass={task ? DIFFICULTY_TONE[task.difficulty] : ""}
                          onOpen={() => onNavigate({ tab: "practice", task: taskId })}
                        />
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Row({
  done,
  title,
  meta,
  metaClass = "text-muted",
  onOpen,
}: {
  done: boolean;
  title: string;
  meta: string;
  metaClass?: string;
  onOpen: () => void;
}) {
  return (
    <li className="min-w-0 border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full min-w-0 items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface"
      >
        <DoneMark done={done} label={done ? "Done" : "Not done yet"} />
        <span className="min-w-0 flex-1 truncate text-[0.9rem]">{title}</span>
        <span className={`shrink-0 text-[0.78rem] font-medium ${metaClass}`}>{meta}</span>
      </button>
    </li>
  );
}
