import {
  BACKENDS,
  DAILY_TARGETS,
  DATABASES,
  FRONTENDS,
  LEVELS,
  TARGETS,
  labelOf,
  type DailyTarget,
  type OnboardingAnswers,
  type Plan,
} from "@witness/shared";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { DeskCard } from "./DeskCard";
import { dailyFor, LINE_MS, MOST_MINUTES } from "./setup-plan";
import type { StepId } from "./steps";

/**
 * "Setting up your environment": each line of the plan appears and ticks in turn, as CSS
 * animations with staggered delays (nothing runs in script, and reduced motion shows them done).
 */
export function SettingUp({ lines }: { lines: string[] }) {
  return (
    <div role="status" aria-live="polite">
      <HoverHeading
        as="h1"
        className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-ink"
      >
        Setting up your environment
      </HoverHeading>
      <p className="mt-2 text-[1rem] text-muted">
        Building a plan from your answers. This takes a few seconds.
      </p>
      <div aria-hidden="true" className="mt-8 h-1 overflow-hidden rounded-full bg-surface-strong">
        <div
          className="setup-progress h-full origin-left rounded-full bg-signal"
          style={{ animationDuration: `${lines.length * LINE_MS}ms` }}
        />
      </div>
      <ol className="mt-6 flex flex-col gap-3.5 font-mono text-[0.875rem]">
        {lines.map((line, index) => (
          <li
            key={line}
            className="setup-line flex items-start gap-3 text-ink"
            style={{ animationDelay: `${index * LINE_MS}ms` }}
          >
            <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
              <span
                className="setup-spin absolute inset-0 rounded-full border-2 border-line-strong border-t-signal"
                // Turns during its own slot, then gives way to the tick.
                style={{
                  animation: `setup-spin-turn ${LINE_MS}ms linear ${index * LINE_MS}ms, setup-spin-hide 1ms linear ${(index + 1) * LINE_MS}ms forwards`,
                }}
              />
              <svg
                viewBox="0 0 16 16"
                className="setup-tick size-5 rounded-full bg-success p-0.5 text-on-success"
                style={{ animationDelay: `${(index + 1) * LINE_MS - 80}ms` }}
                fill="none"
              >
                <path
                  d="m3.5 8.5 3 3 6-7"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>{line}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** "about 3 hours 40 minutes", from minutes. */
function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [
    hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`,
    rest > 0 && `${rest} minutes`,
  ].filter(Boolean);
  return `about ${parts.join(" ")}`;
}

const PACE_LABEL = { full: null, fast: "Fast track", check: "Quick check" } as const;

/** The plan, once set up: level, stack, path, time, and the honest pace check. */
export function PlanView({
  plan,
  answers,
  firstName,
  busy,
  onUseDaily,
  onChangeAnswers,
  onChangeDeadline,
  onChangeAt,
  continueHref,
}: {
  plan: Plan;
  answers: OnboardingAnswers;
  firstName: string;
  busy: boolean;
  onUseDaily: (daily: DailyTarget) => void;
  onChangeAnswers: () => void;
  onChangeDeadline: () => void;
  /** Goes back to one question, from the desk. */
  onChangeAt?: ((step: StepId) => void) | undefined;
  continueHref: string;
}) {
  const stack = [
    labelOf(FRONTENDS, plan.stack.frontend),
    labelOf(BACKENDS, plan.stack.backend),
    labelOf(DATABASES, plan.stack.database),
  ];
  // More time a day fixes a tight plan only up to the most there is to choose; past that, the
  // honest answer is a later deadline.
  const needed = plan.pace.status === "tight" ? plan.pace.minutesNeeded : 0;
  const suggestion = needed > 0 && needed <= MOST_MINUTES ? dailyFor(needed) : null;
  return (
    <div className="plan-in">
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div>
          <HoverHeading
            as="h1"
            className="text-[clamp(1.875rem,1.4rem+1.8vw,2.75rem)] leading-[1.08] font-[650] tracking-[-0.03em] text-ink"
          >
            {firstName ? `${firstName}, your workspace is ready` : "Your workspace is ready"}
          </HoverHeading>
          <p className="mt-2 max-w-[60ch] text-[1.0625rem] text-muted">
            Full stack web development, built around what you told us. You can change any of it
            later.
          </p>
        </div>
        <DeskCard
          answers={answers}
          says="All set. This desk is yours. Tap anything to change it."
          hop={0}
          onJump={onChangeAt}
        />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-canvas p-5">
          <p className="text-[0.8125rem] text-muted">Your level</p>
          <p className="mt-1 text-[1.25rem] font-semibold text-ink">{LEVELS[plan.level].label}</p>
          <p className="mt-1 text-[0.8125rem] leading-snug text-muted">
            {LEVELS[plan.level].description}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-canvas p-5">
          <p className="text-[0.8125rem] text-muted">Practice</p>
          <p className="mt-1 text-[1.25rem] font-semibold text-ink">{plan.totalHours} hours</p>
          <p className="mt-1 text-[0.8125rem] leading-snug text-muted">
            About {plan.weeks} {plan.weeks === 1 ? "week" : "weeks"} at{" "}
            {labelOf(DAILY_TARGETS, answers.daily).toLowerCase()} a day, six days a week.
          </p>
        </div>
        <div
          className={`rounded-2xl border p-5 ${
            plan.pace.status === "tight" ? "border-signal bg-signal-soft" : "border-line bg-canvas"
          }`}
        >
          <p className="text-[0.8125rem] text-muted">Your deadline</p>
          {plan.pace.status === "no_deadline" && (
            <>
              <p className="mt-1 text-[1.25rem] font-semibold text-ink">Your own pace</p>
              <p className="mt-1 text-[0.8125rem] leading-snug text-muted">
                No deadline. Keep your daily streak.
              </p>
            </>
          )}
          {plan.pace.status === "on_track" && (
            <>
              <p className="mt-1 text-[1.25rem] font-semibold text-success">On track</p>
              <p className="mt-1 text-[0.8125rem] leading-snug text-muted">
                You'll finish before your deadline.
              </p>
            </>
          )}
          {plan.pace.status === "tight" && suggestion && (
            <>
              <p className="mt-1 text-[1.25rem] font-semibold text-signal">Tight</p>
              <p className="mt-1 text-[0.8125rem] leading-snug text-ink">
                To finish in time, practise {duration(plan.pace.minutesNeeded)} a day.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => onUseDaily(suggestion)}
                className="mt-3 inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[0.8125rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:opacity-60"
              >
                Make it {labelOf(DAILY_TARGETS, suggestion).toLowerCase()} a day
              </button>
            </>
          )}
          {plan.pace.status === "tight" && !suggestion && (
            <>
              <p className="mt-1 text-[1.25rem] font-semibold text-signal">Too tight</p>
              <p className="mt-1 text-[0.8125rem] leading-snug text-ink">
                Finishing in time would take {duration(plan.pace.minutesNeeded)} a day. A later
                deadline gives you room to learn it properly.
              </p>
              <button
                type="button"
                onClick={onChangeDeadline}
                className="mt-3 inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[0.8125rem] font-medium text-canvas transition-colors hover:bg-ink/85"
              >
                Change my deadline
              </button>
            </>
          )}
        </div>
      </div>

      <section aria-labelledby="your-stack" className="mt-8">
        <h2 id="your-stack" className="text-[1rem] font-semibold text-ink">
          Your stack
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {["HTML", "CSS", "JavaScript", ...stack].map((item) => (
            <li
              key={item}
              className="rounded-full border border-line-strong px-3.5 py-1.5 text-[0.875rem] font-medium text-ink"
            >
              {item}
            </li>
          ))}
        </ul>
        {plan.decided && (
          <p className="mt-2 text-[0.8125rem] text-muted">
            Chosen for {labelOf(TARGETS, answers.target).toLowerCase()}, from your goals.
          </p>
        )}
      </section>

      <section aria-labelledby="your-path" className="mt-8">
        <h2 id="your-path" className="text-[1rem] font-semibold text-ink">
          Your path
        </h2>
        <ol className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {plan.modules.map((module, index) => {
            const start = module.id === plan.startModule;
            const pace = PACE_LABEL[module.pace];
            return (
              <li
                key={module.id}
                className={`plan-step rounded-xl border p-3.5 ${start ? "border-signal bg-signal-soft" : "border-line bg-canvas"}`}
                style={{ animationDelay: `${index * 70}ms` }}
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
                <p className="mt-1.5 text-[0.9375rem] leading-tight font-semibold text-ink">
                  {module.label}
                </p>
                <p className="mt-0.5 text-[0.75rem] text-muted">
                  {module.hours} {module.hours === 1 ? "hour" : "hours"}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {answers.webLevel !== "new" && (
        <p className="mt-6 max-w-[70ch] rounded-xl border border-dashed border-line-strong p-4 text-[0.9375rem] text-pretty text-ink/85">
          <span className="font-semibold text-ink">Already know some of this?</span> When you open
          Witness, you can take a 20-minute placement test for{" "}
          {answers.webLevel === "html_css" ? "HTML and CSS" : "HTML, CSS and JavaScript"}. Every
          module you get right is skipped.
        </p>
      )}

      <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[0.8125rem] text-muted">First lesson</p>
          <p className="mt-0.5 text-[1.0625rem] font-semibold text-ink">{plan.firstLesson}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onChangeAnswers}
            className="inline-flex h-11 items-center rounded-lg border border-line-strong px-4 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-canvas"
          >
            Change my answers
          </button>
          <a
            href={continueHref}
            className="inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
          >
            Continue to Witness
          </a>
        </div>
      </div>
    </div>
  );
}
