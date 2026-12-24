/// <reference lib="webworker" />
import { PGlite } from "@electric-sql/pglite";
import { answerSqlCheck, type Check, type SqlOutcome } from "@witness/shared";
import { serveDataFiles } from "../../../lib/data-file";

/**
 * PostgreSQL for SQL tasks, in the browser: real PostgreSQL compiled to WebAssembly, in a worker
 * of its own so a slow query never freezes the page (and can be ended if it never stops).
 */
type SqlCheck = Extract<Check, { kind: "sql" }>;
export type ToWorker = { type: "run"; id: number; script: string; checks: SqlCheck[] };
export type FromWorker =
  { type: "ready" } | { type: "outcome"; id: number; index: number; outcome: SqlOutcome };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const post = (message: FromWorker) => scope.postMessage(message);

serveDataFiles(scope);
const database = PGlite.create();
void database.then(() => post({ type: "ready" }));

scope.addEventListener("message", (event: MessageEvent<ToWorker>) => {
  const job = event.data;
  if (job.type !== "run") return;
  void (async () => {
    const pg = await database;
    for (const [index, check] of job.checks.entries()) {
      post({
        type: "outcome",
        id: job.id,
        index,
        outcome: await answerSqlCheck(pg, job.script, check),
      });
    }
  })();
});
