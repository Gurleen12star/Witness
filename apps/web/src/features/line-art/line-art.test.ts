import { describe, expect, it } from "vitest";
import { artMeta, artwork } from "./artwork";
import { buildScene, sceneOpacity, type SceneInput } from "./scene";

const still: Omit<SceneInput, "width" | "height"> = {
  time: 0,
  scrollY: 0,
  pointerX: 0,
  pointerY: 0,
};

describe("brand artwork", () => {
  it("contains the four figures from the brand PDF", () => {
    expect(artwork.spiral.paths.length).toBeGreaterThan(0);
    expect(artwork.spiralCore.paths.length).toBeGreaterThan(0);
    expect(artwork.ribbon.paths.length).toBeGreaterThan(0);
    expect(artwork.contours).toHaveLength(22);
  });

  it("orders the contour rings from the inside out", () => {
    const widths = artwork.contours.map((ring) => ring.size[0]);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
  });
});

describe("line-art scene", () => {
  it("opens on the original artwork: no rotation and no ripple at time zero", () => {
    const scene = buildScene({ ...still, width: 1440, height: 900 }, artMeta);
    expect(scene.spiral.rotation).toBe(0);
    expect(scene.spiralCore.rotation).toBeCloseTo(0);
    expect(scene.ribbon.rotation).toBeCloseTo(0);
    const scales = scene.rings.map((ring) => ring.scale);
    expect(new Set(scales.map((s) => s.toFixed(6))).size).toBe(1);
    for (const ring of scene.rings) expect(ring.rotation).toBeCloseTo(0);
  });

  it("moves the figures over time without changing their size beyond a few percent", () => {
    const a = buildScene({ ...still, width: 1440, height: 900 }, artMeta);
    const b = buildScene({ ...still, time: 30, width: 1440, height: 900 }, artMeta);
    expect(b.spiral.rotation).not.toBe(a.spiral.rotation);
    expect(b.spiralCore.rotation).toBeLessThan(0);
    for (const [index, ring] of b.rings.entries()) {
      const base = a.rings[index]?.scale ?? 0;
      expect(Math.abs(ring.scale / base - 1)).toBeLessThan(0.05);
    }
  });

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
      { width, height, time: 120, scrollY: 8000, pointerX: 1, pointerY: -1 },
      artMeta,
    );
    for (const t of [scene.spiral, scene.ribbon, ...scene.rings]) {
      expect(t.x).toBeGreaterThan(-width * 0.15);
      expect(t.x).toBeLessThan(width * 1.15);
      expect(t.y).toBeGreaterThan(-height * 0.15);
      expect(t.y).toBeLessThan(height * 1.15);
      expect(t.scale).toBeGreaterThan(0);
    }
  });
});
