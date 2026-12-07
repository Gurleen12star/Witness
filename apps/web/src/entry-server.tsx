import { StrictMode, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { App } from "./App";
import { ErrorBoundary } from "./components/errors/ErrorBoundary";
import { PageFallback } from "./components/errors/SectionFallback";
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
  // The same tree the browser hydrates, boundary included, so the two always match.
  const { prelude } = await prerender(
    <StrictMode>
      <ErrorBoundary where="page" fallback={<PageFallback />}>
        {pages[page]()}
      </ErrorBoundary>
    </StrictMode>,
  );
  return new Response(prelude).text();
}
