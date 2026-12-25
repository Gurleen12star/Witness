import type { HiringJourney, HiringRoundKind } from "@witness/content";
import { readNote, writeNote } from "@/lib/notebook";
import type { StudioMode } from "./studio/use-interview";

/** The best score of each round, by journey: `1-technical:practice`, `1-technical:mock`. */
export type Scores = Record<string, Record<string, { score: number; at: string; tries?: number }>>;

/** A round of a real process is passed from here on. */
export const PASS_MARK = 55;

export const ROUND_ICON: Record<HiringRoundKind, string> = {
  oa: "OA",
  technical: "</>",
  "machine-coding": "UI",
  "system-design": "SD",
  repo: "RE",
  project: "PR",
  behavioural: "BE",
  depth: "DD",
  hr: "HR",
};

export function scoresOf(store: string): Scores {
  try {
    const value: unknown = JSON.parse(readNote(store) ?? "{}");
    return value && typeof value === "object" ? (value as Scores) : {};
  } catch {
    return {};
  }
}

/** Real rounds are kept under the name they had when they were called mocks. */
export const scoreKey = (at: number | string, kind: string, mode: StudioMode) =>
  `${at}-${kind}:${mode === "real" ? "mock" : "practice"}`;

export function keepScore(store: string, journey: string, key: string, score: number) {
  const all = scoresOf(store);
  const before = all[journey]?.[key];
  all[journey] = {
    ...all[journey],
    [key]: {
      score: Math.max(score, before?.score ?? 0),
      at: new Date().toISOString(),
      tries: (before?.tries ?? (before ? 1 : 0)) + 1,
    },
  };
  writeNote(store, JSON.stringify(all));
}

/** Rounds a candidate has practised here. */
export const practisedOf = (journey: HiringJourney, scores: Scores) =>
  Object.keys(scores[journey.id] ?? {}).length;
