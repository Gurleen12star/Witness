import {
  LEARNING_TRACKS,
  type DeskTrackId,
  BACKENDS,
  buildPlan,
  DATABASES,
  FRONTENDS,
  MAX_GOALS,
  readAnswers,
  type DailyTarget,
  type OnboardingAnswers,
  type OnboardingDraft,
  type Plan,
} from "@witness/shared";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { PageShell } from "@/components/layout/PageShell";
import { Container } from "@/components/ui/Container";
import { pageHref } from "@/config/site";
import { deskHref } from "@/features/desk/desk-home";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { readDemoStudent, rememberDemoStack } from "@/features/auth/demo";
import { Spinner } from "@/features/auth/ui";
import { prefersReducedMotion } from "@/lib/motion";
import { completeAnswers, loadOnboarding, saveAnswers } from "./api";
import { OptionCards, type PickedBy } from "./OptionCards";
import { readDemoPlan, rememberDemoPlan } from "./demo-plan";
import { DeskCard } from "./DeskCard";
import { PlanSoFar } from "./PlanSoFar";
import { reactionFor } from "./reactions";
import { PlanView, SettingUp } from "./Setup";
import { LINE_MS, setupLines } from "./setup-plan";
import { isAnswered, resumeAt, STEP_IDS, STEPS, type StepId } from "./steps";

/** Where the page is: what the student sees. */
type Phase =
  | { name: "loading" }
  | { name: "failed" }
  | { name: "signed-out" }
  | { name: "unavailable" }
  | { name: "asking" }
  | { name: "setting-up" }
  | { name: "planned"; plan: Plan };

/** A picked answer waits this long, so the card's choice is seen, before moving on. */
const ADVANCE_MS = 420;
/** Saving waits for a pause in answering. */
const SAVE_MS = 500;

const home = pageHref("home", { from: "start" });
/** Where a finished plan goes: the dashboard, which shows it, and from there the editor. */
const dashboard = pageHref("dashboard", { from: "start" });
const logIn = pageHref("auth", { from: "start", query: "?mode=login" });

/** The answers a link has given already: changing to full stack from another track names it. */
const chosenTrack = (): OnboardingDraft =>
  new URLSearchParams(window.location.search).get("track") === "full_stack"
    ? { intent: "learn", track: "full_stack" }
    : {};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The questionnaire after sign-up: one question per screen, a plan that fills in beside it, and
 * an environment set up from the answers. Answers save as the student goes, so they can leave
 * and pick up on any device. Without an accounts API (the preview), it runs on this page only.
 */
export function StartPage({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  const preview = !config.authEndpoint;
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [answers, setAnswers] = useState<OnboardingDraft>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [firstName, setFirstName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState<"idle" | "saved" | "offline">("idle");
  const [replanning, setReplanning] = useState(false);
  // Counts answers given on this page, so the student at the desk hops at each one.
  const [hop, setHop] = useState(0);
  const [attempt, setAttempt] = useState(0);
  /** Data science or AI/ML picked on the track question: those continue on the AI page. */
  const [deskPick, setDeskPick] = useState<string | null>(null);
  const dirty = useRef(false);
  // Once a plan exists, changes are kept on this page until the student finishes again: the
  // server keeps the working plan rather than a half-changed draft.
  const finished = useRef(false);
  // The newest answers, for the delayed move to the next question.
  const latest = useRef<OnboardingDraft>({});
  const advance = useRef<ReturnType<typeof setTimeout>>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusOnStep = useRef(false);

  const stepId: StepId = STEP_IDS[stepIndex] ?? "intent";
  const step = STEPS[stepId];

  // Load who's signed in and where their questionnaire stands.
  useEffect(() => {
    if (preview) {
      // A demo sign-in (see demo.ts) says who the pretend student is; it acts as the API would.
      const timer = setTimeout(() => {
        const student = readDemoStudent();
        if (student) setFirstName(student.name.split(/\s+/)[0] ?? "");
        const available = !student || student.role === "college_student";
        const finishedPlan = readDemoPlan();
        if (available && finishedPlan) {
          finished.current = true;
          setAnswers(finishedPlan.answers);
          return setPhase({ name: "planned", plan: finishedPlan.plan });
        }
        const chosen = chosenTrack();
        setAnswers(chosen);
        setStepIndex(resumeAt(chosen));
        setPhase(available ? { name: "asking" } : { name: "unavailable" });
      }, 0);
      return () => clearTimeout(timer);
    }
    let live = true;
    loadOnboarding(config)
      .then((loaded) => {
        if (!live) return;
        if (loaded.kind === "signed-out") return setPhase({ name: "signed-out" });
        setFirstName(loaded.firstName);
        if (!loaded.state.available) return setPhase({ name: "unavailable" });
        const known = { ...chosenTrack(), ...loaded.state.answers };
        setAnswers(known);
        if (loaded.state.plan) {
          finished.current = true;
          return setPhase({ name: "planned", plan: loaded.state.plan });
        }
        setStepIndex(resumeAt(known));
        setPhase({ name: "asking" });
      })
      .catch(() => {
        if (live) setPhase({ name: "failed" });
      });
    return () => {
      live = false;
    };
  }, [config, preview, attempt]);

  // A signed-out visitor goes to log in, and comes back here after.
  useEffect(() => {
    if (phase.name === "signed-out") window.location.replace(logIn);
  }, [phase.name]);

  // Save after each pause in answering. A failed save is retried with the next answer.
  useEffect(() => {
    if (preview || finished.current || !dirty.current) return;
    const timer = setTimeout(() => {
      void saveAnswers(config, answers).then((ok) => setSaving(ok ? "saved" : "offline"));
    }, SAVE_MS);
    return () => clearTimeout(timer);
  }, [answers, config, preview]);

  // Moving to a question puts focus on it, so screen readers read the new question.
  useEffect(() => {
    if (!focusOnStep.current) return;
    focusOnStep.current = false;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [stepIndex, phase.name]);

  useEffect(() => {
    latest.current = answers;
  }, [answers]);

  useEffect(() => () => clearTimeout(advance.current), []);

  const update = useCallback((change: Partial<OnboardingDraft>) => {
    dirty.current = true;
    setProblem(null);
    latest.current = { ...latest.current, ...change };
    setHop((count) => count + 1);
    setAnswers((current) => ({ ...current, ...change }));
  }, []);

  const goTo = useCallback(
    (index: number) => {
      clearTimeout(advance.current);
      setProblem(null);
      setDirection(index < stepIndex ? "back" : "forward");
      focusOnStep.current = true;
      setStepIndex(Math.max(0, Math.min(STEP_IDS.length - 1, index)));
    },
    [stepIndex],
  );

  /** Goes back to a question from the desk or the plan beside it. */
  const jump = useCallback((id: StepId) => goTo(STEP_IDS.indexOf(id)), [goTo]);

  /** Saves the complete answers, plays the set-up, and shows the plan. */
  const finish = useCallback(
    async (complete: OnboardingAnswers) => {
      setPhase({ name: "setting-up" });
      focusOnStep.current = true;
      const lines = setupLines(buildPlan(complete)).length;
      const minimum = prefersReducedMotion() ? 0 : lines * LINE_MS + 400;
      try {
        const [plan] = await Promise.all([
          preview ? Promise.resolve(buildPlan(complete)) : completeAnswers(config, complete),
          wait(minimum),
        ]);
        focusOnStep.current = true;
        finished.current = true;
        setSaving("idle");
        if (preview) {
          rememberDemoStack(plan.stack, complete.webLevel);
          rememberDemoPlan(plan, complete);
        }
        setPhase({ name: "planned", plan });
      } catch (error) {
        setPhase({ name: "asking" });
        setProblem(
          error instanceof Error ? error.message : "We couldn't save your answers. Try again.",
        );
      }
    },
    [config, preview],
  );

  /** The desk reacts to a track with its own page too, though that answer isn't kept here. */
  const spoken = deskPick
    ? { ...answers, track: deskPick as NonNullable<OnboardingDraft["track"]> }
    : answers;

  const next = useCallback(
    (from: StepId, current: OnboardingDraft) => {
      if (from === "track" && deskPick) {
        window.location.replace(deskPageFor(deskPick));
        return;
      }
      if (!isAnswered(from, current)) {
        setProblem(
          from === "goals"
            ? "Choose at least one goal to continue."
            : from === "stack" && current.stackMode === "choose"
              ? "Choose a front end, a back end and a database, or let Witness decide."
              : "Choose an answer to continue.",
        );
        return;
      }
      const index = STEP_IDS.indexOf(from);
      if (index < STEP_IDS.length - 1) return goTo(index + 1);
      const complete = readAnswers(current);
      if (!complete.ok) {
        // Something earlier is missing (an answer cleared, or saved from an older page).
        goTo(
          STEP_IDS.indexOf(complete.field as StepId) >= 0
            ? STEP_IDS.indexOf(complete.field as StepId)
            : 0,
        );
        setProblem(complete.message);
        return;
      }
      void finish(complete.answers);
    },
    [deskPick, finish, goTo],
  );

  /** A single-choice answer: saved, and a click moves on by itself once the choice is seen. */
  const pickOne = useCallback(
    (field: Exclude<StepId, "goals" | "stack">, id: string, by: PickedBy) => {
      if (field === "track") {
        if (DESK_OF.has(id)) {
          // Not saved here: the track's own page asks its own questions and builds the roadmap.
          setDeskPick(id);
          setProblem(null);
          if (by === "pointer") {
            clearTimeout(advance.current);
            advance.current = setTimeout(
              () => window.location.replace(deskPageFor(id)),
              prefersReducedMotion() ? 0 : ADVANCE_MS,
            );
          }
          return;
        }
        setDeskPick(null);
      }
      const change = { [field]: id } as Partial<OnboardingDraft>;
      update(change);
      if (by !== "pointer") return;
      clearTimeout(advance.current);
      advance.current = setTimeout(
        () => next(field, latest.current),
        prefersReducedMotion() ? 0 : ADVANCE_MS,
      );
    },
    [next, update],
  );

  /** Adds or removes a goal, from the newest answers so quick clicks never undo each other. */
  const toggleGoal = useCallback((id: string) => {
    dirty.current = true;
    setProblem(null);
    setHop((count) => count + 1);
    setAnswers((current) => {
      const goals: string[] = current.goals ?? [];
      const has = goals.includes(id);
      if (!has && goals.length >= MAX_GOALS) return current;
      const changed = has ? goals.filter((goal) => goal !== id) : [...goals, id];
      return { ...current, goals: changed as NonNullable<OnboardingDraft["goals"]> };
    });
  }, []);

  // Number keys pick the matching card on the current question.
  useEffect(() => {
    if (phase.name !== "asking") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || !/^[1-9]$/.test(event.key)) return;
      const option = step.options[Number(event.key) - 1];
      if (!option || option.soon) return;
      event.preventDefault();
      if (step.kind === "multi") toggleGoal(option.id);
      else if (step.kind === "stack")
        update({ stackMode: option.id as NonNullable<OnboardingDraft["stackMode"]> });
      else pickOne(step.id as Exclude<StepId, "goals" | "stack">, option.id, "pointer");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase.name, pickOne, step, toggleGoal, update]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    next(stepId, answers);
  };

  const applyDaily = async (daily: DailyTarget) => {
    const complete = readAnswers({ ...answers, daily });
    if (!complete.ok) return;
    dirty.current = true;
    setAnswers(complete.answers);
    setReplanning(true);
    try {
      const plan = preview
        ? buildPlan(complete.answers)
        : await completeAnswers(config, complete.answers);
      if (preview) {
        rememberDemoStack(plan.stack, complete.answers.webLevel);
        rememberDemoPlan(plan, complete.answers);
      }
      setPhase({ name: "planned", plan });
    } catch {
      setProblem("We couldn't update your plan. Try again.");
    } finally {
      setReplanning(false);
    }
  };

  return (
    <PageShell page="start">
      <main id="main" className="relative overflow-x-clip">
        <Container className="pt-2 pb-20 sm:pt-6">
          {preview && (
            <p className="mb-5 rounded-xl border border-dashed border-line-strong bg-canvas/95 px-4 py-2.5 text-center text-[0.875rem] text-muted">
              Preview: answers stay on this page and aren't saved to an account.
            </p>
          )}

          {phase.name === "asking" && (
            <Progress
              value={stepIndex / STEP_IDS.length}
              label={`Question ${stepIndex + 1} of ${STEP_IDS.length}`}
              saving={saving}
            />
          )}

          {phase.name === "loading" && (
            <Centered>
              <Spinner /> One moment
            </Centered>
          )}
          {phase.name === "signed-out" && (
            <Centered>
              Taking you to log in.{" "}
              <a href={logIn} className="font-medium text-ink underline">
                Log in
              </a>
            </Centered>
          )}
          {phase.name === "failed" && (
            <Centered>
              We couldn't reach Witness.
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="font-medium text-ink underline"
              >
                Try again
              </button>
            </Centered>
          )}
          {phase.name === "unavailable" && (
            <div className="mx-auto max-w-xl py-16 text-center">
              <HoverHeading
                as="h1"
                className="text-[2rem] leading-tight font-[650] tracking-[-0.025em] text-ink"
              >
                Your set-up is coming soon
              </HoverHeading>
              <p className="mt-3 text-[1.0625rem] text-muted">
                We're building the questions for school students and working professionals next.
                Your account is ready in the meantime.
              </p>
              <a
                href={home}
                className="mt-6 inline-flex h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas"
              >
                Go to Witness
              </a>
            </div>
          )}

          {phase.name === "asking" && (
            <div className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] sm:gap-5 lg:gap-8 xl:mt-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:gap-10">
              {/* Questions on the left, the desk on the right. Only on phones, where two columns
                  would leave neither readable, does the desk sit above the question. */}
              <DeskCard
                className="mx-auto w-full max-w-md sm:hidden"
                answers={answers}
                says={reactionFor(stepId, spoken)}
                hop={hop}
                onJump={jump}
              />
              <form
                onSubmit={onSubmit}
                noValidate
                aria-describedby="question-why"
                // On a panel, like the account pages, so the line art never runs through the words.
                className="self-start rounded-3xl border border-line bg-canvas/95 p-5 sm:p-8"
              >
                <div key={stepId} data-direction={direction} className="onboarding-step">
                  {stepIndex === 0 && (
                    <p className="mb-2 text-[1rem] text-muted">
                      {firstName ? `Hi ${firstName}. ` : ""}A few quick questions, and Witness sets
                      itself up for you.
                    </p>
                  )}
                  <h1
                    ref={heading}
                    id="question"
                    tabIndex={-1}
                    className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-ink outline-none"
                  >
                    {step.title}
                  </h1>
                  <p id="question-why" className="mt-2 max-w-[60ch] text-[1rem] text-muted">
                    {step.why}
                  </p>

                  <div className="mt-7">
                    {step.kind === "single" && (
                      <OptionCards
                        name={step.id}
                        labelledBy="question"
                        options={step.options}
                        value={
                          step.id === "track" && deskPick
                            ? deskPick
                            : answers[step.id as Exclude<StepId, "goals" | "stack">]
                        }
                        onPick={(id, by) =>
                          pickOne(step.id as Exclude<StepId, "goals" | "stack">, id, by)
                        }
                        layout={step.layout}
                        icons={step.icons ?? false}
                        numbered
                      />
                    )}
                    {step.kind === "multi" && (
                      <OptionCards
                        name={step.id}
                        labelledBy="question"
                        options={step.options}
                        value={answers.goals}
                        onPick={(id) => toggleGoal(id)}
                        multiple
                        max={MAX_GOALS}
                        layout={step.layout}
                        numbered
                      />
                    )}
                    {step.kind === "stack" && <StackQuestion answers={answers} update={update} />}
                  </div>

                  <p
                    role="alert"
                    className="mt-4 min-h-[1.25rem] text-[0.875rem] font-medium text-signal"
                  >
                    {problem}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => goTo(stepIndex - 1)}
                      disabled={stepIndex === 0}
                      className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-[0.9375rem] font-medium text-muted transition-colors hover:bg-surface hover:text-ink disabled:invisible"
                    >
                      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none">
                        <path
                          d="M9.5 3.5 5 8l4.5 4.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Back
                    </button>
                    <div className="flex items-center gap-4">
                      <span className="hidden text-[0.8125rem] text-muted md:inline">
                        Press <kbd className="rounded border border-line px-1 font-mono">Enter</kbd>{" "}
                        to continue
                      </span>
                      <button
                        type="submit"
                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
                      >
                        {stepIndex === STEP_IDS.length - 1 ? "Set up my workspace" : "Continue"}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
              <div className="hidden sm:block">
                <div className="sticky top-6 flex flex-col gap-4">
                  <DeskCard
                    answers={answers}
                    says={reactionFor(stepId, spoken)}
                    hop={hop}
                    onJump={jump}
                  />
                  {/* The written plan joins the desk where the column is wide enough for it. */}
                  <div className="hidden md:block">
                    <PlanSoFar answers={answers} current={stepId} onJump={jump} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {phase.name === "setting-up" && (
            <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-line bg-canvas/95 p-5 sm:p-10">
              <SettingUpFor answers={answers} />
            </div>
          )}

          {phase.name === "planned" && (
            <div className="mx-auto mt-8 max-w-4xl rounded-3xl border border-line bg-canvas/95 p-5 sm:p-10">
              {problem && (
                <p role="alert" className="mb-4 text-[0.875rem] font-medium text-signal">
                  {problem}
                </p>
              )}
              <PlanFor
                plan={phase.plan}
                answers={answers}
                firstName={firstName}
                busy={replanning}
                onUseDaily={(daily) => void applyDaily(daily)}
                onChangeAnswers={() => {
                  setPhase({ name: "asking" });
                  goTo(0);
                }}
                onChangeDeadline={() => {
                  setPhase({ name: "asking" });
                  goTo(STEP_IDS.indexOf("deadline"));
                }}
                onChangeAt={(step) => {
                  setPhase({ name: "asking" });
                  jump(step);
                }}
              />
            </div>
          )}
        </Container>
      </main>
    </PageShell>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-[0.9375rem] text-muted"
    >
      {children}
      <noscript>
        <p className="text-ink">Turn on JavaScript in your browser to continue.</p>
      </noscript>
    </div>
  );
}

/** A thin line across the top that fills as the questions are answered. */
function Progress({
  value,
  label,
  saving,
}: {
  value: number;
  label: string;
  saving: "idle" | "saved" | "offline";
}) {
  return (
    // On a panel, so the line art behind the page never runs through the words.
    <div className="mt-2 rounded-xl border border-line bg-canvas/95 px-4 py-3">
      <div className="flex min-h-5 items-center justify-between text-[0.8125rem] text-muted">
        <span>{label}</span>
        <span aria-live="polite">
          {saving === "saved" && "Saved"}
          {saving === "offline" && "Not saved yet. We'll keep trying."}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Set-up progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        className="mt-2 h-1 overflow-hidden rounded-full bg-surface-strong"
      >
        <div
          className="h-full origin-left rounded-full bg-signal transition-[scale] duration-500 ease-out"
          style={{ scale: `${Math.max(0.02, value)} 1` }}
        />
      </div>
    </div>
  );
}

/** Pick the stack, or let Witness decide: three small choices appear only when choosing. */
function StackQuestion({
  answers,
  update,
}: {
  answers: OnboardingDraft;
  update: (change: Partial<OnboardingDraft>) => void;
}) {
  const stack = answers.stack ?? {};
  return (
    <div className="flex flex-col gap-7">
      <OptionCards
        name="stackMode"
        labelledBy="question"
        options={STEPS.stack.options}
        value={answers.stackMode}
        onPick={(id) => update({ stackMode: id as NonNullable<OnboardingDraft["stackMode"]> })}
        layout="grid"
        numbered
      />
      {answers.stackMode === "choose" && (
        <div className="onboarding-reveal flex flex-col gap-6">
          {(
            [
              ["frontend", "Front end", FRONTENDS],
              ["backend", "Back end", BACKENDS],
              ["database", "Database", DATABASES],
            ] as const
          ).map(([key, label, options]) => (
            <div key={key}>
              <h2 id={`stack-${key}`} className="mb-2.5 text-[0.9375rem] font-semibold text-ink">
                {label}
              </h2>
              <OptionCards
                name={`stack-${key}`}
                labelledBy={`stack-${key}`}
                options={options}
                value={stack[key]}
                onPick={(id) => update({ stack: { ...stack, [key]: id } })}
                layout="compact"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SettingUpFor({ answers }: { answers: OnboardingDraft }) {
  const complete = readAnswers(answers);
  return complete.ok ? <SettingUp lines={setupLines(buildPlan(complete.answers))} /> : null;
}

function PlanFor(
  props: Omit<Parameters<typeof PlanView>[0], "answers" | "continueHref"> & {
    answers: OnboardingDraft;
  },
) {
  const complete = readAnswers(props.answers);
  if (!complete.ok) return null;
  // Tasks open on the helper that matches how the student said they learn.
  try {
    if (complete.answers.style === "logic_first")
      localStorage.setItem("witness-think-tab", "logic");
    if (complete.answers.style === "syntax_first")
      localStorage.setItem("witness-think-tab", "syntax");
  } catch {
    // Storage may be off; tasks then open on the logic helper.
  }
  // A student who chose their syllabus, or to build it themselves, goes straight to that.
  const map =
    complete.answers.roadmap === "syllabus"
      ? "build-syllabus"
      : complete.answers.roadmap === "manual"
        ? "build-manual"
        : null;
  const href = map
    ? pageHref("dashboard", { from: "start", query: `?tab=roadmaps&map=${map}` })
    : dashboard;
  return <PlanView {...props} answers={complete.answers} continueHref={href} />;
}

/** Tracks with a questionnaire and pages of their own, by the answer that opens each. */
const DESK_OF = new Map<string, DeskTrackId>(
  LEARNING_TRACKS.flatMap((option) => ("desk" in option ? [[option.id, option.desk]] : [])),
);
const deskPageFor = (id: string) => deskHref(DESK_OF.get(id) ?? "ai_ml", "start", "?setup=1");
