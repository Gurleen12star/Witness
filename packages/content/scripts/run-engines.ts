import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { engineRuns, type EngineProblem, type RunAnswers } from "../src/desk/workbook/engines.js";

/** Runs a problem's own solution on each of its tests: PostgreSQL, C++ or Java. */
export async function runAll(problem: EngineProblem): Promise<RunAnswers> {
  const answer = problem.blocks.find((block) => block.name === "answer")?.text ?? "";
  const tests = engineRuns(problem);
  const out: RunAnswers = {};
  if (problem.language === "sql") {
    for (const setup of tests) {
      const db = new PGlite();
      try {
        await db.exec(setup);
        const results = await db.exec(answer, { rowMode: "array" });
        const last = results.filter((result) => result.fields.length).at(-1);
        // PostgreSQL sends its “numeric” type as text; a check compares numbers.
        const rows = ((last?.rows ?? []) as unknown[][]).map((row) =>
          row.map((cell, i) =>
            last?.fields[i]?.dataTypeID === 1700 && cell !== null ? Number(cell) : cell,
          ),
        );
        if (!rows.length) throw new Error("the answer gives no rows");
        out[setup] = JSON.stringify(rows, (_, value: unknown) =>
          typeof value === "bigint" ? Number(value) : value,
        );
      } catch (error) {
        throw new Error(
          `${problem.slug}: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      } finally {
        await db.close();
      }
    }
    return out;
  }
  const dir = mkdtempSync(join(tmpdir(), "witness-gen-"));
  try {
    const java = problem.language === "java";
    writeFileSync(join(dir, java ? "Main.java" : "main.cpp"), answer);
    const built = java
      ? spawnSync("javac", ["-d", ".", "Main.java"], { cwd: dir, encoding: "utf8" })
      : spawnSync("g++", ["-std=c++20", "-O1", "-Wall", "-pthread", "-o", "prog", "main.cpp"], {
          cwd: dir,
          encoding: "utf8",
        });
    if (built.status !== 0) throw new Error(`${problem.slug}: ${built.stderr}`);
    for (const input of tests) {
      const done = spawnSync(java ? "java" : "./prog", java ? ["Main"] : [], {
        cwd: dir,
        input: `${input}\n`,
        encoding: "utf8",
        timeout: 10_000,
      });
      if (done.status !== 0 || !done.stdout.trim())
        throw new Error(`${problem.slug} on “${input}”: ${done.stderr || "prints nothing"}`);
      out[input] = done.stdout.replace(/[ \t]+$/gm, "").replace(/\n+$/, "");
    }
    return out;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
