import type {
  CustomRoadmap,
  CustomStep,
  RoadmapGoal,
  RoadmapPrefs,
  RoadmapSummary,
  StepPlan,
} from "./syllabus.js";

/**
 * Witty customises a roadmap read from a syllabus with what the student told it: when the exam
 * is, how many hours a week they have, what they're aiming for, which units they find hard and
 * which they already finished in class. Pure and deterministic, so the browser preview and the
 * API give the same roadmap; the API may then rewrite the tips with the language model.
 */

/** Hours a Witness module takes at a normal pace: lessons, practice and the check. */
export const HOURS_PER_MODULE = 2.5;
/** Hours to study a topic Witness doesn't teach, from college notes. */
export const HOURS_PER_MISSING_TOPIC = 1;

const GOAL_FACTOR: Record<RoadmapGoal, number> = { pass: 0.8, top: 1, placement: 1.25 };
const FOCUS_FACTOR = 1.5;
const DONE_FACTOR = 0.3;
const DAY_MS = 86_400_000;

export const GOAL_LABEL: Record<RoadmapGoal, string> = {
  pass: "Pass the exam",
  top: "Score high",
  placement: "Be placement-ready",
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Whole weeks from today to the exam date (UTC days), or null without a date. */
export function weeksUntil(examDate: string | null, now: Date): number | null {
  if (!examDate) return null;
  const exam = Date.parse(`${examDate}T00:00:00Z`);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((exam - today) / DAY_MS / 7));
}

/** Hours one step takes for this student. */
export function stepHours(step: CustomStep, index: number, prefs: RoadmapPrefs): number {
  const base =
    step.moduleIds.length * HOURS_PER_MODULE + step.missing.length * HOURS_PER_MISSING_TOPIC;
  let hours = base * GOAL_FACTOR[prefs.goal];
  if (prefs.done.includes(index)) hours *= DONE_FACTOR;
  else if (prefs.focus.includes(index)) hours *= FOCUS_FACTOR;
  return Math.max(0.5, round1(hours));
}

function tipFor(step: CustomStep, focus: boolean, done: boolean, goal: RoadmapGoal): string {
  if (done) {
    return "You finished this in class: revise for 20 minutes, then take the module check to confirm it.";
  }
  const parts: string[] = [];
  if (focus) {
    parts.push(
      "You find this hard, so it has extra time: two more practice problems before moving on.",
    );
  }
  if (step.moduleIds.length === 0) {
    parts.push("Witness doesn't teach this unit yet: study it from your college notes.");
  } else if (step.missing.length > 0) {
    const first = step.missing.slice(0, 2).join(" and ");
    parts.push(`Study ${first} from your notes; Witness covers the rest.`);
  }
  if (goal === "placement" && step.moduleIds.length > 0) {
    parts.push("Then solve one interview-style problem on it in Practice.");
  }
  if (goal === "pass" && !focus && parts.length === 0) {
    parts.push("Do the lessons and the check; skip the extra problems if time is short.");
  }
  if (parts.length === 0)
    parts.push("Work through the lessons in order and finish with the check.");
  return parts.join(" ");
}

/** The customised roadmap: every step gets its weeks, hours and a tip, plus a summary. */
export function customizeRoadmap(
  roadmap: CustomRoadmap,
  prefs: RoadmapPrefs,
  now: Date,
): CustomRoadmap {
  const perWeek = Math.max(prefs.hoursPerWeek, 1);
  let total = 0;
  const steps: CustomStep[] = roadmap.steps.map((step, index) => {
    const hours = stepHours(step, index, prefs);
    const fromWeek = Math.floor(total / perWeek) + 1;
    total += hours;
    const toWeek = Math.max(fromWeek, Math.ceil(total / perWeek - 1e-9));
    const focus = prefs.focus.includes(index) && !prefs.done.includes(index);
    const done = prefs.done.includes(index);
    const plan: StepPlan = {
      fromWeek,
      toWeek,
      hours,
      focus,
      done,
      tip: tipFor(step, focus, done, prefs.goal),
    };
    return { ...step, plan };
  });
  total = round1(total);
  const weeks = Math.max(1, Math.ceil(total / perWeek - 1e-9));
  const weeksLeft = weeksUntil(prefs.examDate, now);
  // Keep the last week before the exam for revision when there's room for it.
  const usable = weeksLeft === null ? null : weeksLeft >= 3 ? weeksLeft - 1 : weeksLeft;
  const hoursNeeded =
    usable !== null && weeks > usable ? Math.ceil(total / Math.max(usable, 1)) : null;

  const pieces = [
    `${steps.length} ${steps.length === 1 ? "step" : "steps"}, ${total} hours at ${perWeek} hours a week: about ${weeks} ${weeks === 1 ? "week" : "weeks"}.`,
  ];
  if (weeksLeft !== null) {
    if (weeksLeft === 0) pieces.push("Your exam is this week: start with the units you find hard.");
    else if (hoursNeeded !== null)
      pieces.push(
        `Your exam is in ${weeksLeft} ${weeksLeft === 1 ? "week" : "weeks"}: give it ${hoursNeeded} hours a week to finish in time.`,
      );
    else
      pieces.push(
        `Your exam is in ${weeksLeft} weeks: you finish with ${Math.max(weeksLeft - weeks, 0)} ${weeksLeft - weeks === 1 ? "week" : "weeks"} to spare${weeksLeft >= 3 ? ", and the last one is for revision" : ""}.`,
      );
  }
  if (prefs.focus.length > 0) {
    pieces.push(
      `${prefs.focus.length} ${prefs.focus.length === 1 ? "unit you find hard has" : "units you find hard have"} extra time.`,
    );
  }
  const summary: RoadmapSummary = {
    text: pieces.join(" ").slice(0, 400),
    totalHours: total,
    weeks,
    weeksLeft,
    hoursNeeded,
    customizedAt: now.toISOString(),
  };
  return { ...roadmap, steps, prefs, summary };
}
