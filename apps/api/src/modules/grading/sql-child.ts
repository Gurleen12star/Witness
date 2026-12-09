import { PGlite } from "@electric-sql/pglite";
import { plainCell, type Check } from "@witness/shared";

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
export type SqlOutcomeWire = { ok: true; rows: unknown[][] } | { ok: false; error: string };

const message = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === "string" ? error : "SQL failed";

/** The rows of the last statement that returned any. */
const lastRows = (results: { rows: unknown[][]; fields: unknown[] }[]) => {
  for (let i = results.length - 1; i >= 0; i -= 1) {
    const result = results[i];
    if (result && result.fields.length > 0) return result.rows;
  }
  return null;
};

async function main() {
  const pg = await PGlite.create();
  const send = (value: SqlMessage) => process.send?.(value);
  process.on("disconnect", () => process.exit(0));
  // If the parent is gone or stuck, this process ends itself.
  const guard = setTimeout(() => process.exit(1), 60_000);
  guard.unref();
  send({ type: "ready" });

  process.once("message", (job: SqlJob) => {
    void (async () => {
      let index = 0;
      for (const check of job.checks) {
        let outcome: SqlOutcomeWire;
        try {
          await pg.exec("drop schema if exists public cascade; create schema public;");
          if (check.setup) await pg.exec(check.setup);
          const ran =
            job.script.trim() === "" ? [] : await pg.exec(job.script, { rowMode: "array" });
          let rows = lastRows(ran as { rows: unknown[][]; fields: unknown[] }[]);
          if (check.query) {
            const answer = await pg.query(check.query, [], { rowMode: "array" });
            rows = answer.rows as unknown[][];
          }
          outcome =
            rows === null
              ? {
                  ok: false,
                  error:
                    job.script.trim() === ""
                      ? "answer.sql is empty. Write your SQL there."
                      : "Your SQL ran, but it didn't return any rows. Did you write a SELECT?",
                }
              : { ok: true, rows: rows.map((row) => row.map(plainCell)) };
        } catch (failure) {
          outcome = { ok: false, error: message(failure) };
        }
        send({ type: "outcome", index, outcome });
        index += 1;
      }
      process.exit(0);
    })();
  });
}

void main();
