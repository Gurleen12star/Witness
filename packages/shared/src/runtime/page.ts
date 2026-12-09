import { resolvePath, type FilePath, type Files } from "../curriculum.js";

/**
 * A page with scripts, taken apart for the grading engine: the page without its script tags, and
 * the scripts in the order the page lists them. Like the browser preview, every script runs
 * once the page is built, so a `<script>` in the head finds the elements the same as one at the
 * end of the body. A script.js the page never links runs last.
 */
export function splitPage(
  files: Files,
  entry: FilePath = "index.html",
): { html: string; scripts: { file: string; code: string }[]; problems: string[] } {
  const page = files[entry] ?? "";
  const scripts: { file: string; code: string }[] = [];
  const problems: string[] = [];
  let linkedScript = false;
  const html = page.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
    (_match, attributes: string, code: string) => {
      const src = /\bsrc\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1];
      if (!src) {
        scripts.push({ file: entry, code });
        return "";
      }
      const path = resolvePath(entry, src);
      const found = path?.endsWith(".js") ? files[path] : undefined;
      if (path && found !== undefined) {
        if (path === "script.js") linkedScript = true;
        scripts.push({ file: path, code: found });
      } else problems.push(`The page asks for ${src}, which isn't one of your files.`);
      return "";
    },
  );
  if (!linkedScript && files["script.js"]?.trim())
    scripts.push({ file: "script.js", code: files["script.js"] });
  return { html, scripts, problems };
}
