import {
  AI_COURSES,
  getLesson,
  nextStep,
  outlineOf,
  type CourseOutline,
  type Workspace,
} from "@witness/content";
import { pageHref } from "@/config/site";
import type { View } from "./progress";

/**
 * The workspace serves both the full stack track and the data and AI tracks. An address that names
 * AI work gets the AI courses in its map, the AI dashboard behind the Dashboard button, and reading
 * lessons opened where there's room to read.
 */
export const isAiId = (id: string | undefined | null): boolean =>
  Boolean(id && /^(ai|pb)-/.test(id));

let outlines: CourseOutline[] | null = null;
const aiOutlines = () => (outlines ??= AI_COURSES.map(outlineOf));

/** The workspace with the AI courses in its map, when that's what the student opened. */
export function forView(data: Workspace, view: View | null): Workspace {
  const already = data.courses.some((course) => aiOutlines().some((ai) => ai.id === course.id));
  if (!isAiId(view?.id) && !(already && !view)) return data;
  // The course that's open comes first, then the rest in learning order.
  const courses = [...aiOutlines()].sort(
    (a, b) => Number(holds(b, view?.id)) - Number(holds(a, view?.id)),
  );
  return { ...data, courses, placements: [], next: nextStep(courses, data.progress) };
}

const holds = (course: CourseOutline, id: string | undefined) =>
  Boolean(id && course.titles[id] !== undefined);

/** Where a reading lesson opens instead of here, or null when it belongs in the workspace. */
export function readingHref(view: View): string | null {
  if (view.kind !== "lesson" || !isAiId(view.id) || getLesson(view.id)?.practice) return null;
  return pageHref("ai", {
    from: "learn",
    query: `?tab=learn&lesson=${encodeURIComponent(view.id)}`,
  });
}
