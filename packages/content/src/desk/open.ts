import type { Lesson } from "@witness/shared";
import { DESK_COURSES } from "./generated/cards.js";
import { LESSON_FILES } from "./generated/load.js";
import { loadNoteLesson } from "./notes/index.js";

const courseOf = new Map(
  DESK_COURSES.flatMap((course) =>
    course.levels.flatMap((level) =>
      level.modules.flatMap((module) => module.lessonIds.map((id) => [id, course.id] as const)),
    ),
  ),
);

/** A lesson of the AI courses with its text, downloaded with the others of its course. */
export async function openDeskLesson(id: string): Promise<Lesson | undefined> {
  const file = LESSON_FILES[courseOf.get(id) ?? ""];
  return (
    (await loadNoteLesson(id)) ??
    (file ? (await file()).LESSONS.find((lesson) => lesson.id === id) : undefined)
  );
}
