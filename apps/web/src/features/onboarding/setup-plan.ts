import {
  BACKENDS,
  DAILY_TARGETS,
  DATABASES,
  FRONTENDS,
  LEVELS,
  labelOf,
  type DailyTarget,
  type Plan,
} from "@witness/shared";

/** The steps shown while the environment is set up, each a fact about this student's plan. */
export function setupLines(plan: Plan): string[] {
  const start = plan.modules.find((module) => module.id === plan.startModule);
  return [
    "Reading your answers",
    `Setting your level: ${LEVELS[plan.level].label}`,
    `Picking your stack: ${labelOf(FRONTENDS, plan.stack.frontend)}, ${labelOf(BACKENDS, plan.stack.backend)} and ${labelOf(DATABASES, plan.stack.database)}`,
    `Building your path: ${plan.modules.length} modules, ${plan.totalHours} hours of practice`,
    `Preparing your first lesson: ${plan.firstLesson}`,
    `Opening your editor for ${start?.label ?? "HTML"}`,
  ];
}

/** Each line takes this long to tick; the whole set-up runs for lines × this. */
export const LINE_MS = 650;

/** Minutes a day a daily target stands for (its lower bound). */
export const minutesOf = (id: DailyTarget) => Number(id.replace("min_", ""));

/** The most a student can choose: past this, only a later deadline helps. */
export const MOST_MINUTES = minutesOf("min_120");

/** The smallest daily target that meets the deadline, or the largest there is. */
export function dailyFor(minutes: number): DailyTarget {
  return DAILY_TARGETS.find((option) => minutesOf(option.id) >= minutes)?.id ?? "min_120";
}
