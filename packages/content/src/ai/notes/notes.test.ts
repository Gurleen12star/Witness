import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BANK_CARDS } from "../bank/cards.js";
import { AI_COURSES, AI_LESSONS, AI_PREFIX } from "../index.js";
import { loadNoteLesson, NOTE_LESSONS } from "./index.js";
import { parseNotes } from "./parse.js";
import { readNotes, renderNotes } from "./render.js";

const notes = readNotes((course) => {
  const file = new URL(`../../../notes/${course}.txt`, import.meta.url);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
});
const lessons = notes.flatMap(([, modules]) => modules.flatMap((module) => module.lessons));

describe("the notes", () => {
  it("match their text files: run `pnpm gen:ai` after changing one", () => {
    for (const [path, text] of Object.entries(renderNotes(notes)))
      if (path !== "load.ts")
        expect(readFileSync(new URL(path, import.meta.url), "utf8"), path).toBe(text);
  });

  it("open with their text, and list without it", async () => {
    expect(NOTE_LESSONS.map((lesson) => lesson.id)).toEqual(lessons.map((lesson) => lesson.id));
    for (const lesson of NOTE_LESSONS) {
      expect(lesson.blocks).toEqual([]);
      expect((await loadNoteLesson(lesson.id))?.blocks.length, lesson.id).toBeGreaterThan(3);
    }
    expect(await loadNoteLesson("ai-nothing")).toBeUndefined();
    const ids = AI_LESSONS.map((lesson) => lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("fill each module once, with at least two lessons, and problems that exist", () => {
    const bank = new Set(BANK_CARDS.map((card) => card.id));
    const used: string[] = [];
    for (const [course, modules] of notes) {
      const numbers = modules.map((module) => module.number);
      expect(new Set(numbers).size, course).toBe(numbers.length);
      const built = AI_COURSES.find((entry) => entry.id === course)?.levels.flatMap(
        (level) => level.modules,
      );
      for (const module of modules) {
        const name = `${AI_PREFIX[course]}-${module.number}`;
        expect(module.lessons.length, name).toBeGreaterThanOrEqual(2);
        const found = built?.find((entry) => entry.id === name);
        expect(found?.ready, name).toBe(true);
        expect(found?.lessonIds, name).toEqual(module.lessons.map((lesson) => lesson.id));
        for (const task of module.tasks) expect(bank, `${name}: ${task}`).toContain(task);
        used.push(...module.tasks);
      }
    }
    expect(used.filter((id, i) => used.indexOf(id) !== i)).toEqual([]);
  });

  it("each hold enough to read, and a question with different options", () => {
    for (const lesson of lessons) {
      const words = JSON.stringify(lesson.blocks).split(/\s+/).length;
      expect(words, lesson.id).toBeGreaterThan(125);
      const checks = lesson.blocks.flatMap((block) => (block.type === "check" ? [block] : []));
      expect(checks.length, lesson.id).toBeGreaterThan(0);
      for (const check of checks) {
        expect(new Set(check.options).size, check.id).toBe(check.options.length);
        expect(check.options[check.answer], check.id).toBeDefined();
      }
    }
  });

  it("refuse text that's written wrongly, with the line it's on", () => {
    expect(() => parseNotes("Hello", "ai-x")).toThrow(/line 1/);
    expect(() => parseNotes("# 1\n## Title only", "ai-x")).toThrow(/line 2/);
    expect(() => parseNotes("# 1\n## 5 | A\n~ nothing | a | b", "ai-x")).toThrow(/no lab/);
  });
});

describe("the notes' cells", () => {
  for (const lesson of lessons)
    lesson.blocks.forEach((block, index) => {
      if (block.type !== "tryit") return;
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
