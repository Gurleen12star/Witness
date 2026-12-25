import { BANK_BUILT } from "./private.js";

/**
 * The generated files of the problem bank, by path: the cards of the list, and each course's
 * problems without their solutions, so opening one problem downloads one course.
 */
export function renderBank(): Record<string, string> {
  const head = "/** Written by `pnpm gen:desk`: don't edit. */\n// prettier-ignore\n";
  const cards = BANK_BUILT.map(({ course, task }) =>
    JSON.stringify({
      id: task.id,
      title: task.title,
      course,
      difficulty: task.difficulty,
      tags: task.tags ?? [],
    }),
  );
  const courses = [...new Set(BANK_BUILT.map((built) => built.course))].sort();
  const files: Record<string, string> = {
    "cards.ts": `import type { BankCard } from "./index.js";\n\n${head}export const BANK_CARDS: BankCard[] = [\n${cards.map((c) => `  ${c},`).join("\n")}\n];\n`,
    "load.ts": `import type { Task } from "@witness/shared";\n\n${head}export const BANK_FILES: Record<string, () => Promise<{ TASKS: Task[] }>> = {\n${courses.map((course) => `  ${course}: () => import("./text/${course}.js"),`).join("\n")}\n};\n`,
  };
  for (const course of courses)
    files[`text/${course}.ts`] =
      `import type { Task } from "@witness/shared";\n\n${head}export const TASKS: Task[] = [\n${BANK_BUILT.filter(
        (built) => built.course === course,
      )
        .map((built) => `  ${JSON.stringify(built.task)},`)
        .join("\n")}\n];\n`;
  return files;
}
