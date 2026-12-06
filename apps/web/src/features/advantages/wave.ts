/**
 * The flowing band of curved lines under "Learn with AI, without losing the skill". Many lines
 * share one rising path and spread apart by a twist that drifts along it, so the band reads as a
 * ribbon turning in the light. Pure geometry; the renderer draws it.
 */

export type WaveInput = {
  width: number;
  height: number;
  time: number;
  lines: number;
  points: number;
};

/** One line of the band as x, y pairs, and how bright it should be (0 to 1). */
export type WaveLine = { points: Float32Array; brightness: number };

/** How tall the band is at a point along it: thin at the left, full by the right. */
export function envelope(t: number) {
  const rise = Math.min(1, Math.max(0, (t - 0.05) / 0.75));
  return rise * rise * (3 - 2 * rise);
}

export function waveLines({ width, height, time, lines, points }: WaveInput): WaveLine[] {
  const result: WaveLine[] = [];
  for (let i = 0; i < lines; i++) {
    const u = lines === 1 ? 0 : (i / (lines - 1)) * 2 - 1;
    const data = new Float32Array(points * 2);
    for (let j = 0; j < points; j++) {
      const t = j / (points - 1);
      const env = envelope(t);
      // The band rises from the lower left to the upper right, with a slow swell.
      const centre =
        height * (0.82 - 0.5 * t) + Math.sin(t * 3.4 + time * 0.3) * height * 0.07 * env;
      // Its width grows to the right and swings through zero, so the band appears to turn.
      const halfWidth = height * 0.3 * env;
      const turn = Math.cos(t * 3.1 - time * 0.42);
      const fan = Math.sin(t * 7 + time * 0.6 + u * 0.8) * height * 0.025 * env;
      data[j * 2] = t * width;
      data[j * 2 + 1] = centre + u * halfWidth * turn + u * fan;
    }
    result.push({ points: data, brightness: 1 - Math.abs(u) * 0.55 });
  }
  return result;
}
