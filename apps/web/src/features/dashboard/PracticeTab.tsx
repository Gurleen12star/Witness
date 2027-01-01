import { PRACTICE_COURSES, PRACTICE_SECTIONS, type PracticeEntry } from "@witness/content";
import type { Difficulty } from "@witness/shared";
import { fixesIn } from "@witness/content/fixes";
import { lazy, Suspense, useId, useMemo, useState, type CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import {
  count,
  filterPractice,
  NO_FILTER,
  practiceTally,
  searchFor,
  taskHref,
  type PracticeFilter,
  type Route,
} from "./model";
import { Bar, DifficultyLabel, DoneMark, Panel, Pill, TabHeading } from "./parts";
import { PRACTICE_META } from "./practice-meta";
import { SheetPage, SheetsPanel } from "./Sheets";
import { REVISION_ROUTE, SHEET_PREFIX } from "./own-routes";
import type { LearnSource } from "@/features/workspace/source";

const RevisionView = lazy(() =>
  import("../revision/RevisionView").then((m) => ({ default: m.RevisionView })),
);

const FixesView = lazy(() => import("../fixes/FixesView").then((m) => ({ default: m.FixesView })));
/** Quick fixes live under this tab as `topic=fixes`, and one of them as `topic=fixes_<id>`. */
const FIXES = "fixes";

type Props = {
  data: DashboardData;
  source: LearnSource;
  topic: string | null;
  onNavigate: (route: Route) => void;
};

const COURSE_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(PRACTICE_META).map(([id, meta]) => [id, meta.name]),
);

const DIFFICULTIES: (Difficulty | "all")[] = ["all", "easy", "medium", "hard"];
const STATUSES: { id: PracticeFilter["status"]; label: string }[] = [
  { id: "all", label: "Any status" },
  { id: "unsolved", label: "Not solved" },
  { id: "tried", label: "Tried, not solved" },
  { id: "solved", label: "Solved" },
];

/** Every problem in one list to filter, like a problem set. */
function AllProblems({ data, onNavigate }: Omit<Props, "topic" | "source">) {
  const { practice } = data;
  const [filter, setFilter] = useState<PracticeFilter>({
    ...NO_FILTER,
    course: "all",
  });
  const shown = useMemo(() => filterPractice(practice, filter), [practice, filter]);
  const tally = practiceTally(practice);
  const ids = useId();

  const setCourse = (course: string) => setFilter((current) => ({ ...current, course }));

  return (
    <div className="space-y-6">
      <TabHeading
        title="All practice problems"
        lead="Every problem in one list. Filter by course, difficulty or what you've solved."
      >
        <BackToSets onNavigate={onNavigate} />
      </TabHeading>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px] lg:gap-5">
        <Panel className="p-5 sm:p-6" delay={1} label="Problems solved">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[0.8125rem] text-muted">Solved</p>
              <p className="mt-1 font-mono text-[2rem] leading-none font-medium tabular-nums">
                {tally.solved}
                <span className="text-[1rem] text-muted">
                  {" "}
                  / {tally.total.toLocaleString("en-IN")}
                </span>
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

/**
 * The Practice tab. With no course picked, a card for each course's set; with one, that set's
 * page: its banner, then its problems topic by topic. "all" lists every problem in one table.
 */
export function PracticeTab({ data, source, topic, onNavigate }: Props) {
  if (topic === REVISION_ROUTE.practiceCourse)
    return (
      <div className="grid min-w-0 gap-6">
        <div>
          <BackToSets onNavigate={onNavigate} />
        </div>
        <Suspense fallback={<div className="min-h-96 animate-pulse rounded-2xl bg-surface" />}>
          <RevisionView
            from="dashboard"
            finished={data.workspace.progress.lessons}
            source={source}
          />
        </Suspense>
      </div>
    );
  if (topic === "all") return <AllProblems data={data} onNavigate={onNavigate} />;
  if (topic?.startsWith(FIXES)) {
    const to = (course?: string, fix?: string): Route => ({
      tab: "practice",
      course: null,
      practiceCourse: course ? (fix ? `${FIXES}_${fix}` : FIXES) : null,
    });
    return (
      <Suspense fallback={<div className="min-h-96 animate-pulse rounded-2xl bg-surface" />}>
        <FixesView
          courses={[{ id: "js", title: "JavaScript" }]}
          course="js"
          fix={topic.slice(FIXES.length + 1) || undefined}
          links={{
            href: (course, fix) => searchFor(to(course, fix)),
            go: (course, fix) => onNavigate(to(course, fix)),
          }}
        />
      </Suspense>
    );
  }
  if (topic?.startsWith(SHEET_PREFIX))
    return (
      <SheetPage data={data} sheetId={topic.slice(SHEET_PREFIX.length)} onNavigate={onNavigate} />
    );
  if (topic && topic in PRACTICE_META)
    return <CoursePractice data={data} courseId={topic} onNavigate={onNavigate} />;
  return <PracticeSets data={data} onNavigate={onNavigate} />;
}

function openSet(onNavigate: Props["onNavigate"], practiceCourse: string) {
  onNavigate({ tab: "practice", course: null, practiceCourse });
}

function BackToSets({ onNavigate }: { onNavigate: Props["onNavigate"] }) {
  return (
    <button
      type="button"
      onClick={() => onNavigate({ tab: "practice", course: null, practiceCourse: null })}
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
      All practice sets
    </button>
  );
}

function Monogram({ courseId, size = "md" }: { courseId: string; size?: "md" | "lg" }) {
  const meta = PRACTICE_META[courseId];
  if (!meta) return null;
  return (
    <span
      aria-hidden="true"
      className={`practice-tile relative z-10 grid shrink-0 place-items-center rounded-2xl border-4 border-canvas font-mono font-bold shadow-[0_8px_20px_-12px_rgb(0_0_0/0.6)] ${size === "lg" ? "size-20 text-[1.25rem]" : "size-16 text-[1rem]"}`}
      style={{ backgroundColor: meta.colour, color: meta.ink === "dark" ? "#1a1a1a" : "#ffffff" }}
    >
      {meta.monogram}
    </span>
  );
}

/** A card per course, like a shelf of problem sets. */
function PracticeSets({ data, onNavigate }: Omit<Props, "topic" | "source">) {
  const { practice } = data;
  const tally = practiceTally(practice);
  return (
    <div className="space-y-6">
      <TabHeading
        title="Practice"
        lead="Short problems, one skill each, graded by real tests. Pick a set and solve them in any order, as often as you like."
      >
        <button
          type="button"
          onClick={() => openSet(onNavigate, "all")}
          className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium transition-colors hover:border-ink hover:bg-surface"
        >
          Browse every problem
        </button>
      </TabHeading>

      <Panel
        className="flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6"
        delay={1}
        label="Problems solved"
      >
        <div>
          <p className="text-[0.8125rem] text-muted">Solved across every set</p>
          <p className="mt-1 font-mono text-[2rem] leading-none font-medium tabular-nums">
            {tally.solved}
            <span className="text-[1rem] text-muted"> / {tally.total.toLocaleString("en-IN")}</span>
          </p>
        </div>
        <dl className="flex gap-6 text-[0.8125rem]">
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
        <div className="min-w-[12rem] flex-1">
          <SegmentBar tally={tally} />
        </div>
      </Panel>

      <button
        type="button"
        onClick={() => onNavigate(REVISION_ROUTE)}
        className="dash-rise dash-lift flex w-full min-w-0 flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-2xl border border-line bg-canvas p-5 text-left sm:p-6"
      >
        <span className="min-w-0 flex-1 basis-72">
          <span className="block text-[1.25rem] font-semibold tracking-[-0.01em]">
            Daily Revision
          </span>
          <span className="mt-1 block max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
            What you got wrong comes back after 1, 3, 7 and 21 days. Ten minutes a day.
          </span>
        </span>
        <span className="text-[0.875rem] font-semibold text-signal">Open it</span>
      </button>

      <button
        type="button"
        onClick={() => openSet(onNavigate, FIXES)}
        className="dash-rise dash-lift grid w-full min-w-0 items-center gap-x-8 gap-y-4 rounded-2xl border border-line bg-canvas p-5 text-left sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6"
      >
        <span className="min-w-0">
          <span className="block text-[1.25rem] font-semibold tracking-[-0.01em]">Quick Fixes</span>
          <span className="mt-1 block max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
            {fixesIn("js" as never)} small JavaScript programs with one line to write, repair or
            choose. Two minutes each, and you can watch every one run line by line.
          </span>
        </span>
        <span
          aria-hidden="true"
          className="min-w-0 rounded-xl bg-surface px-4 py-3 font-mono text-[0.8125rem] leading-relaxed text-muted"
        >
          <span className="block">for (const item of cart) {"{"}</span>
          <span className="block pl-4 text-signal">
            <span className="border-b border-dashed border-signal">your line here</span>
          </span>
          <span className="block">{"}"}</span>
        </span>
      </button>

      <SheetsPanel data={data} onNavigate={onNavigate} />

      <h2 className="dash-rise text-[1.25rem] font-semibold tracking-[-0.01em]">
        Practice by topic
      </h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PRACTICE_COURSES.map((courseId, index) => {
          const meta = PRACTICE_META[courseId];
          if (!meta) return null;
          const problems = practice.problems.filter((problem) => problem.courseId === courseId);
          const solved = problems.filter((problem) => practice.status[problem.id]?.solved).length;
          return (
            <li key={courseId} className="min-w-0">
              <button
                type="button"
                onClick={() => openSet(onNavigate, courseId)}
                className="dash-rise dash-lift practice-card group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-left"
                style={
                  {
                    "--dash-delay": `${(index + 2) * 60}ms`,
                    "--set-colour": meta.colour,
                  } as CSSProperties
                }
              >
                <span aria-hidden="true" className="practice-band block h-16 w-full" />
                <span className="-mt-9 flex flex-1 flex-col px-5 pb-5">
                  <Monogram courseId={courseId} />
                  <span className="mt-4 text-[1.25rem] leading-tight font-semibold">
                    {meta.title}
                  </span>
                  <span className="mt-2 line-clamp-3 text-[0.875rem] text-muted">
                    {meta.summary}
                  </span>
                  <span className="mt-auto block w-full pt-5">
                    <span className="block border-t border-line pt-4" />
                    <span className="flex items-center justify-between gap-3 text-[0.875rem]">
                      <span className="inline-flex items-center gap-2">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          className="size-4 text-muted"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        >
                          <rect x="4.5" y="3" width="11" height="14" rx="1.5" />
                          <path d="M7.5 7h5M7.5 10h5M7.5 13h3" strokeLinecap="round" />
                        </svg>
                        {count(problems.length, "problem")}
                      </span>
                      <span className="font-mono text-[0.8125rem] text-muted tabular-nums">
                        {solved}/{problems.length} solved
                      </span>
                    </span>
                    <span className="mt-2 flex items-center gap-2 text-[0.8125rem] text-muted">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        className="size-4"
                        fill="currentColor"
                      >
                        <rect x="4" y="11" width="2.6" height="5" rx="0.6" />
                        <rect x="8.7" y="7" width="2.6" height="9" rx="0.6" />
                        <rect x="13.4" y="3.5" width="2.6" height="12.5" rx="0.6" />
                      </svg>
                      {meta.level}
                    </span>
                    <span className="mt-3 block">
                      <Bar
                        share={problems.length ? solved / problems.length : 0}
                        label={`${meta.title}: solved`}
                      />
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One course's set: a banner with progress, then its problems topic by topic. */
function CoursePractice({
  data,
  courseId,
  onNavigate,
}: Omit<Props, "topic" | "source"> & { courseId: string }) {
  const { practice } = data;
  const meta = PRACTICE_META[courseId];
  const problems = practice.problems.filter((problem) => problem.courseId === courseId);
  const solved = problems.filter((problem) => practice.status[problem.id]?.solved).length;
  const tally = practiceTally(practice, problems);
  const next = problems.find((problem) => !practice.status[problem.id]?.solved) ?? problems[0];
  const sections = (PRACTICE_SECTIONS[courseId as keyof typeof PRACTICE_SECTIONS] ?? [])
    .map((section) => ({
      ...section,
      problems: problems.filter((problem) => problem.section === section.title),
    }))
    .filter((section) => section.problems.length > 0);
  const rest = problems.filter(
    (problem) => !sections.some((section) => section.title === problem.section),
  );
  if (rest.length) sections.push({ title: "More problems", summary: "", tags: [], problems: rest });
  const firstOpen = Math.max(
    0,
    sections.findIndex((section) =>
      section.problems.some((problem) => !practice.status[problem.id]?.solved),
    ),
  );
  const [open, setOpen] = useState<Set<number>>(() => new Set([firstOpen]));
  if (!meta) return null;

  return (
    <div className="space-y-6">
      <div className="dash-rise">
        <BackToSets onNavigate={onNavigate} />
      </div>
      <section
        aria-labelledby="tab-title"
        className="practice-banner dash-rise relative overflow-hidden rounded-2xl border border-line p-5 sm:p-8"
        style={{ "--set-colour": meta.colour, "--dash-delay": "60ms" } as CSSProperties}
      >
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
          <Monogram courseId={courseId} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <Pill tone="plain">{meta.level}</Pill>
              <Pill tone={solved === problems.length && problems.length > 0 ? "success" : "muted"}>
                {solved === problems.length && problems.length > 0
                  ? "All solved"
                  : `${solved} solved`}
              </Pill>
            </div>
            <h1
              id="tab-title"
              tabIndex={-1}
              className="mt-3 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance outline-none sm:text-[2.25rem]"
            >
              {meta.title}
            </h1>
            <p className="mt-2 max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
              {meta.summary}
            </p>
            <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.875rem]">
              <div className="flex gap-1.5">
                <dt className="sr-only">Problems</dt>
                <dd className="font-medium">{count(problems.length, "problem")}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="sr-only">Topics</dt>
                <dd className="font-medium">{count(sections.length, "topic")}</dd>
              </div>
              {(["easy", "medium", "hard"] as const).map((level) => (
                <div key={level} className="flex items-center gap-1.5">
                  <dt>
                    <DifficultyLabel difficulty={level} />
                  </dt>
                  <dd className="font-mono tabular-nums">
                    {tally[level].solved}/{tally[level].total}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <div className="min-w-[12rem] flex-1">
                <div className="mb-1.5 flex justify-between text-[0.8125rem]">
                  <span className="text-muted">Your progress</span>
                  <span className="font-mono tabular-nums">
                    {problems.length ? Math.round((solved / problems.length) * 100) : 0}%
                  </span>
                </div>
                <Bar
                  share={problems.length ? solved / problems.length : 0}
                  label={`${meta.title} progress`}
                />
              </div>
              {next && (
                <a
                  href={taskHref(next.id)}
                  className="group inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
                >
                  {solved > 0 ? "Continue practising" : "Start practising"}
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
              )}
            </div>
          </div>
        </div>
      </section>

      <ol className="space-y-4">
        {sections.map((section, index) => {
          const expanded = open.has(index);
          const done = section.problems.filter(
            (problem) => practice.status[problem.id]?.solved,
          ).length;
          const panelId = `practice-section-${index}`;
          return (
            <li key={section.title}>
              <Panel
                as="article"
                className="overflow-hidden"
                delay={2 + index}
                label={section.title}
              >
                <h2>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() =>
                      setOpen((current) => {
                        const nextOpen = new Set(current);
                        if (nextOpen.has(index)) nextOpen.delete(index);
                        else nextOpen.add(index);
                        return nextOpen;
                      })
                    }
                    className="flex w-full items-center gap-4 p-5 text-left transition-colors hover:bg-surface sm:p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-12 shrink-0 place-items-center rounded-full bg-surface font-mono text-[1.25rem] font-semibold"
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[1.125rem] leading-snug font-semibold">
                        {section.title}
                      </span>
                      {section.summary && (
                        <span className="mt-0.5 block text-[0.875rem] font-normal text-muted">
                          {section.summary}
                        </span>
                      )}
                    </span>
                    <span className="hidden shrink-0 font-mono text-[0.8125rem] text-muted tabular-nums sm:block">
                      {done}/{section.problems.length}
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className={`size-5 shrink-0 text-muted transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m5 7.5 5 5 5-5" />
                    </svg>
                  </button>
                </h2>
                <div
                  id={panelId}
                  hidden={!expanded}
                  className="practice-section border-t border-line"
                >
                  <table className="w-full table-fixed border-collapse text-left">
                    <thead className="text-[0.75rem] text-muted">
                      <tr className="border-b border-line">
                        <th scope="col" className="py-2.5 pl-5 font-medium sm:pl-6">
                          Problem name
                        </th>
                        <th scope="col" className="w-20 py-2.5 text-center font-medium sm:w-28">
                          Status
                        </th>
                        <th
                          scope="col"
                          className="w-24 py-2.5 pr-5 text-right font-medium sm:w-32 sm:pr-6"
                        >
                          Difficulty
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {section.problems.map((problem, row) => {
                        const status = practice.status[problem.id];
                        return (
                          <tr
                            key={problem.id}
                            className="dash-row group relative border-b border-line last:border-b-0 hover:bg-surface"
                            style={{ "--dash-delay": `${row * 25}ms` } as CSSProperties}
                          >
                            <td className="py-3.5 pl-5 sm:pl-6">
                              <a
                                href={taskHref(problem.id)}
                                className="text-[0.9375rem] font-medium break-words text-ink after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4"
                              >
                                {problem.title}
                              </a>
                            </td>
                            <td className="py-3.5 text-center">
                              <span className="inline-flex justify-center">
                                <DoneMark
                                  done={Boolean(status?.solved)}
                                  size={22}
                                  label={status?.solved ? "Solved" : status ? "Tried" : "Not tried"}
                                />
                              </span>
                            </td>
                            <td className="py-3.5 pr-5 text-right sm:pr-6">
                              <DifficultyLabel difficulty={problem.difficulty} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
