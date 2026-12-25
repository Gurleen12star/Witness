import type { WrittenPoint } from "@witness/shared";

export type LabLanguage = "c" | "cpp" | "java" | "python" | "javascript" | "sql";
/** A classic lab experiment, with everything a practical file asks for. */
export type Experiment = {
  id: string;
  title: string;
  subject: string;
  language: LabLanguage;
  /** What a lab sheet calls it. A `*` stands for the rest of a word. */
  keys: string[];
  aim: string;
  theory: string;
  steps: string[];
  cost: string;
  code: string;
  /** What's typed, and what the program then prints. */
  tries: { input: string; output: string }[];
  learn: string[];
  viva: { question: string; points: WrittenPoint[]; model: string }[];
};
