import { chapterOfModule, solvedOfModule } from "./chapters/index.js";
import type {
  Course,
  CourseId,
  CourseLevel,
  LevelId,
  Module,
  TestDefinition,
} from "@witness/shared";

/** Builds courses from outlines: module titles in three levels; modules with lessons are ready. */
export type ModuleSpec = [
  title: string,
  summary: string,
  lessonIds?: string[],
  taskIds?: string[],
  /** Its number in its id, when that isn't its place: ids are kept when modules move. */
  fixed?: number,
];

export const LEVEL_TITLES: Record<LevelId, string> = {
  foundation: "Foundation",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

/** A course from its module titles, three levels of them; modules with lessons are ready. */
export function course(
  id: CourseId,
  prefix: string,
  title: string,
  summary: string,
  levels: Record<LevelId, ModuleSpec[]>,
  tests: Partial<Record<LevelId | "final", string[][]>> = {},
): Course {
  let number = 0;
  const built: CourseLevel[] = (Object.keys(LEVEL_TITLES) as LevelId[]).map((level) => {
    const modules: Module[] = levels[level].map(
      ([moduleTitle, moduleSummary, lessonIds = [], taskIds, fixed]) => {
        number += 1;
        const moduleId = `${prefix}-${fixed ?? number}`;
        const ready = lessonIds.length > 0;
        return {
          id: moduleId,
          number,
          title: moduleTitle,
          summary: moduleSummary,
          ready,
          lessonIds: ready
            ? [...chapterOfModule(moduleId), ...lessonIds, ...solvedOfModule(moduleId)]
            : lessonIds,
          taskIds:
            taskIds ??
            (ready ? [`${moduleId}-easy`, `${moduleId}-medium`, `${moduleId}-hard`] : []),
        };
      },
    );
    const test: TestDefinition = {
      id: `${prefix}-test-${level}`,
      title: `${LEVEL_TITLES[level]} test`,
      minutes: 45,
      passMark: 60,
      sets: tests[level] ?? [],
    };
    return { id: level, title: LEVEL_TITLES[level], modules, test };
  });
  return {
    id,
    title,
    summary,
    levels: built,
    finalTest: {
      id: `${prefix}-test-final`,
      title: "Final test",
      minutes: 90,
      passMark: 60,
      sets: tests.final ?? finalFromLevels(tests),
    },
  };
}

/**
 * A final test made from the level tests when a course has none of its own: two sets, each with
 * questions from every level, so it covers the whole course and a retake gets different ones.
 */
export function finalFromLevels(tests: Partial<Record<LevelId, string[][]>>): string[][] {
  const f = tests.foundation;
  const i = tests.intermediate;
  const a = tests.advanced;
  const full = (sets: string[][] | undefined): sets is string[][] =>
    Boolean(sets && sets.length >= 2 && sets.every((set) => set.length >= 2));
  if (!full(f) || !full(i) || !full(a)) return [];
  const last = (set: string[]) => set[set.length - 1]!;
  return [0, 1].map((n) => {
    const m = 1 - n;
    return [last(f[n]!), i[m]![1]!, a[n]![0]!, last(a[m]!)];
  });
}
