import type { CourseOutline } from "@witness/content";
import type { CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import {
  count,
  courseState,
  firstName,
  greeting,
  hrefFor,
  practiceTally,
  reportOf,
  taskHref,
  type CourseState,
  type Route,
  searchFor,
} from "./model";
import { ActivityChart } from "./charts";
import { DailyChallenge } from "./DailyChallenge";
import { Bar, Figure, Heatmap, Panel, TabHeading } from "./parts";
import { Robot } from "@/components/witty/WittyPop";
import { courseShare } from "@/features/workspace/progress";
import { PlanPanel } from "./PlanPanel";
import { RevisionStrip } from "../revision/RevisionStrip";
import { REVISION_ROUTE } from "./own-routes";

type Props = { data: DashboardData; onNavigate: (route: Route) => void };

/** The dashboard's first tab: carry on, the streak, a report of the work, and the route ahead. */
export function HomeTab({ data, onNavigate }: Props) {
  const { workspace, attendance, practice, profile } = data;
  const report = reportOf(workspace.progress);
  const name = firstName(profile.name);
  const hello = `${greeting(new Date().getHours())}${name ? `, ${name}` : ""}`;
  const streak = attendance.current;
  const lead =
    streak > 1
      ? `${count(streak, "day")} in a row. Keep it going today.`
      : streak === 1
        ? "One day done. Learn again the next day and it's a streak."
        : "Write some code today and your streak starts.";

  const next = workspace.next;
  const place = next ? locate(workspace.courses, next.id) : undefined;
  const tally = practiceTally(practice);
  const topic = place?.course.id ?? "javascript";
  const suggested =
    practice.problems.find(
      (problem) => problem.courseId === topic && !practice.status[problem.id]?.solved,
    ) ?? practice.problems.find((problem) => !practice.status[problem.id]?.solved);

  return (
    <div className="space-y-6">
      <TabHeading title={hello} lead={lead}>
        <div className="witty-greet hidden items-end gap-2 sm:flex" aria-hidden="true">
          <p className="witty-pop-bubble mb-8 max-w-[13rem] rounded-2xl rounded-br-sm border border-line-strong bg-canvas px-3 py-2 text-[0.8125rem] leading-snug font-medium">
            {streak > 1 ? `Day ${streak} in a row!` : "Ready to write some code?"}
          </p>
          <span className={streak > 1 ? "witty-pop-streak" : "witty-pop-passed"}>
            <Robot kind={streak > 1 ? "streak" : "passed"} />
          </span>
        </div>
      </TabHeading>

      <RevisionStrip href={searchFor(REVISION_ROUTE)} onOpen={() => onNavigate(REVISION_ROUTE)} />

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <Panel className="p-5 sm:p-6 lg:col-span-8" delay={1} label="Continue learning">
          {next && place ? (
            <div className="flex h-full flex-col">
              <p className="text-[0.8125rem] text-muted">
                Continue in <span className="font-medium text-ink">{place.course.title}</span>
              </p>
              <h2 className="mt-2 text-[1.375rem] leading-snug font-semibold tracking-[-0.01em] text-balance sm:text-[1.5rem]">
                {place.course.titles[next.id] ?? "Your next step"}
              </h2>
              <p className="mt-1 text-[0.875rem] text-muted">
                {next.kind === "lesson" ? "Lesson" : "Task"} in {place.module.title}
              </p>
              <div className="mt-6 sm:mt-auto sm:pt-8">
                <div className="mb-2 flex items-center justify-between text-[0.8125rem]">
                  <span className="text-muted">Course progress</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(courseState(place.course, workspace.progress).share * 100)}%
                  </span>
                </div>
                <Bar
                  share={courseState(place.course, workspace.progress).share}
                  label={`${place.course.title} progress`}
                />
                <a
                  href={hrefFor(next)}
                  className="group mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
                >
                  Continue {next.kind === "lesson" ? "lesson" : "task"}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
                  </svg>
                </a>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">
                Your path is done
              </h2>
              <p className="mt-2 max-w-[52ch] text-[0.9375rem] text-muted">
                Every written lesson and task on your plan is finished. Add another course from
                Learn, or keep sharp with Practice.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ tab: "learn", course: null, practiceCourse: null })}
                className="mt-5 inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas hover:bg-ink/85"
              >
                Browse courses
              </button>
            </div>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6 lg:col-span-4" delay={2} label="Attendance">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.8125rem] text-muted">Streak</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-[2.5rem] leading-none font-medium tracking-[-0.03em] tabular-nums">
                  {streak}
                </span>
                <span className="text-[0.9375rem] text-muted">{streak === 1 ? "day" : "days"}</span>
              </p>
            </div>
            <dl className="grid gap-1 text-right text-[0.8125rem]">
              <div>
                <dt className="inline text-muted">Longest </dt>
                <dd className="inline font-mono tabular-nums">{attendance.longest}</dd>
              </div>
              <div>
                <dt className="inline text-muted">Last 30 days </dt>
                <dd className="inline font-mono tabular-nums">{attendance.lastThirty}</dd>
              </div>
            </dl>
          </div>
          <div className="mt-5">
            <Heatmap
              attendance={attendance}
              weeks={17}
              caption={`${count(attendance.present, "day")} present this year`}
            />
          </div>
        </Panel>

        {profile.plan && (
          <PlanPanel
            plan={profile.plan}
            shareOf={({ id, label }) => {
              const course = workspace.courses.find((c) =>
                id === "deploy" ? c.id === "git" : c.title === label,
              );
              return course ? courseShare(course, workspace.progress) : 0;
            }}
          />
        )}

        <Panel className="p-5 sm:p-6 lg:col-span-12" delay={3} label="What you've done">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1.0625rem] font-semibold">What you've done</h2>
            <button
              type="button"
              onClick={() => onNavigate({ tab: "progress", course: null, practiceCourse: null })}
              className="text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              See all your progress
            </button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
            <Figure value={report.lessons.toLocaleString("en-IN")} label="Lessons finished" />
            <Figure value={report.tasks.toLocaleString("en-IN")} label="Course tasks solved" />
            <Figure
              value={report.practice.toLocaleString("en-IN")}
              label="Practice problems"
              hint={`of ${tally.total.toLocaleString("en-IN")}`}
            />
            <Figure value={report.points.toLocaleString("en-IN")} label="Points earned" />
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6 lg:col-span-8" delay={4} label="Activity">
          <ActivityChart
            days={data.attendance.days}
            today={data.attendance.today}
            label="Your last 30 days"
          />
        </Panel>
        <DailyChallenge data={data} />

        <Panel className="p-5 sm:p-6 lg:col-span-12" delay={4} label="Your route">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="text-[1.0625rem] font-semibold">Your route</h2>
              <p className="mt-1 text-[0.875rem] text-muted">
                The courses of your plan, in the order they build on each other.
              </p>
            </div>
          </div>
          <RouteLine
            courses={workspace.courses.filter((course) => data.catalog.path.includes(course.id))}
            data={data}
            onNavigate={onNavigate}
          />
        </Panel>

        <Panel className="p-5 sm:p-6 lg:col-span-6" delay={5} label="Practice">
          <h2 className="text-[1.0625rem] font-semibold">Practise a problem</h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            {count(tally.solved, "problem")} solved of {tally.total.toLocaleString("en-IN")}. Short
            ones, one skill each.
          </p>
          {suggested && (
            <a
              href={taskHref(suggested.id)}
              className="group mt-4 flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-3 transition-colors hover:border-ink"
            >
              <span className="min-w-0">
                <span className="block truncate text-[0.9375rem] font-medium">
                  {suggested.title}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] text-muted">
                  {[
                    suggested.difficulty[0]?.toUpperCase() + suggested.difficulty.slice(1),
                    ...suggested.tags.slice(0, 2),
                  ].join(", ")}
                </span>
              </span>
              <span className="shrink-0 text-[0.875rem] font-medium text-signal">Solve</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => onNavigate({ tab: "practice", course: null, practiceCourse: null })}
            className="mt-4 text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            All practice problems
          </button>
        </Panel>

        <Panel className="p-5 sm:p-6 lg:col-span-6" delay={6} label="Learn">
          <h2 className="text-[1.0625rem] font-semibold">Learn something new</h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            {count(data.catalog.courses.length, "course")} in the full stack track: front end, back
            end and databases, alone or as a path.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.catalog.bundles.map((bundle) => (
              <button
                key={bundle.id}
                type="button"
                onClick={() => onNavigate({ tab: "learn", course: null, practiceCourse: null })}
                className="inline-flex h-9 items-center rounded-full border border-line-strong px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink hover:bg-surface"
              >
                {bundle.title}
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/** The course and module a lesson or task belongs to. */
function locate(courses: CourseOutline[], id: string) {
  for (const course of courses)
    for (const level of course.levels)
      for (const module of level.modules)
        if (module.lessonIds.includes(id) || module.taskIds.includes(id)) return { course, module };
  return undefined;
}

const STATION: Record<CourseState, string> = {
  done: "border-signal bg-signal",
  active: "border-signal bg-canvas dash-station-live",
  new: "border-line-strong bg-canvas",
  soon: "border-dashed border-line-strong bg-canvas",
};

/**
 * The plan's courses as stops on a line, like a metro map: done stops filled, the one being
 * learned glowing, the rest waiting. Across on wide screens, down on phones.
 */
function RouteLine({
  courses,
  data,
  onNavigate,
}: {
  courses: CourseOutline[];
  data: DashboardData;
  onNavigate: (route: Route) => void;
}) {
  return (
    <ol className="relative mt-6 grid gap-0 md:grid-flow-col md:auto-cols-fr">
      {courses.map((course, index) => {
        const state = courseState(course, data.workspace.progress);
        const last = index === courses.length - 1;
        return (
          <li
            key={course.id}
            className="dash-rise relative flex gap-4 pb-6 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center"
            style={{ "--dash-delay": `${240 + index * 70}ms` } as CSSProperties}
          >
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute top-6 left-[11px] h-full w-0.5 md:top-[11px] md:left-1/2 md:h-0.5 md:w-full ${state.state === "done" ? "bg-signal" : "bg-line"}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 mt-0.5 size-6 shrink-0 rounded-full border-2 md:mt-0 ${STATION[state.state]}`}
            />
            <button
              type="button"
              onClick={() => onNavigate({ tab: "learn", course: course.id, practiceCourse: null })}
              className="min-w-0 rounded-md text-left md:text-center"
            >
              <span className="block text-[0.875rem] leading-tight font-medium break-words hover:underline hover:underline-offset-4">
                {course.title}
              </span>
              <span className="mt-0.5 block font-mono text-[0.75rem] text-muted tabular-nums">
                {state.state === "soon" ? "Coming soon" : `${Math.round(state.share * 100)}%`}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
