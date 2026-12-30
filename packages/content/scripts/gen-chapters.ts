import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { renderStackChapters } from "../src/chapters/render.js";

/** Writes the long chapters of full stack from `chapters/stack`. The desk's are in `gen:desk`. */
const folder = fileURLToPath(new URL("../chapters/stack", import.meta.url));
const files = readdirSync(folder)
  .filter((name) => name.endsWith(".txt"))
  .sort()
  .map((name): [string, string] => [
    name.replace(".txt", ""),
    readFileSync(`${folder}/${name}`, "utf8"),
  ]);
for (const [path, text] of Object.entries(renderStackChapters(files))) {
  const target = fileURLToPath(new URL(`../src/chapters/${path}`, import.meta.url));
  mkdirSync(dirname(target), { recursive: true });
  if (existsSync(target) && readFileSync(target, "utf8") === text) continue;
  writeFileSync(target, text);
  console.log(`Wrote src/chapters/${path}`);
}
