import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { App } from "./App";

export { buildHeadTags, normalizeSiteUrl } from "./seo/head";

/**
 * Renders the landing page to HTML at build time (see scripts/prerender.mjs). Uses React's static
 * prerender, which waits for every lazily loaded section, so the HTML holds the whole page even
 * though the browser loads those sections' code separately.
 */
export async function render(): Promise<string> {
  const { prelude } = await prerender(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  return new Response(prelude).text();
}
