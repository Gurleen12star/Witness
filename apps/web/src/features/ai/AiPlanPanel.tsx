import { AI_LEVELS, AI_ROLES, type AiDraft, type AiPace, type AiPlan } from "@witness/shared";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Tabs } from "@/components/ui/Tabs";
import { Panel, Ring } from "@/features/dashboard/parts";
import { courseById, planWeeks, type AiRoute } from "./model";

const VIEWS = [
  { id: "flow", label: "Workflow" },
  { id: "written", label: "Written plan" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const PACE: Record<AiPace, { tag: string | null; note: string }> = {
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
export function AiPlanPanel({
  plan,
  answers,
  progress,
  onNavigate,
}: {
  plan: AiPlan;
  answers: AiDraft;
  progress: Partial<Record<string, number>>;
  onNavigate: (route: AiRoute) => void;
}) {
  const [view, setView] = useState<View>("flow");
  const steps = useMemo(() => planWeeks(plan), [plan]);
  const role = AI_ROLES.find((entry) => entry.id === plan.role)?.label ?? "Your role";
  const level = AI_LEVELS.find((entry) => entry.id === answers.level)?.label ?? "Not told yet";
  const last = steps.at(-1)?.to ?? plan.weeks;
  const open = (id: AiPlan["startCourse"]) => onNavigate({ tab: "learn", course: id });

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
            <ol
              className="plan-flow grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              aria-label="Your courses, in order"
            >
              {steps.map((step, index) => {
                const start = step.id === plan.startCourse;
                const share = progress[step.id] ?? 0;
                return (
                  <li
                    key={step.id}
                    className="plan-node relative"
                    style={{ "--plan-i": Math.min(index, 14) } as CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={() => open(step.id)}
                      className={`relative flex h-full w-full flex-col rounded-xl border p-3.5 text-left transition-colors ${
                        start
                          ? "dash-station-live border-signal bg-signal-soft"
                          : step.pace === "check"
                            ? "border-dashed border-line-strong bg-canvas hover:border-ink"
                            : "border-line bg-canvas hover:border-ink"
                      }`}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span
                          aria-hidden="true"
                          className={`grid size-7 place-items-center rounded-full text-[0.75rem] font-semibold tabular-nums ${
                            start
                              ? "bg-signal text-on-signal"
                              : "bg-surface text-ink ring-1 ring-line"
                          }`}
                        >
                          {index + 1}
                        </span>
                        {start ? (
                          <span className="rounded-full bg-ink px-2 py-0.5 text-[0.6875rem] font-semibold text-canvas">
                            Start here
                          </span>
                        ) : (
                          PACE[step.pace].tag && (
                            <span className="text-[0.6875rem] font-medium text-muted">
                              {PACE[step.pace].tag}
                            </span>
                          )
                        )}
                      </span>
                      <span className="mt-2 text-[0.9375rem] leading-tight font-semibold break-words">
                        {step.title}
                      </span>
                      <span className="mt-1 text-[0.75rem] text-muted">
                        {span(step)}, {hours(step.hours)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="plan-meter mt-auto block h-1 w-full translate-y-1 overflow-hidden rounded-full bg-surface"
                      >
                        <span
                          className="plan-meter-fill block h-full rounded-full bg-signal"
                          style={{ width: `${Math.round(share * 100)}%` }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
              <li
                className="plan-node plan-goal relative sm:col-span-2 lg:col-span-4"
                style={{ "--plan-i": Math.min(steps.length, 15) } as CSSProperties}
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: "simulation" })}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-ink bg-ink px-4 py-3.5 text-left text-canvas"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-signal text-on-signal"
                  >
                    <Icon path="M5 21V4M5 4h11l-2 4 2 4H5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] font-semibold">
                      Ready to apply by week {last}
                    </span>
                    <span className="block text-[0.8125rem] opacity-80">
                      A project people can open, then timed simulations for your role.
                    </span>
                  </span>
                </button>
              </li>
            </ol>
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
