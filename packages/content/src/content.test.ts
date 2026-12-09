import { runInNewContext } from "node:vm";
import { JSDOM } from "jsdom";
import {
  type Check,
  type CheckResult,
  type Files,
  FIGURE_IDS,
  flowchartProblems,
  judgeCall,
  judgeHtml,
  judgeOutput,
  modulesOf,
  readFlowchart,
} from "@witness/shared";
import { describe, expect, it } from "vitest";
import {
  COURSES,
  coursePath,
  EXPLAIN,
  findModule,
  getLesson,
  getTask,
  LESSONS,
  outlineOf,
  TASKS,
} from "./index.js";
import { getTaskPrivate, TASKS_PRIVATE } from "./private.js";

/** Grades files against checks the way the server will: the page with scripts off, code in a sandbox. */
function grade(files: Files, checks: Check[]): CheckResult[] {
  const dom = new JSDOM(files["index.html"] ?? "");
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
    if (check.kind === "doctype") {
      const source = files["index.html"] ?? "";
      return { label: check.label, passed: /^\s*<!doctype html>/i.test(source) };
    }
    return judgeHtml(check, dom.window.document, files["style.css"] ?? "");
  });
}

describe("lessons", () => {
  it("have unique ids, unique check ids and known figures", () => {
    expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length);
    const checkIds = LESSONS.flatMap((lesson) =>
      lesson.blocks.flatMap((block) => (block.type === "check" ? [block.id] : [])),
    );
    expect(new Set(checkIds).size).toBe(checkIds.length);
    for (const lesson of LESSONS) {
      expect(lesson.blocks.length, lesson.id).toBeGreaterThan(2);
      expect(lesson.minutes).toBeGreaterThan(0);
      for (const block of lesson.blocks) {
        if (block.type === "figure") expect(FIGURE_IDS).toContain(block.figure);
        if (block.type === "check") {
          expect(block.answer).toBeGreaterThanOrEqual(0);
          expect(block.answer).toBeLessThan(block.options.length);
          expect(new Set(block.options).size, block.id).toBe(block.options.length);
        }
      }
    }
  });

  it("only draw flowcharts that follow the rules", () => {
    for (const lesson of LESSONS) {
      const charts = [
        ...lesson.blocks.flatMap((block) => (block.type === "flowchart" ? [block.chart] : [])),
        ...(lesson.practice?.flowchart ? [lesson.practice.flowchart] : []),
      ];
      for (const chart of charts) {
        expect(flowchartProblems(chart), lesson.id).toEqual([]);
        expect(readFlowchart(JSON.parse(JSON.stringify(chart)))).toEqual(chart);
      }
    }
  });

  it("never put raw markup in text, which is shown as text", () => {
    for (const lesson of LESSONS) {
      for (const block of lesson.blocks) {
        const texts =
          block.type === "p" || block.type === "note" || block.type === "h"
            ? [block.text]
            : block.type === "list"
              ? block.items
              : [];
        for (const text of texts)
          expect(text.replace(/`[^`]*`/g, ""), lesson.id).not.toMatch(/<[a-z!/]/i);
      }
    }
  });
});

describe("tasks", () => {
  it("have unique ids, three hints and a private side", () => {
    expect(new Set(TASKS.map((task) => task.id)).size).toBe(TASKS.length);
    for (const task of TASKS) {
      expect(getTaskPrivate(task.id), task.id).toBeDefined();
      expect(task.flowchartRequired, task.id).toBe(task.language === "javascript");
      expect(task.visibleChecks.length, task.id).toBeGreaterThan(0);
    }
    expect(Object.keys(TASKS_PRIVATE).sort()).toEqual(TASKS.map((task) => task.id).sort());
  });

  it("keep hidden checks and answers out of the public data", () => {
    const shown = JSON.stringify({ LESSONS, TASKS, COURSES });
    for (const task of TASKS) {
      const secret = getTaskPrivate(task.id)!;
      for (const file of Object.values(secret.solution))
        expect(shown.includes(file!), task.id).toBe(false);
    }
    expect(getTaskPrivate("__proto__")).toBeUndefined();
    expect(getTaskPrivate("constructor")).toBeUndefined();
  });

  it.each(TASKS.map((task) => [task.id, task] as const))(
    "%s: the reference answer passes every check",
    (_id, task) => {
      const secret = getTaskPrivate(task.id)!;
      const results = grade(secret.solution, [...task.visibleChecks, ...secret.hiddenChecks]);
      expect(results.filter((result) => !result.passed)).toEqual([]);
    },
  );

  it.each(TASKS.map((task) => [task.id, task] as const))(
    "%s: the starter code does not pass",
    (_id, task) => {
      const secret = getTaskPrivate(task.id)!;
      const results = grade(task.starter, [...task.visibleChecks, ...secret.hiddenChecks]);
      expect(results.some((result) => !result.passed)).toBe(true);
    },
  );
});

describe("courses", () => {
  it("cover every stack option, and every module's lessons and tasks exist", () => {
    for (const id of coursePath({ frontend: "nextjs", backend: "go", database: "mongodb" }))
      expect(COURSES.some((course) => course.id === id)).toBe(true);
    const moduleIds = COURSES.flatMap((course) => modulesOf(course).map((module) => module.id));
    expect(new Set(moduleIds).size).toBe(moduleIds.length);
    for (const course of COURSES) {
      expect(course.levels.map((level) => level.id)).toEqual([
        "foundation",
        "intermediate",
        "advanced",
      ]);
      for (const module of modulesOf(course)) {
        for (const lessonId of module.lessonIds)
          expect(getLesson(lessonId), lessonId).toBeDefined();
        for (const taskId of module.taskIds)
          expect(getTask(taskId)?.moduleId, taskId).toBe(module.id);
      }
    }
  });

  it("put every module task in its module and every test question in the pool", () => {
    for (const task of TASKS.filter((entry) => !entry.moduleId.endsWith("-test"))) {
      expect(findModule(task.moduleId)?.module.taskIds, task.id).toContain(task.id);
    }
    for (const course of COURSES) {
      for (const test of [...course.levels.map((level) => level.test), course.finalTest]) {
        for (const set of test.sets) for (const id of set) expect(getTask(id), id).toBeDefined();
        expect(test.passMark).toBe(60);
      }
    }
  });

  it("outline tests by size, never by question", () => {
    const outline = outlineOf(COURSES[0]!);
    expect(outline.levels[0]!.test).toEqual({
      id: "html-test-foundation",
      title: "Foundation test",
      minutes: 45,
      passMark: 60,
      ready: true,
      questions: 2,
    });
    expect(JSON.stringify(outline)).not.toContain("html-ft-1");
  });

  it("explain words in one short line", () => {
    for (const words of Object.values(EXPLAIN))
      for (const line of Object.values(words)) expect(line.length).toBeLessThan(120);
  });
});
