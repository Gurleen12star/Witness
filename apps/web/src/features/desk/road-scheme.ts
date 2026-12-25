import { ROADMAPS } from "./roadmaps";

/** How a roadmap's card is painted: its paper on a light and a dark page, and its own accent. */
export type RoadScheme = {
  paper: string;
  dark: string;
  accent: string;
  pattern: "dots" | "grid" | "waves" | "rays" | "steps" | "rings";
};

// Pale papers, so the map's boxes and ink text read the same on every one of them.
const SCHEMES: RoadScheme[] = [
  { paper: "#d8edff", dark: "#0b2438", accent: "#0284c7", pattern: "waves" }, // baby blue
  { paper: "#d9fbd0", dark: "#0c2a12", accent: "#16a34a", pattern: "grid" }, // neon green
  { paper: "#e9e1ff", dark: "#1f1838", accent: "#7c3aed", pattern: "rings" }, // lavender
  { paper: "#ffe3ec", dark: "#35131f", accent: "#db2777", pattern: "rays" }, // rose
  { paper: "#fff1c2", dark: "#2e2408", accent: "#b45309", pattern: "steps" }, // butter
  { paper: "#ccf6f0", dark: "#08292a", accent: "#0f766e", pattern: "dots" }, // mint
];

const place = new Map(
  (["goal", "role"] as const).flatMap((kind) =>
    ROADMAPS.filter((road) => road.kind === kind && !/-(intern|interview)$/.test(road.id)).map(
      (road, at) => [road.id, at] as const,
    ),
  ),
);
/** Neighbours never share a scheme; a role's shorter versions wear the role's own. */
export function schemeOf(id: string): RoadScheme {
  const at = place.get(id.replace(/-(intern|interview)$/, "")) ?? 0;
  const scheme = SCHEMES[at % SCHEMES.length];
  if (!scheme) throw new Error("no roadmap scheme");
  return scheme;
}
