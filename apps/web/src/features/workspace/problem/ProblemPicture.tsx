import type { PublicTask } from "@witness/content";
import { readFoundryId } from "@witness/content/foundry";
import { Visualization } from "../viz/Visualization";
import { givenCases } from "@witness/shared";

/** The film of a problem's examples; nothing for a problem that isn't about a list, a text or a tree. */
export default function ProblemPicture({ task }: { task: PublicTask }) {
  const found = readFoundryId(task.id);
  const course = found?.course ?? (/^practice-(.+)$/.exec(task.moduleId)?.[1] || "general");
  return (
    <Visualization
      course={course}
      id={found?.slug ?? `${task.id} ${(task.tags ?? []).join(" ")}`}
      cases={givenCases(task)}
    />
  );
}
