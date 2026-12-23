import { describe, expect, it } from "vitest";
import {
  askAssistant,
  askClient,
  reviewBoard,
  scoreSim,
  SIM_PARTS,
  SIM_PROPOSAL_PARTS,
  type Board,
  type SimWork,
} from "./sim.js";

const best: SimWork = {
  tests: { passed: 10, total: 10 },
  board: 1,
  prompts: ["Plan the agent loop with a step limit before you write any code"],
  plannedFirst: true,
  decisions: [
    { id: "a", kept: true, flawed: false },
    { id: "b", kept: false, flawed: true },
  ],
  testedAfterKeeping: true,
  ownTests: 3,
  tried: 2,
  defence: { score: 6, max: 6 },
  factsFound: 3,
  factsTotal: 5,
};

describe("scoring a simulation", () => {
  it("adds up to 100, with and without code", () => {
    expect(Object.values(SIM_PARTS).reduce<number>((a, b) => a + b, 0)).toBe(100);
    expect(Object.values(SIM_PROPOSAL_PARTS).reduce<number>((a, b) => a + b, 0)).toBe(100);
    expect(scoreSim(best)).toMatchObject({ total: 100, decision: "strong_hire" });
    expect(scoreSim({ ...best, proposal: { score: 9, max: 9 } }).total).toBe(100);
  });

  it("never calls broken code a hire", () => {
    expect(scoreSim({ ...best, tests: { passed: 4, total: 10 } }).decision).toBe("not_yet");
    expect(scoreSim({ ...best, tests: { passed: 7, total: 10 } }).decision).toBe("borderline");
  });

  it("takes marks for keeping the assistant's wrong change, and says so", () => {
    const kept = scoreSim({ ...best, decisions: [{ id: "b", kept: true, flawed: true }] });
    const part = kept.parts.find((p) => p.id === "checking");
    expect(part?.points).toBeLessThan(SIM_PARTS.checking / 2);
    expect(part?.note).toMatch(/kept a change that was wrong/);
  });

  it("lets a student work without the assistant", () => {
    const alone = scoreSim({ ...best, prompts: [], plannedFirst: false, decisions: [] });
    expect(alone.total).toBeGreaterThanOrEqual(85);
  });

  it("gives an empty round nothing, without dividing by zero", () => {
    const none = scoreSim({
      tests: { passed: 0, total: 0 },
      board: 0,
      prompts: [],
      plannedFirst: false,
      decisions: [],
      testedAfterKeeping: false,
      ownTests: 0,
      tried: 0,
      defence: { score: 0, max: 0 },
      factsFound: 0,
      factsTotal: 0,
    });
    expect(none).toMatchObject({ total: 0, decision: "not_yet" });
  });
});

describe("reviewing a whiteboard", () => {
  const needs = [
    { label: "The model", kinds: ["model" as const], any: [], why: "It decides." },
    { label: "A step limit", kinds: [], any: ["limit", "max steps"], why: "It stops loops." },
  ];
  const board: Board = {
    nodes: [
      { id: "1", kind: "user", text: "Customer", x: 0, y: 0 },
      { id: "2", kind: "model", text: "LLM", x: 0, y: 0 },
      { id: "3", kind: "check", text: "Max steps: 6", x: 0, y: 0 },
    ],
    edges: [
      { id: "a", from: "1", to: "2" },
      { id: "b", from: "2", to: "3" },
    ],
  };
  it("finds parts by kind or by words", () => {
    expect(reviewBoard(board, needs)).toMatchObject({ share: 1, loose: [] });
  });
  it("names boxes that connect to nothing", () => {
    const review = reviewBoard({ ...board, edges: board.edges.slice(0, 1) }, needs);
    expect(review.loose).toEqual(["Max steps: 6"]);
    expect(review.share).toBeLessThan(1);
  });
  it("gives an empty board nothing", () => {
    expect(reviewBoard({ nodes: [], edges: [] }, needs).share).toBe(0);
  });
});

describe("the client and the assistant", () => {
  const facts = [
    { topic: "Limit", any: ["how much", "limit", "maximum"], answer: "Up to 500 rupees." },
    { topic: "Fraud", any: ["fraud", "cheat"], answer: "Two customers claimed 40 times." },
  ];
  it("tells a fact only when asked about it", () => {
    expect(askClient("What is the maximum refund?", facts)).toEqual({
      answer: "Up to 500 rupees.",
      topic: "Limit",
    });
    expect(askClient("Tell me everything please", facts).topic).toBeNull();
    expect(askClient("", facts).topic).toBeNull();
  });
  it("answers about the repo, or says what it can do", () => {
    const assistant = { ask: [{ any: ["tools"], answer: "tools.py" }], plan: [], changes: [] };
    expect(askAssistant("where are the tools", assistant)).toBe("tools.py");
    expect(askAssistant("hmm", assistant)).toMatch(/explain any file/);
  });
});
