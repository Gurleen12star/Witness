import { PRACTICE_COURSES, type PracticeEntry } from "@witness/content";
import type { Difficulty } from "@witness/shared";
import { useId, useMemo, useState, type CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import {
  count,
  filterPractice,
  NO_FILTER,
  practiceTally,
  taskHref,
  type PracticeFilter,
  type Route,
} from "./model";
import { DifficultyLabel, DoneMark, Panel, TabHeading } from "./parts";

type Props = { data: DashboardData; topic: string | null; onNavigate: (route: Route) => void };

const COURSE_NAMES: Record<string, string> = {
  html: "HTML",
  css: "CSS",
  javascript: "JavaScript",
  react: "React",
  node_express: "Node.js and Express",
  postgresql: "PostgreSQL",
};

const DIFFICULTIES: (Difficulty | "all")[] = ["all", "easy", "medium", "hard"];
const STATUSES: { id: PracticeFilter["status"]; label: string }[] = [
  { id: "all", label: "Any status" },
  { id: "unsolved", label: "Not solved" },
  { id: "tried", label: "Tried, not solved" },
  { id: "solved", label: "Solved" },
];

/** The Practice tab: every problem in a list to filter, like a problem set. */
export function PracticeTab({ data, topic, onNavigate }: Props) {
  const { practice } = data;
  const [filter, setFilter] = useState<PracticeFilter>({
    ...NO_FILTER,
    course: topic && topic in COURSE_NAMES ? topic : "all",
  });
  const shown = useMemo(() => filterPractice(practice, filter), [practice, filter]);
  const tally = practiceTally(practice);
  const ids = useId();

  const setCourse = (course: string) => {
    setFilter((current) => ({ ...current, course }));
    // Keep the topic in the address, so the list can be linked to and comes back the same.
    try {
      const params = new URLSearchParams(window.location.search);
      params.set("tab", "practice");
      if (course === "all") params.delete("topic");
      else params.set("topic", course);
      window.history.replaceState(null, "", `?${params.toString()}`);
    } catch {
      // Some embedded views refuse history changes.
    }
  };

  return (
    <div className="space-y-6">
      <TabHeading
        title="Practice"
        lead="Short problems, one skill each, graded by real tests. Solve them in any order, as often as you like."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px] lg:gap-5">
        <Panel className="p-5 sm:p-6" delay={1} label="Problems solved">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[0.8125rem] text-muted">Solved</p>
              <p className="mt-1 font-mono text-[2rem] leading-none font-medium tabular-nums">
                {tally.solved}
                <span className="text-[1rem] text-muted"> / {tally.total}</span>
              </p>
            </div>
            <dl className="flex gap-5 text-[0.8125rem]">
              {(["easy", "medium", "hard"] as const).map((level) => (
                <div key={level}>
                  <dt>
                    <DifficultyLabel difficulty={level} />
                  </dt>
                  <dd className="mt-0.5 font-mono tabular-nums">
                    {tally[level].solved}/{tally[level].total}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <SegmentBar tally={tally} />
        </Panel>
        <Panel className="p-5 sm:p-6" delay={2} label="By course">
          <h2 className="text-[0.9375rem] font-semibold">By course</h2>
          <ul className="mt-3 space-y-2">
            {PRACTICE_COURSES.map((course) => {
              const inCourse = practice.problems.filter((problem) => problem.courseId === course);
              const solved = inCourse.filter(
                (problem) => practice.status[problem.id]?.solved,
              ).length;
              return (
                <li
                  key={course}
                  className="flex items-center justify-between gap-3 text-[0.875rem]"
                >
                  <button
                    type="button"
                    onClick={() => setCourse(course)}
                    className="truncate text-left hover:underline hover:underline-offset-4"
                  >
                    {COURSE_NAMES[course]}
                  </button>
                  <span className="shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums">
                    {solved}/{inCourse.length}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel className="overflow-hidden" delay={3} label="Problems">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5">
          <div
            className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]"
            role="group"
            aria-label="Course"
          >
            {["all", ...PRACTICE_COURSES].map((course) => {
              const active = filter.course === course;
              return (
                <button
                  key={course}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCourse(course)}
                  className={`h-8 shrink-0 rounded-full border px-3.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${active ? "border-ink bg-ink text-canvas" : "border-line-strong text-muted hover:border-ink hover:text-ink"}`}
                >
                  {course === "all" ? "All" : COURSE_NAMES[course]}
                </button>
              );
            })}
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <label className="relative block">
              <span className="sr-only">Search problems</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="m13.5 13.5 3.5 3.5" />
              </svg>
              <input
                type="search"
                value={filter.query}
                onChange={(event) =>
                  setFilter((current) => ({ ...current, query: event.target.value }))
                }
                placeholder="Search by title or skill"
                className="h-10 w-full rounded-lg border border-line-strong bg-canvas pr-3 pl-9 text-[0.9375rem] placeholder:text-muted focus:border-ink focus:outline-none"
              />
            </label>
            <label>
              <span className="sr-only">Difficulty</span>
              <select
                value={filter.difficulty}
                onChange={(event) =>
                  setFilter((current) => ({
                    ...current,
                    difficulty: event.target.value as PracticeFilter["difficulty"],
                  }))
                }
                className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] focus:border-ink focus:outline-none sm:w-auto"
              >
                {DIFFICULTIES.map((level) => (
                  <option key={level} value={level}>
                    {level === "all" ? "Any difficulty" : level[0]?.toUpperCase() + level.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Status</span>
              <select
                value={filter.status}
                onChange={(event) =>
                  setFilter((current) => ({
                    ...current,
                    status: event.target.value as PracticeFilter["status"],
                  }))
                }
                className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] focus:border-ink focus:outline-none sm:w-auto"
              >
                {STATUSES.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <p className="sr-only" aria-live="polite" id={`${ids}-count`}>
          {count(shown.length, "problem")} shown
        </p>
        {shown.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-[0.9375rem] font-medium">No problems match these filters.</p>
            <button
              type="button"
              onClick={() => setFilter(NO_FILTER)}
              className="mt-3 text-[0.875rem] font-medium text-signal underline-offset-4 hover:underline"
            >
              Clear the filters
            </button>
          </div>
        ) : (
          <table
            className="w-full table-fixed border-collapse text-left"
            aria-describedby={`${ids}-count`}
          >
            <thead className="border-b border-line text-[0.75rem] text-muted">
              <tr>
                <th scope="col" className="w-12 py-2.5 pl-4 font-medium sm:pl-5">
                  <span className="sr-only">Status</span>
                </th>
                <th scope="col" className="hidden w-14 py-2.5 font-medium sm:table-cell">
                  #
                </th>
                <th scope="col" className="py-2.5 font-medium">
                  Problem
                </th>
                <th scope="col" className="hidden w-44 py-2.5 font-medium md:table-cell">
                  Course
                </th>
                <th scope="col" className="w-24 py-2.5 pr-4 font-medium sm:w-28 sm:pr-5">
                  Difficulty
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((problem, index) => (
                <ProblemRow
                  key={problem.id}
                  problem={problem}
                  status={practice.status[problem.id]}
                  order={index}
                />
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <p className="dash-rise text-center text-[0.8125rem] text-muted">
        New problems are added every week.{" "}
        <button
          type="button"
          onClick={() => onNavigate({ tab: "learn", course: null, practiceCourse: null })}
          className="font-medium text-ink underline-offset-4 hover:underline"
        >
          Learn a topic first
        </button>
      </p>
    </div>
  );
}

function ProblemRow({
  problem,
  status,
  order,
}: {
  problem: PracticeEntry;
  status: { solved: boolean; points: number } | undefined;
  order: number;
}) {
  return (
    <tr
      className="dash-row group relative border-b border-line last:border-b-0 hover:bg-surface"
      style={{ "--dash-delay": `${Math.min(order, 20) * 18}ms` } as CSSProperties}
    >
      <td className="py-3 pl-4 align-top sm:pl-5">
        <DoneMark
          done={Boolean(status?.solved)}
          label={status?.solved ? "Solved" : status ? "Tried" : "Not tried"}
        />
      </td>
      <td className="hidden py-3 align-top font-mono text-[0.8125rem] text-muted tabular-nums sm:table-cell">
        {problem.number}
      </td>
      <td className="min-w-0 py-3 pr-3 align-top">
        <a
          href={taskHref(problem.id)}
          className="text-[0.9375rem] font-medium break-words after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4"
        >
          {problem.title}
        </a>
        <span className="mt-1 flex flex-wrap gap-1.5">
          {problem.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded bg-surface-strong px-1.5 py-0.5 text-[0.6875rem] text-muted"
            >
              {tag}
            </span>
          ))}
          <span className="text-[0.6875rem] text-muted md:hidden">
            {COURSE_NAMES[problem.courseId]}
          </span>
        </span>
      </td>
      <td className="hidden py-3 align-top text-[0.875rem] text-muted md:table-cell">
        {COURSE_NAMES[problem.courseId]}
      </td>
      <td className="py-3 pr-4 align-top sm:pr-5">
        <DifficultyLabel difficulty={problem.difficulty} />
        {status?.solved && (
          <span className="mt-0.5 block font-mono text-[0.6875rem] text-muted tabular-nums">
            {status.points} pts
          </span>
        )}
      </td>
    </tr>
  );
}

/** Solved share of each difficulty, side by side in one bar. */
function SegmentBar({ tally }: { tally: ReturnType<typeof practiceTally> }) {
  const parts = [
    { level: "easy" as const, tone: "bg-success" },
    { level: "medium" as const, tone: "bg-[#d97706] dark:bg-[#fbbf24]" },
    { level: "hard" as const, tone: "bg-[#dc2626] dark:bg-[#f87171]" },
  ];
  return (
    <div className="mt-5 flex h-2 gap-1" aria-hidden="true">
      {parts.map(({ level, tone }) => {
        const { solved, total } = tally[level];
        return (
          <div
            key={level}
            className="h-full overflow-hidden rounded-full bg-surface-strong"
            style={{ flexGrow: Math.max(total, 1) }}
          >
            <div
              className={`dash-fill h-full rounded-full ${tone}`}
              style={{ "--dash-share": `${total ? (solved / total) * 100 : 0}%` } as CSSProperties}
            />
          </div>
        );
      })}
    </div>
  );
}
