// Bundles linkedom (a small DOM) into one script that QuickJS can run, for grading React tasks on
// the server. Run with `pnpm --filter @witness/api vendor`; the result is committed, so the tests
// and the build don't depend on it being run first.
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const version = require("linkedom/package.json").version;
const result = await build({
  stdin: {
    contents: 'import { parseHTML } from "linkedom"; globalThis.__parseHTML = parseHTML;',
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "iife",
  platform: "browser",
  minify: true,
  write: false,
  legalComments: "none",
});
mkdirSync("src/modules/grading/vendor", { recursive: true });
writeFileSync(
  "src/modules/grading/vendor/dom.iife.js",
  `/* linkedom ${version} (ISC), bundled by scripts/vendor-dom.mjs */\n${result.outputFiles[0].text}`,
);
console.log(`linkedom ${version}: ${Math.round(result.outputFiles[0].text.length / 1024)} KB`);
