/**
 * Puts Python for the browser into `public/python/pyodide-<version>/`: Pyodide (CPython compiled
 * to WebAssembly) and the data packages our lessons import. Serving them ourselves means Python
 * works on a network that blocks CDNs, and the page that runs students' code needs no network.
 *
 *   node scripts/get-python.mjs            downloads what is missing
 *   PYODIDE_DIR=/path node scripts/...     copies from an unpacked Pyodide release instead
 *
 * The files aren't in git (about 50 MB); the build runs this first. Each is checked against the
 * hash in Pyodide's own lock file.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const VERSION = "0.29.5";
const CDN = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;
const HOME = fileURLToPath(new URL(`../public/python/pyodide-${VERSION}/`, import.meta.url));
const CORE = ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip"];
/** What lessons, labs and problems import, besides Python's own library. */
const WANTED = [
  "numpy",
  "pandas",
  "scipy",
  "scikit-learn",
  "matplotlib",
  "sqlite3",
  "networkx",
  "pydantic",
];

/** Some hosts refuse archives by their ending, so those are kept as plain data files. */
const stored = (name) => (/\.(zip|whl)$/.test(name) ? `${name}.data` : name);

async function read(name) {
  if (process.env.PYODIDE_DIR) return readFile(join(process.env.PYODIDE_DIR, name));
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(CDN + name);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 4) throw new Error(`Could not download ${name}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

async function main() {
  if (existsSync(join(HOME, "files.json"))) return;
  await mkdir(HOME, { recursive: true });
  const lock = JSON.parse((await read("pyodide-lock.json")).toString("utf8"));
  const kept = {};
  const visit = (written) => {
    const name = written.toLowerCase().replaceAll("_", "-");
    const entry = lock.packages[name];
    if (!entry) throw new Error(`Pyodide has no package ${name}`);
    if (kept[name]) return;
    kept[name] = entry;
    entry.depends.forEach(visit);
  };
  WANTED.forEach(visit);

  const files = {};
  const keep = async (name, bytes) => {
    files[name] = bytes.length;
    await writeFile(join(HOME, stored(name)), bytes);
  };
  for (const name of CORE) await keep(name, await read(name));
  for (const entry of Object.values(kept)) {
    const bytes = await read(entry.file_name);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (hash !== entry.sha256) throw new Error(`${entry.file_name} isn't the file Pyodide lists`);
    await keep(entry.file_name, bytes);
  }
  await keep("pyodide-lock.json", Buffer.from(JSON.stringify({ ...lock, packages: kept })));
  for (const old of await readdir(join(HOME, "..")))
    if (old.startsWith("pyodide-") && old !== `pyodide-${VERSION}`)
      await rm(join(HOME, "..", old), { recursive: true });
  // Last: its presence says that everything above is complete.
  await writeFile(join(HOME, "files.json"), JSON.stringify(files));
  const total = Object.values(files).reduce((sum, size) => sum + size, 0);
  const count = (await stat(HOME)).isDirectory() ? Object.keys(files).length : 0;
  console.log(`Python ${VERSION}: ${count} files, ${(total / 1048576).toFixed(1)} MB`);
}

await main();
