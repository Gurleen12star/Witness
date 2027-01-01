import { StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot, type RootOptions } from "react-dom/client";
import { ErrorBoundary } from "./components/errors/ErrorBoundary";
import { PageFallback } from "./components/errors/SectionFallback";
import { reportError, watchUncaughtErrors } from "./lib/errors";
import { startOffline } from "./lib/offline";
import { reportWebVitals } from "./lib/vitals";
import "./styles/index.css";

/** React's own error callbacks: report each one, and keep React's console messages in dev. */
const errorOptions: RootOptions = {
  onUncaughtError(error) {
    reportError(error, { where: "react.uncaught" });
    if (import.meta.env.DEV) console.error(error);
  },
  onCaughtError(error) {
    // Error boundaries report these themselves; only show them while developing.
    if (import.meta.env.DEV) console.error(error);
  },
  onRecoverableError(error) {
    // Usually a hydration mismatch React fixed by rendering again on the client.
    reportError(error, { where: "react.recoverable" });
    if (import.meta.env.DEV) console.error(error);
  },
};

/** Starts a page: hydrates its prerendered HTML in production, renders from scratch in dev. */
export function boot(page: ReactNode) {
  const container = document.getElementById("root");
  if (!container) throw new Error("Root element #root not found");

  watchUncaughtErrors();

  const app = (
    <StrictMode>
      <ErrorBoundary where="page" fallback={<PageFallback />}>
        {page}
      </ErrorBoundary>
    </StrictMode>
  );
  // Production HTML is prerendered, so hydrate it. In development the root only holds a
  // placeholder comment, so render from scratch.
  if (container.firstElementChild) {
    hydrateRoot(container, app, errorOptions);
  } else {
    createRoot(container, errorOptions).render(app);
  }

  reportWebVitals(import.meta.env.VITE_VITALS_ENDPOINT);
  startOffline();
  // Its code comes only when the connection goes, and by then it has to be here: so a moment later.
  setTimeout(() => {
    void import("./features/offline/mount").then(
      ({ mountOfflineBar }) => mountOfflineBar(),
      () => undefined,
    );
  }, 4000);
}
