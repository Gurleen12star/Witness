import { describe, expect, it } from "vitest";
import { explainLine, outlineOf } from "./lines.js";
import { languagesOf, librariesOf, projectLine, projectViva } from "./viva.js";
import { markWritten } from "./written.js";

const files = {
  "shop/package.json": JSON.stringify({
    dependencies: { express: "4", mongoose: "8", bcrypt: "5" },
  }),
  "shop/server.js": `const express = require("express");
const app = express();
app.get("/items", async (req, res) => {
  try {
    const items = await Item.find({ name: req.query.name });
    for (const item of items) total += item.price;
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: "Try again" });
  }
});
app.listen(3000);
`,
  "shop/user.js": "const hash = await bcrypt.hash(password, 10);\n",
};

describe("explainLine", () => {
  it("says what common lines do", () => {
    expect(explainLine("for (int i = 0; i < n; i++) {", "c")).toMatch(/counted loop/);
    expect(explainLine("def area(self, r):", "python")).toContain("`area`. It takes `r`");
    expect(explainLine("const [n, setN] = useState(0);", "javascript")).toMatch(/memory/);
    expect(explainLine("SELECT name", "sql")).toBe("Asks for `name`.");
    expect(explainLine("   ", "python")).toBeNull();
  });
  it("finds the functions and classes of a file", () => {
    expect(outlineOf("class Dog:\n  def bark(self):\n    pass\n", "python")).toEqual([
      { name: "Dog", line: 1, kind: "class" },
      { name: "bark", line: 2, kind: "function" },
    ]);
  });
});

describe("projectViva", () => {
  it("asks about this very project", () => {
    const asked = projectViva(files, { count: 12 });
    expect(asked).toHaveLength(12);
    expect(asked[0]?.part).toBe("Overview");
    expect(asked.some((entry) => entry.code?.file === "shop/server.js")).toBe(true);
    expect(asked.some((entry) => /JavaScript/.test(entry.text))).toBe(true);
    expect(asked.some((entry) => /MongoDB|passwords/.test(entry.text))).toBe(true);
  });
  it("asks something else next time", () => {
    const text = (turn: number) =>
      projectViva(files, { count: 9, turn }).map((entry) => entry.text);
    expect(text(1)).not.toEqual(text(2));
  });
  it("gives answers that hold most of their own ideas", () => {
    for (const entry of projectViva(files, { count: 30 })) {
      const mark = markWritten(entry.model, entry.points);
      expect(mark.score / mark.max, `${entry.text} ${entry.model}`).toBeGreaterThanOrEqual(0.5);
    }
  });
  it("reads languages and libraries", () => {
    expect(languagesOf(files)[0]?.language).toBe("javascript");
    expect(librariesOf(files).has("mongoose")).toBe(true);
    expect(projectLine(files)).toMatch(/^3 files/);
  });
});
