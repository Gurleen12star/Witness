/** The shape of a repo round, shared by the written and the generated ones. */
import type { Difficulty } from "@witness/shared";

export type RepoKind = "feature" | "bug" | "extend";

export type RepoQuestion = {
  prompt: string;
  options: string[];
  /** The index of the right option. */
  answer: number;
  why: string;
};

export type RepoRound = {
  id: string;
  /** The graded task behind the round. */
  taskId: string;
  title: string;
  /** The made-up company the repository belongs to. */
  company: string;
  kind: RepoKind;
  stack: string;
  difficulty: Difficulty;
  minutes: number;
  summary: string;
  /** The skills the round tests, for its card. */
  skills: string[];
  /** A short map of the repository: each file and what it holds. */
  tour: { path: string; about: string }[];
  /** For Witty's Plan mode: the steps a good engineer would take, in words, never code. */
  plan: string[];
  /** After submitting: do you understand the change? */
  questions: RepoQuestion[];
};

/** What a card in the list of rounds shows. */
export type RepoCard = Pick<
  RepoRound,
  | "id"
  | "taskId"
  | "title"
  | "company"
  | "kind"
  | "stack"
  | "difficulty"
  | "minutes"
  | "summary"
  | "skills"
>;
