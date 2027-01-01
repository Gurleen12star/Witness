import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { themeBootScript } from "./src/lib/theme-boot.ts";

const require = createRequire(import.meta.url);
/** The browser builds of React 18 that React tasks run on, read as text (see run/stack.ts). */
const umd = (name: string) => join(dirname(require.resolve(`${name}/package.json`)), "umd");

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Adds the theme script to every page's <head>, from the one copy in src/lib/theme.ts. */
function themeBoot(): Plugin {
  return {
    name: "witness:theme-boot",
    transformIndexHtml: () => [{ tag: "script", children: themeBootScript, injectTo: "head" }],
  };
}

/**
 * The files that read text from a screenshot (Tesseract, in a worker), served from the site at
 * fixed paths under /ocr so nothing is fetched from another host. Loaded only when a student
 * adds a screenshot of their syllabus.
 */
const OCR_FILES: Record<string, () => string> = {
  "worker.min.js": () => require.resolve("tesseract.js/dist/worker.min.js"),
  "eng.traineddata.gz": () =>
    join(
      dirname(require.resolve("@tesseract.js-data/eng/package.json")),
      "4.0.0_best_int",
      "eng.traineddata.gz",
    ),
  ...Object.fromEntries(
    [
      "tesseract-core-lstm.wasm.js",
      "tesseract-core-simd-lstm.wasm.js",
      "tesseract-core-relaxedsimd-lstm.wasm.js",
    ].map((name) => [name, () => coreFile(name)]),
  ),
};

function coreFile(name: string): string {
  // tesseract.js-core sits beside tesseract.js in node_modules; find it through tesseract.js.
  const fromPkg = createRequire(require.resolve("tesseract.js/package.json"));
  return join(dirname(fromPkg.resolve("tesseract.js-core/package.json")), name);
}

function ocrAssets(): Plugin {
  const pathOf = (name: string) => {
    const find = OCR_FILES[name];
    if (!find) throw new Error(`Unknown OCR file: ${name}`);
    return find();
  };
  return {
    name: "witness:ocr-assets",
    // The server render (for prerendering) has no use for them.
    apply: (_config, env) => !env.isSsrBuild,
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = /\/ocr\/([\w.-]+)$/.exec(req.url?.split("?")[0] ?? "");
        const name = match?.[1];
        if (!name || !(name in OCR_FILES)) return next();
        res.setHeader(
          "Content-Type",
          name.endsWith(".js") ? "text/javascript" : "application/gzip",
        );
        res.end(readFileSync(pathOf(name)));
      });
    },
    generateBundle() {
      for (const name of Object.keys(OCR_FILES)) {
        this.emitFile({
          type: "asset",
          fileName: `ocr/${name}`,
          source: readFileSync(pathOf(name)),
        });
      }
    },
  };
}

/**
 * The preview's host takes 512 files at most, so there each course's lessons, tasks and questions
 * are one file, and smaller files of a kind are joined. A real deployment keeps them apart: a page then
 * downloads only what it shows.
 */
const COURSE_TEXT =
  /content\/dist\/desk\/(?:(?:notes|generated|bank|asked)\/text|fixes\/data)\/(?!load\.)(\w+)\.js$/;
const fewerFiles = [
  {
    name: (id: string) => `course-${COURSE_TEXT.exec(id)?.[1] ?? "text"}`,
    test: COURSE_TEXT,
    priority: 1,
  },
  { name: "problem-lists", test: /content\/dist\/foundry\/data\/cards-\w+\.js$/, priority: 1 },
  // DSA's are the large ones: they stay apart.
  { name: "problems", test: /content\/dist\/foundry\/data\/rows-(?!dsa_)[\w-]+\.js$/, priority: 1 },
  { name: "sim-agents", test: /content\/dist\/sim\/generated\/sim-agent-[\w-]+\.js$/, priority: 1 },
  { name: "studios", test: /features\/labs\/studio\/\w+Studio\.tsx$/, priority: 1 },
  { name: "sheets-of-a-hundred", test: /content\/dist\/desk\/series\/data\/(?!load)/, priority: 1 },
  {
    name: (id: string) =>
      /(?:html|css|javascript|js|git)\.js$/.test(id) ? "chapters-1" : "chapters-2",
    test: /content\/dist\/chapters\/(?:text|more)\/\w+\.js$/,
    priority: 1,
  },
  { name: "solved-chapters", test: /content\/dist\/chapters\/solved\/\w+\.js$/, priority: 1 },
  {
    name: "interview-room",
    test: /features\/(?:hiring\/studio|interview)\/[\w-]+\.tsx?$|workspace\/edge-cases/,
    includeDependenciesRecursively: false,
    priority: 1,
  },
  {
    name: "contests-tab",
    test: /features\/contests\/|content\/dist\/contests\.js$/,
    includeDependenciesRecursively: false,
    priority: 1,
  },
  {
    name: "desk-views",
    test: /features\/desk\/(?:\w+View|\w+Tab|Studio\w*|Sheet\w*|Drill\w*|Road\w*|Trend\w*|Parts\w*|Module\w*|Step\w*)\.tsx$/,
    includeDependenciesRecursively: false,
    priority: 1,
  },
  // Components that open by themselves, and that nothing else needs while it loads. The editor's
  // and the dashboards' stay apart: one file with both would start the other page as well.
  {
    name: "late-parts",
    test: /\/(?:BoardBlock|NetworkLab|Shortcuts|Advantages|SqlDesk|TheoryTab|EngineCell|PlacementOffer|PracticeDrawer|PyCell|ShellTerminal|SimStudio|Tour|CourseDrawer|PracticeRoom|SubmissionPage|TestRoom)\.tsx$/,
    includeDependenciesRecursively: false,
    priority: 2,
  },
  {
    name: "late-rooms",
    test: /\/(?:MatchView|PairRoom|PairShelf|RevisionView|VivaView|MarksView|LabManual|FixesView)\.tsx$/,
    includeDependenciesRecursively: false,
    priority: 2,
  },
  { name: "hindi", test: /content\/dist\/hindi\//, priority: 1 },
  // Small helpers that many pages share: one file is quicker than forty requests.
  { name: "site-parts", test: /\/web(?:fs)?\/src\/(?:lib|components|config)\//, priority: 1 },
  {
    name: "editor-languages",
    test: /monaco-editor.*basic-languages/,
    includeDependenciesRecursively: false,
    priority: 1,
  },
  {
    name: "desk-parts",
    test: /\/web(?:fs)?\/src\/features\/(?:desk|dashboard|hiring|profile|workspace)\/[\w-]+\.ts$/,
    // Only these small files: with what they import, it would be every course's list.
    includeDependenciesRecursively: false,
    maxModuleSize: 12_000,
    priority: 1,
  },
];

export default defineConfig({
  // Where the site is served from. "/" for a real domain. Previews that serve it from a sub-path
  // build with VITE_BASE=./ so every page, stylesheet and lazily loaded chunk is found relative to
  // the page, not the server's root.
  base: process.env.VITE_BASE || "/",
  // The packages hold no components of this app, and some of their code runs in workers, where the
  // dev server's refresh code would stop them.
  plugins: [
    react({ exclude: [/\/packages\//, /\/node_modules\//] }),
    tailwindcss(),
    themeBoot(),
    ocrAssets(),
  ],
  // Set once per build and baked into both the prerendered HTML and the browser bundle, so the
  // two always agree (a year read in the browser would mismatch the HTML after New Year).
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@react18": umd("react18"),
      "@react-dom18": umd("react-dom18"),
      "@vue-dist": fileURLToPath(new URL("./node_modules/vue/dist", import.meta.url)),
    },
  },
  // PostgreSQL (PGlite) loads its own files; bundling them ahead of time would break that.
  // The libraries of student apps are read as text; bundling them in dev would change what they are.
  optimizeDeps: { exclude: ["@electric-sql/pglite", "@react18", "@react-dom18"] },
  worker: { format: "es" },
  build: {
    // A small file is written into the CSS as a data: address, which our security policy refuses
    // for fonts. They stay files.
    assetsInlineLimit: (file) => (/\.woff2?$/i.test(file) ? false : undefined),
    // The manifest lets the bundle budget measure what each page loads before it is interactive.
    manifest: true,
    rolldownOptions: {
      // Each page is its own HTML entry, so the account page never loads the landing page's code.
      input: {
        index: page("./index.html"),
        auth: page("./auth/index.html"),
        continue: page("./auth/continue/index.html"),
        legal: page("./legal/index.html"),
        start: page("./start/index.html"),
        campus: page("./campus/index.html"),
        learn: page("./learn/index.html"),
        dashboard: page("./dashboard/index.html"),
        ai: page("./ai/index.html"),
        data: page("./data/index.html"),
        fundamentals: page("./fundamentals/index.html"),
        dsa: page("./dsa/index.html"),
        hft: page("./hft/index.html"),
      },
      output: {
        // The table of which file holds which AI course is a few lines used by many pages. Left to
        // itself the bundler files it with the text of every full stack course, and a quiz then
        // downloads them all.
        codeSplitting: {
          groups: [
            { name: "loader", test: /vite\/preload-helper|rolldown\/runtime/, priority: 2 },
            { name: "ai-text-map", test: /content\/dist\/desk\/(notes|generated)\/load\.js$/ },
            ...(process.env["VITE_TEXT_ASSETS"] ? fewerFiles : []),
          ],
        },
      },
    },
  },
});
