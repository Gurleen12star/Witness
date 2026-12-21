import type { AiTrackState } from "@witness/content";
import { LAB_IDS, TRACKS, type AiTrackId, type LabId } from "@witness/shared";
import { lazy, Suspense, useMemo, useState } from "react";
import { courseById, courseProgress, lessonsById, nextUp, tasksById, type AiRoute } from "./model";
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

  if (!plan) return null;
  const otherTrack = plan.track !== track;

  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={TRACKS[plan.track].label}
        title={next ? "Pick up where you left off" : "You're up to date"}
        lead={
          otherTrack
            ? `Your plan is for ${TRACKS[plan.track].label}. You're looking at ${TRACKS[track].label}; its courses are in Learn.`
            : `${plan.courses.length} courses, ${plan.hoursPerWeek} hours a week, about ${plan.weeks} weeks in all.`
        }
        action={
          <button
            type="button"
            className={quietButton}
            onClick={() => onNavigate({ tab: "home", setup: true })}
          >
            Change my plan
          </button>
        }
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-stretch">
        <div className="ai-rise relative min-w-0 overflow-hidden rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <span
            aria-hidden="true"
            className="ai-glow pointer-events-none absolute -top-20 -right-16 size-56 rounded-full"
          />
          {next && nextTitle ? (
            <div className="relative grid min-w-0 gap-3">
              <p className="text-[0.8125rem] text-muted">
                {next.kind === "lesson" ? "Next lesson" : "Next problem"} in {next.course}
              </p>
              <p className="text-[1.375rem] leading-tight font-semibold tracking-[-0.01em] break-words">
                {nextTitle}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  className={primaryButton}
                  onClick={() =>
                    onNavigate(
                      next.kind === "lesson"
                        ? { tab: "learn", lesson: next.id }
                        : { tab: "practice", task: next.id },
                    )
                  }
                >
                  {next.kind === "lesson" ? "Open the lesson" : "Open the problem"}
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
          ) : (
            <div className="relative grid gap-2">
              <p className="text-[1.25rem] font-semibold">
                Every written lesson in your plan is done.
              </p>
              <p className="text-[0.9375rem] text-muted">
                New modules arrive every week. Meanwhile, practise or prepare for interviews.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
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
        </div>
        <div className="grid min-w-0 grid-cols-3 content-stretch gap-3">
          <Stat label="Lessons done" value={String(state.progress.lessons.length)} />
          <Stat label="Problems solved" value={String(done.tasks.size)} />
          <Stat label="Points" value={points.toLocaleString("en-IN")} />
        </div>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section aria-labelledby="ai-path" className="min-w-0">
          <h2 id="ai-path" className="mb-3 text-[1.0625rem] font-semibold">
            Your path
          </h2>
          <PlanCourses
            plan={plan}
            progress={progress}
            onOpen={(course) => onNavigate({ tab: "learn", course })}
          />
        </section>
        <section aria-labelledby="ai-lab" className="min-w-0">
          <div className="mb-3 flex min-w-0 items-baseline justify-between gap-2">
            <h2 id="ai-lab" className="text-[1.0625rem] font-semibold">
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="ai-rise flex min-w-0 flex-col justify-between rounded-2xl border border-line p-3 sm:p-4">
      <p className="truncate text-[0.75rem] text-muted sm:text-[0.8125rem]">{label}</p>
      <p className="mt-1 truncate font-mono text-[1.25rem] font-semibold tabular-nums sm:text-[1.5rem]">
        {value}
      </p>
    </div>
  );
}
