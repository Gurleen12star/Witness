/**
 * For a host that serves no raw data files: writes each one in a finished build as text and
 * removes the original. See `src/lib/data-file.ts`.
 *
 *   VITE_TEXT_ASSETS=true pnpm build && node scripts/text-assets.mjs dist
 */
import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.argv[2] ?? "dist";
for (const entry of await readdir(root, { recursive: true })) {
  if (!/\.(data|gz)$/.test(entry)) continue;
  const path = join(root, entry);
  await writeFile(`${path}.json`, JSON.stringify((await readFile(path)).toString("base64")));
  await rm(path);
}
