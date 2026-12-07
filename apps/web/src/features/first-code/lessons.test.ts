import { describe, expect, it } from "vitest";
import { levels, runCity, runGreeting, runMarks, runTodo, TODO_HINTS } from "./lessons";

describe("first-code levels", () => {
  it("has four levels, each a different way of learning, with a meaning for every line", () => {
    expect(levels.map((level) => level.approach)).toEqual([
      "Change one thing",
      "Fill in the blank",
      "Predict, then run",
      "Finish the TODO",
    ]);
    for (const level of levels) {
      for (const line of level.lines) expect(line.meaning.length).toBeGreaterThan(10);
    }
  });

  it("level 1: shows whatever name is typed, and nudges past the default", () => {
    expect(runGreeting("Gurleen")).toMatchObject({
      outcome: "correct",
      output: ["Hello, Gurleen"],
    });
    expect(runGreeting("world").outcome).toBe("almost");
    expect(runGreeting("  ").outcome).toBe("almost");
  });

  it("level 2: text needs quotes, with the real Python error when they are missing", () => {
    expect(runCity('"Delhi"')).toMatchObject({
      outcome: "correct",
      output: ["Aman lives in Delhi"],
    });
    expect(runCity("'Pune'").output).toEqual(["Aman lives in Pune"]);
    expect(runCity("Delhi").output[0]).toBe("NameError: name 'Delhi' is not defined");
    expect(runCity("110001").output[0]).toMatch(/TypeError/);
    expect(runCity("").output[0]).toMatch(/SyntaxError/);
  });

  it("level 3: 40 or more passes", () => {
    expect(runMarks(35)).toEqual({ pass: false, line: 5, output: "Try again" });
    expect(runMarks(40)).toEqual({ pass: true, line: 3, output: "Pass" });
  });

  it("level 4: accepts the ways a beginner might greet each friend", () => {
    for (const line of [
      TODO_HINTS[2],
      'print("Hi", friend)',
      'print(f"Hi {friend}")',
      "print('Hi ' + friend)",
    ]) {
      expect(runTodo(line).outcome, line).toBe("correct");
    }
    expect(runTodo(TODO_HINTS[2]).output).toEqual(["Hi Riya", "Hi Kabir", "Hi Zoya"]);
  });

  it("level 4: explains the classic loop mistakes", () => {
    expect(runTodo("print(friend)").outcome).toBe("almost");
    expect(runTodo('print("Hi " + "friend")').output).toEqual([
      "Hi friend",
      "Hi friend",
      "Hi friend",
    ]);
    expect(runTodo("print(friends)").note).toMatch(/whole list/);
    expect(runTodo('print("Hi " + friends)').output[0]).toMatch(/TypeError/);
    expect(runTodo("").output[0]).toMatch(/IndentationError/);
  });
});
