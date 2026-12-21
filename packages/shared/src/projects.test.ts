import { describe, expect, it } from "vitest";
import {
  PROJECTS,
  PUBLIC_PROJECT_SEED,
  generateProject,
  meetsTarget,
  projectCsv,
  readPredictions,
  scoreProject,
} from "./projects.js";

describe("projects", () => {
  it("generate the same data for the same seed, and different data for another", () => {
    for (const project of PROJECTS) {
      const a = generateProject(project, "s1");
      expect(generateProject(project, "s1")).toEqual(a);
      expect(generateProject(project, "s2").test).not.toEqual(a.test);
      expect(a.train).toHaveLength(project.trainRows);
      expect(a.test).toHaveLength(project.testRows);
      for (const row of a.train) expect(row.features).toHaveLength(project.columns.length);
    }
  });

  it("write a test file without labels and a training file with them", () => {
    const project = PROJECTS[0]!;
    const data = generateProject(project, PUBLIC_PROJECT_SEED);
    const train = projectCsv(project, data, "train").split("\n");
    const test = projectCsv(project, data, "test").split("\n");
    expect(train[0]).toBe(["id", ...project.columns, project.label].join(","));
    expect(test[0]).toBe(["id", ...project.columns].join(","));
    expect(test[1]?.split(",")).toHaveLength(project.columns.length + 1);
  });

  it("quote text with commas and quotes", () => {
    const project = PROJECTS.find((p) => p.id === "reviews")!;
    const line = projectCsv(project, generateProject(project, "x"), "train").split("\n")[1] ?? "";
    expect(line).toMatch(/^0,".*",[01]$/);
  });

  it("read predictions strictly", () => {
    expect(readPredictions("id,prediction\n0,1\n1,0\n", 2)).toEqual({ ok: true, values: [1, 0] });
    expect(readPredictions("0,1\n", 2)).toMatchObject({
      ok: false,
      message: expect.stringContaining("Id 1"),
    });
    expect(readPredictions("0,1\n0,1\n1,0", 2)).toMatchObject({
      ok: false,
      message: expect.stringContaining("twice"),
    });
    expect(readPredictions("0,1\n5,1", 2)).toMatchObject({ ok: false });
    expect(readPredictions("0,yes\n1,0", 2)).toMatchObject({ ok: false });
  });

  it("score each metric", () => {
    expect(scoreProject("accuracy", [1, 0, 1, 1], [1, 0, 0, 1])).toBe(0.75);
    expect(scoreProject("f1", [1, 0, 1, 1], [1, 1, 0, 1])).toBeCloseTo(0.6667, 4);
    expect(scoreProject("f1", [0, 0], [0, 0])).toBe(0);
    expect(scoreProject("rmse", [1, 2], [1, 4])).toBeCloseTo(Math.sqrt(2), 4);
  });

  it("know which way is better", () => {
    const flats = PROJECTS.find((p) => p.id === "flat-prices")!;
    expect(meetsTarget(flats, 5)).toBe(true);
    expect(meetsTarget(flats, 50)).toBe(false);
    expect(meetsTarget(PROJECTS[0]!, 0.9)).toBe(true);
  });

  it("have labels a model can learn: not all one class", () => {
    for (const id of ["churn", "patterns", "reviews"]) {
      const project = PROJECTS.find((p) => p.id === id)!;
      const labels = generateProject(project, PUBLIC_PROJECT_SEED).train.map((r) => r.label);
      const share = labels.filter((l) => l === labels[0]).length / labels.length;
      expect(share).toBeLessThan(0.85);
    }
  });
});
