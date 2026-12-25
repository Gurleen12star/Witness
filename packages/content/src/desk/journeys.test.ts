import { describe, expect, it } from "vitest";
import { BANK_CARDS } from "./bank/cards.js";
import { DESK_COURSES } from "./generated/cards.js";
import { COMPANY_SHEETS } from "./interview.js";
import { DESK_HIRING } from "./journeys.js";

describe("the AI hiring journeys", () => {
  const problems = new Set(BANK_CARDS.map((card) => card.id));
  const courses = new Set<string>(DESK_COURSES.map((course) => course.id));

  it("has one for every company, each with its own id", () => {
    expect(DESK_HIRING).toHaveLength(COMPANY_SHEETS.length);
    expect(new Set(DESK_HIRING.map((journey) => journey.id)).size).toBe(DESK_HIRING.length);
  });

  it.each(DESK_HIRING)("$id: real rounds, real problems, enough questions", (journey) => {
    expect(journey.rounds[0]?.kind).toBe("oa");
    expect(journey.rounds.length).toBeGreaterThanOrEqual(4);
    for (const round of journey.rounds) {
      if (["oa", "repo", "project"].includes(round.kind)) continue;
      expect(round.prompts?.length, round.title).toBe(5);
      expect(new Set(round.prompts).size, round.title).toBe(5);
    }
    expect(new Set(journey.oa.practice).size).toBe(6);
    for (const id of journey.oa.practice) expect(problems.has(id), id).toBe(true);
    for (const skill of journey.skills)
      if (skill.course) expect(courses.has(skill.course), skill.course).toBe(true);
    expect(journey.oa.testId).toMatch(/^placement-([1-9]|[1-3]\d|40)$/);
  });
});
