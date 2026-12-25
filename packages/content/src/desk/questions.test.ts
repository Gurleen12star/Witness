import { DESK_COURSE_IDS } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { BANK_CARDS } from "./bank/cards.js";
import { QUESTION_COUNTS } from "./generated/question-counts.js";
import { FAMILIES } from "../foundry/families/index.js";
import { DESK_COURSES } from "./index.js";
import { courseQuestions } from "./questions.js";

describe("the questions of a course", () => {
  it("are counted right, have ids of their own and an answer among their options", async () => {
    const seen = new Set<string>();
    for (const id of DESK_COURSE_IDS) {
      const all = await courseQuestions(id);
      expect(all.length, `${id}: run \`pnpm gen:desk\``).toBe(QUESTION_COUNTS[id]);
      for (const { id: question, block } of all) {
        expect(seen.has(question), question).toBe(false);
        seen.add(question);
        if (block.type === "check") {
          expect(block.options[block.answer], question).toBeTruthy();
          expect(new Set(block.options).size, question).toBe(block.options.length);
        }
      }
    }
  });
  it("and every practice card has forty problems or more", () => {
    const made: Record<string, number> = {};
    for (const family of FAMILIES)
      made[family.course] = (made[family.course] ?? 0) + family.make().length;
    for (const course of DESK_COURSES) {
      const id = course.id as keyof typeof QUESTION_COUNTS;
      const own = new Set(
        [
          ...course.levels.flatMap((level) => level.modules).flatMap((module) => module.taskIds),
          ...BANK_CARDS.filter((card) => card.course === id).map((card) => card.id),
        ].filter((problem) => !problem.startsWith("pf-")),
      );
      const problems = own.size + (made[id] ?? 0);
      expect(problems, id).toBeGreaterThanOrEqual(40);
      expect(problems + QUESTION_COUNTS[id], id).toBeGreaterThanOrEqual(90);
      // What we promise for the four subjects every interview asks.
      if (["os", "oop", "cn", "dbms"].includes(id))
        expect(problems >= 100 || QUESTION_COUNTS[id] >= 200, id).toBe(true);
    }
  });
});
