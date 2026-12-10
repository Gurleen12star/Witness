import {
  EXPRESS_RUNTIME,
  exposeExports,
  NODE_RUNTIME,
  NEXT_ENTRY,
  hasNextPage,
  nextRuntimeSource,
  REACT_ENTRY,
  SCENARIO_RUNTIME,
  bundleStack,
  reactRuntimeSource,
  vueRuntimeSource,
  VUE_ENTRY,
  type Files,
  type FrameworkLanguage,
} from "@witness/shared";
import type { Composed, ComposeProblem } from "./compose";
import { preludeScript } from "./prelude";

/** The file an Express task starts from. */
export const NODE_ENTRY = "server.js";

const safeInScript = (code: string) => code.replace(/<\/(script)/gi, "<\\/$1");
const safeInStyle = (code: string) => code.replace(/<\/(style)/gi, "<\\/$1");

/** React and ReactDOM 18, as text to put in the page: loaded only when a React task runs. */
async function vueLibrary(): Promise<string> {
  return (await import("@vue-dist/vue.global.prod.js?raw")).default;
}

async function reactLibraries(): Promise<string> {
  const [react, dom] = await Promise.all([
    import("@react18/react.production.min.js?raw"),
    import("@react-dom18/react-dom.production.min.js?raw"),
  ]);
  return `${react.default}\n${dom.default}`;
}

/**
 * The page the runner shows for a Node or a React task. It's the same recipe the server's grader
 * follows: the student's files become modules, the task's runtime goes with them, and the app
 * starts from its entry file. Express tasks have no page of their own (the Request tab sends
 * requests to the app); React tasks show their app.
 */
export async function composeStack(
  files: Files,
  language: "node" | "javascript" | FrameworkLanguage,
): Promise<Composed> {
  const next = language === "nextjs";
  const react = language === "react" || next;
  const vue = language === "vue";
  if (language === "angular") {
    const message = "The runner for this course is not ready yet.";
    return {
      html: `<!DOCTYPE html><html lang="en"><body><script>console.error(${JSON.stringify(message)});</script></body></html>`,
      problems: [{ file: "app.component.ts", line: 1, message }],
    };
  }
  const entry = next
    ? NEXT_ENTRY
    : react
      ? REACT_ENTRY
      : vue
        ? VUE_ENTRY
        : language === "node"
          ? NODE_ENTRY
          : "script.js";
  const problems: ComposeProblem[] = [];
  const head = `<meta charset="utf-8"><script>${safeInScript(preludeScript)}</script>`;
  const page = (body: string, style = "") =>
    `<!DOCTYPE html><html lang="en"><head>${head}${style}</head><body>${body}</body></html>`;

  if (next ? !hasNextPage(files) : files[entry] === undefined) {
    const message = `There is no ${entry}. Make a file with that name: it is where ${react || vue ? "the app" : language === "node" ? "the server" : "your code"} starts.`;
    problems.push({ file: entry, line: 1, message });
    return {
      html: page(`<script>console.error(${JSON.stringify(message)});</script>`),
      problems,
    };
  }

  // Sucrase turns `import` and JSX into plain JavaScript; it loads with the first such run.
  const { transform } = await import("./sucrase");
  const built = bundleStack(files, language, transform);
  for (const problem of built.problems)
    problems.push({ file: problem.file, line: 1, message: problem.message });

  if (react) {
    const style = Object.keys(files)
      .filter((path) => path.endsWith(".css"))
      .map((path) => `<style>${safeInStyle(files[path] ?? "")}</style>`)
      .join("");
    const libraries = await reactLibraries();
    const code = `${built.bundle.script}${SCENARIO_RUNTIME}${next ? nextRuntimeSource() : reactRuntimeSource()}`;
    return {
      html: page(
        `<div id="root"></div><script>${safeInScript(libraries)}</script><script>${safeInScript(code)}</script>`,
        style,
      ),
      problems,
    };
  }
  if (vue) {
    const style = Object.keys(files)
      .filter((path) => path.endsWith(".css"))
      .map((path) => `<style>${safeInStyle(files[path] ?? "")}</style>`)
      .join("");
    const code = `${built.bundle.script}${SCENARIO_RUNTIME}${vueRuntimeSource()}`;
    return {
      html: page(
        `<div id="app"></div><script>${safeInScript(await vueLibrary())}</script><script>${safeInScript(code)}</script>`,
        style,
      ),
      problems,
    };
  }
  if (language === "javascript") {
    // Plain JavaScript written as modules: the entry runs, and what it exports is global.
    const code = `${built.bundle.script}${exposeExports(entry)}`;
    return { html: page(`<script>${safeInScript(code)}</script>`), problems };
  }
  const code = `${built.bundle.script}${NODE_RUNTIME}${EXPRESS_RUNTIME}__run(${JSON.stringify(entry)});\n`;
  return { html: page(`<script>${safeInScript(code)}</script>`), problems };
}
