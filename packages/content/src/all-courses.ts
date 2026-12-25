import type { Course, CourseId, CourseLevel, Module } from "@witness/shared";
import { DESK_COURSES } from "./desk/generated/cards.js";
import { COURSES } from "./outlines.js";

/*
 * Apart from outlines.ts on purpose: the list of the AI courses is large, and the full stack
 * dashboard and the workspace would download it for nothing.
 */

/** Every course: the full stack track's, then the data and AI tracks'. */
export const ALL_COURSES: Course[] = [...COURSES, ...DESK_COURSES];

const byId = new Map(ALL_COURSES.map((entry) => [entry.id, entry]));

export const getCourse = (id: string): Course | undefined => byId.get(id as CourseId);

/** Where a module sits: its course and level. */
export function findModule(
  moduleId: string,
): { course: Course; level: CourseLevel; module: Module } | undefined {
  for (const entry of ALL_COURSES) {
    for (const level of entry.levels) {
      const module = level.modules.find((item) => item.id === moduleId);
      if (module) return { course: entry, level, module };
    }
  }
  return undefined;
}
