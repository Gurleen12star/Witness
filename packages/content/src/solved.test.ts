import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { solveChecks, solveFiles, type Files } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { getFoundrySecret, getFoundryTask } from "./foundry/private.js";
import { COURSES, DESK_COURSES, openLesson } from "./index.js";
import { readSolved, solvedProblem } from "./solved-read.js";

const HARNESS = `
def expect_equal(got, want):
    def same(x, y):
        if isinstance(x, float) or isinstance(y, float):
            return abs(x - y) <= 1.1e-5 or abs(x - y) <= 1e-9 * abs(y)
        if isinstance(x, (list, tuple)) and isinstance(y, (list, tuple)):
            return len(x) == len(y) and all(same(p, q) for p, q in zip(x, y))
        return x == y and type(x) == type(y)
    if not same(got, want):
        raise SystemExit(f"got {str(got)[:120]}, not {str(want)[:120]}")
`;

describe("solved problems", () => {
  it("have answers that pass every test of their problem", () => {
    for (const file of ["dsa", "hft"]) {
      const path = fileURLToPath(new URL(`../solved/${file}.txt`, import.meta.url));
      for (const entry of readSolved(readFileSync(path, "utf8"), file)) {
        const task = getFoundryTask(entry.id);
        const secret = getFoundrySecret(entry.id);
        expect(task?.solve, entry.id).toBeTruthy();
        if (!task?.solve || !secret) continue;
        const { fn, cases } = task.solve;
        const answer = solvedProblem(entry, task, secret).secret.solution as Files;
        const checks = solveChecks(fn, [...cases, ...(secret.hiddenCases ?? [])], "python");
        const program = [
          solveFiles(answer, fn, "python")["main.py"],
          HARNESS,
          ...checks.map((check) => ("test" in check ? check.test : "")),
          'print("all right")',
        ].join("\n");
        const run = spawnSync("python3", ["-"], { input: program, encoding: "utf8" });
        expect(run.stdout.trim() || run.stderr.trim().split("\n").at(-1), entry.id).toBe(
          "all right",
        );
      }
    }
  }, 120_000);

  it("stand at the end of a module's reading, and open", async () => {
    let count = 0;
    for (const module of [...COURSES, ...DESK_COURSES]
      .flatMap((course) => course.levels)
      .flatMap((level) => level.modules)) {
      const id = module.lessonIds.find((entry) => entry.endsWith("-solved"));
      if (!id) continue;
      count += 1;
      const lesson = await openLesson(id);
      expect(lesson?.title, id).toMatch(/^Solved/);
      expect(lesson?.blocks.filter((block) => block.type === "h").length, id).toBeGreaterThan(1);
    }
    expect(count).toBeGreaterThan(500);
  }, 60_000);
});
