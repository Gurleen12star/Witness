import type { Lesson } from "@witness/shared";
import { STACK_CHAPTERS } from "./cards.js";
import { longer } from "../longer.js";
import { STACK_CHAPTER_FILES } from "./load.js";
import { SOLVED_CARDS, SOLVED_FILES } from "./solved-load.js";
import { STACK_MORE_FILES, STACK_MORE_MINUTES } from "./more-load.js";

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

/** “Solved Problems”, which a module ends with: chosen and set by `scripts/gen-solved.ts`. */
const solved = new Map(SOLVED_CARDS.map((card) => [card[0], card]));
export const solvedOfModule = (moduleId: string): string[] =>
  solved.has(moduleId) ? [`${moduleId}-solved`] : [];

export const STACK_CHAPTER_LESSONS: Lesson[] = [
  ...STACK_CHAPTERS.map(([moduleId, , title, minutes]) => ({
    id: chapterIdOf(moduleId),
    title,
    minutes,
    blocks: [],
  })),
  ...SOLVED_CARDS.map(([moduleId, title, minutes]) => ({
    id: `${moduleId}-solved`,
    title,
    minutes,
    blocks: [],
  })),
];

async function openSolved(id: string): Promise<Lesson | undefined> {
  const card = solved.get(id.replace(/-solved$/, ""));
  if (!card || !id.endsWith("-solved")) return undefined;
  const [prefix = ""] = id.split("-");
  const blocks = (await SOLVED_FILES[prefix]?.())?.SOLVED[card[0]];
  return blocks && { id, title: card[1], minutes: card[2], blocks };
}

/** A chapter with its text, or undefined when the id isn't a chapter's. */
export async function openStackChapter(id: string): Promise<Lesson | undefined> {
  if (id.endsWith("-solved")) return openSolved(id);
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

/** A section's minutes with those of the text that `packages/content/more/stack` adds to it. */
export const withMinutes = (lesson: Lesson): Lesson => {
  const more = STACK_MORE_MINUTES[lesson.id];
  return more ? { ...lesson, minutes: lesson.minutes + more } : lesson;
};

/** The section with that text, which is downloaded when it's opened. */
export async function withStackMore(lesson: Lesson | undefined): Promise<Lesson | undefined> {
  if (!lesson || !STACK_MORE_MINUTES[lesson.id]) return lesson;
  const [prefix = ""] = lesson.id.split("-");
  const files = await Promise.all((STACK_MORE_FILES[prefix] ?? []).map((open) => open()));
  const more = files.flatMap((file) => file.MORE[lesson.id.slice(prefix.length)] ?? []);
  return more.length ? longer(lesson, more) : lesson;
}
