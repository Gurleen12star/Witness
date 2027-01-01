import { addDays, dayOf } from "@witness/content";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  answerCard,
  comingDays,
  dropCard,
  dueNow,
  learnedCount,
  loadRevision,
  readRevision,
  rememberQuestion,
  rememberTask,
} from "./store";

const QUESTION = { id: "q1", question: "1 + 1?", options: ["2", "3"], answer: 0, why: "Count." };
const start = new Date("2027-01-01T06:00:00Z");
const later = (days: number) => vi.setSystemTime(new Date(start.getTime() + days * 86_400_000));

describe("the daily revision", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(start);
    window.history.replaceState(null, "", "/ai/?tab=learn&lesson=x");
  });
  afterEach(() => vi.useRealTimers());

  it("brings a wrong answer back tomorrow, and remembers where it was", () => {
    rememberQuestion(QUESTION);
    rememberQuestion(QUESTION);
    const card = loadRevision().cards["q1"];
    expect(card).toMatchObject({
      misses: 1,
      step: 0,
      due: "2027-01-02",
      page: "ai",
      query: "?tab=learn&lesson=x",
    });
    expect(dueNow(loadRevision())).toEqual([]);
    later(1);
    expect(dueNow(loadRevision()).map((entry) => entry.id)).toEqual(["q1"]);
  });
  it("waits 1, 3, 7 and 21 days, and is learned after four right answers", () => {
    rememberQuestion(QUESTION);
    const days: number[] = [];
    let now = 0;
    for (let round = 0; round < 4; round++) {
      const due = loadRevision().cards["q1"]?.due ?? "";
      while (dayOf(new Date(start.getTime() + now * 86_400_000)) < due) now += 1;
      days.push(now);
      later(now);
      answerCard("q1", true);
    }
    expect(days).toEqual([1, 4, 11, 32]);
    expect(learnedCount(loadRevision())).toBe(1);
    expect(dueNow(loadRevision(), addDays("2027-01-01", 400))).toEqual([]);
  });
  it("starts again after a wrong answer", () => {
    rememberQuestion(QUESTION);
    later(1);
    answerCard("q1", true);
    later(4);
    answerCard("q1", false);
    expect(loadRevision().cards["q1"]).toMatchObject({ step: 0, misses: 2, due: "2027-01-06" });
    expect(loadRevision().days).toEqual({ "2027-01-02": 1, "2027-01-05": 1 });
  });
  it("brings a failed task back, and moves it on when it's solved", () => {
    rememberTask("t1", "Two Sum", true);
    expect(loadRevision().cards).toEqual({});
    rememberTask("t1", "Two Sum", false);
    rememberTask("t1", "Two Sum", false);
    expect(loadRevision().cards["t1"]).toMatchObject({
      kind: "task",
      misses: 1,
      due: "2027-01-02",
    });
    rememberTask("t1", "Two Sum", true);
    expect(loadRevision().cards["t1"]).toMatchObject({ step: 1, due: "2027-01-04" });
  });
  it("counts what comes on each day, with everything late on today", () => {
    rememberQuestion(QUESTION);
    rememberTask("t1", "Two Sum", false);
    later(3);
    rememberQuestion({ ...QUESTION, id: "q2" });
    expect(comingDays(loadRevision(), 3).map((entry) => entry.count)).toEqual([2, 1, 0]);
    expect(dropCard("t1").cards["t1"]?.done).toBe(true);
    expect(comingDays(loadRevision(), 3).map((entry) => entry.count)).toEqual([1, 1, 0]);
  });
  it("ignores what isn't a card", () => {
    expect(readRevision("nonsense")).toEqual({ cards: {}, days: {} });
    expect(
      readRevision('{"cards":{"a":{"kind":"question","due":"x"},"b":7},"days":{"d":"x"}}'),
    ).toEqual({
      cards: {},
      days: {},
    });
  });
  it("never grows past what a notebook holds", () => {
    const long = { ...QUESTION, question: "x".repeat(700), why: "y".repeat(300) };
    for (let i = 0; i < 300; i++) rememberQuestion({ ...long, id: `q${String(i)}` });
    expect(Object.keys(loadRevision().cards)).toHaveLength(250);
    expect((localStorage.getItem("witness-revision") ?? "").length).toBeLessThan(300_000 * 1.25);
  });
});
