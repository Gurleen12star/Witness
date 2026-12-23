import { BANK_BUILT } from "./private.js";

/** The two generated files of the problem bank: the cards of the list, and the public tasks. */
export function renderBank(): { cards: string; tasks: string } {
  const head = "/** Written by `pnpm gen:ai`: don't edit. */\n// prettier-ignore\n";
  const cards = BANK_BUILT.map(({ course, task }) =>
    JSON.stringify({
      id: task.id,
      title: task.title,
      course,
      difficulty: task.difficulty,
      tags: task.tags ?? [],
    }),
  );
  return {
    cards: `import type { BankCard } from "./index.js";\n\n${head}export const BANK_CARDS: BankCard[] = [\n${cards.map((c) => `  ${c},`).join("\n")}\n];\n`,
    tasks: `import type { Task } from "@witness/shared";\n\n${head}export const BANK_TASKS: Task[] = [\n${BANK_BUILT.map((b) => `  ${JSON.stringify(b.task)},`).join("\n")}\n];\n`,
  };
}
