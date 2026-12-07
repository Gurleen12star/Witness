import data from "./artwork.json";
import type { ArtMeta, Point } from "./scene";

/**
 * Figures from brand/line-art.pdf, extracted by scripts/brand/extract-line-art.py. Coordinates are
 * artboard units, centred on each figure.
 */
export type ArtRibbon = {
  center: Point;
  size: Point;
  /** Exact filled outlines. */
  paths: readonly string[];
  /** Pen loops along the middle of the band, one per lobe: [x, y, half-width] per point. */
  pen: readonly (readonly (readonly [number, number, number])[])[];
};

export type ArtRing = {
  center: Point;
  size: Point;
  /** The ring as a single line, drawn as a stroke. */
  path: string;
  width: number;
  length: number;
};

export type Artwork = { ribbon: ArtRibbon; contours: readonly ArtRing[] };

export const artwork = data as unknown as Artwork;

export const artMeta: ArtMeta = {
  ribbon: { size: artwork.ribbon.size },
  rings: artwork.contours,
};
