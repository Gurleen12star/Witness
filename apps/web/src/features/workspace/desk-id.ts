import type { Workspace } from "@witness/content";
import type { View } from "./progress";

/** Work of a desk's track, by its id: a course's lesson or task, a practice problem, or a timed test. */
export const isDeskId = (id: string | undefined | null): boolean =>
  Boolean(id && /^(ai|pb|dsa|oa|set)-/.test(id));

/**
 * The AI courses in the course map. They're downloaded only when AI work opens, so the workspace
 * of the full stack track never carries them.
 */
export async function withDeskCourses(data: Workspace, view: View | null): Promise<Workspace> {
  return isDeskId(view?.id) ? (await import("./desk-mode")).forView(data, view) : data;
}
