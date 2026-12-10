import type { ReactNode } from "react";

/**
 * How each roadmap looks: its own road, its own scenery and its own colour, so no two cards are
 * the same picture. The colour only paints the road, the scenery and the ring; text stays ink.
 */
export type RoadTheme = {
  /** The brand-orange-free accent for this road, readable on both themes. */
  accent: string;
  /** The road itself, in a 360 by 132 box, from the start on the left to the finish on the right. */
  road: string;
  /** Two letters or symbols for the badge. */
  badge: string;
  scenery: (key: string) => ReactNode;
};

const hills = (key: string) => (
  <g key={key} fill="var(--road)" opacity="0.16">
    <path d="M0 132V96C40 70 80 70 120 94S200 112 250 84 330 60 360 80V132Z" />
    <path opacity="0.7" d="M0 132V112C60 92 110 100 170 112S290 104 360 100V132Z" />
  </g>
);
const dunes = (key: string) => (
  <g key={key} fill="var(--road)" opacity="0.16">
    <path d="M0 132V100C50 70 110 84 160 104S270 112 360 78V132Z" />
    <circle cx="300" cy="28" r="14" opacity="0.8" />
  </g>
);
const skyline = (key: string) => (
  <g key={key} fill="var(--road)" opacity="0.15">
    {[
      [236, 60, 20],
      [260, 40, 24],
      [288, 70, 18],
      [310, 48, 22],
      [336, 78, 20],
    ].map(([x, y, w]) => (
      <rect key={x} x={x} y={y} width={w} height={132 - (y ?? 0)} rx="2" />
    ))}
  </g>
);
const waves = (key: string) => (
  <g key={key} fill="none" stroke="var(--road)" strokeWidth="2" opacity="0.22">
    {[100, 114, 128].map((y, index) => (
      <path
        key={y}
        d={`M-10 ${y}q30 -12 60 0t60 0 60 0 60 0 60 0 60 0 60 0`}
        transform={`translate(${index * 14} 0)`}
      />
    ))}
  </g>
);
const forest = (key: string) => (
  <g key={key} fill="var(--road)" opacity="0.17">
    {[
      [24, 100],
      [52, 108],
      [300, 104],
      [328, 96],
      [186, 112],
    ].map(([x, y]) => (
      <path key={x} d={`M${x} ${(y ?? 0) - 34}l14 34h-28Z`} />
    ))}
  </g>
);
const rings = (key: string) => (
  <g key={key} fill="none" stroke="var(--road)" opacity="0.2">
    {[22, 40, 58, 76].map((r) => (
      <circle key={r} cx="318" cy="22" r={r} strokeWidth="1.5" />
    ))}
  </g>
);
const grid = (key: string) => (
  <g key={key} stroke="var(--road)" strokeWidth="1" opacity="0.16">
    {Array.from({ length: 9 }, (_, i) => (
      <path key={`v${i}`} d={`M${i * 45} 0V132`} />
    ))}
    {Array.from({ length: 4 }, (_, i) => (
      <path key={`h${i}`} d={`M0 ${i * 44}H360`} />
    ))}
  </g>
);
const stars = (key: string) => (
  <g key={key} fill="var(--road)" opacity="0.28">
    {[
      [30, 24, 2],
      [90, 14, 1.5],
      [150, 30, 2],
      [210, 12, 1.5],
      [270, 26, 2.5],
      [330, 14, 1.5],
      [60, 60, 1.5],
      [330, 70, 2],
    ].map(([x, y, r]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r={r} />
    ))}
  </g>
);

export const ROAD_THEMES: Record<string, RoadTheme> = {
  "product-full-stack": {
    accent: "#5b5bd6",
    road: "M14 104C70 104 80 40 140 40S200 104 250 96 320 36 346 30",
    badge: "FS",
    scenery: skyline,
  },
  "service-full-stack": {
    accent: "#0f8b8d",
    road: "M14 40C60 40 70 100 130 100S190 40 240 52 310 110 346 70",
    badge: "SV",
    scenery: hills,
  },
  "startup-full-stack": {
    accent: "#d6336c",
    road: "M14 108H90C130 108 130 60 170 60H230C270 60 270 28 310 28H346",
    badge: "0→1",
    scenery: stars,
  },
  mern: {
    accent: "#2f9e44",
    road: "M14 70C50 20 100 20 120 70S190 120 220 70 290 20 346 60",
    badge: "M·E",
    scenery: forest,
  },
  "front-end": {
    accent: "#1c7ed6",
    road: "M14 100C100 100 100 34 180 34S250 100 346 100",
    badge: "UI",
    scenery: rings,
  },
  "back-end-node": {
    accent: "#4c8f0a",
    road: "M14 30C120 30 60 80 160 80S260 36 346 36",
    badge: "JS",
    scenery: grid,
  },
  "python-back-end": {
    accent: "#c27800",
    road: "M14 110C40 60 90 110 130 60S200 20 240 70 320 90 346 40",
    badge: "Py",
    scenery: dunes,
  },
  "java-back-end": {
    accent: "#c92a2a",
    road: "M14 74C60 74 60 30 110 30S160 110 210 110 270 40 346 40",
    badge: "Jv",
    scenery: waves,
  },
};

/**
 * The same road stretched sideways to fill a wider picture: only the x of each point moves, so the
 * road's checkpoints and flag keep their shape. Roads use absolute M, C, S, L and H commands.
 */
export function stretch(road: string, factor: number): string {
  return road.replace(/([MCSLH])([^MCSLHZ]*)/g, (_, command: string, args: string) => {
    const numbers = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const moved = numbers.map((value, index) =>
      command === "H" || index % 2 === 0 ? Math.round(value * factor * 10) / 10 : value,
    );
    return command + moved.join(" ");
  });
}

/** The theme for a roadmap; a new roadmap with no theme still gets a road. */
export function themeFor(id: string): RoadTheme {
  const known = ROAD_THEMES[id];
  if (known) return known;
  const spare = Object.values(ROAD_THEMES);
  let hash = 0;
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 997;
  return spare[hash % spare.length] as RoadTheme;
}
