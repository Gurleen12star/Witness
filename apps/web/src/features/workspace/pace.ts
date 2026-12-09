import type { ModulePace } from "@witness/shared";

/** How a course is taken, in a few words (nothing for the usual way). */
export function paceLabel(pace: ModulePace | undefined): string | null {
  if (pace === "fast") return "Fast track";
  if (pace === "check") return "Short check";
  return null;
}
