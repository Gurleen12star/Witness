import type { Files, RunLanguage } from "@witness/shared";
import type { SimLanguage } from "./trace";

/** Whether a task's code can be played by the simulation rather than the page replay. */
export function simLanguageOf(language: RunLanguage, files: Files): SimLanguage | null {
  if (language === "python" || language === "java" || language === "cpp") return language;
  if (
    language === "javascript" &&
    files["index.html"] === undefined &&
    files["script.js"] !== undefined
  )
    return "javascript";
  return null;
}
