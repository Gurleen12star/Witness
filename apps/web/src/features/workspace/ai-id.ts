import type { Workspace } from "@witness/content";
import type { View } from "./progress";

/** Work of the data and AI tracks, by its id: a course's lesson or task, or a bank problem. */
export const isAiId = (id: string | undefined | null): boolean =>
  Boolean(id && /^(ai|pb)-/.test(id));

/**
 * The AI courses in the course map. They're downloaded only when AI work opens, so the workspace
 * of the full stack track never carries them.
 */
export async function withAiCourses(data: Workspace, view: View | null): Promise<Workspace> {
  return isAiId(view?.id) ? (await import("./ai-mode")).forView(data, view) : data;
}
