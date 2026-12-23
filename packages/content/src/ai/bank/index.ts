import type { AiCourseId, Difficulty, Task } from "@witness/shared";

export { BANK_CARDS } from "./cards.js";

/** One problem of the bank as the practice list shows it. */
export type BankCard = {
  id: string;
  title: string;
  course: AiCourseId;
  difficulty: Difficulty;
  tags: string[];
};

/** One problem, without its hidden tests and solution. Downloaded when the first one is opened. */
export async function loadBankTask(id: string): Promise<Task | undefined> {
  const { BANK_TASKS } = await import("./tasks.generated.js");
  return BANK_TASKS.find((task) => task.id === id);
}
