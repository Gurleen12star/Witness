import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildAzureConfig,
  buildCsp,
  buildHeadersFile,
  inlineScriptHashes,
  originOf,
  securityHeaders,
} from "./headers-lib.mjs";

const sha = (text) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

describe("inlineScriptHashes", () => {
  it("hashes only inline scripts the browser runs", () => {
    const html = `
      <script>theme()</script>
      <script type="application/ld+json">{"@type":"Organization"}</script>
      <script type="module" crossorigin src="/assets/index.js"></script>
      <script>theme()</script>`;
    expect(inlineScriptHashes(html)).toEqual([sha("theme()")]);
  });
});

describe("originOf", () => {
  it("keeps only the origin of a valid http(s) URL", () => {
    expect(originOf("https://api.witness.example/auth/")).toBe("https://api.witness.example");
    expect(originOf("")).toBeNull();
    expect(originOf(undefined)).toBeNull();
    expect(originOf("/relative")).toBeNull();
    expect(originOf("javascript:alert(1)")).toBeNull();
  });
});

describe("buildCsp", () => {
  it("allows this site, the hashed scripts and each endpoint's origin once", () => {
    const csp = buildCsp({
      scriptHashes: ["'sha256-abc'"],
      endpoints: ["https://api.example/auth", "https://api.example/errors", "", "/same-site"],
    });
    expect(csp).toContain("script-src 'self' 'sha256-abc'");
    expect(csp).toContain("connect-src 'self' https://api.example;");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-eval");
  });
});

describe("host files", () => {
  const headers = securityHeaders("default-src 'self'");

  it("writes _headers with security headers everywhere and long caching for assets", () => {
    const file = buildHeadersFile(headers);
    expect(file).toMatch(/^\/\*\n {2}Content-Security-Policy: default-src 'self'\n/);
    expect(file).toContain("X-Content-Type-Options: nosniff");
    expect(file).toContain("/assets/*\n  Cache-Control: public, max-age=31536000, immutable");
  });

  it("writes an Azure Static Web Apps config with the same headers and the 404 page", () => {
    const config = JSON.parse(buildAzureConfig(headers));
    expect(config.globalHeaders).toEqual(headers);
    expect(config.responseOverrides["404"].rewrite).toBe("/404.html");
  });
});
