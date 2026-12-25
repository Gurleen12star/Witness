import type { DeskState } from "@witness/content";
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
import { coursesForTrack, plainClick, searchFor, type DeskRoute } from "./model";
import { ViewHead } from "./parts";
import { PartsNav } from "./PartsNav";
import { LEVELS, timeText } from "./levels";
import { LevelRings, PracticeSet } from "./PracticeSet";
import { problemsFor, questionsIn } from "./problems";
import { answeredIn, loadQuestions } from "./questions-store";
import { ProjectCards } from "./ProjectView";
import { quietButton } from "./styles";

const DrillsView = lazy(() => import("./DrillsView").then((m) => ({ default: m.DrillsView })));
const PapersView = lazy(() => import("./PapersView").then((m) => ({ default: m.PapersView })));

const PARTS = [
  { view: undefined, label: "Problems" },
  { view: "drills", label: "Drills" },
  { view: "papers", label: "Papers" },
] as const;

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
  const view = PARTS.find((part) => part.view === route.view)?.view;
  const set = route.set === "all" || isDeskCourseId(route.set) ? route.set : undefined;
  if (!view && set)
    return (
      <PracticeSet
        key={set}
        id={set}
        part={route.view === "questions" ? "questions" : "problems"}
        {...rest}
      />
    );
  return (
    <div className="grid min-w-0 gap-8">
      <PartsNav
        tab="practice"
        label="Parts of Practice"
        parts={PARTS}
        view={view}
        onNavigate={rest.onNavigate}
      />
      <Suspense
        fallback={
          <div className="min-h-96 animate-pulse rounded-2xl bg-surface" aria-hidden="true" />
        }
      >
        {view === "drills" ? (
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
  const problems = useMemo(() => problemsFor(track), [track]);
  const sets = useMemo(
    () =>
      coursesForTrack(track).flatMap((course) => {
        const own = problems.filter((problem) => problem.courseId === course.id);
        return own.length ? [{ course, own }] : [];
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
  const open = (set: string) => ({ tab: "practice", set }) as const satisfies DeskRoute;
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Practice"
        lead="Each set has problems to solve in real Python, graded on hidden tests, and questions on the ideas behind them."
      />
      <section
        aria-label="Your progress"
        className="dash-rise grid min-w-0 gap-6 rounded-2xl border border-line p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
      >
        <div className="min-w-0">
          <p className="font-mono text-[2.5rem] leading-none font-semibold tabular-nums">
            {solved}
            <span className="text-[1.125rem] font-normal text-muted"> of {problems.length}</span>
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
                  left={`${own.length} problems, ${asked} questions`}
                  right={`${finished}/${size}`}
                  meta={levels.join(", ")}
                  share={finished / size}
                  href={searchFor(open(course.id))}
                  onOpen={() => onNavigate(open(course.id))}
                />
              </li>
            );
          })}
        </ul>
      </section>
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
    </div>
  );
}
