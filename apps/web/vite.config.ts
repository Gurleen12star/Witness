import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { themeBootScript } from "./src/lib/theme-boot.ts";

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
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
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
      },
    },
  },
});
