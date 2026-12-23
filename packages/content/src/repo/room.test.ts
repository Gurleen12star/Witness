import { describe, expect, it } from "vitest";
import { markWritten, placeChange, reviewBoard } from "@witness/shared";
import { REPO_ROUNDS } from "./rounds.js";
import { repoRoom } from "./room.js";

/** Every repo round's room: complete, marking its own model answers in full, with help that fits. */
describe("the rooms of the repo rounds", () => {
  it("exist for every round, and for nothing else", () => {
    for (const round of REPO_ROUNDS) expect(repoRoom(round.taskId), round.id).toBeDefined();
    expect(repoRoom("r-nothing")).toBeUndefined();
  });
  // One room of each kind and company would be 300; every kind with several companies says as much.
  for (const { taskId, id } of REPO_ROUNDS.filter((_, i) => i < 3 || i % 7 === 0)) {
    it(`${id} is complete and helps in the right place`, () => {
      const room = repoRoom(taskId);
      if (!room?.task) throw new Error("no room");
      const { round, task } = room;
      expect(round.id).toBe(taskId);
      expect(round.stack).toBe("node");
      expect(round.question.story.length).toBeGreaterThanOrEqual(2);
      expect(round.question.must.length).toBeGreaterThanOrEqual(3);
      expect(round.question.client.length).toBeGreaterThanOrEqual(2);
      expect(round.defend.length).toBeGreaterThanOrEqual(2);
      const { story, must, goals } = round.question;
      expect([...story, ...must, ...goals, round.hook, round.title].join(" ")).not.toMatch(
        /undefined|\[object|NaN/,
      );
      const board = reviewBoard(round.board.model, round.board.needs);
      expect([board.loose, board.needs.filter((need) => !need.found)], "board").toEqual([[], []]);
      for (const item of round.defend)
        expect(
          markWritten(item.model, item.points).points.filter((point) => !point.found),
          item.question,
        ).toEqual([]);
      for (const file of round.write) expect(task.starter[file], file).toBeDefined();
      expect(round.assistant.changes.some((change) => change.flaw)).toBe(true);
      expect(round.assistant.changes.some((change) => !change.flaw)).toBe(true);
      for (const change of round.assistant.changes) {
        const placed = placeChange(task.starter[change.file] ?? "", change);
        expect(placed.how, change.title).toBe("replaced");
        // It has to be a program still: parsed as the body of a function, never run.
        expect(
          () => new Function("require", "module", placed.after),
          `${change.title}\n${placed.after}`,
        ).not.toThrow();
      }
    });
  }
});
