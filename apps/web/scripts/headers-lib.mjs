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
    `script-src 'self' ${scriptHashes.join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** Headers every response gets. */
export function securityHeaders(csp) {
  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}

/** Files under /assets/ have content hashes in their names, so they can be cached for good. */
const IMMUTABLE = "public, max-age=31536000, immutable";

/** `_headers`, read by Netlify and Cloudflare Pages. */
export function buildHeadersFile(headers) {
  const lines = ["/*", ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)];
  lines.push("", "/assets/*", `  Cache-Control: ${IMMUTABLE}`);
  return `${lines.join("\n")}\n`;
}

/** `staticwebapp.config.json`, read by Azure Static Web Apps. */
export function buildAzureConfig(headers) {
  return `${JSON.stringify(
    {
      globalHeaders: headers,
      routes: [{ route: "/assets/*", headers: { "Cache-Control": IMMUTABLE } }],
      responseOverrides: { 404: { rewrite: "/404.html" } },
    },
    null,
    2,
  )}\n`;
}
