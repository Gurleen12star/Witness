import type { Lesson } from "@witness/shared";
import { STACK_CHAPTERS } from "./cards.js";
import { STACK_CHAPTER_FILES } from "./load.js";

/**
 * The long chapters of the full stack courses, written in `packages/content/chapters/stack`. A file
 * starts with `for: node spring …`, the courses its chapters belong to; under `# 3` stands the
 * chapter of their third module. Their text is downloaded when the first one is opened.
 */
export type StackChapterCard = [moduleId: string, file: string, title: string, minutes: number];

export const chapterIdOf = (moduleId: string) => `${moduleId}-book`;

const cards = new Map(STACK_CHAPTERS.map((card) => [card[0], card]));
/** The chapter a module of full stack opens with, as a list of none or one. */
export const chapterOfModule = (moduleId: string): string[] =>
  cards.has(moduleId) ? [chapterIdOf(moduleId)] : [];

export const STACK_CHAPTER_LESSONS: Lesson[] = STACK_CHAPTERS.map(
  ([moduleId, , title, minutes]) => ({ id: chapterIdOf(moduleId), title, minutes, blocks: [] }),
);

/** A chapter with its text, or undefined when the id isn't a chapter's. */
export async function openStackChapter(id: string): Promise<Lesson | undefined> {
  const moduleId = /^(.+)-book$/.exec(id)?.[1];
  const card = moduleId === undefined ? undefined : cards.get(moduleId);
  const file = card && STACK_CHAPTER_FILES[card[1]];
  if (!file) return undefined;
  const number = Number(/-(\d+)$/.exec(card[0])?.[1]);
  const found = (await file()).CHAPTERS.find((chapter) => chapter.number === number);
  return (
    found && {
      id,
      title: card[2],
      minutes: card[3],
      // One text serves several courses: a question's id is its own in each.
      blocks: found.blocks.map((block) =>
        block.type === "check" ? { ...block, id: `${id}-${block.id}` } : block,
      ),
    }
  );
}
