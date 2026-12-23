import { describe, expect, it } from "vitest";
import type { Check } from "./curriculum.js";
import { isFullStack, joinParts, stackParts } from "./full-stack.js";
import { caseLines, judgeStep, readOwnCase, runRequests } from "./own-case.js";
import { placeChange } from "./sim-change.js";

describe("a case in plain lines", () => {
  it("reads requests, a status and values inside the body", () => {
    expect(
      readOwnCase(
        '// awkward\nPOST /books {"title": "A"}\nstatus 201\nbody.items[0].id = 3\nGET /books?x=1\nstatus 200',
      ),
    ).toEqual({
      kind: "requests",
      steps: [
        {
          method: "POST",
          url: "/books",
          body: { title: "A" },
          status: 201,
          wants: [{ path: ["items", "0", "id"], equals: 3 }],
        },
        { method: "GET", url: "/books?x=1", body: null, status: 200, wants: [] },
      ],
    });
  });
  it("reads clicks, typing and what the page must show, in order", () => {
    expect(
      readOwnCase(
        'type #name "Asha \\"A\\""\nclick button.save\nanswer\nsee .toast "Saved"\nclick .x\ngone .toast\ncount li 2',
      ),
    ).toEqual({
      kind: "page",
      steps: [
        { type: "#name", text: 'Asha "A"' },
        { click: "button.save" },
        { respond: true },
        { expect: [{ selector: ".toast", includes: "Saved" }] },
        { click: ".x" },
      ],
      expect: [
        { selector: ".toast", exists: false },
        { selector: "li", count: 2 },
      ],
    });
  });
  it("explains what's wrong, with the line", () => {
    for (const [text, words] of [
      ["GET /x\nstatos 200", /Line 2/],
      ["status 200", /send a request first/],
      ["GET /x", /say what must come back/],
      ["click .a", /must be on the page/],
      ["POST /x {title: 1}\nstatus 200", /JSON/],
      ["GET /x\nstatus 200\nsee h1", /not both/],
    ] as const) {
      const read = readOwnCase(text);
      expect(read.kind, text).toBe("problem");
      if (read.kind === "problem") expect(read.text).toMatch(words);
    }
    expect(readOwnCase("  \n// only a note").kind).toBe("empty");
  });
  it("compares replies, and stops at the first that's wrong", async () => {
    const step = {
      method: "GET",
      url: "/a",
      body: null,
      status: 200,
      wants: [{ path: ["n"], equals: 1 }],
    };
    expect(judgeStep(step, { status: 200, body: { n: 1 } })).toBeNull();
    expect(judgeStep(step, { status: 200, body: { n: 2 } })).toEqual({
      expected: "body.n = 1",
      got: "2",
    });
    expect(judgeStep(step, { status: 404, body: null })?.got).toContain("404");
    const sent: string[] = [];
    const result = await runRequests("mine", [step, step], (method, url) => {
      sent.push(`${method} ${url}`);
      return Promise.resolve({ ok: true, value: { status: 500, body: {} } });
    });
    expect(result.passed).toBe(false);
    expect(sent).toHaveLength(1);
  });
});

describe("a given test, as plain lines", () => {
  it("reads back as the same case", () => {
    const check: Check = {
      kind: "scenario",
      label: "x",
      api: {},
      steps: [
        { respond: true },
        { type: "#q", text: "du" },
        { click: "button" },
        { respond: true },
      ],
      expect: [
        { selector: "li", count: 1 },
        { selector: "li", text: "Dune" },
      ],
    };
    const lines = caseLines(check) ?? "";
    expect(lines.split("\n")[0]).toBe('type #q "du"');
    expect(readOwnCase(lines)).toMatchObject({
      kind: "page",
      expect: [{ count: 1 }, { includes: "Dune" }],
    });
    const request: Check = {
      kind: "call",
      fn: "__req",
      args: ["GET", "/a", null],
      expected: { status: 200, body: [] },
      label: "y",
    };
    expect(readOwnCase(caseLines(request) ?? "")).toEqual({
      kind: "requests",
      steps: [
        { method: "GET", url: "/a", body: null, status: 200, wants: [{ path: [], equals: [] }] },
      ],
    });
  });
});

describe("a repository with two programs", () => {
  const files = {
    "server.js": "s",
    "server/data.js": "d",
    "App.jsx": "a",
    "README.md": "r",
    "app.css": "c",
  };
  const req: Check = { kind: "call", fn: "__req", args: [], expected: 1, label: "r" };
  const page: Check = { kind: "scenario", steps: [], expect: [], label: "p" };
  it("gives each side its files and its checks", () => {
    expect(isFullStack(files, "react")).toBe(true);
    expect(isFullStack({ "App.jsx": "" }, "react")).toBe(false);
    const parts = stackParts(files, [page, req, page]);
    expect(parts.map((part) => [part.language, Object.keys(part.files), part.at])).toEqual([
      ["node", ["server.js", "server/data.js", "README.md"], [1]],
      ["react", ["App.jsx", "README.md", "app.css"], [0, 2]],
    ]);
    expect(joinParts(parts, [["B"], ["A", "C"]])).toEqual(["A", "B", "C"]);
  });
});

describe("a change in a JavaScript file", () => {
  const file =
    "function a() {\n  return total;\n}\n\nfunction b() {\n  // Your turn: add it up.\n  // Two lines.\n  return 0;\n}\n";
  it("starts at the comment of the right function", () => {
    const { after, how } = placeChange(file, { code: "  const sum = 1 + 1;", within: "b" });
    expect(how).toBe("started");
    expect(after).toContain("function b() {\n  const sum = 1 + 1;\n  return 0;\n}");
  });
  it("replaces a line only inside the function it names", () => {
    const { after } = placeChange(file, {
      code: "  return 42;",
      replaces: ["return 0;"],
      within: "b",
    });
    expect(after).toContain("return total;");
    expect(after).toContain("return 42;");
  });
});
