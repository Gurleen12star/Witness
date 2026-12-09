/**
 * Honest-work signals. The browser notes moments that don't look like a student writing their
 * own code; the server keeps them. In tasks they never cost points: they're shown to the student
 * and, as a count, to their college. In tests, leaving the tab twice submits the test.
 */
export const INTEGRITY_KINDS = [
  "paste_blocked",
  "drop_blocked",
  "tab_hidden",
  "window_blur",
  "fullscreen_exit",
  "devtools",
  "burst",
  "copy_out",
] as const;

export type IntegrityKind = (typeof INTEGRITY_KINDS)[number];
export type IntegritySummary = Record<IntegrityKind, number>;

export const emptyIntegrity = (): IntegritySummary => ({
  paste_blocked: 0,
  drop_blocked: 0,
  tab_hidden: 0,
  window_blur: 0,
  fullscreen_exit: 0,
  devtools: 0,
  burst: 0,
  copy_out: 0,
});

export const isIntegrityKind = (value: unknown): value is IntegrityKind =>
  typeof value === "string" && (INTEGRITY_KINDS as readonly string[]).includes(value);

/** What each signal is, in the words a student sees, and how much it weighs in the report. */
export const INTEGRITY_INFO: Record<IntegrityKind, { label: string; weight: number }> = {
  paste_blocked: { label: "Pasting was tried", weight: 2 },
  drop_blocked: { label: "Dropping text in was tried", weight: 2 },
  tab_hidden: { label: "You left the tab", weight: 2 },
  window_blur: { label: "You switched to another window", weight: 1 },
  fullscreen_exit: { label: "You left full screen", weight: 2 },
  devtools: { label: "Developer tools looked open", weight: 1 },
  burst: { label: "A large block of code appeared at once", weight: 3 },
  copy_out: { label: "The task text was copied out", weight: 1 },
};

export type IntegrityReport = {
  level: "clean" | "noted" | "review";
  score: number;
  /** The signals that happened, most weighty first. */
  lines: { kind: IntegrityKind; label: string; count: number }[];
  /** One sentence for the student. */
  message: string;
};

/** Adds counts up from a list of events. */
export function summariseIntegrity(kinds: readonly string[]): IntegritySummary {
  const summary = emptyIntegrity();
  for (const kind of kinds) if (isIntegrityKind(kind)) summary[kind] += 1;
  return summary;
}

/** Reads a stored summary, tolerating missing or unknown keys. */
export function readIntegrity(value: unknown): IntegritySummary {
  const summary = emptyIntegrity();
  if (!value || typeof value !== "object") return summary;
  for (const kind of INTEGRITY_KINDS) {
    const count = (value as Record<string, unknown>)[kind];
    if (typeof count === "number" && Number.isFinite(count) && count > 0)
      summary[kind] = Math.min(10_000, Math.floor(count));
  }
  return summary;
}

export const REVIEW_AT = 8;

export function integrityReport(summary: IntegritySummary): IntegrityReport {
  const lines = INTEGRITY_KINDS.filter((kind) => summary[kind] > 0)
    .map((kind) => ({ kind, label: INTEGRITY_INFO[kind].label, count: summary[kind] }))
    .sort((a, b) => INTEGRITY_INFO[b.kind].weight - INTEGRITY_INFO[a.kind].weight);
  const score = lines.reduce((sum, line) => sum + INTEGRITY_INFO[line.kind].weight * line.count, 0);
  if (score === 0)
    return {
      level: "clean",
      score,
      lines,
      message: "Nothing unusual. This looks like your own work.",
    };
  if (score < REVIEW_AT)
    return {
      level: "noted",
      score,
      lines,
      message: "A few things were noted. Nothing is taken off your points for them.",
    };
  return {
    level: "review",
    score,
    lines,
    message: "Several things were noted. Your college may look at this together with your answer.",
  };
}

/** "4m 12s", "1h 03m", or "under a minute" for short times. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return total === 0 ? "0s" : `${total}s`;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

/** Longest a single task's time may be, so a forgotten tab can't record days. */
export const MAX_TASK_SECONDS = 4 * 60 * 60;
