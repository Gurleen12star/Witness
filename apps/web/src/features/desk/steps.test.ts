import { DESK_COURSES } from "@witness/content";
import { describe, expect, it } from "vitest";
import { moduleProgress, partOf, partsOf, stepsOf } from "./steps";

const none = { lessons: new Set<string>(), tasks: new Set<string>() };
const module = (id: string) => {
  const found = DESK_COURSES.flatMap((c) => c.levels.flatMap((l) => l.modules)).find(
    (m) => m.id === id,
  );
  if (!found) throw new Error(id);
  return found;
};

describe("the parts of a module", () => {
  it("go from theory to lab, questions and tasks, and lose no step", () => {
    const agents = module("ai-agt-13");
    const parts = partsOf(agents, none);
    expect(parts.map((part) => part.id)).toEqual(["theory", "lab", "questions", "tasks"]);
    expect(parts.flatMap((part) => part.steps)).toHaveLength(stepsOf(agents).length);
    expect(parts.at(-1)?.steps).toHaveLength(3);
  });
  it("know a lab and a check by their ids", () => {
    expect(partOf({ kind: "lesson", id: "ai-agt-13-lab" })).toBe("lab");
    expect(partOf({ kind: "lesson", id: "ai-agt-13-check" })).toBe("questions");
    expect(partOf({ kind: "task", id: "pb-x" })).toBe("tasks");
  });
  it("point at the first step that isn't done", () => {
    const agents = module("ai-agt-13");
    const [first, second] = stepsOf(agents);
    expect(moduleProgress(agents, none).next).toEqual(first);
    const one = { ...none, lessons: new Set([first?.id ?? ""]) };
    expect(moduleProgress(agents, one)).toMatchObject({ finished: 1, next: second });
  });
});
