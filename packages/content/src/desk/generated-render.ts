import type { Lesson, Task } from "@witness/shared";
import { getFoundryTask } from "../foundry/private.js";
import { DESK_COURSES, DESK_LESSONS, DESK_TASKS } from "./index.js";
import { NOTE_LESSONS } from "./notes/index.js";

const HEAD = "/** Written by `pnpm gen:desk`: don't edit. */\n// prettier-ignore\n";
const rows = (list: readonly unknown[]) =>
  list.map((row) => `  ${JSON.stringify(row)},`).join("\n");

/** The foundry's problems that a module has as its own tasks. Stops at a name that's wrong. */
const fromFoundry = (): Task[] =>
  DESK_COURSES.flatMap((course) => course.levels)
    .flatMap((level) => level.modules)
    .flatMap((module) => module.taskIds.map((id) => ({ id, module: module.id })))
    .filter(({ id }) => id.startsWith("pf-"))
    .map(({ id, module }) => {
      const task = getFoundryTask(id);
      if (!task) throw new Error(`${module}: there's no problem called ${id}`);
      return task;
    });

/**
 * The AI courses as lists show them: names, minutes and levels, with the text of each lesson in a
 * file of its course. Without this split, every page of the site would carry every lesson.
 */
export function renderDeskCards(): Record<string, string> {
  const later = new Set(NOTE_LESSONS.map((lesson) => lesson.id));
  const written = new Map(
    DESK_LESSONS.filter((lesson) => !later.has(lesson.id)).map((lesson) => [lesson.id, lesson]),
  );
  const files: Record<string, string> = {};
  const loads: string[] = [];
  for (const course of DESK_COURSES) {
    const mine = course.levels
      .flatMap((level) => level.modules)
      .flatMap((module) => module.lessonIds)
      .flatMap((id) => written.get(id) ?? []);
    for (const lesson of mine) written.delete(lesson.id);
    if (!mine.length) continue;
    files[`text/${course.id}.ts`] =
      `import type { Lesson } from "@witness/shared";\n\n${HEAD}export const LESSONS: Lesson[] = [\n${rows(mine)}\n];\n`;
    loads.push(`  ${course.id}: () => import("./text/${course.id}.js"),`);
  }
  if (written.size) throw new Error(`No module has the lessons ${[...written.keys()].join(", ")}`);
  const card = ({ id, title, minutes, practice }: Lesson) => ({
    id,
    title,
    minutes,
    // Only that there is something to write: the text comes with the lesson.
    ...(practice ? { practice: { goal: "", files: {} } } : {}),
    blocks: [],
  });
  files["cards.ts"] =
    `import type { Course, Lesson, Task } from "@witness/shared";\n\n` +
    `${HEAD}export const DESK_COURSES: Course[] = [\n${rows(DESK_COURSES)}\n];\n\n` +
    `/** Every AI lesson without its text: \`openLesson\` brings that. */\n// prettier-ignore\n` +
    `export const DESK_LESSONS: Lesson[] = [\n${rows(DESK_LESSONS.map(card))}\n];\n\n` +
    `/** The modules' problems as lists show them. */\n// prettier-ignore\n` +
    `export const DESK_TASK_CARDS: Pick<Task, "id" | "title" | "difficulty" | "tags">[] = [\n${rows(
      [...DESK_TASKS, ...fromFoundry()].map(({ id, title, difficulty, tags }) => ({
        id,
        title,
        difficulty,
        tags,
      })),
    )}\n];\n`;
  files["load.ts"] =
    `import type { Lesson } from "@witness/shared";\n\n${HEAD}export const LESSON_FILES: Record<string, () => Promise<{ LESSONS: Lesson[] }>> = {\n${loads.join("\n")}\n};\n`;
  return files;
}
