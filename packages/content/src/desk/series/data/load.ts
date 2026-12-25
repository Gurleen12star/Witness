import type { DeskTrackId } from "@witness/shared";
import type { SeriesFile } from "../index.js";

/** Written by `pnpm gen:series`: don't edit. */
export const SERIES_FILES: Record<DeskTrackId, () => Promise<SeriesFile>> = {
  fundamentals: () => import("./fundamentals.js"),
  dsa: () => import("./dsa.js"),
  hft: () => import("./hft.js"),
  data_science: () => import("./data_science.js"),
  ai_ml: () => import("./ai_ml.js"),
};
