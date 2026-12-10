import { runInNewContext } from "node:vm";
import { JSDOM } from "jsdom";
import {
  type Check,
  type CheckResult,
  DIFFICULTIES,
  type DocumentLike,
  type Files,
  judgeCall,
  judgeFiles,
  judgeOutput,
} from "@witness/shared";
import { describe, expect, it } from "vitest";
import { COURSES, LESSONS, TASKS } from "../index.js";
import { TASKS_PRIVATE } from "../private.js";
import {
  getPracticeEntry,
  getPracticeTask,
  isPracticeId,
  PRACTICE,
  PRACTICE_COURSES,
  PRACTICE_SECTIONS,
  PRACTICE_TASKS,
  practiceModule,
} from "./index.js";
import { getPracticePrivate, PRACTICE_PRIVATE } from "./private.js";

/** The same in-page grading as the course tasks' test: structure, styles and plain functions. */
function grade(files: Files, checks: Check[]): CheckResult[] {
  const pages = new Map<string, Document>();
  const page = (path: string) => {
    const parsed = pages.get(path) ?? new JSDOM(files[path] ?? "").window.document;
    pages.set(path, parsed);
    return parsed as unknown as DocumentLike;
  };
  const printed: string[] = [];
  const sandbox: Record<string, unknown> = {
    console: { log: (...values: unknown[]) => printed.push(values.map(String).join(" ")) },
  };
  let crashed: string | undefined;
  if (files["script.js"] !== undefined) {
    try {
      runInNewContext(files["script.js"], sandbox, { timeout: 1000 });
    } catch (error) {
      crashed = String(error);
    }
  }
  return checks.map((check) => {
    if (check.kind === "output") return judgeOutput(check, printed);
    if (check.kind === "call") {
      if (crashed) return judgeCall(check, { ok: false, error: crashed });
      const fn = sandbox[check.fn];
      if (typeof fn !== "function")
        return judgeCall(check, { ok: false, error: `${check.fn} is not a function` });
      try {
        return judgeCall(check, {
          ok: true,
          value: (fn as (...args: unknown[]) => unknown)(...structuredClone(check.args)),
        });
      } catch (error) {
        return judgeCall(check, { ok: false, error: String(error) });
      }
    }
    return judgeFiles(check, files, page);
  });
}

describe("the practice bank", () => {
  it("has unique ids that never clash with course content", () => {
    const ids = PRACTICE_TASKS.map((task) => task.id);
    expect(new Set(ids).size).toBe(ids.length);
    const course = new Set([
      ...TASKS.map((task) => task.id),
      ...LESSONS.map((lesson) => lesson.id),
    ]);
    for (const id of ids) {
      expect(course.has(id), id).toBe(false);
      expect(id, id).toMatch(/^p-[a-z]{2}-[a-z0-9-]+$/);
      expect(id.length, id).toBeLessThanOrEqual(64);
    }
  });

  it("gives every problem a hidden side, and keeps it out of the public data", () => {
    expect(Object.keys(PRACTICE_PRIVATE).sort()).toEqual(
      PRACTICE_TASKS.map((task) => task.id).sort(),
    );
    const shown = JSON.stringify({ PRACTICE_TASKS, PRACTICE });
    for (const task of PRACTICE_TASKS) {
      const secret = getPracticePrivate(task.id);
      expect(secret, task.id).toBeDefined();
      for (const file of Object.values(secret?.solution ?? {}))
        if (file && file.length > 40) expect(shown.includes(file), task.id).toBe(false);
      expect(secret?.hiddenChecks.length, task.id).toBeGreaterThan(0);
      expect(secret?.commonMistakes.length, task.id).toBeGreaterThan(0);
    }
    expect(getPracticePrivate("__proto__")).toBeUndefined();
    expect(getTaskOrNothing("constructor")).toBeUndefined();
  });

  it("describes each problem fully: statement, examples, three hints, tags", () => {
    for (const task of PRACTICE_TASKS) {
      expect(task.statement.length, task.id).toBeGreaterThan(0);
      expect(task.examples.length, task.id).toBeGreaterThan(0);
      expect(task.visibleChecks.length, task.id).toBeGreaterThan(0);
      expect(
        task.hints.every((hint) => hint.length > 10),
        task.id,
      ).toBe(true);
      expect(task.flowchartRequired, task.id).toBe(false);
      expect(task.tags?.length, task.id).toBeGreaterThan(0);
      expect(DIFFICULTIES).toContain(task.difficulty);
      const entry = getPracticeEntry(task.id);
      expect(entry?.title).toBe(task.title);
      expect(task.moduleId).toBe(practiceModule(entry!.courseId));
    }
  });

  it("lists only courses that exist, numbered from 1 in each", () => {
    for (const courseId of PRACTICE_COURSES) {
      expect(
        COURSES.some((course) => course.id === courseId),
        courseId,
      ).toBe(true);
      const numbers = PRACTICE.filter((entry) => entry.courseId === courseId).map(
        (entry) => entry.number,
      );
      expect(numbers.length, courseId).toBeGreaterThan(0);
      expect(numbers).toEqual(numbers.map((_, index) => index + 1));
    }
    expect(isPracticeId(PRACTICE[0]!.id)).toBe(true);
    expect(isPracticeId("html-1-easy")).toBe(false);
  });

  it("never shares a module id with the courses", () => {
    expect(Object.keys(TASKS_PRIVATE).some((id) => isPracticeId(id))).toBe(false);
  });

  // React and Express need the grader's engines; the API's grader tests run those.
  const inPage = PRACTICE_TASKS.filter(
    (task) => task.language === "html" || task.language === "javascript",
  );

  it.each(inPage.map((task) => [task.id, task] as const))(
    "%s: the reference answer passes every check",
    (_id, task) => {
      const secret = getPracticePrivate(task.id)!;
      const results = grade(secret.solution, [...task.visibleChecks, ...secret.hiddenChecks]);
      expect(results.filter((result) => !result.passed)).toEqual([]);
    },
  );

  it.each(inPage.map((task) => [task.id, task] as const))("%s: the starter fails", (_id, task) => {
    const secret = getPracticePrivate(task.id)!;
    const results = grade(task.starter, [...task.visibleChecks, ...secret.hiddenChecks]);
    expect(results.some((result) => !result.passed)).toBe(true);
  });
});

const getTaskOrNothing = (id: string) => getPracticeTask(id);

describe("practice topics", () => {
  it("puts every problem under a named topic of its course", () => {
    for (const entry of PRACTICE) {
      const titles = PRACTICE_SECTIONS[entry.courseId].map((section) => section.title);
      expect(titles, `${entry.id} is under ${entry.section}`).toContain(entry.section);
    }
  });
});
