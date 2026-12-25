import { describe, expect, it } from "vitest";
import {
  buildFontPreloads,
  buildRobots,
  atDepth,
  buildSitemap,
  assertInOrder,
  injectIntoTemplate,
  relativeToPage,
  staticTemplate,
} from "./prerender-lib.mjs";

describe("injectIntoTemplate", () => {
  it("fills both placeholders", () => {
    const out = injectIntoTemplate("<head><!--head-tags--></head><div><!--app-html--></div>", {
      appHtml: "<main>hi</main>",
      headTags: "<title>t</title>",
    });
    expect(out).toBe("<head><title>t</title></head><div><main>hi</main></div>");
  });

  it("copies the page's text exactly, even where it looks like a replacement pattern", () => {
    const appHtml = "<p>Costs $& and $' and $` and $$</p>";
    const out = injectIntoTemplate("<head><!--head-tags--></head><div><!--app-html--></div>", {
      appHtml,
      headTags: "<title>$&</title>",
    });
    expect(out).toBe(`<head><title>$&</title></head><div>${appHtml}</div>`);
  });

  it("fails loudly when a placeholder is missing", () => {
    expect(() => injectIntoTemplate("<div></div>", { appHtml: "", headTags: "" })).toThrow();
  });
});

describe("assertInOrder", () => {
  it("accepts a page rendered in order", () => {
    expect(() => assertInOrder("<main><section>…</section></main>", "x")).not.toThrow();
  });

  it.each(['<div hidden id="S:0"><section></section></div>', '<script>$RC("B:1","S:1")</script>'])(
    "fails the build for out-of-order output: %s",
    (html) => {
      expect(() => assertInOrder(html, "dist/index.html")).toThrow(/out of order/);
    },
  );
});

describe("robots and sitemap", () => {
  it("points robots.txt at the sitemap only when the site URL is known", () => {
    expect(buildRobots(undefined)).not.toContain("Sitemap");
    expect(buildRobots("https://witness.example")).toContain(
      "Sitemap: https://witness.example/sitemap.xml",
    );
  });

  it("lists the home page in the sitemap", () => {
    const xml = buildSitemap("https://witness.example", "2026-12-06");
    expect(xml).toContain("<loc>https://witness.example/</loc>");
    expect(xml).toContain("<lastmod>2026-12-06</lastmod>");
  });
  it("lists every page it's given", () => {
    const xml = buildSitemap("https://witness.example", "2026-12-06", ["/", "/courses/os/"]);
    expect(xml.match(/<loc>/g)).toHaveLength(2);
    expect(xml).toContain("<loc>https://witness.example/courses/os/</loc>");
  });
});

describe("staticTemplate", () => {
  const page =
    '<head>\n<script>theme()</script>\n<script type="module" crossorigin src="/assets/a.js"></script>\n<link rel="modulepreload" href="/assets/b.js">\n<link rel="stylesheet" href="../assets/c.css"></head>';
  it("keeps the styles and the theme, and starts no app", () => {
    const out = staticTemplate(page);
    expect(out).toContain("theme()");
    expect(out).toContain("c.css");
    expect(out).not.toContain(".js");
  });
  it("finds the assets from any depth", () => {
    expect(atDepth(page, 2)).toContain('href="../../assets/c.css"');
  });
});

describe("buildFontPreloads", () => {
  it("preloads only the Latin body font", () => {
    const html = buildFontPreloads([
      "ibm-plex-sans-latin-wght-normal-IvpUvPa2.woff2",
      "ibm-plex-sans-latin-ext-wght-normal-CIII54If.woff2",
      "ibm-plex-mono-latin-400-normal-DMJ8VG8y.woff2",
      "index-C2IAck-r.js",
    ]);
    expect(html).toBe(
      '<link rel="preload" href="/assets/ibm-plex-sans-latin-wght-normal-IvpUvPa2.woff2" as="font" type="font/woff2" crossorigin />',
    );
  });
});

describe("relativeToPage", () => {
  const head =
    '<link rel="icon" href="/favicon.svg" /><link rel="preload" href="/assets/font.woff2" />' +
    '<link rel="manifest" href="/site.webmanifest" /><a href="/elsewhere/">x</a>';

  it("points root links at the right place from each page's folder", () => {
    expect(relativeToPage(head, "index.html")).toContain('href="./favicon.svg"');
    const nested = relativeToPage(head, "auth/continue/index.html");
    expect(nested).toContain('href="../../favicon.svg"');
    expect(nested).toContain('href="../../assets/font.woff2"');
    expect(nested).toContain('href="../../site.webmanifest"');
  });

  it("leaves other links alone", () => {
    expect(relativeToPage(head, "auth/index.html")).toContain('href="/elsewhere/"');
  });
});
