/** Pure helpers the labs share: colours, seeded randomness, scales and a little numerics. */

/** A list entry, or 0 when the index is past the end: lab maths never wants undefined. */
export const at = (list: ArrayLike<number>, index: number): number => list[index] ?? 0;

/** The colours a lab draws with: theme tokens, so both themes read well. */
export const INK = {
  a: "var(--signal)",
  b: "var(--code-function)",
  c: "var(--success)",
  d: "var(--code-keyword)",
  ink: "var(--ink)",
  muted: "var(--muted)",
  line: "var(--line)",
  strong: "var(--line-strong)",
  canvas: "var(--canvas)",
} as const;

/** A small, seeded random source, so every student sees the same data. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    const u = Math.max(next(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  return { next, normal };
}

export const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** A number as a lab shows it: few digits, a real minus sign, no "-0". */
export function fmt(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return value > 0 ? "∞" : value < 0 ? "−∞" : "—";
  const fixed = value.toFixed(digits);
  const zero = Number(fixed) === 0;
  return (zero ? fixed.replace("-", "") : fixed).replace("-", "−");
}

/** Maps data coordinates to the drawing: a plot area inside a viewBox. */
export function plot(
  x: [number, number],
  y: [number, number],
  size: { w: number; h: number; pad?: number } = { w: 360, h: 220 },
) {
  const pad = size.pad ?? 28;
  const sx = (v: number) => pad + ((v - x[0]) / (x[1] - x[0])) * (size.w - pad * 2);
  const sy = (v: number) => size.h - pad - ((v - y[0]) / (y[1] - y[0])) * (size.h - pad * 2);
  const path = (points: readonly (readonly [number, number])[]) =>
    points
      .filter(([, py]) => Number.isFinite(py))
      .map(
        ([px, py], i) =>
          `${i ? "L" : "M"}${sx(px).toFixed(2)},${sy(clamp(py, y[0] - (y[1] - y[0]), y[1] + (y[1] - y[0]))).toFixed(2)}`,
      )
      .join("");
  return { sx, sy, path, pad, w: size.w, h: size.h, x, y };
}
export type Plot = ReturnType<typeof plot>;

/** erf, to Abramowitz and Stegun 7.1.26: plenty for a picture. */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return sign * y;
}
export const normalPdf = (x: number, mu = 0, sigma = 1) =>
  Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));
export const normalCdf = (x: number, mu = 0, sigma = 1) =>
  0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Solves A·x = b by Gauss–Jordan elimination with partial pivoting. Small systems only. */
export function solve(a: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row.slice(0, n), at(b, i)]);
  const cell = (r: number, c: number) => at(m[r] ?? [], c);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++)
      if (Math.abs(cell(r, col)) > Math.abs(cell(pivot, col))) pivot = r;
    const top = m[col];
    const swap = m[pivot];
    if (!top || !swap) continue;
    m[col] = swap;
    m[pivot] = top;
    const lead = cell(col, col);
    if (Math.abs(lead) < 1e-12) continue;
    const pivotRow = m[col] ?? [];
    m.forEach((row, r) => {
      if (r === col) return;
      const factor = at(row, col) / lead;
      for (let c = col; c <= n; c++) row[c] = at(row, c) - factor * at(pivotRow, c);
    });
  }
  return m.map((row, i) => (Math.abs(at(row, i)) < 1e-12 ? 0 : at(row, n) / at(row, i)));
}

/** Least squares polynomial fit with an L2 penalty (λ), on x already scaled to about [-1, 1]. */
export function polyFit(
  xs: readonly number[],
  ys: readonly number[],
  degree: number,
  lambda = 1e-6,
): number[] {
  const size = degree + 1;
  const ata = Array.from({ length: size }, () => Array<number>(size).fill(0));
  const aty = Array<number>(size).fill(0);
  xs.forEach((x, i) => {
    const powers = Array.from({ length: size }, (_, k) => x ** k);
    powers.forEach((pr, r) => {
      aty[r] = at(aty, r) + pr * at(ys, i);
      const row = ata[r] ?? [];
      powers.forEach((pc, c) => {
        row[c] = at(row, c) + pr * pc;
      });
    });
  });
  ata.forEach((row, k) => {
    if (k > 0) row[k] = at(row, k) + lambda * xs.length;
  });
  return solve(ata, aty);
}
export const polyAt = (w: readonly number[], x: number) =>
  w.reduce((sum, c, k) => sum + c * x ** k, 0);
export const mse = (xs: readonly number[], ys: readonly number[], f: (x: number) => number) =>
  xs.reduce((s, x, i) => s + (f(x) - at(ys, i)) ** 2, 0) / Math.max(1, xs.length);
