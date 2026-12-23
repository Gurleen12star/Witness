import { getSimPrivate, getSimRound, getSimTask } from "@witness/content/sims/private";
import { STACK_CARDS } from "@witness/content";
import { markWritten, placeChange, reviewBoard } from "@witness/shared";
import { transform } from "sucrase";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";

/** Every stack round, whole: its answer passes, its starter doesn't, and its room is complete. */
describe.each(STACK_CARDS.map((card) => card.id))("%s", (id) => {
  const task = getSimTask(id);
  const secret = getSimPrivate(id);
  const round = getSimRound(id);
  if (!task || !secret || !round) throw new Error(id);

  it("is solved by its reference answer", async () => {
    const results = await quickjsGrader.grade(
      secret.solution,
      [...task.visibleChecks, ...secret.hiddenChecks],
      task.language,
    );
    expect(results).toHaveLength(task.visibleChecks.length + secret.hiddenChecks.length);
    expect(results.filter((result) => !result.passed)).toEqual([]);
  }, 60_000);

  it("isn't solved by what's handed over", async () => {
    const results = await quickjsGrader.grade(task.starter, task.visibleChecks, task.language);
    expect(results.some((result) => !result.passed)).toBe(true);
  }, 60_000);

  it("has a complete room", () => {
    const text = JSON.stringify([round, task]);
    expect(text).not.toMatch(/\[object|NaN|\$\{/);
    const board = reviewBoard(round.board.model, round.board.needs);
    expect([board.loose, board.needs.filter((need) => !need.found)]).toEqual([[], []]);
    for (const item of round.defend)
      expect(
        markWritten(item.model, item.points).points.filter((point) => !point.found),
        item.question,
      ).toEqual([]);
    for (const path of round.write) expect(task.starter[path], path).toBeDefined();
    // Only the files that may be changed differ in the answer.
    for (const [path, code] of Object.entries(secret.solution))
      if (task.starter[path] !== code) expect(round.write).toContain(path);
    expect(round.assistant.changes.some((change) => change.flaw)).toBe(true);
    expect(round.assistant.changes.some((change) => !change.flaw)).toBe(true);
    for (const change of round.assistant.changes) {
      const placed = placeChange(task.starter[change.file] ?? "", change);
      expect(placed.how, change.title).toBe("replaced");
      expect(
        () => transform(placed.after, { transforms: ["jsx", "imports"] }),
        `${change.title}\n${placed.after}`,
      ).not.toThrow();
    }
  });
});
