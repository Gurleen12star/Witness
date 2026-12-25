import { DESK_TOOLS, DESK_TOOL_GROUPS, aiTool, type DeskTool } from "@witness/content";
import { isDeskCourseId } from "@witness/shared";
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Bar, Ring } from "@/features/dashboard/parts";
import { Monogram } from "./cards";
import { BackTo } from "./CourseView";
import {
  DESK_MODULES,
  plainClick,
  searchFor,
  tasksById,
  type DeskRoute,
  type TaskCard,
} from "./model";
import { PartIcon } from "./ModuleSteps";
import { Arrow, DoneMark, ViewHead } from "./parts";
import { moduleProgress, partsOf, type Done } from "./steps";
import { StepLink } from "./StepLink";
import { DIFFICULTY_TONE, primaryButton, quietButton } from "./styles";

const inkOn = (colour: string) =>
  colour === "#ffd21e" || colour === "#f7931e" ? "#1a1a1a" : "#fff";

function Mark({ tool, large = false }: { tool: DeskTool; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center font-mono font-bold ${large ? "size-20 rounded-2xl text-[1.25rem]" : "size-11 rounded-xl text-[0.8125rem]"}`}
      style={{ background: tool.colour, color: inkOn(tool.colour) }}
    >
      {tool.mark}
    </span>
  );
}

const placesOf = (tool: DeskTool) =>
  tool.modules.flatMap((id) => {
    const place = DESK_MODULES.get(id);
    return place ? [place] : [];
  });

/** A tool's modules as one share of work done. */
function shareOf(tool: DeskTool, done: Done) {
  const all = placesOf(tool).map(({ module }) => moduleProgress(module, done));
  const total = all.reduce((sum, p) => sum + p.total, 0);
  return total ? all.reduce((sum, p) => sum + p.finished, 0) / total : 0;
}

/** Every language and tool by name, and a search that also finds single modules. */
export function ToolShelf({
  done,
  onNavigate,
}: {
  done: Done;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const shares = useMemo(() => new Map(DESK_TOOLS.map((t) => [t.id, shareOf(t, done)])), [done]);
  const hits = (tool: DeskTool) =>
    !search || `${tool.name} ${tool.about} ${tool.tags.join(" ")}`.toLowerCase().includes(search);
  const groups = DESK_TOOL_GROUPS.map((group) => ({
    ...group,
    tools: DESK_TOOLS.filter((tool) => tool.group === group.id && hits(tool)),
  })).filter((group) => group.tools.length > 0);
  const modules =
    search.length > 1
      ? [...DESK_MODULES.values()]
          .filter(({ module }) =>
            `${module.title} ${module.summary}`.toLowerCase().includes(search),
          )
          .slice(0, 12)
      : [];

  return (
    <div className="grid min-w-0 gap-8">
      <label className="relative min-w-0 max-w-md">
        <span className="sr-only">Search tools and modules</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13.5 13.5 3.5 3.5" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="LangGraph, joins, attention…"
          className="h-11 w-full rounded-lg border border-line-strong bg-canvas pr-3 pl-9 text-[0.9375rem] placeholder:text-muted focus:border-ink"
        />
      </label>
      <p role="status" className="sr-only">
        {groups.reduce((sum, group) => sum + group.tools.length, 0)} tools and {modules.length}{" "}
        modules shown
      </p>
      {groups.length === 0 && modules.length === 0 && (
        <p className="rounded-xl border border-dashed border-line-strong px-5 py-10 text-center text-muted">
          Nothing matches “{query.trim()}”. Try a shorter word.
        </p>
      )}
      {groups.map((group) => (
        <section key={group.id} aria-label={group.title} className="grid min-w-0 gap-3">
          <HoverHeading className="text-[1.125rem] font-semibold">{group.title}</HoverHeading>
          <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {group.tools.map((tool, i) => {
              const to: DeskRoute = { tab: "learn", tool: tool.id };
              const share = shares.get(tool.id) ?? 0;
              return (
                <li key={tool.id} className="ai-rise min-w-0" style={{ "--i": i } as CSSProperties}>
                  <a
                    href={searchFor(to)}
                    onClick={(event) => {
                      if (!plainClick(event)) return;
                      event.preventDefault();
                      onNavigate(to);
                    }}
                    className="ai-lift flex h-full min-w-0 items-start gap-3.5 rounded-2xl border border-line p-4 hover:border-line-strong"
                  >
                    <Mark tool={tool} />
                    <span className="flex min-w-0 flex-1 flex-col self-stretch">
                      <span className="text-[1rem] leading-snug font-semibold break-words">
                        {tool.name}
                      </span>
                      <span className="mt-0.5 text-[0.8125rem] leading-snug text-pretty text-muted">
                        {tool.about.replaceAll("`", "")}
                      </span>
                      <span className="mt-auto flex items-center gap-3 pt-3 text-[0.8125rem] text-muted">
                        <span className="shrink-0">
                          {tool.modules.length} {tool.modules.length === 1 ? "module" : "modules"}
                        </span>
                        {share > 0 && (
                          <span className="min-w-0 flex-1">
                            <Bar share={share} label={`${tool.name}: progress`} />
                          </span>
                        )}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {modules.length > 0 && (
        <section aria-label="Modules" className="grid min-w-0 gap-3">
          <HoverHeading className="text-[1.125rem] font-semibold">Modules</HoverHeading>
          <ModuleRows
            ids={modules.map(({ module }) => module.id)}
            done={done}
            onNavigate={onNavigate}
          />
        </section>
      )}
    </div>
  );
}

/** Modules of any course as rows; each opens its course at that module. */
function ModuleRows({
  ids,
  done,
  numbered = false,
  onNavigate,
}: {
  ids: string[];
  done: Done;
  numbered?: boolean;
  onNavigate: (route: DeskRoute) => void;
}) {
  return (
    <ol className="grid min-w-0 gap-2">
      {ids.map((id, i) => {
        const place = DESK_MODULES.get(id);
        if (!place || !isDeskCourseId(place.course.id)) return null;
        const { module, course } = place;
        const progress = moduleProgress(module, done);
        const to: DeskRoute = {
          tab: "learn",
          course: place.course.id,
          view: `m${module.number}`,
        };
        const all = progress.finished === progress.total;
        return (
          <li
            key={id}
            className="ai-rise min-w-0"
            style={{ "--i": Math.min(i, 10) } as CSSProperties}
          >
            <a
              href={searchFor(to)}
              onClick={(event) => {
                if (!plainClick(event)) return;
                event.preventDefault();
                onNavigate(to);
              }}
              className="group flex min-w-0 items-center gap-3.5 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-line-strong hover:bg-surface sm:px-4"
            >
              {numbered ? (
                <span
                  aria-hidden="true"
                  className={`grid size-9 shrink-0 place-items-center rounded-full border font-mono text-[0.875rem] font-semibold ${all ? "border-success bg-success text-on-success" : "border-line-strong"}`}
                >
                  {i + 1}
                </span>
              ) : (
                <Monogram id={course.id} size="sm" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] leading-snug font-medium break-words">
                  {module.title}
                </span>
                <span className="block text-[0.8125rem] text-muted">{course.title}</span>
              </span>
              <span className="hidden shrink-0 items-center gap-3 text-muted sm:flex">
                {partsOf(module, done).map((part) => (
                  <span
                    key={part.id}
                    title={part.title}
                    data-part={part.id}
                    className={`module-part inline-flex items-center gap-1 font-mono text-[0.75rem] tabular-nums ${part.finished === part.steps.length ? "text-[var(--part)]" : ""}`}
                  >
                    <PartIcon id={part.id} className="size-4" />
                    <span className="sr-only">{part.title}: </span>
                    {part.finished}/{part.steps.length}
                  </span>
                ))}
              </span>
              <Arrow className="size-4 shrink-0 text-muted" />
            </a>
          </li>
        );
      })}
    </ol>
  );
}

const LEVELS = ["easy", "medium", "hard"] as const;

/** One tool: its modules in the order to learn them, then graded problems that use it. */
export function ToolView({
  id,
  done,
  onNavigate,
}: {
  id: string;
  done: Done;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [all, setAll] = useState(false);
  const tool = aiTool(id);
  const problems = useMemo(() => {
    if (!tool) return [];
    const tags = new Set(tool.tags);
    const own = new Set(placesOf(tool).flatMap(({ module }) => module.taskIds));
    const found = [...tasksById.values()].filter(
      (task) => own.has(task.id) || task.tags?.some((tag) => tags.has(tag)),
    );
    const rank = (task: TaskCard) => LEVELS.indexOf(task.difficulty);
    return found.sort((a, b) => rank(a) - rank(b));
  }, [tool]);
  const back = (
    <BackTo label="All tools" onBack={() => onNavigate({ tab: "learn", view: "tools" })} />
  );
  if (!tool)
    return (
      <ViewHead
        eyebrow={back}
        title="There's no such tool"
        lead="The address may be old or mistyped. All tools are one step back."
      />
    );
  const places = placesOf(tool);
  const next = places.map(({ module }) => moduleProgress(module, done).next).find(Boolean);
  const share = shareOf(tool, done);
  const shown = all ? problems : problems.slice(0, 9);
  return (
    <div className="grid min-w-0 gap-9">
      <ViewHead
        eyebrow={back}
        title={tool.name}
        lead={tool.about.replaceAll("`", "")}
        action={
          <div className="flex items-center gap-4">
            <Mark tool={tool} large />
            <Ring share={share} size={84} label={tool.name} />
          </div>
        }
      />
      <section aria-labelledby="tool-modules" className="grid min-w-0 gap-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <HoverHeading id="tool-modules" className="text-[1.25rem] font-semibold">
            Learn it in this order
          </HoverHeading>
          {next && (
            <StepLink step={next} onNavigate={onNavigate} className={`group ${primaryButton}`}>
              {share > 0 ? "Continue" : "Start"} {tool.name}
              <Arrow />
            </StepLink>
          )}
        </div>
        <ModuleRows ids={tool.modules} done={done} numbered onNavigate={onNavigate} />
      </section>
      {problems.length > 0 && (
        <section aria-labelledby="tool-problems" className="grid min-w-0 gap-3">
          <HoverHeading id="tool-problems" className="text-[1.25rem] font-semibold">
            Practise it
          </HoverHeading>
          <p className="text-[0.9375rem] text-muted tabular-nums">
            {problems.length} graded problems, {problems.filter((p) => done.tasks.has(p.id)).length}{" "}
            solved.
          </p>
          <ul className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((task) => (
              <li key={task.id} className="min-w-0">
                <StepLink
                  step={{ kind: "task", id: task.id }}
                  onNavigate={onNavigate}
                  className="flex h-full min-w-0 items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-line-strong hover:bg-surface"
                >
                  <DoneMark
                    done={done.tasks.has(task.id)}
                    label={done.tasks.has(task.id) ? "Solved" : "Not solved yet"}
                  />
                  <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug break-words">
                    {task.title}
                  </span>
                  <span
                    className={`shrink-0 text-[0.8125rem] font-medium capitalize ${DIFFICULTY_TONE[task.difficulty]}`}
                  >
                    {task.difficulty}
                  </span>
                </StepLink>
              </li>
            ))}
          </ul>
          {!all && problems.length > shown.length && (
            <button
              type="button"
              className={`${quietButton} justify-self-start`}
              onClick={() => setAll(true)}
            >
              Show all {problems.length}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
