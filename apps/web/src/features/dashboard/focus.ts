import { useEffect } from "react";
import { headingFocus } from "./model";

/** Focuses the tab's heading after the student moved to it (not on the first load). */
export function useHeadingFocus() {
  useEffect(() => {
    if (!headingFocus.pending) return;
    headingFocus.pending = false;
    document.getElementById("tab-title")?.focus({ preventScroll: true });
  }, []);
}
