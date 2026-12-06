/**
 * Pure geometry for the Witness line-art background.
 *
 * Every figure is a family of closed curves drawn into a `PathSink`. The canvas 2D context is one
 * sink; tests use a recording sink. Nothing here touches the DOM, so it is cheap to test and safe to
 * import during server rendering.
 */

export type PathSink = {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
};

export type FigureKind = "trefoil" | "lemniscate" | "contour";

export type Figure = {
  kind: FigureKind;
  /** Centre in CSS pixels. */
  x: number;
  y: number;
  /** Overall radius in CSS pixels. */
  radius: number;
  /** Rotation in radians. */
  rotation: number;
  /** Seconds since the animation started; drives the slow drift. */
  time: number;
  /** 0–1. Lower values draw fewer lines and fewer points per line. */
  density: number;
  /** Pull towards the pointer, in CSS pixels, applied to the contour figure. */
  pullX?: number;
  pullY?: number;
};

const TAU = Math.PI * 2;

/** Lines and points scale with density so slow devices draw less, never nothing. */
export function detail(density: number, maxLines: number, maxPoints: number) {
  const d = Math.min(1, Math.max(0.25, density));
  return {
    lines: Math.max(6, Math.round(maxLines * d)),
    points: Math.max(48, Math.round(maxPoints * d)),
  };
}

type BaseCurve = (t: number, time: number) => readonly [number, number];

/** Three-lobed loop, like a ribbon tied in a trefoil. Unit scale. */
const trefoil: BaseCurve = (t, time) => {
  const r = 0.7 + 0.3 * Math.cos(3 * t + 0.4 * Math.sin(time * 0.21));
  return [r * Math.cos(t), r * Math.sin(t)];
};

/** Figure-eight, like a ribbon folded over itself. Unit scale. */
const lemniscate: BaseCurve = (t, time) => {
  const wobble = 0.12 * Math.sin(time * 0.17);
  return [Math.sin(t), 0.55 * Math.sin(2 * t + wobble)];
};

/**
 * A twisted ribbon: parallel copies of a base curve, offset along its normal by an amount that
 * swings through zero, so the lines spread apart and pinch together as if the band were turning.
 */
function drawRibbon(sink: PathSink, f: Figure, base: BaseCurve, twists: number, width: number) {
  const { lines, points } = detail(f.density, 18, 260);
  const cos = Math.cos(f.rotation);
  const sin = Math.sin(f.rotation);
  const phase = f.time * 0.23;

  const bx = new Float64Array(points);
  const by = new Float64Array(points);
  for (let j = 0; j < points; j++) {
    const [x, y] = base((j / points) * TAU, f.time);
    bx[j] = x;
    by[j] = y;
  }

  for (let i = 0; i < lines; i++) {
    const u = lines === 1 ? 0 : (i / (lines - 1)) * 2 - 1;
    for (let j = 0; j < points; j++) {
      const prev = (j - 1 + points) % points;
      const next = (j + 1) % points;
      const tx = (bx[next] ?? 0) - (bx[prev] ?? 0);
      const ty = (by[next] ?? 0) - (by[prev] ?? 0);
      const len = Math.hypot(tx, ty) || 1;
      const t = (j / points) * TAU;
      const offset = width * u * Math.cos(twists * t + phase);
      const lx = (bx[j] ?? 0) + (-ty / len) * offset;
      const ly = (by[j] ?? 0) + (tx / len) * offset;
      const px = f.x + f.radius * (lx * cos - ly * sin);
      const py = f.y + f.radius * (lx * sin + ly * cos);
      if (j === 0) sink.moveTo(px, py);
      else sink.lineTo(px, py);
    }
    sink.closePath();
  }
}

/**
 * Topographic contours: nested closed curves whose wobble grows towards the outside and twists
 * slightly from one level to the next, so the shape reads as terrain rather than scaled copies.
 */
function drawContour(sink: PathSink, f: Figure) {
  const { lines, points } = detail(f.density, 24, 220);
  const t = f.time;
  const pullX = f.pullX ?? 0;
  const pullY = f.pullY ?? 0;
  const waves = [
    { k: 2, amp: 0.15, speed: 0.11, twist: 1.4 },
    { k: 3, amp: 0.12, speed: -0.17, twist: -2.1 },
    { k: 4, amp: 0.05, speed: 0.13, twist: 2.6 },
    { k: 5, amp: 0.09, speed: 0.23, twist: 3.8 },
  ] as const;

  for (let i = 0; i < lines; i++) {
    const level = (i + 1) / lines;
    const shape = 0.35 + 0.65 * level;
    // Inner levels lean towards the pointer; the outer edge stays put.
    const cx = f.x + pullX * (1 - level) + f.radius * 0.06 * (1 - level) * Math.cos(t * 0.3);
    const cy = f.y + pullY * (1 - level) + f.radius * 0.06 * (1 - level) * Math.sin(t * 0.27);
    for (let j = 0; j < points; j++) {
      const a = (j / points) * TAU + f.rotation;
      let wobble = 1;
      for (const w of waves) {
        wobble += w.amp * shape * Math.sin(w.k * a + w.twist * level + t * w.speed);
      }
      const r = f.radius * level * wobble;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (j === 0) sink.moveTo(px, py);
      else sink.lineTo(px, py);
    }
    sink.closePath();
  }
}

export function drawFigure(sink: PathSink, f: Figure) {
  switch (f.kind) {
    case "trefoil":
      drawRibbon(sink, f, trefoil, 3, 0.13);
      return;
    case "lemniscate":
      drawRibbon(sink, f, lemniscate, 2, 0.2);
      return;
    case "contour":
      drawContour(sink, f);
      return;
  }
}
