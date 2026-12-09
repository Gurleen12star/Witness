import type { Files, RunLanguage } from "../curriculum.js";
import { bundleModules, usesModules, type Bundle } from "./modules.js";

/** The part of Sucrase (the compiler the browser and the server both use) that's needed here. */
export type Compile = (
  code: string,
  options: {
    transforms: ("imports" | "jsx")[];
    jsxRuntime: "automatic";
    production: boolean;
    filePath: string;
  },
) => { code: string };

/**
 * The student's files as one script of modules: `import` and `export` become `require`, and for
 * React, JSX becomes calls. A file that won't compile says which one and why, as a `problems`
 * entry, and its place in the script is left empty so everything else can still run.
 */
export function bundleStack(
  files: Files,
  language: RunLanguage,
  compile: Compile,
): { bundle: Bundle; problems: { file: string; message: string }[] } {
  const problems: { file: string; message: string }[] = [];
  const react = language === "react";
  if (!react && !usesModules(files)) return { bundle: bundleModules(files), problems };
  const bundle = bundleModules(files, (code, file) => {
    try {
      return compile(code, {
        transforms: react ? ["imports", "jsx"] : ["imports"],
        jsxRuntime: "automatic",
        production: true,
        filePath: file,
      }).code;
    } catch (failure) {
      const text = failure instanceof Error ? failure.message : "Could not read the file";
      problems.push({ file, message: text.replace(/^.*?: /, "") });
      return "throw new Error(" + JSON.stringify(`${file}: ${text.replace(/^.*?: /, "")}`) + ");";
    }
  });
  return { bundle, problems };
}
