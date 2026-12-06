import { describe, expect, it } from "vitest";
import { detail, drawFigure, type Figure, type FigureKind, type PathSink } from "./figures";
import { buildScene, sceneOpacity } from "./scene";

function recorder() {
  const points: [number, number][] = [];
  let paths = 0;
  const sink: PathSink = {
    moveTo: (x, y) => {
      paths += 1;
      points.push([x, y]);
    },
    lineTo: (x, y) => points.push([x, y]),
    closePath: () => {},
  };
  return { sink, points, paths: () => paths };
}

const base: Omit<Figure, "kind"> = {
  x: 500,
  y: 400,
  radius: 200,
  rotation: 0.3,
  time: 12,
  density: 1,
};

describe("line-art figures", () => {
  it.each<FigureKind>(["trefoil", "lemniscate", "contour"])(
    "draws %s as closed lines of finite points near its centre",
    (kind) => {
      const { sink, points, paths } = recorder();
      drawFigure(sink, { ...base, kind });
      expect(paths()).toBeGreaterThan(5);
      for (const [x, y] of points) {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        expect(Math.hypot(x - base.x, y - base.y)).toBeLessThan(base.radius * 1.8);
      }
    },
  );

  it("draws fewer lines at lower density, but never nothing", () => {
    expect(detail(1, 20, 200)).toEqual({ lines: 20, points: 200 });
    expect(detail(0.5, 20, 200).lines).toBe(10);
    expect(detail(0, 20, 200).lines).toBeGreaterThanOrEqual(5);
  });
});

describe("line-art scene", () => {
  it("is strongest in the hero and quieter further down, never invisible", () => {
    expect(sceneOpacity(0, 900)).toBe(1);
    expect(sceneOpacity(400, 900)).toBeLessThan(1);
    expect(sceneOpacity(50_000, 900)).toBeGreaterThan(0.3);
  });

  it.each([
    [390, 844],
    [1440, 900],
    [3840, 2160],
  ])("keeps every figure's centre close to a %ix%i screen", (width, height) => {
    const scene = buildScene({
      width,
      height,
      time: 30,
      scrollY: 5000,
      pointerX: 1,
      pointerY: -1,
      density: 1,
    });
    expect(scene.map((figure) => figure.kind)).toEqual(["trefoil", "contour", "lemniscate"]);
    for (const figure of scene) {
      expect(figure.x).toBeGreaterThan(-width * 0.1);
      expect(figure.x).toBeLessThan(width * 1.1);
      expect(figure.y).toBeGreaterThan(-height * 0.1);
      expect(figure.y).toBeLessThan(height * 1.1);
    }
  });
});
