import { loadFoundryTask } from "@witness/content/foundry";
import { describe, expect, it } from "vitest";
import { BRIEFS, ROUND_TASKS } from "./briefs";

describe("the coding round's problems", () => {
  it.each(Object.entries(BRIEFS))("%s still has the examples its brief explains", async (id, b) => {
    const task = await loadFoundryTask(id);
    expect(task?.examples.map((entry) => entry.output)).toEqual(b.out);
    expect(b.why).toHaveLength(b.out.length);
    expect(task?.solve).toBeDefined();
    expect(task?.statement.some((block) => block.type === "list")).toBe(true);
  });
  it("draws only problems that have a brief", () => {
    for (const id of Object.values(ROUND_TASKS).flat()) expect(BRIEFS).toHaveProperty([id]);
  });
});
