import { useState, type CSSProperties, type ReactNode } from "react";
import { BACKENDS, DATABASES, FRONTENDS, LEVELS, labelOf, type Plan } from "@witness/shared";
import { Tabs } from "@/components/ui/Tabs";
import { pageHref } from "@/config/site";
import { Panel } from "./parts";
import { workspaceHref } from "./model";
import { MODULE_OUTCOMES, PACE_NOTE, schedule, weekSpan } from "./plan-schedule";

const PACE_TAG = { full: null, fast: "Fast track", check: "Quick check" } as const;

/** "45 minutes", "1 hour", "1 hour 30 minutes". */
function minutes(total: number) {
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  const parts = [
    hours ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "",
    rest ? `${rest} minutes` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

type View = "flow" | "written";
const VIEWS = [
  { id: "flow", label: "Workflow" },
  { id: "written", label: "Written plan" },
] as const;

/**
 * The plan the questionnaire made, on the dashboard. The workflow view draws it as connected steps
 * on a calendar; the written view reads like a short document of what each step is for.
 */
export function PlanPanel({
  plan,
  shareOf,
}: {
  plan: Plan;
  /** How much of a step's course is done, from 0 to 1. */
  shareOf: (step: { id: string; label: string }) => number;
}) {
  const [view, setView] = useState<View>("flow");
  const steps = schedule(plan);
  const lastWeek = steps.at(-1)?.toWeek ?? plan.weeks;
  const stack = [
    "HTML",
    "CSS",
    "JavaScript",
    labelOf(FRONTENDS, plan.stack.frontend),
    labelOf(BACKENDS, plan.stack.backend),
    labelOf(DATABASES, plan.stack.database),
  ];

  return (
    <Panel className="overflow-hidden lg:col-span-12" delay={1} label="Your plan">
      <div className="plan-hero relative px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="plan-badge grid size-11 shrink-0 place-items-center rounded-xl bg-signal text-on-signal"
            >
              <RouteIcon />
            </span>
            <div className="min-w-0">
              <h2 className="text-[1.125rem] font-semibold">Your plan</h2>
              <p className="mt-1 max-w-[62ch] text-[0.875rem] text-pretty text-muted">
                {plan.decided
                  ? "Chosen for you from your goals and the companies you aim for."
                  : "Built around the stack you picked."}{" "}
                {steps.length} steps, about {lastWeek} {lastWeek === 1 ? "week" : "weeks"} at{" "}
                {minutes(plan.dailyMinutes)} a day.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={pageHref("start", { from: "dashboard" })}
              className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.8125rem] font-medium transition-colors hover:border-ink"
            >
              Change my plan
            </a>
            <a
              href={workspaceHref()}
              className="inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[0.8125rem] font-medium text-canvas transition-colors hover:bg-ink/85"
            >
              Open the editor
            </a>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <Stat icon={<LevelIcon />} term="Your level" index={0}>
            {LEVELS[plan.level].label}
          </Stat>
          <Stat icon={<ClockIcon />} term="Practice" index={1}>
            {plan.totalHours} {plan.totalHours === 1 ? "hour" : "hours"}
          </Stat>
          <Stat icon={<CalendarIcon />} term="A day" index={2} note={<WeekRhythm />}>
            {minutes(plan.dailyMinutes)}
          </Stat>
          <Stat
            icon={<FlagIcon />}
            term="Your deadline"
            index={3}
            tone={plan.pace.status === "tight" ? "warn" : "plain"}
            note={
              plan.pace.status === "tight"
                ? `Needs ${minutes(plan.pace.minutesNeeded)} a day`
                : plan.deadlineWeeks
                  ? `${plan.deadlineWeeks} weeks to go`
                  : undefined
            }
          >
            {plan.pace.status === "no_deadline" && "Your own pace"}
            {plan.pace.status === "on_track" && "On track"}
            {plan.pace.status === "tight" && "Tight"}
          </Stat>
        </dl>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Your stack">
          {stack.map((item, index) => (
            <li
              key={item}
              className="plan-chip rounded-full border border-line-strong bg-canvas px-3 py-1 text-[0.8125rem] font-medium"
              style={{ "--plan-i": index } as CSSProperties}
            >
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-line px-5 py-5 sm:px-6">
        <Tabs
          items={VIEWS}
          value={view}
          onChange={setView}
          label="How to show your plan"
          idPrefix="plan-view"
          controls="plan-view-panel"
          variant="segment"
          className="max-w-xs"
        />
        <div
          id="plan-view-panel"
          role="tabpanel"
          aria-labelledby={`plan-view-${view}`}
          className="mt-5"
        >
          {view === "flow" ? (
            <ol
              className="plan-flow grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              aria-label="Your milestones"
            >
              {steps.map((step, index) => {
                const tag = PACE_TAG[step.pace];
                const done = Math.round(shareOf(step) * 100);
                return (
                  <li
                    key={step.id}
                    className="plan-node relative"
                    style={{ "--plan-i": index } as CSSProperties}
                  >
                    <div
                      className={`relative h-full rounded-xl border p-3.5 transition-colors ${
                        step.start
                          ? "dash-station-live border-signal bg-signal-soft"
                          : step.pace === "check"
                            ? "border-dashed border-line-strong bg-canvas"
                            : "border-line bg-canvas hover:border-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`grid size-7 place-items-center rounded-full text-[0.75rem] font-semibold tabular-nums ${
                            step.start
                              ? "bg-signal text-on-signal"
                              : "bg-surface text-ink ring-1 ring-line"
                          }`}
                          aria-hidden="true"
                        >
                          {index + 1}
                        </span>
                        {step.start ? (
                          <span className="rounded-full bg-ink px-2 py-0.5 text-[0.6875rem] font-semibold text-canvas">
                            Start here
                          </span>
                        ) : (
                          tag && (
                            <span className="text-[0.6875rem] font-medium text-muted">{tag}</span>
                          )
                        )}
                      </div>
                      <p className="mt-2 text-[0.9375rem] leading-tight font-semibold break-words">
                        <span className="sr-only">Step {index + 1}: </span>
                        {step.label}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-2 text-[0.75rem] text-muted">
                        <span>{weekSpan(step)}</span>
                        <span aria-hidden="true">/</span>
                        <span>
                          {step.hours} {step.hours === 1 ? "hour" : "hours"}
                        </span>
                        <span className="ml-auto tabular-nums">{done}% done</span>
                      </p>
                      <span
                        className="plan-meter mt-3 block h-1 overflow-hidden rounded-full bg-surface"
                        aria-hidden="true"
                      >
                        <span
                          className="plan-meter-fill block h-full rounded-full bg-signal"
                          style={{ width: `${done}%` }}
                        />
                      </span>
                    </div>
                  </li>
                );
              })}
              <li
                className="plan-node plan-goal relative sm:col-span-2 lg:col-span-4"
                style={{ "--plan-i": steps.length } as CSSProperties}
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-ink bg-ink px-4 py-3.5 text-canvas">
                  <span
                    aria-hidden="true"
                    className="grid size-8 place-items-center rounded-full bg-signal text-on-signal"
                  >
                    <FlagIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.9375rem] font-semibold">
                      <span className="sr-only">Finish: </span>Ready to apply by week {lastWeek}
                    </p>
                    <p className="text-[0.8125rem] opacity-80">
                      A deployed project for your portfolio, then a mock interview with Witty.
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          ) : (
            <article className="plan-doc max-w-[72ch]" aria-label="Your plan, written out">
              <h3 className="text-[1rem] font-semibold">Your plan, written out</h3>
              <p className="mt-1.5 text-[0.875rem] text-pretty text-muted">
                You start at the{" "}
                <strong className="font-semibold text-ink">
                  {LEVELS[plan.level].label.toLowerCase()}
                </strong>{" "}
                level and practise {minutes(plan.dailyMinutes)} a day, six days a week. That is{" "}
                {plan.totalHours} hours in all, about {lastWeek} weeks.
                {plan.pace.status === "tight" &&
                  ` To meet your deadline, aim for ${minutes(plan.pace.minutesNeeded)} a day instead.`}
              </p>
              <ol className="mt-4 space-y-3">
                {steps.map((step, index) => (
                  <li
                    key={step.id}
                    className="plan-node grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-xl border border-line p-3.5"
                    style={{ "--plan-i": index } as CSSProperties}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 grid size-6 place-items-center rounded-full text-[0.6875rem] font-semibold ${
                        step.start ? "bg-signal text-on-signal" : "bg-surface ring-1 ring-line"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-baseline gap-x-2 text-[0.9375rem] font-semibold">
                        <span>{step.label}</span>
                        <span className="text-[0.75rem] font-normal text-muted">
                          {weekSpan(step)}, {step.hours} {step.hours === 1 ? "hour" : "hours"}
                        </span>
                        {step.start && (
                          <span className="rounded-full bg-signal-soft px-2 text-[0.6875rem] font-semibold text-ink ring-1 ring-signal">
                            Start here
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[0.8125rem] text-muted">{PACE_NOTE[step.pace]}</p>
                      <ul className="mt-2 space-y-1">
                        {(MODULE_OUTCOMES[step.id] ?? []).map((line) => (
                          <li key={line} className="flex gap-2 text-[0.8125rem]">
                            <TickIcon />
                            <span className="min-w-0">{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-[0.875rem] text-muted">
                After the last step you deploy a project of your own and take a mock interview. Your
                plan moves with you: change it any time from “Change my plan”.
              </p>
            </article>
          )}
        </div>
      </div>
    </Panel>
  );
}

function Stat({
  icon,
  term,
  children,
  note,
  index,
  tone = "plain",
}: {
  icon: ReactNode;
  term: string;
  children: ReactNode;
  note?: ReactNode;
  index: number;
  tone?: "plain" | "warn";
}) {
  return (
    <div
      className={`plan-stat min-w-0 rounded-xl border p-3.5 ${
        tone === "warn" ? "border-signal bg-signal-soft" : "border-line bg-canvas"
      }`}
      style={{ "--plan-i": index } as CSSProperties}
    >
      <dt className="flex items-center gap-1.5 text-[0.75rem] text-muted">
        <span aria-hidden="true" className="text-signal">
          {icon}
        </span>
        {term}
      </dt>
      <dd className="mt-1 text-[1rem] leading-tight font-semibold break-words">{children}</dd>
      {note && <dd className="mt-1 text-[0.75rem] text-muted">{note}</dd>}
    </div>
  );
}

/** Six practice days and a rest day. */
function WeekRhythm() {
  return (
    <span
      className="flex items-center gap-1"
      role="img"
      aria-label="Six practice days, one rest day"
    >
      {Array.from({ length: 7 }, (_, day) => (
        <span
          key={day}
          aria-hidden="true"
          className={`plan-day size-2 rounded-full ${day < 6 ? "bg-signal" : "bg-line-strong"}`}
          style={{ "--plan-i": day } as CSSProperties}
        />
      ))}
    </span>
  );
}

const svg = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function RouteIcon() {
  return (
    <svg {...svg} width={22} height={22}>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
    </svg>
  );
}
function LevelIcon() {
  return (
    <svg {...svg}>
      <path d="M4 20V14M10 20V9M16 20V4M22 20H2" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg {...svg}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
function CalendarIcon() {
  return (
    <svg {...svg}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}
function FlagIcon() {
  return (
    <svg {...svg}>
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}
function TickIcon() {
  return (
    <svg
      {...svg}
      width={14}
      height={14}
      className="mt-0.5 shrink-0 text-success"
      aria-hidden="true"
    >
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  );
}
