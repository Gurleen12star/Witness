import { createRoot } from "react-dom/client";
import { OfflineBar } from "./OfflineBar";

/** Beside the page rather than in it, so that no page has to know about it. */
export function mountOfflineBar() {
  const place = document.createElement("div");
  document.body.append(place);
  createRoot(place).render(<OfflineBar />);
}
