import { describe, expect, it } from "vitest";
import { DESK_COURSES } from "./index.js";
import { DESK_TOOL_GROUPS, DESK_TOOLS, aiTool } from "./tools.js";

describe("the tools to learn by name", () => {
  const modules = new Map(
    DESK_COURSES.flatMap((course) => course.levels.flatMap((level) => level.modules)).map((m) => [
      m.id,
      m,
    ]),
  );
  it("point at modules that exist and can be opened", () => {
    for (const tool of DESK_TOOLS)
      for (const id of tool.modules) expect(modules.get(id)?.ready, `${tool.id}: ${id}`).toBe(true);
  });
  it("have ids and names of their own, no module twice, and a group", () => {
    expect(new Set(DESK_TOOLS.map((t) => t.id)).size).toBe(DESK_TOOLS.length);
    expect(new Set(DESK_TOOLS.map((t) => t.name)).size).toBe(DESK_TOOLS.length);
    for (const tool of DESK_TOOLS) {
      expect(tool.id).toMatch(/^[a-z0-9-]+$/);
      expect(new Set(tool.modules).size, tool.id).toBe(tool.modules.length);
    }
    for (const group of DESK_TOOL_GROUPS)
      expect(DESK_TOOLS.some((tool) => tool.group === group.id)).toBe(true);
  });
  it("include the ones students ask for", () => {
    for (const id of ["python", "langchain", "langgraph", "mcp"]) expect(aiTool(id)).toBeDefined();
    expect(aiTool("cobol")).toBeUndefined();
  });
});
