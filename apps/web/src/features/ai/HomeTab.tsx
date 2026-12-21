import type { AiTrackState } from "@witness/content";
import { LAB_IDS, TRACKS, type AiTrackId, type LabId } from "@witness/shared";
import { lazy, Suspense, useMemo, useState } from "react";
import { courseById, courseProgress, lessonsById, nextUp, tasksById, type AiRoute } from "./model";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Robot } from "@/components/witty/WittyPop";
import { CountUp } from "@/features/dashboard/charts";
import { Bar, Panel } from "@/features/dashboard/parts";
import { PlanCourses } from "./PlanView";
import { ViewHead } from "./parts";
import { card, primaryButton, quietButton } from "./styles";

const Lab = lazy(() => import("../labs/Lab").then((module) => ({ default: module.Lab })));

const LAB_GOALS: Partial<Record<LabId, string>> = {
  "gradient-descent":
    "Find a learning rate that settles in the deeper valley, then one that flies off.",
  attention:
    'Turn the query until "river" takes most of the weight. That\'s how context picks a meaning.',
  "bias-variance":
    "Find the degree where test error is lowest, then push past it and watch it climb.",
  bayes: "Make the illness rarer. Why do most positives become false alarms?",
  threshold: "Get recall above 90%. What happens to precision?",
};

export function HomeTab({
  state,
  track,
  onNavigate,
}: {
  state: AiTrackState;
  track: AiTrackId;
  onNavigate: (route: AiRoute) => void;
}) {
  const plan = state.plan;
  const next = nextUp(state);
  const done = useMemo(
    () => ({
      lessons: new Set(state.progress.lessons),
      tasks: new Set(
        Object.entries(state.progress.tasks)
          .filter(([, t]) => t.solved)
          .map(([id]) => id),
      ),
    }),
    [state.progress],
  );
  const progress = useMemo(() => {
    const out: Record<string, number> = {};
    for (const c of plan?.courses ?? []) {
      const course = courseById(c.id);
      if (course) out[c.id] = courseProgress(course, done).share;
    }
    return out;
  }, [plan, done]);
  const points = Object.values(state.progress.tasks).reduce((sum, t) => sum + t.points, 0);
  const [lab] = useState<LabId>(
    () => LAB_IDS[Math.floor(Date.now() / 86_400_000) % LAB_IDS.length] ?? "gradient-descent",
  );
  const nextTitle = next
    ? next.kind === "lesson"
      ? (lessonsById.get(next.id)?.title ?? "Your next lesson")
      : (tasksById.get(next.id)?.title ?? "Your next problem")
    : null;

  const planShare = useMemo(() => {
    const values = Object.values(progress);
    return values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
  }, [progress]);
  if (!plan) return null;
  const otherTrack = plan.track !== track;

  const greeting =
    done.tasks.size > 0
      ? `${done.tasks.size} solved. Keep the streak going!`
      : state.progress.lessons.length > 0
        ? "Nice start. One more today?"
        : "Ready to train your first model?";

  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        eyebrow={TRACKS[plan.track].label}
        title={next ? "Pick up where you left off" : "You're up to date"}
        lead={
          otherTrack
            ? `Your plan is for ${TRACKS[plan.track].label}. You're looking at ${TRACKS[track].label}; its courses are in Learn.`
            : `${plan.courses.length} courses, ${plan.hoursPerWeek} hours a week, about ${plan.weeks} weeks in all.`
        }
        action={
          <div className="flex items-end gap-3">
            <div className="witty-greet hidden items-end gap-2 sm:flex" aria-hidden="true">
              <p className="witty-pop-bubble mb-8 max-w-[13rem] rounded-2xl rounded-br-sm border border-line-strong bg-canvas px-3 py-2 text-[0.8125rem] leading-snug font-medium">
                {greeting}
              </p>
              <span className={done.tasks.size > 0 ? "witty-pop-streak" : "witty-pop-passed"}>
                <Robot kind={done.tasks.size > 0 ? "streak" : "passed"} />
              </span>
            </div>
            <button
              type="button"
              className={quietButton}
              onClick={() => onNavigate({ tab: "home", setup: true })}
            >
              Change my plan
            </button>
          </div>
        }
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-12 lg:gap-5">
        <Panel
          className="relative overflow-hidden p-5 sm:p-6 lg:col-span-8"
          delay={1}
          label="Next up"
        >
          <span
            aria-hidden="true"
            className="ai-glow pointer-events-none absolute -top-20 -right-16 size-56 rounded-full"
          />
          {next && nextTitle ? (
            <div className="relative flex h-full min-w-0 flex-col">
              <p className="text-[0.8125rem] text-muted">
                {next.kind === "lesson" ? "Next lesson" : "Next problem"} in{" "}
                <span className="font-medium text-ink">{next.course}</span>
              </p>
              <h2 className="mt-2 text-[1.375rem] leading-snug font-semibold tracking-[-0.01em] text-balance break-words sm:text-[1.5rem]">
                {nextTitle}
              </h2>
              <div className="mt-6 sm:mt-auto sm:pt-8">
                <div className="mb-2 flex items-center justify-between text-[0.8125rem]">
                  <span className="text-muted">Plan progress</span>
                  <span className="font-mono tabular-nums">{Math.round(planShare * 100)}%</span>
                </div>
                <Bar share={planShare} label="Plan progress" />
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`group ${primaryButton}`}
                    onClick={() =>
                      onNavigate(
                        next.kind === "lesson"
                          ? { tab: "learn", lesson: next.id }
                          : { tab: "practice", task: next.id },
                      )
                    }
                  >
                    {next.kind === "lesson" ? "Open the lesson" : "Open the problem"}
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
                      <path d="M4 10h12M11 5l5 5-5 5" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => onNavigate({ tab: "learn" })}
                  >
                    All courses
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative grid gap-2">
              <h2 className="text-[1.375rem] font-semibold">
                Every written lesson in your plan is done.
              </h2>
              <p className="text-[0.9375rem] text-muted">
                New modules arrive every week. Meanwhile, practise or prepare for interviews.
              </p>
              <div className="flex flex-wrap gap-2 pt-3">
                <button
                  type="button"
                  className={primaryButton}
                  onClick={() => onNavigate({ tab: "practice" })}
                >
                  Practise
                </button>
                <button
                  type="button"
                  className={quietButton}
                  onClick={() => onNavigate({ tab: "interview" })}
                >
                  Interview prep
                </button>
              </div>
            </div>
          )}
        </Panel>
        <div className="grid min-w-0 grid-cols-3 gap-3 lg:col-span-4 lg:grid-cols-1">
          <Stat label="Lessons done" value={state.progress.lessons.length} delay={2} />
          <Stat label="Problems solved" value={done.tasks.size} delay={3} />
          <Stat label="Points" value={points} delay={4} />
        </div>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Panel className="p-5" delay={5} label="Your path">
          <HoverHeading className="mb-3 text-[1.125rem] font-semibold">Your path</HoverHeading>
          <PlanCourses
            plan={plan}
            progress={progress}
            onOpen={(course) => onNavigate({ tab: "learn", course })}
          />
        </Panel>
        <section aria-labelledby="ai-lab" className="dash-rise min-w-0 [--dash-delay:360ms]">
          <div className="mb-3 flex min-w-0 items-baseline justify-between gap-2">
            <h2 id="ai-lab" className="text-[1.125rem] font-semibold">
              Today&apos;s lab
            </h2>
            <span className="text-[0.78rem] text-muted">A new one every day</span>
          </div>
          <Suspense fallback={<div className={`${card} h-80`} aria-hidden="true" />}>
            <Lab
              lab={lab}
              goal={LAB_GOALS[lab] ?? "Move every slider and say, out loud, what each one changes."}
              caption="Labs appear inside lessons too, right where the idea is taught."
            />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, delay }: { label: string; value: number; delay: number }) {
  return (
    <Panel className="flex min-w-0 flex-col justify-between p-3 sm:p-4" delay={delay} as="div">
      <p className="truncate text-[0.75rem] text-muted sm:text-[0.8125rem]">{label}</p>
      <p className="mt-1 truncate font-mono text-[1.25rem] font-semibold tabular-nums sm:text-[1.75rem]">
        <CountUp value={value} />
      </p>
    </Panel>
  );
}
