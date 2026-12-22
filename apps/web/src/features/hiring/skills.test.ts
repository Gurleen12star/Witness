import { describe, expect, it } from "vitest";
import { HIRING } from "@witness/content";
import { practisedBy } from "./skills";

describe("practisedBy", () => {
  it("credits the round that practises a skill with no course", () => {
    expect(practisedBy({ name: "Working in a codebase", why: "The codebase round" })).toBe(
      "in the repo round",
    );
    expect(practisedBy({ name: "Telling a story with STAR", why: "Bar raiser" })).toBe(
      "in Witty's mock interviews",
    );
    expect(practisedBy({ name: "Explaining your project", why: "Deep dive" })).toBe(
      "in the project interview",
    );
    expect(practisedBy({ name: "Logic and puzzles", why: "Written rounds" })).toBeNull();
    expect(practisedBy({ name: "React", why: "UI", course: "react" })).toBeNull();
  });
  it("leaves every journey with at least one skill practised here", () => {
    for (const journey of HIRING)
      expect(journey.skills.some((skill) => skill.course || practisedBy(skill))).toBe(true);
  });
});
