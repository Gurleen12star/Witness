import { describe, expect, it } from "vitest";
import { artMeta, artwork } from "./artwork";
import { buildScene, penStroke, sceneOpacity, type SceneInput } from "./scene";
import { trefoilLines } from "./trefoil";

const base: SceneInput = {
  width: 1440,
  height: 900,
  time: 0,
  scrollY: 0,
  pointerX: 0,
  pointerY: 0,
  trefoilLines: 18,
};

describe("brand artwork", () => {
  it("has the ribbon outlines and a pen loop for each of its three lobes", () => {
    expect(artwork.ribbon.paths.length).toBeGreaterThan(0);
    expect(artwork.ribbon.pen).toHaveLength(3);
    for (const loop of artwork.ribbon.pen) {
      expect(loop.length).toBeGreaterThan(100);
      for (const [x, y, r] of loop) {
        expect(Math.abs(x)).toBeLessThan(artwork.ribbon.size[0] / 2 + 10);
        expect(Math.abs(y)).toBeLessThan(artwork.ribbon.size[1] / 2 + 10);
        expect(r).toBeGreaterThan(0);
      }
    }
  });

  it("stores the 22 contour rings as strokes, inside out", () => {
    expect(artwork.contours).toHaveLength(22);
    const lengths = artwork.contours.map((ring) => ring.length);
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    for (const ring of artwork.contours) {
      expect(ring.width).toBeGreaterThan(0.5);
      expect(ring.width).toBeLessThan(3);
    }
  });
});

describe("trefoil", () => {
  it("draws closed lines of finite points", () => {
    const lines = trefoilLines(10, 18, 260);
    expect(lines).toHaveLength(18);
    for (const line of lines) {
      expect(line.length).toBeGreaterThan(4);
      expect(line.points[0]).toBeCloseTo(line.points[line.points.length - 2] ?? NaN);
      expect(line.points.every(Number.isFinite)).toBe(true);
    }
  });
});

describe("pen loop", () => {
  it("draws, holds, erases and draws again", () => {
    expect(penStroke(0, 10, 1)).toEqual({ head: 0, tail: 0 });
    expect(penStroke(3, 10, 1).head).toBeGreaterThan(0);
    expect(penStroke(3, 10, 1).head).toBeLessThan(1);
    expect(penStroke(6, 10, 1)).toEqual({ head: 1, tail: 0 });
    const erasing = penStroke(9.5, 10, 1);
    expect(erasing.head).toBe(1);
    expect(erasing.tail).toBeGreaterThan(0);
    expect(penStroke(11.5, 10, 1).head).toBeLessThan(0.1);
  });

  it("starts lines a moment apart, so the pen moves from one to the next", () => {
    const scene = buildScene({ ...base, time: 2 }, artMeta);
    const heads = scene.trefoil.strokes.map((stroke) => stroke.head);
    expect(heads[0]).toBeGreaterThan(heads[heads.length - 1] ?? 1);
  });

  it("shows every figure complete and still with reduced motion", () => {
    const scene = buildScene({ ...base, time: 37, still: true }, artMeta);
    for (const stroke of [
      ...scene.trefoil.strokes,
      scene.ribbon.stroke,
      ...scene.rings.map((ring) => ring.stroke),
    ]) {
      expect(stroke).toEqual({ head: 1, tail: 0 });
    }
  });
});

describe("line-art scene", () => {
  it("is strongest in the hero and quieter further down, never invisible", () => {
    expect(sceneOpacity(0, 900)).toBe(1);
    expect(sceneOpacity(400, 900)).toBeLessThan(1);
    expect(sceneOpacity(50_000, 900)).toBeGreaterThan(0.3);
  });

  it.each([
    [320, 568],
    [390, 844],
    [1440, 900],
    [3840, 2160],
  ])("keeps every figure anchored near a %ix%i screen", (width, height) => {
    const scene = buildScene(
      { ...base, width, height, time: 120, scrollY: 8000, pointerX: 1, pointerY: -1 },
      artMeta,
    );
    for (const t of [scene.trefoil, scene.ribbon, ...scene.rings]) {
      expect(t.x).toBeGreaterThan(-width * 0.15);
      expect(t.x).toBeLessThan(width * 1.15);
      expect(t.y).toBeGreaterThan(-height * 0.15);
      expect(t.y).toBeLessThan(height * 1.15);
      expect(t.scale).toBeGreaterThan(0);
    }
  });
});
