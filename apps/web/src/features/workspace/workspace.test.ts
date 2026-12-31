import { COURSES, outlineOf, type Workspace } from "@witness/content";
import { describe, expect, it } from "vitest";
import { boxOf, routes, wrapLabel } from "./flow/geometry";
import { highlight } from "./highlight";
import { placementNote } from "./placement-state";
import {
  courseShare,
  locate,
  locateTest,
  neighbours,
  searchFor,
  lessonsDone,
  nextLesson,
  testState,
  viewFromSearch,
} from "./progress";

/** The value, or a failed test if it's missing. */
function need<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("Expected a value");
  return value;
}

const courses = COURSES.filter((course) => ["html", "css", "javascript"].includes(course.id)).map(
  outlineOf,
);
const html = need(courses[0]);
const foundation = need(html.levels[0]);
const none: Workspace["progress"] = { lessons: [], tasks: {}, skipped: [] };

describe("where a student is", () => {
  it("finds an item's course and module, and its neighbours in path order", () => {
    expect(locate(courses, { kind: "lesson", id: "html-2-1" })?.module.title).toBe(
      "Headings, paragraphs and text",
    );
    expect(locate(courses, { kind: "task", id: "nope" })).toBeUndefined();
    const { previous, next } = neighbours(courses, { kind: "lesson", id: "html-1-2" });
    expect(previous).toEqual({ kind: "lesson", id: "html-1-1" });
    expect(next).toEqual({ kind: "lesson", id: "html-1-solved" });
    expect(neighbours(courses, { kind: "lesson", id: "html-1-solved" }).next).toEqual({
      kind: "task",
      id: "html-1-easy",
    });
    // The foundation's last task leads into the next level, and HTML's last task into CSS.
    expect(neighbours(courses, { kind: "task", id: "html-5-hard" }).next).toEqual({
      kind: "lesson",
      id: "html-6-book",
    });
    expect(neighbours(courses, { kind: "task", id: "html-13-hard" }).next).toEqual({
      kind: "lesson",
      id: "css-1-book",
    });
  });

  it("suggests the lessons first but never locks tasks or tests", () => {
    const module = need(foundation.modules[0]);
    expect(lessonsDone(module, none)).toBe(false);
    // The chapter comes first, then the short lessons.
    expect(nextLesson(module, none)).toBe("html-1-book");
    expect(nextLesson(module, { ...none, lessons: ["html-1-book", "html-1-1"] })).toBe("html-1-2");
    const written = ["html-1-book", "html-1-1", "html-1-2"];
    // The solved problems come last, before the module's own tasks.
    expect(nextLesson(module, { ...none, lessons: written })).toBe("html-1-solved");
    expect(lessonsDone(module, { ...none, lessons: [...written, "html-1-solved"] })).toBe(true);
    // A module the placement test skipped counts as done.
    expect(lessonsDone(module, { ...none, skipped: ["html-1"] })).toBe(true);
    expect(nextLesson(module, { ...none, skipped: ["html-1"] })).toBeUndefined();
    expect(testState(foundation)).toBe("open");
    // A level whose modules are written has an open test; every stack course is written now.
    expect(testState(need(html.levels[1]))).toBe("open");
    for (const id of ["nextjs", "angular", "vue"]) {
      const course = need(COURSES.filter((entry) => entry.id === id).map(outlineOf)[0]);
      for (const level of course.levels) expect(testState(level), `${id} ${level.id}`).toBe("open");
    }
  });

  it("counts a course's share done over its written lessons and tasks", () => {
    expect(courseShare(html, none)).toBe(0);
    const share = courseShare(html, {
      ...none,
      lessons: ["html-1-book", "html-1-1"],
      tasks: { "html-1-easy": { points: 100, solved: true } },
    });
    expect(share).toBeCloseTo(3 / 92, 5);
    expect(courseShare(html, { ...none, skipped: ["html-1", "html-2"] })).toBeCloseTo(14 / 92, 5);
  });

  it("reads only well-formed ids from the address", () => {
    expect(viewFromSearch("?lesson=html-1-1")).toEqual({ kind: "lesson", id: "html-1-1" });
    expect(viewFromSearch("?task=js-2-hard")).toEqual({ kind: "task", id: "js-2-hard" });
    expect(viewFromSearch("?lesson=../../etc")).toBeNull();
    expect(viewFromSearch("?lesson=<script>")).toBeNull();
    expect(searchFor({ kind: "task", id: "js-1-easy" })).toBe("?task=js-1-easy");
  });
});

describe("lesson code", () => {
  it("colours tags, attributes and strings in HTML, and code inside script", () => {
    const tokens = highlight('<a href="x.html">Go</a><script>const n = 1;</script>', "html");
    expect(tokens.find((token) => token.kind === "attr")?.text).toBe("href");
    expect(tokens.find((token) => token.kind === "string")?.text).toBe('"x.html"');
    expect(tokens.some((token) => token.kind === "keyword" && token.text === "const")).toBe(true);
    expect(tokens.map((token) => token.text).join("")).toBe(
      '<a href="x.html">Go</a><script>const n = 1;</script>',
    );
  });

  it("never loses text, whatever the input", () => {
    for (const code of [
      "<!-- open",
      "<p class='x",
      "a < b && c > d",
      "`tmpl ${x}`",
      "/* x",
      "p { color: red }",
    ]) {
      for (const language of ["html", "css", "javascript"] as const) {
        expect(
          highlight(code, language)
            .map((token) => token.text)
            .join(""),
        ).toBe(code);
      }
    }
  });
});

describe("flowchart drawing", () => {
  it("wraps long labels onto two lines at a space", () => {
    expect(wrapLabel("Print Namaste")).toEqual(["Print Namaste"]);
    expect(wrapLabel("Store name and college and city")).toHaveLength(2);
  });

  it("routes branches out of a decision's side and loops round the right", () => {
    const chart = {
      nodes: [
        { id: "d", kind: "decision" as const, label: "x > 0?", x: 240, y: 100 },
        { id: "y", kind: "process" as const, label: "x = x - 1", x: 30, y: 210 },
      ],
      edges: [
        { id: "d-y", from: "d", to: "y", label: "yes" as const },
        { id: "y-d", from: "y", to: "d" },
      ],
    };
    const boxes = new Map(chart.nodes.map((node) => [node.id, boxOf(node)]));
    const { routes: paths, loops } = routes(chart, boxes);
    expect(paths[0]?.d.startsWith(`M${240 - need(boxes.get("d")).w / 2} 100`)).toBe(true);
    expect(paths[0]?.label?.text).toBe("Yes");
    expect(loops).toBe(1);
  });
});

describe("placement in the workspace", () => {
  it("says what a placement means for the path", () => {
    expect(placementNote(html, { testedOut: true, skippedModules: [] })).toMatch(
      /tested out of HTML/,
    );
    expect(placementNote(html, { testedOut: false, skippedModules: [] })).toMatch(
      /start HTML from the beginning/,
    );
    expect(placementNote(html, { testedOut: false, skippedModules: ["html-1"] })).toBe(
      "You skip 1 module and start at Module 2: Headings, paragraphs and text.",
    );
    expect(placementNote(html, { testedOut: false, skippedModules: ["html-1", "html-2"] })).toBe(
      "You skip 2 modules and start at Module 3: Links and images.",
    );
  });

  it("finds a placement test's course for the address bar", () => {
    const placement = {
      testId: "html-placement",
      courseId: "html" as const,
      title: "HTML placement test",
      minutes: 20,
      passMark: 80,
      questions: 5,
      status: "offered" as const,
      testedOut: false,
      skippedModules: [],
      score: null,
      retakeAt: null,
    };
    expect(locateTest(courses, "html-placement", [placement])).toMatchObject({
      course: { id: "html" },
      level: null,
      test: { title: "HTML placement test", minutes: 20 },
      placement,
    });
    expect(locateTest(courses, "html-placement")).toBeUndefined();
  });
});
