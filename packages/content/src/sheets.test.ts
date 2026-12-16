import type { Stack } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { PRACTICE } from "./practice/index.js";
import { companySheets, SHEETS, sheetsFor } from "./sheets.js";

const stacks: Stack[] = [
  { frontend: "react", backend: "node_express", database: "postgresql" },
  { frontend: "angular", backend: "spring_boot", database: "mysql" },
  { frontend: "vue", backend: "django", database: "mongodb" },
  { frontend: "nextjs", backend: "go", database: "postgresql" },
  { frontend: "react", backend: "aspnet", database: "mysql" },
  { frontend: "vue", backend: "fastapi", database: "mongodb" },
];

describe("sheets", () => {
  it("fill every series, grind and OA sheet for every stack, with no problem twice", () => {
    for (const stack of stacks) {
      const sheets = sheetsFor(stack, PRACTICE);
      for (const spec of SHEETS) {
        const sheet = sheets.find((entry) => entry.id === spec.id);
        expect(sheet, `${spec.id} for ${stack.backend}`).toBeDefined();
        expect(sheet!.sections.length).toBe(spec.sections.length);
        const ids = sheet!.sections.flatMap((section) => section.problems.map((p) => p.id));
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBeGreaterThanOrEqual(spec.sections.length * 2);
      }
    }
  });

  it("draw DSA from the back end's language and queries from the database", () => {
    const sheet = sheetsFor(stacks[1]!, PRACTICE).find((entry) => entry.id === "placement_series")!;
    const courses = new Set(sheet.sections.flatMap((s) => s.problems.map((p) => p.courseId)));
    expect([...courses].sort()).toEqual(["mysql", "spring_boot"]);
    const node = sheetsFor(stacks[0]!, PRACTICE).find((entry) => entry.id === "placement_series")!;
    expect(node.sections[0]!.problems.every((p) => p.courseId === "javascript")).toBe(true);
  });

  it("are the same every time", () => {
    expect(sheetsFor(stacks[2]!, PRACTICE)).toEqual(sheetsFor(stacks[2]!, PRACTICE));
  });

  it("list only reported problems on company sheets, each with its source", () => {
    const sheets = companySheets(PRACTICE);
    expect(sheets.map((sheet) => sheet.title)).toContain("Reported at Amazon");
    for (const sheet of sheets) {
      for (const problem of sheet.sections[0]!.problems) {
        expect(sheet.sources?.[problem.id]?.length, problem.id).toBeGreaterThan(0);
      }
    }
  });
});
