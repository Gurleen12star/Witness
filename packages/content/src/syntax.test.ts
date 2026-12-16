import { describe, expect, it } from "vitest";
import { TASKS } from "./index.js";
import { checkLogic, syntaxFor } from "./syntax.js";

describe("syntax first", () => {
  it("has cards for every language a task is written in", () => {
    for (const language of new Set(TASKS.map((task) => task.language))) {
      const sheets = syntaxFor(language);
      expect(sheets.length, language).toBeGreaterThan(0);
      for (const card of sheets.flatMap((sheet) => sheet.cards)) {
        expect(card.code.length).toBeGreaterThan(5);
        expect(card.note.length).toBeLessThan(90);
      }
    }
  });

  it("adds CSS cards to HTML tasks that have a stylesheet", () => {
    expect(syntaxFor("html", ["index.html", "style.css"]).map((s) => s.language)).toEqual([
      "HTML",
      "CSS",
    ]);
  });
});

describe("logic first", () => {
  it("checks a student's steps for the parts good steps have", () => {
    const weak = checkLogic(["add them"], "Sum every number in a list");
    expect(weak.every((check) => !check.ok || check.label === "Thinks about edge cases")).toBe(
      true,
    );
    const good = checkLogic(
      [
        "Read the list of numbers",
        "If the list is empty, the answer is 0",
        "Go through each number and add it to a total",
        "Return the total",
      ],
      "Sum every number in a list",
    );
    expect(good.every((check) => check.ok)).toBe(true);
    expect(good.map((check) => check.label)).toContain("Repeats over the items");
  });
});
