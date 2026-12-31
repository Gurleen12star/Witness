import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COURSES, getLesson, openLesson } from "../index.js";
import { STACK_MORE_MINUTES } from "./more-load.js";
import { renderStackChapters } from "./render.js";

const read = (path: string) => {
  const folder = fileURLToPath(new URL(path, import.meta.url));
  return readdirSync(folder)
    .filter((name) => name.endsWith(".txt"))
    .sort()
    .map((name): [string, string] => [
      name.replace(".txt", ""),
      readFileSync(`${folder}/${name}`, "utf8"),
    ]);
};

describe("the long texts of full stack", () => {
  it("match their files: run `pnpm gen:chapters` after changing one", () => {
    const files = renderStackChapters(read("../../chapters/stack"), read("../../more/stack"));
    for (const [path, text] of Object.entries(files)) {
      const file = new URL(path, import.meta.url);
      expect(existsSync(file) && readFileSync(file, "utf8") === text, path).toBe(true);
    }
  });

  it("add to sections that exist, before the questions these end with", async () => {
    const known = new Set(
      COURSES.flatMap((course) => course.levels)
        .flatMap((level) => level.modules)
        .flatMap((module) => module.lessonIds),
    );
    for (const id of Object.keys(STACK_MORE_MINUTES)) {
      expect(known, id).toContain(id);
      const lesson = await openLesson(id);
      const own = getLesson(id);
      expect(lesson?.blocks.length ?? 0, id).toBeGreaterThan((own?.blocks.length ?? 0) + 3);
      expect(lesson?.blocks.at(-1)?.type, id).toBe("check");
      expect(lesson?.minutes, id).toBe(own?.minutes);
    }
  });

  it("have programs that run and print something", async () => {
    for (const id of new Set(Object.keys(STACK_MORE_MINUTES)))
      for (const block of (await openLesson(id))?.blocks ?? [])
        if (block.type === "tryit" && block.language === "python") {
          const done = spawnSync("python3", ["-c", block.code], { encoding: "utf8" });
          expect(done.stderr, id).toBe("");
          expect(done.stdout.trim(), id).not.toBe("");
        }
  });
});
