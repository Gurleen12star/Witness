/**
 * Where the brand figures sit and how they are drawn over time. Pure functions: no DOM, so they
 * are cheap to test.
 *
 * Every figure is drawn as if by hand, in a loop: each line is traced from its start, held
 * complete, then erased in the same direction, and drawn again. Lines start a moment apart, so
 * the pen seems to move from one line to the next.
 */

export type Point = readonly [x: number, y: number];

/** Sizes and positions from the artwork, in artboard units. */
export type ArtMeta = {
  ribbon: { size: Point };
  rings: readonly { center: Point; size: Point }[];
};

export type Transform = { x: number; y: number; scale: number; rotation: number };

/** The drawn part of a line, as fractions of its length: from `tail` to `head`. */
export type Stroke = { head: number; tail: number };

export type Scene = {
  /** Unit-space figure: scale is the radius in CSS pixels. */
  trefoil: Transform & { strokes: Stroke[] };
  ribbon: Transform & { stroke: Stroke };
  /** One transform per contour ring, innermost first. */
  rings: (Transform & { stroke: Stroke })[];
};

export type SceneInput = {
  width: number;
  height: number;
  /** Seconds since the animation started. */
  time: number;
  /** Page scroll in CSS pixels. */
  scrollY: number;
  /** Smoothed pointer position, -1 to 1 on each axis; 0,0 is the centre of the viewport. */
  pointerX: number;
  pointerY: number;
  /** Show every figure complete and still (reduced motion). */
  still?: boolean;
  trefoilLines: number;
};

/** Centre and size of each figure, in CSS pixels. */
export function placements(width: number, height: number) {
  const unit = Math.min(width, height);
  const portrait = height > width * 1.15;

  if (portrait) {
    return {
      trefoil: { x: width * 1.0, y: height * 0.02, radius: unit * 0.44 },
      contours: { x: width * 0.5, y: height * 0.5, width: width * 0.86 },
      ribbon: { x: width * 0.98, y: height * 0.56, width: width * 0.72 },
    };
  }

  return {
    trefoil: { x: width * 0.03, y: height * 0.05, radius: unit * 0.34 },
    contours: { x: width * 0.68, y: height * 0.36, width: unit * 0.56 },
    ribbon: { x: width * 0.9, y: height * 0.86, width: unit * 0.66 },
  };
}

/**
 * The contour figure sits in the middle of the screen, behind the content, so it is drawn more
 * faintly than the corner figures: present, never competing with the text.
 */
export const CONTOUR_OPACITY = 0.38;

/** How strongly the art shows: full in the hero, quieter behind reading content. */
export function sceneOpacity(scrollY: number, height: number) {
  const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, height * 0.85)));
  return 1 - progress * 0.62;
}

const DRAW_END = 0.42;
const HOLD_END = 0.78;
const ERASE_END = 0.98;

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * One line's place in its loop: drawn over the first 42% of the period, held complete until 78%,
 * erased by 98%, then a short pause. Before its first start a line is not drawn at all, so the
 * page opens with the figures being drawn in.
 */
export function penStroke(time: number, period: number, delay: number): Stroke {
  if (time < delay) return { head: 0, tail: 0 };
  const phase = ((time - delay) / period) % 1;
  return {
    head: ease(phase / DRAW_END),
    tail: ease((phase - HOLD_END) / (ERASE_END - HOLD_END)),
  };
}

const COMPLETE: Stroke = { head: 1, tail: 0 };

export function buildScene(input: SceneInput, art: ArtMeta): Scene {
  const { width, height, scrollY, pointerX, pointerY, still = false } = input;
  const time = still ? 0 : input.time;
  const place = placements(width, height);
  const unit = Math.min(width, height);
  const turn = scrollY / Math.max(1, height);
  const parallax = unit * 0.015;
  const stroke = (period: number, delay: number) =>
    still ? COMPLETE : penStroke(time, period, delay);

  const trefoil = {
    x: place.trefoil.x - pointerX * parallax,
    y: place.trefoil.y - pointerY * parallax,
    scale: place.trefoil.radius,
    rotation: 0.2 + time * 0.02 + turn * 0.3,
    // The pen moves across the band, one line after the next.
    strokes: Array.from({ length: input.trefoilLines }, (_, i) => stroke(12, i * 0.12)),
  };

  const ribbon = {
    x: place.ribbon.x - pointerX * parallax * 1.4,
    y: place.ribbon.y - pointerY * parallax * 1.4,
    scale: place.ribbon.width / art.ribbon.size[0],
    rotation: -turn * 0.2,
    stroke: stroke(15, 1),
  };

  return {
    trefoil,
    ribbon,
    rings: buildRings(art.rings, place.contours, time, turn, pointerX, pointerY, unit, stroke),
  };
}

/**
 * Contour rings are drawn from the inside out, and breathe a little as they go: each turns and
 * scales a touch, with a delay from ring to ring, so a slow ripple passes through the figure.
 */
function buildRings(
  rings: ArtMeta["rings"],
  place: { x: number; y: number; width: number },
  time: number,
  turn: number,
  pointerX: number,
  pointerY: number,
  unit: number,
  stroke: (period: number, delay: number) => Stroke,
): Scene["rings"] {
  const outer = rings[rings.length - 1];
  if (!outer) return [];
  const scale = place.width / outer.size[0];
  const groupRotation = turn * 0.2;
  const cos = Math.cos(groupRotation);
  const sin = Math.sin(groupRotation);
  const pull = unit * 0.05;
  const last = Math.max(1, rings.length - 1);
  const ripple = Math.min(1, time / 4);

  return rings.map((ring, index) => {
    const depth = index / last;
    const dx = (ring.center[0] - outer.center[0]) * scale;
    const dy = (ring.center[1] - outer.center[1]) * scale;
    return {
      x: place.x + dx * cos - dy * sin + pointerX * pull * (1 - depth),
      y: place.y + dx * sin + dy * cos + pointerY * pull * (1 - depth),
      scale: scale * (1 + ripple * 0.03 * Math.sin(time * 0.5 - index * 0.32)),
      rotation: groupRotation + ripple * 0.05 * Math.sin(time * 0.35 - index * 0.28),
      stroke: stroke(12, 0.5 + index * 0.1),
    };
  });
}
