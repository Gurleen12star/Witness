import {
  ROADMAPS,
  getRoadmap,
  roadmapCourses,
  type CourseOutline,
  type Roadmap,
  type RoadmapStep,
} from "@witness/content";
import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { MagnifyTitle } from "@/components/effects/MagnifyTitle";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { courseState, hrefFor, inWorkspace, type Route } from "./model";
import { Bar, Panel, Pill, Ring, TabHeading } from "./parts";
import { Words } from "./Words";
import { PRACTICE_META } from "./practice-meta";
import { TopicScene } from "./TopicScene";
import { InterviewCards, InterviewPage } from "./InterviewTab";
import { modelFor } from "@/features/road/models";
import { WindingRoad, type RoadLayer, type RoadStop } from "@/features/road/WindingRoad";
import { themeFor } from "./roadmap-theme";
import { MyRoadmapCard, MyRoadmapPage, RoadmapBuilder } from "./MyRoadmap";

// Create your roadmap (and its screenshot reader) loads only when a student opens it.
const RoadmapWizard = lazy(() =>
  import("./RoadmapWizard").then((module) => ({ default: module.RoadmapWizard })),
);
import { fullStackDesk } from "./own-desk";
import { BUILD_MANUAL, BUILD_SYLLABUS, EDIT_MINE, MINE } from "./own-routes";
import type { CustomRoadmap } from "@witness/shared";
import type { CustomizeRequest } from "@/features/workspace/source";

type Props = {
  data: DashboardData;
  roadmap: string | null;
  /** An interview journey that's open (product, service or campus placement). */
  interview: string | null;
  onNavigate: (route: Route) => void;
  onEnrol: (courseIds: string[]) => Promise<void>;
  onSaveMine: (roadmap: CustomRoadmap) => Promise<void>;
  onCustomizeMine: (
    request: CustomizeRequest,
  ) => Promise<{ roadmap: CustomRoadmap; polished: boolean }>;
  onDeleteMine: () => Promise<void>;
};

const go = (onNavigate: Props["onNavigate"], roadmap: string | null) =>
  onNavigate({ tab: "roadmaps", course: null, practiceCourse: null, roadmap });

/** Whether a roadmap follows the student's own stack. */
function matches(roadmap: Roadmap, data: DashboardData) {
  const stack = data.workspace.stack;
  return (
    (!roadmap.stack.frontend || roadmap.stack.frontend === stack.frontend) &&
    (!roadmap.stack.backend || roadmap.stack.backend === stack.backend) &&
    (!roadmap.stack.database || roadmap.stack.database === stack.database)
  );
}

function progressOf(roadmap: Roadmap, data: DashboardData) {
  const courses = roadmapCourses(roadmap).flatMap((id) => {
    const found = data.catalog.courses.find((entry) => entry.id === id);
    return found ? [found] : [];
  });
  const states = courses.map((entry) => courseState(entry, data.workspace.progress));
  const written = states.filter((state) => state.state !== "soon");
  return {
    courses,
    written: written.length,
    share: written.length
      ? written.reduce((sum, state) => sum + state.share, 0) / written.length
      : 0,
  };
}

/** The Roadmaps tab: journeys for kinds of jobs, then one journey level by level. */
export function RoadmapsTab({
  data,
  roadmap,
  interview,
  onNavigate,
  onEnrol,
  onSaveMine,
  onCustomizeMine,
  onDeleteMine,
}: Props) {
  const desk = fullStackDesk(data, onNavigate, {
    enrol: onEnrol,
    save: onSaveMine,
    customize: onCustomizeMine,
    remove: onDeleteMine,
  });
  if (interview) return <InterviewPage data={data} listId={interview} onNavigate={onNavigate} />;
  if (roadmap === MINE) return <MyRoadmapPage desk={desk} />;
  if (roadmap === BUILD_SYLLABUS)
    return (
      <Suspense fallback={<p className="text-[0.9375rem] text-muted">Opening…</p>}>
        <RoadmapWizard desk={desk} />
      </Suspense>
    );
  if (roadmap === BUILD_MANUAL || roadmap === EDIT_MINE)
    return (
      <RoadmapBuilder
        desk={desk}
        mode={roadmap === EDIT_MINE && data.myRoadmap ? "edit" : "manual"}
      />
    );
  const open = roadmap ? getRoadmap(roadmap) : undefined;
  if (open) return <Journey data={data} roadmap={open} onNavigate={onNavigate} onEnrol={onEnrol} />;

  const sorted = [...ROADMAPS].sort((a, b) => Number(matches(b, data)) - Number(matches(a, data)));
  const [featured, ...rest] = sorted;
  return (
    <div className="space-y-10">
      <TabHeading
        title="Roadmaps"
        lead="Journeys towards a goal: the job you want, or the interview you're facing. Each one is a road with a checkpoint for every level, so you always know where you are and what's next."
      />

      <MyRoadmapCard desk={desk} />

      {featured && (
        <section aria-labelledby="featured-title" className="fx-halo dash-rise rounded-2xl">
          <button
            type="button"
            onClick={() => go(onNavigate, featured.id)}
            className="fx-aurora group grid w-full gap-6 overflow-hidden rounded-2xl border border-line bg-canvas p-6 text-left sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:items-center"
          >
            <span className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-signal-soft px-3 py-1 text-[0.75rem] font-semibold text-signal">
                <span aria-hidden="true" className="fx-pulse size-2 rounded-full bg-signal" />
                {matches(featured, data) ? "Matches your plan" : "Start here"}
              </span>
              <span
                id="featured-title"
                className="mt-3 block text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2rem]"
              >
                <Words text={featured.title} start={3} />
              </span>
              <span className="mt-2 block max-w-[52ch] text-[0.9375rem] text-muted">
                {featured.summary}
              </span>
              <span className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] text-muted">
                <span>{featured.levels.length} levels</span>
                <span>About {featured.weeks} weeks</span>
                <span>{Math.round(progressOf(featured, data).share * 100)}% done</span>
              </span>
              <span className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas transition-transform group-hover:translate-x-1">
                Open the journey
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
                </svg>
              </span>
            </span>
            <span
              className="roadmap-sky block overflow-hidden rounded-xl border border-line"
              style={{ "--road": themeFor(featured.id).accent } as CSSProperties}
            >
              <TopicScene
                roadmap={featured.id}
                levels={featured.levels.length}
                share={progressOf(featured, data).share}
                size="banner"
                label={`${featured.title}: ${Math.round(progressOf(featured, data).share * 100)}% of the road travelled`}
              />
            </span>
          </button>
        </section>
      )}

      <section aria-labelledby="career-title" className="space-y-4">
        <div className="dash-rise [--dash-delay:120ms]">
          <h2 id="career-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
            Career journeys
          </h2>
          <p className="mt-1 max-w-[62ch] text-[0.875rem] text-muted">
            The courses, practice and projects a role needs, in the order to learn them.
          </p>
        </div>
        <JourneyGrid roadmaps={rest} data={data} onNavigate={onNavigate} startWith="goal" />
      </section>

      <InterviewCards data={data} onNavigate={onNavigate} />
    </div>
  );
}

/** Journeys aimed at a kind of company; the rest are aimed at a role. */
const GOAL_ROADMAPS = new Set(["product-full-stack", "service-full-stack", "startup-full-stack"]);

/** The journeys under a goal or role switch, so each list stays short and easy to scan. */
function JourneyGrid({
  roadmaps: rest,
  data,
  onNavigate,
  startWith,
}: {
  roadmaps: Roadmap[];
  data: DashboardData;
  onNavigate: Props["onNavigate"];
  startWith: "goal" | "role";
}) {
  const [kind, setKind] = useState<"goal" | "role">(startWith);
  return (
    <>
      <div
        role="tablist"
        aria-label="Kind of journey"
        className="dash-rise flex w-fit gap-1 rounded-lg border border-line bg-surface p-0.5"
      >
        {(["goal", "role"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            onClick={() => setKind(k)}
            className={`h-8 rounded-md px-3 text-[0.8125rem] font-medium transition-colors ${kind === k ? "bg-canvas text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-muted hover:text-ink"}`}
          >
            {k === "goal" ? "By goal" : "By role"}
          </button>
        ))}
      </div>
      <ul key={kind} className="grid gap-5 md:grid-cols-2">
        {rest
          .filter((entry) => (GOAL_ROADMAPS.has(entry.id) ? "goal" : "role") === kind)
          .map((entry, index) => (
            <li key={entry.id} className="min-w-0">
              <RoadmapCard
                roadmap={entry}
                data={data}
                index={index}
                onOpen={() => go(onNavigate, entry.id)}
              />
            </li>
          ))}
      </ul>
    </>
  );
}

/** One card on the Roadmaps tab: a road of its own with a checkpoint per level, then the details. */
function RoadmapCard({
  roadmap,
  data,
  index,
  onOpen,
}: {
  roadmap: Roadmap;
  data: DashboardData;
  index: number;
  onOpen: () => void;
}) {
  const { courses, share, written } = progressOf(roadmap, data);
  const theme = themeFor(roadmap.id);
  const [sweep, setSweep] = useState(0);
  return (
    <button
      type="button"
      onClick={onOpen}
      onFocus={() => setSweep((value) => value + 1)}
      className="dash-rise fx-card roadmap-card group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas text-left"
      style={{ "--dash-delay": `${(index + 1) * 60}ms`, "--road": theme.accent } as CSSProperties}
    >
      <span className="roadmap-sky relative block border-b border-line">
        <TopicScene
          roadmap={roadmap.id}
          levels={roadmap.levels.length}
          share={share}
          label={`${roadmap.title}: ${roadmap.levels.length} checkpoints, ${Math.round(share * 100)}% travelled`}
        />
        <span
          aria-hidden="true"
          className="absolute top-3 left-3 rounded-md border border-line bg-canvas/90 px-2 py-1 font-mono text-[0.75rem] font-semibold"
        >
          {theme.badge}
        </span>
        {matches(roadmap, data) && (
          <span className="absolute top-3 right-3">
            <Pill tone="signal">Matches your plan</Pill>
          </span>
        )}
      </span>
      <span className="relative flex flex-1 flex-col p-5 sm:p-6">
        <span className="flex items-start justify-between gap-4">
          <span data-title-bounds="" className="block min-w-0 flex-1">
            <span className="block text-[1.25rem] leading-tight font-semibold text-balance">
              <MagnifyTitle text={roadmap.title} sweep={sweep} />
            </span>
            <span className="mt-2 block text-[0.9375rem] text-pretty text-muted">
              {roadmap.tagline}
            </span>
          </span>
          <Ring share={share} size={56} label={roadmap.title} colour={theme.accent} />
        </span>
        <span className="mt-5 flex flex-wrap gap-1.5">
          {courses.map((entryCourse) => (
            <span
              key={entryCourse.id}
              className="rounded-full border border-line px-2.5 py-1 text-[0.75rem]"
            >
              {entryCourse.title}
            </span>
          ))}
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 pt-5 text-[0.8125rem] text-muted">
          <span>{roadmap.levels.length} levels</span>
          <span>About {roadmap.weeks} weeks at an hour a day</span>
          <span>
            {written} of {courses.length} courses written
          </span>
        </span>
      </span>
    </button>
  );
}

/** How far along each level is: done, the one the student is on, or still ahead. */
/** One roadmap: its banner and outcomes, then each level with its courses, practice and projects. */
function Journey({
  data,
  roadmap,
  onNavigate,
  onEnrol,
}: {
  data: DashboardData;
  roadmap: Roadmap;
  onNavigate: Props["onNavigate"];
  onEnrol: Props["onEnrol"];
}) {
  useHeadingFocus();
  const { share } = progressOf(roadmap, data);
  const theme = themeFor(roadmap.id);
  // The lens passes once across the title as the journey opens.
  const [sweep, setSweep] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setSweep(1), 500);
    return () => window.clearTimeout(timer);
  }, []);
  const [mode, setMode] = useState<"courses" | "modules">("courses");
  const [error, setError] = useState<string | null>(null);

  async function open(outline: CourseOutline, step: { kind: "lesson" | "task"; id: string }) {
    setError(null);
    try {
      if (!inWorkspace(data.catalog, outline.id)) await onEnrol([outline.id]);
      window.location.assign(hrefFor(step));
    } catch {
      setError("That course couldn't be opened. Try again.");
    }
  }

  return (
    <div className="space-y-8" style={{ "--road": theme.accent } as CSSProperties}>
      <div className="dash-rise">
        <button
          type="button"
          onClick={() => go(onNavigate, null)}
          className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4 transition-transform group-hover:-translate-x-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
          </svg>
          All roadmaps
        </button>
      </div>

      <section
        aria-labelledby="tab-title"
        className="roadmap-banner dash-rise relative overflow-hidden rounded-2xl border border-line"
      >
        <div data-title-bounds="" className="relative max-w-[70ch] p-6 sm:p-9">
          <p className="inline-flex items-center gap-2 text-[0.8125rem] font-medium text-signal">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">
              <path d="M5 2.5a1 1 0 0 1 1 1v.5h8.2a.8.8 0 0 1 .65 1.27L13 8l1.85 2.73a.8.8 0 0 1-.65 1.27H6v5.5a1 1 0 1 1-2 0v-14a1 1 0 0 1 1-1Z" />
            </svg>
            Roadmap
          </p>
          <h1
            id="tab-title"
            tabIndex={-1}
            className="mt-2 text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-balance outline-none sm:text-[2.5rem]"
          >
            <MagnifyTitle text={roadmap.title} sweep={sweep} />
          </h1>
          <p className="mt-3 text-[1rem] text-pretty text-muted">{roadmap.summary}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Pill tone="plain">{roadmap.levels.length} levels</Pill>
            <Pill tone="plain">About {roadmap.weeks} weeks</Pill>
            {matches(roadmap, data) && <Pill tone="signal">Matches your plan</Pill>}
          </div>
          <div className="mt-6 max-w-md">
            <div className="mb-1.5 flex justify-between text-[0.8125rem]">
              <span className="text-muted">Your progress</span>
              <span className="font-mono tabular-nums">{Math.round(share * 100)}%</span>
            </div>
            <Bar share={share} label={`${roadmap.title} progress`} />
          </div>
        </div>
        <div className="border-t border-line">
          <TopicScene
            roadmap={roadmap.id}
            levels={roadmap.levels.length}
            share={share}
            size="banner"
            label={`The road: ${roadmap.levels.length} checkpoints, ${Math.round(share * 100)}% travelled`}
          />
        </div>
      </section>

      <Panel className="p-6 sm:p-7" delay={1} label="What you'll learn">
        <HoverHeading className="text-[1.125rem] font-semibold">What you'll learn</HoverHeading>
        <p className="mt-1 text-[0.875rem] text-muted">{roadmap.forWhom}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {roadmap.outcomes.map((outcome) => (
            <li key={outcome} className="flex gap-2.5 text-[0.9375rem]">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="mt-0.5 size-5 shrink-0 text-success"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m4.5 10.5 3.5 3.5 7.5-8" />
              </svg>
              {outcome}
            </li>
          ))}
        </ul>
      </Panel>

      <section aria-labelledby="journey-map-title" className="dash-rise">
        <h2 id="journey-map-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          Your road
        </h2>
        <p className="mt-1 mb-4 text-[0.875rem] text-muted">
          Scroll along it, or choose a stop to see what&apos;s inside.
        </p>
        <WindingRoad
          label={`${roadmap.title}, stop by stop`}
          layers={roadLayers(
            roadmap,
            data,
            mode,
            (outline, step) => void open(outline, step),
            onNavigate,
          )}
          modes={ROAD_MODES}
          mode={mode}
          onMode={(id) => setMode(id === "modules" ? "modules" : "courses")}
          about={<p>{roadmap.summary}</p>}
        />
      </section>

      {error && (
        <p role="alert" className="text-[0.875rem] text-[#b91c1c] dark:text-[#f87171]">
          {error}
        </p>
      )}
    </div>
  );
}

const ROAD_MODES = [
  { id: "courses", label: "Course by course" },
  { id: "modules", label: "Every module" },
];

/** The road's stops: a course (or each of its modules), a practice set, a project to build. */
function roadLayers(
  roadmap: Roadmap,
  data: DashboardData,
  mode: "courses" | "modules",
  open: (outline: CourseOutline, step: { kind: "lesson" | "task"; id: string }) => void,
  onNavigate: Props["onNavigate"],
): RoadLayer[] {
  const { lessons, tasks } = data.workspace.progress;
  const finished = (module: CourseOutline["levels"][number]["modules"][number]) =>
    module.lessonIds.every((id) => lessons.includes(id)) &&
    module.taskIds.every((id) => tasks[id]?.solved);
  const stopsOf = (step: RoadmapStep, at: string): RoadStop[] => {
    if (step.kind === "milestone")
      return [
        {
          id: at,
          title: step.title,
          note: step.why,
          model: "house",
          items: step.skills.map((skill) => ({
            id: skill,
            title: skill,
            tag: "Skill",
            done: false,
            href: "?tab=practice",
            onOpen: () => onNavigate({ tab: "practice", course: null, practiceCourse: null }),
          })),
        },
      ];
    const outline = data.catalog.courses.find((entry) => entry.id === step.courseId);
    if (!outline) return [];
    if (step.kind === "practice")
      return [
        {
          id: at,
          title: PRACTICE_META[step.courseId]?.title ?? `Practice ${outline.title}`,
          note: step.why,
          model: "pyramid",
          items: data.practice.problems
            .filter((problem) => problem.courseId === step.courseId)
            .slice(0, 40)
            .map((problem) => ({
              id: problem.id,
              title: problem.title,
              tag: LEVEL_NAME[problem.difficulty],
              tone: problem.difficulty,
              done: Boolean(data.practice.status[problem.id]?.solved),
              href: hrefFor({ kind: "task", id: problem.id }),
            })),
        },
      ];
    const modules = outline.levels.flatMap((level) => level.modules).filter((m) => m.ready);
    if (mode === "courses")
      return [
        {
          id: at,
          title: outline.title,
          note: step.why,
          model: modelFor(outline.id),
          items: modules.flatMap((module) => {
            const first = module.lessonIds[0];
            if (!first) return [];
            const to = { kind: "lesson" as const, id: first };
            return [
              {
                id: module.id,
                title: module.title,
                tag: `${String(module.taskIds.length)} tasks`,
                done: finished(module),
                href: hrefFor(to),
                onOpen: () => open(outline, to),
              },
            ];
          }),
        },
      ];
    return modules.map((module) => ({
      id: module.id,
      title: module.title,
      note: module.summary,
      model: modelFor(outline.id, module.number),
      items: [
        ...module.lessonIds.map((id) => ({ kind: "lesson" as const, id })),
        ...module.taskIds.map((id) => ({ kind: "task" as const, id })),
      ].map((to) => {
        const difficulty = outline.difficulties[to.id];
        return {
          id: to.id,
          title: outline.titles[to.id] ?? "Step",
          tag: difficulty ? LEVEL_NAME[difficulty] : to.id.endsWith("-book") ? "Chapter" : "Lesson",
          tone: difficulty,
          done: to.kind === "lesson" ? lessons.includes(to.id) : Boolean(tasks[to.id]?.solved),
          href: hrefFor(to),
          onOpen: () => open(outline, to),
        };
      }),
    }));
  };
  return roadmap.levels.map((level, index) => ({
    title: level.title,
    stops: level.steps.flatMap((step, i) => stopsOf(step, `${String(index)}-${String(i)}`)),
  }));
}
const LEVEL_NAME = { easy: "Easy", medium: "Medium", hard: "Hard" };
