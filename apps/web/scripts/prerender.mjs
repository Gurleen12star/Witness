/**
 * Prerenders every page into dist and writes robots.txt, sitemap.xml and the hosts' header files.
 * Set SITE_URL (for example https://witness.example) to emit canonical URLs and a sitemap.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";
import {
  buildAzureConfig,
  buildCsp,
  buildHeadersFile,
  inlineScriptHashes,
  securityHeaders,
} from "./headers-lib.mjs";
import { offlineList } from "./offline-lib.mjs";
import {
  assertInOrder,
  atDepth,
  buildFontPreloads,
  buildRobots,
  buildSitemap,
  injectIntoTemplate,
  relativeToPage,
  staticTemplate,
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
  { id: "campus", file: "campus/index.html" },
  { id: "learn", file: "learn/index.html" },
  { id: "dashboard", file: "dashboard/index.html" },
  { id: "ai", file: "ai/index.html" },
  { id: "data", file: "data/index.html" },
  { id: "fundamentals", file: "fundamentals/index.html" },
  { id: "dsa", file: "dsa/index.html" },
  { id: "hft", file: "hft/index.html" },
];

const server = await import(pathToFileURL(`${ssrDir}/entry-server.js`).href);
const siteUrl = server.normalizeSiteUrl(process.env.SITE_URL);
const fontPreloads = buildFontPreloads(await readdir(`${distDir}/assets`));
// A preview served from a sub-path builds with VITE_BASE=./ (see vite.config.ts).
const relativeBase = process.env.VITE_BASE === "./";

const scriptHashes = new Set();
// Read before the pages below fill it in: the pages about tracks and courses share its styles.
const plain = staticTemplate(await readFile(`${distDir}/legal/index.html`, "utf8"));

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

// The public pages about each track and each course. A preview has room for the tracks only.
const catalog = await server.renderCatalog({
  siteUrl,
  ...(relativeBase ? { only: "tracks" } : {}),
});
for (const page of catalog) {
  const file = `${page.path.slice(1)}index.html`;
  const injected = injectIntoTemplate(plain, {
    appHtml: page.html,
    headTags: [page.head, fontPreloads].filter(Boolean).join("\n    "),
  });
  const html = relativeBase
    ? atDepth(relativeToPage(injected, file), file.split("/").length - 1)
    : injected;
  assertInOrder(html, `dist/${file}`);
  for (const hash of inlineScriptHashes(html)) scriptHashes.add(hash);
  await mkdir(`${distDir}/${page.path.slice(1)}`, { recursive: true });
  await writeFile(`${distDir}/${file}`, html);
}
console.log(`Prerendered ${catalog.length} pages about tracks and courses`);

await writeFile(`${distDir}/robots.txt`, buildRobots(siteUrl));
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(
    `${distDir}/sitemap.xml`,
    buildSitemap(siteUrl, today, [...server.indexedPaths(), ...catalog.map((page) => page.path)]),
  );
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

// What a saved course needs besides its lessons (see public/sw.js). A preview has no service worker.
if (!relativeBase) {
  const manifest = JSON.parse(await readFile(`${distDir}/.vite/manifest.json`, "utf8"));
  await writeFile(`${distDir}/offline.json`, JSON.stringify(offlineList(manifest)));
}

await rm(ssrDir, { recursive: true, force: true });
