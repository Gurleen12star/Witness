import { describe, expect, it } from "vitest";
import { explainWord } from "./explain.js";

describe("explainWord", () => {
  const code = `import { useRef } from "react";
const total = 0;
function add(a, b) {
  return a + b;
}
const double = (n) => n * 2;
export default function App() {
  const box = useRef(null);
  return <div ref={box} className="x" />;
}`;

  it("explains keywords and built-ins first, React included", () => {
    expect(explainWord("javascript", code, 8, "useRef")?.kind).toBe("keyword");
    expect(explainWord("javascript", code, 9, "ref")?.meaning).toMatch(/ref\.current/);
    expect(explainWord("javascript", code, 9, "className")?.meaning).toMatch(/class/);
  });

  it("says where the student made a name, and as what", () => {
    expect(explainWord("javascript", code, 9, "box")).toEqual({
      title: "box",
      meaning: "A variable you made on line 8: const box = useRef(null);",
      kind: "yours",
    });
    expect(explainWord("javascript", code, 4, "add")?.meaning).toMatch(
      /^A function you wrote on line 3/,
    );
    expect(explainWord("javascript", code, 6, "double")?.meaning).toBe(
      "A function you wrote here, on line 6.",
    );
  });

  it("covers Java, C++, C#, Go and Python", () => {
    expect(explainWord("java", "System.out.println(1);", 1, "println")?.kind).toBe("keyword");
    expect(explainWord("cpp", "std::cout << x;", 1, "cout")?.meaning).toMatch(/output/);
    expect(explainWord("csharp", "Console.WriteLine(1);", 1, "WriteLine")?.kind).toBe("keyword");
    expect(explainWord("go", "fmt.Println(x)", 1, "Println")?.kind).toBe("keyword");
    expect(explainWord("python", "def f():\n  return 1", 1, "def")?.kind).toBe("keyword");
    expect(explainWord("python", "count = 0\nprint(count)", 2, "count")?.meaning).toMatch(/line 1/);
  });

  it("falls back to the line's boilerplate, and is quiet otherwise", () => {
    expect(explainWord("html", "<!DOCTYPE html>", 1, null)?.kind).toBe("line");
    expect(explainWord("javascript", "x + y", 1, "mystery")).toBeNull();
    expect(explainWord("javascript", "a.b", 1, "(")).toBeNull();
  });
});
