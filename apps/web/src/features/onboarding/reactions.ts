import { decideStack, type OnboardingDraft } from "@witness/shared";
import { STEP_IDS, type StepId } from "./steps";

/** What the student at the desk says about each answer. */
const SAYS: Record<StepId, Record<string, string>> = {
  intent: { learn: "Learning it properly, line by line. Love it." },
  track: {
    full_stack: "Front end and back end. The whole thing!",
    ai_ml: "Models you can explain. Your own map comes next.",
    data_analytics: "Numbers that change decisions. Nice pick.",
    dsa: "One pattern at a time. No memorising.",
    system_design: "The five subjects every interviewer opens with.",
    hft: "Microseconds matter here. Bring your maths.",
  },
  experience: {
    none: "Never coded? Perfect. We start at line one.",
    copied: "Copied code before? This time you'll know why it works.",
    basics: "You know the basics. We'll move fast there.",
    built: "You've built things! Harder problems, then.",
  },
  webLevel: {
    new: "A blank page. My favourite kind.",
    html_css: "HTML and CSS done. JavaScript next.",
    javascript: "JavaScript too? We'll skip ahead.",
    frameworks: "Frameworks already. Straight to the deep end.",
  },
  goals: {
    foundations: "Understanding beats memorising.",
    internship: "Internship mode: on.",
    placement: "Placement season, here we come.",
    own_project: "Your own app. Let's ship it.",
    freelance: "Your first client is out there.",
  },
  target: {
    product: "Product companies love strong fundamentals.",
    service: "Service companies: solid stacks, lots of practice.",
    startups: "Startups: ship fast, learn faster.",
    not_sure: "No rush. We'll keep every door open.",
  },
  style: {
    lecture: "Lecture first, then code. Got it.",
    code: "Hands on the keyboard from minute one.",
    project: "We'll learn by building something real.",
    logic_first: "Think it through, then code it. Smart.",
    syntax_first: "The how-to-write first, then the problems.",
  },
  daily: {
    min_15: "15 minutes a day adds up fast.",
    min_30: "30 minutes a day. A great habit.",
    min_60: "An hour a day. Serious progress.",
    min_120: "Two hours a day! You mean business.",
  },
  deadline: {
    weeks_6: "Six weeks. Let's make every day count.",
    months_3: "Three months. One good semester.",
    months_6: "Six months. Ready before placements.",
    none: "Your pace. No pressure.",
  },
  stack: {
    decide: "I'll set up what your target companies use.",
    choose: "Your stack, your call.",
  },
  roadmap: {
    plan: "I'll plan every step for you.",
    syllabus: "Your college syllabus, step by step. Nothing missed.",
    manual: "Your road, your order.",
  },
};

const HELLO = "Hi! Answer a few questions and I'll set up your desk.";

/** The newest answer's id for a question, if it has one. */
function answerTo(step: StepId, answers: OnboardingDraft): string | undefined {
  if (step === "goals") return answers.goals?.at(-1);
  if (step === "stack") return answers.stackMode;
  return answers[step];
}

/**
 * The student's line for the question on screen: about its answer once given, otherwise about
 * the answer before it, so every pick gets a reaction and moving on keeps the last one.
 */
export function reactionFor(current: StepId, answers: OnboardingDraft): string {
  const from = STEP_IDS.indexOf(current);
  for (let index = from; index >= 0; index -= 1) {
    const step = STEP_IDS[index];
    if (!step) continue;
    const answer = answerTo(step, answers);
    const line = answer ? SAYS[step][answer] : undefined;
    if (line) return line;
  }
  return HELLO;
}

/** The stack shown on the laptop: the one chosen, or the one Witness would pick. */
export function stackOnDesk(answers: OnboardingDraft) {
  if (answers.stackMode === "choose") return answers.stack ?? {};
  if (answers.stackMode === "decide" && answers.target) {
    return decideStack({ target: answers.target, goals: answers.goals ?? [] });
  }
  return {};
}
