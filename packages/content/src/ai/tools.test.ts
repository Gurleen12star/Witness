import { describe, expect, it } from "vitest";
import { AI_COURSES } from "./index.js";
import { AI_TOOL_GROUPS, AI_TOOLS, aiTool } from "./tools.js";

describe("the tools to learn by name", () => {
  const modules = new Map(
    AI_COURSES.flatMap((course) => course.levels.flatMap((level) => level.modules)).map((m) => [
      m.id,
      m,
    ]),
  );
  it("point at modules that exist and can be opened", () => {
    for (const tool of AI_TOOLS)
      for (const id of tool.modules) expect(modules.get(id)?.ready, `${tool.id}: ${id}`).toBe(true);
  });
  it("have ids and names of their own, no module twice, and a group", () => {
    expect(new Set(AI_TOOLS.map((t) => t.id)).size).toBe(AI_TOOLS.length);
    expect(new Set(AI_TOOLS.map((t) => t.name)).size).toBe(AI_TOOLS.length);
    for (const tool of AI_TOOLS) {
      expect(tool.id).toMatch(/^[a-z0-9-]+$/);
      expect(new Set(tool.modules).size, tool.id).toBe(tool.modules.length);
    }
    for (const group of AI_TOOL_GROUPS)
      expect(AI_TOOLS.some((tool) => tool.group === group.id)).toBe(true);
  });
  it("include the ones students ask for", () => {
    for (const id of ["python", "langchain", "langgraph", "mcp"]) expect(aiTool(id)).toBeDefined();
    expect(aiTool("cobol")).toBeUndefined();
  });
});
