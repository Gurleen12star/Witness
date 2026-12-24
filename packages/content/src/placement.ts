import type { CourseId, TestDefinition, WebLevel } from "@witness/shared";
import { stackTrackCourse } from "./outlines.js";

/**
 * Placement tests: a student who already knows HTML, CSS or JavaScript proves it in a short test
 * and skips what they know. Each question comes from one module of the course's Foundation level
 * (set one uses its medium tasks, a retake its hard ones), so the result says module by module
 * what the student can do.
 */
export type PlacementTest = TestDefinition & {
  courseId: CourseId;
  /** Each question's module, in course order. */
  covers: Record<string, string>;
};

/** A placement passes at this share of the points: the student tests out of the course. */
export const PLACEMENT_PASS = 80;
/** A question counts as known at this share of its points: its module is skipped. */
const QUESTION_PASS = 0.8;

const PLACEABLE = [
  ["html", "html-placement", "HTML placement test"],
  ["css", "css-placement", "CSS placement test"],
  ["javascript", "js-placement", "JavaScript placement test"],
] as const;

function build(courseId: CourseId, id: string, title: string): PlacementTest | null {
  const course = stackTrackCourse(courseId);
  const foundation = course?.levels.find((level) => level.id === "foundation");
  const modules = foundation?.modules.filter((module) => module.ready) ?? [];
  if (modules.length === 0) return null;
  const pick = (difficulty: string) =>
    modules.map((module) => module.taskIds.find((taskId) => taskId.endsWith(`-${difficulty}`)));
  const sets = [pick("medium"), pick("hard")].filter((set): set is string[] =>
    set.every((taskId) => taskId !== undefined),
  );
  const covers: Record<string, string> = {};
  for (const module of modules) for (const taskId of module.taskIds) covers[taskId] = module.id;
  return { id, title, courseId, minutes: 20, passMark: PLACEMENT_PASS, sets, covers };
}

export const PLACEMENTS: PlacementTest[] = PLACEABLE.flatMap(([courseId, id, title]) => {
  const test = build(courseId, id, title);
  return test ? [test] : [];
});

const byId = new Map(PLACEMENTS.map((test) => [test.id, test]));
export const getPlacement = (testId: string): PlacementTest | undefined => byId.get(testId);

/** The placement tests offered for what a student said they know in the questionnaire. */
export function placementsFor(webLevel: WebLevel | null | undefined): PlacementTest[] {
  const courses: CourseId[] =
    webLevel === "html_css"
      ? ["html", "css"]
      : webLevel === "javascript" || webLevel === "frameworks"
        ? ["html", "css", "javascript"]
        : [];
  return PLACEMENTS.filter((test) => courses.includes(test.courseId));
}

/** What a placement's answers came to: every covered module, or the ones known before the first gap. */
export function placementOutcome(
  test: PlacementTest,
  questions: { taskId: string; points: number; max: number }[],
): { testedOut: boolean; skippedModules: string[]; points: number; max: number } {
  const points = questions.reduce((sum, question) => sum + question.points, 0);
  const max = questions.reduce((sum, question) => sum + question.max, 0);
  const testedOut = max > 0 && (points / max) * 100 >= test.passMark;
  const order = [...new Set(Object.values(test.covers))];
  if (testedOut) return { testedOut, skippedModules: order, points, max };
  const known = new Set(
    questions
      .filter((question) => question.max > 0 && question.points / question.max >= QUESTION_PASS)
      .map((question) => test.covers[question.taskId]),
  );
  // Modules build on each other: skip the known ones up to the first that isn't.
  const skippedModules: string[] = [];
  for (const moduleId of order) {
    if (!known.has(moduleId)) break;
    skippedModules.push(moduleId);
  }
  return { testedOut, skippedModules, points, max };
}

/** Where a student stands with one placement test, as the workspace shows it. */
export type PlacementView = {
  testId: string;
  courseId: CourseId;
  title: string;
  minutes: number;
  passMark: number;
  questions: number;
  /**
   * offered: not taken yet; declined: they chose to start from the beginning (they can still take
   * it); running: under way; done: taken, see the outcome.
   */
  status: "offered" | "declined" | "running" | "done";
  testedOut: boolean;
  skippedModules: string[];
  /** The last attempt's score, once taken. */
  score: { points: number; max: number } | null;
  /** When a retake opens, after an attempt. */
  retakeAt: string | null;
};
