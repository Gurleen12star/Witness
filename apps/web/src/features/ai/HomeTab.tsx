import { LAB_CARDS, SIM_CARDS, type AiTrackState, type Attendance } from "@witness/content";
import { TRACKS, type AiTrackId, type Course } from "@witness/shared";
import { lazy, Suspense, useMemo, type CSSProperties, type ReactNode } from "react";
import { Robot } from "@/components/witty/WittyPop";
import { ActivityChart } from "@/features/dashboard/charts";
import { count, firstName, greeting } from "@/features/dashboard/model";
import { Bar, Figure, Heatmap, Panel } from "@/features/dashboard/parts";
import { AiPlanPanel } from "./AiPlanPanel";
import {
  courseById,
  courseProgress,
  doneSets,
  lessonsById,
  nextUp,
  placeOf,
  tasksById,
  type TaskCard,
  type AiRoute,
} from "./model";
import { Arrow, ViewHead } from "./parts";
import { StepLink } from "./StepLink";
import { DIFFICULTY_TONE } from "./styles";

const Lab = lazy(() => import("../labs/Lab").then((module) => ({ default: module.Lab })));

/** A number from a string, the same every time: today's date picks today's lab and problem. */
function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

type Props = {
  state: AiTrackState;
  track: AiTrackId;
  name: string;
  attendance: Attendance;
  onNavigate: (route: AiRoute) => void;
};

/** The dashboard of the data and AI tracks: carry on, the streak, the plan and today's work. */
export function HomeTab({ state, track, name, attendance, onNavigate }: Props) {
  const plan = state.plan;
  const next = useMemo(() => nextUp(state), [state]);
  const done = useMemo(() => doneSets(state), [state]);
  const progress = useMemo(() => {
    const out: Record<string, number> = {};
    for (const planned of plan?.courses ?? []) {
      const course = courseById(planned.id);
      if (course) out[planned.id] = courseProgress(course, done).share;
    }
    return out;
  }, [plan, done]);
  const today = attendance.today;
  const lab = LAB_CARDS[hash(`${today}-lab`) % LAB_CARDS.length];
  const daily = useMemo(() => dailyTask(state, done.tasks, today), [state, done, today]);
  if (!plan) return null;

  const streak = attendance.current;
  const place = next ? placeOf(next.id) : undefined;
  const nextTitle = next
    ? ((next.kind === "lesson" ? lessonsById.get(next.id) : tasksById.get(next.id))?.title ??
      "Your next step")
    : null;
  const courseShare = place ? courseProgress(place.course, done).share : 0;
  const points = Object.values(state.progress.tasks).reduce((sum, task) => sum + task.points, 0);
  const sims = [...done.tasks].filter((id) => id.startsWith("sim-")).length;
  const first = firstName(name);
  const lead =
    plan.track !== track
      ? `Your plan is for ${TRACKS[plan.track].label}. You're looking at ${TRACKS[track].label}; its courses are in Learn.`
      : streak > 1
        ? `${count(streak, "day")} in a row. Keep it going today.`
        : streak === 1
          ? "You learned yesterday or today. Come back tomorrow to start a streak."
          : "Finish one small thing today and your streak starts.";

  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        title={`${greeting(new Date().getHours())}${first ? `, ${first}` : ""}`}
        lead={lead}
        action={
          <div className="witty-greet hidden items-end gap-2 sm:flex" aria-hidden="true">
            <p className="witty-pop-bubble mb-8 max-w-[13rem] rounded-2xl rounded-br-sm border border-line-strong bg-canvas px-3 py-2 text-[0.8125rem] leading-snug font-medium">
              {streak > 1
                ? `Day ${streak} in a row!`
                : done.tasks.size > 0
                  ? `${count(done.tasks.size, "problem")} solved. One more?`
                  : "Ready to train something?"}
            </p>
            <span className={streak > 1 ? "witty-pop-streak" : "witty-pop-passed"}>
              <Robot kind={streak > 1 ? "streak" : "passed"} />
            </span>
          </div>
        }
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-12 lg:gap-5">
        <Panel className="p-5 sm:p-6 lg:col-span-8" delay={1} label="Continue learning">
          {next && place ? (
            <div className="flex h-full flex-col">
              <p className="text-[0.8125rem] text-muted">
                Continue in <span className="font-medium text-ink">{place.course.title}</span>
              </p>
              <h2 className="mt-2 text-[1.375rem] leading-snug font-semibold tracking-[-0.01em] text-balance sm:text-[1.5rem]">
                {nextTitle}
              </h2>
              <p className="mt-1 text-[0.875rem] text-muted">
                {next.kind === "lesson" ? "Lesson" : "Task"} in {place.module.title}
              </p>
              <div className="mt-6 sm:mt-auto sm:pt-8">
                <div className="mb-2 flex items-center justify-between text-[0.8125rem]">
                  <span className="text-muted">Course progress</span>
                  <span className="font-mono tabular-nums">{Math.round(courseShare * 100)}%</span>
                </div>
                <Bar share={courseShare} label={`${place.course.title} progress`} />
                <StepLink
                  step={next}
                  onNavigate={onNavigate}
                  className="group mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
                >
                  Continue {next.kind === "lesson" ? "lesson" : "task"}
                  <Arrow />
                </StepLink>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">
                Your path is done
              </h2>
              <p className="mt-2 max-w-[52ch] text-[0.9375rem] text-muted">
                Every lesson and task of your plan is finished. Take a timed simulation for your
                role, or add another course from Learn.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ tab: "simulation" })}
                className="mt-5 inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas hover:bg-ink/85"
              >
                Open simulations
              </button>
            </div>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6 lg:col-span-4" delay={2} label="Attendance">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.8125rem] text-muted">Streak</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-[2.5rem] leading-none font-medium tracking-[-0.03em] tabular-nums">
                  {streak}
                </span>
                <span className="text-[0.9375rem] text-muted">{streak === 1 ? "day" : "days"}</span>
              </p>
            </div>
            <dl className="grid gap-1 text-right text-[0.8125rem]">
              <div>
                <dt className="inline text-muted">Longest </dt>
                <dd className="inline font-mono tabular-nums">{attendance.longest}</dd>
              </div>
              <div>
                <dt className="inline text-muted">Last 30 days </dt>
                <dd className="inline font-mono tabular-nums">{attendance.lastThirty}</dd>
              </div>
            </dl>
          </div>
          <div className="mt-5">
            <Heatmap
              attendance={attendance}
              weeks={17}
              caption={`${count(attendance.present, "day")} present this year`}
            />
          </div>
        </Panel>

        <AiPlanPanel
          plan={plan}
          answers={state.answers}
          progress={progress}
          onNavigate={onNavigate}
        />

        <Panel className="p-5 sm:p-6 lg:col-span-12" delay={3} label="What you've done">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1.0625rem] font-semibold">What you&apos;ve done</h2>
            <TextButton onClick={() => onNavigate({ tab: "progress" })}>
              See all your progress
            </TextButton>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            <Figure
              value={state.progress.lessons.length.toLocaleString("en-IN")}
              label="Lessons finished"
            />
            <Figure
              value={(done.tasks.size - sims).toLocaleString("en-IN")}
              label="Problems solved"
            />
            <Figure
              value={state.progress.labs.length.toLocaleString("en-IN")}
              label="Lab modules"
              hint={`of ${LAB_CARDS.length}`}
            />
            <Figure
              value={sims.toLocaleString("en-IN")}
              label="Simulations solved"
              hint={`of ${SIM_CARDS.length}`}
            />
            <Figure value={points.toLocaleString("en-IN")} label="Points earned" />
          </div>
        </Panel>

        <Panel className="min-w-0 p-5 sm:p-6 lg:col-span-8" delay={4} label="Activity">
          <ActivityChart days={attendance.days} today={today} label="Your last 30 days" />
        </Panel>
        <Daily task={daily} />

        <Panel className="p-5 sm:p-6 lg:col-span-12" delay={4} label="Your route">
          <h2 className="text-[1.0625rem] font-semibold">Your route</h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            The courses of your plan, in the order they build on each other.
          </p>
          <RouteLine
            courses={plan.courses.flatMap((planned) => courseById(planned.id) ?? [])}
            progress={progress}
            onOpen={(id) =>
              onNavigate({ tab: "learn", course: id as NonNullable<AiRoute["course"]> })
            }
          />
        </Panel>

        {lab && (
          <section
            aria-labelledby="ai-lab"
            className="dash-rise min-w-0 [--dash-delay:360ms] lg:col-span-7"
          >
            <div className="mb-3 flex min-w-0 flex-wrap items-baseline justify-between gap-2">
              <h2 id="ai-lab" className="text-[1.0625rem] font-semibold">
                Today&apos;s lab: {lab.title}
              </h2>
              <TextButton onClick={() => onNavigate({ tab: "lab", lab: lab.id })}>
                Open the full module
              </TextButton>
            </div>
            <Suspense
              fallback={
                <div
                  className="h-80 rounded-2xl border border-line bg-surface"
                  aria-hidden="true"
                />
              }
            >
              <Lab
                lab={lab.sim}
                goal={lab.blurb}
                caption="Move something, watch what changes, then open the module to find out why."
              />
            </Suspense>
          </section>
        )}
        <div className="grid min-w-0 content-start gap-4 lg:col-span-5 lg:gap-5">
          <SimPanel state={state} onNavigate={onNavigate} />
          <Panel className="p-5 sm:p-6" delay={6} label="Learn">
            <h2 className="text-[1.0625rem] font-semibold">Learn something new</h2>
            <p className="mt-1 text-[0.875rem] text-muted">
              From your first line of Python to agents in production. Pick any course; your plan
              only decides what&apos;s suggested.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(["ml", "dl", "agents", "genai", "mlops"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate({ tab: "learn", course: id })}
                  className="inline-flex h-9 items-center rounded-full border border-line-strong px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink hover:bg-surface"
                >
                  {courseById(id)?.title}
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-[0.875rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
    >
      {children}
    </button>
  );
}

/** One problem a day: from the courses the student has begun when it can be, never a solved one. */
function dailyTask(
  state: AiTrackState,
  solved: ReadonlySet<string>,
  today: string,
): TaskCard | undefined {
  const courses = (state.plan?.courses ?? []).flatMap((planned) => courseById(planned.id) ?? []);
  const begun = courses.filter((course) =>
    course.levels.some((level) =>
      level.modules.some(
        (module) =>
          module.lessonIds.some((id) => state.progress.lessons.includes(id)) ||
          module.taskIds.some((id) => solved.has(id)),
      ),
    ),
  );
  const from = begun.length ? begun : courses.slice(0, 2);
  const open = (list: Course[]) =>
    list
      .flatMap((course) => course.levels.flatMap((level) => level.modules))
      .filter((module) => module.ready)
      .flatMap((module) => module.taskIds)
      .filter((id) => !solved.has(id));
  const mine = open(from);
  const pool = mine.length ? mine : open(courses);
  const pick = pool[hash(today) % Math.max(1, pool.length)];
  return pick ? tasksById.get(pick) : undefined;
}

function Daily({ task }: { task: TaskCard | undefined }) {
  return (
    <section
      aria-labelledby="ai-daily"
      className="fx-halo dash-rise min-w-0 rounded-xl lg:col-span-4"
      style={{ "--dash-delay": "260ms" } as CSSProperties}
    >
      <div className="fx-aurora flex h-full flex-col rounded-xl border border-line bg-canvas p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 text-[0.75rem] font-semibold text-signal">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="fx-float size-4"
            fill="currentColor"
          >
            <path d="M10 1.5c1.6 2.6 5 4.4 5 8.2a5 5 0 0 1-10 0c0-1.9 1.1-3.1 2-3.9 0 1.9 1.2 2.8 2.1 2.8 0-2.8.9-4.6.9-7.1Z" />
          </svg>
          Daily challenge
        </p>
        <h2 id="ai-daily" className="mt-2 text-[1.125rem] leading-snug font-semibold text-balance">
          {task ? task.title : "You've solved every problem"}
        </h2>
        {task && (
          <p className="mt-1 text-[0.8125rem] text-muted">
            <span className={`font-medium capitalize ${DIFFICULTY_TONE[task.difficulty]}`}>
              {task.difficulty}
            </span>
            , a new one every day
          </p>
        )}
        <div className="mt-auto pt-5">
          {task ? (
            <StepLink
              step={{ kind: "task", id: task.id }}
              onNavigate={() => undefined}
              className="group inline-flex h-10 items-center gap-2 rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5"
            >
              Take today&apos;s challenge
              <Arrow />
            </StepLink>
          ) : (
            <p className="text-[0.875rem] text-muted">Come back tomorrow for another.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function SimPanel({
  state,
  onNavigate,
}: {
  state: AiTrackState;
  onNavigate: (route: AiRoute) => void;
}) {
  const next =
    SIM_CARDS.find(
      (card) => !state.progress.tasks[card.id]?.solved && card.difficulty === "easy",
    ) ?? SIM_CARDS.find((card) => !state.progress.tasks[card.id]?.solved);
  return (
    <Panel className="p-5 sm:p-6" delay={5} label="Simulation">
      <h2 className="text-[1.0625rem] font-semibold">Try a real interview round</h2>
      <p className="mt-1 text-[0.875rem] text-muted">
        Talk to the client, study the data, draw the design, build it beside an AI assistant and
        defend it.
      </p>
      {next && (
        <button
          type="button"
          onClick={() => onNavigate({ tab: "simulation", round: next.id })}
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-lg border border-line px-4 py-3 text-left transition-colors hover:border-ink"
        >
          <span className="min-w-0">
            <span className="block text-[0.9375rem] leading-snug font-medium">{next.title}</span>
            <span className="mt-0.5 block text-[0.8125rem] text-muted">
              {next.company}, {next.minutes} minutes
            </span>
          </span>
          <span className="shrink-0 text-[0.875rem] font-medium text-signal">Open</span>
        </button>
      )}
      <div className="mt-4">
        <TextButton onClick={() => onNavigate({ tab: "simulation" })}>
          All {SIM_CARDS.length} simulations
        </TextButton>
      </div>
    </Panel>
  );
}

/** The plan's courses as stops on a line. It wraps into rows, so a long plan stays readable. */
function RouteLine({
  courses,
  progress,
  onOpen,
}: {
  courses: Course[];
  progress: Record<string, number>;
  onOpen: (id: string) => void;
}) {
  return (
    <ol className="relative mt-6 grid gap-x-0 gap-y-0 overflow-x-clip md:grid-cols-4 md:gap-y-7 xl:grid-cols-6">
      {courses.map((course, index) => {
        const share = progress[course.id] ?? 0;
        return (
          <li
            key={course.id}
            className="dash-rise relative flex gap-4 pb-6 last:pb-0 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center"
            style={{ "--dash-delay": `${240 + Math.min(index, 12) * 60}ms` } as CSSProperties}
          >
            {index < courses.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute top-6 left-[11px] h-full w-0.5 md:top-[11px] md:left-1/2 md:h-0.5 md:w-full ${share >= 1 ? "bg-signal" : "bg-line"}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 mt-0.5 size-6 shrink-0 rounded-full border-2 md:mt-0 ${
                share >= 1
                  ? "border-signal bg-signal"
                  : share > 0
                    ? "dash-station-live border-signal bg-canvas"
                    : "border-line-strong bg-canvas"
              }`}
            />
            <button
              type="button"
              onClick={() => onOpen(course.id)}
              className="min-w-0 rounded-md px-1 text-left md:text-center"
            >
              <span className="block text-[0.875rem] leading-tight font-medium break-words hover:underline hover:underline-offset-4">
                {course.title}
              </span>
              <span className="mt-0.5 block font-mono text-[0.75rem] text-muted tabular-nums">
                {Math.round(share * 100)}%
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
