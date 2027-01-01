import { DESK_COURSES_INFO, isDeskCourseId, type TrackId } from "@witness/shared";
import { ALL_COURSES } from "./all-courses.js";
import { BANK_CARDS } from "./desk/bank/cards.js";
import { readFoundryId } from "./foundry/public.js";

/** Where a task belongs, for a report about many students. */
export type TaskPlace = {
  course: string;
  courseTitle: string;
  track: TrackId;
  /** Null for a practice problem outside the modules. */
  module: string | null;
  title: string;
};

const trackOf = (course: string): TrackId =>
  isDeskCourseId(course) ? (DESK_COURSES_INFO[course].tracks[0] ?? "ai_ml") : "full_stack";

let places: Map<string, TaskPlace> | null = null;
function build(): Map<string, TaskPlace> {
  const map = new Map<string, TaskPlace>();
  for (const course of ALL_COURSES)
    for (const level of course.levels)
      for (const module of level.modules)
        for (const id of module.taskIds)
          map.set(id, {
            course: course.id,
            courseTitle: course.title,
            track: trackOf(course.id),
            module: module.id,
            title: module.title,
          });
  const titles = new Map<string, string>(ALL_COURSES.map((course) => [course.id, course.title]));
  for (const card of BANK_CARDS) {
    const courseTitle = titles.get(card.course);
    if (courseTitle && !map.has(card.id))
      map.set(card.id, {
        course: card.course,
        courseTitle,
        track: trackOf(card.course),
        module: null,
        title: "Practice",
      });
  }
  return map;
}

/** The course and module of a task; null for what belongs to no course, such as a repo round. */
export function taskPlace(id: string): TaskPlace | null {
  const found = (places ??= build()).get(id);
  if (found) return found;
  const foundry = readFoundryId(id);
  if (foundry) {
    const course = ALL_COURSES.find((entry) => entry.id === foundry.course);
    if (course)
      return {
        course: course.id,
        courseTitle: course.title,
        track: trackOf(course.id),
        module: null,
        title: "Practice",
      };
  }
  // The web practice sets are named p-<course>-<number>.
  return id.startsWith("p-") || /^(?:fs|r)-/.test(id)
    ? {
        course: "practice",
        courseTitle: "Practice",
        track: "full_stack",
        module: null,
        title: "Practice",
      }
    : null;
}
