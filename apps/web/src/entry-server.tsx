import { StrictMode, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { App } from "./App";
import { ErrorBoundary } from "./components/errors/ErrorBoundary";
import { PageFallback } from "./components/errors/SectionFallback";
import { AuthPage } from "./features/auth/AuthPage";
import { ContinuePage } from "./features/auth/ContinuePage";
import { LegalPage } from "./features/legal/LegalPage";
import { StartPage } from "./features/onboarding/StartPage";
import { WorkspacePage } from "./features/workspace/WorkspacePage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { DeskPage } from "./features/desk/DeskPage";
import type { PageId } from "./config/site";

export { buildHeadTags, normalizeSiteUrl } from "./seo/head";

const pages: Record<PageId, () => ReactNode> = {
  home: () => <App />,
  auth: () => <AuthPage />,
  continue: () => <ContinuePage />,
  legal: () => <LegalPage />,
  start: () => <StartPage />,
  learn: () => <WorkspacePage />,
  dashboard: () => <DashboardPage />,
  ai: () => <DeskPage track="ai_ml" />,
  data: () => <DeskPage track="data_science" />,
  fundamentals: () => <DeskPage track="fundamentals" />,
  dsa: () => <DeskPage track="dsa" />,
  hft: () => <DeskPage track="hft" />,
};

/** The same tree the browser hydrates, boundary included, so the two always match. */
const tree = (page: PageId) => (
  <StrictMode>
    <ErrorBoundary where="page" fallback={<PageFallback />}>
      {pages[page]()}
    </ErrorBoundary>
  </StrictMode>
);

/**
 * Renders a page to HTML at build time (see scripts/prerender.mjs). React's static prerender
 * waits for every lazily loaded section, so the HTML holds the whole page even though the
 * browser loads those sections' code separately.
 *
 * By default React moves any Suspense boundary over about a kilobyte to the end of the HTML,
 * hidden, with an inline script to put it back, so a streamed page can show in stages. A static
 * page gains nothing from that, and without JavaScript (or under a strict Content-Security-Policy)
 * those sections would stay hidden. An unlimited chunk size keeps every section in place.
 */
export async function render(page: PageId): Promise<string> {
  const { prelude } = await prerender(tree(page), {
    progressiveChunkSize: Number.POSITIVE_INFINITY,
  });
  return new Response(prelude).text();
}
