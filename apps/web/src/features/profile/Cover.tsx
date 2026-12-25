import type { CoverId } from "./portfolio";

/** Two ends of a sky, and the colour of the towers before it. */
const TONES: Record<CoverId, [from: string, to: string, tower: string]> = {
  ember: ["#7c2d12", "#f97316", "#fff7ed"],
  river: ["#0c2a5e", "#38a3e8", "#eff6ff"],
  forest: ["#0b3b2e", "#3fae7c", "#f0fdf4"],
  dusk: ["#2e1065", "#c05299", "#fdf2f8"],
  graphite: ["#0a0a0a", "#52525b", "#fafafa"],
};
/** A quiet skyline for a student who has just begun. */
const QUIET = [2, 3, 1, 4, 2, 5, 3, 2, 4, 6, 3, 2, 5, 3, 4, 2, 3, 5, 2, 4, 3, 6, 4, 2, 3, 5];

/**
 * The band at the top of a profile: a skyline whose towers are the student's own weeks, higher for
 * busier ones. It grows with them.
 */
export function Cover({ cover, days }: { cover: CoverId; days: readonly { count: number }[] }) {
  const weeks = Array.from({ length: 26 }, (_, i) =>
    days
      .slice(-(26 - i) * 7, i === 25 ? undefined : -(25 - i) * 7)
      .reduce((sum, day) => sum + day.count, 0),
  );
  const real = weeks.some((n) => n > 0);
  const heights = real ? weeks : QUIET;
  const most = Math.max(...heights, 1);
  const [from, to, tower] = TONES[cover];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 780 200"
      preserveAspectRatio="xMidYMax slice"
      className="block size-full"
      style={{ background: `linear-gradient(115deg, ${from}, ${to})` }}
    >
      {heights.map((n, i) => {
        const high = 14 + Math.sqrt(n / most) * (real ? 130 : 70);
        return (
          <g key={i} fill={tower}>
            <rect
              x={i * 30 + 3}
              y={200 - high}
              width="24"
              height={high + 4}
              rx="4"
              opacity={n ? 0.2 + (n / most) * 0.25 : 0.12}
              className="cover-tower"
              style={{ animationDelay: `${String(i * 22)}ms` }}
            />
          </g>
        );
      })}
    </svg>
  );
}
