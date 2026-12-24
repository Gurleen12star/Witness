import type { AiCourseId, Block, WrittenBlock } from "@witness/shared";
import { AI_COURSES } from "./generated/cards.js";
import { LESSON_FILES } from "./generated/load.js";
import { NOTE_FILES } from "./notes/load.js";

export type CheckBlock = Extract<Block, { type: "check" }>;
/** A question of a course, to practise on its own: to choose an answer or to write one. */
export type CourseQuestion = {
  id: string;
  /** The module that teaches it. */
  module: number;
  moduleTitle: string;
  lesson: string;
  block: CheckBlock | WrittenBlock;
};

/** Every question a block holds, also inside a fold or a tab. */
function inside(blocks: readonly Block[]): (CheckBlock | WrittenBlock)[] {
  return blocks.flatMap((block) => {
    if (block.type === "check" || block.type === "written") return [block];
    return Object.values(block).flatMap((value: unknown) =>
      Array.isArray(value) &&
      value.every((item) => item && typeof item === "object" && "type" in item)
        ? inside(value as Block[])
        : [],
    );
  });
}

/** A course's questions in the order it teaches, downloaded with the texts of its lessons. */
export async function courseQuestions(id: AiCourseId): Promise<CourseQuestion[]> {
  const course = AI_COURSES.find((entry) => entry.id === id);
  if (!course) return [];
  const files = await Promise.all([NOTE_FILES[id]?.(), LESSON_FILES[id]?.()]);
  const lessons = new Map(
    files.flatMap((file) => file?.LESSONS ?? []).map((lesson) => [lesson.id, lesson]),
  );
  return course.levels.flatMap((level) =>
    level.modules.flatMap((module) =>
      module.lessonIds.flatMap((lesson) =>
        inside(lessons.get(lesson)?.blocks ?? []).map((block) => ({
          id: block.id,
          module: module.number,
          moduleTitle: module.title,
          lesson,
          block,
        })),
      ),
    ),
  );
}
