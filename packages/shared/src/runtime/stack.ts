import type { Files, RunLanguage } from "../curriculum.js";
import { bundleModules, usesModules, type Bundle } from "./modules.js";
import { angularPre } from "./angular-pre.js";
import { compileVue } from "./vue.js";

/** The part of Sucrase (the compiler the browser and the server both use) that's needed here. */
export type Compile = (
  code: string,
  options: {
    transforms: ("imports" | "jsx" | "typescript")[];
    jsxRuntime: "automatic";
    production: boolean;
    filePath: string;
  },
) => { code: string };

/** The languages whose files are always compiled, even when they look like plain scripts. */
const COMPILED: RunLanguage[] = ["react", "vue", "nextjs", "angular"];

/**
 * The student's files as one script of modules: `import` and `export` become `require`, and for
 * React, JSX becomes calls (a Vue `.vue` file becomes a module first, and TypeScript is stripped
 * of its types). A file that won't compile says which one and why, as a `problems` entry, and its
 * place in the script is left empty so everything else can still run.
 */
export function bundleStack(
  files: Files,
  language: RunLanguage,
  compile: Compile,
): { bundle: Bundle; problems: { file: string; message: string }[] } {
  const problems: { file: string; message: string }[] = [];
  if (!COMPILED.includes(language) && !usesModules(files))
    return { bundle: bundleModules(files), problems };
  const jsx = language === "react" || language === "nextjs";
  const bundle = bundleModules(files, (code, file) => {
    try {
      const source = file.endsWith(".vue")
        ? compileVue(code)
        : language === "angular" && file.endsWith(".ts")
          ? angularPre(code, file, files)
          : code;
      const transforms: ("imports" | "jsx" | "typescript")[] = ["imports"];
      if (jsx && /\.(?:jsx|tsx|js)$/.test(file)) transforms.unshift("jsx");
      if (/\.tsx?$/.test(file) || language === "angular") transforms.unshift("typescript");
      return compile(source, {
        transforms,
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
