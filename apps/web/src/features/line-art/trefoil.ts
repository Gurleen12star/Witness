/**
 * The top-left figure: a twisted ribbon tied in a trefoil. Parallel copies of a three-lobed loop
 * are offset along its normal by an amount that swings through zero, so the lines spread apart and
 * pinch together as if the band were turning. Pure geometry, no DOM.
 */

export type Polyline = {
  /** Interleaved x, y in unit space (the figure spans roughly -1.15 to 1.15). */
  points: Float64Array;
  /** Length in unit space, for drawing the line progressively. */
  length: number;
};

const TAU = Math.PI * 2;
const TWISTS = 3;
const WIDTH = 0.13;

function base(t: number, time: number): [number, number] {
  const r = 0.7 + 0.3 * Math.cos(3 * t + 0.4 * Math.sin(time * 0.21));
  return [r * Math.cos(t), r * Math.sin(t)];
}

/** The figure's lines at a moment in time; the loop shape breathes slowly. */
export function trefoilLines(time: number, lineCount = 18, pointCount = 260): Polyline[] {
  const bx = new Float64Array(pointCount);
  const by = new Float64Array(pointCount);
  for (let j = 0; j < pointCount; j++) {
    const [x, y] = base((j / pointCount) * TAU, time);
    bx[j] = x;
    by[j] = y;
  }
  const phase = time * 0.23;
  const lines: Polyline[] = [];

  for (let i = 0; i < lineCount; i++) {
    const u = lineCount === 1 ? 0 : (i / (lineCount - 1)) * 2 - 1;
    // One extra point closes the loop, so a fully drawn line has no gap.
    const points = new Float64Array((pointCount + 1) * 2);
    let length = 0;
    for (let j = 0; j <= pointCount; j++) {
      const k = j % pointCount;
      const prev = (k - 1 + pointCount) % pointCount;
      const next = (k + 1) % pointCount;
      const tx = (bx[next] ?? 0) - (bx[prev] ?? 0);
      const ty = (by[next] ?? 0) - (by[prev] ?? 0);
      const norm = Math.hypot(tx, ty) || 1;
      const offset = WIDTH * u * Math.cos(TWISTS * (k / pointCount) * TAU + phase);
      const x = (bx[k] ?? 0) - (ty / norm) * offset;
      const y = (by[k] ?? 0) + (tx / norm) * offset;
      points[j * 2] = x;
      points[j * 2 + 1] = y;
      if (j > 0) length += Math.hypot(x - (points[j * 2 - 2] ?? 0), y - (points[j * 2 - 1] ?? 0));
    }
    lines.push({ points, length });
  }
  return lines;
}
