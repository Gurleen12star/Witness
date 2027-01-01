/**
 * Serves dist as Azure Static Web Apps does: the same files, the same headers for each path and
 * the same 404 page. The browser tests run against this, so a policy that blocks something a page
 * needs (a worker, the camera, a sound) fails here and not in front of a student.
 *   node scripts/serve-dist.mjs --port 4173
 */
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const port = Number(process.argv[process.argv.indexOf("--port") + 1]) || 4173;
const config = JSON.parse(await readFile(`${dist}staticwebapp.config.json`, "utf8"));

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".gz": "application/gzip",
  ...config.mimeTypes,
};
/** The first rule that matches counts, and a * stands for the rest of the path. */
const rules = (config.routes ?? []).map(({ route, headers = {} }) => ({
  headers,
  test: new RegExp(
    `^${route
      .split("*")
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*")}$`,
  ),
}));
const headersFor = (path) => {
  const headers = {
    ...config.globalHeaders,
    ...rules.find((rule) => rule.test.test(path))?.headers,
  };
  // Here there is no https to upgrade to.
  const policy = headers["Content-Security-Policy"];
  if (policy)
    headers["Content-Security-Policy"] = policy.replace(/;? *upgrade-insecure-requests/, "");
  delete headers["Strict-Transport-Security"];
  return headers;
};
const fileAt = async (path) => {
  for (const name of path.endsWith("/") ? [`${path}index.html`] : [path, `${path}/index.html`]) {
    const file = join(dist, normalize(name));
    if (!file.startsWith(dist)) return null;
    const found = await stat(file).catch(() => null);
    if (found?.isFile()) return { file, size: found.size };
  }
  return null;
};

createServer(async (request, response) => {
  let path;
  try {
    path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  const found = await fileAt(path);
  const { file, size } = found ?? { file: join(dist, "404.html"), size: undefined };
  response.writeHead(found ? 200 : 404, {
    ...headersFor(path),
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    ...(size === undefined ? {} : { "Content-Length": size }),
  });
  if (request.method === "HEAD") response.end();
  else createReadStream(file).pipe(response);
}).listen(port, () => console.log(`dist on http://localhost:${port}`));
