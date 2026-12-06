/**
 * Prerenders the landing page into dist/index.html and writes robots.txt and sitemap.xml.
 * Set SITE_URL (for example https://witness.example) to emit canonical URLs and a sitemap.
 */
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  buildFontPreloads,
  buildRobots,
  buildSitemap,
  injectIntoTemplate,
} from "./prerender-lib.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const distDir = `${root}dist`;
const ssrDir = `${root}dist-ssr`;

const server = await import(pathToFileURL(`${ssrDir}/entry-server.js`).href);
const siteUrl = server.normalizeSiteUrl(process.env.SITE_URL);

const template = await readFile(`${distDir}/index.html`, "utf8");
const html = injectIntoTemplate(template, {
  appHtml: await server.render(),
  headTags: [
    server.buildHeadTags({ siteUrl }),
    buildFontPreloads(await readdir(`${distDir}/assets`)),
  ]
    .filter(Boolean)
    .join("\n    "),
});
await writeFile(`${distDir}/index.html`, html);

await writeFile(`${distDir}/robots.txt`, buildRobots(siteUrl));
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(`${distDir}/sitemap.xml`, buildSitemap(siteUrl, today));
} else {
  console.warn("SITE_URL is not set: skipping sitemap.xml and canonical URLs.");
}

await rm(ssrDir, { recursive: true, force: true });
console.log("Prerendered dist/index.html");
