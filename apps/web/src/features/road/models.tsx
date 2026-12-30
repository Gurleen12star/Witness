import type { ReactNode } from "react";

/**
 * Small isometric models for the stops of a roadmap, drawn from boxes. A model is a list of boxes in
 * a room 6 wide and 6 deep; `lit` tops take the accent colour when the stop is the chosen one.
 */
type Box = {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  lit?: boolean;
};

const S = 11;
const px = (x: number, y: number) => (x - y) * S * 0.866;
const py = (x: number, y: number, z: number) => (x + y) * S * 0.5 - z * S;
const points = (...corners: [number, number, number][]) =>
  corners.map(([x, y, z]) => `${px(x, y).toFixed(1)},${py(x, y, z).toFixed(1)}`).join(" ");

function Block({ x, y, z = 0, w, d, h, lit }: Box) {
  const top = z + h;
  return (
    <g className="iso-block" data-lit={lit || undefined}>
      <polygon
        className="iso-left"
        points={points([x, y + d, z], [x + w, y + d, z], [x + w, y + d, top], [x, y + d, top])}
      />
      <polygon
        className="iso-right"
        points={points([x + w, y, z], [x + w, y + d, z], [x + w, y + d, top], [x + w, y, top])}
      />
      <polygon
        className="iso-top"
        points={points([x, y, top], [x + w, y, top], [x + w, y + d, top], [x, y + d, top])}
      />
    </g>
  );
}

/** Farthest first, so that nearer boxes cover those behind them. */
const inOrder = (boxes: Box[]) =>
  [...boxes].sort((a, b) => a.x + a.y + (a.z ?? 0) * 2 - (b.x + b.y + (b.z ?? 0) * 2));

const cells = (n: number, size: number, h: (i: number, j: number) => number, lit: string) => {
  const out: Box[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const height = h(i, j);
      if (height > 0)
        out.push({
          x: 3 - (n * size) / 2 + i * size,
          y: 3 - (n * size) / 2 + j * size,
          w: size * 0.9,
          d: size * 0.9,
          h: height,
          lit: lit.includes(`${String(i)}${String(j)}`),
        });
    }
  return out;
};

const MODELS = {
  /** A cube of tiles: basics and maths. */
  cube: [
    { x: 1.2, y: 1.2, w: 3.6, d: 3.6, h: 2.8 },
    ...cells(3, 1.2, () => 0.35, "00 11 22").map((box) => ({ ...box, z: 2.8 })),
  ],
  bars: [
    { x: 0.6, y: 1.8, w: 5, d: 2.6, h: 0.4 },
    ...[0.8, 1.6, 2.3, 3.2].map((h, i) => ({
      x: 1 + i * 1.15,
      y: 2.3,
      z: 0.4,
      w: 0.8,
      d: 1.6,
      h,
      lit: i === 3,
    })),
  ],
  stairs: [3.4, 2.6, 1.8, 1].map((h, i) => ({
    x: 1 + i,
    y: 1.6,
    w: 1,
    d: 2.8,
    h,
    lit: i === 3,
  })),
  layers: [0, 1.25, 2.5].map((z, i) => ({ x: 1, y: 1, z, w: 4, d: 4, h: 0.55, lit: i === 2 })),
  /** Rows on shelves: arrays, tables, storage. */
  shelf: [0, 1.1, 2.2].flatMap((z, row) =>
    [0, 1, 2, 3].map((i) => ({
      x: 1 + i,
      y: 2,
      z,
      w: 0.88,
      d: 2,
      h: 0.95,
      lit: row === 2 && i === 1,
    })),
  ),
  rack: [
    { x: 0.8, y: 1.6, w: 1.6, d: 2.8, h: 3.4 },
    { x: 2.6, y: 1.6, w: 1.6, d: 2.8, h: 2.6, lit: true },
    { x: 4.4, y: 1.6, w: 1.6, d: 2.8, h: 1.8 },
  ],
  /** A page on a stand: anything a browser shows. */
  page: [
    { x: 0.8, y: 0.8, w: 4.4, d: 4.4, h: 0.4 },
    { x: 1.2, y: 1.2, z: 0.4, w: 3.6, d: 0.7, h: 0.4, lit: true },
    { x: 1.2, y: 2.3, z: 0.4, w: 1.6, d: 2.5, h: 0.4 },
    { x: 3.2, y: 2.3, z: 0.4, w: 1.6, d: 1.1, h: 0.4 },
    { x: 3.2, y: 3.7, z: 0.4, w: 1.6, d: 1.1, h: 0.4 },
  ],
  grid: cells(4, 1.15, (i, j) => 0.5 + ((i * 3 + j * 5) % 4) * 0.45, "12 21 03"),
  tower: [
    { x: 1, y: 1, w: 4, d: 4, h: 0.6 },
    { x: 1.6, y: 1.6, z: 0.6, w: 2.8, d: 2.8, h: 1.2 },
    { x: 2.1, y: 2.1, z: 1.8, w: 1.8, d: 1.8, h: 1.2 },
    { x: 2.5, y: 2.5, z: 3, w: 1, d: 1, h: 0.7, lit: true },
  ],
  chip: [
    { x: 0.7, y: 0.7, w: 4.6, d: 4.6, h: 0.35 },
    ...[0, 1, 2, 3].flatMap((i) => [
      { x: 1.1 + i, y: 5.3, w: 0.4, d: 0.5, h: 0.2 },
      { x: 5.3, y: 1.1 + i, w: 0.5, d: 0.4, h: 0.2 },
    ]),
    { x: 1.8, y: 1.8, z: 0.35, w: 2.4, d: 2.4, h: 0.8, lit: true },
  ],
  bridge: [
    { x: 0.6, y: 2, w: 1.1, d: 2, h: 2 },
    { x: 4.3, y: 2, w: 1.1, d: 2, h: 2 },
    { x: 0.6, y: 2, z: 2, w: 4.8, d: 2, h: 0.45, lit: true },
  ],
  pyramid: [
    { x: 0.6, y: 0.6, w: 4.8, d: 4.8, h: 0.8 },
    { x: 1.4, y: 1.4, z: 0.8, w: 3.2, d: 3.2, h: 0.8 },
    { x: 2.2, y: 2.2, z: 1.6, w: 1.6, d: 1.6, h: 0.8, lit: true },
  ],
  tree: [
    { x: 2.4, y: 0.4, z: 2, w: 1.2, d: 1.2, h: 0.8, lit: true },
    { x: 1, y: 2.2, z: 1, w: 1.1, d: 1.1, h: 0.8 },
    { x: 3.9, y: 2.2, z: 1, w: 1.1, d: 1.1, h: 0.8 },
    { x: 0.2, y: 4.1, w: 1, d: 1, h: 0.8 },
    { x: 2.5, y: 4.1, w: 1, d: 1, h: 0.8 },
    { x: 4.8, y: 4.1, w: 1, d: 1, h: 0.8 },
  ],
  coins: [2.8, 1.9, 1.1].flatMap((h, i) =>
    Array.from({ length: Math.round(h / 0.4) }, (_, k) => ({
      x: 0.8 + i * 1.6,
      y: 2.2,
      z: k * 0.42,
      w: 1.3,
      d: 1.3,
      h: 0.34,
      lit: i === 0 && k === Math.round(h / 0.4) - 1,
    })),
  ),
  /** The end of a road: something built. */
  house: [
    { x: 0.8, y: 0.8, w: 4.4, d: 4.4, h: 0.4 },
    { x: 1.4, y: 1.4, z: 0.4, w: 3.2, d: 3.2, h: 1.5 },
    { x: 1, y: 1, z: 1.9, w: 4, d: 4, h: 0.4 },
    { x: 1.9, y: 1.9, z: 2.3, w: 2.2, d: 2.2, h: 1.1 },
    { x: 1.6, y: 1.6, z: 3.4, w: 2.8, d: 2.8, h: 0.35, lit: true },
  ],
} satisfies Record<string, Box[]>;
export type ModelId = keyof typeof MODELS;

/** What stands for a course, by what it's about. */
const BY_COURSE: Record<string, ModelId> = {
  html: "page",
  css: "layers",
  javascript: "cube",
  git: "tree",
  react: "grid",
  nextjs: "tower",
  angular: "grid",
  vue: "grid",
  node_express: "rack",
  spring_boot: "rack",
  django: "rack",
  fastapi: "rack",
  aspnet: "rack",
  go: "rack",
  postgresql: "shelf",
  mysql: "shelf",
  mongodb: "shelf",
  os: "chip",
  cn: "bridge",
  dbms: "shelf",
  oop: "cube",
  sys_design: "tower",
  dsa_basics: "cube",
  dsa_arrays: "bars",
  dsa_strings: "shelf",
  dsa_hashing: "grid",
  dsa_pointers: "stairs",
  dsa_search: "bars",
  dsa_recursion: "pyramid",
  dsa_stacks: "layers",
  dsa_lists: "bridge",
  dsa_trees: "tree",
  dsa_heaps: "pyramid",
  dsa_graphs: "tree",
  dsa_greedy: "coins",
  dsa_dp: "grid",
  dsa_bits: "chip",
  dsa_advanced: "tower",
  excel: "grid",
  power_bi: "bars",
  descriptive: "bars",
  predictive: "stairs",
  product_analytics: "pyramid",
  data_viz: "bars",
  data_analysis: "grid",
  data_eng: "rack",
  sql_ds: "shelf",
  time_series: "stairs",
  stats_ml: "bars",
  maths_ml: "cube",
  python_zero: "cube",
  python_ml: "cube",
  ml: "tree",
  dl: "layers",
  nlp: "shelf",
  cv: "grid",
  genai: "tower",
  agents: "bridge",
  llm_scratch: "layers",
  rl: "stairs",
  mlops: "rack",
  ml_design: "tower",
  hft_cpp: "chip",
  hft_lowlat: "chip",
  hft_markets: "coins",
  hft_mental: "cube",
  hft_options: "coins",
  hft_prob: "pyramid",
  hft_stats: "bars",
  hft_systems: "rack",
};
const ALL = Object.keys(MODELS) as ModelId[];
/** A course's own model; its modules take turns through the others, so that no road repeats itself. */
export function modelFor(course: string, module?: number): ModelId {
  const own = BY_COURSE[course] ?? "cube";
  return module === undefined ? own : (ALL[(ALL.indexOf(own) + module * 4) % ALL.length] ?? own);
}

export function IsoModel({ id, className }: { id: ModelId; className?: string }): ReactNode {
  return (
    <svg aria-hidden="true" viewBox="-64 -44 128 112" className={className}>
      {inOrder(MODELS[id]).map((box, i) => (
        <Block key={i} {...box} />
      ))}
    </svg>
  );
}
