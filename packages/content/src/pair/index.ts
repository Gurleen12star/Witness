import { PYTHON_ROUNDS } from "./python.js";
import type { PairLanguage, PairRound, PairTrack } from "./types.js";
import { WEB_ROUNDS } from "./web.js";

export * from "./types.js";
export * from "./piece.js";

export const PAIR_MINUTES = 60;
export const PAIR_ROUNDS: readonly PairRound[] = [...WEB_ROUNDS, ...PYTHON_ROUNDS];

/** A track's own rounds first, then the others. */
export const pairsFor = (track: PairTrack): PairRound[] =>
  [...PAIR_ROUNDS].sort((a, b) => Number(b.track === track) - Number(a.track === track));

export const PAIR_FILE: Record<PairLanguage, "main.py" | "script.js"> = {
  python: "main.py",
  javascript: "script.js",
};
export * from "./assistant.js";
export * from "./score.js";
