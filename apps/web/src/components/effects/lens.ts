/**
 * A magnifying lens over a line of letters, like a dock: letters near the lens grow, and their
 * neighbours slide apart so nothing overlaps. Everything is a transform, so moving the lens never
 * changes the layout around the title.
 */

/** How much the letter under the lens grows (1 is no change). */
export const LENS_MAX = 1.65;
/** How far, in pixels, the lens reaches either side of its centre. */
export const LENS_RADIUS = 56;

/** The scale of each letter, given the letters' centres and the lens position (null: no lens). */
export function lensScales(
  centers: readonly number[],
  lensX: number | null,
  radius = LENS_RADIUS,
  max = LENS_MAX,
): number[] {
  return centers.map((center) => {
    if (lensX === null) return 1;
    const distance = Math.abs(center - lensX);
    if (distance >= radius) return 1;
    // A smooth bump: full size at the centre, easing to nothing at the edge of the lens.
    const t = Math.cos((distance / radius) * (Math.PI / 2));
    return 1 + (max - 1) * t * t;
  });
}

/**
 * How far to slide each letter so the grown letters fit side by side. The line grows to the
 * right from its start, which stays put.
 */
export function lensOffsets(widths: readonly number[], scales: readonly number[]): number[] {
  const offsets: number[] = [];
  let pushed = 0;
  widths.forEach((width, index) => {
    const extra = ((scales[index] ?? 1) - 1) * width;
    offsets.push(pushed + extra / 2);
    pushed += extra;
  });
  return offsets;
}
