import { describe, expect, it } from "vitest";
import { LENS_MAX, lensOffsets, lensScales } from "./lens";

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
