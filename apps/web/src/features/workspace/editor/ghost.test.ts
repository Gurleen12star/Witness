import { describe, expect, it } from "vitest";
import { ghostFor, referenceLines } from "./ghost";

const refs = referenceLines([
  "const marks = [72, 85, 91];\nlet total = 0;\nfor (const mark of marks) {\n  total = total + mark;\n}\nconsole.log(total);",
]);

const ask = (before: string, previous: string | null = null, language = "javascript" as const) =>
  ghostFor({ language, before, after: "", previous, references: refs });

describe("ghostFor", () => {
  it("finishes a line from the lesson's examples", () => {
    expect(ask("const ma")).toBe("rks = [72, 85, 91];");
    expect(ask("  total = ")).toBe("total + mark;");
  });
  it("offers the example's next line on an empty line", () => {
    expect(ask("", "let total = 0;")).toBe("for (const mark of marks) {");
  });
  it("closes brackets by rule when the examples don't match", () => {
    expect(ask("if (x > 3")).toBe(") {");
    expect(ask("console.log(name")).toBe(");");
    expect(ask("let name")).toBe(" = ");
  });
  it("closes an HTML tag and ends a CSS declaration", () => {
    expect(
      ghostFor({ language: "html", before: "<p>Hello", after: "", previous: null, references: [] }),
    ).toBe("</p>");
    expect(
      ghostFor({ language: "html", before: "<img src", after: "", previous: null, references: [] }),
    ).toBeNull();
    expect(
      ghostFor({
        language: "css",
        before: "  color: red",
        after: "",
        previous: null,
        references: [],
      }),
    ).toBe(";");
  });
  it("adds Python's colon and closes its brackets", () => {
    const py = (before: string) =>
      ghostFor({ language: "python", before, after: "", previous: null, references: [] });
    expect(py("def area(w, h)")).toBe(":");
    expect(py("print(total")).toBe(")");
    expect(py("x = 3")).toBeNull();
  });
  it("offers nothing with text after the cursor, or on a blank start", () => {
    expect(
      ghostFor({
        language: "javascript",
        before: "const ma",
        after: "x",
        previous: null,
        references: refs,
      }),
    ).toBeNull();
    expect(ask("")).toBeNull();
  });
  it("stops short of what the editor closed after the cursor", () => {
    const html = referenceLines(["<h1>Hello, world</h1>"]);
    expect(
      ghostFor({
        language: "html",
        before: "<h1>He",
        after: "</h1>",
        previous: null,
        references: html,
      }),
    ).toBe("llo, world");
    expect(
      ghostFor({
        language: "javascript",
        before: "console.log(to",
        after: ")",
        previous: null,
        references: refs,
      }),
    ).toBe("tal");
    expect(
      ghostFor({
        language: "javascript",
        before: "if (x",
        after: ")",
        previous: null,
        references: [],
      }),
    ).toBeNull();
  });
  it("ignores brackets inside strings", () => {
    expect(ask('console.log("(")')).toBeNull();
  });
});
