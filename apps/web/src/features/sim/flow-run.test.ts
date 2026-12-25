import type { Board } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { runBoard } from "./flow-run";

const board: Board = {
  nodes: [
    { id: "u", kind: "user", text: "Browser", x: 0, y: 0 },
    { id: "lb", kind: "app", text: "Load balancer", x: 1, y: 0 },
    { id: "s", kind: "app", text: "API server", x: 2, y: 0 },
    { id: "c", kind: "memory", text: "Redis cache", x: 3, y: 0 },
    { id: "d", kind: "data", text: "Database", x: 3, y: 1 },
    { id: "x", kind: "data", text: "Old backup", x: 9, y: 9 },
  ],
  edges: [
    { id: "1", from: "u", to: "lb" },
    { id: "2", from: "lb", to: "s" },
    { id: "3", from: "s", to: "c", head: "both" },
    { id: "4", from: "s", to: "d", label: "on a miss" },
  ],
};

describe("runBoard", () => {
  it("follows the arrows from the user, and answers where an arrow has two ends", () => {
    const run = runBoard(board);
    expect(run.steps.map((step) => `${step.from}>${step.to}`)).toEqual([
      "u>lb",
      "lb>s",
      "s>c",
      "c>s",
      "s>d",
    ]);
    expect(run.steps[0]?.text).toContain("picks a server");
    expect(run.steps[4]?.text).toContain("(on a miss)");
    expect(run.missed).toEqual(["Old backup"]);
    expect(run.single).toEqual(["Load balancer", "API server"]);
  });
  it("shows where it stops when a part is off", () => {
    const run = runBoard(board, "s");
    expect(run.steps.map((step) => step.to)).toEqual(["lb", "s"]);
    expect(run.steps[1]?.text).toContain("nothing answers");
  });
  it("ends on a circle and says so on an empty board", () => {
    const circle: Board = {
      nodes: board.nodes.slice(0, 2),
      edges: [
        { id: "a", from: "u", to: "lb" },
        { id: "b", from: "lb", to: "u" },
      ],
    };
    expect(runBoard(circle).steps).toHaveLength(2);
    expect(runBoard({ nodes: [], edges: [] }).end).toMatch(/Nothing moves yet/);
  });
});
