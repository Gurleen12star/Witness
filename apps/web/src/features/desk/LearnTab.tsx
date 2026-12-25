import type { DeskState } from "@witness/content";
import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  type DeskCourseId,
  type DeskTrackId,
} from "@witness/shared";
import { useEffect, useMemo, useState } from "react";
import { Monogram, ShelfCard } from "./cards";
import { CourseView } from "./CourseView";
import { DESKS } from "./desks";
import { courseById, courseProgress, doneSets, levelsForTrack, type DeskRoute } from "./model";
import { ViewHead } from "./parts";
import { PartsNav } from "./PartsNav";
import type { Done } from "./steps";
import { ToolShelf, ToolView } from "./ToolsView";

const WAYS = [
  { view: undefined, label: "By level" },
  { view: "tools", label: "By language and tool" },
] as const;

/**
 * The Learn tab: the track's courses by level, or every language and tool by name.
 * A course and a tool open as pages of their own.
 */
export function LearnTab({
  state,
  track,
  route,
  onNavigate,
}: {
  state: DeskState;
  track: DeskTrackId;
  route: DeskRoute;
  onNavigate: (route: DeskRoute) => void;
}) {
  const done = useMemo(() => doneSets(state), [state]);
  const open = route.course ? courseById(route.course) : undefined;
  if (open && isDeskCourseId(open.id))
    return (
      <CourseView
        course={open}
        id={open.id}
        view={route.view}
        done={done}
        onNavigate={onNavigate}
      />
    );
  if (route.tool) return <ToolView id={route.tool} done={done} onNavigate={onNavigate} />;
  // Languages and tools are shelved for the data and AI courses.
  const tools = track === "ai_ml" || track === "data_science";
  const byTool = tools && route.view === "tools";
  return (
    <div className="grid min-w-0 gap-7">
      <ViewHead
        title={DESKS[track].learn.title}
        lead={
          byTool
            ? "Pick a language or a tool. Its modules come from every course, in the order to learn them."
            : DESKS[track].learn.lead
        }
      />
      {tools && (
        <PartsNav
          tab="learn"
          label="Ways to learn"
          parts={WAYS}
          view={byTool ? "tools" : undefined}
          onNavigate={onNavigate}
        />
      )}
      {byTool ? (
        <ToolShelf done={done} onNavigate={onNavigate} />
      ) : (
        <Levels state={state} track={track} view={route.view} done={done} onNavigate={onNavigate} />
      )}
    </div>
  );
}

type Year = { id: string; label: string; line: string; courses: readonly DeskCourseId[] };
const year = (id: 1 | 2 | 3 | 4, line: string, ...courses: DeskCourseId[]): Year => ({
  id: String(id),
  label: `${["First", "Second", "Third", "Fourth"][id - 1]} year`,
  line,
  courses,
});
/** Three courses to begin with, by track and by the student's year. */
const YEARS: Record<DeskTrackId, readonly Year[]> = {
  ai_ml: [
    year(
      1,
      "Begin with ideas, then your first code. One course at a time is enough.",
      "ai_basics",
      "python_zero",
      "maths_ml",
    ),
    year(
      2,
      "Work with real data and see what you enjoy: analysis, statistics or databases.",
      "python_ml",
      "data_analysis",
      "sql_ds",
    ),
    year(
      3,
      "Build models and one project you can explain. That's what internships ask about.",
      "ml",
      "genai",
      "agents",
    ),
    year(
      4,
      "Close the gaps, then practise under time: coding, repo rounds and interviews.",
      "ai_coding",
      "llm_eval",
      "ml_design",
    ),
  ],
  data_science: [
    year(
      1,
      "Start in a sheet. No code, and useful at once.",
      "excel",
      "descriptive",
      "python_zero",
    ),
    year(2, "Ask real tables, and learn to doubt a number.", "sql_ds", "python_ml", "stats_ml"),
    year(
      3,
      "Dashboards and experiments: what interns do.",
      "power_bi",
      "product_analytics",
      "data_viz",
    ),
    year(4, "Forecast, then practise cases and SQL on a clock.", "predictive", "ml", "sql_ds"),
  ],
  fundamentals: [
    year(1, "Learn to think in objects while you learn to code.", "oop", "os", "dbms"),
    year(2, "The semester subjects, with labs that make them stick.", "os", "dbms", "cn"),
    year(3, "Ready every answer an internship interview asks.", "dbms", "cn", "oop"),
    year(4, "Refresh the core, then draw systems until it's easy.", "sys_design", "dbms", "os"),
  ],
  dsa: [
    year(1, "Your first code, then your first pattern.", "python_zero", "dsa_basics", "dsa_arrays"),
    year(2, "The structures, one a fortnight.", "dsa_strings", "dsa_lists", "dsa_stacks"),
    year(3, "Trees and graphs decide internships.", "dsa_trees", "dsa_graphs", "dsa_search"),
    year(
      4,
      "Dynamic programming, then company sheets on a clock.",
      "dsa_dp",
      "dsa_greedy",
      "dsa_heaps",
    ),
  ],
  hft: [
    year(
      1,
      "See how a market works, and get quick with numbers.",
      "hft_markets",
      "hft_mental",
      "python_zero",
    ),
    year(
      2,
      "Pick a road: odds for traders, C++ for engineers.",
      "hft_prob",
      "hft_cpp",
      "hft_mental",
    ),
    year(
      3,
      "Go deep on yours. Internships are won here.",
      "hft_stats",
      "hft_lowlat",
      "hft_options",
    ),
    year(
      4,
      "Systems, risk, and the rounds against the clock.",
      "hft_systems",
      "hft_options",
      "hft_prob",
    ),
  ],
};
const YEAR_KEY = "witness-year";
const savedYear = () => {
  try {
    return localStorage.getItem(YEAR_KEY);
  } catch {
    return null;
  }
};

function YearGuide({
  track,
  onNavigate,
}: {
  track: DeskTrackId;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [year, setYear] = useState(savedYear);
  const years = YEARS[track];
  const open = years.find((entry) => entry.id === year);
  return (
    <section
      aria-labelledby="year-title"
      className="dash-rise min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="year-title" className="text-[1.0625rem] font-semibold">
          Not sure where to start? Pick your year.
        </h2>
        <div role="group" aria-label="Your year" className="flex min-w-0 flex-wrap gap-2">
          {years.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === year}
              onClick={() => {
                setYear(entry.id);
                try {
                  localStorage.setItem(YEAR_KEY, entry.id);
                } catch {
                  // Kept for this visit only.
                }
              }}
              className="h-9 rounded-full border border-line-strong bg-canvas px-4 text-[0.875rem] font-medium transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>
      {open && (
        <div key={open.id} className="ai-rise mt-4 border-t border-line pt-4">
          <p className="text-[0.9375rem] text-pretty text-muted">{open.line}</p>
          <ol className="mt-3 grid min-w-0 gap-2 md:grid-cols-3">
            {open.courses.map((id, at) => (
              <li key={id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: "learn", course: id })}
                  className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-line bg-canvas p-3 text-left transition-colors hover:border-ink"
                >
                  <Monogram id={id} size="sm" />
                  <span className="min-w-0 text-[0.9375rem] leading-snug font-medium break-words">
                    {at + 1}. {DESK_COURSES_INFO[id].title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

/** Every course of the track at its level, easiest first, as the full stack track lists its own. */
function Levels({
  state,
  track,
  view,
  done,
  onNavigate,
}: {
  state: DeskState;
  track: DeskTrackId;
  /** `level-advanced` scrolls to that level. */
  view: string | undefined;
  done: Done;
  onNavigate: (route: DeskRoute) => void;
}) {
  const inPlan = new Set(state.plan?.courses.map((c) => c.id) ?? []);
  useEffect(() => {
    if (!view?.startsWith("level-")) return;
    const timer = setTimeout(() => document.getElementById(view)?.scrollIntoView(), 60);
    return () => clearTimeout(timer);
  }, [view]);
  return (
    <div className="grid min-w-0 gap-10">
      <YearGuide track={track} onNavigate={onNavigate} />
      {levelsForTrack(track).map((stage) => (
        <section
          key={stage.id}
          id={`level-${stage.id}`}
          aria-labelledby={`${stage.id}-title`}
          className="min-w-0 scroll-mt-28"
        >
          <div className="dash-rise mb-5">
            <h2
              id={`${stage.id}-title`}
              className="text-[1.375rem] font-semibold tracking-[-0.01em]"
            >
              {stage.title}
            </h2>
            <p className="mt-1 max-w-[72ch] text-[0.9375rem] text-pretty text-muted">
              {stage.lead}
            </p>
          </div>
          <CourseGrid ids={stage.courses} done={done} inPlan={inPlan} onNavigate={onNavigate} />
        </section>
      ))}
    </div>
  );
}

function CourseGrid({
  ids,
  done,
  inPlan,
  onNavigate,
}: {
  ids: DeskCourseId[];
  done: Done;
  inPlan: ReadonlySet<string>;
  onNavigate: (route: DeskRoute) => void;
}) {
  return (
    <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {ids.map((id, i) => {
        const course = courseById(id);
        if (!course) return null;
        const info = DESK_COURSES_INFO[id];
        const p = courseProgress(course, done);
        const modules = course.levels.reduce((sum, level) => sum + level.modules.length, 0);
        const pill =
          p.total && p.finished === p.total
            ? { label: "Finished", tone: "success" as const }
            : inPlan.has(id)
              ? { label: "In your plan", tone: "signal" as const }
              : undefined;
        return (
          <li key={id} className="min-w-0">
            <ShelfCard
              id={id}
              title={course.title}
              summary={info.blurb}
              index={i}
              pill={pill}
              left={`${modules} modules`}
              right={p.total ? `${p.finished}/${p.total} done` : undefined}
              meta={`About ${info.hours} hours`}
              share={p.share}
              href={`?tab=learn&course=${id}`}
              onOpen={() => onNavigate({ tab: "learn", course: id })}
            />
          </li>
        );
      })}
    </ul>
  );
}
