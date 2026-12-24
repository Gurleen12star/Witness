import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  isFilePath,
  markWritten,
  placeChange,
  PY_HARNESS,
  pyJob,
  readFiles,
  readPyAnswer,
  reviewBoard,
  type Check,
  type Files,
  type PyAnswer,
  type PyCheck,
} from "@witness/shared";
import { loadSim, SIM_CARDS } from "./index.js";
import { SIM_BUILT } from "./private.js";
import { renderSims } from "./render.js";

function runHarness(files: Files, checks: readonly Check[]): PyAnswer {
  const dir = mkdtempSync(join(tmpdir(), "witness-sim-"));
  try {
    for (const [name, text] of Object.entries(files))
      if (text !== undefined) {
        mkdirSync(dirname(join(dir, name)), { recursive: true });
        writeFileSync(join(dir, name), text);
      }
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

describe("the generated simulations", () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), "generated");
  it("match the private sources: run `pnpm gen:sims` after changing a round", () => {
    for (const [name, text] of Object.entries(renderSims()))
      expect(readFileSync(join(dir, name), "utf8"), name).toBe(text);
  });
  it("never carry a solution or a hidden test", () => {
    const text = Object.values(renderSims()).join("\n");
    for (const { round, secret } of SIM_BUILT) {
      if (!secret) continue;
      for (const [file, code] of Object.entries(secret.solution))
        expect(text.includes(JSON.stringify(code).slice(1, -1)), `${round.id} ${file}`).toBe(false);
      for (const check of secret.hiddenChecks)
        expect(text.includes(JSON.stringify(check.label)), `${round.id}: ${check.label}`).toBe(
          false,
        );
    }
  });
  it("loads each round by its id, and nothing else", async () => {
    for (const card of SIM_CARDS) expect((await loadSim(card.id))?.round.id).toBe(card.id);
    expect(await loadSim("sim-none")).toBeUndefined();
  });
});

describe("every simulation", () => {
  it("has its own id and title", () => {
    expect(new Set(SIM_BUILT.map((b) => b.round.id)).size).toBe(SIM_BUILT.length);
    expect(new Set(SIM_BUILT.map((b) => b.round.title)).size).toBe(SIM_BUILT.length);
    for (const { round } of SIM_BUILT) expect(round.id).toMatch(/^sim-[a-z0-9-]{3,56}$/);
  });

  for (const { round, task, secret } of SIM_BUILT) {
    describe(round.id, () => {
      it("is complete enough to teach and to judge", () => {
        expect(round.question.story.length).toBeGreaterThanOrEqual(2);
        expect(round.question.must.length).toBeGreaterThanOrEqual(3);
        expect(round.question.theory.length).toBeGreaterThanOrEqual(3);
        expect(round.question.client.length).toBeGreaterThanOrEqual(3);
        expect(round.data.files.length).toBeGreaterThanOrEqual(1);
        expect(round.data.look.length).toBeGreaterThanOrEqual(1);
        expect(round.data.ignore.length).toBeGreaterThanOrEqual(1);
        expect(round.data.traps.length).toBeGreaterThanOrEqual(1);
        expect(round.examples.items.length).toBeGreaterThanOrEqual(2);
        // An agent round's playground is the agent itself, running.
        if (round.agent) expect(round.agent.tries.length).toBeGreaterThanOrEqual(3);
        else expect(round.playground.length).toBeGreaterThanOrEqual(2);
        expect(round.defend.length).toBeGreaterThanOrEqual(2);
      });
      it("marks its own model answers in full", () => {
        expect(reviewBoard(round.board.model, round.board.needs)).toMatchObject({ share: 1 });
        for (const item of round.defend)
          expect(markWritten(item.model, item.points).points.filter((p) => !p.found)).toEqual([]);
        for (const section of round.proposal ?? [])
          expect(
            markWritten(section.model, section.points).points.filter((p) => !p.found),
            section.title,
          ).toEqual([]);
      });
      if (!task || !secret) {
        it("has a proposal, since it has no code", () => {
          expect(round.proposal?.length).toBeGreaterThanOrEqual(3);
        });
        return;
      }
      it("has files the server accepts, a file to write, and help that fits", () => {
        expect(readFiles(task.starter)).not.toBeNull();
        expect(round.write.length).toBeGreaterThan(0);
        for (const file of round.write) expect(task.starter[file], file).toBeDefined();
        for (const file of Object.keys(task.starter)) expect(isFilePath(file), file).toBe(true);
        expect(round.assistant.plan.length).toBeGreaterThanOrEqual(3);
        expect(round.assistant.changes.some((c) => c.flaw)).toBe(true);
        expect(round.assistant.changes.some((c) => !c.flaw)).toBe(true);
        for (const change of round.assistant.changes) expect(round.write).toContain(change.file);
        expect(secret.hiddenChecks.length).toBeGreaterThanOrEqual(3);
      });
      it("has assistant changes that fit the file as it's handed over", () => {
        const { changes } = round.assistant;
        for (const change of changes) {
          const before = changes.find((entry) => entry.id === change.after);
          expect(Boolean(change.after), change.title).toBe(Boolean(before));
          let after: string = task.starter[change.file as keyof Files] ?? "";
          for (const step of before ? [before, change] : [change]) {
            const placed = placeChange(after, step);
            expect(["replaced", "started"], `${step.title} has no place`).toContain(placed.how);
            after = placed.after;
          }
          const parsed = spawnSync(
            "python3",
            ["-c", "import ast,sys; ast.parse(sys.stdin.read())"],
            {
              input: after,
              encoding: "utf8",
            },
          );
          expect(parsed.stderr, `${change.title}\n${after}`).toBe("");
        }
      });
      it("is solved by its solution, main.py included", () => {
        const answer = runHarness({ ...task.starter, ...secret.solution }, [
          ...task.visibleChecks,
          ...secret.hiddenChecks,
        ]);
        expect(answer.error).toBeNull();
        expect(answer.results.filter((r) => !r.passed)).toEqual([]);
      }, 60_000);
      it("starts running but not yet passing", () => {
        const answer = runHarness(task.starter, task.visibleChecks);
        expect(answer.results.some((r) => !r.passed)).toBe(true);
      }, 60_000);
    });
  }
});

describe("formulas in the rounds", () => {
  it("are written as text people can read, not as LaTeX", () => {
    const text = JSON.stringify(SIM_BUILT.map((built) => [built.round, built.task]));
    for (const [, formula = ""] of text.matchAll(/"type":"formula","text":"((?:[^"\\]|\\.)*)"/g))
      expect(formula).not.toMatch(/\\\\|\^\{|_\{/);
  });
});
