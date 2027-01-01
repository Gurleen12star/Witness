import { describe, expect, it } from "vitest";
import { nameOfCode } from "./code-name";

describe("what a code block is called", () => {
  it.each([
    ['GET /add?a=2&b=3  →  { "sum": 5 }', "HTTP"],
    ["X-Content-Type-Options: nosniff\nX-Frame-Options: DENY", "HTTP"],
    ['{ "message": "Hello" }', "JSON"],
    ['{\n  name: "Asha",\n  marks: 91\n}', "Document"],
    ["FROM node:22-slim\nWORKDIR /app", "Dockerfile"],
    ["1. Every student in Pune gets 5 more marks.", "Example"],
    ["const total = 5;", "JavaScript"],
    ["label: for (const x of rows) {}", "JavaScript"],
    ['{ path: "students/:id", component: Student }', "JavaScript"],
  ])("%s", (code, name) => expect(nameOfCode(code, "javascript")).toBe(name));

  it("leaves the other languages alone", () => {
    expect(nameOfCode("GET /x", "python")).toBe("Python");
  });
});
