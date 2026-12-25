import type { RunLanguage } from "../curriculum.js";

/**
 * Languages that need no compiler and no database: a spreadsheet's formulas, DAX measures and a
 * Linux terminal. Apart from the engines (see judge.ts), so that naming one doesn't load them all.
 */
export const ENGINE_LANGUAGES = ["excel", "dax", "shell"] as const;
export type EngineLanguage = (typeof ENGINE_LANGUAGES)[number];
export const isEngineLanguage = (language: RunLanguage): language is EngineLanguage =>
  (ENGINE_LANGUAGES as readonly string[]).includes(language);

export const ENGINE_FILE: Record<EngineLanguage, string> = {
  excel: "formulas.xl",
  dax: "measures.dax",
  shell: "script.sh",
};

/** Beside a lesson's cell or lab: the sheet or the files it starts from. No test reads it. */
export const ENGINE_GIVEN = "given.txt";
