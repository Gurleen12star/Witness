import { describe, expect, it } from "vitest";
import { evaluateBudgets, lazyChunks, pageAssets } from "./bundle-budget-lib.mjs";

const manifest = {
  "index.html": {
    file: "assets/index-a.js",
    imports: ["_react.js"],
    dynamicImports: ["src/Lazy.tsx", "src/Art.ts"],
    css: ["assets/index-a.css"],
  },
  "auth/index.html": {
    file: "assets/auth-b.js",
    imports: ["_react.js"],
    dynamicImports: ["src/Art.ts"],
  },
  "_react.js": { file: "assets/react-c.js", css: ["assets/shared-c.css"] },
  "src/Lazy.tsx": { file: "assets/Lazy-d.js", imports: ["_react.js", "_util.js"] },
  "_util.js": { file: "assets/util-e.js" },
  "src/Art.ts": { file: "assets/Art-f.js" },
};

describe("pageAssets", () => {
  it("follows static imports and collects their CSS, but not lazy sections", () => {
    expect(pageAssets(manifest, "index.html")).toEqual({
      js: ["assets/index-a.js", "assets/react-c.js"],
      css: ["assets/index-a.css", "assets/shared-c.css"],
    });
    expect(pageAssets(manifest, "auth/index.html").js).toEqual([
      "assets/auth-b.js",
      "assets/react-c.js",
    ]);
  });

  it("fails loudly for a page the build doesn't have", () => {
    expect(() => pageAssets(manifest, "missing.html")).toThrow(/missing.html/);
  });
});

describe("lazyChunks", () => {
  it("lists chunks only reached through dynamic imports, once each", () => {
    expect(lazyChunks(manifest, ["index.html", "auth/index.html"]).sort()).toEqual([
      "assets/Art-f.js",
      "assets/Lazy-d.js",
      "assets/util-e.js",
    ]);
  });
});

describe("evaluateBudgets", () => {
  const sizes = { "a.js": 900, "b.js": 300, "c.js": 700 };

  it("sums a group and flags it when it is over", () => {
    const [ok, over] = evaluateBudgets(sizes, [
      { label: "Page", files: ["a.js"], maxBytes: 1000 },
      { label: "Both", files: ["a.js", "b.js"], maxBytes: 1000 },
    ]);
    expect(ok).toMatchObject({ bytes: 900, ok: true });
    expect(over).toMatchObject({ bytes: 1200, ok: false });
  });

  it("checks each file on its own when asked", () => {
    const results = evaluateBudgets(sizes, [
      { label: "Chunk", files: ["b.js", "c.js"], maxBytes: 500, each: true },
    ]);
    expect(results.map((result) => result.ok)).toEqual([true, false]);
  });
});
