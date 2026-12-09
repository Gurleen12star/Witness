import { afterEach, describe, expect, it, vi } from "vitest";
import { createLevelMeter } from "./level";

afterEach(() => vi.restoreAllMocks());

function settle(read: () => number, frames = 60) {
  let level = 0;
  for (let i = 0; i < frames; i++) level = read();
  return level;
}

describe("level meter", () => {
  it("is silent until something is heard", () => {
    const meter = createLevelMeter();
    expect(settle(meter.read)).toBe(0);
  });

  it("imagines a voice for speech the browser plays itself, and words make it jump", () => {
    vi.spyOn(performance, "now").mockReturnValue(0);
    const meter = createLevelMeter();
    meter.imagine(true);
    const talking = settle(meter.read);
    expect(talking).toBeGreaterThan(0.3);
    expect(talking).toBeLessThanOrEqual(1);
    meter.word();
    expect(meter.read()).toBeGreaterThan(talking);
  });

  it("falls slowly back to silence when the voice stops", () => {
    const meter = createLevelMeter();
    meter.imagine(true);
    const talking = settle(meter.read);
    meter.stop();
    const next = meter.read();
    expect(next).toBeLessThan(talking);
    expect(next).toBeGreaterThan(talking * 0.8);
    expect(settle(meter.read, 200)).toBeLessThan(0.01);
  });

  it("reads loudness from a live stream", () => {
    const samples = new Uint8Array(512).map((_, i) => (i % 2 ? 128 + 40 : 128 - 40));
    class FakeContext {
      resume = () => Promise.resolve();
      createAnalyser = () => ({
        fftSize: 0,
        getByteTimeDomainData: (into: Uint8Array) => into.set(samples),
      });
      createMediaStreamSource = () => ({ connect: () => {}, disconnect: () => {} });
    }
    vi.stubGlobal("AudioContext", FakeContext);
    const meter = createLevelMeter();
    meter.listen({} as MediaStream);
    expect(settle(meter.read)).toBeCloseTo(1, 2);
    vi.unstubAllGlobals();
  });
});
