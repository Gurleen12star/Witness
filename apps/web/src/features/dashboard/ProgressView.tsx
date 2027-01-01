import type { Attendance, CourseOutline, Workspace } from "@witness/content";
import type { ReactNode } from "react";
import { count, courseState, practiceTally, type ProblemList, type Report } from "./model";
import { Achievements } from "./Achievements";
import { ActivityChart, DifficultyRings } from "./charts";
import { Bar, DifficultyLabel, Figure, Heatmap, Panel, TabHeading } from "./parts";

/** Everything the Progress page shows, whichever track it is for. */
export type ProgressData = {
  progress: Workspace["progress"];
  courses: readonly CourseOutline[];
  attendance: Attendance;
  practice: ProblemList;
  report: Report;
  /** The practice sets, in order, by the id their problems carry. */
  sets: readonly { id: string; name: string }[];
  onCourse: (id: string) => void;
  onSet: (id: string) => void;
  /** Something of the track's own, at the end. */
  children?: ReactNode;
};

/** The Progress page: the whole year of attendance, every course, and practice by difficulty. */
export function ProgressView({
  progress,
  courses: outlines,
  attendance,
  practice,
  report,
  sets,
  onCourse,
  onSet,
  children,
}: ProgressData) {
  const tally = practiceTally(practice);
  const courses = outlines.map((course) => ({ course, state: courseState(course, progress) }));
  const written = courses.filter(({ state }) => state.state !== "soon");
  const finished = written.filter(({ state }) => state.state === "done").length;

  return (
    <div className="space-y-6">
      <TabHeading
        title="Progress"
        lead="Everything you've done on Witness: the days you showed up, each course, and your practice."
      />

      <Panel className="p-5 sm:p-6" delay={1} label="Report">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
          <Figure
            value={String(attendance.current)}
            label="Day streak"
            hint={`Longest ${attendance.longest}`}
          />
          <Figure value={String(attendance.present)} label="Days present" hint="In the last year" />
          <Figure value={String(report.lessons)} label="Lessons finished" />
          <Figure value={String(report.tasks)} label="Course tasks solved" />
          <Figure
            value={String(report.practice)}
            label="Practice solved"
            hint={`of ${tally.total.toLocaleString("en-IN")}`}
          />
          <Figure value={report.points.toLocaleString("en-IN")} label="Points earned" />
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-12">
        <Panel className="p-5 sm:p-6 lg:col-span-7" delay={2} label="Activity">
          <ActivityChart days={attendance.days} today={attendance.today} />
        </Panel>
        <Panel className="p-5 sm:p-6 lg:col-span-5" delay={2} label="Practice by difficulty">
          <h2 className="mb-4 text-[0.9375rem] font-semibold">Practice by difficulty</h2>
          <DifficultyRings
            slices={[
              {
                label: "Easy",
                value: tally.easy.solved,
                total: tally.easy.total,
                color: "var(--success)",
                text: "text-success",
              },
              {
                label: "Medium",
                value: tally.medium.solved,
                total: tally.medium.total,
                color: "#f59e0b",
                text: "text-[#b45309] dark:text-[#f59e0b]",
              },
              {
                label: "Hard",
                value: tally.hard.solved,
                total: tally.hard.total,
                color: "#ef4444",
                text: "text-[#b91c1c] dark:text-[#f87171]",
              },
            ]}
          />
        </Panel>
      </div>

      <Panel className="p-5 sm:p-6" delay={3} label="Achievements">
        <Achievements report={report} hard={tally.hard.solved} longest={attendance.longest} />
      </Panel>

      <Panel className="p-5 sm:p-6" delay={2} label="Attendance">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1.0625rem] font-semibold">Attendance</h2>
          <p className="text-[0.8125rem] text-muted">
            A day counts when you run code, finish a lesson or hand in work.
          </p>
        </div>
        <Heatmap
          attendance={attendance}
          caption={`${count(attendance.present, "day")} present in the last year, ${attendance.lastThirty} in the last 30 days. Current streak ${count(attendance.current, "day")}, longest ${count(attendance.longest, "day")}.`}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:gap-5">
        <Panel className="p-5 sm:p-6" delay={3} label="Courses">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[1.0625rem] font-semibold">Courses</h2>
            <p className="text-[0.8125rem] text-muted">
              {finished} of {count(written.length, "written course")} finished
            </p>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {courses.map(({ course, state }) => (
              <li key={course.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onCourse(course.id)}
                    className="min-w-0 truncate text-left text-[0.9375rem] font-medium hover:underline hover:underline-offset-4"
                  >
                    {course.title}
                  </button>
                  <span className="shrink-0 font-mono text-[0.8125rem] tabular-nums">
                    {state.state === "soon" ? (
                      <span className="text-muted">Coming soon</span>
                    ) : (
                      `${Math.round(state.share * 100)}%`
                    )}
                  </span>
                </div>
                <Bar
                  share={state.share}
                  label={`${course.title} progress`}
                  tone={state.state === "done" ? "success" : "signal"}
                />
                {state.state !== "soon" && (
                  <p className="mt-1.5 text-[0.75rem] text-muted">
                    {state.lessonsDone}/{state.lessons} lessons
                    {state.tasks > 0 && `, ${state.tasksDone}/${state.tasks} tasks`}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="p-5 sm:p-6" delay={4} label="Practice">
          <h2 className="text-[1.0625rem] font-semibold">Practice</h2>
          <ul className="mt-4 space-y-3">
            {(["easy", "medium", "hard"] as const).map((level) => (
              <li key={level}>
                <div className="mb-1.5 flex items-center justify-between text-[0.8125rem]">
                  <DifficultyLabel difficulty={level} />
                  <span className="font-mono tabular-nums">
                    {tally[level].solved}/{tally[level].total}
                  </span>
                </div>
                <Bar
                  share={tally[level].total ? tally[level].solved / tally[level].total : 0}
                  label={`${level} problems solved`}
                  tone="ink"
                />
              </li>
            ))}
          </ul>
          <h3 className="mt-6 text-[0.875rem] font-semibold">By course</h3>
          <ul className="mt-2 space-y-1.5 text-[0.8125rem]">
            {sets.map(({ id: course, name }) => {
              const inCourse = practice.problems.filter((problem) => problem.courseId === course);
              const solved = inCourse.filter(
                (problem) => practice.status[problem.id]?.solved,
              ).length;
              return (
                <li key={course} className="flex justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSet(course)}
                    className="truncate text-left text-muted hover:text-ink hover:underline hover:underline-offset-4"
                  >
                    {name}
                  </button>
                  <span className="shrink-0 font-mono tabular-nums">
                    {solved}/{inCourse.length}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
      {children}
    </div>
  );
}
