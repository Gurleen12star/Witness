import { StrictMode, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { App } from "./App";
import { ErrorBoundary } from "./components/errors/ErrorBoundary";
import { PageFallback } from "./components/errors/SectionFallback";
import { AuthPage } from "./features/auth/AuthPage";
import { ContinuePage } from "./features/auth/ContinuePage";
import { CampusPage } from "./features/campus/CampusPage";
import { LegalPage } from "./features/legal/LegalPage";
import { StartPage } from "./features/onboarding/StartPage";
import { WorkspacePage } from "./features/workspace/WorkspacePage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { DeskPage } from "./features/desk/DeskPage";
import { pageHref, pageMeta, type PageId } from "./config/site";
import { catalogPages } from "./features/catalog/catalog";
import { CatalogPage, type Linker } from "./features/catalog/CatalogPage";
import { pageFacts } from "./features/catalog/facts";
import { catalogData } from "./seo/catalog-data";
import { headTags, normalizeSiteUrl } from "./seo/head";

export { buildHeadTags, normalizeSiteUrl } from "./seo/head";

const pages: Record<PageId, () => ReactNode> = {
  home: () => <App />,
  auth: () => <AuthPage />,
  continue: () => <ContinuePage />,
  legal: () => <LegalPage />,
  start: () => <StartPage />,
  campus: () => <CampusPage />,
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

/** Pages of the app that search engines should list, besides the catalogue. */
export const indexedPaths = () =>
  Object.values(pageMeta).flatMap((meta) => (meta.indexed ? [meta.path] : []));

/**
 * The public pages about tracks and courses, ready to write: they need no script, so this is all
 * there is of them. `only` leaves out course pages where the files of a build are limited.
 */
export async function renderCatalog({
  siteUrl,
  only,
}: {
  siteUrl?: string | undefined;
  only?: "tracks";
}): Promise<{ path: string; html: string; head: string }[]> {
  const origin = normalizeSiteUrl(siteUrl);
  const pages = catalogPages().filter((page) => only !== "tracks" || page.kind !== "course");
  const built = new Set(pages.map((page) => page.path));
  const app = new Map(
    (Object.keys(pageMeta) as PageId[]).map((id) => [pageMeta[id].path, id] as const),
  );
  return Promise.all(
    pages.map(async (page) => {
      const up = "../".repeat(page.path.split("/").filter(Boolean).length);
      const link: Linker = (path) => {
        const id = app.get(path);
        if (id) return `${up}${pageHref(id)}`.replace(/\/\.\/$/, "/");
        return built.has(path) ? `${up}${path.slice(1)}${pageHref("legal").slice(6)}` : null;
      };
      const facts = await pageFacts(page);
      const { prelude } = await prerender(<CatalogPage page={page} link={link} {...facts} />);
      return {
        path: page.path,
        html: await new Response(prelude).text(),
        head: headTags({ ...page, indexed: true }, origin, catalogData(page, facts, origin)),
      };
    }),
  );
}
