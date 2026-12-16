import { describe, expect, it } from "vitest";
import { flowchartProblems, readFlowchart, type Flowchart } from "./flowchart.js";
import { judgeCall, judgeOutput, sameValue, scoreTask } from "./grading.js";
import { judgeHtml, type DocumentLike, type ElementLike } from "./page-checks.js";

/** The flowchart for "largest of two": Start, read, decide, print either, Stop. */
const largest: Flowchart = {
  nodes: [
    { id: "s", kind: "start", label: "Start", x: 0, y: 0 },
    { id: "r", kind: "io", label: "Read a and b", x: 0, y: 1 },
    { id: "d", kind: "decision", label: "a > b?", x: 0, y: 2 },
    { id: "pa", kind: "io", label: "Print a", x: -1, y: 3 },
    { id: "pb", kind: "io", label: "Print b", x: 1, y: 3 },
    { id: "e", kind: "end", label: "Stop", x: 0, y: 4 },
  ],
  edges: [
    { id: "1", from: "s", to: "r" },
    { id: "2", from: "r", to: "d" },
    { id: "3", from: "d", to: "pa", label: "yes" },
    { id: "4", from: "d", to: "pb", label: "no" },
    { id: "5", from: "pa", to: "e" },
    { id: "6", from: "pb", to: "e" },
  ],
};

describe("flowchart rules", () => {
  it("accepts a correct flowchart", () => {
    expect(flowchartProblems(largest)).toEqual([]);
  });

  it("names each broken rule and the boxes it concerns", () => {
    const broken: Flowchart = {
      nodes: largest.nodes
        .filter((node) => node.id !== "e")
        .concat({ id: "x", kind: "process", label: "", x: 5, y: 5 }),
      edges: largest.edges.filter((edge) => edge.id !== "4"),
    };
    const rules = flowchartProblems(broken).map((problem) => problem.rule);
    expect(rules).toEqual(
      expect.arrayContaining(["one-end", "labels", "decision-exits", "reachable"]),
    );
    const decision = flowchartProblems(broken).find((problem) => problem.rule === "decision-exits");
    expect(decision?.nodeIds).toEqual(["d"]);
  });

  it("reads only well-formed flowcharts from a browser", () => {
    expect(readFlowchart(largest)).toEqual(largest);
    expect(
      readFlowchart({ nodes: [{ id: "a", kind: "rocket", label: "", x: 0, y: 0 }], edges: [] }),
    ).toBeNull();
    expect(readFlowchart({ nodes: "nope", edges: [] })).toBeNull();
    expect(
      readFlowchart({ nodes: [], edges: [{ id: "1", from: "a", to: "b", label: "maybe" }] }),
    ).toBeNull();
  });
});

/** A tiny fake page, enough for the checks. */
function page(
  elements: Record<string, { text?: string; attrs?: Record<string, string>; order?: number }[]>,
  doctype = "html",
): DocumentLike {
  const make = (spec: {
    text?: string;
    attrs?: Record<string, string>;
    order?: number;
  }): ElementLike => ({
    textContent: spec.text ?? "",
    getAttribute: (name) => spec.attrs?.[name] ?? null,
    hasAttribute: (name) => spec.attrs?.[name] !== undefined,
    compareDocumentPosition: (other) =>
      ((other as unknown as { order: number }).order ?? 0) > (spec.order ?? 0) ? 4 : 2,
  });
  const all = Object.fromEntries(
    Object.entries(elements).map(([selector, specs]) => [
      selector,
      specs.map((spec) => Object.assign(make(spec), { order: spec.order ?? 0 })),
    ]),
  );
  return {
    doctype: doctype ? { name: doctype } : null,
    querySelector: (selector) => all[selector]?.[0] ?? null,
    querySelectorAll: (selector) => all[selector] ?? [],
  };
}

describe("judging checks", () => {
  const doc = page({
    h1: [{ text: "  My   page ", order: 1 }],
    p: [{ text: "Hello", order: 2 }, { order: 3 }],
    img: [{ attrs: { alt: "A cat" }, order: 4 }],
  });

  it("checks a page's structure and says what it found", () => {
    expect(judgeHtml({ kind: "doctype", label: "Doctype" }, doc).passed).toBe(true);
    expect(judgeHtml({ kind: "doctype", label: "Doctype" }, page({}, "")).got).toBe("no doctype");
    expect(
      judgeHtml({ kind: "text", label: "Heading", selector: "h1", equals: "My page" }, doc).passed,
    ).toBe(true);
    expect(
      judgeHtml({ kind: "count", label: "Two paragraphs", selector: "p", min: 2, max: 2 }, doc),
    ).toMatchObject({ passed: true, expected: "exactly 2 p" });
    expect(
      judgeHtml({ kind: "attr", label: "Alt", selector: "img", name: "alt" }, doc).passed,
    ).toBe(true);
    expect(
      judgeHtml({ kind: "attr", label: "Alt", selector: "img", name: "alt", equals: "A dog" }, doc),
    ).toMatchObject({ passed: false, got: 'alt="A cat"' });
    expect(
      judgeHtml({ kind: "order", label: "Heading first", selectors: ["h1", "p"] }, doc).passed,
    ).toBe(true);
    expect(
      judgeHtml({ kind: "order", label: "Paragraph first", selectors: ["p", "h1"] }, doc).passed,
    ).toBe(false);
    expect(judgeHtml({ kind: "exists", label: "Footer", selector: "footer" }, doc)).toMatchObject({
      passed: false,
      got: "not found",
    });
  });

  it("compares values and printed lines the way a student would expect", () => {
    expect(sameValue([1, { a: "x" }], [1, { a: "x" }])).toBe(true);
    expect(sameValue(0.1 + 0.2, 0.3)).toBe(true);
    expect(sameValue("1", 1)).toBe(false);
    expect(
      judgeCall(
        { kind: "call", label: "max", fn: "max", args: [1, 2], expected: 2 },
        { ok: true, value: 2 },
      ).passed,
    ).toBe(true);
    expect(
      judgeCall(
        { kind: "call", label: "max", fn: "max", args: [1, 2], expected: 2 },
        { ok: false, error: "max is not defined" },
      ).got,
    ).toBe("error: max is not defined");
    expect(
      judgeOutput({ kind: "output", label: "Prints", expected: ["Hi", "There"] }, [
        "Hi  ",
        "There",
        "",
      ]).passed,
    ).toBe(true);
    expect(judgeOutput({ kind: "output", label: "Prints", expected: ["Hi"] }, []).got).toBe(
      "nothing printed",
    );
  });
});

describe("scoring", () => {
  const base = {
    difficulty: "medium",
    passed: true,
    flowchartRequired: true,
    flowchartValid: true,
    hintsUsed: 0,
    failedSubmissions: 0,
  } as const;

  it("gives full points for a clean pass, and nothing until every test passes", () => {
    expect(scoreTask(base).points).toBe(200);
    expect(scoreTask({ ...base, passed: false }).points).toBe(0);
  });

  it("takes the flowchart's share, the hints and repeated failures off", () => {
    expect(scoreTask({ ...base, flowchartValid: false }).points).toBe(160);
    expect(scoreTask({ ...base, hintsUsed: 1 }).points).toBe(180);
    expect(scoreTask({ ...base, hintsUsed: 3 }).points).toBe(80);
    expect(scoreTask({ ...base, failedSubmissions: 2 }).points).toBe(200);
    expect(scoreTask({ ...base, failedSubmissions: 4 }).points).toBe(180);
    expect(scoreTask({ ...base, failedSubmissions: 40 }).points).toBe(150);
    expect(
      scoreTask({ ...base, hintsUsed: 3, failedSubmissions: 40, flowchartValid: false }).points,
    ).toBe(0);
    expect(scoreTask({ ...base, difficulty: "easy", flowchartRequired: false }).points).toBe(100);
  });
});

describe("files from the browser", () => {
  it("accepts only the known files, as text, within the limit", async () => {
    const { readFiles, MAX_FILE_LENGTH } = await import("./curriculum.js");
    expect(readFiles({ "index.html": "<p>hi</p>", "script.js": "" })).toEqual({
      "index.html": "<p>hi</p>",
      "script.js": "",
    });
    expect(readFiles({ "evil.sh": "rm -rf" })).toBeNull();
    expect(readFiles({ "index.html": 42 })).toBeNull();
    expect(readFiles({ "index.html": "x".repeat(MAX_FILE_LENGTH + 1) })).toBeNull();
    expect(readFiles(["index.html"])).toBeNull();
    expect(readFiles(null)).toBeNull();
  });

  it("takes a project's own folders and files, within limits", async () => {
    const { readFiles, isFilePath, resolvePath, languageOf, MAX_FILES, MAX_FILE_LENGTH } =
      await import("./curriculum.js");
    expect(
      readFiles({ "pages/about.html": "<p>x</p>", "css/site.css": "", "js/app.js": "" }),
    ).toEqual({ "pages/about.html": "<p>x</p>", "css/site.css": "", "js/app.js": "" });
    for (const bad of [
      "../x.html",
      "a/../b.html",
      "/abs.html",
      "Caps.html",
      "x.php",
      "a b.html",
      "a/b/c/d/e/f/g.html",
      ".hidden.css",
      "x",
    ])
      expect(isFilePath(bad), bad).toBe(false);
    // Real projects: a hook in camelCase, Next.js dynamic and catch-all routes, a README.
    for (const good of [
      "useCounter.js",
      "app/api/students/[id]/route.js",
      "app/docs/[...slug]/page.jsx",
      "README.md",
      "routes/orders.js",
    ])
      expect(isFilePath(good), good).toBe(true);
    expect(isFilePath("app/[...slug]/../x.js")).toBe(false);
    const many = Object.fromEntries(
      Array.from({ length: MAX_FILES + 1 }, (_, i) => [`p${i}.html`, ""]),
    );
    expect(readFiles(many)).toBeNull();
    const big = Object.fromEntries(
      Array.from({ length: 4 }, (_, i) => [`p${i}.css`, "x".repeat(MAX_FILE_LENGTH)]),
    );
    expect(readFiles(big)).toBeNull();

    expect(resolvePath("pages/about.html", "../css/site.css")).toBe("css/site.css");
    expect(resolvePath("index.html", "./pages/about.html#team")).toBe("pages/about.html");
    expect(resolvePath("pages/about.html", "/index.html")).toBe("index.html");
    expect(resolvePath("index.html", "../outside.html")).toBeNull();
    expect(resolvePath("index.html", "https://example.com")).toBeNull();
    expect(resolvePath("index.html", "mailto:a@b.c")).toBeNull();
    expect(languageOf("css/site.css")).toBe("css");
    expect(languageOf("js/app.js")).toBe("javascript");
    expect(languageOf("pages/a.html")).toBe("html");
  });
});
