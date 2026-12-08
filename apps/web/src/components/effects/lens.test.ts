import { describe, expect, it } from "vitest";
import { fitLens, LENS_MAX, lensOffsets, lensScales } from "./lens";

describe("lens", () => {
  it("grows the letter under the lens most and leaves far letters alone", () => {
    const scales = lensScales([0, 20, 40, 200], 20);
    expect(scales[1]).toBeCloseTo(LENS_MAX);
    expect(scales[0]).toBeGreaterThan(1);
    expect(scales[0]).toBeLessThan(LENS_MAX);
    expect(scales[0]).toBeCloseTo(scales[2] ?? 0);
    expect(scales[3]).toBe(1);
  });

  it("leaves every letter at its normal size without a lens", () => {
    expect(lensScales([0, 10, 20], null)).toEqual([1, 1, 1]);
  });

  it("slides letters apart by exactly the width the earlier letters gained", () => {
    const offsets = lensOffsets([10, 10, 10], [1, 2, 1]);
    // The grown letter moves half its gain so it grows about its own centre; the next moves its whole gain.
    expect(offsets).toEqual([0, 5, 10]);
    expect(lensOffsets([10, 10], [1, 1])).toEqual([0, 0]);
  });
});

describe("fitLens", () => {
  // Ten letters, 10px wide, from 0 to 100px.
  const widths = Array.from({ length: 10 }, () => 10);
  const lefts = widths.map((_, index) => index * 10);
  const right = (fit: { scales: number[]; offsets: number[] }) =>
    Math.max(
      ...fit.scales.map((scale, i) => (lefts[i] ?? 0) + (fit.offsets[i] ?? 0) + 5 + 5 * scale),
    );
  const left = (fit: { scales: number[]; offsets: number[] }) =>
    Math.min(
      ...fit.scales.map((scale, i) => (lefts[i] ?? 0) + (fit.offsets[i] ?? 0) + 5 - 5 * scale),
    );

  it("grows freely when the box has room", () => {
    const fit = fitLens({ widths, lefts, lensX: 50, inside: { left: 0, right: 300 } });
    expect(Math.max(...fit.scales)).toBeCloseTo(LENS_MAX, 1);
    expect(left(fit)).toBeGreaterThanOrEqual(-0.01);
  });

  it("slides left into the room there when the right edge is near", () => {
    const fit = fitLens({ widths, lefts, lensX: 90, inside: { left: -60, right: 104 } });
    expect(right(fit)).toBeLessThanOrEqual(104.01);
    expect(left(fit)).toBeGreaterThanOrEqual(-60.01);
    expect(Math.max(...fit.scales)).toBeCloseTo(LENS_MAX, 1);
  });

  it("grows less when there's no room either side, and never leaves the box", () => {
    for (const lensX of [0, 25, 50, 75, 100]) {
      const fit = fitLens({ widths, lefts, lensX, inside: { left: -4, right: 104 } });
      expect(right(fit)).toBeLessThanOrEqual(104.01);
      expect(left(fit)).toBeGreaterThanOrEqual(-4.01);
    }
    const none = fitLens({ widths, lefts, lensX: 50, inside: { left: 0, right: 100 } });
    expect(none.scales.every((scale) => scale === 1)).toBe(true);
  });
});
