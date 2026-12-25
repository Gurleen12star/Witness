import { beforeEach, describe, expect, it } from "vitest";
import {
  answeredIn,
  clearQuestions,
  loadQuestions,
  noteQuestion,
  readQuestions,
} from "./questions-store";

beforeEach(() => localStorage.clear());

describe("answered questions", () => {
  it("survive anything in storage", () => {
    for (const raw of [null, "", "{", "5", "null", "[]", '{"ml":4}'])
      expect(Object.keys(readQuestions(raw)).length).toBe(0);
    expect(
      readQuestions('{"ml":{"a":{"done":true,"misses":2},"b":{"done":1,"misses":0},"c":null}}'),
    ).toEqual({ ml: { a: { done: true, misses: 2 } } });
  });
  it("remember a miss, and stay done", () => {
    noteQuestion("ml", "a", false);
    expect(loadQuestions()).toEqual({ ml: { a: { done: false, misses: 1 } } });
    noteQuestion("ml", "a", true);
    noteQuestion("ml", "b", false);
    noteQuestion("dl", "c", true);
    expect(loadQuestions()["ml"]).toEqual({
      a: { done: true, misses: 1 },
      b: { done: false, misses: 1 },
    });
    expect(answeredIn(loadQuestions(), "ml", 60)).toBe(1);
    expect(answeredIn(loadQuestions(), "ml", 0)).toBe(0);
    expect(clearQuestions("ml")).toEqual({ dl: { c: { done: true, misses: 0 } } });
  });
});
