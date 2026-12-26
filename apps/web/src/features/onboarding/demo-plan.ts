import { buildPlan, readAnswers, type OnboardingAnswers, type Plan } from "@witness/shared";
import { DEMO_PLAN_KEY, keepDemo, readDemo } from "@/features/auth/demo";

/** Keeps the preview's plan with its answers, so the courses are set up the same way each time. */
export const rememberDemoPlan = (plan: Plan, answers: OnboardingAnswers) =>
  keepDemo(DEMO_PLAN_KEY, JSON.stringify({ plan, target: answers.target, answers }));

/** The finished questionnaire, so opening it again shows the plan and not the first question. */
export function readDemoPlan(): { plan: Plan; answers: OnboardingAnswers } | null {
  try {
    const saved = JSON.parse(readDemo(DEMO_PLAN_KEY) ?? "null") as { answers?: object } | null;
    const read = readAnswers(saved?.answers ?? {});
    return read.ok ? { plan: buildPlan(read.answers), answers: read.answers } : null;
  } catch {
    return null;
  }
}
