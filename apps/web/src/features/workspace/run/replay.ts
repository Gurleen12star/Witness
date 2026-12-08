import type { Check, CheckResult } from "@witness/shared";
import type { LogLine, RunResult, Step } from "./runner";

/** What the console showed after a step: everything printed before the next one. */
export function printedBy(result: RunResult, step: number): LogLine[] {
  const printed = result.logs.filter((line) => !line.uncaught);
  const next = result.steps[step + 1];
  const count = next ? next.o : printed.length;
  return printed.slice(0, count);
}

/** The page as it was at a step: the latest snapshot taken at or before it. */
export function pageAt(steps: readonly Step[], step: number): string | null {
  for (let index = Math.min(step, steps.length - 1); index >= 0; index -= 1) {
    const snapshot = steps[index]?.d;
    if (snapshot !== undefined) return snapshot;
  }
  return null;
}

/** Variables that changed at this step, compared with the one before. */
export function changedAt(steps: readonly Step[], step: number): Set<string> {
  const now = steps[step]?.v ?? {};
  const before = steps[step - 1]?.v ?? {};
  return new Set(Object.keys(now).filter((name) => now[name] !== before[name]));
}

export type Difference = { step: number; why: string };

/**
 * Where the run went wrong, so replay can jump there: the line of an error it didn't catch, or the
 * step that printed the first line that differs from what a test expected.
 */
export function findDifference(result: RunResult, checks: readonly Check[]): Difference | null {
  const { steps } = result;
  if (steps.length === 0) return null;

  const crash = result.logs.find((line) => line.uncaught && line.at);
  if (crash?.at) {
    const at = crash.at;
    for (let index = steps.length - 1; index >= 0; index -= 1) {
      const step = steps[index];
      if (step && step.f === at.f && step.l === at.l) return { step: index, why: crash.text };
    }
  }

  const output = checks.find(
    (check): check is Extract<Check, { kind: "output" }> => check.kind === "output",
  );
  if (output) {
    const printed = result.logs
      .filter((line) => !line.uncaught && line.level === "log")
      .map((line) => line.text.trimEnd());
    const expected = output.expected.map((line) => line.trimEnd());
    const first = expected.findIndex((line, index) => printed[index] !== line);
    const missing = first === -1 && printed.length > expected.length ? expected.length : first;
    if (missing !== -1) {
      // The step that printed line `missing` is the last one before the count passes it.
      const index = steps.findIndex(
        (step, position) => step.o <= missing && (steps[position + 1]?.o ?? Infinity) > missing,
      );
      const got = printed[missing];
      const want = expected[missing];
      return {
        step: index === -1 ? steps.length - 1 : index,
        why:
          got === undefined
            ? `Line ${missing + 1} should print "${want}", but nothing more was printed.`
            : want === undefined
              ? `Nothing more should be printed, but line ${missing + 1} printed "${got}".`
              : `Line ${missing + 1} printed "${got}" where "${want}" was expected.`,
      };
    }
  }
  return null;
}

/** The first failed check, said plainly, for when replay can't point at a line. */
export function firstFailure(results: readonly CheckResult[]): string | null {
  const failed = results.find((result) => !result.passed && !result.hidden);
  if (!failed) return null;
  return failed.expected !== undefined
    ? `${failed.label}: expected ${failed.expected}, got ${failed.got ?? "nothing"}.`
    : failed.label;
}
