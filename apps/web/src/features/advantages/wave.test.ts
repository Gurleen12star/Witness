import { describe, expect, it } from "vitest";
import { envelope, waveLines } from "./wave";

describe("wave", () => {
  it("starts thin and reaches full height", () => {
    expect(envelope(0)).toBe(0);
    expect(envelope(1)).toBe(1);
    expect(envelope(0.4)).toBeGreaterThan(0);
  });

  it("draws every line across the full width, inside the canvas", () => {
    const lines = waveLines({ width: 1200, height: 400, time: 7, lines: 40, points: 120 });
    expect(lines).toHaveLength(40);
    for (const line of lines) {
      expect(line.points[0]).toBe(0);
      expect(line.points[line.points.length - 2]).toBeCloseTo(1200);
      for (let j = 1; j < line.points.length; j += 2) {
        const y = line.points[j] ?? NaN;
        expect(y).toBeGreaterThan(-40);
        expect(y).toBeLessThan(440);
      }
    }
  });

  it("makes the middle of the band brightest", () => {
    const lines = waveLines({ width: 100, height: 100, time: 0, lines: 5, points: 10 });
    expect(lines[2]?.brightness).toBeGreaterThan(lines[0]?.brightness ?? 1);
  });
});
