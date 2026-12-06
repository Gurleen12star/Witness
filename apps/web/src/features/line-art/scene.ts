import type { Figure } from "./figures";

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
  density: number;
};

type Placement = { x: number; y: number; radius: number; rotation: number };

/**
 * Where each figure sits. Portrait screens push the ribbons to the corners so the text column in
 * the middle stays clear; wide screens spread them like the brand artwork.
 */
function placements(width: number, height: number) {
  const unit = Math.min(width, height);
  const portrait = height > width * 1.15;

  if (portrait) {
    return {
      trefoil: { x: width * 1.02, y: height * 0.0, radius: unit * 0.42, rotation: 0.5 },
      contour: { x: width * 0.15, y: height * 0.98, radius: unit * 0.5, rotation: 0 },
      lemniscate: { x: width * 1.0, y: height * 0.62, radius: unit * 0.36, rotation: -1.3 },
    } satisfies Record<string, Placement>;
  }

  return {
    trefoil: { x: width * 0.05, y: height * 0.03, radius: unit * 0.36, rotation: 0.2 },
    contour: { x: width * 0.7, y: height * 0.74, radius: unit * 0.3, rotation: 0 },
    lemniscate: { x: width * 0.94, y: height * 0.92, radius: unit * 0.4, rotation: -0.6 },
  } satisfies Record<string, Placement>;
}

/** How strongly the art shows: full in the hero, quieter behind reading content. */
export function sceneOpacity(scrollY: number, height: number) {
  const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, height * 0.85)));
  return 1 - progress * 0.62;
}

export function buildScene(input: SceneInput): Figure[] {
  const { width, height, time, scrollY, pointerX, pointerY, density } = input;
  const place = placements(width, height);
  // Scrolling turns the figures and swings them gently, so the page feels continuous without the
  // art ever leaving the screen.
  const turn = scrollY / Math.max(1, height);
  const swing = Math.sin(turn * 0.9);
  const unit = Math.min(width, height);

  return [
    {
      kind: "trefoil",
      x: place.trefoil.x + swing * unit * 0.04,
      y: place.trefoil.y + swing * unit * 0.03,
      radius: place.trefoil.radius,
      rotation: place.trefoil.rotation + time * 0.025 + turn * 0.35,
      time,
      density,
    },
    {
      kind: "contour",
      x: place.contour.x - swing * unit * 0.06,
      y: place.contour.y - Math.min(turn, 1) * height * 0.12,
      radius: place.contour.radius * (1 + 0.04 * Math.sin(time * 0.2)),
      rotation: place.contour.rotation + turn * 0.25,
      time,
      density,
      pullX: pointerX * unit * 0.08,
      pullY: pointerY * unit * 0.08,
    },
    {
      kind: "lemniscate",
      x: place.lemniscate.x - swing * unit * 0.03,
      y: place.lemniscate.y,
      radius: place.lemniscate.radius,
      rotation: place.lemniscate.rotation - time * 0.018 - turn * 0.3,
      time: time + 11,
      density,
    },
  ];
}
