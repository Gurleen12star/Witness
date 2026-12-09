import type { Check, SqlOutcome } from "@witness/shared";
import type { FromWorker, ToWorker } from "./sql.worker";

type SqlCheck = Extract<Check, { kind: "sql" }>;

/** A query that runs longer than this is stopped. */
const CHECK_MS = 4_000;
/** The first start loads PostgreSQL itself, about ten megabytes. */
const START_MS = 30_000;

/**
 * PostgreSQL in a worker, for SQL tasks. One database serves every run in a tab (each check
 * starts from an empty one). A query that never ends ends the worker, and the next run starts a
 * new one.
 */
export class SqlEngine {
  private worker: Worker | null = null;
  private ready: Promise<boolean> | null = null;
  private nextId = 1;

  /** Starts PostgreSQL ahead of the first run, so Run answers quickly. */
  warm() {
    void this.start();
  }

  private start(): Promise<boolean> {
    if (this.ready) return this.ready;
    this.ready = new Promise<boolean>((resolve) => {
      let worker: Worker;
      try {
        worker = new Worker(new URL("./sql.worker.ts", import.meta.url), { type: "module" });
      } catch {
        resolve(false);
        return;
      }
      this.worker = worker;
      const timer = setTimeout(() => resolve(false), START_MS);
      worker.addEventListener("error", () => {
        clearTimeout(timer);
        resolve(false);
      });
      const onReady = (event: MessageEvent<FromWorker>) => {
        if (event.data.type !== "ready") return;
        clearTimeout(timer);
        worker.removeEventListener("message", onReady);
        resolve(true);
      };
      worker.addEventListener("message", onReady);
    });
    return this.ready;
  }

  private stop() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }

  /** One outcome per check, in order. */
  async run(script: string, checks: readonly SqlCheck[]): Promise<SqlOutcome[]> {
    const outcomes: SqlOutcome[] = [];
    if (!(await this.start()) || !this.worker) {
      this.stop();
      return checks.map(() => ({
        ok: false,
        error: "PostgreSQL could not start in this browser.",
      }));
    }
    const worker = this.worker;
    const id = this.nextId++;
    await new Promise<void>((resolve) => {
      let timer: ReturnType<typeof setTimeout>;
      const finish = () => {
        clearTimeout(timer);
        worker.removeEventListener("message", onMessage);
        resolve();
      };
      const arm = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          this.stop();
          finish();
        }, CHECK_MS);
      };
      const onMessage = (event: MessageEvent<FromWorker>) => {
        const message = event.data;
        if (message.type !== "outcome" || message.id !== id) return;
        outcomes[message.index] = message.outcome;
        if (outcomes.length === checks.length && outcomes.every(Boolean)) finish();
        else arm();
      };
      worker.addEventListener("message", onMessage);
      arm();
      const job: ToWorker = { type: "run", id, script, checks: [...checks] };
      worker.postMessage(job);
    });
    return checks.map(
      (_, index) =>
        outcomes[index] ?? { ok: false, error: "Your query ran for too long, so it was stopped." },
    );
  }

  dispose() {
    this.stop();
  }
}
