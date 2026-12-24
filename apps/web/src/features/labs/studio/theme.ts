import { useSyncExternalStore } from "react";
import { readAppliedTheme, subscribeToTheme } from "@/lib/theme";

/** Canvas drawings can't read the page's colour tokens, so they get the few they need from here. */
export function useInk() {
  const theme = useSyncExternalStore(subscribeToTheme, readAppliedTheme, () => "light" as const);
  return theme === "dark"
    ? { theme, ink: "#f5f5f5", muted: "#a1a1a1", line: "#3a3a3a", paper: "#000000" }
    : { theme, ink: "#0a0a0a", muted: "#5c5c5a", line: "#c9c9c6", paper: "#ffffff" };
}
