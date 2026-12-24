import { PGlite } from "@electric-sql/pglite";
import { answerSqlCheck, type Check, type SqlOutcome } from "@witness/shared";

/**
 * One PostgreSQL, for one submission, in its own process. It is real PostgreSQL (PGlite, which is
 * PostgreSQL compiled to WebAssembly), so the SQL a student writes here is the SQL that works on
 * a real server. The process starts, warms up, waits for a single job, answers it, and exits: no
 * submission ever sees another's tables, roles or settings. The parent watches the clock and the
 * memory and ends this process if a query runs away.
 */
type SqlCheck = Extract<Check, { kind: "sql" }>;
export type SqlJob = { type: "job"; script: string; checks: SqlCheck[] };
export type SqlMessage =
  { type: "ready" } | { type: "outcome"; index: number; outcome: SqlOutcomeWire };
export type SqlOutcomeWire = SqlOutcome;

/** Longer than the parent ever waits for one job's checks. */
const GUARD_MS = 5 * 60_000;

async function main() {
  const pg = await PGlite.create();
  const send = (value: SqlMessage) => process.send?.(value);
  process.on("disconnect", () => process.exit(0));
  send({ type: "ready" });

  process.once("message", (job: SqlJob) => {
    // If the parent is stuck, this process ends itself. The time runs from the job, not from the
    // start: a process may wait an hour for its first student.
    setTimeout(() => process.exit(1), GUARD_MS).unref();
    void (async () => {
      let index = 0;
      for (const check of job.checks) {
        const outcome = await answerSqlCheck(pg, job.script, check);
        send({ type: "outcome", index, outcome });
        index += 1;
      }
      process.exit(0);
    })();
  });
}

void main();
