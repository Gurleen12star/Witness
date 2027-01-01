import type { DeskTrackId, WrittenPoint } from "@witness/shared";

/**
 * An AI coding round: sixty minutes with an assistant that writes quickly and is sometimes wrong.
 * The student reads code that's there, steers the assistant through the changes, decides what to
 * keep, and explains the result.
 */
export type PairTrack = "full_stack" | DeskTrackId;
export type PairLanguage = "python" | "javascript";

/** One expression in the round's language, and the value it must have. */
export type PairTest = { name: string; expr: string; want: string };

/** What an offer gets wrong, for the report. Every test the student is given still passes. */
export type PairFault = {
  /** Words that show the student has found it. */
  words: string[];
  what: string;
  /** The line it's on, as written in the offer. */
  line: string;
  /** A test that shows it. */
  shows: PairTest;
};

/** A change the assistant suggests: one function or class, put in place of the one with its name. */
export type PairOffer = { say: string; code: string; fault?: PairFault };

export type PairStep = {
  id: string;
  title: string;
  /** What the interviewer wants, rule by rule. */
  ask: string;
  rules: string[];
  /** The function or class this step is about. */
  piece: string;
  /** The tests the student can see. */
  tests: PairTest[];
  /** What the interviewer runs at the end. */
  final: PairTest[];
  /** The first offer, which may be wrong, and the one after the student has found out. */
  offers: [PairOffer] | [PairOffer & { fault: PairFault }, PairOffer];
};

export type PairQuestion = { ask: string; options: string[]; answer: number; why: string };

export type PairRound = {
  id: string;
  title: string;
  track: PairTrack;
  language: PairLanguage;
  level: "easy" | "medium" | "hard";
  /** One line for the card. */
  about: string;
  /** The situation, as the interviewer tells it. */
  brief: string;
  code: string;
  /** What the assistant says when it's asked to explain the code. */
  explain: string;
  read: PairQuestion[];
  steps: PairStep[];
  /** Asked at the end, answered in the student's own words. */
  close: { ask: string; points: WrittenPoint[]; model: string };
};
