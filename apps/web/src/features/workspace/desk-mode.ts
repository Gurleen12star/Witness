import {
  DESK_COURSES,
  nextStep,
  deskOutlineOf,
  type CourseOutline,
  type Workspace,
} from "@witness/content";
import { DESK_COURSES_INFO, isDeskCourseId } from "@witness/shared";
import { deskHref, trackOfCourse } from "@/features/desk/desk-home";
import { isDeskId, onDesk } from "./desk-id";
import type { View } from "./progress";

/**
 * The workspace serves both the full stack track and the data and AI tracks. An address that names
 * AI work gets the AI courses in its map, the AI dashboard behind the Dashboard button, and reading
 * lessons opened where there's room to read.
 */
let outlines: CourseOutline[] | null = null;
const deskOutlines = () => (outlines ??= DESK_COURSES.map(deskOutlineOf));

/** The workspace with the AI courses in its map, when that's what the student opened. */
export function forView(data: Workspace, view: View | null): Workspace {
  const already = data.courses.some((course) => deskOutlines().some((ai) => ai.id === course.id));
  if (!onDesk(view) && !(already && !view)) return data;
  // Only the student's own track fills the map. The course that's open comes first, whatever track
  // it's on, then the rest in learning order.
  const track = trackOfCourse(deskOutlines().find((course) => holds(course, view?.id))?.id);
  const mine = deskOutlines().filter(
    (course) =>
      holds(course, view?.id) ||
      (isDeskCourseId(course.id) && DESK_COURSES_INFO[course.id].tracks.includes(track)),
  );
  const courses = mine.sort((a, b) => Number(holds(b, view?.id)) - Number(holds(a, view?.id)));
  return { ...data, courses, placements: [], next: nextStep(courses, data.progress) };
}

const holds = (course: CourseOutline, id: string | undefined) =>
  Boolean(id && course.titles[id] !== undefined);

/** Where a reading lesson opens instead of here, or null when it belongs in the workspace. */
export function readingHref(view: View): string | null {
  if (view.kind !== "lesson" || !isDeskId(view.id) || /-lab$/.test(view.id)) return null;
  const course = deskOutlines().find((entry) => holds(entry, view.id))?.id;
  return deskHref(
    trackOfCourse(course),
    "learn",
    `?tab=learn&lesson=${encodeURIComponent(view.id)}`,
  );
}
