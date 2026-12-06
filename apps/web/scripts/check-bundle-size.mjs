/**
 * Fails the build when the shipped JavaScript or CSS grows past its budget (gzipped), so
 * performance regressions are caught in review instead of by users on slow phones.
 */
import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { evaluateBudgets } from "./bundle-budget-lib.mjs";

const assets = fileURLToPath(new URL("../dist/assets", import.meta.url));
const KB = 1024;

const BUDGETS = [
  { label: "Entry JavaScript", match: /^index-[\w-]+\.js$/, maxBytes: 95 * KB },
  // The background carries the exact brand outlines from brand/line-art.pdf. It loads after the
  // page is interactive, so it never delays the first screen.
  { label: "Line art", match: /^renderer-[\w-]+\.js$/, maxBytes: 70 * KB },
  {
    label: "Lazy chunk",
    match: /^(?!index-|renderer-)[\w-]+\.js$/,
    maxBytes: 15 * KB,
    each: true,
  },
  { label: "CSS", match: /\.css$/, maxBytes: 12 * KB },
];

const names = (await readdir(assets)).filter((name) => /\.(js|css)$/.test(name));
const files = await Promise.all(
  names.map(async (name) => ({
    name,
    gzip: gzipSync(await readFile(`${assets}/${name}`)).length,
  })),
);

const results = evaluateBudgets(files, BUDGETS);
for (const result of results) {
  const used = `${(result.bytes / KB).toFixed(1)} KB of ${(result.maxBytes / KB).toFixed(0)} KB`;
  console.log(`${result.ok ? "ok  " : "OVER"} ${result.label}: ${used}`);
}
if (results.some((result) => !result.ok)) {
  console.error("Bundle budget exceeded. Split the code or raise the budget with a reason.");
  process.exit(1);
}
