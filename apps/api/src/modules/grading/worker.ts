import { parentPort } from "node:worker_threads";
import type { Check, Files } from "@witness/shared";
import { quickjsGrader } from "./grader.js";

/** A grading worker: one submission at a time, off the server's main thread. */
type Job = { id: number; files: Files; checks: Check[] };

parentPort?.on("message", (job: Job) => {
  quickjsGrader.grade(job.files, job.checks).then(
    (results) => parentPort?.postMessage({ id: job.id, results }),
    (error: unknown) =>
      parentPort?.postMessage({
        id: job.id,
        error: error instanceof Error ? error.message : "Grading failed",
      }),
  );
});
