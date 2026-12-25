import type { CourseId, DeskCourseId } from "@witness/shared";
import { FIX_FILES, FIX_COUNTS } from "./data/load.js";
import type { Fix } from "./types.js";

export * from "./types.js";
export { FIX_COUNTS };
export type FixCourse = DeskCourseId | "js";

const known = new Map<string, Promise<Fix[]>>();
/** The quick fixes of a course, downloaded when they're opened. */
export function loadFixes(course: CourseId): Promise<Fix[]> {
  const file = FIX_FILES[course as FixCourse];
  if (!file) return Promise.resolve([]);
  let list = known.get(course);
  if (!list) {
    list = file().then(({ TEXT }) => JSON.parse(TEXT) as Fix[]);
    list.catch(() => known.delete(course));
    known.set(course, list);
  }
  return list;
}
export const fixesIn = (course: CourseId): number => FIX_COUNTS[course as FixCourse] ?? 0;
export * from "./hints.js";
