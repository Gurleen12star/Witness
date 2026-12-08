import type { Files } from "@witness/shared";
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
 * The page the runner shows, from the student's files: the runtime first, style.css and script.js
 * put where the page links them, and every script instrumented so the run can be replayed.
 * Without an index.html (JavaScript-only tasks), a blank page runs script.js.
 */
export function composePage(files: Files, functions: readonly string[] = []): Composed {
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

  const prelude = `<script>${safeInScript(preludeScript)}</script>`;
  const html = files["index.html"];

  if (html === undefined) {
    const code = files["script.js"] ?? "";
    const style = files["style.css"] ? `<style>${safeInStyle(files["style.css"])}</style>` : "";
    return {
      html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">${prelude}${style}</head><body>${script(code, "script.js", 0)}</body></html>`,
      problems,
    };
  }

  let usedScript = false;
  // Inline scripts (not ones with a src) are instrumented in place, their lines counted from the file.
  let page = html.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
    (match, attributes: string, code: string, index: number) => {
      const src = /\bsrc\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1];
      if (src) {
        if (/^(\.\/)?script\.js$/i.test(src) && files["script.js"] !== undefined) {
          usedScript = true;
          return script(files["script.js"], "script.js", 0);
        }
        return `<script>console.warn(${JSON.stringify(`The page asks for ${src}, which isn't one of your files.`)});</script>`;
      }
      if (/\btype\s*=\s*["']?module/i.test(attributes)) {
        return `<script>console.warn("Modules aren't supported in the preview yet; use a plain <script>.");</script>`;
      }
      const startLine = lineAt(html, index + match.indexOf(">") + 1);
      return script(code, "index.html", startLine - 1);
    },
  );

  page = page.replace(/<link\b[^>]*\bhref\s*=\s*["']?(?:\.\/)?style\.css["']?[^>]*>/gi, () =>
    files["style.css"] !== undefined ? `<style>${safeInStyle(files["style.css"])}</style>` : "",
  );

  // A script.js the page never links still runs at the end, so JavaScript lessons with a page work.
  if (!usedScript && files["script.js"]?.trim()) {
    const tail = script(files["script.js"], "script.js", 0);
    page = /<\/body>/i.test(page) ? page.replace(/<\/body>/i, `${tail}</body>`) : `${page}${tail}`;
  }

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
