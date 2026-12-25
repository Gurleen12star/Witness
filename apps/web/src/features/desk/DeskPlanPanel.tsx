import {
  DESK_LEVELS,
  DESK_ROLES,
  buildDeskPlan,
  readDeskAnswers,
  type DeskAnswers,
  type DeskCourseId,
  type DeskDraft,
  type DeskPace,
  type DeskPlan,
} from "@witness/shared";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Tabs } from "@/components/ui/Tabs";
import { Panel, Ring } from "@/features/dashboard/parts";
import { DESKS } from "./desks";
import { linksOf } from "./flow";
import { PathFlow } from "./PathFlow";
import { courseById, planWeeks, type DeskRoute } from "./model";

const VIEWS = [
  { id: "flow", label: "Workflow" },
  { id: "written", label: "Written plan" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const PACE: Record<DeskPace, { tag: string | null; note: string }> = {
  full: { tag: null, note: "The whole course, lesson by lesson." },
  refresher: { tag: "Refresher", note: "The parts people forget. Skip what you still know." },
  check: { tag: "Quick check", note: "A short check. If it goes well, move straight on." },
};

const hours = (n: number) => `${n} ${n === 1 ? "hour" : "hours"}`;

const span = (step: { from: number; to: number }) =>
  step.from === step.to ? `Week ${step.from}` : `Weeks ${step.from} to ${step.to}`;

/**
 * The plan made from the questionnaire, on the dashboard: as connected steps on a calendar, or
 * written out like a short document. The same panel the full stack track has.
 */
export function DeskPlanPanel({
  plan,
  answers,
  progress,
  onNavigate,
  onPlan,
}: {
  plan: DeskPlan;
  /** Makes and saves a new plan from these answers. */
  onPlan: (answers: DeskAnswers) => Promise<void>;
  answers: DeskDraft;
  progress: Partial<Record<string, number>>;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [view, setView] = useState<View>("flow");
  const [picked, setPicked] = useState<DeskCourseId | null>(null);
  /** The answers before the student moved the start, so the move can be undone. */
  const [before, setBefore] = useState<DeskDraft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const restart = async (next: DeskDraft, previous: DeskDraft | null) => {
    const read = readDeskAnswers(next);
    if (!read.ok) return setProblem(read.message);
    try {
      await onPlan(read.answers);
      setBefore(previous);
      setProblem(null);
    } catch {
      setProblem("Your plan wasn't changed. Check your connection and try again.");
    }
  };
  const steps = useMemo(() => planWeeks(plan), [plan]);
  const role = DESK_ROLES.find((entry) => entry.id === plan.role)?.label ?? "Your role";
  const level = DESK_LEVELS.find((entry) => entry.id === answers.level)?.label ?? "Not told yet";
  const last = steps.at(-1)?.to ?? plan.weeks;
  const open = (id: DeskPlan["startCourse"]) => onNavigate({ tab: "learn", course: id });

  return (
    <Panel className="overflow-hidden lg:col-span-12" delay={1} label="Your plan">
      <div className="plan-hero relative px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="plan-badge grid size-11 shrink-0 place-items-center rounded-xl bg-signal text-on-signal"
            >
              <Icon path="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" dots size={22} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[1.125rem] font-semibold">Your plan</h2>
              <p className="mt-1 max-w-[62ch] text-[0.875rem] text-pretty text-muted">
                {steps.length} courses towards {role}, about {last} {last === 1 ? "week" : "weeks"}{" "}
                at {hours(plan.hoursPerWeek)} a week.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ tab: "home", setup: true })}
              className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.8125rem] font-medium transition-colors hover:border-ink"
            >
              Change my plan
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ tab: "roadmaps" })}
              className="inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[0.8125rem] font-medium text-canvas transition-colors hover:bg-ink/85"
            >
              See the roadmap
            </button>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <Stat icon="M4 20V14M10 20V9M16 20V4M22 20H2" term="Your level" index={0}>
            {level}
          </Stat>
          <Stat icon="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2" term="In all" index={1}>
            {hours(plan.totalHours)}
          </Stat>
          <Stat
            icon="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 3v4M16 3v4"
            term="A week"
            index={2}
          >
            {hours(plan.hoursPerWeek)}
          </Stat>
          <Stat
            icon="M5 21V4M5 4h11l-2 4 2 4H5"
            term="Your deadline"
            index={3}
            warn={plan.pace.status === "tight"}
            note={
              plan.pace.status === "tight"
                ? `Needs ${hours(plan.pace.hoursNeeded)} a week`
                : plan.deadlineWeeks
                  ? `${plan.deadlineWeeks} weeks to go`
                  : undefined
            }
          >
            {plan.pace.status === "tight"
              ? "Tight"
              : plan.pace.status === "on_track"
                ? "On track"
                : "Your own pace"}
          </Stat>
        </dl>
      </div>
      <div className="border-t border-line px-5 py-5 sm:px-6">
        <Tabs
          items={VIEWS}
          value={view}
          onChange={setView}
          label="How to show your plan"
          idPrefix="ai-plan-view"
          controls="ai-plan-view-panel"
          variant="segment"
          className="max-w-xs"
        />
        <div
          id="ai-plan-view-panel"
          role="tabpanel"
          aria-labelledby={`ai-plan-view-${view}`}
          className="mt-5"
        >
          {view === "flow" ? (
            <PathFlow
              label="Your courses as a workflow"
              courses={steps.map((step) => ({
                id: step.id,
                title: step.title,
                note: `${span(step)}, ${hours(step.hours)}`,
                tag: PACE[step.pace].tag,
                share: progress[step.id] ?? 0,
              }))}
              start={plan.startCourse}
              picked={picked}
              onPick={setPicked}
              goal={{
                title: `Ready to apply by week ${last}`,
                note: "A project, then timed rounds",
                onOpen: () =>
                  onNavigate({
                    tab: DESKS[plan.track].without.includes("simulation") ? "hiring" : "simulation",
                  }),
              }}
            >
              <Chosen
                key={picked ?? "none"}
                id={picked}
                plan={plan}
                answers={answers}
                progress={progress}
                undo={before ? () => void restart(before, null) : undefined}
                onOpen={open}
                onStart={(next) => void restart(next, answers)}
                problem={problem}
              />
            </PathFlow>
          ) : (
            <article className="plan-doc max-w-[72ch]" aria-label="Your plan, written out">
              <h3 className="text-[1rem] font-semibold">Your plan, written out</h3>
              <p className="mt-1.5 text-[0.875rem] text-pretty text-muted">
                You&apos;re working towards{" "}
                <strong className="font-semibold text-ink">{role}</strong> at{" "}
                {hours(plan.hoursPerWeek)} a week. That&apos;s {hours(plan.totalHours)} in all,
                about {last} weeks.
                {plan.pace.status === "tight" &&
                  ` To meet your deadline, aim for ${hours(plan.pace.hoursNeeded)} a week instead.`}
              </p>
              <ol className="mt-4 space-y-3">
                {steps.map((step, index) => {
                  const modules = (courseById(step.id)?.levels ?? []).flatMap((l) => l.modules);
                  return (
                    <li
                      key={step.id}
                      className="plan-node grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 rounded-xl border border-line p-3.5"
                      style={{ "--plan-i": Math.min(index, 14) } as CSSProperties}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid size-6 place-items-center rounded-full text-[0.6875rem] font-semibold ${
                          step.id === plan.startCourse
                            ? "bg-signal text-on-signal"
                            : "bg-surface ring-1 ring-line"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => open(step.id)}
                          className="text-left text-[0.9375rem] font-semibold underline-offset-4 hover:underline"
                        >
                          {step.title}
                        </button>
                        <p className="text-[0.75rem] text-muted">
                          {span(step)}, {hours(step.hours)}
                        </p>
                        <p className="mt-1 text-[0.8125rem] text-muted">
                          {step.reason} {PACE[step.pace].note}
                        </p>
                        {modules.length > 0 && step.pace === "full" && (
                          <p className="mt-1.5 text-[0.8125rem]">
                            You&apos;ll cover{" "}
                            {modules
                              .slice(0, 4)
                              .map((module) => module.title)
                              .join(", ")}
                            {modules.length > 4 ? ` and ${modules.length - 4} more.` : "."}
                          </p>
                        )}
                      </div>
                      <Ring share={progress[step.id] ?? 0} size={40} label={step.title} />
                    </li>
                  );
                })}
              </ol>
            </article>
          )}
        </div>
      </div>
    </Panel>
  );
}

/** Under the workflow: what the chosen box is, and starting the plan from it. */
function Chosen({
  id,
  plan,
  answers,
  progress,
  undo,
  problem,
  onOpen,
  onStart,
}: {
  id: DeskCourseId | null;
  plan: DeskPlan;
  answers: DeskDraft;
  progress: Partial<Record<string, number>>;
  undo: (() => void) | undefined;
  problem: string | null;
  onOpen: (id: DeskCourseId) => void;
  onStart: (next: DeskDraft) => void;
}) {
  const course = plan.courses.find((entry) => entry.id === id);
  const next: DeskDraft | null = id ? { ...answers, start: "course", startCourse: id } : null;
  const preview = useMemo(() => {
    const read = next ? readDeskAnswers(next) : null;
    return read?.ok ? buildDeskPlan(read.answers) : null;
    // `next` is made from these two on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, answers]);
  const notes = (
    <>
      {problem && (
        <p role="alert" className="mt-3 text-[0.875rem] text-signal">
          {problem}
        </p>
      )}
      {undo && (
        <p role="status" className="mt-3 flex flex-wrap items-center gap-x-3 text-[0.875rem]">
          Your plan now starts at {plan.courses.find((c) => c.id === plan.startCourse)?.title}.
          <button
            type="button"
            onClick={undo}
            className="font-medium text-signal underline-offset-4 hover:underline"
          >
            Undo
          </button>
        </p>
      )}
    </>
  );
  if (!course || !id)
    return (
      <div className="mt-3">
        <p className="text-[0.8125rem] text-muted">
          Boxes side by side can be taken in any order. Choose any box to open it, or to start your
          plan from there.
        </p>
        {notes}
      </div>
    );
  const links = linksOf(
    id,
    plan.courses.map((entry) => entry.id),
  );
  const modules = (courseById(id)?.levels ?? []).flatMap((level) => level.modules);
  const dropped = preview
    ? plan.courses.filter((entry) => !preview.courses.some((other) => other.id === entry.id))
    : [];
  const short = preview?.courses.filter((entry) => entry.pace !== "full") ?? [];
  const share = progress[id] ?? 0;
  return (
    <section
      aria-label={course.title}
      className="dash-rise mt-4 grid gap-5 rounded-2xl border border-line bg-surface p-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8"
    >
      <div className="min-w-0">
        <div className="flex items-start gap-3">
          <Ring share={share} size={48} label={course.title} />
          <div className="min-w-0">
            <h3 className="text-[1.0625rem] leading-snug font-semibold">{course.title}</h3>
            <p className="mt-0.5 text-[0.8125rem] text-muted">
              {links.stage}, {hours(course.hours)}. {course.reason}.
            </p>
          </div>
        </div>
        <dl className="mt-4 grid gap-2 text-[0.875rem]">
          <Row term="Needs">{links.needs.join(", ") || "Nothing before it"}</Row>
          <Row term="Leads to">{links.opens.join(", ") || "Your goal"}</Row>
          <Row term="Inside">
            {modules
              .slice(0, 5)
              .map((module) => module.title)
              .join(", ")}
            {modules.length > 5 && ` and ${modules.length - 5} more`}
          </Row>
        </dl>
        <button
          type="button"
          onClick={() => onOpen(id)}
          className="mt-4 inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-medium text-canvas transition-colors hover:bg-ink/85"
        >
          Open this course
        </button>
      </div>
      <div className="min-w-0 border-t border-line pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
        {id === plan.startCourse ? (
          <>
            <h4 className="text-[0.9375rem] font-semibold">Your plan starts here</h4>
            <p className="mt-1.5 text-[0.875rem] text-muted">
              Choose another box if you'd rather begin somewhere else.
            </p>
          </>
        ) : (
          <>
            <h4 className="text-[0.9375rem] font-semibold">Start from here instead</h4>
            <p className="mt-1.5 text-[0.875rem] text-pretty text-muted">
              {short.length > 0
                ? `What comes before turns short: ${short.map((entry) => entry.title).join(", ")}. `
                : "Nothing has to come before it. "}
              {dropped.length > 0 &&
                `${dropped.map((entry) => entry.title).join(", ")} ${dropped.length === 1 ? "leaves" : "leave"} the plan. `}
              {preview &&
                `That makes ${hours(preview.totalHours)}, about ${preview.weeks} ${preview.weeks === 1 ? "week" : "weeks"}.`}
            </p>
            <button
              type="button"
              disabled={!preview}
              onClick={() => next && onStart(next)}
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              Start my plan here
            </button>
          </>
        )}
        {notes}
      </div>
    </section>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted">{term}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Icon({ path, dots = false, size = 16 }: { path: string; dots?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dots && (
        <>
          <circle cx="6" cy="19" r="2.5" />
          <circle cx="18" cy="5" r="2.5" />
        </>
      )}
      <path d={path} />
    </svg>
  );
}

function Stat({
  icon,
  term,
  children,
  note,
  index,
  warn = false,
}: {
  icon: string;
  term: string;
  children: ReactNode;
  note?: string | undefined;
  index: number;
  warn?: boolean;
}) {
  return (
    <div
      className={`plan-stat min-w-0 rounded-xl border p-3.5 ${
        warn ? "border-signal bg-signal-soft" : "border-line bg-canvas"
      }`}
      style={{ "--plan-i": index } as CSSProperties}
    >
      <dt className="flex items-center gap-1.5 text-[0.75rem] text-muted">
        <span className="text-signal">
          <Icon path={icon} />
        </span>
        {term}
      </dt>
      <dd className="mt-1 text-[1rem] leading-tight font-semibold break-words">{children}</dd>
      {note && <dd className="mt-1 text-[0.75rem] text-muted">{note}</dd>}
    </div>
  );
}
