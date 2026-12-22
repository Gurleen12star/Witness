import type { CourseOutline } from "@witness/content";
import { CUSTOM_LIMITS, type CustomRoadmap, type CustomStep } from "@witness/shared";
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { JourneyMap } from "./JourneyMap";
import { hrefFor, inWorkspace, lessonHref, taskHref, type Route } from "./model";
import { Bar, DoneMark, Panel, Pill, TabHeading } from "./parts";

import { BUILD_MANUAL, BUILD_SYLLABUS, EDIT_MINE, MINE } from "./own-routes";

type Navigate = (route: Route) => void;
const to = (onNavigate: Navigate, roadmap: string | null) =>
  onNavigate({ tab: "roadmaps", course: null, practiceCourse: null, roadmap });

type ModuleInfo = {
  id: string;
  title: string;
  course: CourseOutline;
  ready: boolean;
  lessonIds: string[];
  taskIds: string[];
};

/** Every module of the catalog by id, with its course. */
function useModules(data: DashboardData) {
  return useMemo(() => {
    const map = new Map<string, ModuleInfo>();
    for (const course of data.catalog.courses)
      for (const level of course.levels)
        for (const module of level.modules)
          map.set(module.id, {
            id: module.id,
            title: module.title,
            course,
            ready: module.ready,
            lessonIds: module.lessonIds,
            taskIds: module.taskIds,
          });
    return map;
  }, [data.catalog.courses]);
}

function moduleShare(module: ModuleInfo, progress: DashboardData["workspace"]["progress"]) {
  const total = module.lessonIds.length + module.taskIds.length;
  if (total === 0) return 0;
  const done =
    module.lessonIds.filter((id) => progress.lessons.includes(id)).length +
    module.taskIds.filter((id) => progress.tasks[id]?.solved).length;
  return done / total;
}

function stepShare(step: CustomStep, modules: Map<string, ModuleInfo>, data: DashboardData) {
  const found = step.moduleIds.flatMap((id) => modules.get(id) ?? []);
  if (found.length === 0) return 0;
  return found.reduce((sum, m) => sum + moduleShare(m, data.workspace.progress), 0) / found.length;
}

function BackLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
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
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Card on the index */

/** On the Roadmaps tab: make your own roadmap, or open the one you made. */
export function MyRoadmapCard({ data, onNavigate }: { data: DashboardData; onNavigate: Navigate }) {
  const modules = useModules(data);
  const mine = data.myRoadmap;
  if (mine) {
    const share =
      mine.steps.reduce((sum, step) => sum + stepShare(step, modules, data), 0) /
      Math.max(1, mine.steps.length);
    const summary = mine.summary;
    return (
      <section aria-labelledby="mine-title" className="dash-rise">
        <button
          type="button"
          onClick={() => to(onNavigate, MINE)}
          className="fx-card group relative grid w-full gap-5 overflow-hidden rounded-2xl border border-signal/40 bg-canvas p-6 text-left sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
        >
          <span aria-hidden="true" className="mine-sheen pointer-events-none absolute inset-0" />
          <span className="relative min-w-0">
            <span className="inline-flex flex-wrap items-center gap-2 text-[0.8125rem] font-medium">
              <span className="text-signal">
                Your own roadmap ·{" "}
                {mine.source === "syllabus" ? "from your syllabus" : "made by you"}
              </span>
              {summary && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[0.6875rem] font-semibold text-canvas">
                  <span aria-hidden="true">✦</span> Customised by Witty
                </span>
              )}
            </span>
            <span
              id="mine-title"
              className="mt-1 block text-[1.375rem] font-semibold tracking-[-0.015em] break-words"
            >
              {mine.title}
            </span>
            {summary && (
              <span className="mt-1.5 block max-w-[64ch] text-[0.875rem] text-pretty text-muted">
                {summary.text}
              </span>
            )}
            <span className="mt-3 flex h-2.5 max-w-md gap-[3px]" aria-hidden="true">
              {mine.steps.map((step, index) => {
                const done = stepShare(step, modules, data) >= 1 && step.moduleIds.length > 0;
                return (
                  <span
                    key={index}
                    className={`mine-seg h-full min-w-1 flex-1 rounded-full ${
                      done
                        ? "bg-success"
                        : step.plan?.focus
                          ? "bg-signal"
                          : step.plan?.done
                            ? "bg-success/40"
                            : "bg-line-strong"
                    }`}
                    style={{ "--mine-i": index, flexGrow: step.plan?.hours ?? 1 } as CSSProperties}
                  />
                );
              })}
            </span>
            <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-muted">
              <span>
                {mine.steps.length} {mine.steps.length === 1 ? "step" : "steps"}
              </span>
              {summary && <span>{summary.weeks} weeks</span>}
              {summary?.weeksLeft != null && <span>Exam in {summary.weeksLeft} weeks</span>}
              <span>{Math.round(share * 100)}% done</span>
            </span>
          </span>
          <span className="relative inline-flex h-11 items-center justify-center rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas transition-transform group-hover:translate-x-1">
            Open my roadmap
          </span>
        </button>
      </section>
    );
  }
  return (
    <section
      aria-labelledby="own-title"
      className="dash-rise fx-aurora relative overflow-hidden rounded-2xl border border-line bg-canvas p-6 sm:p-8"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-signal-soft px-3 py-1 text-[0.75rem] font-semibold text-ink">
            <span aria-hidden="true" className="fx-pulse size-2 rounded-full bg-signal" />
            Planned by Witty
          </span>
          <h2 id="own-title" className="mt-3 text-[1.5rem] font-semibold tracking-[-0.015em]">
            Create your roadmap
          </h2>
          <p className="mt-2 max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
            Follow your college exactly. Paste your syllabus, upload it or add a screenshot. Witty
            asks about your exam and your time, then plans every unit with the lessons, tasks and
            tests that teach it.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Ways to add your syllabus">
            {["Paste text", "PDF or text file", "Screenshot"].map((way, index) => (
              <li
                key={way}
                className="plan-chip rounded-full border border-line-strong bg-canvas px-3 py-1 text-[0.8125rem] font-medium"
                style={{ "--plan-i": index } as CSSProperties}
              >
                {way}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:w-72 lg:grid-cols-1">
          <OptionButton
            title="Create your roadmap"
            lead="From your syllabus, customised by Witty."
            onClick={() => to(onNavigate, BUILD_SYLLABUS)}
            strong
          />
          <OptionButton
            title="Pick topics myself"
            lead="Build it step by step from any course."
            onClick={() => to(onNavigate, BUILD_MANUAL)}
          />
        </div>
      </div>
    </section>
  );
}

function OptionButton({
  title,
  lead,
  onClick,
  strong = false,
}: {
  title: string;
  lead: string;
  onClick: () => void;
  strong?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group min-w-0 rounded-xl border p-4 text-left transition-colors ${
        strong
          ? "border-signal/50 bg-signal-soft/60 hover:border-signal"
          : "border-line hover:border-line-strong"
      }`}
    >
      <span className="flex items-center justify-between gap-3 font-semibold">
        {title}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
        </svg>
      </span>
      <span className="mt-1 block text-[0.875rem] text-muted">{lead}</span>
    </button>
  );
}

/* --------------------------------------------------------------------- The roadmap itself */

export function MyRoadmapPage({
  data,
  onNavigate,
  onEnrol,
  onDelete,
}: {
  data: DashboardData;
  onNavigate: Navigate;
  onEnrol: (courseIds: string[]) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  useHeadingFocus();
  const modules = useModules(data);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const mine = data.myRoadmap;
  if (!mine) {
    return (
      <div className="space-y-6">
        <BackLink onClick={() => to(onNavigate, null)}>All roadmaps</BackLink>
        <MyRoadmapCard data={data} onNavigate={onNavigate} />
      </div>
    );
  }
  const shares = mine.steps.map((step) => stepShare(step, modules, data));
  const shareAt = (index: number) => shares[index] ?? 0;
  const current = shares.findIndex((share) => share < 1);
  const levels = mine.steps.map((step, index) => ({
    title: step.title,
    state: (shareAt(index) >= 1 && step.moduleIds.length > 0
      ? "done"
      : index === current
        ? "current"
        : "ahead") as "done" | "current" | "ahead",
  }));

  async function open(module: ModuleInfo) {
    const lesson = module.lessonIds.find((id) => !data.workspace.progress.lessons.includes(id));
    const task = module.taskIds.find((id) => !data.workspace.progress.tasks[id]?.solved);
    const href = lesson
      ? lessonHref(lesson)
      : task
        ? taskHref(task)
        : hrefFor({ kind: "lesson", id: module.lessonIds[0] ?? "" });
    setBusy(module.id);
    setError(null);
    try {
      if (!inWorkspace(data.catalog, module.course.id)) await onEnrol([module.course.id]);
      window.location.assign(href);
    } catch {
      setError("That module couldn't be opened. Try again.");
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("delete");
    try {
      await onDelete();
      to(onNavigate, null);
    } catch {
      setError("Your roadmap couldn't be deleted. Try again.");
      setBusy(null);
    }
  }

  const total = shares.reduce((sum, share) => sum + share, 0) / Math.max(1, shares.length);
  const missing = mine.steps.flatMap((step) => step.missing);

  return (
    <div className="space-y-8">
      <BackLink onClick={() => to(onNavigate, null)}>All roadmaps</BackLink>
      <TabHeading
        title={mine.title}
        lead={
          mine.source === "syllabus"
            ? "Your college syllabus, unit by unit, with the Witness modules that teach each one. Topics Witness doesn't teach yet are listed so nothing is missed."
            : "The roadmap you built, step by step."
        }
      >
        <div className="flex flex-wrap gap-2">
          {mine.source === "syllabus" && (
            <button
              type="button"
              onClick={() => to(onNavigate, BUILD_SYLLABUS)}
              className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas hover:bg-ink/85"
            >
              {mine.summary ? "Customise again" : "Customise with Witty"}
            </button>
          )}
          <button
            type="button"
            onClick={() => to(onNavigate, EDIT_MINE)}
            className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[0.875rem] font-semibold hover:bg-surface"
          >
            Edit
          </button>
          {confirming ? (
            <span className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => void remove()}
                disabled={busy === "delete"}
                className="inline-flex h-10 items-center rounded-lg bg-[#b91c1c] px-4 text-[0.875rem] font-semibold text-white disabled:opacity-60"
              >
                {busy === "delete" ? "Deleting…" : "Delete roadmap"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-10 px-2 text-[0.875rem] text-muted hover:text-ink"
              >
                Keep it
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex h-10 items-center rounded-lg px-3 text-[0.875rem] font-medium text-muted hover:text-ink"
            >
              Delete
            </button>
          )}
        </div>
      </TabHeading>

      {mine.summary && (
        <Panel className="mine-summary relative overflow-hidden p-5 sm:p-6" label="Witty's plan">
          <div className="flex flex-wrap items-start gap-4">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-signal text-[1.125rem] text-on-signal"
            >
              ✦
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[1.0625rem] font-semibold">Witty's plan for you</h2>
              <p className="mt-1 max-w-[70ch] text-[0.9375rem] text-pretty">{mine.summary.text}</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              ["Study time", `${mine.summary.totalHours} hours`],
              ["Weeks", `${mine.summary.weeks}`],
              ["A week", `${mine.prefs?.hoursPerWeek ?? "–"} hours`],
              [
                "Exam",
                mine.summary.weeksLeft === null
                  ? "No fixed date"
                  : `In ${mine.summary.weeksLeft} ${mine.summary.weeksLeft === 1 ? "week" : "weeks"}`,
              ],
            ].map(([term, value], index) => (
              <div
                key={term}
                className="plan-stat min-w-0 rounded-xl border border-line bg-canvas p-3"
                style={{ "--plan-i": index } as CSSProperties}
              >
                <dt className="text-[0.75rem] text-muted">{term}</dt>
                <dd className="mt-0.5 font-semibold break-words">{value}</dd>
              </div>
            ))}
          </dl>
          {mine.summary.hoursNeeded !== null && (
            <p className="mt-3 rounded-lg bg-signal-soft px-3 py-2 text-[0.875rem]" role="note">
              To finish before your exam, give it {mine.summary.hoursNeeded} hours a week.
            </p>
          )}
        </Panel>
      )}

      <Panel className="p-5 sm:p-6" label="Progress on your roadmap">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-semibold">{Math.round(total * 100)}% of your roadmap done</p>
          <p className="text-[0.8125rem] text-muted">
            {mine.steps.length} steps · {missing.length} topics to study elsewhere
          </p>
        </div>
        <div className="mt-3">
          <Bar share={total} label="Your roadmap: progress" />
        </div>
      </Panel>

      {error && (
        <p role="alert" className="text-[0.875rem] text-[#b91c1c] dark:text-[#f87171]">
          {error}
        </p>
      )}

      {mine.steps.length > 1 && (
        <section aria-labelledby="mine-journey">
          <h2 id="mine-journey" className="sr-only">
            Your journey
          </h2>
          <JourneyMap
            levels={levels}
            onPick={(index) =>
              document.getElementById(`step-${index + 1}`)?.scrollIntoView({ block: "start" })
            }
          />
        </section>
      )}

      <ol className="space-y-5">
        {mine.steps.map((step, index) => (
          <li key={`${step.title}-${index}`} id={`step-${index + 1}`} className="scroll-mt-24">
            <Panel delay={Math.min(index, 6)} className="p-5 sm:p-6" as="article">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] font-medium">
                    <span className="text-signal">Step {index + 1}</span>
                    {step.plan && (
                      <span className="text-muted">
                        {step.plan.fromWeek === step.plan.toWeek
                          ? `Week ${step.plan.fromWeek}`
                          : `Weeks ${step.plan.fromWeek}–${step.plan.toWeek}`}
                        , {step.plan.hours} {step.plan.hours === 1 ? "hour" : "hours"}
                      </span>
                    )}
                    {step.plan?.focus && (
                      <span className="rounded-full bg-signal-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-ink ring-1 ring-signal">
                        Hard for you: extra time
                      </span>
                    )}
                    {step.plan?.done && (
                      <span className="rounded-full bg-success-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-ink ring-1 ring-success">
                        Done in class: revise
                      </span>
                    )}
                  </p>
                  <h3 className="mt-0.5 text-[1.125rem] font-semibold break-words">{step.title}</h3>
                </div>
                <Pill tone={shareAt(index) >= 1 && step.moduleIds.length ? "success" : "muted"}>
                  {Math.round(shareAt(index) * 100)}%
                </Pill>
              </div>
              {step.plan && (
                <p className="mt-3 flex gap-2 rounded-lg bg-surface px-3 py-2.5 text-[0.875rem]">
                  <span aria-hidden="true" className="text-signal">
                    ✦
                  </span>
                  <span className="min-w-0">
                    <span className="sr-only">Witty's tip: </span>
                    {step.plan.tip}
                  </span>
                </p>
              )}
              {step.moduleIds.length > 0 && (
                <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
                  {step.moduleIds.map((id) => {
                    const module = modules.get(id);
                    if (!module) return null;
                    const share = moduleShare(module, data.workspace.progress);
                    return (
                      <li key={id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                        <DoneMark done={share >= 1} label={share >= 1 ? "Done" : "Not done yet"} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium break-words">{module.title}</span>
                          <span className="block text-[0.8125rem] text-muted">
                            {module.course.title} · {module.lessonIds.length} lessons ·{" "}
                            {module.taskIds.length} tasks
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={!module.ready || busy === id}
                          onClick={() => void open(module)}
                          className="inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[0.8125rem] font-semibold text-canvas disabled:opacity-50"
                        >
                          {busy === id ? "Opening…" : share > 0 ? "Continue" : "Start"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {step.missing.length > 0 && (
                <div className="mt-4">
                  <p className="text-[0.8125rem] font-medium text-muted">
                    Not on Witness yet: study these from your college notes
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {step.missing.map((topic) => (
                      <li
                        key={topic}
                        className="max-w-full rounded-full border border-dashed border-line-strong px-2.5 py-0.5 text-[0.8125rem] break-words"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------------ The builder */

type Draft = { title: string; steps: CustomStep[]; source: CustomRoadmap["source"] };

export function RoadmapBuilder({
  data,
  mode,
  onNavigate,
  onSave,
}: {
  data: DashboardData;
  mode: "manual" | "edit";
  onNavigate: Navigate;
  onSave: (roadmap: CustomRoadmap) => Promise<void>;
}) {
  useHeadingFocus();
  const modules = useModules(data);
  const ids = useId();
  const existing = mode === "edit" ? data.myRoadmap : null;
  const [draft, setDraft] = useState<Draft | null>(
    existing
      ? { title: existing.title, steps: existing.steps, source: existing.source }
      : { title: "My roadmap", steps: [], source: "manual" },
  );
  const [status, setStatus] = useState<"idle" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);

  const usable = draft?.steps.filter((step) => step.moduleIds.length || step.missing.length) ?? [];

  async function save() {
    if (!draft) return;
    if (usable.length === 0) {
      setError("Add at least one step with a module.");
      return;
    }
    setStatus("saving");
    setError(null);
    try {
      await onSave({
        version: 1,
        source: draft.source,
        title: draft.title.trim() || "My roadmap",
        // Hand edits change what each week holds, so Witty's weekly plan no longer fits.
        steps: usable.map((step) => ({
          title: step.title,
          moduleIds: step.moduleIds,
          covered: step.covered,
          missing: step.missing,
        })),
      });
      to(onNavigate, MINE);
    } catch (problem) {
      setError(
        problem instanceof Error && problem.message
          ? problem.message
          : "Your roadmap couldn't be saved. Try again.",
      );
      setStatus("idle");
    }
  }

  const update = (index: number, step: CustomStep) =>
    setDraft((current) =>
      current
        ? { ...current, steps: current.steps.map((entry, at) => (at === index ? step : entry)) }
        : current,
    );
  const move = (index: number, by: number) =>
    setDraft((current) => {
      if (!current) return current;
      const steps = [...current.steps];
      const [step] = steps.splice(index, 1);
      if (!step) return current;
      steps.splice(Math.max(0, Math.min(steps.length, index + by)), 0, step);
      return { ...current, steps };
    });
  const removeStep = (index: number) =>
    setDraft((current) =>
      current ? { ...current, steps: current.steps.filter((_, at) => at !== index) } : current,
    );

  const heading = mode === "edit" ? "Edit your roadmap" : "Build your roadmap";

  return (
    <div className="space-y-8">
      <BackLink onClick={() => to(onNavigate, existing ? MINE : null)}>
        {existing ? "Back to my roadmap" : "All roadmaps"}
      </BackLink>
      <TabHeading
        title={heading}
        lead={
          existing?.summary
            ? "Name each step and add or remove modules. Saving your changes replaces Witty's weekly plan; customise again any time."
            : "Name each step, then add the modules for it from any course. Reorder steps as you like."
        }
      />

      {draft && (
        <>
          <Panel className="p-5 sm:p-6" as="div">
            <label htmlFor={`${ids}-name`} className="block text-[0.875rem] font-semibold">
              Roadmap name
            </label>
            <input
              id={`${ids}-name`}
              value={draft.title}
              maxLength={CUSTOM_LIMITS.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              className="mt-1.5 h-11 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem]"
            />
          </Panel>

          <ol className="space-y-4">
            {draft.steps.map((step, index) => (
              <li key={index}>
                <StepEditor
                  step={step}
                  index={index}
                  last={index === draft.steps.length - 1}
                  modules={modules}
                  courses={data.catalog.courses}
                  onChange={(next) => update(index, next)}
                  onMove={(by) => move(index, by)}
                  onRemove={() => removeStep(index)}
                />
              </li>
            ))}
          </ol>

          <AddStep
            disabled={draft.steps.length >= CUSTOM_LIMITS.steps}
            onAdd={(name) =>
              setDraft({
                ...draft,
                steps: [...draft.steps, { title: name, moduleIds: [], covered: [], missing: [] }],
              })
            }
          />

          {error && (
            <p role="alert" className="text-[0.875rem] text-[#b91c1c] dark:text-[#f87171]">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void save()}
              disabled={status === "saving"}
              className="inline-flex h-11 items-center rounded-xl bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal disabled:opacity-60"
            >
              {status === "saving" ? "Saving…" : "Save my roadmap"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function AddStep({ onAdd, disabled }: { onAdd: (name: string) => void; disabled: boolean }) {
  const id = useId();
  const [name, setName] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const clean = name.trim();
        if (!clean) return;
        onAdd(clean.slice(0, CUSTOM_LIMITS.text));
        setName("");
      }}
      className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-line-strong p-4"
    >
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[0.875rem] font-semibold">
          New step
        </label>
        <input
          id={id}
          value={name}
          maxLength={CUSTOM_LIMITS.text}
          onChange={(event) => setName(event.target.value)}
          placeholder="For example: Unit 3, or Week 5"
          className="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem]"
        />
      </div>
      <button
        type="submit"
        disabled={disabled || !name.trim()}
        className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas disabled:opacity-50"
      >
        Add step
      </button>
    </form>
  );
}

function StepEditor({
  step,
  index,
  last,
  modules,
  courses,
  onChange,
  onMove,
  onRemove,
}: {
  step: CustomStep;
  index: number;
  last: boolean;
  modules: Map<string, ModuleInfo>;
  courses: CourseOutline[];
  onChange: (step: CustomStep) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const ids = useId();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const course = courses.find((entry) => entry.id === courseId);
  const choices = (course?.levels.flatMap((level) => level.modules) ?? []).filter(
    (module) => module.ready && !step.moduleIds.includes(module.id),
  );
  const [moduleId, setModuleId] = useState("");
  const picked = choices.find((module) => module.id === moduleId) ?? choices[0];
  const small =
    "inline-flex size-9 items-center justify-center rounded-lg border border-line text-muted hover:text-ink disabled:opacity-40";

  return (
    <Panel className="p-4 sm:p-5" as="article" label={`Step ${index + 1}: ${step.title}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[0.8125rem] font-medium text-signal">Step {index + 1}</span>
        <label htmlFor={`${ids}-title`} className="sr-only">
          Step name
        </label>
        <input
          id={`${ids}-title`}
          value={step.title}
          maxLength={CUSTOM_LIMITS.text}
          onChange={(event) => onChange({ ...step, title: event.target.value })}
          className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-2.5 font-semibold"
        />
        <button type="button" className={small} disabled={index === 0} onClick={() => onMove(-1)}>
          <span className="sr-only">Move step up</span>
          <span aria-hidden="true">↑</span>
        </button>
        <button type="button" className={small} disabled={last} onClick={() => onMove(1)}>
          <span className="sr-only">Move step down</span>
          <span aria-hidden="true">↓</span>
        </button>
        <button type="button" className={small} onClick={onRemove}>
          <span className="sr-only">Remove step</span>
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      {step.moduleIds.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {step.moduleIds.map((id) => {
            const module = modules.get(id);
            return (
              <li
                key={id}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line-strong py-1 pr-1 pl-3 text-[0.8125rem]"
              >
                <span className="min-w-0 break-words">
                  {module ? `${module.course.title}: ${module.title}` : id}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...step, moduleIds: step.moduleIds.filter((entry) => entry !== id) })
                  }
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
                >
                  <span className="sr-only">Remove {module?.title ?? id}</span>
                  <span aria-hidden="true">✕</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-[0.875rem] text-muted">No modules yet. Add one below.</p>
      )}

      {step.missing.length > 0 && (
        <p className="mt-3 text-[0.8125rem] text-muted">
          <span className="font-medium">To study elsewhere:</span> {step.missing.join(", ")}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1 basis-40">
          <label htmlFor={`${ids}-course`} className="block text-[0.8125rem] font-medium">
            Course
          </label>
          <select
            id={`${ids}-course`}
            value={courseId}
            onChange={(event) => {
              setCourseId(event.target.value);
              setModuleId("");
            }}
            className="mt-1 h-10 w-full rounded-lg border border-line-strong bg-canvas px-2"
          >
            {courses.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0 flex-[2] basis-52">
          <label htmlFor={`${ids}-module`} className="block text-[0.8125rem] font-medium">
            Module
          </label>
          <select
            id={`${ids}-module`}
            value={picked?.id ?? ""}
            onChange={(event) => setModuleId(event.target.value)}
            disabled={choices.length === 0}
            className="mt-1 h-10 w-full rounded-lg border border-line-strong bg-canvas px-2"
          >
            {choices.length === 0 && <option value="">Every module is added</option>}
            {choices.map((module) => (
              <option key={module.id} value={module.id}>
                {module.number}. {module.title}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={!picked || step.moduleIds.length >= CUSTOM_LIMITS.modulesPerStep}
          onClick={() => {
            if (!picked) return;
            onChange({ ...step, moduleIds: [...step.moduleIds, picked.id] });
            setModuleId("");
          }}
          className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas disabled:opacity-50"
        >
          Add module
        </button>
      </div>
    </Panel>
  );
}
