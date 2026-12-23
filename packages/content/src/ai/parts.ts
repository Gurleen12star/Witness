import type { Block, Lesson, SectionKind, VideoLink, WrittenPoint } from "@witness/shared";
import { lesson, quiz } from "./kit.js";

/** The parts of a full lesson: marked sections, graphs read in words, written answers, videos. */

export const sec = (kind: SectionKind, text: string): Block => ({ type: "h", kind, text });

/** "What does this graph mean?": what you see on the left, what it means on the right. */
export const meaning = (...items: [see: string, means: string][]): Block => ({
  type: "meaning",
  items: items.map(([see, means]) => ({ see, means })),
});

export type Points = [label: string, ...any: string[]][];

/** A question answered in the student's own words, marked on the ideas it should hold. */
export const ask = (id: string, question: string, points: Points, model: string): Block => ({
  type: "written",
  id,
  question,
  points: points.map(([label, ...any]): WrittenPoint => ({ label, any })),
  model,
});

type Video = [title: string, by: string, url: string];
/** The two videos at the end of a module, each labelled with its language. */
export const watch = (english: Video, hindi: Video): Block => {
  const link = (language: VideoLink["language"], [title, by, url]: Video): VideoLink => ({
    language,
    title,
    by,
    url,
  });
  return { type: "videos", items: [link("English", english), link("Hindi", hindi)] };
};

/** Where only the English video could be opened and checked; the lesson says so in words. */
export const watchEnglish = ([title, by, url]: Video): Block => ({
  type: "videos",
  items: [{ language: "English", title, by, url }],
});

/** A lesson worked through in the editor: a goal, and a file that's half done. */
export const labLesson = (
  id: string,
  title: string,
  minutes: number,
  blocks: Block[],
  goal: string,
  code: string,
): Lesson => ({
  ...lesson(id, title, minutes, blocks),
  practice: { goal, files: { "main.py": code.replace(/^\n/, "") } },
});

/** Task 1 of every module: questions with one answer, then some in the student's own words. */
export const checkLesson = (
  moduleId: string,
  questions: [question: string, options: string[], answer: number, why: string][],
  written: [question: string, points: Points, model: string][],
  after: Block[] = [],
): Lesson =>
  lesson(`${moduleId}-check`, "Task 1: check what you know", 12, [
    ...questions.map(([question, options, answer, why], i) =>
      quiz(`${moduleId}-c${i + 1}`, question, options, answer, why),
    ),
    ...written.map(([question, points, model], i) =>
      ask(`${moduleId}-w${i + 1}`, question, points, model),
    ),
    ...after,
  ]);
