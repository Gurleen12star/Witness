import type { Block, Lesson, Task, TaskPrivate } from "@witness/shared";
import { vueTask, lesson as baseLesson, type Quiz, type VueSpec } from "../vue/kit.js";

export type { Quiz };
export type NextSpec = VueSpec;

/** A code block in a Next.js lesson, written as JSX. */
export const jsxCode = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "jsx", code, caption }
    : { type: "code", language: "jsx", code };

/** A code block that shows a file's path above its code, as a comment. */
export const file = (path: string, code: string, caption?: string): Block =>
  jsxCode(`// ${path}\n${code}`, caption);

/** One lesson: the teaching blocks, a page to run, and two questions. */
export function lesson(
  id: string,
  title: string,
  minutes: number,
  blocks: Block[],
  tryit: { code: string; prompt: string },
  quiz: [Quiz, Quiz],
): Lesson {
  return baseLesson(id, title, minutes, blocks, tryit, quiz, "nextjs");
}

export const nextTask = (spec: NextSpec): { task: Task; secret: TaskPrivate } =>
  vueTask(spec, "nextjs");

/** A page file, written as a whole: `app/page.jsx`. */
export const page = (body: string, head = ""): string =>
  `${head ? `${head}\n\n` : ""}export default function Page() {\n${body}\n}\n`;
