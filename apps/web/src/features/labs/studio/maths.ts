import { at, clamp, polyAt, polyFit, seeded } from "../math";

/** The sums behind the studios: plain functions of the points on the board, so they can be tested. */

export type Point = { id: number; x: number; y: number; label: number };

/* ------------------------------------------------------------------------- Regression */

export type LineFit = { slope: number; intercept: number };

/** The least squares line, or null when there aren't two different x values to fit it to. */
export function fitLine(points: readonly Point[]): LineFit | null {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((sum, p) => sum + p.x, 0) / n;
  const my = points.reduce((sum, p) => sum + p.y, 0) / n;
  const sxx = points.reduce((sum, p) => sum + (p.x - mx) ** 2, 0);
  if (sxx < 1e-9) return null;
  const slope = points.reduce((sum, p) => sum + (p.x - mx) * (p.y - my), 0) / sxx;
  return { slope, intercept: my - slope * mx };
}

/** A curve of the given degree through the points, worked out on a −1 to 1 scale to stay exact. */
export function fitCurve(
  points: readonly Point[],
  degree: number,
  ridge: number,
): ((x: number) => number) | null {
  if (points.length < 2) return null;
  const scale = (x: number) => x / 5 - 1;
  const w = polyFit(
    points.map((p) => scale(p.x)),
    points.map((p) => p.y),
    Math.min(degree, points.length - 1),
    ridge,
  );
  return w.every(Number.isFinite) ? (x) => polyAt(w, scale(x)) : null;
}

export type Errors = { sse: number; mse: number; rmse: number; mae: number; r2: number | null };

/** How far the points are from a line or curve. R² needs points that differ in y. */
export function errorsOf(points: readonly Point[], f: (x: number) => number): Errors | null {
  const n = points.length;
  if (n === 0) return null;
  const off = points.map((p) => p.y - f(p.x));
  const sse = off.reduce((sum, e) => sum + e * e, 0);
  const my = points.reduce((sum, p) => sum + p.y, 0) / n;
  const total = points.reduce((sum, p) => sum + (p.y - my) ** 2, 0);
  return {
    sse,
    mse: sse / n,
    rmse: Math.sqrt(sse / n),
    mae: off.reduce((sum, e) => sum + Math.abs(e), 0) / n,
    r2: total > 1e-9 ? 1 - sse / total : null,
  };
}

/* ---------------------------------------------------------------------------- Descent */

export type Surface = {
  id: string;
  label: string;
  f: (x: number, y: number) => number;
  /** The heights the colours run between. */
  range: [number, number];
};

export const SURFACES: Surface[] = [
  { id: "bowl", label: "A bowl", f: (x, y) => 0.5 * (x * x + y * y), range: [0, 9] },
  { id: "valley", label: "A long valley", f: (x, y) => 0.12 * x * x + 1.6 * y * y, range: [0, 12] },
  {
    id: "hills",
    label: "Hills and dips",
    f: (x, y) =>
      3 +
      0.12 * (x * x + y * y) -
      3 * Math.exp(-((x - 1.4) ** 2 + (y - 1.1) ** 2)) -
      1.9 * Math.exp(-((x + 1.5) ** 2 + (y + 1.2) ** 2) / 0.8) +
      1.7 * Math.exp(-((x + 0.9) ** 2 + (y - 1.5) ** 2) / 0.7),
    range: [0.2, 6],
  },
  { id: "saddle", label: "A saddle", f: (x, y) => 4 + 0.45 * (x * x - y * y), range: [0, 8] },
];

export function gradientAt(f: Surface["f"], x: number, y: number): [number, number] {
  const h = 1e-4;
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}

export type Optimiser = "sgd" | "momentum" | "adam";

/** The path of a ball from a start, stopping when it leaves the board or has nowhere to go. */
export function descend(
  surface: Surface,
  start: [number, number],
  rate: number,
  optimiser: Optimiser,
  steps = 80,
): [number, number][] {
  let [x, y] = start;
  let [vx, vy, sx, sy] = [0, 0, 0, 0];
  const path: [number, number][] = [[x, y]];
  for (let t = 1; t <= steps; t++) {
    const [gx, gy] = gradientAt(surface.f, x, y);
    if (optimiser === "sgd") {
      x -= rate * gx;
      y -= rate * gy;
    } else if (optimiser === "momentum") {
      vx = 0.88 * vx + gx;
      vy = 0.88 * vy + gy;
      x -= rate * vx * 0.5;
      y -= rate * vy * 0.5;
    } else {
      vx = 0.9 * vx + 0.1 * gx;
      vy = 0.9 * vy + 0.1 * gy;
      sx = 0.999 * sx + 0.001 * gx * gx;
      sy = 0.999 * sy + 0.001 * gy * gy;
      const [c1, c2] = [1 - 0.9 ** t, 1 - 0.999 ** t];
      x -= (rate * (vx / c1)) / (Math.sqrt(sx / c2) + 1e-8);
      y -= (rate * (vy / c1)) / (Math.sqrt(sy / c2) + 1e-8);
    }
    if (!Number.isFinite(x) || Math.abs(x) > 3 || Math.abs(y) > 3) {
      path.push([clamp(x || 0, -3, 3), clamp(y || 0, -3, 3)]);
      break;
    }
    path.push([x, y]);
    if (Math.hypot(gx, gy) < 1e-3 && optimiser === "sgd") break;
  }
  return path;
}

/* --------------------------------------------------------------------- Classification */

export type Classifier = (x: number, y: number) => number;
export type Model = "knn" | "logistic" | "tree" | "bayes";

/** The chance of class 1 at a place, by k nearest neighbours. */
export function knn(points: readonly Point[], k: number): Classifier {
  return (x, y) => {
    const near = [...points]
      .sort((a, b) => (a.x - x) ** 2 + (a.y - y) ** 2 - ((b.x - x) ** 2 + (b.y - y) ** 2))
      .slice(0, k);
    return near.reduce((sum, p) => sum + p.label, 0) / Math.max(1, near.length);
  };
}

const lift = (x: number, y: number, curved: boolean): number[] => {
  const [u, v] = [x / 5 - 1, y / 5 - 1];
  return curved ? [1, u, v, u * u, v * v, u * v] : [1, u, v];
};

/** Logistic regression by gradient descent; `curved` adds squares, so the edge can bend. */
export function logistic(points: readonly Point[], curved: boolean, steps = 600): Classifier {
  const rows = points.map((p) => ({ v: lift(p.x, p.y, curved), label: p.label }));
  let w = new Array<number>(curved ? 6 : 3).fill(0);
  for (let step = 0; step < steps; step++) {
    const g = new Array<number>(w.length).fill(0);
    for (const row of rows) {
      const z = row.v.reduce((sum, value, i) => sum + value * at(w, i), 0);
      const off = 1 / (1 + Math.exp(-z)) - row.label;
      row.v.forEach((value, i) => (g[i] = at(g, i) + (off * value) / rows.length));
    }
    w = w.map((value, i) => value - 2.5 * (at(g, i) + 0.0008 * value));
  }
  return (x, y) => {
    const z = lift(x, y, curved).reduce((sum, value, i) => sum + value * at(w, i), 0);
    return 1 / (1 + Math.exp(-z));
  };
}

export type TreeNode =
  | { kind: "leaf"; share: number; count: number }
  | { kind: "split"; axis: "x" | "y"; cut: number; low: TreeNode; high: TreeNode; count: number };

const gini = (points: readonly Point[]) => {
  const p = points.reduce((sum, q) => sum + q.label, 0) / Math.max(1, points.length);
  return 2 * p * (1 - p);
};

/** A decision tree that always takes the cut which leaves the purest halves. */
export function growTree(points: readonly Point[], depth: number): TreeNode {
  const count = points.length;
  const share = points.reduce((sum, p) => sum + p.label, 0) / Math.max(1, count);
  if (depth === 0 || count < 2 || share === 0 || share === 1) return { kind: "leaf", share, count };
  let best: { axis: "x" | "y"; cut: number; score: number } | null = null;
  for (const axis of ["x", "y"] as const) {
    const values = [...new Set(points.map((p) => p[axis]))].sort((a, b) => a - b);
    for (let i = 1; i < values.length; i++) {
      const cut = (at(values, i - 1) + at(values, i)) / 2;
      const low = points.filter((p) => p[axis] < cut);
      const high = points.filter((p) => p[axis] >= cut);
      const score = (low.length * gini(low) + high.length * gini(high)) / count;
      if (!best || score < best.score - 1e-9) best = { axis, cut, score };
    }
  }
  if (!best || best.score > gini(points) - 1e-9) return { kind: "leaf", share, count };
  const { axis, cut } = best;
  return {
    kind: "split",
    axis,
    cut,
    count,
    low: growTree(
      points.filter((p) => p[axis] < cut),
      depth - 1,
    ),
    high: growTree(
      points.filter((p) => p[axis] >= cut),
      depth - 1,
    ),
  };
}

export const askTree =
  (tree: TreeNode): Classifier =>
  (x, y) => {
    let node = tree;
    while (node.kind === "split")
      node = (node.axis === "x" ? x : y) < node.cut ? node.low : node.high;
    return node.share;
  };

/** Naive Bayes: each class is a cloud, spread separately along x and along y. */
export function naiveBayes(points: readonly Point[]): Classifier {
  const clouds = [0, 1].map((label) => {
    const mine = points.filter((p) => p.label === label);
    const of = (axis: "x" | "y") => {
      const mean = mine.reduce((sum, p) => sum + p[axis], 0) / Math.max(1, mine.length);
      const spread = mine.reduce((sum, p) => sum + (p[axis] - mean) ** 2, 0);
      return { mean, variance: spread / Math.max(1, mine.length) + 0.12 };
    };
    return { x: of("x"), y: of("y"), prior: mine.length / Math.max(1, points.length) };
  });
  const height = (value: number, c: { mean: number; variance: number }) =>
    Math.exp(-((value - c.mean) ** 2) / (2 * c.variance)) / Math.sqrt(c.variance);
  return (x, y) => {
    const [a, b] = clouds.map((c) => c.prior * height(x, c.x) * height(y, c.y)) as [number, number];
    return a + b > 0 ? b / (a + b) : 0.5;
  };
}

/** Right and wrong answers of a classifier on the points it's shown. */
export function scoreOf(points: readonly Point[], ask: Classifier) {
  const table = { tp: 0, fp: 0, tn: 0, fn: 0 };
  for (const p of points) {
    const says = ask(p.x, p.y) >= 0.5 ? 1 : 0;
    if (says && p.label) table.tp++;
    else if (says) table.fp++;
    else if (p.label) table.fn++;
    else table.tn++;
  }
  const n = Math.max(1, points.length);
  return {
    ...table,
    accuracy: (table.tp + table.tn) / n,
    precision: table.tp + table.fp ? table.tp / (table.tp + table.fp) : null,
    recall: table.tp + table.fn ? table.tp / (table.tp + table.fn) : null,
  };
}

/* ------------------------------------------------------------------------- Clustering */

export type Spot = { x: number; y: number };
const gap = (a: Spot, b: Spot) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export const assign = (points: readonly Spot[], centres: readonly Spot[]): number[] =>
  points.map((p) =>
    centres.reduce((best, c, i) => (gap(p, c) < gap(p, centres[best] ?? c) ? i : best), 0),
  );

export const recentre = (
  points: readonly Spot[],
  owner: readonly number[],
  centres: readonly Spot[],
): Spot[] =>
  centres.map((centre, i) => {
    const mine = points.filter((_, j) => owner[j] === i);
    return mine.length
      ? {
          x: mine.reduce((sum, p) => sum + p.x, 0) / mine.length,
          y: mine.reduce((sum, p) => sum + p.y, 0) / mine.length,
        }
      : centre;
  });

export const inertia = (
  points: readonly Spot[],
  owner: readonly number[],
  centres: readonly Spot[],
) =>
  points.reduce((sum, p, i) => {
    const c = centres[at(owner, i)];
    return c ? sum + gap(p, c) : sum;
  }, 0);

/** Starting centres: k different points, picked by chance, so a poor start can be seen too. */
export function pickCentres(points: readonly Spot[], k: number, seed = 1): Spot[] {
  const random = seeded(seed * 7919).next;
  const left = points.map((p) => ({ x: p.x, y: p.y }));
  const out: Spot[] = [];
  while (out.length < k && left.length)
    out.push(...left.splice(Math.floor(random() * left.length), 1));
  return out;
}

/** DBSCAN: groups grow through crowded places; what no group reaches is noise (−1). */
export function dbscan(points: readonly Spot[], reach: number, crowd: number): number[] {
  const near = points.map((p) => points.flatMap((q, j) => (gap(p, q) <= reach * reach ? [j] : [])));
  const out = new Array<number>(points.length).fill(-1);
  let group = 0;
  for (let i = 0; i < points.length; i++) {
    if (out[i] !== -1 || (near[i]?.length ?? 0) < crowd) continue;
    const queue = [i];
    while (queue.length) {
      const j = queue.pop() ?? 0;
      if (out[j] !== -1) continue;
      out[j] = group;
      if ((near[j]?.length ?? 0) >= crowd) queue.push(...(near[j] ?? []));
    }
    group++;
  }
  return out;
}

/* -------------------------------------------------------------------------------- PCA */

export type Vec3 = [number, number, number];

/** The eigenvalues and eigenvectors of a symmetric 3 by 3 matrix, largest first (Jacobi). */
export function eigen3(matrix: readonly Vec3[]): { value: number; vector: Vec3 }[] {
  const a = matrix.map((row) => [...row]);
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const get = (m: number[][], i: number, j: number) => at(m[i] ?? [], j);
  const set = (m: number[][], i: number, j: number, value: number) => {
    const row = m[i];
    if (row) row[j] = value;
  };
  for (let sweep = 0; sweep < 30; sweep++)
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ] as const) {
      const off = get(a, p, q);
      if (Math.abs(off) < 1e-12) continue;
      const theta = (get(a, q, q) - get(a, p, p)) / (2 * off);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < 3; k++) {
        const [x, y] = [get(a, k, p), get(a, k, q)];
        set(a, k, p, c * x - s * y);
        set(a, k, q, s * x + c * y);
      }
      for (let k = 0; k < 3; k++) {
        const [x, y] = [get(a, p, k), get(a, q, k)];
        set(a, p, k, c * x - s * y);
        set(a, q, k, s * x + c * y);
      }
      for (let k = 0; k < 3; k++) {
        const [x, y] = [get(v, k, p), get(v, k, q)];
        set(v, k, p, c * x - s * y);
        set(v, k, q, s * x + c * y);
      }
    }
  return [0, 1, 2]
    .map((i) => ({
      value: get(a, i, i),
      vector: [get(v, 0, i), get(v, 1, i), get(v, 2, i)] as Vec3,
    }))
    .sort((x, y) => y.value - x.value);
}

export function covariance(points: readonly Vec3[]): { mean: Vec3; matrix: Vec3[] } {
  const n = Math.max(1, points.length);
  const mean = [0, 1, 2].map((i) => points.reduce((sum, p) => sum + at(p, i), 0) / n) as Vec3;
  const matrix = [0, 1, 2].map(
    (i) =>
      [0, 1, 2].map(
        (j) =>
          points.reduce((sum, p) => sum + (at(p, i) - at(mean, i)) * (at(p, j) - at(mean, j)), 0) /
          n,
      ) as Vec3,
  );
  return { mean, matrix };
}

/* --------------------------------------------------------------------- A small network */

/** Weights and biases of a network with tanh layers and one sigmoid answer. */
export type Net = { sizes: number[]; w: number[][][]; b: number[][] };

export function makeNet(hidden: readonly number[], seed: number): Net {
  const random = seeded(seed).next;
  const sizes = [2, ...hidden, 1];
  return {
    sizes,
    w: sizes
      .slice(1)
      .map((size, l) =>
        Array.from({ length: size }, () =>
          Array.from(
            { length: at(sizes, l) },
            () => (random() * 2 - 1) * Math.sqrt(3 / at(sizes, l)),
          ),
        ),
      ),
    b: sizes.slice(1).map((size) => new Array<number>(size).fill(0)),
  };
}

/** Every layer's values for one input; the last holds the answer. */
export function forward(net: Net, x: number, y: number): number[][] {
  const layers: number[][] = [[x / 5 - 1, y / 5 - 1]];
  net.w.forEach((weights, l) => {
    const input = layers[l] ?? [];
    const last = l === net.w.length - 1;
    layers.push(
      weights.map((row, i) => {
        let z = at(net.b[l] ?? [], i);
        for (let j = 0; j < row.length; j++) z += at(row, j) * at(input, j);
        return last ? 1 / (1 + Math.exp(-clamp(z, -40, 40))) : Math.tanh(z);
      }),
    );
  });
  return layers;
}

/** One pass of gradient descent over all the points. Returns a new network and the loss before it. */
export function trainOnce(
  net: Net,
  points: readonly Point[],
  rate: number,
): { net: Net; loss: number } {
  const n = Math.max(1, points.length);
  const gw = net.w.map((layer) => layer.map((row) => new Array<number>(row.length).fill(0)));
  const gb = net.b.map((layer) => new Array<number>(layer.length).fill(0));
  let loss = 0;
  for (const p of points) {
    const layers = forward(net, p.x, p.y);
    const out = clamp(at(layers.at(-1) ?? [], 0), 1e-7, 1 - 1e-7);
    loss -= (p.label ? Math.log(out) : Math.log(1 - out)) / n;
    let delta = [out - p.label];
    for (let l = net.w.length - 1; l >= 0; l--) {
      const input = layers[l] ?? [];
      const weights = net.w[l] ?? [];
      delta.forEach((d, i) => {
        const row = gw[l]?.[i];
        const bias = gb[l];
        if (row)
          for (let j = 0; j < input.length; j++) row[j] = at(row, j) + (d * at(input, j)) / n;
        if (bias) bias[i] = at(bias, i) + d / n;
      });
      delta = input.map(
        (value, j) =>
          delta.reduce((sum, d, i) => sum + d * at(weights[i] ?? [], j), 0) * (1 - value * value),
      );
    }
  }
  return {
    loss,
    net: {
      sizes: net.sizes,
      w: net.w.map((layer, l) =>
        layer.map((row, i) => row.map((value, j) => value - rate * at(gw[l]?.[i] ?? [], j))),
      ),
      b: net.b.map((layer, l) => layer.map((value, i) => value - rate * at(gb[l] ?? [], i))),
    },
  };
}

/* ------------------------------------------------------------------------- Point sets */

const round = (value: number) => Math.round(clamp(value, 0.15, 9.85) * 100) / 100;

/** Ready-made sets of points for the boards. The same name always gives the same points. */
export function pointSet(name: string, count = 40): Point[] {
  const { next: random, normal } = seeded(name.length * 97 + name.charCodeAt(0));
  // Normal, but never so far out that a point leaves the board.
  const bell = () => clamp(normal(), -2, 2) * 0.8;
  return Array.from({ length: count }, (_, i) => {
    const label = i % 2;
    const share = i / count;
    let x: number;
    let y: number;
    if (name === "line") [x, y] = [0.8 + share * 8.4, 1.6 + share * 5.6 + bell() * 0.8];
    else if (name === "curve") {
      x = 0.6 + share * 8.8;
      y = 2 + 0.32 * (x - 4.6) ** 2 + bell() * 0.7;
    } else if (name === "cloud") [x, y] = [5 + bell() * 2.4, 5 + bell() * 2.2];
    else if (name === "outlier") {
      [x, y] = [0.8 + share * 8, 1.6 + share * 4.4 + bell() * 0.4];
      if (i === count - 1) [x, y] = [9, 0.8];
    } else if (name === "two")
      [x, y] = label ? [6.9 + bell() * 0.95, 6.6 + bell()] : [3.1 + bell(), 3.4 + bell() * 0.95];
    else if (name === "rings") {
      const [turn, r] = [random() * Math.PI * 2, label ? 0.9 + bell() * 0.3 : 3.5 + bell() * 0.35];
      [x, y] = [5 + r * Math.cos(turn), 5 + r * Math.sin(turn)];
    } else if (name === "corners") {
      const [right, top] = [random() > 0.5, label === 0];
      const up = top ? right : !right;
      [x, y] = [(right ? 7.3 : 2.7) + bell() * 0.75, (up ? 7.3 : 2.7) + bell() * 0.75];
    } else if (name === "moons") {
      const turn = random() * Math.PI;
      [x, y] = label
        ? [
            5.9 + 2.6 * Math.cos(turn + Math.PI),
            5.2 + 2.6 * Math.sin(turn + Math.PI) + bell() * 0.25,
          ]
        : [4.1 + 2.6 * Math.cos(turn), 4.6 + 2.6 * Math.sin(turn) + bell() * 0.25];
    } else {
      const spot = [
        [2.4, 7.4],
        [7.4, 7.2],
        [4.9, 2.5],
      ][i % 3] ?? [5, 5];
      [x, y] = [at(spot, 0) + bell() * 0.85, at(spot, 1) + bell() * 0.8];
    }
    return { id: i, x: round(x), y: round(y), label };
  });
}
