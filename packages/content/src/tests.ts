import type { Course, CourseLevel, TestDefinition } from "@witness/shared";

/** A test and where it sits: a level's test, or a course's final test (level null). */
export function findTestIn(
  courses: Course[],
  testId: string,
): { course: Course; level: CourseLevel | null; test: TestDefinition } | undefined {
  for (const entry of courses) {
    if (entry.finalTest.id === testId) return { course: entry, level: null, test: entry.finalTest };
    for (const level of entry.levels) {
      if (level.test.id === testId) return { course: entry, level, test: level.test };
    }
  }
  return undefined;
}
