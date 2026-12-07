/**
 * Prerenders every page into dist and writes robots.txt and sitemap.xml.
 * Set SITE_URL (for example https://witness.example) to emit canonical URLs and a sitemap.
 */
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  assertInOrder,
  buildFontPreloads,
  buildRobots,
  buildSitemap,
  injectIntoTemplate,
} from "./prerender-lib.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const distDir = `${root}dist`;
const ssrDir = `${root}dist-ssr`;

/** Each page and the HTML file Vite built for it. */
const PAGES = [
  { id: "home", file: "index.html" },
  { id: "auth", file: "auth/index.html" },
];

const server = await import(pathToFileURL(`${ssrDir}/entry-server.js`).href);
const siteUrl = server.normalizeSiteUrl(process.env.SITE_URL);
const fontPreloads = buildFontPreloads(await readdir(`${distDir}/assets`));

for (const page of PAGES) {
  const path = `${distDir}/${page.file}`;
  const template = await readFile(path, "utf8");
  const html = injectIntoTemplate(template, {
    appHtml: await server.render(page.id),
    headTags: [server.buildHeadTags({ siteUrl, page: page.id }), fontPreloads]
      .filter(Boolean)
      .join("\n    "),
  });
  assertInOrder(html, `dist/${page.file}`);
  await writeFile(path, html);
  console.log(`Prerendered dist/${page.file}`);
}

await writeFile(`${distDir}/robots.txt`, buildRobots(siteUrl));
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(`${distDir}/sitemap.xml`, buildSitemap(siteUrl, today));
} else {
  console.warn("SITE_URL is not set: skipping sitemap.xml and canonical URLs.");
}

await rm(ssrDir, { recursive: true, force: true });
