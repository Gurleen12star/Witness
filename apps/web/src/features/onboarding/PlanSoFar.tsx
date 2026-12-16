import {
  COLLEGE_INTENTS,
  DAILY_TARGETS,
  DEADLINES,
  decideStack,
  FRONTENDS,
  BACKENDS,
  DATABASES,
  GOALS,
  LEARNING_TRACKS,
  LEVELS,
  levelFor,
  ROADMAP_SOURCES,
  STYLES,
  TARGETS,
  labelOf,
  type OnboardingDraft,
} from "@witness/shared";
import { STEP_IDS, type StepId } from "./steps";

type Row = { step: StepId; label: string; value: string | null };

/** What the answers so far mean, in words, one row per question. */
function rows(answers: OnboardingDraft): Row[] {
  const level =
    answers.experience && answers.webLevel
      ? LEVELS[levelFor({ experience: answers.experience, webLevel: answers.webLevel })].label
      : null;
  let stack: string | null = null;
  if (answers.stackMode === "decide") {
    const decided = answers.target
      ? decideStack({ target: answers.target, goals: answers.goals ?? [] })
      : null;
    stack = decided
      ? [
          labelOf(FRONTENDS, decided.frontend),
          labelOf(BACKENDS, decided.backend),
          labelOf(DATABASES, decided.database),
        ].join(", ")
      : "Witness decides";
  } else if (answers.stackMode === "choose") {
    const picked = answers.stack ?? {};
    const parts = [
      picked.frontend && labelOf(FRONTENDS, picked.frontend),
      picked.backend && labelOf(BACKENDS, picked.backend),
      picked.database && labelOf(DATABASES, picked.database),
    ].filter(Boolean);
    stack = parts.length ? parts.join(", ") : "Your choice";
  }
  return [
    {
      step: "intent",
      label: "Here for",
      value: answers.intent ? labelOf(COLLEGE_INTENTS, answers.intent) : null,
    },
    {
      step: "track",
      label: "Track",
      value: answers.track ? labelOf(LEARNING_TRACKS, answers.track) : null,
    },
    { step: "webLevel", label: "Starting level", value: level },
    {
      step: "goals",
      label: "Goals",
      value: answers.goals?.length ? answers.goals.map((g) => labelOf(GOALS, g)).join(", ") : null,
    },
    {
      step: "target",
      label: "Aiming for",
      value: answers.target ? labelOf(TARGETS, answers.target) : null,
    },
    {
      step: "style",
      label: "Learning style",
      value: answers.style ? labelOf(STYLES, answers.style) : null,
    },
    {
      step: "daily",
      label: "Each day",
      value: answers.daily ? labelOf(DAILY_TARGETS, answers.daily) : null,
    },
    {
      step: "deadline",
      label: "Finish",
      value: answers.deadline ? labelOf(DEADLINES, answers.deadline) : null,
    },
    { step: "stack", label: "Stack", value: stack },
    {
      step: "roadmap",
      label: "Roadmap",
      value: answers.roadmap ? labelOf(ROADMAP_SOURCES, answers.roadmap) : null,
    },
  ];
}

/**
 * "Your plan so far": fills in as the student answers, so every answer visibly does something.
 * Each filled row goes back to its question.
 */
export function PlanSoFar({
  answers,
  current,
  onJump,
}: {
  answers: OnboardingDraft;
  current: StepId;
  onJump: (step: StepId) => void;
}) {
  const filled = rows(answers);
  const done = filled.filter((row) => row.value).length;
  return (
    <aside
      aria-labelledby="plan-so-far"
      className="rounded-2xl border border-line bg-canvas/95 p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="plan-so-far" className="text-[1rem] font-semibold text-ink">
          Your plan so far
        </h2>
        <span className="text-[0.8125rem] text-muted">
          {done} of {filled.length}
        </span>
      </div>
      <ol className="mt-4 flex flex-col">
        {filled.map((row) => {
          const here =
            row.step === current || (row.step === "webLevel" && current === "experience");
          const reachable = row.value !== null && STEP_IDS.includes(row.step);
          return (
            <li key={row.step} className="border-t border-line first:border-t-0">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onJump(row.step)}
                className="group flex w-full items-start justify-between gap-3 py-2.5 text-left disabled:cursor-default"
              >
                <span
                  className={`text-[0.8125rem] ${here ? "font-medium text-signal" : "text-muted"}`}
                >
                  {row.label}
                  {/* The name read out starts with the words shown, so voice control finds it. */}
                  <span className="sr-only">: </span>
                </span>
                {row.value ? (
                  // Keyed by value, so a new answer plays its arrival.
                  <span
                    key={row.value}
                    className="plan-row-in max-w-[62%] text-right text-[0.8125rem] font-medium text-ink group-enabled:group-hover:underline"
                  >
                    {row.value}
                    <span className="sr-only">. Change it</span>
                  </span>
                ) : (
                  <span className="h-2 w-12 translate-y-1.5 rounded-full bg-surface-strong">
                    <span className="sr-only">not answered yet</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
