import { fork, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import type { Check, Files } from "@witness/shared";
import type { SqlJob, SqlMessage, SqlOutcomeWire } from "./sql-child.js";

type SqlCheck = Extract<Check, { kind: "sql" }>;

export const SQL_LIMITS = {
  /**
   * The processor time a check may use. Waiting for a busy server isn't the student's fault, so
   * it doesn't count here.
   */
  checkMs: 4_000,
  /** From the start of a check to its answer, however busy the server is. */
  wallMs: 15_000,
  /** The child process, in all: PostgreSQL's memory, and what a query builds. */
  memoryBytes: 1_000 * 1024 * 1024,
  /** PostgreSQL at rest takes about half a gigabyte, so only this many run at once; the rest wait. */
  parallel: 2,
  /** Waiting submissions beyond this are refused. */
  queue: 60,
  /** How often the memory is looked at. */
  watchMs: 40,
};

/** The file a SQL task asks the student to write. */
export const SQL_ENTRY = "answer.sql";

/** A child process that has started its PostgreSQL and is waiting for a job. */
type Warm = { child: ChildProcess; ready: Promise<boolean> };

function spawn(): Warm {
  const typescript = import.meta.url.endsWith(".ts");
  const file = new URL(typescript ? "./sql-child.ts" : "./sql-child.js", import.meta.url);
  const child = fork(file, [], {
    execArgv: typescript ? ["--import", "tsx"] : [],
    serialization: "advanced",
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  child.unref();
  const ready = new Promise<boolean>((resolve) => {
    const onMessage = (message: SqlMessage) => {
      if (message.type === "ready") resolve(true);
    };
    child.on("message", onMessage);
    child.once("exit", () => {
      resolve(false);
    });
    child.once("error", () => {
      resolve(false);
    });
  });
  return { child, ready };
}

/** The process's memory in use, in bytes; null where it can't be read. */
function memoryOf(pid: number): number | null {
  try {
    const status = readFileSync(`/proc/${pid}/status`, "utf8");
    const match = /VmRSS:\s+(\d+)\s+kB/.exec(status);
    return match?.[1] ? Number(match[1]) * 1024 : null;
  } catch {
    try {
      const kb = Number(
        execFileSync("ps", ["-o", "rss=", "-p", String(pid)], { encoding: "utf8" }),
      );
      return Number.isFinite(kb) ? kb * 1024 : null;
    } catch {
      return null;
    }
  }
}

/** The processor time the process has used, in milliseconds; null where it can't be read. */
function cpuOf(pid: number): number | null {
  try {
    // After the name in brackets: field 14 is the time in the program, 15 the time in the system,
    // both in ticks of a hundredth of a second.
    const stat = readFileSync(`/proc/${String(pid)}/stat`, "utf8");
    const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const ticks = Number(fields[11]) + Number(fields[12]);
    return Number.isFinite(ticks) ? ticks * 10 : null;
  } catch {
    return null;
  }
}

let warm: Warm | null = null;
const prepare = () => {
  if (process.env["SQL_WARM"] === "0") return;
  warm ??= spawn();
};

/** The process kept warm, if it's still alive: the system may have ended it while it waited. */
function takeWarm(): Warm | null {
  const taken = warm;
  warm = null;
  return taken && taken.child.exitCode === null && taken.child.signalCode === null ? taken : null;
}

let running = 0;
const waiting: (() => void)[] = [];

export class SqlBusyError extends Error {
  constructor() {
    super("Grading is busy");
    this.name = "SqlBusyError";
  }
}

/** At most `parallel` submissions run at once; a few more wait their turn. */
async function turn<T>(work: () => Promise<T>): Promise<T> {
  if (running >= SQL_LIMITS.parallel) {
    if (waiting.length >= SQL_LIMITS.queue) throw new SqlBusyError();
    await new Promise<void>((resolve) => waiting.push(resolve));
  } else running += 1;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}

/**
 * Runs SQL checks against the student's script. Answers one outcome for each check, in order. A
 * query that runs too long or takes too much memory ends its process and fails the checks that
 * hadn't answered yet; nothing else is affected.
 */
export function runSql(files: Files, checks: readonly SqlCheck[]): Promise<SqlOutcomeWire[]> {
  return checks.length === 0 ? Promise.resolve([]) : turn(() => runOne(files, checks));
}

async function runOne(files: Files, checks: readonly SqlCheck[]): Promise<SqlOutcomeWire[]> {
  const outcomes: (SqlOutcomeWire | undefined)[] = checks.map(() => undefined);
  const taken = takeWarm() ?? spawn();
  prepare(); // the next submission's PostgreSQL warms up while this one runs
  const { child } = taken;

  await new Promise<void>((resolve) => {
    let finished = false;
    let clock: NodeJS.Timeout | undefined;
    let watch: NodeJS.Timeout | undefined;
    const finish = (reason: string | null) => {
      if (finished) return;
      finished = true;
      if (clock) clearTimeout(clock);
      if (watch) clearInterval(watch);
      child.removeAllListeners("message");
      if (child.exitCode === null) child.kill("SIGKILL");
      for (let i = 0; i < outcomes.length; i += 1)
        outcomes[i] ??= {
          ok: false,
          error: reason ?? "The SQL engine stopped before it answered.",
        };
      resolve();
    };
    const TOO_LONG = "Your query ran for too long, so it was stopped.";
    let cpuAtStart: number | null = null;
    const startClock = () => {
      if (clock) clearTimeout(clock);
      cpuAtStart = child.pid === undefined ? null : cpuOf(child.pid);
      clock = setTimeout(
        () => {
          finish(TOO_LONG);
        },
        cpuAtStart === null ? SQL_LIMITS.checkMs : SQL_LIMITS.wallMs,
      );
    };

    void taken.ready.then((ok) => {
      if (finished) return;
      if (!ok) {
        finish("The SQL engine could not start.");
        return;
      }
      child.on("message", (message: SqlMessage) => {
        if (message.type !== "outcome") return;
        outcomes[message.index] = message.outcome;
        if (outcomes.every((outcome) => outcome !== undefined)) finish(null);
        else startClock();
      });
      child.once("exit", () => {
        finish(null);
      });
      startClock();
      watch = setInterval(() => {
        if (child.pid === undefined) return;
        const used = memoryOf(child.pid);
        if (used !== null && used > SQL_LIMITS.memoryBytes)
          finish("Your query used too much memory, so it was stopped.");
        const cpu = cpuAtStart === null ? null : cpuOf(child.pid);
        if (cpu !== null && cpuAtStart !== null && cpu - cpuAtStart > SQL_LIMITS.checkMs)
          finish(TOO_LONG);
      }, SQL_LIMITS.watchMs);
      const job: SqlJob = {
        type: "job",
        script: files[SQL_ENTRY] ?? "",
        checks: [...checks],
      };
      child.send(job);
    });
  });
  return outcomes.map((outcome) => outcome ?? { ok: false, error: "No result" });
}

/** For tests: the process kept warm. */
export const sqlWarm = (): ChildProcess | null => warm?.child ?? null;

/** For tests and shutdown: ends the process kept warm. */
export function stopSqlWarm() {
  warm?.child.kill("SIGKILL");
  warm = null;
}
