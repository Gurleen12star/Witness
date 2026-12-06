import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    // The manifest lets the bundle budget measure what each page loads before it is interactive.
    manifest: true,
    rolldownOptions: {
      // Each page is its own HTML entry, so the account page never loads the landing page's code.
      input: { index: page("./index.html"), auth: page("./auth/index.html") },
    },
  },
});
