import { describe, expect, it } from "vitest";
import { ALGORITHMS } from "./flows";
import {
  askTree,
  assign,
  covariance,
  dbscan,
  descend,
  eigen3,
  errorsOf,
  fitCurve,
  fitLine,
  forward,
  growTree,
  inertia,
  knn,
  logistic,
  makeNet,
  naiveBayes,
  pickCentres,
  pointSet,
  recentre,
  scoreOf,
  SURFACES,
  trainOnce,
  type Point,
} from "./maths";
import { STUDIOS } from "./registry";

const at = (x: number, y: number, label = 0, id = 0): Point => ({ id, x, y, label });

describe("regression", () => {
  it("finds the line through points that lie on one, with no error", () => {
    const points = [1, 2, 5, 9].map((x) => at(x, 0.5 * x + 2));
    const line = fitLine(points);
    expect(line?.slope).toBeCloseTo(0.5);
    expect(line?.intercept).toBeCloseTo(2);
    const errors = errorsOf(points, (x) => 0.5 * x + 2);
    expect(errors?.mse).toBeCloseTo(0);
    expect(errors?.r2).toBeCloseTo(1);
  });

  it("has no line for one point, or for points straight above each other", () => {
    expect(fitLine([at(1, 1)])).toBeNull();
    expect(fitLine([at(3, 1), at(3, 8)])).toBeNull();
  });

  it("never does worse with more bends on the points it saw", () => {
    const points = pointSet("curve", 18);
    const mse = (degree: number) =>
      errorsOf(points, fitCurve(points, degree, 0) ?? (() => 0))?.mse ?? 99;
    expect(mse(2)).toBeLessThan(mse(1));
    expect(mse(9)).toBeLessThanOrEqual(mse(2) + 1e-9);
  });
});

describe("descent", () => {
  it("reaches the bottom of the bowl with every method, and flies off when the steps are huge", () => {
    const bowl = SURFACES[0];
    if (!bowl) throw new Error("No bowl.");
    for (const way of ["sgd", "momentum", "adam"] as const) {
      const [x, y] = descend(bowl, [2, -1.5], 0.15, way, 200).at(-1) ?? [9, 9];
      expect(Math.hypot(x, y), way).toBeLessThan(0.1);
    }
    const [x] = descend(bowl, [2, 1], 2.4, "sgd").at(-1) ?? [0, 0];
    expect(Math.abs(x)).toBe(3);
  });
});

describe("classifiers", () => {
  it("each separate two clear clouds", () => {
    const points = pointSet("two", 60);
    for (const ask of [
      knn(points, 5),
      logistic(points, false),
      naiveBayes(points),
      askTree(growTree(points, 3)),
    ])
      expect(scoreOf(points, ask).accuracy).toBeGreaterThan(0.94);
  });

  it("logistic regression needs squares for a ring", () => {
    const points = pointSet("rings", 80);
    expect(scoreOf(points, logistic(points, false)).accuracy).toBeLessThan(0.8);
    expect(scoreOf(points, logistic(points, true)).accuracy).toBeGreaterThan(0.95);
  });

  it("counts right and wrong answers", () => {
    const points = [at(1, 1, 0), at(2, 1, 1), at(8, 1, 1), at(9, 1, 0)];
    expect(scoreOf(points, (x) => (x > 5 ? 1 : 0))).toMatchObject({
      tp: 1,
      fp: 1,
      tn: 1,
      fn: 1,
      accuracy: 0.5,
    });
  });
});

describe("groups", () => {
  it("k-means never makes the distances longer", () => {
    const points = pointSet("groups", 60);
    let centres = pickCentres(points, 3, 2);
    let before = Infinity;
    for (let i = 0; i < 8; i++) {
      const owner = assign(points, centres);
      const now = inertia(points, owner, centres);
      expect(now).toBeLessThanOrEqual(before + 1e-9);
      before = now;
      centres = recentre(points, owner, centres);
    }
  });

  it("DBSCAN follows the ring and leaves a lonely point out", () => {
    const points = [...pointSet("rings", 120), at(0.2, 0.2)];
    const groups = dbscan(points, 1.4, 4);
    expect(groups.at(-1)).toBe(-1);
    // The middle and the ring are never one group.
    const middle = new Set(groups.filter((_, i) => i % 2 === 1 && i < 120));
    const ring = new Set(groups.filter((_, i) => i % 2 === 0 && i < 120));
    expect([...middle].filter((g) => g >= 0 && ring.has(g))).toEqual([]);
    expect(middle.size).toBe(1);
  });
});

describe("PCA", () => {
  it("finds the directions of a stretched cloud", () => {
    const { matrix } = covariance([
      [2, 0, 0],
      [-2, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
    ]);
    const axes = eigen3(matrix);
    expect(axes[0]?.value).toBeCloseTo(2);
    expect(Math.abs(axes[0]?.vector[0] ?? 0)).toBeCloseTo(1);
    expect(axes[1]?.value).toBeCloseTo(0.5);
    const mixed = eigen3([
      [2, 1, 0],
      [1, 2, 0],
      [0, 0, 1],
    ]);
    expect(mixed.map((axis) => axis.value).map((v) => Math.round(v * 1e6) / 1e6)).toEqual([
      3, 1, 1,
    ]);
  });
});

describe("the network", () => {
  it("learns the ring", () => {
    const points = pointSet("rings", 60);
    let net = makeNet([6], 7);
    let loss = 0;
    for (let i = 0; i < 1500; i++) ({ net, loss } = trainOnce(net, points, 0.8));
    expect(loss).toBeLessThan(0.1);
    expect(scoreOf(points, (x, y) => forward(net, x, y).at(-1)?.[0] ?? 0).accuracy).toBeGreaterThan(
      0.95,
    );
  });
});

describe("flowcharts", () => {
  it("only ever move along an arrow", () => {
    for (const algorithm of ALGORITHMS) {
      const known = new Set(algorithm.boxes.map((box) => box.id));
      for (const arrow of algorithm.arrows) {
        expect(known, algorithm.id).toContain(arrow.from);
        expect(known, algorithm.id).toContain(arrow.to);
      }
      const places = algorithm.boxes.map((box) => `${box.col},${box.row}`);
      expect(new Set(places).size, `${algorithm.id}: two boxes in one place`).toBe(places.length);
      algorithm.run.slice(1).forEach((step, i) => {
        const from = algorithm.run[i]?.at ?? "";
        const next = algorithm.arrows
          .filter((arrow) => arrow.from === from)
          .map((arrow) => arrow.to);
        // A run may skip ahead through plain steps it has already shown once.
        const reach = new Set(next);
        for (const id of reach)
          if (algorithm.boxes.find((box) => box.id === id)?.kind !== "ask")
            for (const arrow of algorithm.arrows) if (arrow.from === id) reach.add(arrow.to);
        expect([...reach], `${algorithm.id}: ${from} to ${step.at}`).toContain(step.at);
      });
    }
  });

  it("has a studio for each id, once", () => {
    expect(new Set(STUDIOS.map((studio) => studio.id)).size).toBe(STUDIOS.length);
  });
});
