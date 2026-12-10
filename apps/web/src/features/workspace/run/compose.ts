import {
  SCENARIO_RUNTIME,
  type ApiMock,
  isDataScript,
  judgeFiles,
  resolvePath,
  type Check,
  type CheckResult,
  type FilePath,
  type Files,
} from "@witness/shared";
import { exposeFunctions, instrument } from "./instrument";
import { preludeScript } from "./prelude";

/** A problem found before running: a syntax error, at its file and line. */
export type ComposeProblem = { file: string; line: number; message: string };

export type Composed = { html: string; problems: ComposeProblem[] };

const lineAt = (text: string, index: number) => text.slice(0, index).split("\n").length;

/** `</script` inside code would end the tag early; this spelling means the same to JavaScript. */
const safeInScript = (code: string) => code.replace(/<\/(script)/gi, "<\\/$1");
const safeInStyle = (code: string) => code.replace(/<\/(style)/gi, "<\\/$1");

/**
 * The page the runner shows, from the student's files: the runtime first, the stylesheets and
 * scripts put where the page links them (found from the page's own folder, so a project's
 * `pages/about.html` can link `../css/site.css`), and every script instrumented so the run can be
 * replayed. Without an index.html (JavaScript-only tasks), a blank page runs script.js.
 */
export function composePage(
  files: Files,
  functions: readonly string[] = [],
  entry: FilePath = "index.html",
  /**
   * The page is used by scenarios (clicks, typing, what it shows). Its scripts all run once the
   * page is built, wherever they are linked (the same on the server), after the runtime that
   * answers `fetch` from the task's pretend server, `api`. With `hold`, the answers wait for the
   * scenario to let them through, so "Loading..." can be checked; without, they come after a moment.
   */
  scenario?: { api?: ApiMock; hold: boolean },
  /** Code that runs before the student's, such as the in-memory MongoDB for its tasks. */
  before?: string,
): Composed {
  const problems: ComposeProblem[] = [];
  const expose = exposeFunctions(functions);

  const script = (code: string, file: string, offset: number) => {
    const result = instrument(code, file, offset);
    if (!result.ok) {
      problems.push({ file, line: result.line, message: result.message });
      return `<script>console.error(${JSON.stringify(`${file}, line ${result.line}: ${result.message}`)});</script>`;
    }
    return `<script>${safeInScript(result.code)}${expose}</script>`;
  };

  const prelude = `<script>${safeInScript(preludeScript)}</script>${
    before ? `<script>${safeInScript(before)}</script>` : ""
  }`;
  const html = files[entry];

  if (html === undefined) {
    const code = files["script.js"] ?? "";
    const style = files["style.css"] ? `<style>${safeInStyle(files["style.css"])}</style>` : "";
    return {
      html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">${prelude}${style}</head><body>${script(code, "script.js", 0)}</body></html>`,
      problems,
    };
  }

  let usedScript = false;
  const deferred: string[] = [];
  const place = (tag: string) => {
    if (!scenario) return tag;
    deferred.push(tag);
    return "";
  };
  // Inline scripts (not ones with a src) are instrumented in place, their lines counted from the file.
  let page = html.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
    (match, attributes: string, code: string, index: number) => {
      // Data in a script tag (JSON-LD, say) is not code: it stays where it is.
      if (isDataScript(attributes)) return match;
      const src = /\bsrc\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1];
      if (src) {
        const path = resolvePath(entry, src);
        const code = path?.endsWith(".js") ? files[path] : undefined;
        if (path && code !== undefined) {
          if (path === "script.js") usedScript = true;
          return place(script(code, path, 0));
        }
        return `<script>console.warn(${JSON.stringify(`The page asks for ${src}, which isn't one of your files.`)});</script>`;
      }
      if (/\btype\s*=\s*["']?module/i.test(attributes)) {
        return `<script>console.warn("Modules aren't supported in the preview yet; use a plain <script>.");</script>`;
      }
      const startLine = lineAt(html, index + match.indexOf(">") + 1);
      return place(script(code, entry, startLine - 1));
    },
  );

  // Stylesheets among the files are put in place; a page can't load anything else.
  page = page.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel\s*=\s*["']?stylesheet/i.test(tag)) return tag;
    const href = /\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1] ?? "";
    const path = resolvePath(entry, href);
    const css = path?.endsWith(".css") ? files[path] : undefined;
    return css !== undefined ? `<style>${safeInStyle(css)}</style>` : "";
  });

  // A script.js the page never links still runs at the end, so JavaScript lessons with a page work.
  if (!usedScript && files["script.js"]?.trim())
    deferred.push(script(files["script.js"], "script.js", 0));
  if (scenario) {
    const setup = `globalThis.__pageMode = true; globalThis.__holdFetch = ${scenario.hold}; globalThis.__pageFixtures = ${JSON.stringify(scenario.api ?? {})};`;
    deferred.unshift(`<script>${safeInScript(setup + SCENARIO_RUNTIME)}</script>`);
  }
  const tail = deferred.join("");
  if (tail)
    page = /<\/body>/i.test(page)
      ? page.replace(/<\/body>/i, () => `${tail}</body>`)
      : `${page}${tail}`;

  // The runtime goes first: after <head> if there is one, else after <html>, else at the very top.
  if (/<head\b[^>]*>/i.test(page))
    page = page.replace(/<head\b[^>]*>/i, (tag) => `${tag}${prelude}`);
  else if (/<html\b[^>]*>/i.test(page))
    page = page.replace(/<html\b[^>]*>/i, (tag) => `${tag}${prelude}`);
  else if (/^\s*<!doctype[^>]*>/i.test(page))
    page = page.replace(/^\s*<!doctype[^>]*>/i, (tag) => `${tag}${prelude}`);
  else page = `${prelude}${page}`;

  return { html: page, problems };
}

/**
 * Page and file checks read the pages as written, with scripts off, the same way the server
 * does. Here, with the composer, so the checking code loads with the first run.
 */
export function judgeStatic(check: Check, files: Files): CheckResult {
  return judgeFiles(check, files, (path) =>
    new DOMParser().parseFromString(files[path] ?? "", "text/html"),
  );
}
