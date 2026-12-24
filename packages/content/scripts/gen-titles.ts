import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Writes src/stack-titles.ts: what the full stack lessons and tasks are called, for outlines. */
const target = fileURLToPath(new URL("../src/stack-titles.ts", import.meta.url));
// outline.ts reads the file this writes, so there must be one before the courses are loaded.
if (!existsSync(target))
  writeFileSync(target, "export const STACK_TITLES: Record<string, [string]> = {};\n");
const { renderPracticeList, renderTitles } = await import("../src/render-titles.js");
const files = {
  "stack-titles.ts": renderTitles(),
  "practice/list.ts": renderPracticeList(),
};
for (const [name, text] of Object.entries(files)) {
  const path = fileURLToPath(new URL(`../src/${name}`, import.meta.url));
  if (existsSync(path) && readFileSync(path, "utf8") === text) continue;
  writeFileSync(path, text);
  console.log(`Wrote src/${name}`);
}
