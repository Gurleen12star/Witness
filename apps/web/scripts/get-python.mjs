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
  "fastapi",
];
/** Parts of FastAPI that nothing here uses: a client, templates and encryption. */
const UNUSED = new Set(["httpx", "jinja2", "ssl"]);
/** Pure Python packages that Pyodide doesn't have, from PyPI, each with its own hash. */
const FROM_PYPI = [
  {
    name: "django",
    version: "6.1.4",
    file_name: "django-6.1.4-py3-none-any.whl",
    depends: ["asgiref", "sqlparse", "sqlite3"],
    sha256: "941282c664a01ab88c5d895c53ddcd30bb171df880a8f21cae526823ee6ce57b",
  },
  {
    name: "asgiref",
    version: "3.14.0",
    file_name: "asgiref-3.14.0-py3-none-any.whl",
    depends: [],
    sha256: "45b323f140cf35211151344b25541a7221a54ac103353dff0eb9ef3a70817bf9",
  },
  {
    name: "sqlparse",
    version: "0.6.1",
    file_name: "sqlparse-0.6.1-py3-none-any.whl",
    depends: [],
    sha256: "3be5a72d04c873d690d7c6dedd33d6fae2ef82759881ceec02fc2efd0cba564f",
  },
];

/** Some hosts refuse archives by their ending, so those are kept as plain data files. */
const stored = (name) => (/\.(zip|whl)$/.test(name) ? `${name}.data` : name);

async function read(name, from = CDN + name) {
  if (process.env.PYODIDE_DIR) return readFile(join(process.env.PYODIDE_DIR, name));
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(from);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 4) throw new Error(`Could not download ${name}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

/** Whether everything is there already, with the packages this version of the script wants. */
async function complete() {
  if (!existsSync(join(HOME, "files.json"))) return false;
  const files = JSON.parse(await readFile(join(HOME, "files.json"), "utf8"));
  return FROM_PYPI.every(({ file_name }) => files[file_name]);
}

/** Where a package is downloaded from: PyPI tells the address of its own files. */
async function addressOf({ name, version, file_name }) {
  if (process.env.PYODIDE_DIR || !FROM_PYPI.some((entry) => entry.file_name === file_name))
    return CDN + file_name;
  const answer = await fetch(`https://pypi.org/pypi/${name}/${version}/json`);
  const { urls } = await answer.json();
  const file = urls.find((entry) => entry.filename === file_name);
  if (!file) throw new Error(`PyPI has no ${file_name}`);
  return file.url;
}

async function main() {
  if (await complete()) return;
  await mkdir(HOME, { recursive: true });
  const lock = JSON.parse((await read("pyodide-lock.json")).toString("utf8"));
  for (const { name, ...entry } of FROM_PYPI)
    lock.packages[name] = {
      name,
      ...entry,
      imports: [name],
      install_dir: "site",
      package_type: "package",
      unvendored_tests: false,
    };
  const kept = {};
  const visit = (written) => {
    const name = written.toLowerCase().replaceAll("_", "-");
    const entry = lock.packages[name];
    if (!entry) throw new Error(`Pyodide has no package ${name}`);
    if (kept[name]) return;
    entry.depends = entry.depends.filter((depend) => !UNUSED.has(depend));
    kept[name] = entry;
    entry.depends.forEach(visit);
  };
  [...WANTED, ...FROM_PYPI.map(({ name }) => name)].forEach(visit);

  const files = {};
  const keep = async (name, bytes) => {
    files[name] = bytes.length;
    await writeFile(join(HOME, stored(name)), bytes);
  };
  for (const name of CORE) await keep(name, await read(name));
  for (const entry of Object.values(kept)) {
    const bytes = await read(entry.file_name, await addressOf(entry));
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
