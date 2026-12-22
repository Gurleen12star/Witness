import { describe, expect, it } from "vitest";
import { importsOf, layerOf, repoGraph, requestPath } from "./repo-graph";

const files = {
  "server.js": 'const express = require("express");\nconst orders = require("./routes/orders");',
  "routes/orders.js":
    'const { orders } = require("../data/store");\nconst { priceOrder } = require("../services/pricing");\nrouter.post("/orders", () => {});',
  "services/pricing.js": 'const { products } = require("../data/store");',
  "data/store.js": "module.exports = {};",
  "tests/orders.test.js": 'const app = require("../server");',
  "README.md": "# Shop",
  "package.json": "{}",
};

describe("layerOf", () => {
  it.each([
    ["server.js", "entry"],
    ["routes/orders.js", "routes"],
    ["services/pricing.js", "services"],
    ["data/store.js", "data"],
    ["tests/orders.test.js", "tests"],
    ["src/utils/date.js", "services"],
    ["models/user.py", "data"],
    ["misc.js", "other"],
  ] as const)("%s is %s", (path, layer) => expect(layerOf(path)).toBe(layer));
});

describe("importsOf", () => {
  it("resolves relative requires and imports to real files", () => {
    expect(importsOf("routes/orders.js", files["routes/orders.js"], Object.keys(files))).toEqual([
      "data/store.js",
      "services/pricing.js",
    ]);
    expect(importsOf("a/b.js", 'import x from "../c"', ["c.js", "a/b.js"])).toEqual(["c.js"]);
  });
  it("ignores packages and missing files", () => {
    expect(importsOf("server.js", 'require("express"); require("./gone")', ["server.js"])).toEqual(
      [],
    );
  });
});

describe("repoGraph", () => {
  it("keeps only code files and links them", () => {
    const graph = repoGraph(files);
    expect(graph.nodes.map((node) => node.path)).not.toContain("README.md");
    expect(graph.edges).toContainEqual({ from: "server.js", to: "routes/orders.js" });
    expect(graph.edges).toContainEqual({ from: "services/pricing.js", to: "data/store.js" });
  });
});

describe("requestPath", () => {
  it("walks a request from the entry through the route to the data", () => {
    const graph = repoGraph(files);
    expect(requestPath(graph, files, "/orders/:id")).toEqual([
      "server.js",
      "routes/orders.js",
      "services/pricing.js",
      "data/store.js",
    ]);
  });
  it("is empty when no route handles it", () => {
    expect(requestPath(repoGraph(files), files, "/nothing")).toEqual([]);
  });
});
