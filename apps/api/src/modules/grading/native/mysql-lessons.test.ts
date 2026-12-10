import { LESSONS } from "@witness/content";
import { afterAll, describe, expect, it } from "vitest";
import { runMysql, stopMysql } from "./mysql.js";

/** Every runnable snippet in a MySQL lesson must run without an error on real MySQL. */
const snippets = Object.values(LESSONS).flatMap((lesson) =>
  lesson.id.startsWith("mysql-")
    ? lesson.blocks.flatMap((block) =>
        block.type === "tryit" && block.language === "mysql"
          ? [{ id: lesson.id, code: block.code }]
          : [],
      )
    : [],
);

describe("MySQL lesson snippets", () => {
  afterAll(() => stopMysql());
  it("has a snippet in every lesson", () => {
    expect(snippets.length).toBe(18);
  });
  it.each(snippets.map((snippet) => [snippet.id, snippet.code] as const))(
    "%s runs",
    async (_id, code) => {
      const [outcome] = await runMysql({ "mysql.sql": code }, [
        { kind: "sql", label: "runs", rows: [] },
      ]);
      expect(outcome?.ok, JSON.stringify(outcome)).toBe(true);
    },
    60_000,
  );
});
