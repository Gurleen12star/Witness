import {
  BACKENDS,
  DATABASES,
  FRONTENDS,
  LEVELS,
  labelOf,
  type ModulePace,
  type Plan,
} from "@witness/shared";
import { pageHref } from "@/config/site";
import { Panel } from "./parts";
import { workspaceHref } from "./model";

const PACE: Record<ModulePace, string | null> = {
  full: null,
  fast: "Fast track",
  check: "Quick check",
};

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

/**
 * The plan the questionnaire made, on the dashboard: level, time, deadline, the stack and every
 * milestone in order. This is where the student lands after the plan is ready, before the editor.
 */
export function PlanPanel({ plan }: { plan: Plan }) {
  const stack = [
    labelOf(FRONTENDS, plan.stack.frontend),
    labelOf(BACKENDS, plan.stack.backend),
    labelOf(DATABASES, plan.stack.database),
  ];
  const tight = plan.pace.status === "tight";
  return (
    <Panel className="p-5 sm:p-6 lg:col-span-12" delay={1} label="Your plan">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-[1.0625rem] font-semibold">Your plan</h2>
          <p className="mt-1 max-w-[62ch] text-[0.875rem] text-pretty text-muted">
            {plan.decided
              ? "Chosen for you from your goals and the companies you aim for."
              : "Built around the stack you picked."}{" "}
            Every milestone below is on your route.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={pageHref("start", { from: "dashboard" })}
            className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3.5 text-[0.8125rem] font-medium transition-colors hover:border-ink"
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

      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line p-4">
          <dt className="text-[0.75rem] text-muted">Your level</dt>
          <dd className="mt-1 text-[1.0625rem] font-semibold">{LEVELS[plan.level].label}</dd>
        </div>
        <div className="rounded-xl border border-line p-4">
          <dt className="text-[0.75rem] text-muted">Practice</dt>
          <dd className="mt-1 text-[1.0625rem] font-semibold">
            {plan.totalHours} {plan.totalHours === 1 ? "hour" : "hours"}
          </dd>
        </div>
        <div className="rounded-xl border border-line p-4">
          <dt className="text-[0.75rem] text-muted">A day</dt>
          <dd className="mt-1 text-[1.0625rem] font-semibold">{minutes(plan.dailyMinutes)}</dd>
          <dd className="mt-0.5 text-[0.75rem] text-muted">
            About {plan.weeks} {plan.weeks === 1 ? "week" : "weeks"}
          </dd>
        </div>
        <div
          className={`rounded-xl border p-4 ${tight ? "border-signal bg-signal-soft" : "border-line"}`}
        >
          <dt className="text-[0.75rem] text-muted">Your deadline</dt>
          <dd className="mt-1 text-[1.0625rem] font-semibold">
            {plan.pace.status === "no_deadline" && "Your own pace"}
            {plan.pace.status === "on_track" && "On track"}
            {plan.pace.status === "tight" && "Tight"}
          </dd>
          {plan.pace.status === "tight" && (
            <dd className="mt-0.5 text-[0.75rem] text-ink">
              Needs {minutes(plan.pace.minutesNeeded)} a day.
            </dd>
          )}
        </div>
      </dl>

      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Your stack">
        {["HTML", "CSS", "JavaScript", ...stack].map((item) => (
          <li
            key={item}
            className="rounded-full border border-line-strong px-3 py-1 text-[0.8125rem] font-medium"
          >
            {item}
          </li>
        ))}
      </ul>

      <ol className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label="Your milestones">
        {plan.modules.map((module, index) => {
          const start = module.id === plan.startModule;
          const pace = PACE[module.pace];
          return (
            <li
              key={module.id}
              className={`rounded-xl border p-3.5 ${start ? "border-signal bg-signal-soft" : "border-line bg-canvas"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.75rem] text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {start ? (
                  <span className="rounded-full bg-signal px-2 py-0.5 text-[0.6875rem] font-semibold text-on-signal">
                    Start here
                  </span>
                ) : (
                  pace && <span className="text-[0.6875rem] font-medium text-muted">{pace}</span>
                )}
              </div>
              <p className="mt-1.5 text-[0.9375rem] leading-tight font-semibold">{module.label}</p>
              <p className="mt-0.5 text-[0.75rem] text-muted">
                {module.hours} {module.hours === 1 ? "hour" : "hours"}
              </p>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
