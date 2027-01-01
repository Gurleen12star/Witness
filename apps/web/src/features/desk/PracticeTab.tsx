import type { DeskState } from "@witness/content";
import { DESIGN_CARDS } from "@witness/content/designs";
import { sheetPlan } from "@witness/content/foundry";
import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  type DeskTrackId,
  type ProjectSummary,
} from "@witness/shared";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import type { LearnSource } from "@/features/workspace/source";
import { ShelfCard } from "./cards";
import { DESKS } from "./desks";
import { coursesForTrack, plainClick, searchFor, type DeskRoute } from "./model";
import { ViewHead } from "./parts";
import { DESK_PAGE } from "./desk-home";
import { PartsNav } from "./PartsNav";
import { LEVELS, timeText } from "./levels";
import { DESIGN_SET, LevelRings, PracticeSet } from "./PracticeSet";
import { questionsIn, useProblems } from "./problems";
import { answeredIn, loadQuestions } from "./questions-store";
import { ProjectCards } from "./ProjectView";
import { quietButton } from "./styles";

const DrillsView = lazy(() => import("./DrillsView").then((m) => ({ default: m.DrillsView })));
const SheetShelf = lazy(() => import("./SheetShelf").then((m) => ({ default: m.SheetShelf })));
const DesignRoom = lazy(() =>
  import("./design/DesignRoom").then((m) => ({ default: m.DesignRoom })),
);
const FixesView = lazy(() =>
  import("@/features/fixes/FixesView").then((m) => ({ default: m.FixesView })),
);
const SeriesView = lazy(() => import("./SeriesView").then((m) => ({ default: m.SeriesView })));
const PapersView = lazy(() => import("./PapersView").then((m) => ({ default: m.PapersView })));

const RevisionView = lazy(() =>
  import("../revision/RevisionView").then((m) => ({ default: m.RevisionView })),
);

type Part = {
  view:
    "revision" | "sheets" | "drills" | "papers" | "fixes" | "placement" | "interview" | undefined;
  label: string;
};
const EVERYWHERE: readonly Part[] = [
  { view: undefined, label: "Problems" },
  { view: "revision", label: "Daily Revision" },
  { view: "fixes", label: "Quick Fixes" },
  { view: "placement", label: "Placement Sheets" },
  { view: "interview", label: "Interview Sheets" },
];
/** What Practice holds on each track. */
const PARTS: Record<DeskTrackId, readonly Part[]> = {
  ai_ml: [...EVERYWHERE, { view: "drills", label: "Drills" }, { view: "papers", label: "Papers" }],
  data_science: [
    ...EVERYWHERE,
    { view: "drills", label: "Drills" },
    { view: "papers", label: "Papers" },
  ],
  fundamentals: EVERYWHERE,
  dsa: [...EVERYWHERE, { view: "sheets", label: "Topic Sheets" }],
  hft: EVERYWHERE,
};

const SET_PARTS = ["design", "problems", "questions", "test"] as const;

/** Practice in three parts: problems in code, short drills, and timed papers. */
export function PracticeTab({
  route,
  ...rest
}: {
  state: DeskState;
  track: DeskTrackId;
  source: LearnSource;
  route: DeskRoute;
  onNavigate: (route: DeskRoute) => void;
}) {
  const parts = PARTS[rest.track];
  const view = parts.find((part) => part.view === route.view)?.view;
  const sheet = route.set?.startsWith("sheet-") ? sheetPlan(route.set.slice(6)) : undefined;
  const set = sheet || route.set === "all" || isDeskCourseId(route.set) ? route.set : undefined;
  if (set === DESIGN_SET && route.view === "design" && route.drill)
    return (
      <Suspense fallback={<div className="min-h-96 animate-pulse rounded-2xl bg-surface" />}>
        <DesignRoom
          key={`${route.drill}-${route.mode ?? "practice"}`}
          id={route.drill}
          set={set}
          timed={route.mode === "timed"}
          onNavigate={rest.onNavigate}
        />
      </Suspense>
    );
  if (!view && set)
    return (
      <PracticeSet
        key={set}
        id={set}
        part={
          SET_PARTS.find((part) => part === route.view) ??
          (set === DESIGN_SET && !route.view ? "design" : "problems")
        }
        {...rest}
      />
    );
  return (
    <div className="grid min-w-0 gap-8">
      {parts.length > 1 && (
        <PartsNav
          tab="practice"
          label="Parts of Practice"
          parts={parts}
          view={view}
          onNavigate={rest.onNavigate}
        />
      )}
      <Suspense
        fallback={
          <div className="min-h-96 animate-pulse rounded-2xl bg-surface" aria-hidden="true" />
        }
      >
        {view === "revision" ? (
          <RevisionView
            from={DESK_PAGE[rest.track]}
            finished={rest.state.progress.lessons}
            source={rest.source}
          />
        ) : view === "fixes" ? (
          <FixesView
            courses={coursesForTrack(rest.track)}
            course={route.set}
            fix={route.drill}
            links={{
              href: (course, fix) => searchFor(toFix(course, fix)),
              go: (course, fix) => rest.onNavigate(toFix(course, fix)),
              lesson: (_, lesson) => ({
                href: searchFor({ tab: "learn", lesson }),
                go: () => rest.onNavigate({ tab: "learn", lesson }),
              }),
            }}
          />
        ) : view === "placement" || view === "interview" ? (
          <SeriesView
            key={view}
            track={rest.track}
            kind={view}
            open={route.set}
            tasks={rest.state.progress.tasks}
            onNavigate={rest.onNavigate}
          />
        ) : view === "sheets" ? (
          <SheetShelf progress={rest.state.progress.tasks} onNavigate={rest.onNavigate} />
        ) : view === "drills" ? (
          <DrillsView drill={route.drill} onNavigate={rest.onNavigate} />
        ) : view === "papers" ? (
          <PapersView open={route.paper} onNavigate={rest.onNavigate} />
        ) : (
          <Sets {...rest} />
        )}
      </Suspense>
    </div>
  );
}

const toFix = (course?: string, fix?: string): DeskRoute => ({
  tab: "practice",
  view: "fixes",
  ...(course ? { set: course } : {}),
  ...(fix ? { drill: fix } : {}),
});

/** Tracks with projects to train anywhere and upload the predictions of. */
const PROJECT_TRACKS: ReadonlySet<DeskTrackId> = new Set(["ai_ml", "data_science"]);

const contentOf = (set: string, problems: number, questions: number) =>
  [
    ...(set === DESIGN_SET ? [`${DESIGN_CARDS.length} designs`] : []),
    ...(problems ? [`${problems.toLocaleString("en-IN")} problems`] : []),
    ...(questions ? [`${questions} questions`] : []),
  ].join(", ");

/** The shelf: how far you are over everything, a card for each set, and projects. */
function Sets({
  state,
  track,
  source,
  onNavigate,
}: {
  state: DeskState;
  track: DeskTrackId;
  source: LearnSource;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    source.desk.projects().then(
      (list) => live && setProjects(list),
      () => live && setProjects([]),
    );
    return () => {
      live = false;
    };
  }, [source]);
  const progress = state.progress.tasks;
  const loaded = useProblems(track);
  const problems = useMemo(() => loaded ?? [], [loaded]);
  const sets = useMemo(
    () =>
      coursesForTrack(track).flatMap((course) => {
        const own = problems.filter((problem) => problem.courseId === course.id);
        return own.length || questionsIn(course.id) ? [{ course, own }] : [];
      }),
    [track, problems],
  );
  const [answers] = useState(loadQuestions);
  const questions = sets.reduce(
    (sum, { course }) => {
      const total = questionsIn(course.id);
      return {
        total: sum.total + total,
        done: sum.done + answeredIn(answers, course.id, total),
      };
    },
    { total: 0, done: 0 },
  );
  const solved = problems.filter((problem) => progress[problem.id]?.solved).length;
  const seconds = problems.reduce((sum, p) => sum + (progress[p.id]?.seconds ?? 0), 0);
  if (!loaded)
    return (
      <div role="status" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <span className="sr-only">Loading the practice sets</span>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="h-72 animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
    );
  const open = (set: string) => ({ tab: "practice", set }) as const satisfies DeskRoute;
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead title="Practice" lead={DESKS[track].practice} />
      <section
        aria-label="Your progress"
        className="dash-rise grid min-w-0 gap-6 rounded-2xl border border-line p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
      >
        <div className="min-w-0">
          <p className="font-mono text-[2.5rem] leading-none font-semibold tabular-nums">
            {solved}
            <span className="text-[1.125rem] font-normal text-muted">
              {" "}
              of {problems.length.toLocaleString("en-IN")}
            </span>
          </p>
          <p className="mt-2 text-[0.9375rem] text-muted">
            problems solved{seconds > 0 && ` in ${timeText(seconds)}`}, {questions.done} of{" "}
            {questions.total} questions answered
          </p>
          <a
            href={searchFor(open("all"))}
            onClick={(event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onNavigate(open("all"));
            }}
            className={`${quietButton} mt-4`}
          >
            See every problem in one list
          </a>
        </div>
        <LevelRings problems={problems} progress={progress} questions={questions} />
      </section>
      <section aria-labelledby="ai-problems" className="grid min-w-0 gap-5">
        <HoverHeading
          id="ai-problems"
          className="scroll-mt-28 text-[1.25rem] font-semibold tracking-[-0.01em]"
        >
          Practice Sets
        </HoverHeading>
        <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map(({ course, own }, index) => {
            const done = own.filter((problem) => progress[problem.id]?.solved).length;
            const asked = questionsIn(course.id);
            const size = own.length + asked;
            const finished = done + answeredIn(answers, course.id, asked);
            const levels = LEVELS.map(
              (level) => `${own.filter((problem) => problem.difficulty === level).length} ${level}`,
            );
            return (
              <li key={course.id} className="min-w-0">
                <ShelfCard
                  id={course.id}
                  title={course.title}
                  summary={isDeskCourseId(course.id) ? DESK_COURSES_INFO[course.id].blurb : ""}
                  index={index}
                  left={contentOf(course.id, own.length, asked)}
                  right={`${finished}/${size}`}
                  meta={own.length ? levels.join(", ") : "Practice, or a timed quiz"}
                  share={size ? finished / size : 0}
                  href={searchFor(open(course.id))}
                  onOpen={() => onNavigate(open(course.id))}
                />
              </li>
            );
          })}
        </ul>
      </section>
      {PROJECT_TRACKS.has(track) && (
        <section aria-labelledby="projects-h" className="grid min-w-0 gap-4">
          <div className="min-w-0">
            <HoverHeading id="projects-h" className="text-[1.25rem] font-semibold">
              Projects on Real Data
            </HoverHeading>
            <p className="mt-1 text-[0.875rem] text-muted">
              Train anywhere, even on a free GPU, and upload your predictions.
            </p>
          </div>
          {projects ? (
            <ProjectCards projects={projects} onNavigate={onNavigate} />
          ) : (
            <div className="h-36 animate-pulse rounded-2xl bg-surface" />
          )}
        </section>
      )}
    </div>
  );
}
