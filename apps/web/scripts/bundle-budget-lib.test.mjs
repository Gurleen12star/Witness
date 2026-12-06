import { describe, expect, it } from "vitest";
import { evaluateBudgets } from "./bundle-budget-lib.mjs";

const files = [
  { name: "index-a1.js", gzip: 900 },
  { name: "renderer-b2.js", gzip: 300 },
  { name: "vitals-c3.js", gzip: 700 },
  { name: "index-d4.css", gzip: 100 },
];

describe("evaluateBudgets", () => {
  it("sums matching files and flags budgets that are exceeded", () => {
    const [entry, css] = evaluateBudgets(files, [
      { label: "Entry", match: /^index-.*\.js$/, maxBytes: 1000 },
      { label: "CSS", match: /\.css$/, maxBytes: 50 },
    ]);
    expect(entry).toMatchObject({ bytes: 900, ok: true });
    expect(css).toMatchObject({ bytes: 100, ok: false });
  });

  it("checks each file on its own when asked", () => {
    const results = evaluateBudgets(files, [
      { label: "Chunk", match: /^(?!index-).*\.js$/, maxBytes: 500, each: true },
    ]);
    expect(results.map((result) => result.ok)).toEqual([true, false]);
  });
});
