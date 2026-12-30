import type { DeskCourseId, Task, TaskPrivate, TestDefinition } from "@witness/shared";
import { BANK_CARDS } from "./desk/bank/cards.js";
import { deskTestPlan, drawTest, type TestCard } from "./desk/desk-tests.js";
import { contestById, contestPool, contestTest } from "./contests.js";
import { FAMILIES } from "./foundry/families/index.js";
import { getFoundrySecret, getFoundryTask } from "./foundry/private.js";
import { foundryId, type FoundryCard } from "./foundry/public.js";
import { drawSheet, sheetPlan } from "./foundry/sheets.js";
import { findTest, getTask } from "./index.js";
import type { PlacementTest } from "./placement.js";
import { PRACTICE, getPracticeTask } from "./practice/index.js";
import { getPracticePrivate } from "./practice/private.js";
import { getTaskPrivate } from "./private.js";
import { getSimPrivate, getSimTask } from "./sim/private.js";

/**
 * Server only: one way to anything a student may open or be graded on, wherever it's written. The
 * API asks here, so a new source of problems is added in one place.
 */
export const findTask = (id: string): Task | undefined =>
  getTask(id) ?? getPracticeTask(id) ?? getSimTask(id) ?? getFoundryTask(id);

export const findSecret = (id: string): TaskPrivate | undefined =>
  getTaskPrivate(id) ?? getPracticePrivate(id) ?? getSimPrivate(id) ?? getFoundrySecret(id);

const cards = new Map<DeskCourseId, FoundryCard[]>();
function foundryCards(course: DeskCourseId): FoundryCard[] {
  let list = cards.get(course);
  if (!list) {
    list = FAMILIES.filter((family) => family.course === course).flatMap(({ pattern, make }) =>
      make().map(({ slug, title, level, tags }) => ({
        id: foundryId(course, slug),
        title,
        course,
        difficulty: level,
        tags,
        pattern,
      })),
    );
    cards.set(course, list);
  }
  return list;
}
const problemsOf = (course: DeskCourseId): TestCard[] => [
  ...BANK_CARDS.filter((card) => card.course === course),
  ...foundryCards(course),
];

/** A sheet's problems, a pile for each course. */
function sheetPools(id: string): TestCard[][] {
  const plan = sheetPlan(id);
  if (!plan) return [];
  const ids = new Set(drawSheet(plan, foundryCards));
  return (Object.keys(plan.weights) as DeskCourseId[]).map((course) =>
    foundryCards(course).filter((card) => ids.has(card.id)),
  );
}

export type AnyTest = {
  test: TestDefinition;
  placement?: PlacementTest;
  /** The title of the course it belongs to. */
  course: string;
  /** A test of the desk's tracks is practice: another may start at once. */
  again: boolean;
};
const drawn = new Map<string, TestDefinition>();

/** A test of any track: written down, or drawn from the problems it covers. */
export function findAnyTest(id: string): AnyTest | undefined {
  const written = findTest(id);
  if (written) {
    const { course, test, placement } = written;
    return { test, course: course.title, again: false, ...(placement ? { placement } : {}) };
  }
  const ready = drawn.get(id);
  if (ready) return { test: ready, course: "Practice", again: true };
  const contest = contestById(id);
  if (contest) {
    const pool = contestPool(contest.track);
    const test = contestTest(
      contest,
      "web" in pool
        ? pool.web.map((course) => PRACTICE.filter((entry) => entry.courseId === course))
        : pool.desk.map(problemsOf),
    );
    drawn.set(id, test);
    return { test, course: "Contest", again: true };
  }
  const plan = deskTestPlan(id);
  if (!plan) return undefined;
  const test = drawTest(plan, plan.sheet ? sheetPools(plan.sheet) : plan.courses.map(problemsOf));
  drawn.set(id, test);
  return { test, course: "Practice", again: true };
}
