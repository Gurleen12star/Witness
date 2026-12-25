import type { DeskCourseId, Difficulty } from "@witness/shared";
import type { PublicRow } from "../public.js";

/**
 * A stand-in. `pnpm build` writes the real lists over the compiled copy of this file
 * (`dist/foundry/data/load.js`), with one download for each course's list and for each pack of
 * problems. They're far too large to keep in the repository, and follow from the families.
 */
type Text = () => Promise<{ default: string }>;

/** Problems of each level in a course, and how many downloads they're split over. */
export const COUNTS: Partial<Record<DeskCourseId, Record<Difficulty, number>>> = {};
export const CARD_FILES: Partial<Record<DeskCourseId, Text>> = {};
export const ROW_FILES: Partial<Record<DeskCourseId, (() => Promise<{ default: PublicRow[] }>)[]>> =
  {};

/** How many problems each sheet has, and the sheets themselves. */
export const SHEET_SIZES: Record<string, number> = {};
export const SHEET_FILE: () => Promise<{ default: Record<string, string[]> }> = () =>
  Promise.resolve({ default: {} });
