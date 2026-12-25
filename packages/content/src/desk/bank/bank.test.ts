import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PY_HARNESS,
  PY_HELPER_NAMES,
  pyJob,
  readPyAnswer,
  isEngineLanguage,
  runEngine,
  type Check,
  type Files,
  type PyCheck,
  type RunLanguage,
} from "@witness/shared";
import { DESK_TASKS } from "../index.js";
import { BANK_CARDS } from "./cards.js";
import { BANK_BUILT, BANK_FROM_SOURCE } from "./private.js";
import { BANK_FILES } from "./load.js";
import { WORK_ROWS } from "../workbook/generated/all.private.js";

const BANK_TASKS = (
  await Promise.all(Object.values(BANK_FILES).map(async (file) => (await file()).TASKS))
).flat();

/** Runs files and checks as the server does: in CPython, or in the sheet, model or terminal. */
function run(files: Files, checks: readonly Check[], language: RunLanguage) {
  if (isEngineLanguage(language)) return runEngine(files, checks, language);
  return runPython(files, checks);
}
function runPython(files: Files, checks: readonly Check[]) {
  const dir = mkdtempSync(join(tmpdir(), "witness-bank-"));
  try {
    for (const [name, text] of Object.entries(files))
      if (text !== undefined) writeFileSync(join(dir, name), text);
    writeFileSync(join(dir, "_h.py"), PY_HARNESS);
    const done = spawnSync("python3", ["-B", "_h.py"], {
      cwd: dir,
      input: JSON.stringify(pyJob(checks as PyCheck[], false)),
      encoding: "utf8",
      timeout: 30_000,
    });
    const answer = readPyAnswer(done.stdout ?? "");
    if (!answer) throw new Error(`No answer from the harness: ${done.stderr}`);
    return answer;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("the problem bank", () => {
  it("matches its sources: run `pnpm gen:desk` after changing a problem", () => {
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
    expect([...BANK_TASKS].sort(byId)).toEqual([...BANK_FROM_SOURCE].sort(byId));
    expect(BANK_CARDS.map((card) => card.id)).toEqual(BANK_FROM_SOURCE.map((task) => task.id));
  });

  it("has ids and titles of its own", () => {
    const all = [...DESK_TASKS, ...BANK_TASKS];
    expect(new Set(all.map((task) => task.id)).size).toBe(all.length);
    const titles = BANK_TASKS.map((task) => task.title);
    expect(titles.filter((title, i) => titles.indexOf(title) !== i)).toEqual([]);
  });

  it("asks for no function that the checks have under the same name", () => {
    const helpers = /helpers = \{([^}]+)\}/.exec(PY_HARNESS)?.[1] ?? "";
    expect([...helpers.matchAll(/"(\w+)":/g)].map((hit) => hit[1])).toEqual(PY_HELPER_NAMES);
    for (const { task } of BANK_BUILT)
      for (const [, name = ""] of (task.starter["main.py"] ?? "").matchAll(
        /^(?:def|class) (\w+)/gm,
      ))
        expect(PY_HELPER_NAMES, task.id).not.toContain(name);
    for (const task of DESK_TASKS)
      for (const [, name = ""] of (task.starter["main.py"] ?? "").matchAll(
        /^(?:def|class) (\w+)/gm,
      ))
        expect(PY_HELPER_NAMES, task.id).not.toContain(name);
  });

  it("carries no solution or hidden check to the website", () => {
    const text = JSON.stringify(BANK_TASKS);
    for (const { task, secret } of BANK_BUILT) {
      for (const [file, solution = ""] of Object.entries(secret.solution))
        if (solution !== task.starter[file] && solution.length > 12)
          expect(text, `${task.id}: ${file}`).not.toContain(JSON.stringify(solution).slice(1, -1));
      for (const check of secret.hiddenChecks) {
        const shown = task.visibleChecks.map((c) => JSON.stringify(c));
        expect(shown, `${task.id}: a hidden check is shown`).not.toContain(JSON.stringify(check));
      }
      expect(secret.hiddenChecks.length, task.id).toBeGreaterThan(0);
      expect(task.visibleChecks.length, task.id).toBeGreaterThan(0);
    }
  });
});

/**
 * Every workbook problem was solved by its own solution when its answers were worked out, so only a
 * sample of those goes through the real harness here; the hand-written ones all do. BANK_ALL=1 runs
 * every one.
 */
const rows = new Set(WORK_ROWS.map((row) => `pb-${row.slug}`));
const every = process.env["BANK_ALL"] ? 1 : 23;
/** Databases and compilers have tests of their own, in the API. */
const HERE = BANK_BUILT.filter(
  ({ task }) => task.language === "python" || isEngineLanguage(task.language),
);
const SAMPLED = HERE.filter(({ task }, i) => !rows.has(task.id) || i % every === 0);

describe.each(SAMPLED.map((built) => [built.task.id, built] as const))("%s", (_, built) => {
  const { task, secret } = built;
  it("is solved by its solution", () => {
    const answer = run(
      { ...task.starter, ...secret.solution },
      [...task.visibleChecks, ...secret.hiddenChecks],
      task.language,
    );
    expect(answer.results?.filter((r) => !r.passed)).toEqual([]);
    expect(answer.results).toHaveLength(task.visibleChecks.length + secret.hiddenChecks.length);
  });
  it("isn't solved by its starter", () => {
    const answer = run(task.starter, task.visibleChecks, task.language);
    expect(answer.results?.some((r) => !r.passed)).toBe(true);
  });
});
