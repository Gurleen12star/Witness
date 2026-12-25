/** Pure helpers for the prerender step, kept separate so they can be unit tested. */

export function injectIntoTemplate(template, { appHtml, headTags }) {
  if (!template.includes("<!--app-html-->") || !template.includes("<!--head-tags-->")) {
    throw new Error("index.html is missing the <!--app-html--> or <!--head-tags--> placeholder");
  }
  // Function replacers, so "$&" or "$'" in the page's text is never read as a replacement pattern.
  return template
    .replace("<!--head-tags-->", () => headTags)
    .replace("<!--app-html-->", () => appHtml);
}

/**
 * Fails the build if React wrote part of a page out of order: hidden at the end and moved into
 * place by an inline script. Such parts stay hidden without JavaScript and break under a strict
 * Content-Security-Policy.
 */
export function assertInOrder(html, file) {
  if (/<div hidden id="S:\d+"|\$RC\(/.test(html)) {
    throw new Error(
      `${file}: part of the page was prerendered out of order and needs a script to show it. ` +
        "A lazily loaded section probably wasn't ready; see render() in src/entry-server.tsx.",
    );
  }
}

export function buildRobots(siteUrl) {
  const lines = ["User-agent: *", "Allow: /"];
  if (siteUrl) lines.push("", `Sitemap: ${siteUrl}/sitemap.xml`);
  return `${lines.join("\n")}\n`;
}

export function buildSitemap(siteUrl, lastModified, paths = ["/"]) {
  const urls = paths.map(
    (path) =>
      `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <lastmod>${lastModified}</lastmod>\n  </url>\n`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}</urlset>
`;
}

/**
 * A built page's HTML for pages that need no script: its styles, its inline theme script and the
 * two placeholders, without the modules that would start the app.
 */
export function staticTemplate(template) {
  return template
    .replace(/\s*<script type="module"[^>]*><\/script>/g, "")
    .replace(/\s*<link rel="modulepreload"[^>]*>/g, "");
}

/** Points `./assets/…` and `../assets/…` of a page's styles at the right place from `depth` folders down. */
export function atDepth(html, depth) {
  return html.replace(/((?:href|src)=")(?:\.\.?\/)+(assets\/)/g, `$1${"../".repeat(depth)}$2`);
}

/** Fonts the first screen needs, preloaded so the headline never reflows when they arrive. */
const CRITICAL_FONTS = [/^ibm-plex-sans-latin-wght-normal-[\w-]+\.woff2$/];

export function buildFontPreloads(assetNames) {
  return assetNames
    .filter((name) => CRITICAL_FONTS.some((pattern) => pattern.test(name)))
    .map(
      (name) =>
        `<link rel="preload" href="/assets/${name}" as="font" type="font/woff2" crossorigin />`,
    )
    .join("\n    ");
}

/** Files at the site's root that pages link to from their <head>. */
const ROOT_LINKS =
  /(\s(?:href|src)=")\/(assets\/|favicon\.svg|apple-touch-icon\.png|site\.webmanifest)/g;

/**
 * For a build served from a sub-path (VITE_BASE=./): points the root links that the prerender
 * adds (icons, manifest, font preloads) at the right place from this page's folder, as Vite
 * already does for scripts and styles. `file` is the page's path in dist, e.g. "auth/index.html".
 */
export function relativeToPage(html, file) {
  const depth = file.split("/").length - 1;
  const prefix = depth === 0 ? "./" : "../".repeat(depth);
  return html.replace(ROOT_LINKS, (_, attribute, target) => `${attribute}${prefix}${target}`);
}
