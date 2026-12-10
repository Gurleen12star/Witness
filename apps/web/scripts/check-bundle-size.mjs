/**
 * Fails the build when a page's JavaScript or CSS grows past its budget (gzipped), so
 * performance regressions are caught in review instead of by users on slow phones.
 */
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { evaluateBudgets, lazyChunks, pageAssets } from "./bundle-budget-lib.mjs";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const KB = 1024;

const manifest = JSON.parse(await readFile(`${dist}.vite/manifest.json`, "utf8"));
const home = pageAssets(manifest, "index.html");
const account = pageAssets(manifest, "auth/index.html");
const continuePage = pageAssets(manifest, "auth/continue/index.html");
const legal = pageAssets(manifest, "legal/index.html");
const start = pageAssets(manifest, "start/index.html");
const learn = pageAssets(manifest, "learn/index.html");
const dashboard = pageAssets(manifest, "dashboard/index.html");
const lazy = lazyChunks(manifest, [
  "index.html",
  "auth/index.html",
  "auth/continue/index.html",
  "legal/index.html",
  "start/index.html",
  "learn/index.html",
  "dashboard/index.html",
]);
// The background carries brand outlines from brand/line-art.pdf. It loads after the page is
// interactive, so it never delays the first screen, and it has a budget of its own.
const isLineArt = (file) => /\/renderer-[\w-]+\.js$/.test(file);
// Builds with no API carry the course content for the preview; builds with one never include it.
const isPreviewContent = (file) => /\/local-source-[\w-]+\.js$/.test(file);
// The preview's practice bank: every problem's statement, starter and visible tests. Like the
// course content it ships only in builds with no API, and only when a problem or the Practice tab
// opens; a build with an API fetches the list and one problem at a time.
const isPracticeBank = (file) => /\/practice-[\w-]+\.js$/.test(file);
// The code editor (Monaco, the editor inside VS Code) and the flowchart canvas load after the
// workspace is interactive, with a plain editor standing in until then, and are cached for good.
const isEditor = (file) => /\/monaco-setup-[\w-]+\.js$/.test(file);
const isFlowEditor = (file) => /\/FlowEditor-[\w-]+\.js$/.test(file);
// What a first Run loads: a JavaScript parser, to instrument code so every run can be replayed.
const isRunner = (file) => /\/compose-[\w-]+\.js$/.test(file);

// Loaded only when a student first runs a React task: the compiler that turns JSX into
// JavaScript (Sucrase), and React 18 itself, which the page the task runs in carries as text.
const isJsxCompiler = (file) => /\/sucrase-[\w-]+\.js$/.test(file);
const isReactRuntime = (file) => /\/react(-dom)?\.production\.min-[\w-]+\.js$/.test(file);
// Loaded only when a student first runs a SQL task: PostgreSQL (PGlite) runs in a worker. Its
// 9 MB of WebAssembly and 5 MB of data files are downloaded then too, and cached for good.
const isSqlWorker = (file) => /\/sql\.worker-[\w-]+\.js$/.test(file);

const BUDGETS = [
  { label: "Landing page JavaScript", files: home.js, maxBytes: 95 * KB },
  // One stylesheet serves every page (and is cached across them); the legal page's long-form text
  // styles and the sign-up form's fields took it past 12 KB, and the questionnaire's
  // transitions past 13 KB. The workspace (editor, flowcharts, output, coach, tests) shares it too,
  // which is cheaper than a second stylesheet that every signed-in page would load.
  { label: "Landing page CSS", files: home.css, maxBytes: 20 * KB },
  // React and React DOM alone are about 60 KB of this. The sign-up form's fields, role questions
  // and checks are about 7 KB, shared with the continue page (cached after the first).
  { label: "Account page JavaScript", files: account.js, maxBytes: 90 * KB },
  { label: "Account page CSS", files: account.css, maxBytes: 20 * KB },
  { label: "Continue page JavaScript", files: continuePage.js, maxBytes: 90 * KB },
  { label: "Legal page JavaScript", files: legal.js, maxBytes: 80 * KB },
  // The questionnaire carries its questions, the plan rules, the interactive cards and the
  // desk scene that fills in as the student answers.
  { label: "Start page JavaScript", files: start.js, maxBytes: 105 * KB },
  // The workspace: its layout, course map, lesson blocks and figures, and the coach's panel.
  // React and React DOM are about 60 KB of it. The workspace runs five kinds of task now (web
  // page, script, Express server, React app, SQL), so it also carries their run glue and the SQL
  // and JSX highlighters; the engines themselves (Sucrase, React 18, PostgreSQL) load on demand.
  // The editor-style layout (activity bar, resizable panels, status bar) and the practice bar
  // added about 2 KB after the drawers, the tour, the shortcuts and Witty's pop-ups moved out.
  { label: "Workspace JavaScript", files: learn.js, maxBytes: 134 * KB },
  // The dashboard: its frame and first tab. The other tabs load as their own small chunks.
  { label: "Dashboard JavaScript", files: dashboard.js, maxBytes: 110 * KB },
  { label: "Dashboard CSS", files: dashboard.css, maxBytes: 20 * KB },
  { label: "Code editor", files: lazy.filter(isEditor), maxBytes: 920 * KB },
  { label: "Flowchart canvas", files: lazy.filter(isFlowEditor), maxBytes: 90 * KB },
  { label: "Code runner", files: lazy.filter(isRunner), maxBytes: 50 * KB },
  { label: "JSX compiler", files: lazy.filter(isJsxCompiler), maxBytes: 60 * KB },
  { label: "React task runtime", files: lazy.filter(isReactRuntime), maxBytes: 55 * KB },
  { label: "SQL engine worker", files: lazy.filter(isSqlWorker), maxBytes: 110 * KB },
  { label: "Line art", files: lazy.filter(isLineArt), maxBytes: 40 * KB },
  // The preview carries the lesson text, tasks and checks of every course that is written: HTML,
  // CSS, JavaScript and Git in full (about 190 lessons and tasks), React, Node and PostgreSQL.
  // It loads only when the workspace opens, and builds with an API never include it: they fetch
  // one lesson or task at a time. Splitting it by course is the next step if it grows again.
  { label: "Preview course content", files: lazy.filter(isPreviewContent), maxBytes: 240 * KB },
  { label: "Preview practice bank", files: lazy.filter(isPracticeBank), maxBytes: 120 * KB },
  {
    label: "Lazy chunk",
    files: lazy.filter(
      (file) =>
        !isLineArt(file) &&
        !isPreviewContent(file) &&
        !isPracticeBank(file) &&
        !isEditor(file) &&
        !isFlowEditor(file) &&
        !isRunner(file) &&
        !isJsxCompiler(file) &&
        !isReactRuntime(file) &&
        !isSqlWorker(file),
    ),
    maxBytes: 15 * KB,
    each: true,
  },
];

const files = [...new Set(BUDGETS.flatMap((budget) => budget.files))];
const sizes = Object.fromEntries(
  await Promise.all(
    files.map(async (file) => [file, gzipSync(await readFile(`${dist}${file}`)).length]),
  ),
);

const results = evaluateBudgets(sizes, BUDGETS);
for (const result of results) {
  const used = `${(result.bytes / KB).toFixed(1)} KB of ${(result.maxBytes / KB).toFixed(0)} KB`;
  console.log(`${result.ok ? "ok  " : "OVER"} ${result.label}: ${used}`);
}
if (results.some((result) => !result.ok)) {
  console.error("Bundle budget exceeded. Split the code or raise the budget with a reason.");
  process.exit(1);
}
