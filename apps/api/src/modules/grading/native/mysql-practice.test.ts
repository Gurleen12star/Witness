import type { Check, Files } from "@witness/shared";
import { judgeSql } from "@witness/shared";
import { PRACTICE_TASKS } from "@witness/content/practice";
import { getPracticePrivate } from "@witness/content/practice/private";
import { afterAll, describe, expect, it } from "vitest";
import { runMysql, stopMysql } from "./mysql.js";

/** Every MySQL practice problem: the reference query passes every check, and the starter does not. */
const problems = PRACTICE_TASKS.filter((task) => task.language === "mysql");

describe("MySQL practice bank", () => {
  afterAll(() => stopMysql());
  it("has at least 120 problems", () => {
    expect(problems.length).toBeGreaterThanOrEqual(120);
  });
  it("never mentions another database", () => {
    const words = (task: (typeof problems)[number]) =>
      JSON.stringify([task.statement, task.hints, getPracticePrivate(task.id)?.commonMistakes]);
    for (const task of problems)
      expect(words(task), task.id).not.toMatch(/postgres|ilike|nulls last/i);
  });
  it.each(problems.map((task) => task.id))(
    "%s: the answer passes and the starter fails",
    async (id) => {
      const task = problems.find((entry) => entry.id === id);
      const secret = getPracticePrivate(id);
      if (!task || !secret) throw new Error(id);
      const checks = [...task.visibleChecks, ...secret.hiddenChecks].filter(
        (check): check is Extract<Check, { kind: "sql" }> => check.kind === "sql",
      );
      const run = async (files: Files) => {
        const outcomes = await runMysql(files, checks);
        return checks.map((check, at) =>
          judgeSql(check, outcomes[at] ?? { ok: false, error: "none" }),
        );
      };
      expect((await run(secret.solution)).filter((result) => !result.passed)).toEqual([]);
      expect((await run(task.starter)).some((result) => !result.passed)).toBe(true);
    },
    60_000,
  );
});
