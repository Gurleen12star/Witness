import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import type { Check, CheckResult, Files, RunLanguage } from "@witness/shared";
import { isEngineLanguage, isNativeLanguage, judgeSql, runEngine } from "@witness/shared";
import type { Grader } from "./grader.js";
import { runSql } from "./sql-runner.js";
import { runMysql } from "./native/mysql.js";
import { runNative } from "./native/run.js";

type Job = {
  id: number;
  files: Files;
  checks: Check[];
  language: RunLanguage | undefined;
  resolve: (results: CheckResult[]) => void;
  reject: (error: Error) => void;
};

type Slot = { worker: Worker; job: Job | null; timer: NodeJS.Timeout | null; retired: boolean };

export type PoolOptions = {
  /** Workers grading at once. Defaults to the cores less one, between 1 and 4. */
  size?: number;
  /** A submission that takes longer is stopped and its worker replaced. */
  timeoutMs?: number;
  /** Submissions waiting beyond this are refused, so a burst can't build an endless queue. */
  maxQueue?: number;
};

export class GraderBusyError extends Error {
  constructor() {
    super("Grading is busy");
    this.name = "GraderBusyError";
  }
}

/** The worker's file: compiled JavaScript in production, TypeScript (through tsx) in development. */
function spawn(): Worker {
  const typescript = import.meta.url.endsWith(".ts");
  const file = new URL(typescript ? "./worker.ts" : "./worker.js", import.meta.url);
  return new Worker(file, {
    ...(typescript ? { execArgv: ["--import", "tsx"] } : {}),
    // Each worker has its own small heap: a submission can't take the server's memory.
    resourceLimits: { maxOldGenerationSizeMb: 128, maxYoungGenerationSizeMb: 32 },
  });
}

/**
 * Grades on worker threads, so student code never runs on the thread that answers requests.
 * A submission that overruns its time is stopped by ending its worker; a new one takes its place.
 */
export function createWorkerGrader({
  size,
  timeoutMs = 10_000,
  maxQueue = 200,
}: PoolOptions = {}): Grader & { close(): Promise<void> } {
  const count = size ?? Math.min(4, Math.max(1, availableParallelism() - 1));
  const queue: Job[] = [];
  let nextId = 1;
  let closed = false;

  const finish = (slot: Slot) => {
    if (slot.timer) clearTimeout(slot.timer);
    slot.timer = null;
    slot.job = null;
    pump();
  };

  const start = (): Slot => {
    const slot: Slot = { worker: spawn(), job: null, timer: null, retired: false };
    slot.worker.on(
      "message",
      (message: { id: number; results?: CheckResult[]; error?: string }) => {
        const job = slot.job;
        if (!job || message.id !== job.id) return;
        if (message.results) job.resolve(message.results);
        else job.reject(new Error(message.error ?? "Grading failed"));
        finish(slot);
      },
    );
    const replace = (reason: string) => {
      if (slot.retired) return;
      slot.retired = true;
      const job = slot.job;
      if (job) job.reject(new Error(reason));
      if (slot.timer) clearTimeout(slot.timer);
      const index = slots.indexOf(slot);
      if (!closed && index !== -1) slots[index] = start();
      pump();
    };
    slot.worker.on("error", () => {
      replace("The grader stopped");
    });
    slot.worker.on("exit", (code) => {
      if (code !== 0 && !closed) replace("The grader stopped");
    });
    slot.worker.unref();
    return slot;
  };

  const slots: Slot[] = Array.from({ length: count }, start);

  function pump() {
    for (const slot of slots) {
      if (slot.job || queue.length === 0) continue;
      const job = queue.shift();
      if (!job) return;
      slot.job = job;
      slot.timer = setTimeout(() => {
        // Out of time: everything still waiting on this submission fails as too slow.
        job.resolve(
          job.checks.map((check) => ({
            label: check.label,
            passed: false,
            got: "error: Your code ran for too long, so it was stopped.",
          })),
        );
        // The worker is stuck in the student's code: a new one takes its place straight away.
        slot.job = null;
        slot.retired = true;
        void slot.worker.terminate();
        const index = slots.indexOf(slot);
        if (!closed && index !== -1) slots[index] = start();
        pump();
      }, timeoutMs);
      slot.worker.postMessage({
        id: job.id,
        files: job.files,
        checks: job.checks,
        language: job.language,
      });
    }
  }

  const onWorker = (files: Files, checks: readonly Check[], language: RunLanguage | undefined) =>
    new Promise<CheckResult[]>((resolve, reject) => {
      queue.push({
        id: nextId++,
        files,
        checks: [...checks],
        language,
        resolve,
        reject,
      });
      pump();
    });

  return {
    async grade(files, checks, language) {
      if (closed) throw new Error("The grader is closed");
      if (queue.length >= maxQueue) throw new GraderBusyError();
      // Programs in Python, Java, Go and C# run in their own sandboxed processes.
      // A sheet, DAX and a terminal are plain functions with limits of their own.
      if (language && isEngineLanguage(language)) return runEngine(files, checks, language).results;
      if (language && isNativeLanguage(language))
        return (await runNative(files, checks, language)).results;
      // PostgreSQL checks run in a process of their own, one engine for each submission; the
      // rest go to a worker thread. Each result goes back to where its check was.
      const sqlChecks = checks.filter((check) => check.kind === "sql");
      if (sqlChecks.length === 0) return onWorker(files, checks, language);
      const others = checks.filter((check) => check.kind !== "sql");
      const [outcomes, rest] = await Promise.all([
        language === "mysql" ? runMysql(files, sqlChecks) : runSql(files, sqlChecks),
        others.length > 0 ? onWorker(files, others, language) : Promise.resolve([]),
      ]);
      let sqlAt = 0;
      let restAt = 0;
      return checks.map((check) => {
        if (check.kind !== "sql") return rest[restAt++] as CheckResult;
        const outcome = outcomes[sqlAt++] ?? { ok: false as const, error: "No result" };
        return judgeSql(check, outcome);
      });
    },
    async close() {
      closed = true;
      for (const job of queue.splice(0)) job.reject(new Error("The grader is closed"));
      await Promise.all(slots.map((slot) => slot.worker.terminate()));
    },
  };
}
