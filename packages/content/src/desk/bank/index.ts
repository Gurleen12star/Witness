import type { DeskCourseId, Difficulty, Task } from "@witness/shared";

import { BANK_CARDS } from "./cards.js";
import { BANK_FILES } from "./load.js";

export { BANK_CARDS };

/** One problem of the bank as the practice list shows it. */
export type BankCard = {
  id: string;
  title: string;
  course: DeskCourseId;
  difficulty: Difficulty;
  tags: string[];
};

let courseOf: Map<string, DeskCourseId> | null = null;

/** One problem, without its hidden tests and solution. Downloaded with its course. */
export async function loadBankTask(id: string): Promise<Task | undefined> {
  courseOf ??= new Map(BANK_CARDS.map((card) => [card.id, card.course]));
  const course = courseOf.get(id);
  const file = course && BANK_FILES[course];
  return file ? (await file()).TASKS.find((task) => task.id === id) : undefined;
}
