import { LESSONS } from "@witness/content";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "../grading/grader.js";

/** Every runnable snippet in a MongoDB lesson runs on the course database without an error. */
const snippets = Object.values(LESSONS).flatMap((lesson) =>
  lesson.id.startsWith("mongo-")
    ? lesson.blocks.flatMap((block) =>
        block.type === "tryit" && block.language === "mongo"
          ? [[lesson.id, block.code] as const]
          : [],
      )
    : [],
);

describe("MongoDB lesson snippets", () => {
  it("has a snippet in all 18 lessons", () => {
    expect(new Set(snippets.map(([id]) => id)).size).toBe(18);
  });
  it.each(snippets)(
    "%s runs",
    async (_id, code) => {
      const [result] = await quickjsGrader.grade(
        { "script.js": code },
        [
          {
            kind: "call",
            fn: "__mongo",
            args: [{ c: "nothing_here", count: {} }],
            expected: 0,
            label: "The snippet ran",
          },
        ],
        "mongo",
      );
      expect(result?.got).toBe("0");
    },
    30_000,
  );
});
