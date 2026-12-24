import { readFileSync, writeFileSync } from "node:fs";
import { AI_COURSES, AI_LESSONS, AI_TASKS } from "../src/ai/index.js";
import { BANK_CARDS } from "../src/ai/bank/cards.js";

/** Sets each course's hours in packages/shared from what's really in it: run after new content. */
const minutes = new Map(AI_LESSONS.map((lesson) => [lesson.id, lesson.minutes]));
const level = new Map([...AI_TASKS, ...BANK_CARDS].map((task) => [task.id, task.difficulty]));
const problem = { easy: 15, medium: 30, hard: 48 };
const file = new URL("../../shared/src/ai.ts", import.meta.url);
let text = readFileSync(file, "utf8");
for (const course of AI_COURSES) {
  let total = 0;
  for (const module of course.levels.flatMap((entry) => entry.modules)) {
    for (const id of module.lessonIds) total += minutes.get(id) ?? 0;
    for (const id of module.taskIds) total += problem[level.get(id) ?? "medium"];
  }
  text = text.replace(
    new RegExp(`(\\n  ${course.id}: \\{[\\s\\S]*?hours: )\\d+`),
    (_, before: string) => `${before}${Math.round(total / 60)}`,
  );
}
writeFileSync(file, text);
