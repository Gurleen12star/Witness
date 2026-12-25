import { DESK_COURSES_INFO, type DeskCourseId } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { arrow, layersOf, lineOf, needsInside, outline } from "./flow";

const all = Object.keys(DESK_COURSES_INFO) as DeskCourseId[];

describe("the plan as a workflow", () => {
  it("places every course once, after everything it needs", () => {
    const layers = layersOf(all);
    const nodes = layers.flat();
    expect(nodes.map((node) => node.id).sort()).toEqual([...all].sort());
    const at = new Map(layers.flatMap((layer, i) => layer.map((node) => [node.id, i] as const)));
    for (const node of nodes)
      for (const need of node.needs)
        expect(at.get(need), `${need} before ${node.id}`).toBeLessThan(at.get(node.id) ?? -1);
  });

  it("draws no arrow for what a nearer course already covers", () => {
    const wanted = new Set<DeskCourseId>(["python_ml", "maths_ml", "ml", "dl"]);
    expect(needsInside("dl", wanted)).toEqual(["ml"]);
    expect(needsInside("maths_ml", new Set<DeskCourseId>(["maths_ml"]))).toEqual([]);
  });

  it("follows a course both ways, and leaves its neighbours out", () => {
    const nodes = layersOf(["python_ml", "maths_ml", "ml", "dl", "mlops"]).flat();
    expect([...lineOf("dl", nodes)].sort()).toEqual(["dl", "maths_ml", "ml", "python_ml"]);
  });

  it("goes round a box that stands in the way", () => {
    const from = { x: 0, y: 0, w: 100, h: 50 };
    const between = { x: 0, y: 100, w: 100, h: 50 };
    const to = { x: 0, y: 170, w: 100, h: 50 };
    expect(arrow(from, between, [from, between, to])).not.toContain("Q");
    expect(arrow(from, to, [from, between, to])).toContain("Q-16,195");
  });

  it("draws every kind of box closed", () => {
    for (const kind of [
      "zero",
      "foundations",
      "data",
      "ml",
      "deep",
      "llm",
      "production",
      "career",
    ] as const) {
      const { edge } = outline(kind, { x: 0, y: 0, w: 180, h: 110 });
      expect(edge, kind).toMatch(/^M.*Z$/);
      expect(edge, kind).not.toContain("NaN");
    }
  });
});
