import {
  COLLEGE_INTENTS,
  DAILY_TARGETS,
  DEADLINES,
  EXPERIENCE,
  GOALS,
  LEARNING_TRACKS,
  MAX_GOALS,
  ROADMAP_SOURCES,
  STACK_MODES,
  STYLES,
  TARGETS,
  WEB_LEVELS,
  type Choice,
  type OnboardingDraft,
} from "@witness/shared";

/** The questions, in the order they're asked. Each is one screen. */
export const STEP_IDS = [
  "intent",
  "track",
  "experience",
  "webLevel",
  "goals",
  "target",
  "style",
  "daily",
  "deadline",
  "stack",
  "roadmap",
] as const;
export type StepId = (typeof STEP_IDS)[number];

export type Step = {
  id: StepId;
  title: string;
  /** Why we ask, under the question: honest about what the answer changes. */
  why: string;
  /** One answer (moves on as soon as it's picked) or several (needs Continue). */
  kind: "single" | "multi" | "stack";
  options: readonly Choice<string>[];
  /** How the cards are laid out on wide screens. */
  layout: "list" | "grid" | "tiles";
  /** Cards carry an icon (the two big choices at the start). */
  icons?: boolean;
};

export const STEPS: Record<StepId, Step> = {
  intent: {
    id: "intent",
    title: "What are you here for?",
    why: "Pick what matters most right now. The others open soon, and you can add them any time.",
    kind: "single",
    options: COLLEGE_INTENTS,
    layout: "list",
    icons: true,
  },
  track: {
    id: "track",
    title: "Which track do you want to learn?",
    why: "Each track is a full path, from the first lecture to job-ready.",
    kind: "single",
    options: LEARNING_TRACKS,
    layout: "grid",
    icons: true,
  },
  experience: {
    id: "experience",
    title: "How much code have you written?",
    why: "So your first lessons are neither too easy nor too hard. There's no wrong answer.",
    kind: "single",
    options: EXPERIENCE,
    layout: "grid",
  },
  webLevel: {
    id: "webLevel",
    title: "How well do you know web development?",
    why: "If you already know HTML and CSS, you won't sit through them again.",
    kind: "single",
    options: WEB_LEVELS,
    layout: "grid",
  },
  goals: {
    id: "goals",
    title: "What do you want from full stack?",
    why: `Choose up to ${MAX_GOALS}. Your practice problems and projects follow them.`,
    kind: "multi",
    options: GOALS,
    layout: "grid",
  },
  target: {
    id: "target",
    title: "Which companies are you aiming for?",
    why: "Different companies hire for different stacks. Witness matches yours to them.",
    kind: "single",
    options: TARGETS,
    layout: "grid",
  },
  style: {
    id: "style",
    title: "How do you like to learn?",
    why: "Every lesson has notes, code and practice. This decides which comes first.",
    kind: "single",
    options: STYLES,
    layout: "list",
  },
  daily: {
    id: "daily",
    title: "How much time can you give each day?",
    why: "A little every day beats a lot on Sundays. Your plan is built around it.",
    kind: "single",
    options: DAILY_TARGETS,
    layout: "tiles",
  },
  deadline: {
    id: "deadline",
    title: "When do you want to finish?",
    why: "We'll tell you honestly whether your daily time gets you there.",
    kind: "single",
    options: DEADLINES,
    layout: "tiles",
  },
  stack: {
    id: "stack",
    title: "Your language and stack",
    why: "Choose it yourself, or let Witness pick what your target companies use.",
    kind: "stack",
    options: STACK_MODES,
    layout: "grid",
  },
  roadmap: {
    id: "roadmap",
    title: "How should we make your roadmap?",
    why: "Following a college course? Add its syllabus and your roadmap follows it unit by unit.",
    kind: "single",
    options: ROADMAP_SOURCES,
    layout: "list",
  },
};

/** Whether a step has an answer that lets the student move on. */
export function isAnswered(step: StepId, answers: OnboardingDraft): boolean {
  switch (step) {
    case "goals":
      return (answers.goals?.length ?? 0) > 0;
    case "stack":
      if (answers.stackMode === "decide") return true;
      return (
        answers.stackMode === "choose" &&
        Boolean(answers.stack?.frontend && answers.stack.backend && answers.stack.database)
      );
    default:
      return answers[step] !== undefined;
  }
}

/** Where to pick up: the first question without an answer, or the last one. */
export function resumeAt(answers: OnboardingDraft): number {
  const index = STEP_IDS.findIndex((step) => !isAnswered(step, answers));
  return index === -1 ? STEP_IDS.length - 1 : index;
}
