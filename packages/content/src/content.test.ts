import { DESK_LESSONS as DESK_WITH_TEXT } from "./desk/index.js";
import { NOTE_LESSONS } from "./desk/notes/index.js";
import { BANK_CARDS } from "./desk/bank/cards.js";
import { runInNewContext } from "node:vm";
import { JSDOM } from "jsdom";
import {
  type Check,
  type CheckResult,
  type Files,
  FIGURE_IDS,
  flowchartProblems,
  goalsMet,
  runGit,
  type GitRepo,
  judgeCall,
  judgeFiles,
  type DocumentLike,
  judgeOutput,
  modulesOf,
  readFiles,
  readFlowchart,
} from "@witness/shared";
import { describe, expect, it } from "vitest";
import {
  allRepoTasks,
  COURSES,
  coursePath,
  BOILERPLATE,
  EXPLAIN,
  explainAt,
  AGENT_ROUND_TEST,
  HIRING,
  ROUND_PROMPTS,
  findModule,
  findTest,
  getLesson,
  openLesson,
  getPlacement,
  getTask,
  LESSONS as LISTED,
  nextStep,
  outlineOf,
  PLACEMENTS,
  placementOutcome,
  placementsFor,
  TASKS,
} from "./index.js";
import { getTaskPrivate, TASKS_PRIVATE } from "./private.js";

/** The lists carry an AI lesson without its text; here each has it. */
const withText = new Map(DESK_WITH_TEXT.map((lesson) => [lesson.id, lesson]));
const LESSONS = LISTED.map((lesson) => withText.get(lesson.id) ?? lesson);

/** Grades files against checks the way the server will: the page with scripts off, code in a sandbox. */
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

const getTaskIn = (id: string) => TASKS.find((task) => task.id === id);

/** With their text, also the chapters and what's added to the sections of full stack. */
const OPENED = await Promise.all(
  LESSONS.map(async (lesson) => (await openLesson(lesson.id)) ?? lesson),
);

describe("lessons", () => {
  it("have unique ids, unique check ids and known figures", () => {
    expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length);
    const checkIds = OPENED.flatMap((lesson) =>
      lesson.blocks.flatMap((block) => (block.type === "check" ? [block.id] : [])),
    );
    expect(new Set(checkIds).size).toBe(checkIds.length);
    // The text of a course's notes is loaded with the course: notes.test.ts reads it.
    const later = new Set(NOTE_LESSONS.map((lesson) => lesson.id));
    for (const lesson of OPENED) {
      if (later.has(lesson.id)) continue;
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
    for (const lesson of OPENED) {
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
    for (const lesson of OPENED) {
      for (const block of lesson.blocks) {
        const texts =
          block.type === "p" || block.type === "note" || block.type === "h"
            ? [block.text]
            : block.type === "list"
              ? block.items
              : [];
        for (const text of texts)
          expect(text.replace(/`[^`]*`/g, ""), lesson.id).not.toMatch(
            /<\/?[a-z][a-z0-9]*(\s[^>]*)?>|<!--|<!doctype/i,
          );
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
    const every = [...TASKS, ...allRepoTasks().filter((task) => !getTaskIn(task.id))];
    expect(Object.keys(TASKS_PRIVATE).sort()).toEqual(every.map((task) => task.id).sort());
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

  // Stack tasks (Express, React, SQL) need their own engines: the API's grader tests run them.
  // Tasks that need the grader's own engine (a page used by clicks, modules, promises and timers)
  // run in the API's grader tests instead.
  const needsEngine = (task: (typeof TASKS)[number]) => {
    const secret = getTaskPrivate(task.id);
    const solution = Object.values(secret?.solution ?? {}).join("\n");
    return (
      [...task.visibleChecks, ...(secret?.hiddenChecks ?? [])].some(
        (check) => check.kind === "scenario",
      ) ||
      /\b(?:import|export)\s|\bPromise\b|\basync\b|setTimeout/.test(
        solution + JSON.stringify(task.starter),
      )
    );
  };
  const inPage = TASKS.filter(
    (task) => (task.language === "html" || task.language === "javascript") && !needsEngine(task),
  );

  it.each(inPage.map((task) => [task.id, task] as const))(
    "%s: the reference answer passes every check",
    (_id, task) => {
      const secret = getTaskPrivate(task.id)!;
      const results = grade(secret.solution, [...task.visibleChecks, ...secret.hiddenChecks]);
      expect(results.filter((result) => !result.passed)).toEqual([]);
    },
  );

  it.each(inPage.map((task) => [task.id, task] as const))(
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
          if (taskId.startsWith("pb-"))
            expect(
              BANK_CARDS.map((card) => card.id),
              taskId,
            ).toContain(taskId);
          else expect(getTask(taskId)?.moduleId, taskId).toBe(module.id);
      }
    }
  });

  it("put every module task in its module and every test question in the pool", () => {
    for (const task of TASKS.filter(
      (entry) => !entry.moduleId.endsWith("-test") && entry.moduleId !== "repo",
    )) {
      expect(findModule(task.moduleId)?.module.taskIds, task.id).toContain(task.id);
    }
    for (const course of COURSES) {
      for (const test of [...course.levels.map((level) => level.test), course.finalTest]) {
        for (const set of test.sets) for (const id of set) expect(getTask(id), id).toBeDefined();
        expect(test.passMark).toBe(60);
      }
    }
  });

  it("start every task with files the API accepts", () => {
    for (const task of [...TASKS, ...allRepoTasks()]) {
      expect(readFiles(task.starter), task.id).not.toBeNull();
    }
  });

  it("give every course with level tests a final test across all its levels", () => {
    for (const course of COURSES) {
      if (!course.levels.every((level) => level.test.sets.length)) continue;
      expect(course.finalTest.sets.length, course.id).toBeGreaterThan(0);
      for (const set of course.finalTest.sets) expect(new Set(set).size).toBe(set.length);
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

describe("placement tests", () => {
  it("are offered from what the student said they know", () => {
    expect(placementsFor("new")).toEqual([]);
    expect(placementsFor(null)).toEqual([]);
    expect(placementsFor("html_css").map((test) => test.courseId)).toEqual(["html", "css"]);
    expect(placementsFor("javascript").map((test) => test.courseId)).toEqual([
      "html",
      "css",
      "javascript",
    ]);
    expect(placementsFor("frameworks")).toEqual(placementsFor("javascript"));
  });

  it("ask one question per Foundation module, from tasks that exist, in 20 minutes", () => {
    for (const test of PLACEMENTS) {
      const course = COURSES.find((entry) => entry.id === test.courseId)!;
      const modules = course.levels[0]!.modules.filter((module) => module.ready);
      expect(test.sets.length, test.id).toBe(2);
      expect(test.minutes).toBe(20);
      expect(test.passMark).toBe(80);
      for (const set of test.sets) {
        expect(set.map((id) => test.covers[id])).toEqual(modules.map((module) => module.id));
        for (const id of set) expect(getTask(id), id).toBeDefined();
      }
      expect(findTest(test.id)?.placement?.id).toBe(test.id);
      expect(findTest(test.id)?.course.id).toBe(test.courseId);
    }
  });

  it("skip every module at 80%, otherwise the known ones before the first gap", () => {
    const test = getPlacement("html-placement")!;
    const [a, b, c, d, e] = test.sets[0]!;
    const answer = (taskId: string, points: number) => ({ taskId: taskId!, points, max: 100 });
    const all = placementOutcome(
      test,
      [a, b, c, d, e].map((id) => answer(id!, 85)),
    );
    expect(all).toMatchObject({ testedOut: true, points: 425, max: 500 });
    expect(all.skippedModules).toEqual(["html-1", "html-2", "html-3", "html-4", "html-5"]);
    const gap = placementOutcome(test, [
      answer(a!, 100),
      answer(b!, 80),
      answer(c!, 0),
      answer(d!, 60),
      answer(e!, 100),
    ]);
    expect(gap).toMatchObject({ testedOut: false, skippedModules: ["html-1", "html-2"] });
    expect(placementOutcome(test, [answer(a!, 0)]).skippedModules).toEqual([]);
  });

  it("leave skipped modules off the path", () => {
    const courses = COURSES.filter((course) => course.id === "html").map(outlineOf);
    const empty = { lessons: [], tasks: {}, skipped: [] };
    expect(nextStep(courses, empty)).toEqual({ kind: "lesson", id: "html-1-book" });
    expect(nextStep(courses, { ...empty, skipped: ["html-1", "html-2"] })).toEqual({
      kind: "lesson",
      id: "html-3-book",
    });
    const everything = Array.from({ length: 13 }, (_, index) => `html-${index + 1}`);
    expect(nextStep(courses, { ...empty, skipped: everything })).toBeNull();
  });
});

describe("git terminal exercises", () => {
  it("start cleanly from their setup, with work still to do", () => {
    const exercises = LESSONS.flatMap((lesson) =>
      lesson.blocks.flatMap((block) => (block.type === "terminal" ? [{ lesson, block }] : [])),
    );
    expect(exercises.length).toBeGreaterThanOrEqual(4);
    for (const { lesson, block } of exercises) {
      let repo: GitRepo | null = null;
      let files = block.files;
      for (const line of block.setup ?? []) {
        const result = runGit(repo, files, line, new Date(0));
        expect(result.ok, `${lesson.id}: ${line}`).toBe(true);
        repo = result.repo;
        files = result.files;
      }
      expect(goalsMet(repo, files, block.done).every(Boolean), lesson.id).toBe(false);
    }
  });
});

describe("setup by level", () => {
  const courses = COURSES.filter((course) => ["html", "css"].includes(course.id)).map(outlineOf);
  const empty = { lessons: [], tasks: {}, skipped: [] };

  it("starts a fast track with the medium task, and a full pace with the first lesson", () => {
    expect(nextStep(courses, empty, { paces: { html: "fast", css: "full" } })).toEqual({
      kind: "task",
      id: "html-1-medium",
    });
    // Once its lessons are done or the medium task is solved, the usual order carries on.
    expect(
      nextStep(
        courses,
        { ...empty, tasks: { "html-1-medium": { points: 1, solved: true } } },
        {
          paces: { html: "fast" },
        },
      ),
    ).toEqual({ kind: "lesson", id: "html-1-book" });
    expect(nextStep(courses, empty, { paces: { html: "full" } })).toEqual({
      kind: "lesson",
      id: "html-1-book",
    });
  });

  it("leaves a course taken as a short check until the rest is done", () => {
    expect(nextStep(courses, empty, { paces: { html: "check", css: "full" } })).toEqual({
      kind: "lesson",
      id: "css-1-book",
    });
  });
});

describe("explainAt", () => {
  it("explains boilerplate lines before single words", () => {
    expect(explainAt("html", "<!DOCTYPE html>", "html")?.title).toBe("<!DOCTYPE html>");
    expect(explainAt("python", 'if __name__ == "__main__":', "if")?.title).toContain("__main__");
  });
  it("explains words in the file's language", () => {
    expect(explainAt("python", "def area(w, h):", "def")?.meaning).toMatch(/function/);
    expect(explainAt("sql", "SELECT name FROM users", "SELECT")?.meaning).toMatch(/columns/);
    expect(explainAt("javascript", "const x = 1;", "const")?.meaning).toMatch(/never changes/);
  });
  it("says nothing for unknown words or languages", () => {
    expect(explainAt("javascript", "const banana = 1;", "banana")).toBeNull();
    expect(explainAt("go", "x := 1", "x")).toBeNull();
    expect(explainAt("javascript", "", null)).toBeNull();
  });
  it("keeps every boilerplate explanation short", () => {
    for (const entry of BOILERPLATE) expect(entry.meaning.length).toBeLessThan(120);
  });
});

describe("hiring journeys", () => {
  it("each has skills, rounds that start with its assessment, and a runnable test", async () => {
    const { getPracticeTask } = await import("./practice/index.js");
    expect(HIRING.length).toBeGreaterThanOrEqual(10);
    for (const journey of HIRING) {
      expect(journey.skills.length).toBeGreaterThan(1);
      expect(journey.rounds[0]?.kind).toBe("oa");
      const test = findTest(journey.oa.testId);
      expect(test?.test.sets.length).toBe(2);
      for (const set of test?.test.sets ?? []) {
        expect(set).toHaveLength(3);
        for (const id of set) expect(getPracticeTask(id), id).toBeDefined();
      }
    }
    expect(new Set(HIRING.map((journey) => journey.id)).size).toBe(HIRING.length);
  });
  it("asks every interview round's questions in our own words", () => {
    for (const prompts of Object.values(ROUND_PROMPTS)) {
      expect(prompts.length).toBeGreaterThanOrEqual(4);
      for (const prompt of prompts) expect(prompt.endsWith("?") || prompt.endsWith(".")).toBe(true);
    }
  });
});

describe("the AI agent round", () => {
  it("is a 45-minute test of the agent round's three tasks", () => {
    const found = findTest(AGENT_ROUND_TEST.id);
    expect(found?.test.minutes).toBe(45);
    for (const id of found?.test.sets.flat() ?? []) expect(getTask(id), id).toBeDefined();
  });
});
