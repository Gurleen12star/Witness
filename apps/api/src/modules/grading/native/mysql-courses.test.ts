import type { Check } from "@witness/shared";
import { judgeSql } from "@witness/shared";
import { getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import { afterAll, describe, expect, it } from "vitest";
import { runMysql, stopMysql } from "./mysql.js";

/** Every written MySQL task: the reference answer passes every check, and the starter does not. */
const ids = Object.keys(TASKS_PRIVATE).filter((id) => getTask(id)?.language === "mysql");
const only = process.env["MYSQL_ONLY"];

describe("MySQL course tasks", () => {
  afterAll(() => stopMysql());
  it.each(ids.filter((id) => !only || id.includes(only)))(
    "%s: the answer passes and the starter fails",
    async (id) => {
      const secret = TASKS_PRIVATE[id];
      const task = getTask(id);
      if (!task || !secret) throw new Error(id);
      const checks = [...task.visibleChecks, ...secret.hiddenChecks].filter(
        (check): check is Extract<Check, { kind: "sql" }> => check.kind === "sql",
      );
      const run = async (files: Record<string, string>) => {
        const outcomes = await runMysql(files, checks);
        return checks.map((check, at) =>
          judgeSql(check, outcomes[at] ?? { ok: false, error: "none" }),
        );
      };
      const solved = await run(secret.solution);
      expect(solved.filter((result) => !result.passed)).toEqual([]);
      const started = await run(task.starter);
      expect(started.some((result) => !result.passed)).toBe(true);
    },
    120_000,
  );
});
