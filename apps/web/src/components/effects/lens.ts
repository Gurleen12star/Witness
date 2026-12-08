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

/**
 * The lens over one row of letters, kept inside a box. Letters grow as `lensScales` says, but
 * never past the box: the row grows to the right while there's room, slides left into the room
 * on that side when there isn't, and when there's not enough room either side the whole lens
 * grows less. `lefts` and `inside` are in the row's own pixels.
 */
export function fitLens({
  widths,
  lefts,
  lensX,
  max = LENS_MAX,
  radius = LENS_RADIUS,
  inside,
}: {
  widths: readonly number[];
  lefts: readonly number[];
  lensX: number | null;
  max?: number;
  radius?: number;
  inside: { left: number; right: number };
}): { scales: number[]; offsets: number[] } {
  const centers = widths.map((width, index) => (lefts[index] ?? 0) + width / 2);
  let scales = lensScales(centers, lensX, radius, max);
  const growth = (all: number[]) =>
    all.reduce((sum, scale, index) => sum + (scale - 1) * (widths[index] ?? 0), 0);

  const start = lefts[0] ?? 0;
  const end = (lefts.at(-1) ?? 0) + (widths.at(-1) ?? 0);
  const roomRight = Math.max(0, inside.right - end);
  const roomLeft = Math.max(0, start - inside.left);

  const total = growth(scales);
  if (total > roomLeft + roomRight && total > 0) {
    const share = (roomLeft + roomRight) / total;
    scales = scales.map((scale) => 1 + (scale - 1) * share);
  }
  const grown = growth(scales);
  const slide = Math.min(roomLeft, Math.max(0, grown - roomRight));
  const offsets = lensOffsets(widths, scales).map((offset) => offset - slide);
  return { scales, offsets };
}
