import { clamp } from "../math";

export type Rgb = [number, number, number];

/** Low to high as blue, green, yellow, orange and red: the way maps and weather charts do it. */
const HEAT: Rgb[] = [
  [38, 52, 140],
  [32, 120, 205],
  [28, 172, 176],
  [84, 192, 98],
  [206, 214, 60],
  [247, 168, 42],
  [228, 86, 48],
  [158, 28, 44],
];

/** From one class to the other, through a neutral middle where the model isn't sure. */
const SPLIT: Rgb[] = [
  [37, 99, 235],
  [120, 165, 245],
  [226, 226, 224],
  [250, 170, 120],
  [234, 88, 12],
];

function blend(stops: Rgb[], share: number): Rgb {
  const place = clamp(Number.isFinite(share) ? share : 0, 0, 1) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(place));
  const none: Rgb = [0, 0, 0];
  const [a, b] = [stops[i] ?? none, stops[i + 1] ?? none];
  const t = place - i;
  return [0, 1, 2].map((c) => Math.round((a[c] ?? 0) + ((b[c] ?? 0) - (a[c] ?? 0)) * t)) as Rgb;
}

export const heat = (share: number) => blend(HEAT, share);
export const split = (share: number) => blend(SPLIT, share);
export const css = ([r, g, b]: Rgb, light = 1) =>
  `rgb(${Math.round(clamp(r * light, 0, 255))} ${Math.round(clamp(g * light, 0, 255))} ${Math.round(clamp(b * light, 0, 255))})`;

/** The two classes, and the groups of a clustering, as solid colours. */
export const CLASS = ["#2563eb", "#ea580c"] as const;
export const GROUPS = [
  "#2563eb",
  "#ea580c",
  "#16a34a",
  "#9333ea",
  "#0891b2",
  "#be185d",
  "#a16207",
  "#475569",
] as const;

/** The same scale as a strip of colour, for legends. */
export const heatStrip = `linear-gradient(to right, ${HEAT.map((c) => css(c)).join(", ")})`;
export const splitStrip = `linear-gradient(to right, ${SPLIT.map((c) => css(c)).join(", ")})`;
