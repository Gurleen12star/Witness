import type { WrittenPoint } from "./curriculum.js";

/**
 * Marks a written answer on the ideas it holds. No AI needed: each idea lists the words and
 * phrases that show it, and the answer gets a mark for every idea it covers. The same function
 * runs in the browser and in tests, so a mark never changes from one try to the next.
 */
export type WrittenMark = {
  /** One entry per idea, in order. */
  points: { label: string; found: boolean }[];
  score: number;
  max: number;
  /** Too short to mark: a list of keywords isn't an explanation. */
  tooShort: boolean;
};

/** The fewest words that can be an explanation. */
export const WRITTEN_MIN_WORDS = 8;
/** The most text an answer may hold, in characters. */
export const WRITTEN_MAX = 2000;

const tidy = (text: string) =>
  ` ${text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9%'.+*/=<>-]+/g, " ")
    .replace(/([a-z0-9%])[.']+(?=\s|$)/g, "$1")
    .trim()} `;

/**
 * A phrase is found when its words appear in that order, close together. A word ending in `*`
 * matches any ending, so "overfit*" finds "overfitting" and "overfits".
 */
function holds(answer: string, phrase: string): boolean {
  const words = tidy(phrase)
    .trim()
    .split(" ")
    .map((word) =>
      word.endsWith("*")
        ? `${word.slice(0, -1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z0-9'-]*`
        : word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    );
  // Up to three other words may sit between two words of a phrase: "loss goes up" and
  // "loss quickly goes back up" are the same idea.
  return new RegExp(` ${words.join("(?: [^ ]+){0,3} ")} `).test(answer);
}

export function markWritten(answer: string, points: readonly WrittenPoint[]): WrittenMark {
  const text = tidy(answer.slice(0, WRITTEN_MAX));
  const count = text.trim() ? text.trim().split(" ").length : 0;
  const tooShort = count < WRITTEN_MIN_WORDS;
  const marked = points.map((point) => ({
    label: point.label,
    found: !tooShort && point.any.some((phrase) => holds(text, phrase)),
  }));
  return {
    points: marked,
    score: marked.filter((point) => point.found).length,
    max: points.length,
    tooShort,
  };
}
