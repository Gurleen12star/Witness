import type { DeskCourseId, Block, WrittenBlock } from "@witness/shared";
import { DESK_COURSES } from "./generated/cards.js";
import { LESSON_FILES } from "./generated/load.js";
import { NOTE_FILES } from "./notes/load.js";
import { DESK_PREFIX } from "./prefix.js";
import { ASKED_FILES } from "./asked/load.js";
import { askedBlock } from "./asked/parse.js";

export type CheckBlock = Extract<Block, { type: "check" }>;
/** A question of a course, to practise on its own: to choose an answer or to write one. */
export type CourseQuestion = {
  id: string;
  /** The module that teaches it. */
  module: number;
  moduleTitle: string;
  /** Empty for a question that's only in Practice. */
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
export async function courseQuestions(id: DeskCourseId): Promise<CourseQuestion[]> {
  const course = DESK_COURSES.find((entry) => entry.id === id);
  if (!course) return [];
  const [asked, ...files] = await Promise.all([
    ASKED_FILES[id]?.(),
    NOTE_FILES[id]?.(),
    LESSON_FILES[id]?.(),
  ]);
  const lessons = new Map(
    files.flatMap((file) => file?.LESSONS ?? []).map((lesson) => [lesson.id, lesson]),
  );
  return course.levels.flatMap((level) =>
    level.modules.flatMap((module) => {
      const of = { module: module.number, moduleTitle: module.title };
      // The number in its id, which stays when a module moves.
      const own = Number(/\d+$/.exec(module.id)?.[0]);
      return [
        ...module.lessonIds.flatMap((lesson) =>
          inside(lessons.get(lesson)?.blocks ?? []).map((block) => ({
            id: block.id,
            ...of,
            lesson,
            block,
          })),
        ),
        ...(asked?.ASKED ?? [])
          .filter(([number]) => number === own)
          .map((row) => {
            const block = askedBlock(DESK_PREFIX[id], row);
            return { id: block.id, ...of, lesson: "", block };
          }),
      ];
    }),
  );
}
