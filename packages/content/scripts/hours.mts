import { readFileSync, writeFileSync } from "node:fs";
import { DESK_COURSES, DESK_LESSONS } from "../src/desk/index.js";
import { DESK_TASK_CARDS } from "../src/desk/generated/cards.js";
import { BANK_CARDS } from "../src/desk/bank/cards.js";

/** Sets each course's hours in packages/shared from what's really in it: run after new content. */
const minutes = new Map(DESK_LESSONS.map((lesson) => [lesson.id, lesson.minutes]));
const level = new Map(
  [...DESK_TASK_CARDS, ...BANK_CARDS].map((task) => [task.id, task.difficulty]),
);
const problem = { easy: 15, medium: 30, hard: 48 };
const file = new URL("../../shared/src/desk/courses.ts", import.meta.url);
let text = readFileSync(file, "utf8");
for (const course of DESK_COURSES) {
  // Structures and algorithms are learned by solving: about sixteen problems of each set.
  let total = course.id.startsWith("dsa_") ? 8 * 60 : 0;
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
