import { getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import { isNativeLanguage } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { runNative } from "./run.js";

/**
 * Every written task in a server-side language: the reference answer passes every check, and the
 * starter does not. Slow (each one builds a program), so `NATIVE_ONLY=go` runs one course's tasks.
 */
const only = process.env["NATIVE_ONLY"];
const ids = Object.keys(TASKS_PRIVATE).filter((id) => {
  const task = getTask(id);
  if (!task || !isNativeLanguage(task.language)) return false;
  return !only || id.startsWith(`${only}-`);
});

describe("server-side course tasks", () => {
  it.each(ids)(
    "%s: the answer passes and the starter fails",
    async (id) => {
      const secret = TASKS_PRIVATE[id];
      const task = getTask(id);
      if (!task || !secret) throw new Error(id);
      const checks = [...task.visibleChecks, ...secret.hiddenChecks];
      const solved = await runNative(secret.solution, checks, task.language as never);
      expect(solved.problems).toEqual([]);
      expect(solved.results.filter((result) => !result.passed)).toEqual([]);
      const started = await runNative(task.starter, checks, task.language as never);
      expect(started.results.some((result) => !result.passed)).toBe(true);
    },
    240_000,
  );
});
