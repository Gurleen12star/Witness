import type { Block, Lesson } from "@witness/shared";

/**
 * A section with more text in it: put before the questions it ends with, and its own questions
 * after them. What is added comes from `packages/content/more`.
 */
export function longer(lesson: Lesson, more: Block[]): Lesson {
  let end = lesson.blocks.length;
  while (end > 0 && lesson.blocks[end - 1]?.type === "check") end--;
  let questions = 0;
  const own = more.map((block) =>
    block.type === "check" ? { ...block, id: `${lesson.id}-m${String(++questions)}` } : block,
  );
  return {
    ...lesson,
    blocks: [
      ...lesson.blocks.slice(0, end),
      ...own.filter((block) => block.type !== "check"),
      ...lesson.blocks.slice(end),
      ...own.filter((block) => block.type === "check"),
    ],
  };
}
