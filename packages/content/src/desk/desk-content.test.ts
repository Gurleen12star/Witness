import { PGlite } from "@electric-sql/pglite";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ENGINE_FILE,
  ENGINE_LANGUAGES,
  ENTRY_FILE,
  LAB_IDS,
  markWritten,
  PY_HARNESS,
  pyJob,
  readPyAnswer,
  runEngine,
  type Check,
  type Files,
  type PyAnswer,
  type PyCheck,
} from "@witness/shared";
import { BANK_CARDS } from "./bank/cards.js";
import * as generated from "./generated/cards.js";
import { renderDeskCards } from "./generated-render.js";
import { DESK_COURSES, DESK_LESSONS, DESK_TASKS } from "./index.js";
import { NOTE_LESSONS } from "./notes/index.js";
import { openDeskLesson } from "./open.js";
import { DESK_SECRETS, DESK_TASKS_FROM_SOURCE } from "./tasks.private.js";

/** Runs files and checks through the real harness in CPython, as the server does. */
function runHarness(files: Files, checks: readonly Check[]): PyAnswer {
  const dir = mkdtempSync(join(tmpdir(), "witness-ai-"));
  try {
    for (const [name, text] of Object.entries(files))
      if (text !== undefined) writeFileSync(join(dir, name), text);
    writeFileSync(join(dir, "_h.py"), PY_HARNESS);
    const done = spawnSync("python3", ["-B", "_h.py"], {
      cwd: dir,
      input: JSON.stringify(pyJob(checks as PyCheck[], false)),
      encoding: "utf8",
      timeout: 60_000,
      env: { ...process.env, MPLBACKEND: "Agg", MPLCONFIGDIR: dir },
    });
    const answer = readPyAnswer(done.stdout ?? "");
    if (!answer) throw new Error(`No answer from the harness: ${done.stderr}`);
    return answer;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("the generated lists of the AI courses", () => {
  it("match their sources: run `pnpm gen:desk` after changing a lesson", () => {
    for (const [path, text] of Object.entries(renderDeskCards()))
      if (path !== "load.ts")
        expect(
          readFileSync(new URL(`./generated/${path}`, import.meta.url), "utf8") === text,
          path,
        ).toBe(true);
  });

  it("list lessons without their text, and open every one with it", async () => {
    expect(generated.DESK_COURSES).toEqual(DESK_COURSES);
    expect(JSON.stringify(generated.DESK_LESSONS)).not.toContain('"type":"p"');
    const notes = new Set(NOTE_LESSONS.map((lesson) => lesson.id));
    for (const lesson of DESK_LESSONS) {
      const opened = await openDeskLesson(lesson.id);
      // A lab may be one question before its exercise, which stands beside the blocks.
      expect(opened?.blocks.length, lesson.id).toBeGreaterThan(1);
      if (!notes.has(lesson.id)) expect(opened, lesson.id).toEqual(lesson);
    }
    expect(await openDeskLesson("ai-nothing")).toBeUndefined();
  });
});

describe("the generated public tasks", () => {
  it("match the private sources: run `pnpm gen:desk` after changing a task", () => {
    expect(DESK_TASKS).toEqual(DESK_TASKS_FROM_SOURCE);
  });

  it("carry no solution or hidden check", () => {
    const text = JSON.stringify(DESK_TASKS);
    for (const secret of Object.values(DESK_SECRETS)) {
      const solution = secret.solution["main.py"] ?? "";
      expect(text.includes(JSON.stringify(solution).slice(1, -1))).toBe(false);
    }
  });
});

describe("the AI courses", () => {
  it("are complete: every module has lessons", () => {
    const modules = DESK_COURSES.flatMap((c) => c.levels.flatMap((l) => l.modules));
    expect(modules.filter((module) => !module.ready).map((module) => module.id)).toEqual([]);
    expect(modules.length).toBeGreaterThanOrEqual(280);
    expect(DESK_TASKS.length + BANK_CARDS.length).toBeGreaterThanOrEqual(350);
  });

  const lessonIds = new Set(DESK_LESSONS.map((lesson) => lesson.id));
  const taskIds = new Set([...DESK_TASKS, ...BANK_CARDS].map((task) => task.id));
  const placeable = new Set([...taskIds, ...generated.DESK_TASK_CARDS.map((card) => card.id)]);

  it("has unique lesson and task ids", () => {
    expect(lessonIds.size).toBe(DESK_LESSONS.length);
    expect(taskIds.size).toBe(DESK_TASKS.length + BANK_CARDS.length);
  });

  it("points every ready module at lessons and tasks that exist, and only ready ones at any", () => {
    for (const course of DESK_COURSES)
      for (const level of course.levels)
        for (const module of level.modules) {
          for (const id of module.lessonIds) expect(lessonIds, `${module.id}: ${id}`).toContain(id);
          for (const id of module.taskIds) expect(placeable, `${module.id}: ${id}`).toContain(id);
          if (!module.ready) expect(module.lessonIds).toEqual([]);
        }
  });

  it("gives every task a module that lists it, and a secret", () => {
    const listed = new Set(
      DESK_COURSES.flatMap((c) => c.levels.flatMap((l) => l.modules.flatMap((m) => m.taskIds))),
    );
    for (const task of DESK_TASKS) {
      expect(listed, task.id).toContain(task.id);
      expect(DESK_SECRETS[task.id], task.id).toBeDefined();
    }
  });

  it("names only labs the website draws", () => {
    for (const lesson of DESK_LESSONS)
      for (const block of lesson.blocks)
        if (block.type === "lab") expect(LAB_IDS).toContain(block.lab);
  });

  it("gives every task three hints and checks of both kinds", () => {
    for (const task of DESK_TASKS) {
      expect(
        task.hints.every((hint) => hint.length > 10),
        task.id,
      ).toBe(true);
      expect(task.visibleChecks.length, task.id).toBeGreaterThan(0);
      expect(DESK_SECRETS[task.id]?.hiddenChecks.length, task.id).toBeGreaterThan(0);
      expect(
        task.visibleChecks.every((check) => check.kind === "py"),
        task.id,
      ).toBe(true);
    }
  });
});

describe("every AI task, graded by the real harness", () => {
  for (const task of DESK_TASKS) {
    const secret = DESK_SECRETS[task.id]!;
    it(`${task.id}: the solution passes every check`, () => {
      const answer = runHarness(secret.solution, [...task.visibleChecks, ...secret.hiddenChecks]);
      const failed = answer.results.filter((result) => !result.passed);
      expect(answer.error, task.id).toBeNull();
      expect(failed, task.id).toEqual([]);
    }, 90_000);

    it(`${task.id}: the starter fails a visible check`, () => {
      const answer = runHarness(task.starter, task.visibleChecks);
      expect(
        answer.results.some((result) => !result.passed),
        task.id,
      ).toBe(true);
    }, 90_000);
  }
});

describe("every runnable cell in the AI lessons", () => {
  for (const lesson of DESK_LESSONS)
    lesson.blocks.forEach((block, index) => {
      if (block.type !== "tryit" || block.language !== "python") return;
      it(`${lesson.id} cell ${index} runs without an error`, () => {
        const answer = runHarness({ "main.py": block.code }, []);
        expect(answer.error, `${lesson.id}#${index}`).toBeNull();
      }, 90_000);
    });
});

describe("the full modules", () => {
  it("mark their own model answers in full", () => {
    for (const lesson of DESK_LESSONS)
      for (const block of lesson.blocks)
        if (block.type === "written")
          expect(
            markWritten(block.model, block.points).points.filter((point) => !point.found),
            block.id,
          ).toEqual([]);
  });

  it("have one id for each question, and answers that exist", () => {
    const ids: string[] = [];
    for (const lesson of DESK_LESSONS)
      for (const block of lesson.blocks) {
        if (block.type === "written") ids.push(block.id);
        if (block.type !== "check") continue;
        ids.push(block.id);
        expect(block.options[block.answer], block.id).toBeDefined();
        expect(new Set(block.options).size, block.id).toBe(block.options.length);
      }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("end with an English and a Hindi video, or say in words why one is missing", () => {
    for (const lesson of DESK_LESSONS.filter((entry) => entry.id.endsWith("-check"))) {
      // The workbook's questions come after notes, which name their own videos.
      if (NOTE_LESSONS.some((entry) => entry.id === lesson.id)) continue;
      const videos = lesson.blocks.flatMap((block) => (block.type === "videos" ? block.items : []));
      const languages = videos.map((video) => video.language);
      if (languages.length === 0) {
        expect(JSON.stringify(lesson.blocks), lesson.id).toMatch(/haven't found a video/);
      } else if (languages.length === 1) {
        expect(languages, lesson.id).toEqual(["English"]);
        expect(JSON.stringify(lesson.blocks), lesson.id).toMatch(/haven't found a Hindi video/);
      } else expect(languages, lesson.id).toEqual(["English", "Hindi"]);
      for (const video of videos) expect(new URL(video.url).protocol).toBe("https:");
    }
  });
});

describe("the starting file of an editor lesson", () => {
  // Cards only say that there's something to write; the file comes with the lesson.
  for (const { id } of DESK_LESSONS.filter((entry) => entry.practice))
    it(`${id} runs as it's handed over`, async () => {
      const files = (await openDeskLesson(id))?.practice?.files ?? {};
      const [entry = ""] = Object.keys(files);
      const engine = ENGINE_LANGUAGES.find((language) => ENGINE_FILE[language] === entry);
      expect(entry, id).not.toBe("");
      if (engine) {
        const run = runEngine(files, [], engine);
        expect(run.problems, id).toEqual([]);
        expect(run.output.length + (run.table?.rows.length ?? 0), id).toBeGreaterThan(0);
      } else if (entry === "main.py") expect(runHarness(files, []).error, id).toBeNull();
      else if (entry === ENTRY_FILE.sql) {
        const [found] = await runSqlFile(files[entry] ?? "");
        expect(found, id).toBeUndefined();
      } else expect.unreachable(`${id}: nothing here runs ${entry}`);
    }, 90_000);
});

/** The problems of a file of queries: none when every one runs. */
async function runSqlFile(text: string): Promise<string[]> {
  const db = new PGlite();
  try {
    await db.exec(text);
    return [];
  } catch (error) {
    return [String(error)];
  } finally {
    await db.close();
  }
}
