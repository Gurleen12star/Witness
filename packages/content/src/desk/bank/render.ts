import { BANK_BUILT } from "./private.js";

/**
 * The generated files of the problem bank, by path: the cards of the list, and each course's
 * problems without their solutions, so opening one problem downloads one course.
 */
export function renderBank(): Record<string, string> {
  const head = "/** Written by `pnpm gen:desk`: don't edit. */\n// prettier-ignore\n";
  const cards = BANK_BUILT.map(({ course, task }) =>
    JSON.stringify([task.id, task.title, course, task.difficulty, (task.tags ?? []).join("|")]),
  );
  const courses = [...new Set(BANK_BUILT.map((built) => built.course))].sort();
  const files: Record<string, string> = {
    // Rows of plain text: as objects, there are too many for TypeScript to compare.
    "cards.ts": `import type { BankCard } from "./index.js";\n\n${head}const ROWS: [id: string, title: string, course: string, difficulty: string, tags: string][] = [\n${cards.map((c) => `  ${c},`).join("\n")}\n];\nexport const BANK_CARDS: BankCard[] = ROWS.map(([id, title, course, difficulty, tags]) => ({\n  id,\n  title,\n  course: course as BankCard["course"],\n  difficulty: difficulty as BankCard["difficulty"],\n  tags: tags ? tags.split("|") : [],\n}));\n`,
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
