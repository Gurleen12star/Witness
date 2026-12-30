import type { SolveCase } from "@witness/shared";

/**
 * More tests for the interview's problems, for the preview, where no server holds the hidden ones.
 * They're our own cases at the edges of the limits, not the hidden tests of the real site.
 */
export async function edgeCases(task: string): Promise<SolveCase[]> {
  const { default: all } = await import("./edge-cases.json");
  const cases = (all as unknown as Record<string, SolveCase[]>)[task] ?? [];
  return cases.map((entry, i) => ({ ...entry, label: `${EDGE}${String(i + 1)}` }));
}
export const EDGE = "Hidden test ";
