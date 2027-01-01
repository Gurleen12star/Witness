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
const campus = pageAssets(manifest, "campus/index.html");
const learn = pageAssets(manifest, "learn/index.html");
const dashboard = pageAssets(manifest, "dashboard/index.html");
// One desk serves five tracks from five pages, all with the same entry chunk.
const DESK = Object.keys(manifest).find((key) => key.startsWith("_main-desk")) ?? "ai/index.html";
const desk = pageAssets(manifest, DESK);
const lazy = lazyChunks(manifest, [
  "index.html",
  "auth/index.html",
  "auth/continue/index.html",
  "legal/index.html",
  "start/index.html",
  "campus/index.html",
  "learn/index.html",
  "dashboard/index.html",
  DESK,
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
const isEditor = (file) => /\/(monaco-setup|toggleHighContrast)-[\w-]+\.js$/.test(file);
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

// One AI course's lessons, downloaded when one of them opens: long lessons on three levels, each
// with tables, diagrams and code. And the rounds of one role, when one of them opens.
// Twice as much text in every section took the largest one (machine learning) past 140 KB.
const COURSE_IDS = [
  "ai_basics|python_zero|dev_tools|python_ml|maths_ml|stats_ml|sql_ds|data_analysis|data_viz",
  "ml|dl|nlp|cv|genai|agents|mlops|time_series|recsys|rl|data_eng|llm_scratch|llm_eval",
  "ml_design|ai_safety|cloud_devops|dl_ops|ai_pm|ai_coding",
  "excel|power_bi|descriptive|product_analytics|predictive|os|oop|cn|dbms|sys_design",
  "dsa_\\w+|hft_\\w+|designs",
].join("|");
const isCourse = (file) => new RegExp(`/(${COURSE_IDS})-[\\w-]{8}\\.js$`).test(file);
const isRole = (file) =>
  /\/(\w+_(engineer|developer|scientist|analyst|manager)|ai_quality|sim-agent-[a-z-]+|stack|room|cards|list)-[\w-]{8}\.js$/.test(
    file,
  );
// The full stack courses' text, which the preview reads from the bundle when a lesson or task
// opens, with the canvas of flowcharts and whiteboards (both come from files called dist).
const isCourseText = (file) => /\/(course-text|dist)-[\w-]{8}\.js$/.test(file);
// Read only when a student adds a PDF of their syllabus, Vue only when a Vue task runs, the C, C++
// and Java engine only when such a program runs, and the answers only in an interview.
const isOnDemand = (file) => /\/(pdf|vue\.global\.prod|mini-work|answers)-[\w-]{8}\.js$/.test(file);
// The College tab's 74 lab experiments, each with theory, steps, a program and its output.
const isExperiments = (file) => /\/sheet-[\w-]{8}\.js$/.test(file);

const BUDGETS = [
  { label: "Landing page JavaScript", files: home.js, maxBytes: 101 * KB },
  // One stylesheet serves every page (and is cached across them); the legal page's long-form text
  // styles and the sign-up form's fields took it past 12 KB, and the questionnaire's
  // transitions past 13 KB. The workspace (editor, flowcharts, output, coach, tests) shares it too,
  // which is cheaper than a second stylesheet that every signed-in page would load.
  { label: "Landing page CSS", files: home.css, maxBytes: 41 * KB },
  // React and React DOM alone are about 60 KB of this. The sign-up form's fields, role questions
  // and checks are about 7 KB, shared with the continue page (cached after the first).
  // The notebook, which follows the account from log-in on, and React DOM's view transitions are 8 KB.
  { label: "Account page JavaScript", files: account.js, maxBytes: 104 * KB },
  { label: "Account page CSS", files: account.css, maxBytes: 41 * KB },
  { label: "Continue page JavaScript", files: continuePage.js, maxBytes: 103 * KB },
  { label: "Legal page JavaScript", files: legal.js, maxBytes: 86 * KB },
  // The questionnaire carries its questions, the plan rules, the interactive cards and the
  // desk scene that fills in as the student answers. Six tracks' courses and questions took it
  // past 109 KB.
  { label: "Start page JavaScript", files: start.js, maxBytes: 121 * KB },
  // A placement cell's batches and their reports, and the page where a student joins one.
  { label: "Placement page JavaScript", files: campus.js, maxBytes: 106 * KB },
  // The workspace: its layout, course map, lesson blocks and figures, and the coach's panel.
  // React and React DOM are about 60 KB of it. The workspace runs five kinds of task now (web
  // page, script, Express server, React app, SQL), so it also carries their run glue and the SQL
  // and JSX highlighters; the engines themselves (Sucrase, React 18, PostgreSQL) load on demand.
  // The editor-style layout (activity bar, resizable panels, status bar) and the practice bar
  // added about 2 KB after the drawers, the tour, the shortcuts and Witty's pop-ups moved out.
  // Three more languages, the AI track's Python run glue, labs and the interview rooms took it past
  // 134 KB; the AI courses' list and the course text no longer load with it.
  // The practice room, sheets and the simulator's button added 8 KB. The titles of 530 long chapters
  // and the contests took it past 225 KB, and the dashboard and desks past 142 and 334 KB.
  { label: "Workspace JavaScript", files: learn.js, maxBytes: 246 * KB },
  // The dashboard: its frame and first tab. The other tabs load as their own small chunks.
  // The notebook, which keeps answers and designs on the account, is 3 KB of it.
  // The names of 490 “Solved Problems” sections, which outlines and “continue” show, are 2 KB.
  { label: "Dashboard JavaScript", files: dashboard.js, maxBytes: 154 * KB },
  { label: "Dashboard CSS", files: dashboard.css, maxBytes: 41 * KB },
  // The desk of every track but full stack: its frame and first tab, and the list of every course, problem and round, which
  // the menu, the search and the plan all read. The other tabs load when a student points at them.
  // It lists five tracks: 56 courses, some 2,000 lessons and 1,500 problems by title. The next step,
  // if it grows again, is a list for each track.
  // It also draws all five desks, so that changing the track downloads nothing and loads no page.
  { label: "Desk JavaScript", files: desk.js, maxBytes: 362 * KB },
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
  { label: "Preview practice bank", files: lazy.filter(isPracticeBank), maxBytes: 190 * KB },
  { label: "AI course", files: lazy.filter(isCourse), maxBytes: 160 * KB, each: true },
  { label: "Rounds and lists", files: lazy.filter(isRole), maxBytes: 60 * KB, each: true },
  { label: "Preview course text and canvas", files: lazy.filter(isCourseText), maxBytes: 690 * KB },
  { label: "College experiments", files: lazy.filter(isExperiments), maxBytes: 145 * KB },
  { label: "On demand", files: lazy.filter(isOnDemand), maxBytes: 100 * KB, each: true },
  {
    label: "Lazy chunk",
    files: lazy.filter(
      (file) =>
        !isLineArt(file) &&
        !isCourse(file) &&
        !isRole(file) &&
        !isOnDemand(file) &&
        !isExperiments(file) &&
        !isCourseText(file) &&
        !isPreviewContent(file) &&
        !isPracticeBank(file) &&
        !isEditor(file) &&
        !isFlowEditor(file) &&
        !isRunner(file) &&
        !isJsxCompiler(file) &&
        !isReactRuntime(file) &&
        !isSqlWorker(file),
    ),
    maxBytes: 45 * KB,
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
