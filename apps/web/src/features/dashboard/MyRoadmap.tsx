import { analyseSyllabus, type CourseOutline, type SyllabusReading } from "@witness/content";
import {
  CUSTOM_LIMITS,
  MAX_SYLLABUS_LENGTH,
  type CustomRoadmap,
  type CustomStep,
} from "@witness/shared";
import { useId, useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import { DocumentError, readDocument } from "@/lib/read-document";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { JourneyMap } from "./JourneyMap";
import { hrefFor, inWorkspace, lessonHref, taskHref, type Route } from "./model";
import { Bar, DoneMark, Panel, Pill, TabHeading, Words } from "./parts";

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
    return (
      <section aria-labelledby="mine-title" className="dash-rise">
        <button
          type="button"
          onClick={() => to(onNavigate, MINE)}
          className="fx-card group grid w-full gap-4 rounded-2xl border border-signal/40 bg-canvas p-6 text-left sm:grid-cols-[1fr_auto] sm:items-center"
        >
          <span className="min-w-0">
            <span className="text-[0.8125rem] font-medium text-signal">
              Your own roadmap · {mine.source === "syllabus" ? "from your syllabus" : "made by you"}
            </span>
            <span
              id="mine-title"
              className="mt-1 block text-[1.375rem] font-semibold tracking-[-0.015em] break-words"
            >
              {mine.title}
            </span>
            <span className="mt-3 block max-w-md">
              <Bar share={share} label={`${mine.title}: progress`} />
            </span>
            <span className="mt-2 block text-[0.8125rem] text-muted">
              {mine.steps.length} {mine.steps.length === 1 ? "step" : "steps"} ·{" "}
              {Math.round(share * 100)}% done
            </span>
          </span>
          <span className="inline-flex h-11 items-center justify-center rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas transition-transform group-hover:translate-x-1">
            Open my roadmap
          </span>
        </button>
      </section>
    );
  }
  return (
    <section
      aria-labelledby="own-title"
      className="dash-rise fx-aurora rounded-2xl border border-line bg-canvas p-6 sm:p-8"
    >
      <h2 id="own-title" className="text-[1.375rem] font-semibold tracking-[-0.015em]">
        Create your own roadmap
      </h2>
      <p className="mt-2 max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
        Follow your college exactly. Add your course or lab syllabus and Witness finds the lessons,
        tasks and tests for every unit, in your college's order. Or pick the modules yourself.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <OptionButton
          title="From my syllabus"
          lead="Upload a PDF or paste the text. Witness reads it on your device."
          onClick={() => to(onNavigate, BUILD_SYLLABUS)}
          strong
        />
        <OptionButton
          title="Pick topics myself"
          lead="Build it step by step from any course's modules."
          onClick={() => to(onNavigate, BUILD_MANUAL)}
        />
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
                  <p className="text-[0.8125rem] font-medium text-signal">Step {index + 1}</p>
                  <h3 className="mt-0.5 text-[1.125rem] font-semibold break-words">{step.title}</h3>
                </div>
                <Pill tone={shareAt(index) >= 1 && step.moduleIds.length ? "success" : "muted"}>
                  {Math.round(shareAt(index) * 100)}%
                </Pill>
              </div>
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
  mode: "syllabus" | "manual" | "edit";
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
      : mode === "manual"
        ? { title: "My roadmap", steps: [], source: "manual" }
        : null,
  );
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [reading, setReading] = useState<SyllabusReading | null>(null);
  const [status, setStatus] = useState<"idle" | "reading" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setStatus("reading");
    setError(null);
    try {
      const content = await readDocument(file);
      setText(content);
      if (!title) setTitle(file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, CUSTOM_LIMITS.title));
    } catch (problem) {
      setError(problem instanceof DocumentError ? problem.message : "That file couldn't be read.");
    } finally {
      setStatus("idle");
    }
  }

  function analyse() {
    setError(null);
    if (text.trim().length < 10) {
      setError("Add your syllabus first: upload a file or paste its text.");
      return;
    }
    const result = analyseSyllabus(text, data.workspace.stack, title || undefined);
    if (result.roadmap.steps.length === 0) {
      setError("No topics were found in that text. Paste the units and topics of your syllabus.");
      return;
    }
    setReading(result);
    setDraft({ title: result.roadmap.title, steps: result.roadmap.steps, source: "syllabus" });
  }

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
        steps: usable,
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

  const heading =
    mode === "syllabus"
      ? "Roadmap from your syllabus"
      : mode === "edit"
        ? "Edit your roadmap"
        : "Build your roadmap";

  return (
    <div className="space-y-8">
      <BackLink onClick={() => to(onNavigate, existing ? MINE : null)}>
        {existing ? "Back to my roadmap" : "All roadmaps"}
      </BackLink>
      <TabHeading
        title={heading}
        lead={
          mode === "syllabus"
            ? "Upload your course or lab syllabus (PDF or text), or paste it. Witness reads it on your device, finds the units and matches every topic to the module that teaches it."
            : "Name each step, then add the modules for it from any course. Reorder steps as you like."
        }
      />

      {mode === "syllabus" && !draft && (
        <Panel className="space-y-5 p-5 sm:p-6" label="Your syllabus">
          <div>
            <label htmlFor={`${ids}-title`} className="block text-[0.875rem] font-semibold">
              Roadmap name
            </label>
            <input
              id={`${ids}-title`}
              value={title}
              maxLength={CUSTOM_LIMITS.title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="For example: Full Stack Lab, semester 5"
              className="mt-1.5 h-11 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem]"
            />
          </div>
          <div>
            <span className="block text-[0.875rem] font-semibold">Syllabus file</span>
            <label className="mt-1.5 flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-dashed border-line-strong p-4 hover:border-signal focus-within:outline-2 focus-within:outline-signal">
              <input
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                onChange={(event) => void onFile(event)}
                className="sr-only"
              />
              <span className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas">
                {status === "reading" ? "Reading…" : "Choose a file"}
              </span>
              <span className="text-[0.875rem] text-muted">PDF or text, up to 8 MB</span>
            </label>
          </div>
          <div>
            <label htmlFor={`${ids}-text`} className="block text-[0.875rem] font-semibold">
              Or paste the syllabus
            </label>
            <textarea
              id={`${ids}-text`}
              value={text}
              maxLength={MAX_SYLLABUS_LENGTH}
              onChange={(event) => setText(event.target.value)}
              rows={10}
              placeholder={
                "Unit 1: HTML5, semantic tags, forms; CSS box model, flexbox\nUnit 2: JavaScript loops, functions, DOM, events\nExperiment 3: REST API with Express and MongoDB"
              }
              className="mt-1.5 w-full rounded-lg border border-line-strong bg-canvas p-3 font-mono text-[0.8125rem] leading-relaxed"
            />
            <p className="mt-1 text-[0.8125rem] text-muted">
              {text.length.toLocaleString("en-IN")} of {MAX_SYLLABUS_LENGTH.toLocaleString("en-IN")}{" "}
              characters
            </p>
          </div>
          {error && (
            <p role="alert" className="text-[0.875rem] text-[#b91c1c] dark:text-[#f87171]">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={analyse}
            disabled={status !== "idle"}
            className="inline-flex h-11 items-center rounded-xl bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal disabled:opacity-60"
          >
            Read my syllabus
          </button>
        </Panel>
      )}

      {draft && (
        <>
          {reading && (
            <Panel className="p-5 sm:p-6" label="What Witness found">
              <p className="text-[1.0625rem] font-semibold">
                <Words
                  text={`${reading.matched} of ${reading.topics} topics matched in ${draft.steps.length} units`}
                />
              </p>
              <p className="mt-1 text-[0.875rem] text-muted">
                Check each step below: remove a module that doesn't fit or add one that's missing.
                Unmatched topics stay on your roadmap so you know to study them elsewhere.
              </p>
              <div className="mt-3">
                <Bar
                  share={reading.topics ? reading.matched / reading.topics : 0}
                  label="Topics Witness teaches"
                  tone="success"
                />
              </div>
            </Panel>
          )}

          <Panel className="p-5 sm:p-6" label="Roadmap name">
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
            {mode === "syllabus" && (
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setReading(null);
                }}
                className="h-11 px-3 text-[0.875rem] font-medium text-muted hover:text-ink"
              >
                Change the syllabus
              </button>
            )}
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
