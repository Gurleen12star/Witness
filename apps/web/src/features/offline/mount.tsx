import { createRoot } from "react-dom/client";
import { startOffline } from "@/lib/offline";
import { OfflineBar } from "./OfflineBar";

/** Starts the service worker, and puts the bar beside the page, so that no page has to know of it. */
export function goOffline() {
  startOffline();
  const place = document.createElement("div");
  document.body.append(place);
  createRoot(place).render(<OfflineBar />);
}
