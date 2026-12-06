import data from "./artwork.json";
import type { ArtMeta, Point } from "./scene";

/**
 * The brand line art, extracted from brand/line-art.pdf by scripts/brand/extract-line-art.py.
 * Each figure is filled outlines in artboard units, centred on the figure.
 */
export type ArtFigure = { center: Point; size: Point; paths: readonly string[] };
export type ArtRing = { center: Point; size: Point; path: string };

export type Artwork = {
  spiral: ArtFigure;
  spiralCore: ArtFigure;
  ribbon: ArtFigure;
  contours: readonly ArtRing[];
};

export const artwork = data as unknown as Artwork;

export const artMeta: ArtMeta = {
  spiral: { size: artwork.spiral.size },
  ribbon: { size: artwork.ribbon.size },
  rings: artwork.contours,
};
