import { PGlite } from "@electric-sql/pglite";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DESK_COURSES_INFO,
  answerSqlCheck,
  ENGINE_FILE,
  ENGINE_GIVEN,
  isEngineLanguage,
  runEngine,
  type DeskCourseId,
} from "@witness/shared";
import { BANK_CARDS } from "../bank/cards.js";
import { DESK_COURSES, DESK_LESSONS, DESK_PREFIX } from "../index.js";
import {
  addChapters,
  addLong,
  addMore,
  addSolved,
  inBookOrder,
  putTraces,
  readOrder,
  withBook,
  type Traces,
} from "./book.js";
import { BANK_BUILT } from "../bank/private.js";
import { MORE } from "../more.generated.js";
import { moduleTitles, writtenSolved } from "./written.js";
import { loadNoteLesson, NOTE_LESSONS } from "./index.js";
import { parseDiagram, parseNotes } from "./parse.js";
import { courseReader } from "../course-file.js";
import { DESK_TASK_CARDS } from "../generated/cards.js";
import { cutGiven } from "../workbook/engines.js";
import { DESK_TASKS_BY_MODULE, levelsIn } from "../workbook/levels.js";
import { readWorkbook, withWorkbook } from "../workbook/render.js";
import { readNotes, renderNotes, withDeep } from "./render.js";

/** As `pnpm gen:desk` reads them: from a course's own file, or from the older folders. */
const text = (folder: string, course: string) => {
  const file = new URL(`../../../${folder}/${course}.txt`, import.meta.url);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
};
const whole = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
const readOwn = courseReader(text);
const chapters = (course: DeskCourseId) => text("textbook", course);
const withChapters = withBook(readOwn, chapters);
const read = (folder: "notes" | "deep" | "workbook") =>
  folder === "notes" ? readOwn("notes") : withChapters(folder);
const notes = addChapters(readNotes(read("notes")), chapters);
/** The notes with each module's lab, questions and missing problems from the workbook. */
const book = readWorkbook(read("workbook"), (name, language) =>
  cutGiven(text("given", name) ?? "", language),
);
/** And the longer lessons: an easy start, how it's used at work, and the research level. */
const traces = JSON.parse(whole("textbook/traces.json")) as Traces;
const titles = moduleTitles();
const deep = putTraces(
  addSolved(
    addMore(
      addLong(inBookOrder(withDeep(notes, read("deep")), chapters), (course) =>
        text("chapters", course),
      ),
      (course) => text("more", course),
    ),
    (course) => BANK_BUILT.filter((problem) => problem.course === course),
    writtenSolved((name) => whole(`solved/${name}.txt`)),
    MORE,
    (course, number) => titles.get(`${DESK_PREFIX[course]}-${String(number)}`),
  ),
  traces,
);
const levels = levelsIn(notes, DESK_TASKS_BY_MODULE);
const full = withWorkbook(deep, book, (course, number) =>
  levels(`${DESK_PREFIX[course]}-${number}`),
);
const everyLesson = full.flatMap(([, modules]) => modules.flatMap((module) => module.lessons));
const lessons = notes.flatMap(([, modules]) => modules.flatMap((module) => module.lessons));

describe("the courses", () => {
  it("give every module a graded problem, and a course as many hours as its content needs", () => {
    const minutes = new Map(DESK_LESSONS.map((lesson) => [lesson.id, lesson.minutes]));
    const level = new Map(
      [...DESK_TASK_CARDS, ...BANK_CARDS].map((task) => [task.id, task.difficulty]),
    );
    const problem = { easy: 15, medium: 30, hard: 48 };
    for (const course of DESK_COURSES) {
      // With the practice that scripts/hours.mts counts for data structures and algorithms.
      let total = course.id.startsWith("dsa_") ? 8 * 60 : 0;
      for (const module of course.levels.flatMap((entry) => entry.modules)) {
        expect(module.taskIds?.length ?? 0, `${course.id}: ${module.title}`).toBeGreaterThan(0);
        for (const id of module.lessonIds) total += minutes.get(id) ?? 0;
        for (const id of module.taskIds ?? []) total += problem[level.get(id) ?? "medium"];
      }
      const told = DESK_COURSES_INFO[course.id as keyof typeof DESK_COURSES_INFO].hours;
      expect(Math.abs(told - total / 60), `${course.id}: ${total / 60} hours`).toBeLessThan(2);
    }
  });
});

describe("the notes", () => {
  it("match their text files: run `pnpm gen:desk` after changing one", () => {
    for (const [path, text] of Object.entries(renderNotes(full, readOrder(chapters))))
      if (path !== "load.ts")
        expect(readFileSync(new URL(path, import.meta.url), "utf8"), path).toBe(text);
  });

  it("open with their text, and list without it", async () => {
    expect(NOTE_LESSONS.map((lesson) => lesson.id)).toEqual(everyLesson.map((lesson) => lesson.id));
    for (const lesson of NOTE_LESSONS) {
      expect(lesson.blocks).toEqual([]);
      expect((await loadNoteLesson(lesson.id))?.blocks.length, lesson.id).toBeGreaterThan(1);
    }
    expect(await loadNoteLesson("ai-nothing")).toBeUndefined();
    const ids = DESK_LESSONS.map((lesson) => lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
    // It opens every course's file: on a busy machine that takes longer than the usual five seconds.
  }, 30_000);

  it("fill each module once, with at least two lessons, and problems that exist", () => {
    const bank = new Set([...BANK_CARDS, ...DESK_TASK_CARDS].map((card) => card.id));
    const used: string[] = [];
    for (const [course, modules] of full) {
      const numbers = modules.map((module) => module.number);
      expect(new Set(numbers).size, course).toBe(numbers.length);
      const built = DESK_COURSES.find((entry) => entry.id === course)?.levels.flatMap(
        (level) => level.modules,
      );
      for (const module of modules) {
        const name = `${DESK_PREFIX[course]}-${module.number}`;

        const found = built?.find((entry) => entry.id === name);
        expect(found?.ready, name).toBe(true);
        for (const lesson of module.lessons) expect(found?.lessonIds, name).toContain(lesson.id);
        for (const task of module.tasks) expect(bank, `${name}: ${task}`).toContain(task);
        used.push(...module.tasks);
      }
    }
    expect(used.filter((id, i) => used.indexOf(id) !== i)).toEqual([]);
  });

  it("each hold enough to read, and a question with different options", () => {
    for (const lesson of lessons) {
      const words = JSON.stringify(lesson.blocks).split(/\s+/).length;
      expect(words, lesson.id).toBeGreaterThan(45);
      const checks = lesson.blocks.flatMap((block) => (block.type === "check" ? [block] : []));
      expect(checks.length, lesson.id).toBeGreaterThan(0);
      for (const check of checks) {
        expect(new Set(check.options).size, check.id).toBe(check.options.length);
        expect(check.options[check.answer], check.id).toBeDefined();
      }
    }
  });

  it("have longer lessons that show and don't only tell: a table, a picture or code to run", () => {
    const long = deep
      .flatMap(([, modules]) => modules.flatMap((module) => module.lessons))
      .filter((lesson) => /-(start|core|deep)$/.test(lesson.id));
    expect(long.length).toBeGreaterThan(20);
    for (const lesson of long) {
      const words = JSON.stringify(lesson.blocks).split(/\s+/).length;
      expect(words, lesson.id).toBeGreaterThan(70);
      const shown = "table diagram tryit formula code define steps visual sim worked".split(" ");
      expect(
        lesson.blocks.some((block) => shown.includes(block.type)),
        lesson.id,
      ).toBe(true);
    }
  });

  it("refuse text that's written wrongly, with the line it's on", () => {
    expect(() => parseNotes("Hello", "ai-x")).toThrow(/line 1/);
    expect(() => parseNotes("# 1\n## Title only", "ai-x")).toThrow(/line 2/);
    expect(() => parseNotes("# 1\n## 5 | A\n~ nothing | a | b", "ai-x")).toThrow(/no lab/);
  });
});

describe("a diagram written as text", () => {
  const read = (...lines: string[]) => {
    const block = parseDiagram(lines, "A picture");
    if (block.type !== "diagram") throw new Error("not a diagram");
    return block;
  };

  it("writes an answer on the arrow that leaves its question", () => {
    const { nodes, edges } = read(
      "(Start) -> {Enough?} : yes -> Clean",
      "{Enough?} : no -> [Get more]",
    );
    expect(nodes.map(({ text, shape }) => `${text} ${shape}`)).toEqual([
      "Start round",
      "Enough? choice",
      "Clean box",
      "Get more box",
    ]);
    expect(edges).toEqual([
      { from: "Start", to: "Enough?" },
      { from: "Enough?", to: "Clean", label: "yes" },
      { from: "Enough?", to: "Get more", label: "no" },
    ]);
  });

  it("writes words at the end of a line on the arrow before them", () => {
    expect(read("A -> B : sends").edges).toEqual([{ from: "A", to: "B", label: "sends" }]);
  });

  it("no lesson shows the marks it was written with", () => {
    for (const { id, blocks } of everyLesson)
      for (const block of blocks)
        if (block.type === "diagram")
          for (const { text } of block.nodes) expect(text, id).not.toMatch(/^[[{(].+[\]})] : /);
  });
});

describe("the notes' cells", () => {
  for (const lesson of everyLesson)
    lesson.blocks.forEach((block, index) => {
      if (block.type !== "tryit") return;
      const language = block.language ?? "python";
      if (isEngineLanguage(language)) {
        it(`${lesson.id} cell ${index} works out`, () => {
          const files = { [ENGINE_FILE[language]]: block.code, [ENGINE_GIVEN]: block.data ?? "" };
          const run = runEngine(files, [], language);
          expect(run.problems).toEqual([]);
          expect(run.output.length + (run.table?.rows.length ?? 0)).toBeGreaterThan(0);
        });
        return;
      }
      if (language === "sql") {
        it(`${lesson.id} cell ${index} gives rows`, async () => {
          const db = new PGlite();
          const check = { kind: "sql", label: "", rows: [] } as const;
          const done = await answerSqlCheck(db, block.code, { ...check, rows: [] });
          await db.close();
          expect(done).toMatchObject({ ok: true });
          if (done.ok) expect(done.rows.length).toBeGreaterThan(0);
        }, 60_000);
        return;
      }
      it(`${lesson.id} cell ${index} runs and prints something`, () => {
        const dir = mkdtempSync(join(tmpdir(), "witness-notes-"));
        try {
          writeFileSync(join(dir, "main.py"), block.code);
          const done = spawnSync("python3", ["-B", "main.py"], {
            cwd: dir,
            encoding: "utf8",
            timeout: 60_000,
            env: { ...process.env, MPLBACKEND: "Agg", MPLCONFIGDIR: dir },
          });
          expect(done.stderr.replace(/^.*Warning.*\n?.*\n?/gm, ""), done.stderr).toBe("");
          expect(done.status).toBe(0);
          // Training that blew up prints "error nan" and exits as if nothing were wrong.
          expect(done.stdout).not.toMatch(/(error|loss|spread|mean) +nan/);
          if (!/plt\./.test(block.code)) expect(done.stdout.trim()).not.toBe("");
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }, 90_000);
    });
});
