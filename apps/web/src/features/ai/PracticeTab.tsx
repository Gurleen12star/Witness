import type { AiTrackState } from "@witness/content";
import type { Difficulty } from "@witness/shared";
import { useEffect, useMemo, useState } from "react";
import type { ProjectSummary } from "@witness/shared";
import { HoverHeading } from "@/components/effects/HoverHeading";
import type { LearnSource } from "@/features/workspace/source";
import { ProjectCards } from "./ProjectView";
import { ShelfCard } from "./cards";
import { AI_COURSES_INFO, isAiCourseId } from "@witness/shared";
import { coursesForTrack, placeOf, taskHref, tasksById, type AiRoute } from "./model";
import { DrillsView } from "./DrillsView";
import { PapersView } from "./PapersView";
import { PartsNav } from "./PartsNav";
import { DoneMark, ViewHead } from "./parts";
import { DIFFICULTY_TONE } from "./styles";
import type { AiTrackId } from "@witness/shared";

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
  state: AiTrackState;
  track: AiTrackId;
  source: LearnSource;
  route: AiRoute;
  onNavigate: (route: AiRoute) => void;
}) {
  const view = PARTS.find((part) => part.view === route.view)?.view;
  return (
    <div className="grid min-w-0 gap-8">
      <PartsNav
        tab="practice"
        label="Parts of Practice"
        parts={PARTS}
        view={view}
        onNavigate={rest.onNavigate}
      />
      {view === "drills" ? (
        <DrillsView drill={route.drill} onNavigate={rest.onNavigate} />
      ) : view === "papers" ? (
        <PapersView open={route.paper} onNavigate={rest.onNavigate} />
      ) : (
        <Problems {...rest} />
      )}
    </div>
  );
}

/** Problems by stack, LeetCode style: filter, search, see what's solved. */
function Problems({
  state,
  track,
  source,
  onNavigate,
}: {
  state: AiTrackState;
  track: AiTrackId;
  source: LearnSource;
  onNavigate: (route: AiRoute) => void;
}) {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    source.ai.projects().then(
      (list) => live && setProjects(list),
      () => live && setProjects([]),
    );
    return () => {
      live = false;
    };
  }, [source]);
  const [stack, setStack] = useState<string>("all");
  const [level, setLevel] = useState<Difficulty | "all">("all");
  const [status, setStatus] = useState<"all" | "todo" | "solved">("all");
  const [query, setQuery] = useState("");
  const solved = useMemo(
    () =>
      new Set(
        Object.entries(state.progress.tasks)
          .filter(([, t]) => t.solved)
          .map(([id]) => id),
      ),
    [state.progress],
  );
  const stacks = useMemo(
    () =>
      coursesForTrack(track).filter((course) =>
        course.levels.some((l) => l.modules.some((m) => m.ready && m.taskIds.length)),
      ),
    [track],
  );
  const rows = useMemo(() => {
    const out: {
      id: string;
      title: string;
      course: string;
      courseId: string;
      difficulty: Difficulty;
      tags: string[];
    }[] = [];
    for (const course of stacks)
      for (const l of course.levels)
        for (const m of l.modules) {
          if (!m.ready) continue;
          for (const id of m.taskIds) {
            const task = tasksById.get(id);
            if (task)
              out.push({
                id,
                title: task.title,
                course: course.title,
                courseId: course.id,
                difficulty: task.difficulty,
                tags: task.tags ?? [],
              });
          }
        }
    return out;
  }, [stacks]);
  const q = query.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (stack === "all" || r.courseId === stack) &&
      (level === "all" || r.difficulty === level) &&
      (status === "all" || (status === "solved") === solved.has(r.id)) &&
      (!q || r.title.toLowerCase().includes(q) || r.tags.some((t) => t.includes(q))),
  );
  const solvedCount = rows.filter((r) => solved.has(r.id)).length;
  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        title="Practice"
        lead={`${rows.length} problems you solve in real Python, graded on hidden tests. ${solvedCount} solved so far.`}
      />
      <section aria-labelledby="projects-h" className="grid min-w-0 gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <HoverHeading id="projects-h" className="text-[1.125rem] font-semibold">
            Projects on real data
          </HoverHeading>
          <span className="text-[0.8125rem] text-muted">
            Train anywhere, even on a free GPU. Upload predictions.
          </span>
        </div>
        {projects ? (
          <ProjectCards projects={projects} onNavigate={onNavigate} />
        ) : (
          <div className="h-36 animate-pulse rounded-2xl bg-surface" />
        )}
      </section>
      <HoverHeading
        id="ai-problems"
        className="scroll-mt-28 text-[1.25rem] font-semibold tracking-[-0.01em]"
      >
        Practice by stack
      </HoverHeading>
      <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stacks.map((course, index) => {
          const own = rows.filter((r) => r.courseId === course.id);
          const solvedHere = own.filter((r) => solved.has(r.id)).length;
          const levels = [...new Set(own.map((r) => r.difficulty))];
          return (
            <li key={course.id} className="min-w-0">
              <ShelfCard
                id={course.id}
                title={course.title}
                summary={isAiCourseId(course.id) ? AI_COURSES_INFO[course.id].blurb : ""}
                index={index}
                pill={stack === course.id ? { label: "Showing below", tone: "signal" } : undefined}
                left={`${own.length} problems`}
                right={`${solvedHere}/${own.length} solved`}
                meta={levels.map((l) => l[0]?.toUpperCase() + l.slice(1)).join(", ")}
                share={own.length ? solvedHere / own.length : 0}
                onOpen={() => {
                  setStack(course.id);
                  document
                    .getElementById("ai-problem-list")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              />
            </li>
          );
        })}
      </ul>
      <div
        id="ai-problem-list"
        className="flex min-w-0 scroll-mt-28 flex-wrap gap-1.5"
        role="radiogroup"
        aria-label="Stack"
      >
        {[
          { id: "all", title: "All stacks" },
          ...stacks.map((c) => ({ id: c.id, title: c.title })),
        ].map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={stack === s.id}
            onClick={() => setStack(s.id)}
            className={`h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors ${stack === s.id ? "border-ink bg-ink text-canvas" : "border-line-strong hover:border-ink"}`}
          >
            {s.title}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          placeholder="Search problems or skills"
          aria-label="Search problems"
          className="h-9 min-w-0 flex-1 rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] sm:max-w-xs"
        />
        <select
          aria-label="Difficulty"
          value={level}
          onChange={(e) => setLevel(e.currentTarget.value as Difficulty | "all")}
          className="h-9 rounded-lg border border-line-strong bg-canvas px-2 text-[0.875rem]"
        >
          <option value="all">Any difficulty</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.currentTarget.value as "all" | "todo" | "solved")}
          className="h-9 rounded-lg border border-line-strong bg-canvas px-2 text-[0.875rem]"
        >
          <option value="all">Any status</option>
          <option value="todo">Not solved</option>
          <option value="solved">Solved</option>
        </select>
      </div>
      <div className="min-w-0 overflow-hidden rounded-2xl border border-line">
        <table className="w-full table-fixed text-left text-[0.875rem]">
          <caption className="sr-only">Practice problems</caption>
          <thead className="bg-surface text-[0.75rem] text-muted">
            <tr>
              <th scope="col" className="w-12 px-3 py-2 font-medium">
                <span className="sr-only">Status</span>
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Problem
              </th>
              <th scope="col" className="hidden w-48 px-3 py-2 font-medium md:table-cell">
                Stack
              </th>
              <th scope="col" className="w-24 px-3 py-2 font-medium">
                Level
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const place = placeOf(r.id);
              return (
                <tr key={r.id} className="border-t border-line transition-colors hover:bg-surface">
                  <td className="px-3 py-2.5">
                    <DoneMark
                      done={solved.has(r.id)}
                      label={solved.has(r.id) ? "Solved" : "Not solved"}
                    />
                  </td>
                  <td className="min-w-0 px-3 py-2.5">
                    <a
                      href={taskHref(r.id)}
                      className="block truncate font-medium hover:text-signal"
                    >
                      {r.title}
                    </a>
                    <span className="block truncate text-[0.75rem] text-muted md:hidden">
                      {r.course}
                    </span>
                    {place && (
                      <span className="hidden truncate text-[0.75rem] text-muted md:block">
                        Module {place.module.number}: {place.module.title}
                      </span>
                    )}
                  </td>
                  <td className="hidden truncate px-3 py-2.5 text-muted md:table-cell">
                    {r.course}
                  </td>
                  <td
                    className={`px-3 py-2.5 font-medium capitalize ${DIFFICULTY_TONE[r.difficulty]}`}
                  >
                    {r.difficulty}
                  </td>
                </tr>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-muted">
                  No problems match. Clear a filter to see more.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
