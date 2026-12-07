import { describe, expect, it } from "vitest";
import { BEATS, STORY_MS, storyAt } from "./timeline";

describe("storyAt", () => {
  it("holds before, sweeps to after, holds after, then rewinds", () => {
    expect(storyAt(0)).toEqual({ reveal: 0, moment: "before" });
    expect(storyAt(BEATS.before - 1).reveal).toBe(0);
    const halfway = storyAt(BEATS.before + BEATS.change / 2);
    expect(halfway.reveal).toBeCloseTo(0.5);
    expect(storyAt(BEATS.before + BEATS.change + 10)).toEqual({ reveal: 1, moment: "after" });
    const rewinding = storyAt(STORY_MS - BEATS.rewind / 2).reveal;
    expect(rewinding).toBeGreaterThan(0);
    expect(rewinding).toBeLessThan(1);
  });

  it("repeats for ever", () => {
    expect(storyAt(STORY_MS * 3 + 100)).toEqual(storyAt(100));
    expect(storyAt(STORY_MS * 7 + BEATS.before + BEATS.change + 50).moment).toBe("after");
  });

  it("only moves forward through the change", () => {
    const start = BEATS.before;
    const samples = Array.from(
      { length: 11 },
      (_, i) => storyAt(start + (BEATS.change * i) / 10).reveal,
    );
    for (let i = 1; i < samples.length; i++)
      expect(samples[i]).toBeGreaterThanOrEqual(samples[i - 1] ?? 0);
  });
});
