/**
 * Quick fixes: a short program with one line to write, to repair or to choose, or whose output is
 * to be foretold. They're made from the programs that lessons play, by `pnpm gen:fixes`, which
 * runs every wrong version too: a wrong option is one that really gives another result.
 */
export const FIX_KINDS = ["write", "repair", "choose", "predict"] as const;
export type FixKind = (typeof FIX_KINDS)[number];
export type FixLanguage = "python" | "cpp" | "java" | "c" | "javascript";

export type FixVersion = {
  language: FixLanguage;
  /** The whole program, right as it is. */
  code: string;
  /** The line it's about, counted from 0. Not used when the output is to be foretold. */
  line: number;
  /** What the program prints when it's right. */
  out: string;
  /** `repair`: the wrong line, and what the program then prints (or that it stops). */
  wrong?: { text: string; out: string };
  /** `choose` and `predict`: the options, and what each of them leads to. */
  options?: { text: string; out: string }[];
  answer?: number;
};
export type Fix = {
  id: string;
  kind: FixKind;
  title: string;
  /** The lesson that plays the whole program, if there is one. */
  lesson?: string;
  versions: FixVersion[];
};

export const FIX_NAMES: Record<FixKind, { name: string; ask: string }> = {
  write: { name: "Write the Line", ask: "One line is missing. Write it." },
  repair: { name: "Repair the Line", ask: "One line is wrong. Find it and repair it." },
  choose: { name: "Choose the Line", ask: "Which line belongs in the gap?" },
  predict: { name: "What Does It Print?", ask: "Read the program. What does it print?" },
};
