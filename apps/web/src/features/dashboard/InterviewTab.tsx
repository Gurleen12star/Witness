import {
  getInterviewList,
  INTERVIEW,
  interviewCompanies,
  type InterviewItem,
  type InterviewList,
  type PracticeEntry,
} from "@witness/content";
import { useState, type CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { taskHref, type Route } from "./model";
import { Bar, DifficultyLabel, DoneMark, Panel, Pill } from "./parts";
import { practiceName } from "./practice-meta";

type Props = { data: DashboardData; onNavigate: (route: Route) => void };

const openList = (onNavigate: Props["onNavigate"], interview: string | null) =>
  onNavigate({ tab: "roadmaps", course: null, practiceCourse: null, interview });

function solvedIn(list: InterviewList, data: DashboardData) {
  return list.items.filter((item) => data.practice.status[item.id]?.solved).length;
}

/** The three interview lists, as cards on the Learn tab. */
export function InterviewCards({ data, onNavigate }: Props) {
  return (
    <section aria-labelledby="interview-title">
      <div className="dash-rise">
        <h2 id="interview-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          Interview journeys
        </h2>
        <p className="mt-1 max-w-[62ch] text-[0.875rem] text-muted">
          Fifty problems for each kind of interview, filtered by the companies that candidates say
          asked them.
        </p>
      </div>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {INTERVIEW.map((list, index) => {
          const solved = solvedIn(list, data);
          const companies = interviewCompanies(list);
          return (
            <li key={list.id} className="min-w-0">
              <button
                type="button"
                onClick={() => openList(onNavigate, list.id)}
                className="dash-rise fx-card group flex h-full w-full flex-col rounded-2xl border border-line bg-canvas p-5 text-left"
                style={{ "--dash-delay": `${(index + 4) * 60}ms` } as CSSProperties}
              >
                <span className="text-[1.0625rem] leading-snug font-semibold break-words">
                  {list.title}
                </span>
                <span className="mt-2 line-clamp-3 text-[0.875rem] text-muted">{list.lead}</span>
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {companies.slice(0, 4).map((company) => (
                    <span
                      key={company.name}
                      className="rounded bg-surface-strong px-1.5 py-0.5 text-[0.6875rem] text-muted"
                    >
                      {company.name}
                    </span>
                  ))}
                  {companies.length > 4 && (
                    <span className="px-1 py-0.5 text-[0.6875rem] text-muted">
                      and {companies.length - 4} more
                    </span>
                  )}
                </span>
                <span className="mt-auto block w-full pt-5">
                  <span className="mb-2 flex items-center justify-between text-[0.8125rem] text-muted">
                    <span>{solved} of 50 solved</span>
                    <span className="font-mono text-ink tabular-nums">
                      {Math.round((solved / 50) * 100)}%
                    </span>
                  </span>
                  <Bar share={solved / 50} label={`${list.title} progress`} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Back({ onNavigate }: Pick<Props, "onNavigate">) {
  return (
    <button
      type="button"
      onClick={() => openList(onNavigate, null)}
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
      All roadmaps
    </button>
  );
}

/** One interview list: filter by course or company, and open any problem. */
export function InterviewPage({ data, listId, onNavigate }: Props & { listId: string }) {
  useHeadingFocus();
  const list = getInterviewList(listId);
  const [course, setCourse] = useState<string>("all");
  const [company, setCompany] = useState<string>("all");

  if (!list) {
    return (
      <div className="space-y-6">
        <Back onNavigate={onNavigate} />
        <h1
          id="tab-title"
          tabIndex={-1}
          className="text-[1.75rem] font-semibold tracking-[-0.02em] outline-none"
        >
          That interview list isn't here
        </h1>
        <p className="max-w-[62ch] text-[0.9375rem] text-muted">
          The three lists are product companies, service companies and campus placement. Go back to
          Learn and pick one.
        </p>
      </div>
    );
  }

  const byId = new Map<string, PracticeEntry>(
    data.practice.problems.map((problem) => [problem.id, problem]),
  );
  const rows = list.items.flatMap((item) => {
    const problem = byId.get(item.id);
    return problem ? [{ item, problem }] : [];
  });
  const courses = [...new Set(rows.map((row) => row.problem.courseId))];
  const companies = interviewCompanies(list);
  const shown = rows.filter(
    ({ item, problem }) =>
      (course === "all" || problem.courseId === course) &&
      (company === "all" || item.reports.some((report) => report.company === company)),
  );
  const solved = solvedIn(list, data);
  const next = rows.find((row) => !data.practice.status[row.item.id]?.solved) ?? rows[0];

  return (
    <div className="space-y-6">
      <div className="dash-rise">
        <Back onNavigate={onNavigate} />
      </div>

      <section
        aria-labelledby="tab-title"
        className="dash-rise rounded-2xl border border-line bg-surface p-5 sm:p-8"
        style={{ "--dash-delay": "60ms" } as CSSProperties}
      >
        <div className="flex flex-wrap gap-2">
          <Pill tone={solved === 50 ? "success" : "muted"}>
            {solved === 50 ? "All solved" : `${solved} of 50 solved`}
          </Pill>
        </div>
        <h1
          id="tab-title"
          tabIndex={-1}
          className="mt-3 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance outline-none sm:text-[2.25rem]"
        >
          {list.title}
        </h1>
        <p className="mt-2 max-w-[62ch] text-[0.9375rem] text-pretty text-muted">{list.lead}</p>
        <p className="mt-2 max-w-[62ch] text-[0.875rem] text-pretty text-muted">{list.about}</p>
        <div className="mt-5 max-w-md">
          <Bar share={solved / 50} label={`${list.title} progress`} />
        </div>
        {next && (
          <a
            href={taskHref(next.item.id)}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas hover:opacity-90"
          >
            {solved === 0 ? "Start with" : "Next:"} {next.problem.title}
          </a>
        )}
      </section>

      <Panel className="p-4 sm:p-5" delay={2}>
        <p className="text-[0.8125rem] text-pretty text-muted">
          Companies and links come from public pages where candidates describe their interviews.
          Those accounts are anonymous and unchecked, so treat them as hints, not promises. Every
          problem here is written by Witness in its own words, with hidden tests. A problem with no
          company is one that is commonly asked.
        </p>
      </Panel>

      <div className="dash-rise space-y-3" style={{ "--dash-delay": "120ms" } as CSSProperties}>
        <Chips
          label="Course"
          value={course}
          onChange={setCourse}
          options={[
            { id: "all", label: "All", count: rows.length },
            ...courses.map((id) => ({
              id,
              label: practiceName(id),
              count: rows.filter((row) => row.problem.courseId === id).length,
            })),
          ]}
        />
        {companies.length > 0 && (
          <Chips
            label="Company"
            value={company}
            onChange={setCompany}
            options={[
              { id: "all", label: "All", count: rows.length },
              ...companies.map((entry) => ({
                id: entry.name,
                label: entry.name,
                count: entry.count,
              })),
            ]}
          />
        )}
      </div>

      <section aria-label="Problems" className="min-w-0">
        <p className="mb-2 text-[0.8125rem] text-muted" aria-live="polite">
          Showing {shown.length} of {rows.length}
        </p>
        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong p-8 text-center">
            <p className="text-[0.9375rem] font-medium">Nothing matches both filters</p>
            <button
              type="button"
              onClick={() => {
                setCourse("all");
                setCompany("all");
              }}
              className="mt-3 text-[0.875rem] font-medium underline underline-offset-4"
            >
              Clear the filters
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-canvas">
            <table className="w-full table-fixed text-left">
              <caption className="sr-only">{list.title}</caption>
              <thead className="sr-only">
                <tr>
                  <th>Done</th>
                  <th>Number</th>
                  <th>Problem</th>
                  <th>Course</th>
                  <th>Level</th>
                </tr>
              </thead>
              <colgroup>
                <col className="w-11 sm:w-12" />
                <col className="hidden w-12 sm:table-column" />
                <col />
                <col className="hidden w-36 md:table-column" />
                <col className="w-20 sm:w-24" />
              </colgroup>
              <tbody>
                {shown.map(({ item, problem }, index) => (
                  <Row
                    key={item.id}
                    item={item}
                    problem={problem}
                    status={data.practice.status[item.id]}
                    order={index}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Chips({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  options: { id: string; label: string; count: number }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[0.8125rem] font-medium text-muted">{label}</span>
      {options.map((option) => {
        const on = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium ${
              on
                ? "border-ink bg-ink text-canvas"
                : "border-line-strong text-ink hover:bg-surface-strong"
            }`}
          >
            {option.label}
            <span className={`text-[0.75rem] tabular-nums ${on ? "opacity-80" : "text-muted"}`}>
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Row({
  item,
  problem,
  status,
  order,
}: {
  item: InterviewItem;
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
        {item.number}
      </td>
      <td className="min-w-0 py-3 pr-3 align-top">
        <a
          href={taskHref(problem.id)}
          className="text-[0.9375rem] font-medium break-words after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4"
        >
          {problem.title}
        </a>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {item.reports.length === 0 && (
            <span className="rounded border border-line px-1.5 py-0.5 text-[0.6875rem] text-muted">
              Commonly asked
            </span>
          )}
          {item.reports.map((report) => (
            <a
              key={report.company}
              href={report.source.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${report.source.label}${report.level === "topic" ? " (the page names the subject, not this exact question)" : ""}`}
              className="relative z-10 rounded bg-signal-soft px-1.5 py-0.5 text-[0.6875rem] font-medium text-signal underline-offset-2 hover:underline"
            >
              {report.company}
              {report.level === "topic" ? " (topic)" : ""}
              <span className="sr-only">, source: {report.source.label}, opens in a new tab</span>
            </a>
          ))}
          <span className="text-[0.6875rem] text-muted md:hidden">
            {practiceName(problem.courseId)}
          </span>
        </span>
      </td>
      <td className="hidden py-3 align-top text-[0.875rem] text-muted md:table-cell">
        {practiceName(problem.courseId)}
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
