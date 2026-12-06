/**
 * Where the brand figures sit and how they move. Pure functions: no DOM, so they are cheap to test.
 *
 * The figures are the exact outlines from the brand artwork (brand/line-art.pdf). They are never
 * reshaped: motion comes only from moving, turning and scaling them, so every frame is still the
 * artwork. At time zero with no scroll or pointer, each figure is in its original orientation.
 */

export type Point = readonly [x: number, y: number];

/** Sizes and positions from the artwork, in artboard units. */
export type ArtMeta = {
  spiral: { size: Point };
  ribbon: { size: Point };
  rings: readonly { center: Point; size: Point }[];
};

export type Transform = { x: number; y: number; scale: number; rotation: number };

export type Scene = {
  spiral: Transform;
  spiralCore: Transform;
  ribbon: Transform;
  /** One transform per contour ring, innermost first. */
  rings: Transform[];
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
};

/** Centre and on-screen width of a figure, in CSS pixels. */
type Placement = { x: number; y: number; width: number };

export function placements(width: number, height: number) {
  const unit = Math.min(width, height);
  const portrait = height > width * 1.15;

  if (portrait) {
    return {
      spiral: { x: width * 0.86, y: height * 0.08, width: width * 0.95 },
      contours: { x: width * 0.28, y: height * 0.88, width: width * 0.8 },
      ribbon: { x: width * 0.98, y: height * 0.56, width: width * 0.72 },
    } satisfies Record<string, Placement>;
  }

  return {
    spiral: { x: width * 0.09, y: height * 0.15, width: unit * 0.74 },
    contours: { x: width * 0.52, y: height * 0.8, width: unit * 0.6 },
    ribbon: { x: width * 0.9, y: height * 0.86, width: unit * 0.66 },
  } satisfies Record<string, Placement>;
}

/** How strongly the art shows: full in the hero, quieter behind reading content. */
export function sceneOpacity(scrollY: number, height: number) {
  const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, height * 0.85)));
  return 1 - progress * 0.62;
}

export function buildScene(input: SceneInput, art: ArtMeta): Scene {
  const { width, height, time, scrollY, pointerX, pointerY } = input;
  const place = placements(width, height);
  const unit = Math.min(width, height);
  // Scrolling turns the figures a little, so the page feels continuous.
  const turn = scrollY / Math.max(1, height);
  // Ribbons drift slightly against the pointer for depth; the contours lean towards it.
  const parallax = unit * 0.015;

  const spiral: Transform = {
    x: place.spiral.x - pointerX * parallax,
    y: place.spiral.y - pointerY * parallax,
    scale: place.spiral.width / art.spiral.size[0],
    rotation: time * 0.03 + turn * 0.35,
  };

  const ribbonScale = place.ribbon.width / art.ribbon.size[0];
  const ribbon: Transform = {
    x: place.ribbon.x - pointerX * parallax * 1.4,
    y: place.ribbon.y - pointerY * parallax * 1.4,
    scale: ribbonScale * (1 + 0.025 * Math.sin(time * 0.3)),
    rotation: -time * 0.022 - turn * 0.3,
  };

  return {
    spiral,
    // The small spiral inside the large one turns the other way, faster.
    spiralCore: { ...spiral, rotation: -time * 0.11 - turn * 0.5 },
    ribbon,
    rings: buildRings(art.rings, place.contours, time, turn, pointerX, pointerY, unit),
  };
}

/**
 * The contour figure breathes: each ring turns and scales a touch, with a phase delay from the
 * inside out, so a slow ripple passes through it. Inner rings lean towards the pointer.
 */
function buildRings(
  rings: ArtMeta["rings"],
  place: Placement,
  time: number,
  turn: number,
  pointerX: number,
  pointerY: number,
  unit: number,
): Transform[] {
  const outer = rings[rings.length - 1];
  if (!outer) return [];
  const scale = place.width / outer.size[0];
  const groupRotation = turn * 0.2;
  const cos = Math.cos(groupRotation);
  const sin = Math.sin(groupRotation);
  const pull = unit * 0.05;
  const last = Math.max(1, rings.length - 1);
  // The ripple eases in over the first seconds, so the page opens on the exact artwork.
  const ripple = Math.min(1, time / 4);

  return rings.map((ring, index) => {
    const depth = index / last; // 0 innermost, 1 outermost
    const dx = (ring.center[0] - outer.center[0]) * scale;
    const dy = (ring.center[1] - outer.center[1]) * scale;
    return {
      x: place.x + dx * cos - dy * sin + pointerX * pull * (1 - depth),
      y: place.y + dx * sin + dy * cos + pointerY * pull * (1 - depth),
      scale: scale * (1 + ripple * 0.035 * Math.sin(time * 0.5 - index * 0.32)),
      rotation: groupRotation + ripple * 0.07 * Math.sin(time * 0.35 - index * 0.28),
    };
  });
}
