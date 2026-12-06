import { StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { reportWebVitals } from "./lib/vitals";
import "./styles/index.css";

/** Starts a page: hydrates its prerendered HTML in production, renders from scratch in dev. */
export function boot(page: ReactNode) {
  const container = document.getElementById("root");
  if (!container) throw new Error("Root element #root not found");

  const app = <StrictMode>{page}</StrictMode>;
  // Production HTML is prerendered, so hydrate it. In development the root only holds a
  // placeholder comment, so render from scratch.
  if (container.firstElementChild) {
    hydrateRoot(container, app);
  } else {
    createRoot(container).render(app);
  }

  reportWebVitals(import.meta.env.VITE_VITALS_ENDPOINT);
}
