import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { LAB_IDS, markWritten, type Block } from "@witness/shared";
import { isLabModuleId, LAB_CARDS, LAB_SHELVES, loadLab, type LabModule } from "./index.js";

const modules = new Map<string, LabModule>();
beforeAll(async () => {
  for (const card of LAB_CARDS) {
    const found = await loadLab(card.id);
    if (found) modules.set(card.id, found);
  }
});

const get = (id: string): LabModule => {
  const found = modules.get(id);
  if (!found) throw new Error(`${id} has no text`);
  return found;
};

describe("the Lab", () => {
  it("has one module for every simulation the website draws, each on a shelf", () => {
    expect(LAB_CARDS.map((card) => card.sim).sort()).toEqual([...LAB_IDS].sort());
    const shelves = new Set(LAB_SHELVES.map((shelf) => shelf.id));
    for (const card of LAB_CARDS) expect(shelves).toContain(card.shelf);
    for (const shelf of LAB_SHELVES)
      expect(LAB_CARDS.filter((card) => card.shelf === shelf.id).length).toBeGreaterThan(2);
  });

  it("knows its own ids", async () => {
    expect(isLabModuleId("lab-tokenizer")).toBe(true);
    expect(isLabModuleId("lab-nothing")).toBe(false);
    expect(await loadLab("lab-nothing")).toBeUndefined();
  });
});

describe.each(LAB_CARDS.map((card) => card.id))("%s", (id) => {
  it("has all six parts", () => {
    const lab = get(id);
    expect(lab.theory.length).toBeGreaterThanOrEqual(4);
    expect(lab.meaning.length).toBeGreaterThanOrEqual(3);
    expect(lab.goal.length).toBeGreaterThan(20);
    expect(lab.tryIt.goal.length).toBeGreaterThan(20);
    expect(lab.check.filter((block) => block.type === "check").length).toBeGreaterThanOrEqual(2);
    expect(lab.check.filter((block) => block.type === "written")).toHaveLength(1);
  });

  it("marks its own good answers in full, and an empty-handed one at nothing", () => {
    const lab = get(id);
    const written = [
      lab.read,
      ...lab.check.filter((b): b is Extract<Block, { type: "written" }> => b.type === "written"),
    ];
    for (const item of written) {
      const mark = markWritten(item.model, item.points);
      expect(
        mark.points.filter((point) => !point.found).map((point) => point.label),
        item.question,
      ).toEqual([]);
      const vague = markWritten(
        "I honestly have never thought about this before and cannot say",
        item.points,
      );
      expect(vague.score, item.question).toBeLessThan(item.points.length);
    }
  });

  it("asks questions whose answer exists, with four different options", () => {
    for (const block of get(id).check) {
      if (block.type !== "check") continue;
      expect(new Set(block.options).size).toBe(block.options.length);
      expect(block.options[block.answer]).toBeDefined();
    }
  });

  it("has code that runs", () => {
    const dir = mkdtempSync(join(tmpdir(), "witness-lab-"));
    try {
      writeFileSync(join(dir, "main.py"), get(id).tryIt.code);
      const run = spawnSync("python3", ["-B", "-W", "error::SyntaxWarning", "main.py"], {
        cwd: dir,
        encoding: "utf8",
        timeout: 60_000,
      });
      expect(run.stderr, id).toBe("");
      expect(run.stdout.trim().length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 70_000);
});

describe("formulas", () => {
  it("are written as text people can read, not as LaTeX", () => {
    const text = JSON.stringify([...modules.values()]);
    const found = [...text.matchAll(/"type":"formula","text":"((?:[^"\\]|\\.)*)"/g)];
    expect(found.length).toBeGreaterThan(50);
    for (const [, formula = ""] of found) expect(formula).not.toMatch(/\\\\|\^\{|_\{/);
  });
});
