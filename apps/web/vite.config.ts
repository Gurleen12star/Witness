import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { themeBootScript } from "./src/lib/theme-boot.ts";

const require = createRequire(import.meta.url);
/** The browser builds of React 18 that React tasks run on, read as text (see run/stack.ts). */
const umd = (name: string) => join(dirname(require.resolve(`${name}/package.json`)), "umd");

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Adds the theme script to every page's <head>, from the one copy in src/lib/theme.ts. */
function themeBoot(): Plugin {
  return {
    name: "witness:theme-boot",
    transformIndexHtml: () => [{ tag: "script", children: themeBootScript, injectTo: "head" }],
  };
}

export default defineConfig({
  // Where the site is served from. "/" for a real domain. Previews that serve it from a sub-path
  // build with VITE_BASE=./ so every page, stylesheet and lazily loaded chunk is found relative to
  // the page, not the server's root.
  base: process.env.VITE_BASE || "/",
  plugins: [react(), tailwindcss(), themeBoot()],
  // Set once per build and baked into both the prerendered HTML and the browser bundle, so the
  // two always agree (a year read in the browser would mismatch the HTML after New Year).
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@react18": umd("react18"),
      "@react-dom18": umd("react-dom18"),
      "@vue-dist": fileURLToPath(new URL("./node_modules/vue/dist", import.meta.url)),
    },
  },
  // PostgreSQL (PGlite) loads its own files; bundling them ahead of time would break that.
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  worker: { format: "es" },
  build: {
    // The manifest lets the bundle budget measure what each page loads before it is interactive.
    manifest: true,
    rolldownOptions: {
      // Each page is its own HTML entry, so the account page never loads the landing page's code.
      input: {
        index: page("./index.html"),
        auth: page("./auth/index.html"),
        continue: page("./auth/continue/index.html"),
        legal: page("./legal/index.html"),
        start: page("./start/index.html"),
        learn: page("./learn/index.html"),
        dashboard: page("./dashboard/index.html"),
        ai: page("./ai/index.html"),
      },
    },
  },
});
