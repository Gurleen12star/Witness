import {
  CAMPUS_LIMITS,
  CAMPUS_STANDING,
  campusCsv,
  campusStanding,
  showCampusCode,
  TRACKS,
  type CampusBatch,
  type CampusReport,
  type CampusStanding,
  type CampusStudent,
} from "@witness/shared";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { pageHref } from "@/config/site";
import { Tag, ViewHead } from "@/features/desk/parts";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { LearnError } from "@/features/workspace/call";
import type { CampusSource } from "./api";
import { Failure, Loading } from "./parts";
import { field, problemText, type Go } from "./shared";

const SHORT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const day = (date: string) => SHORT.format(new Date(`${date}T00:00:00Z`));
const STANDINGS = Object.keys(CAMPUS_STANDING) as CampusStanding[];
const DOT: Record<CampusStanding, string> = {
  active: "bg-success",
  quiet: "bg-signal",
  away: "bg-[var(--code-keyword)]",
  new: "bg-line-strong",
};

/** One batch: how it's going, who needs a nudge, and which topics to teach again. */
export function BatchReport({
  source,
  id,
  go,
  onOpen,
}: {
  source: CampusSource;
  id: string;
  go: Go;
  onOpen: (query: string) => void;
}) {
  const [report, setReport] = useState<CampusReport | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(() => {
    source.report(id).then(setReport, setError);
  }, [source, id]);
  useEffect(load, [load]);
  if (error)
    return (
      <div className="grid justify-items-start gap-4">
        <Failure
          error={error}
          onAgain={() => {
            setError(null);
            load();
          }}
        />
        {error instanceof LearnError && error.kind === "not-found" && (
          <a {...go("")} className={quietButton}>
            All batches
          </a>
        )}
      </div>
    );
  if (!report) return <Loading />;
  const { batch, students, topics, weeks, today } = report;
  const sample = source.local && batch.id === "sample";
  const count = (standing: CampusStanding) =>
    students.filter((student) => campusStanding(student, today) === standing).length;
  const marked = students.filter((student) => student.tests.average !== null);
  const average = marked.length
    ? Math.round(
        marked.reduce((sum, student) => sum + (student.tests.average ?? 0), 0) / marked.length,
      )
    : null;
  const save = () => {
    const url = URL.createObjectURL(
      // The mark at the start tells Excel the file is in UTF-8, so names keep their letters.
      new Blob(["\uFEFF", campusCsv(report)], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${batch.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "batch"}-${today}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <div className="campus-report grid min-w-0 gap-10">
      <ViewHead
        title={batch.name}
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <a {...go("")} data-noprint className="underline hover:text-ink">
              All batches
            </a>
            {sample && <Tag tone="signal">Sample data: these students are made up</Tag>}
          </span>
        }
        lead={`${batch.college}. ${batch.students} ${batch.students === 1 ? "student" : "students"}, as of ${day(today)}.`}
        action={
          students.length > 0 && (
            <span data-noprint className="flex flex-wrap gap-2">
              <button type="button" className={quietButton} onClick={() => window.print()}>
                Print
              </button>
              <button type="button" className={primaryButton} onClick={save}>
                Download as CSV
              </button>
            </span>
          )
        }
      />
      <Invitation
        source={source}
        batch={batch}
        fixed={sample}
        onChange={(next) => setReport({ ...report, batch: next })}
        onRemoved={() => onOpen("")}
      />
      {students.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong px-5 py-8 text-[0.9375rem] text-muted">
          Nobody has joined yet. Send the link above to your students; each one shows here as soon
          as they join.
        </p>
      ) : (
        <>
          <dl className="grid min-w-0 grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 sm:grid-cols-4">
            {[
              ["Learned this week", `${count("active")} of ${students.length}`],
              ["Away or not begun", String(count("away") + count("new"))],
              [
                "Tasks solved by each",
                String(
                  Math.round(
                    students.reduce((sum, student) => sum + student.solved, 0) / students.length,
                  ),
                ),
              ],
              ["Average test mark", average === null ? "No tests yet" : `${average}%`],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[0.8125rem] text-muted">{label}</dt>
                <dd className="mt-0.5 text-[1.5rem] font-semibold tracking-[-0.02em] tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid min-w-0 gap-10 lg:grid-cols-2">
            {weeks.length > 0 && <Weeks weeks={weeks} total={students.length} />}
            {topics.length > 0 && <Topics topics={topics} />}
          </div>
          <Students
            report={report}
            sample={sample}
            onRemove={async (student) => {
              await source.removeStudent(batch.id, student);
              load();
            }}
          />
        </>
      )}
    </div>
  );
}

/** The code and link to hand out, and what can be changed about the batch. */
function Invitation({
  source,
  batch,
  fixed,
  onChange,
  onRemoved,
}: {
  source: CampusSource;
  batch: CampusBatch;
  fixed: boolean;
  onChange: (batch: CampusBatch) => void;
  onRemoved: () => void;
}) {
  const ids = useId();
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const link = `${window.location.origin}${window.location.pathname}?join=${batch.code}`;
  const change = (changes: Parameters<CampusSource["change"]>[1]) => {
    setBusy(true);
    setProblem(null);
    source
      .change(batch.id, changes)
      .then(
        (next) => {
          onChange(next);
          setName(null);
          setCopied(false);
        },
        (error: unknown) => setProblem(problemText(error)),
      )
      .finally(() => setBusy(false));
  };
  return (
    <section
      data-noprint
      aria-label="Invite students"
      className="grid min-w-0 gap-4 rounded-2xl border border-line bg-canvas p-5"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-4">
        <div className="min-w-0">
          <p className="text-[0.8125rem] text-muted">
            {batch.open ? "Code for your students" : "Closed: nobody new can join"}
          </p>
          <p
            className={`font-mono text-[1.75rem] font-medium tracking-[0.04em] ${batch.open ? "" : "text-muted line-through"}`}
          >
            {showCampusCode(batch.code)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={quietButton}
            disabled={!batch.open}
            onClick={() => {
              void navigator.clipboard?.writeText(link).then(
                () => setCopied(true),
                () => setProblem(`Copying is blocked here. The link is ${link}`),
              );
            }}
          >
            <span aria-live="polite">{copied ? "Link copied" : "Copy the link"}</span>
          </button>
          {!fixed && (
            <>
              <button
                type="button"
                className={quietButton}
                disabled={busy}
                onClick={() => change({ open: !batch.open })}
              >
                {batch.open ? "Close joining" : "Open joining"}
              </button>
              <button
                type="button"
                className={quietButton}
                disabled={busy}
                onClick={() => change({ newCode: true })}
              >
                New code
              </button>
              <button
                type="button"
                className={quietButton}
                disabled={busy}
                onClick={() => setName(name === null ? batch.name : null)}
                aria-expanded={name !== null}
              >
                Rename
              </button>
              <button
                type="button"
                className={quietButton}
                disabled={busy}
                onClick={() => setSure(!sure)}
                aria-expanded={sure}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
      {name !== null && (
        <form
          className="flex min-w-0 flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) change({ name: name.trim() });
          }}
        >
          <label htmlFor={`${ids}-name`} className="min-w-0 flex-1 text-[0.875rem] font-medium">
            New name
            <input
              id={`${ids}-name`}
              value={name}
              maxLength={CAMPUS_LIMITS.name}
              autoComplete="off"
              onChange={(event) => setName(event.currentTarget.value)}
              className={`${field} h-10! max-w-80`}
            />
          </label>
          <button type="submit" disabled={busy || !name.trim()} className={primaryButton}>
            Save name
          </button>
        </form>
      )}
      {sure && (
        <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
          <p className="min-w-0 flex-1 basis-60">
            Delete this batch? The report goes for good. Your students keep all their work.
          </p>
          <button
            type="button"
            className={primaryButton}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              source.remove(batch.id).then(onRemoved, (error: unknown) => {
                setProblem(problemText(error));
                setBusy(false);
              });
            }}
          >
            Delete batch
          </button>
        </div>
      )}
      {problem && (
        <p role="alert" className="text-[0.875rem] break-words text-signal">
          {problem}
        </p>
      )}
      {source.local && !fixed && (
        <p className="text-[0.8125rem] text-muted">
          In this preview a batch stays in this browser. Open the link here to join it yourself and
          see how it looks.
        </p>
      )}
    </section>
  );
}

/** Students who learned in each of the last weeks: one series, every bar with its number. */
function Weeks({ weeks, total }: { weeks: CampusReport["weeks"]; total: number }) {
  const top = Math.max(1, ...weeks.map((week) => week.active));
  const [first, last] = [weeks.at(-3), weeks.at(-2)];
  const trend =
    first && last && last.active !== first.active
      ? last.active > first.active
        ? "More students learned last week than the week before."
        : "Fewer students learned last week than the week before."
      : "About as many students learned last week as the week before.";
  return (
    <section aria-labelledby="campus-weeks" className="min-w-0">
      <h2 id="campus-weeks" className="text-[1.125rem] font-semibold">
        Students learning each week
      </h2>
      <p className="mt-1 text-[0.875rem] text-muted">{trend}</p>
      <ol className="mt-4 flex h-48 min-w-0 items-end gap-1.5 sm:gap-2.5">
        {weeks.map((week, i) => (
          <li
            key={week.week}
            title={`Week of ${day(week.week)}: ${week.active} of ${total} students, ${week.solved} tasks solved`}
            className="flex h-full min-w-0 flex-1 flex-col justify-end text-center"
          >
            <span className="text-[0.8125rem] font-medium tabular-nums">{week.active}</span>
            <span
              aria-hidden="true"
              className={`mt-1 block rounded-t-[4px] ${i === weeks.length - 1 ? "bg-signal/45" : "bg-signal"}`}
              style={{ height: `${Math.max(1.5, (week.active / top) * 74)}%` }}
            />
            <span className="mt-1.5 truncate text-[0.6875rem] text-muted sm:text-[0.75rem]">
              <span className="sr-only">students learned in the week of </span>
              {day(week.week)}
              <span className="sr-only">, and {week.solved} tasks were solved</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[0.8125rem] text-muted">
        Weeks begin on Monday. The last bar is this week, still going.
      </p>
    </section>
  );
}

function Topics({ topics }: { topics: CampusReport["topics"] }) {
  const [all, setAll] = useState(false);
  const shown = all ? topics : topics.slice(0, 6);
  return (
    <section aria-labelledby="campus-topics" className="min-w-0">
      <h2 id="campus-topics" className="text-[1.125rem] font-semibold">
        Topics to teach again
      </h2>
      <p className="mt-1 text-[0.875rem] text-muted">
        Students who tried a task of the topic and haven't solved it yet.
      </p>
      <ul className="mt-4 grid min-w-0 gap-3.5">
        {shown.map((topic) => (
          <li key={topic.module} className="min-w-0">
            <div className="flex min-w-0 items-baseline justify-between gap-4 text-[0.9375rem]">
              <span className="min-w-0 break-words">
                <span className="font-medium">{topic.title}</span>{" "}
                <span className="text-[0.8125rem] text-muted">{topic.courseTitle}</span>
              </span>
              <span className="shrink-0 text-[0.8125rem] tabular-nums">
                {topic.stuck} of {topic.tried}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="mt-1.5 block h-2 overflow-hidden rounded-full bg-surface-strong"
            >
              <span
                className="block h-full rounded-full bg-signal"
                style={{ width: `${(topic.stuck / topic.tried) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      {topics.length > 6 && (
        <button
          type="button"
          data-noprint
          onClick={() => setAll(!all)}
          className="mt-4 text-[0.875rem] font-medium underline"
        >
          {all ? "Show fewer" : `Show all ${topics.length}`}
        </button>
      )}
    </section>
  );
}

const COLUMNS = [
  { key: "name", label: "Student" },
  { key: "lastDay", label: "Last day" },
  { key: "days", label: "Days in 30" },
  { key: "lessons", label: "Lessons" },
  { key: "solved", label: "Solved" },
  { key: "points", label: "Points" },
  { key: "average", label: "Test mark" },
] as const;
type Column = (typeof COLUMNS)[number]["key"];
const valueOf = (student: CampusStudent, column: Column): string | number =>
  column === "average" ? (student.tests.average ?? -1) : (student[column] ?? "");

function Students({
  report: { students, today },
  sample,
  onRemove,
}: {
  report: CampusReport;
  sample: boolean;
  onRemove: (id: string) => Promise<void>;
}) {
  const ids = useId();
  const [search, setSearch] = useState("");
  const [standing, setStanding] = useState<CampusStanding | "all">("all");
  const [sort, setSort] = useState<{ column: Column; down: boolean }>({
    column: "points",
    down: true,
  });
  const [removing, setRemoving] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const shown = useMemo(() => {
    const text = search.trim().toLowerCase();
    return students
      .filter(
        (student) =>
          (standing === "all" || campusStanding(student, today) === standing) &&
          (!text || `${student.name} ${student.roll}`.toLowerCase().includes(text)),
      )
      .sort((a, b) => {
        const [one, two] = [valueOf(a, sort.column), valueOf(b, sort.column)];
        const order =
          typeof one === "number" && typeof two === "number"
            ? one - two
            : String(one).localeCompare(String(two), "en", { numeric: true });
        return (
          (sort.down ? -order : order) || a.roll.localeCompare(b.roll, "en", { numeric: true })
        );
      });
  }, [students, today, search, standing, sort]);
  return (
    <section aria-labelledby={`${ids}-title`} className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
        <h2 id={`${ids}-title`} className="text-[1.125rem] font-semibold">
          Students
        </h2>
        <div data-noprint className="flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            value={search}
            aria-label="Find a student by name or roll number"
            placeholder="Name or roll number"
            onChange={(event) => setSearch(event.currentTarget.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] sm:w-56"
          />
          <select
            value={standing}
            aria-label="Show students who"
            onChange={(event) => setStanding(event.currentTarget.value as CampusStanding | "all")}
            className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] sm:w-auto"
          >
            <option value="all">Everyone</option>
            {STANDINGS.map((key) => (
              <option key={key} value={key}>
                {CAMPUS_STANDING[key]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p role="status" className="mt-2 text-[0.8125rem] text-muted">
        {shown.length} of {students.length} shown
      </p>
      {shown.length > 0 && (
        <div
          role="region"
          aria-label="Students of the batch"
          // A wide table scrolls by the keyboard too.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="relative mt-3 max-w-full overflow-x-auto rounded-2xl border border-line bg-canvas"
        >
          <table className="w-full min-w-[46rem] text-left text-[0.875rem]">
            <thead>
              <tr className="border-b border-line">
                {COLUMNS.map((column) => {
                  const on = sort.column === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={on ? (sort.down ? "descending" : "ascending") : "none"}
                      className={column.key === "name" ? "min-w-56 pr-3 pl-5" : "px-3 text-right"}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSort({
                            column: column.key,
                            down: on ? !sort.down : column.key !== "name",
                          })
                        }
                        className={`inline-flex h-11 items-center gap-1 ${column.key === "name" ? "flex-row-reverse" : ""} text-[0.8125rem] font-medium whitespace-nowrap hover:text-ink ${on ? "text-ink" : "text-muted"}`}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 10 10"
                          className={`size-2.5 transition-transform ${on ? "" : "opacity-0"} ${on && !sort.down ? "rotate-180" : ""}`}
                          fill="currentColor"
                        >
                          <path d="M1.500 3h7L5 7.500z" />
                        </svg>
                        {column.label}
                      </button>
                    </th>
                  );
                })}
                <th scope="col" data-noprint className="pr-5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((student) => {
                const now = campusStanding(student, today);
                return (
                  <tr key={student.id} className="align-top">
                    <th scope="row" className="py-3 pr-3 pl-5 font-normal">
                      <span className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT[now]}`}
                        />
                        <span className="min-w-0">
                          <span className="block font-medium break-words">{student.name}</span>
                          <span className="block text-[0.8125rem] break-words text-muted">
                            {student.roll}. {CAMPUS_STANDING[now]}
                          </span>
                          <TrackLine student={student} />
                        </span>
                      </span>
                    </th>
                    <Cell>{student.lastDay ? day(student.lastDay) : "None"}</Cell>
                    <Cell>{student.days}</Cell>
                    <Cell>{student.lessons}</Cell>
                    <Cell>{student.solved}</Cell>
                    <Cell>{student.points.toLocaleString("en-IN")}</Cell>
                    <Cell>
                      {student.tests.average === null
                        ? "None"
                        : `${student.tests.average}% in ${student.tests.taken}`}
                    </Cell>
                    <td data-noprint className="py-2 pr-4 text-right">
                      {!sample && (
                        <button
                          type="button"
                          className={`h-8 rounded-md px-2 text-[0.8125rem] font-medium whitespace-nowrap ${removing === student.id ? "bg-signal text-on-signal" : "text-muted hover:text-ink"}`}
                          aria-label={`${removing === student.id ? "Yes, remove" : "Remove"} ${student.name}`}
                          onBlur={() => setRemoving(null)}
                          onClick={() => {
                            if (removing !== student.id) return setRemoving(student.id);
                            setRemoving(null);
                            onRemove(student.id).catch((error: unknown) =>
                              setProblem(problemText(error)),
                            );
                          }}
                        >
                          {removing === student.id ? "Yes, remove" : "Remove"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-3 text-[0.875rem] text-signal">
          {problem}
        </p>
      )}
      <p className="mt-3 max-w-[68ch] text-[0.8125rem] text-muted">
        These numbers show practice, not talent. Each student chose to share them, and can stop at
        any time.{" "}
        <a
          data-noprint
          href={pageHref("legal", { from: "campus", hash: "#privacy" })}
          className="underline hover:text-ink"
        >
          Privacy Notice
        </a>
      </p>
    </section>
  );
}

const Cell = ({ children }: { children: React.ReactNode }) => (
  <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{children}</td>
);

/** Which tracks the solved tasks were in, the most first. */
function TrackLine({ student }: { student: CampusStudent }) {
  const tracks = Object.entries(student.tracks)
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a);
  if (!tracks.length) return null;
  return (
    <span className="block text-[0.8125rem] text-muted">
      {tracks
        .map(([track, count]) => `${TRACKS[track as keyof typeof TRACKS].label} ${count}`)
        .join(", ")}
    </span>
  );
}
