import type { AiTrackState } from "@witness/content";
import { AI_COURSES_INFO, isAiCourseId, type AiCourseId, type AiTrackId } from "@witness/shared";
import { useMemo, useState } from "react";
import { Bar } from "@/features/dashboard/parts";
import { ShelfCard } from "./cards";
import { CourseView } from "./CourseView";
import {
  courseById,
  courseProgress,
  doneSets,
  nextUp,
  placeOf,
  searchFor,
  stagesForTrack,
  type AiRoute,
} from "./model";
import { ViewHead } from "./parts";
import { PartsNav } from "./PartsNav";
import type { Done } from "./steps";
import { ToolShelf, ToolView } from "./ToolsView";

const WAYS = [
  { view: undefined, label: "Step by step" },
  { view: "tools", label: "By language and tool" },
] as const;

/**
 * The Learn tab: the track's courses a stage at a time, or every language and tool by name.
 * A course and a tool open as pages of their own.
 */
export function LearnTab({
  state,
  track,
  route,
  onNavigate,
}: {
  state: AiTrackState;
  track: AiTrackId;
  route: AiRoute;
  onNavigate: (route: AiRoute) => void;
}) {
  const done = useMemo(() => doneSets(state), [state]);
  const open = route.course ? courseById(route.course) : undefined;
  if (open && isAiCourseId(open.id))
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
  const byTool = route.view === "tools";
  return (
    <div className="grid min-w-0 gap-7">
      <ViewHead
        title={track === "ai_ml" ? "Learn AI and Machine Learning" : "Learn Data Science"}
        lead={
          byTool
            ? "Pick a language or a tool. Its modules come from every course, in the order to learn them."
            : "One stage at a time, from your first line of code to a job. Every module has theory, a lab, questions and graded tasks."
        }
      />
      <PartsNav
        tab="learn"
        label="Ways to learn"
        parts={WAYS}
        view={byTool ? "tools" : undefined}
        onNavigate={onNavigate}
      />
      {byTool ? (
        <ToolShelf done={done} onNavigate={onNavigate} />
      ) : (
        <Stages state={state} track={track} view={route.view} done={done} onNavigate={onNavigate} />
      )}
    </div>
  );
}

function Stages({
  state,
  track,
  view,
  done,
  onNavigate,
}: {
  state: AiTrackState;
  track: AiTrackId;
  /** `stage-ml` opens that stage. */
  view: string | undefined;
  done: Done;
  onNavigate: (route: AiRoute) => void;
}) {
  const stages = stagesForTrack(track);
  const inPlan = new Set(state.plan?.courses.map((c) => c.id) ?? []);
  const next = nextUp(state);
  const now = next && placeOf(next.id)?.course.id;
  const current = stages.find((s) => s.courses.some((id) => id === now)) ?? stages[0];
  const [picked, setPicked] = useState(view?.replace("stage-", ""));
  const stage = stages.find((s) => s.id === picked) ?? current;
  if (!stage) return null;

  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Stages" className="min-w-0 lg:sticky lg:top-20">
        <ol className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:grid lg:gap-1 lg:overflow-visible">
          {stages.map((entry, index) => {
            const parts = entry.courses.flatMap((id) => {
              const course = courseById(id);
              return course ? [courseProgress(course, done)] : [];
            });
            const total = parts.reduce((sum, p) => sum + p.total, 0);
            const share = total ? parts.reduce((sum, p) => sum + p.finished, 0) / total : 0;
            const on = entry.id === stage.id;
            return (
              <li key={entry.id} className="shrink-0 lg:min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setPicked(entry.id);
                    try {
                      const to = searchFor({ tab: "learn", view: `stage-${entry.id}` });
                      window.history.replaceState(null, "", to);
                    } catch {
                      // Some embedded views refuse history changes; the stage still opens.
                    }
                  }}
                  className="flex h-11 w-full min-w-0 items-center gap-2.5 rounded-xl border border-line-strong px-3 text-left whitespace-nowrap text-muted transition-colors hover:text-ink aria-pressed:border-ink aria-pressed:bg-surface aria-pressed:text-ink lg:h-auto lg:border-transparent lg:py-2.5 lg:whitespace-normal lg:hover:bg-surface lg:aria-pressed:border-line-strong"
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-[0.75rem] font-semibold lg:size-8 lg:text-[0.8125rem] ${on ? "bg-signal text-on-signal" : "bg-surface text-ink"}`}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.875rem] leading-snug font-semibold lg:text-[0.9375rem]">
                      {entry.title}
                    </span>
                    <span className="mt-0.5 hidden text-[0.8125rem] text-muted lg:block">
                      {entry.id === current?.id
                        ? "You're here"
                        : `${entry.courses.length} ${entry.courses.length === 1 ? "course" : "courses"}`}
                    </span>
                    {share > 0 && (
                      <span className="mt-1.5 hidden lg:block">
                        <Bar share={share} label={`${entry.title}: progress`} />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <section key={stage.id} aria-label={stage.title} className="grid min-w-0 gap-5">
        <div className="min-w-0">
          <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">{stage.title}</h2>
          <p className="mt-1 text-[0.9375rem] text-muted">{stage.lead}</p>
        </div>
        <CourseGrid ids={stage.courses} done={done} inPlan={inPlan} onNavigate={onNavigate} />
      </section>
    </div>
  );
}

function CourseGrid({
  ids,
  done,
  inPlan,
  onNavigate,
}: {
  ids: AiCourseId[];
  done: Done;
  inPlan: ReadonlySet<string>;
  onNavigate: (route: AiRoute) => void;
}) {
  return (
    <ul className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {ids.map((id, i) => {
        const course = courseById(id);
        if (!course) return null;
        const info = AI_COURSES_INFO[id];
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
