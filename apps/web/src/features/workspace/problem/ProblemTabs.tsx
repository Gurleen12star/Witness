import type { PublicTask, TaskProgress } from "@witness/content";
import type { Files } from "@witness/shared";
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { readNote, writeNote } from "@/lib/notebook";
import type { LearnSource, RunSummary, Walkthrough } from "../source";
import { StepsTab } from "../ThinkFirst";

const TheoryTab = lazy(() => import("./TheoryTab"));

const TABS = [
  {
    id: "description",
    label: "Description",
    icon: "M5 2.500h6l3 3v10H5zM11 2.500v3h3M7.500 9h4M7.500 12h4",
  },
  { id: "theory", label: "Theory", icon: "M13 4H5l4.500 5L5 14h8" },
  {
    id: "solution",
    label: "Solution",
    icon: "M7 11a3 3 0 1 1 2.600-4.500H16V9h-1.500v2H12V9H9.600A3 3 0 0 1 7 11Z",
  },
  {
    id: "submissions",
    label: "Submissions",
    icon: "m3 5 1.200 1.200L6.500 4M3 10l1.200 1.200L6.500 9M9 5.500h6M9 10.500h6M9 15h6",
  },
  { id: "notes", label: "Notes", icon: "M4 3h10v7l-4 4H4zM10 14v-4h4" },
] as const;
type TabId = (typeof TABS)[number]["id"];

type Props = {
  task: PublicTask;
  progress: TaskProgress;
  source: LearnSource;
  /** The statement, its examples and everything about building the answer. */
  children: ReactNode;
  onWalkthrough: () => Promise<Walkthrough>;
  onSubmissions: () => void;
  /** Changes after each submission, so the list is read again. */
  latest: string | undefined;
  onTry: (files: Files) => void;
};

/** A problem's five sides: what to do, the theory, the solution, past submissions and own notes. */
export function ProblemTabs({
  task,
  progress,
  source,
  children,
  onWalkthrough,
  onSubmissions,
  latest,
  onTry,
}: Props) {
  const [tab, setTab] = useState<TabId>("description");
  const ids = useId();
  const list = useRef<HTMLDivElement>(null);
  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const at = TABS.findIndex((entry) => entry.id === tab);
    const next = TABS[(at + step + TABS.length) % TABS.length]?.id ?? "description";
    setTab(next);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus();
  };
  return (
    <div className="@container/problem min-w-0">
      <div
        ref={list}
        role="tablist"
        aria-label="This problem"
        className="sticky -top-6 z-10 -mx-4 -mt-3 mb-5 flex gap-1 overflow-x-auto border-b border-line bg-canvas px-3 [scrollbar-width:none] sm:-mx-6 sm:px-5"
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            id={`${ids}-${entry.id}`}
            data-tab={entry.id}
            aria-selected={tab === entry.id}
            aria-controls={`${ids}-panel`}
            tabIndex={tab === entry.id ? 0 : -1}
            onKeyDown={onKey}
            onClick={() => setTab(entry.id)}
            className="-mb-px inline-flex h-12 shrink-0 items-center gap-1.5 border-b-2 border-transparent px-2 text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-selected:border-signal aria-selected:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 18 18"
              className="hidden size-4 @[34rem]/problem:block"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={entry.icon} />
            </svg>
            {entry.label}
          </button>
        ))}
      </div>
      <div
        id={`${ids}-panel`}
        role="tabpanel"
        aria-labelledby={`${ids}-${tab}`}
        className="min-w-0"
      >
        <div hidden={tab !== "description"}>{children}</div>
        {tab === "theory" && (
          <Suspense
            fallback={
              <p role="status" className="text-[0.875rem] text-muted">
                Opening the chapter…
              </p>
            }
          >
            <TheoryTab key={task.id} task={task} source={source} onTry={onTry} />
          </Suspense>
        )}
        {tab === "solution" && (
          <section aria-label="Solution" className="grid gap-3">
            <h2 className="text-[1.25rem] font-semibold tracking-[-0.01em]">Solution</h2>
            <StepsTab key={task.id} progress={progress} onWalkthrough={onWalkthrough} />
          </section>
        )}
        {tab === "submissions" && (
          <Submissions
            key={latest ?? "none"}
            source={source}
            taskId={task.id}
            onOpen={onSubmissions}
          />
        )}
        {tab === "notes" && <Notes key={task.id} id={task.id} />}
      </div>
    </div>
  );
}

function Submissions({
  source,
  taskId,
  onOpen,
}: {
  source: LearnSource;
  taskId: string;
  onOpen: () => void;
}) {
  const [runs, setRuns] = useState<RunSummary[] | null | "failed">(null);
  useEffect(() => {
    let live = true;
    source.runs(taskId).then(
      (found) =>
        live &&
        setRuns(
          found
            .filter((run) => run.kind === "submit")
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
        ),
      () => live && setRuns("failed"),
    );
    return () => {
      live = false;
    };
  }, [source, taskId]);
  return (
    <section aria-label="Submissions" className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[1.25rem] font-semibold tracking-[-0.01em]">Submissions</h2>
        {Array.isArray(runs) && runs.length > 0 && (
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium hover:border-ink"
          >
            Open the full report
          </button>
        )}
      </div>
      {runs === null ? (
        <p role="status" className="text-[0.9375rem] text-muted">
          Loading your submissions…
        </p>
      ) : runs === "failed" ? (
        <p className="text-[0.9375rem] text-muted">Your submissions didn&apos;t load. Try again.</p>
      ) : runs.length === 0 ? (
        <p className="text-[0.9375rem] text-muted">
          Nothing submitted yet. Press Submit to have your code graded with the hidden tests.
        </p>
      ) : (
        <table className="w-full text-left text-[0.875rem]">
          <thead className="text-[0.8125rem] text-muted">
            <tr className="border-b border-line">
              <th className="py-2 pr-3 font-medium">Result</th>
              <th className="py-2 pr-3 font-medium">Points</th>
              <th className="py-2 font-medium">When</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id} className="border-b border-line last:border-b-0">
                <td
                  className={`py-2.5 pr-3 font-semibold ${run.passed ? "text-success" : "text-signal-strong"}`}
                >
                  {run.passed ? "Accepted" : "Wrong answer"}
                </td>
                <td className="py-2.5 pr-3 tabular-nums">{run.points ?? 0}</td>
                <td className="py-2.5 text-muted">
                  {new Date(run.createdAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const NOTES = "witness-problem-notes";
const allNotes = (): Record<string, string> => {
  try {
    const all = JSON.parse(readNote(NOTES) ?? "{}") as unknown;
    return all && typeof all === "object" ? (all as Record<string, string>) : {};
  } catch {
    return {};
  }
};

/** The student's own notes on a problem, kept with their account. */
function Notes({ id }: { id: string }) {
  const [text, setText] = useState(() => allNotes()[id] ?? "");
  const label = useId();
  return (
    <section aria-label="Notes" className="grid gap-3">
      <h2 id={label} className="text-[1.25rem] font-semibold tracking-[-0.01em]">
        Your notes
      </h2>
      <textarea
        aria-labelledby={label}
        value={text}
        maxLength={4000}
        rows={14}
        placeholder="What was the trick? What would you do differently next time?"
        onChange={(event) => {
          const next = event.currentTarget.value;
          setText(next);
          const others = Object.entries(allNotes()).filter(([key]) => key !== id);
          const all = Object.fromEntries(next.trim() ? [...others, [id, next]] : others);
          writeNote(NOTES, JSON.stringify(all));
        }}
        className="min-h-64 w-full resize-y rounded-xl border border-line-strong bg-canvas p-3.5 text-[0.9375rem] leading-relaxed text-ink"
      />
      <p className="text-[0.8125rem] text-muted">Saved as you type. Only you can see them.</p>
    </section>
  );
}
