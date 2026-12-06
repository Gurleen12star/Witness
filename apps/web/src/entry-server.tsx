import { StrictMode, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { App } from "./App";
import { AuthPage } from "./features/auth/AuthPage";
import type { PageId } from "./config/site";

export { buildHeadTags, normalizeSiteUrl } from "./seo/head";

const pages: Record<PageId, () => ReactNode> = {
  home: () => <App />,
  auth: () => <AuthPage />,
};

/**
 * Renders a page to HTML at build time (see scripts/prerender.mjs). Uses React's static
 * prerender, which waits for every lazily loaded section, so the HTML holds the whole page even
 * though the browser loads those sections' code separately.
 */
export async function render(page: PageId): Promise<string> {
  const { prelude } = await prerender(<StrictMode>{pages[page]()}</StrictMode>);
  return new Response(prelude).text();
}
