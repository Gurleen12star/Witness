/** Pure helpers for the prerender step, kept separate so they can be unit tested. */

export function injectIntoTemplate(template, { appHtml, headTags }) {
  if (!template.includes("<!--app-html-->") || !template.includes("<!--head-tags-->")) {
    throw new Error("index.html is missing the <!--app-html--> or <!--head-tags--> placeholder");
  }
  return template.replace("<!--head-tags-->", headTags).replace("<!--app-html-->", appHtml);
}

export function buildRobots(siteUrl) {
  const lines = ["User-agent: *", "Allow: /"];
  if (siteUrl) lines.push("", `Sitemap: ${siteUrl}/sitemap.xml`);
  return `${lines.join("\n")}\n`;
}

export function buildSitemap(siteUrl, lastModified) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${lastModified}</lastmod>
  </url>
</urlset>
`;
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
