import type { Check, Files, NativeLanguage } from "@witness/shared";

type SqlCheck = Extract<Check, { kind: "sql" }>;

/**
 * Students' programs run in a container of their own in production: one with no database, no keys
 * and no way out to the internet (see src/runner.ts). This is the API's side of it. Without
 * RUNNER_URL, as in development and in tests, programs run here instead.
 */
export type RunnerJob =
  | { kind: "native"; files: Files; checks: readonly Check[]; language: NativeLanguage }
  | { kind: "mysql"; files: Files; checks: readonly SqlCheck[] };

/** A build, a start and every check of the longest task fit in this. */
const TIMEOUT_MS = 110_000;

export const runnerAt = () => process.env["RUNNER_URL"]?.replace(/\/+$/, "");

/** Thrown when the runner has too much to do, so that the student is asked to wait a little. */
export class RunnerBusyError extends Error {
  constructor() {
    super("Grading is busy");
    this.name = "RunnerBusyError";
  }
}

export async function askRunner<T>(at: string, job: RunnerJob): Promise<T> {
  const response = await fetch(`${at}/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env["RUNNER_TOKEN"] ?? ""}`,
    },
    body: JSON.stringify(job),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 429) throw new RunnerBusyError();
  if (!response.ok) throw new Error(`The runner failed (${String(response.status)})`);
  return (await response.json()) as T;
}
