import { AI_COURSES, COMPANY_SHEETS } from "@witness/content";
import {
  AI_COMPUTE,
  AI_COURSES_INFO,
  AI_DEADLINES,
  AI_FRAMEWORKS,
  AI_LEVELS,
  AI_GOALS,
  AI_HOURS,
  AI_KNOWS,
  AI_ROLES,
  AI_STARTS,
  AI_STYLES,
  MAX_AI_COMPANIES,
  MAX_AI_GOALS,
  TRACKS,
  buildAiPlan,
  isAiCourseId,
  readAiAnswers,
  type AiAnswers,
  type AiFramework,
  type AiLevel,
  type AiCourseId,
  type AiDraft,
  type AiTrackId,
} from "@witness/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { Words } from "@/features/dashboard/parts";
import { OptionCards } from "@/features/onboarding/OptionCards";
import { AiDesk } from "./AiDesk";
import { PlanCourses } from "./PlanView";
import { primaryButton, quietButton } from "./styles";

type Option = { id: string; label: string; description: string };

const STEPS = [
  "Track",
  "Goal",
  "Role",
  "Background",
  "Start",
  "Time",
  "Style",
  "Your roadmap",
] as const;

/**
 * The questionnaire for the data and AI tracks: one question a screen, saved as the student goes
 * so they can finish on another device. The last screen shows the plan their answers make.
 */
export function Onboarding({
  initial,
  presetTrack,
  onSave,
  onDone,
  onCancel,
}: {
  initial: AiDraft;
  presetTrack?: AiTrackId | undefined;
  onSave: (draft: AiDraft) => Promise<unknown>;
  onDone: (draft: AiDraft) => Promise<void>;
  onCancel?: (() => void) | undefined;
}) {
  const [draft, setDraft] = useState<AiDraft>(() => ({
    goals: [],
    companies: [],
    knows: [],
    ...initial,
    ...(presetTrack ? { track: presetTrack } : {}),
  }));
  // A track picked on the start page skips the track question.
  const [step, setStep] = useState(presetTrack ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // Save as they go, a moment after the last change.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = window.setTimeout(() => void onSave(draft).catch(() => undefined), 600);
    return () => window.clearTimeout(timer);
  }, [draft, onSave]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const set = (change: AiDraft) => setDraft((current) => ({ ...current, ...change }));
  const toggle = <K extends "goals" | "knows" | "companies" | "custom">(
    key: K,
    id: string,
    max: number,
  ) => {
    const list = (draft[key] ?? []) as string[];
    const next = list.includes(id)
      ? list.filter((x) => x !== id)
      : list.length >= max
        ? list
        : [...list, id];
    set({ [key]: next } as AiDraft);
  };

  const complete = useMemo(() => readAiAnswers(draft), [draft]);
  const plan = useMemo(() => (complete.ok ? buildAiPlan(complete.answers) : null), [complete]);
  const needsCompanies = draft.goals?.includes("company") ?? false;

  const canNext = [
    Boolean(draft.track),
    (draft.goals?.length ?? 0) > 0 && (!needsCompanies || (draft.companies?.length ?? 0) > 0),
    Boolean(draft.role),
    Boolean(draft.level),
    Boolean(draft.start) &&
      (draft.start !== "course" || Boolean(draft.startCourse)) &&
      (draft.start !== "custom" || (draft.custom?.length ?? 0) > 0),
    Boolean(draft.hours && draft.deadline),
    Boolean(draft.style && draft.compute && draft.framework),
    complete.ok,
  ][step];

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      await onDone(draft);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Your plan wasn't saved. Try again.");
      setBusy(false);
    }
  }

  const roles = [...AI_ROLES].sort(
    (a, b) => Number(b.track === draft.track) - Number(a.track === draft.track),
  );

  return (
    <div className="mx-auto grid w-full max-w-[76rem] min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start lg:gap-10">
      {/* On phones the desk sits above the question, smaller; beside it from large screens. */}
      <AiDesk draft={draft} step={step} className="mx-auto w-full max-w-sm lg:hidden" />
      <div className="grid min-w-0 gap-6">
        <div className="grid gap-3">
          <div className="flex min-w-0 items-center justify-between gap-3 text-[0.8125rem] text-muted">
            <span className="min-w-0 truncate">
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </span>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="shrink-0 font-medium hover:text-ink"
              >
                Keep my current plan
              </button>
            )}
          </div>
          <div className="flex gap-1" aria-hidden="true">
            {STEPS.map((name, i) => (
              <span
                key={name}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= step ? "bg-signal" : "bg-line"}`}
              />
            ))}
          </div>
        </div>

        <section key={step} className="ai-rise grid min-w-0 gap-5" aria-labelledby="ai-step-title">
          {step === 0 && (
            <>
              <Title
                ref={heading}
                text="Which track do you want?"
                lead="You can switch later; your progress stays."
              />
              <Options
                label="Track"
                options={(["data_science", "ai_ml"] as const).map((id) => ({
                  id,
                  label: TRACKS[id].label,
                  description: TRACKS[id].description,
                }))}
                selected={draft.track ? [draft.track] : []}
                onPick={(id) => set({ track: id as AiTrackId })}
                large
              />
            </>
          )}
          {step === 1 && (
            <>
              <Title
                ref={heading}
                text="What are you working towards?"
                lead={`Pick up to ${MAX_AI_GOALS}. Your roadmap and practice follow them.`}
              />
              <Options
                label="Goals"
                options={AI_GOALS}
                selected={draft.goals ?? []}
                onPick={(id) => toggle("goals", id, MAX_AI_GOALS)}
                multi
              />
              {
                <CompanyPicker
                  required={needsCompanies}
                  selected={draft.companies ?? []}
                  onToggle={(id) => toggle("companies", id, MAX_AI_COMPANIES)}
                />
              }
            </>
          )}
          {step === 2 && (
            <>
              <Title
                ref={heading}
                text="Which role are you aiming for?"
                lead="It decides which courses are in your plan and how deep each goes."
              />
              <Options
                label="Role"
                options={roles}
                selected={draft.role ? [draft.role] : []}
                onPick={(id) => set({ role: id as AiAnswers["role"] })}
              />
            </>
          )}
          {step === 3 && (
            <>
              <Title
                ref={heading}
                text="What do you already know?"
                lead="Tick only what you could use without looking up. Nothing ticked is fine."
              />
              <Options
                label="What you know"
                options={AI_KNOWS}
                selected={draft.knows ?? []}
                onPick={(id) => toggle("knows", id, AI_KNOWS.length)}
                multi
              />
              <p className="text-[0.875rem] font-medium">How would you rate yourself overall?</p>
              <Options
                label="Level"
                options={AI_LEVELS}
                selected={draft.level ? [draft.level] : []}
                onPick={(id) => set({ level: id as AiLevel })}
                compact
              />
            </>
          )}
          {step === 4 && (
            <>
              <Title
                ref={heading}
                text="Where do you want to start?"
                lead="Going straight to NLP or agents is allowed; we add short refreshers for what it needs."
              />
              <Options
                label="Start"
                options={AI_STARTS}
                selected={draft.start ? [draft.start] : []}
                onPick={(id) => set({ start: id as AiAnswers["start"] })}
              />
              {draft.start === "course" && (
                <CoursePicker
                  label="Start with"
                  selected={draft.startCourse ? [draft.startCourse] : []}
                  onToggle={(id) => set({ startCourse: id })}
                />
              )}
              {draft.start === "custom" && (
                <CoursePicker
                  label="Your courses"
                  multi
                  selected={draft.custom ?? []}
                  onToggle={(id) => toggle("custom", id, AI_COURSES.length)}
                />
              )}
            </>
          )}
          {step === 5 && (
            <>
              <Title
                ref={heading}
                text="How much time can you give it?"
                lead="Be honest; a plan you keep beats a plan you abandon."
              />
              <Options
                label="Hours a week"
                options={AI_HOURS}
                selected={draft.hours ? [draft.hours] : []}
                onPick={(id) => set({ hours: id as AiAnswers["hours"] })}
                compact
              />
              <p className="text-[0.875rem] font-medium">By when?</p>
              <Options
                label="Deadline"
                options={AI_DEADLINES}
                selected={draft.deadline ? [draft.deadline] : []}
                onPick={(id) => set({ deadline: id as AiAnswers["deadline"] })}
                compact
              />
            </>
          )}
          {step === 6 && (
            <>
              <Title
                ref={heading}
                text="How do you like to learn?"
                lead="Lessons lead with what suits you; everything is still there."
              />
              <Options
                label="Style"
                options={AI_STYLES}
                selected={draft.style ? [draft.style] : []}
                onPick={(id) => set({ style: id as AiAnswers["style"] })}
                compact
              />
              <p className="text-[0.875rem] font-medium">What can you run things on?</p>
              <Options
                label="Compute"
                options={AI_COMPUTE}
                selected={draft.compute ? [draft.compute] : []}
                onPick={(id) => set({ compute: id as AiAnswers["compute"] })}
                compact
              />
              <p className="text-[0.875rem] font-medium">Which deep learning framework?</p>
              <Options
                label="Framework"
                options={AI_FRAMEWORKS}
                selected={draft.framework ? [draft.framework] : []}
                onPick={(id) => set({ framework: id as AiFramework })}
                compact
              />
            </>
          )}
          {step === 7 && (
            <>
              <Title
                ref={heading}
                text={
                  plan
                    ? `${plan.courses.length} courses, about ${plan.weeks} weeks`
                    : "Almost there"
                }
                lead={
                  plan
                    ? plan.pace.status === "tight"
                      ? `Your deadline is tight: it needs about ${plan.pace.hoursNeeded} hours a week. You can still start; the plan marks what to skim.`
                      : `About ${plan.totalHours} hours at ${plan.hoursPerWeek} a week. Checks are short tests that let you skip what you know.`
                    : complete.ok
                      ? ""
                      : complete.message
                }
              />
              {plan && <PlanCourses plan={plan} />}
            </>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-signal/40 bg-signal-soft px-3 py-2 text-[0.875rem]"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <button
            type="button"
            className={quietButton}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              className={primaryButton}
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              className={primaryButton}
              onClick={() => void finish()}
              disabled={!canNext || busy}
            >
              {busy ? "Building your roadmap…" : "Build my roadmap"}
            </button>
          )}
        </div>
      </div>
      <div className="hidden lg:sticky lg:top-6 lg:block">
        <AiDesk draft={draft} step={step} />
      </div>
    </div>
  );
}

function Title({
  text,
  lead,
  ref,
}: {
  text: string;
  lead: string;
  ref: React.Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="min-w-0">
      <h1
        id="ai-step-title"
        ref={ref}
        tabIndex={-1}
        aria-label={text}
        className="text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] break-words outline-none sm:text-[1.875rem]"
      >
        <Words text={text} />
      </h1>
      <span aria-hidden="true" className="fx-underline mt-2" />
      {lead && <p className="mt-1.5 text-[0.9375rem] text-muted">{lead}</p>}
    </div>
  );
}

/** One question's answers as the start page's glowing cards: real radios and checkboxes. */
function Options({
  label,
  options,
  selected,
  onPick,
  multi = false,
  compact = false,
}: {
  label: string;
  options: readonly Option[];
  selected: readonly string[];
  onPick: (id: string) => void;
  multi?: boolean;
  large?: boolean;
  compact?: boolean;
}) {
  const name = `ai-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <OptionCards
      name={name}
      labelledBy="ai-step-title"
      options={options}
      value={multi ? selected : selected[0]}
      onPick={(id) => onPick(id)}
      multiple={multi}
      layout={compact ? "compact" : "grid"}
    />
  );
}

function CompanyPicker({
  selected,
  onToggle,
  required,
}: {
  selected: readonly string[];
  onToggle: (id: string) => void;
  required: boolean;
}) {
  const [query, setQuery] = useState("");
  const shown = COMPANY_SHEETS.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="grid min-w-0 gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <p className="text-[0.875rem] font-medium">
          {required ? "Which companies?" : "Any companies you're aiming for? Optional."} Up to{" "}
          {MAX_AI_COMPANIES}; your roadmap adds what they use.
        </p>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Search companies"
          aria-label="Search companies"
          className="h-9 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] sm:w-56"
        />
      </div>
      <div
        role="group"
        aria-label="Companies"
        className="flex max-h-56 min-w-0 flex-wrap gap-1.5 overflow-y-auto"
      >
        {shown.map((company) => {
          const on = selected.includes(company.id);
          return (
            <button
              key={company.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => onToggle(company.id)}
              disabled={!on && selected.length >= MAX_AI_COMPANIES}
              className={`h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors disabled:opacity-40 ${
                on
                  ? "border-ink bg-ink text-canvas"
                  : "border-line-strong bg-canvas hover:border-ink"
              }`}
            >
              {company.name}
            </button>
          );
        })}
        {!shown.length && (
          <p className="text-[0.8125rem] text-muted">No company by that name yet.</p>
        )}
      </div>
    </div>
  );
}

function CoursePicker({
  label,
  selected,
  onToggle,
  multi = false,
}: {
  label: string;
  selected: readonly string[];
  onToggle: (id: AiCourseId) => void;
  multi?: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-2 rounded-xl border border-line bg-surface p-4">
      <p className="text-[0.875rem] font-medium">{label}</p>
      <div
        role={multi ? "group" : "radiogroup"}
        aria-label={label}
        className="flex min-w-0 flex-wrap gap-1.5"
      >
        {AI_COURSES.filter((course) => isAiCourseId(course.id)).map((course) => {
          const id = course.id as AiCourseId;
          const on = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              onClick={() => onToggle(id)}
              className={`h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors ${
                on
                  ? "border-ink bg-ink text-canvas"
                  : "border-line-strong bg-canvas hover:border-ink"
              }`}
              title={AI_COURSES_INFO[id].blurb}
            >
              {course.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
