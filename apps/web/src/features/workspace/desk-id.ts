import type { Workspace } from "@witness/content";
import { storedTrack } from "@/features/desk/desk-home";
import type { View } from "./progress";

/** Whether the workspace is on a desk's track: by what's open, or by where the student came from. */
export const onDesk = (view: View | null): boolean =>
  view ? isDeskId(view.id) : storedTrack() !== null;

/** Work of a desk's track, by its id: a course's lesson or task, a practice problem, or a timed test. */
export const isDeskId = (id: string | undefined | null): boolean =>
  Boolean(id && /^(ai|aip|pb|pf|sim|dsa|oa|set)-/.test(id));

/**
 * The AI courses in the course map. They're downloaded only when AI work opens, so the workspace
 * of the full stack track never carries them.
 */
export async function withDeskCourses(data: Workspace, view: View | null): Promise<Workspace> {
  return onDesk(view) ? (await import("./desk-mode")).forView(data, view) : data;
}
