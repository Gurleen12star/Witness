import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { renderStackChapters } from "../src/chapters/render.js";

/** Writes full stack's long chapters (`chapters/stack`) and longer sections (`more/stack`). The desk's are in `gen:desk`. */
const read = (path: string) => {
  const folder = fileURLToPath(new URL(path, import.meta.url));
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".txt"))
    .sort()
    .map((name): [string, string] => [
      name.replace(".txt", ""),
      readFileSync(`${folder}/${name}`, "utf8"),
    ]);
};
const files = renderStackChapters(read("../chapters/stack"), read("../more/stack"));
for (const [path, text] of Object.entries(files)) {
  const target = fileURLToPath(new URL(`../src/chapters/${path}`, import.meta.url));
  mkdirSync(dirname(target), { recursive: true });
  if (existsSync(target) && readFileSync(target, "utf8") === text) continue;
  writeFileSync(target, text);
  console.log(`Wrote src/chapters/${path}`);
}
