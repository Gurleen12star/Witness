import { createHash } from "node:crypto";

/**
 * Hashes of the inline scripts that run on a page, for the Content-Security-Policy. Scripts with
 * a src load from 'self', and JSON-LD is data the browser never runs, so neither is counted.
 */
export function inlineScriptHashes(html) {
  const hashes = new Set();
  for (const match of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attributes = match[1] ?? "";
    if (/\ssrc=/.test(attributes) || /type="application\/ld\+json"/.test(attributes)) continue;
    const digest = createHash("sha256").update(match[2], "utf8").digest("base64");
    hashes.add(`'sha256-${digest}'`);
  }
  return [...hashes].sort();
}

/** The origin of an endpoint URL, or null if it isn't set or isn't a valid absolute URL. */
export function originOf(url) {
  if (!url) return null;
  try {
    const { origin, protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? origin : null;
  } catch {
    return null;
  }
}

/**
 * The Content-Security-Policy for the site. Scripts only from this site plus the hashed inline
 * ones; requests only to this site and the configured endpoints; never framed by other sites.
 * Inline style attributes are allowed because React sets some styles directly.
 */
export function buildCsp({ scriptHashes, endpoints }) {
  const connect = ["'self'", ...new Set(endpoints.map(originOf).filter(Boolean))];
  return [
    "default-src 'self'",
    // 'wasm-unsafe-eval' only lets WebAssembly run (PostgreSQL for SQL tasks); it does not allow eval().
    `script-src 'self' 'wasm-unsafe-eval' ${scriptHashes.join(" ")}`.trim(),
    "worker-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    // What a student recorded, and a Hindi note read aloud, play from the page's own memory.
    "media-src 'self' blob:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/**
 * The runner page (/runner/) shows students' own pages, so it allows inline scripts and styles,
 * which no other page may. It's framed only by Witness, sandboxed with an origin of its own, and
 * can fetch, send or submit nothing. It also allows `eval`: Vue compiles a template and Angular
 * compiles a binding with `new Function` when a student's page runs. That grants a script nothing
 * the inline scripts don't already have here, and the site's own policy never allows it.
 */
export function buildRunnerCsp() {
  return [
    "default-src 'none'",
    "script-src 'unsafe-inline' 'unsafe-eval'",
    "style-src 'unsafe-inline'",
    "img-src data: blob: https:",
    "media-src data: blob: https:",
    "font-src data:",
    "frame-src 'self' about: data:",
    "child-src 'self' about: data:",
    "connect-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'",
  ].join("; ");
}

/**
 * The Python page (/python/) runs students' Python in Pyodide. It's framed only by Witness,
 * sandboxed with an origin of its own, and may fetch nothing: Witness hands it Python's files. WebAssembly needs 'wasm-unsafe-eval', Pyodide's loader needs 'unsafe-eval', and
 * the worker it runs in is made from a blob.
 */
export function buildPythonCsp() {
  return [
    "default-src 'none'",
    "script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:",
    "worker-src blob:",
    "connect-src blob: data:",
    "img-src data: blob:",
    "style-src 'unsafe-inline'",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'",
  ].join("; ");
}

/** Headers every response gets. */
export function securityHeaders(csp) {
  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // The microphone is for talking to Witty, on this site only, and only when the student asks.
    "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}

/** Files under /assets/ have content hashes in their names, so they can be cached for good. */
const IMMUTABLE = "public, max-age=31536000, immutable";

/**
 * `_headers`, read by Cloudflare Pages (and Netlify). The runner's policy replaces the site's:
 * `! Content-Security-Policy` removes the one set for every path first.
 */
export function buildHeadersFile(
  headers,
  runnerCsp = buildRunnerCsp(),
  pythonCsp = buildPythonCsp(),
) {
  const lines = ["/*", ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)];
  lines.push("", "/assets/*", `  Cache-Control: ${IMMUTABLE}`);
  lines.push(
    "",
    "/runner/*",
    "  ! Content-Security-Policy",
    `  Content-Security-Policy: ${runnerCsp}`,
    "",
    "/python/*",
    "  ! Content-Security-Policy",
    `  Content-Security-Policy: ${pythonCsp}`,
    "",
    "/python/pyodide-*",
    `  Cache-Control: ${IMMUTABLE}`,
  );
  return `${lines.join("\n")}\n`;
}

/** `staticwebapp.config.json`, read by Azure Static Web Apps. */
export function buildAzureConfig(
  headers,
  runnerCsp = buildRunnerCsp(),
  pythonCsp = buildPythonCsp(),
) {
  return `${JSON.stringify(
    {
      globalHeaders: headers,
      routes: [
        { route: "/assets/*", headers: { "Cache-Control": IMMUTABLE } },
        // A route's headers replace the global ones of the same name.
        { route: "/runner/*", headers: { "Content-Security-Policy": runnerCsp } },
        // The version is in the folder's name. First, because Azure uses the first route that fits.
        {
          route: "/python/pyodide-*",
          headers: { "Content-Security-Policy": pythonCsp, "Cache-Control": IMMUTABLE },
        },
        { route: "/python/*", headers: { "Content-Security-Policy": pythonCsp } },
      ],
      // PostgreSQL's files and Python's packages: a file type Azure doesn't know.
      mimeTypes: { ".data": "application/octet-stream" },
      responseOverrides: { 404: { rewrite: "/404.html" } },
    },
    null,
    2,
  )}\n`;
}
