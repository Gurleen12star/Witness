/**
 * Prerenders every page into dist and writes robots.txt, sitemap.xml and the hosts' header files.
 * Set SITE_URL (for example https://witness.example) to emit canonical URLs and a sitemap.
 */
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";
import {
  buildAzureConfig,
  buildCsp,
  buildHeadersFile,
  inlineScriptHashes,
  securityHeaders,
} from "./headers-lib.mjs";
import {
  assertInOrder,
  buildFontPreloads,
  buildRobots,
  buildSitemap,
  injectIntoTemplate,
  relativeToPage,
} from "./prerender-lib.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const distDir = `${root}dist`;
const ssrDir = `${root}dist-ssr`;

/** Each page and the HTML file Vite built for it. */
const PAGES = [
  { id: "home", file: "index.html" },
  { id: "auth", file: "auth/index.html" },
  { id: "continue", file: "auth/continue/index.html" },
  { id: "legal", file: "legal/index.html" },
  { id: "start", file: "start/index.html" },
  { id: "learn", file: "learn/index.html" },
  { id: "dashboard", file: "dashboard/index.html" },
  { id: "ai", file: "ai/index.html" },
];

const server = await import(pathToFileURL(`${ssrDir}/entry-server.js`).href);
const siteUrl = server.normalizeSiteUrl(process.env.SITE_URL);
const fontPreloads = buildFontPreloads(await readdir(`${distDir}/assets`));
// A preview served from a sub-path builds with VITE_BASE=./ (see vite.config.ts).
const relativeBase = process.env.VITE_BASE === "./";

const scriptHashes = new Set();

for (const page of PAGES) {
  const path = `${distDir}/${page.file}`;
  const template = await readFile(path, "utf8");
  const injected = injectIntoTemplate(template, {
    appHtml: await server.render(page.id),
    headTags: [server.buildHeadTags({ siteUrl, page: page.id }), fontPreloads]
      .filter(Boolean)
      .join("\n    "),
  });
  const html = relativeBase ? relativeToPage(injected, page.file) : injected;
  assertInOrder(html, `dist/${page.file}`);
  for (const hash of inlineScriptHashes(html)) scriptHashes.add(hash);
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

// The policy allows exactly the inline scripts the built pages contain, and requests only to
// this site and the endpoints this build was configured with.
const env = loadEnv("production", root, "VITE_");
const csp = buildCsp({
  scriptHashes: [...scriptHashes].sort(),
  endpoints: [
    env.VITE_AUTH_ENDPOINT,
    env.VITE_EARLY_ACCESS_ENDPOINT,
    env.VITE_ERRORS_ENDPOINT,
    env.VITE_VITALS_ENDPOINT,
    // Witty's voice: the browser connects to Azure OpenAI's realtime endpoint with a client
    // secret from the API.
    env.VITE_REALTIME_ORIGIN,
  ],
});
const headers = securityHeaders(csp);
await writeFile(`${distDir}/_headers`, buildHeadersFile(headers));
await writeFile(`${distDir}/staticwebapp.config.json`, buildAzureConfig(headers));

await rm(ssrDir, { recursive: true, force: true });
