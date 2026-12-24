import type { RoomRoleId } from "@witness/shared";
import { useId, type ReactNode } from "react";

/** Each kind of work has its own two colours, taken from the palette both themes share. */
const HUES: Record<RoomRoleId, readonly [string, string]> = {
  frontend: ["var(--code-function)", "var(--code-type)"],
  backend: ["var(--success)", "var(--code-type)"],
  full_stack: ["var(--signal)", "var(--code-parameter)"],
  ai_engineer: ["var(--signal)", "var(--code-parameter)"],
  agent_developer: ["var(--code-keyword)", "var(--code-function)"],
  ml_engineer: ["var(--signal)", "var(--code-number)"],
  mlops_engineer: ["var(--success)", "var(--code-type)"],
  dl_engineer: ["var(--code-function)", "var(--code-keyword)"],
  llm_engineer: ["var(--code-parameter)", "var(--code-keyword)"],
  data_scientist: ["var(--code-type)", "var(--code-function)"],
  ai_quality: ["var(--success)", "var(--code-number)"],
  data_analyst: ["var(--code-type)", "var(--signal)"],
  data_engineer: ["var(--code-function)", "var(--success)"],
  research_engineer: ["var(--code-keyword)", "var(--signal)"],
  ai_product_manager: ["var(--code-number)", "var(--code-parameter)"],
};

function hash(text: string): number {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

const PATTERNS: ((turn: number) => ReactNode)[] = [
  // Waves
  (turn) =>
    Array.from({ length: 9 }, (_, i) => {
      const y = i * 17 + (turn % 10);
      return (
        <path key={i} d={`M-10 ${y}c40-22 70 22 110 0s70 22 110 0 70 22 130 0`} strokeWidth="1.6" />
      );
    }),
  // Rings from a corner
  (turn) =>
    Array.from({ length: 9 }, (_, i) => (
      <circle key={i} cx={turn % 2 ? 320 : 0} cy="132" r={22 + i * 24} strokeWidth="1.6" />
    )),
  // Dots that grow towards one side
  (turn) =>
    Array.from({ length: 98 }, (_, i) => {
      const [x, y] = [i % 14, Math.floor(i / 14)];
      const along = (turn % 2 ? 13 - x : x) / 13;
      return (
        <circle key={i} cx={12 + x * 23} cy={8 + y * 20} r={0.8 + along * 4.2} className="solid" />
      );
    }),
  // Slanted bars
  (turn) =>
    Array.from({ length: 13 }, (_, i) => (
      <path
        key={i}
        d={`M${i * 32 - 60} 142 L${i * 32 + 24} -10`}
        strokeWidth={2 + ((i + turn) % 4) * 3}
      />
    )),
  // Contours of a hill
  (turn) =>
    Array.from({ length: 7 }, (_, i) => (
      <ellipse
        key={i}
        cx={turn % 2 ? 110 : 210}
        cy="66"
        rx={18 + i * 30}
        ry={9 + i * 17}
        strokeWidth="1.6"
        transform={`rotate(${(turn % 30) - 15} 160 66)`}
      />
    )),
  // Triangles
  (turn) =>
    Array.from({ length: 40 }, (_, i) => {
      const [x, y] = [(i % 10) * 34 - 8, Math.floor(i / 10) * 34];
      return (i * 7 + turn) % 3 === 0 ? (
        <path key={i} d={`M${x} ${y + 34}h34L${x} ${y}z`} className="solid" />
      ) : (
        <path key={i} d={`M${x} ${y + 34}h34L${x} ${y}z`} strokeWidth="1" />
      );
    }),
];

/**
 * A round's cover: a soft gradient in the role's two colours under a quiet pattern. It never moves;
 * the round's id decides the pattern, so a round always looks the same and neighbours differ.
 */
export function RoundArt({
  role,
  seed,
  className = "h-28",
}: {
  role: RoomRoleId;
  seed: string;
  className?: string;
}) {
  const id = useId();
  const [from, to] = HUES[role];
  const turn = hash(seed);
  const pattern = PATTERNS[turn % PATTERNS.length];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 132"
      preserveAspectRatio="xMidYMid slice"
      className={`round-art block w-full ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`color-mix(in srgb, ${from} 26%, var(--canvas))`} />
          <stop offset="1" stopColor={`color-mix(in srgb, ${to} 14%, var(--canvas))`} />
        </linearGradient>
        <linearGradient id={`${id}-ink`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor={from} stopOpacity="0.5" />
          <stop offset="1" stopColor={to} stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <rect width="320" height="132" fill={`url(#${id}-wash)`} />
      <g stroke={`url(#${id}-ink)`} style={{ "--art": `url(#${id}-ink)` } as React.CSSProperties}>
        {pattern?.(turn >>> 5)}
      </g>
    </svg>
  );
}
