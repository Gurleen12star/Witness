import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createConnection, type Connection } from "mysql2/promise";
import { askRunner, runnerAt } from "./remote.js";
import type { Check, Files, SqlOutcome } from "@witness/shared";

type SqlCheck = Extract<Check, { kind: "sql" }>;

/**
 * Real MySQL for MySQL tasks. One server, started on first use and kept, with no network: it
 * listens on a socket only. Each check gets its own database and its own user who can see nothing
 * else, so one student's tables, users and settings never reach another's.
 */
export const MYSQL_LIMITS = { checkMs: 5_000, startMs: 40_000, parallel: 3, queue: 60 };

export class MysqlBusyError extends Error {
  constructor() {
    super("Grading is busy");
    this.name = "MysqlBusyError";
  }
}

let server: Promise<{ socket: string; child: ChildProcess } | null> | null = null;

const BINARY = process.env["WITNESS_MYSQLD"] ?? "mysqld";

async function start(): Promise<{ socket: string; child: ChildProcess } | null> {
  const root = process.env["WITNESS_MYSQL_DIR"] ?? join(tmpdir(), "witness-mysql");
  const data = join(root, "data");
  const socket = join(root, "mysql.sock");
  await mkdir(root, { recursive: true });
  const common = [
    "--no-defaults",
    `--datadir=${data}`,
    "--user=root",
    "--innodb-buffer-pool-size=32M",
    "--innodb-log-file-size=8M",
    "--performance-schema=OFF",
  ];
  if (!existsSync(join(data, "mysql.ibd"))) {
    await new Promise<void>((resolve) => {
      const init = spawn(BINARY, [...common, "--initialize-insecure"], { stdio: "ignore" });
      init.once("close", () => {
        resolve();
      });
      init.once("error", () => {
        resolve();
      });
    });
  }
  const child = spawn(
    BINARY,
    [
      ...common,
      "--skip-networking",
      "--mysqlx=OFF",
      "--skip-log-bin",
      "--log-bin-trust-function-creators=1",
      `--socket=${socket}`,
      `--pid-file=${join(root, "mysql.pid")}`,
      "--max-connections=40",
      "--sql-mode=ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION",
    ],
    { stdio: "ignore", detached: true },
  );
  child.unref();
  const began = Date.now();
  while (Date.now() - began < MYSQL_LIMITS.startMs) {
    try {
      const probe = await createConnection({ socketPath: socket, user: "root" });
      await probe.end();
      return { socket, child };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  child.kill("SIGKILL");
  return null;
}

const ready = () => (server ??= start());

/** For tests and shutdown. */
export async function stopMysql() {
  const running = server ? await server : null;
  server = null;
  running?.child.kill("SIGTERM");
}

let running = 0;
const waiting: (() => void)[] = [];
async function turn<T>(work: () => Promise<T>): Promise<T> {
  if (running >= MYSQL_LIMITS.parallel) {
    if (waiting.length >= MYSQL_LIMITS.queue) throw new MysqlBusyError();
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

/** The file a MySQL task asks the student to write. */
export const MYSQL_ENTRY = "answer.sql";
/** Where a lesson snippet keeps its SQL, so it can be told from PostgreSQL's. */
export const MYSQL_SNIPPET = "mysql.sql";

const plain = (cell: unknown): unknown => {
  if (cell === null || cell === undefined) return null;
  if (typeof cell === "bigint") return Number(cell);
  if (cell instanceof Date)
    return cell
      .toISOString()
      .slice(0, cell.getUTCHours() + cell.getUTCMinutes() + cell.getUTCSeconds() === 0 ? 10 : 19)
      .replace("T", " ");
  if (Buffer.isBuffer(cell)) return cell.toString("utf8");
  if (typeof cell === "object") return JSON.stringify(cell);
  return cell;
};

export function runMysql(files: Files, checks: readonly SqlCheck[]): Promise<SqlOutcome[]> {
  if (checks.length === 0) return Promise.resolve([]);
  const at = runnerAt();
  if (at) return askRunner<SqlOutcome[]>(at, { kind: "mysql", files, checks });
  return turn(() => runAll(files, checks));
}

async function runAll(files: Files, checks: readonly SqlCheck[]): Promise<SqlOutcome[]> {
  const host = await ready();
  if (!host) return checks.map(() => ({ ok: false, error: "The MySQL server could not start." }));
  const out: SqlOutcome[] = [];
  for (const check of checks)
    out.push(await answer(host.socket, files[MYSQL_ENTRY] ?? files[MYSQL_SNIPPET] ?? "", check));
  return out;
}

async function answer(socket: string, script: string, check: SqlCheck): Promise<SqlOutcome> {
  const id = randomBytes(6).toString("hex");
  const database = `w_${id}`;
  const user = `u_${id}`;
  const admin = await createConnection({ socketPath: socket, user: "root" });
  let student: Connection | null = null;
  try {
    await admin.query(`create database \`${database}\``);
    await admin.query(`create user '${user}'@'localhost' identified by ''`);
    await admin.query(`grant all privileges on \`${database}\`.* to '${user}'@'localhost'`);
    student = await createConnection({
      socketPath: socket,
      user,
      database,
      multipleStatements: true,
      rowsAsArray: true,
      decimalNumbers: true,
      dateStrings: true,
      supportBigNumbers: true,
      bigNumberStrings: false,
    });
    const exec = async (sql: string) => {
      if (!student) throw new Error("No connection");
      const [results, fields] = (await student.query({ sql, timeout: MYSQL_LIMITS.checkMs })) as [
        unknown,
        unknown,
      ];
      return { results, fields };
    };
    const lastRows = (ran: { results: unknown; fields: unknown }) => {
      if (
        Array.isArray(ran.fields) &&
        ran.fields.length > 0 &&
        Array.isArray(ran.fields[0] ?? [])
      ) {
        // Several statements: one entry for each.
        const sets = ran.results as unknown[];
        const defs = ran.fields as unknown[];
        for (let i = sets.length - 1; i >= 0; i -= 1) {
          if (Array.isArray(defs[i]) && Array.isArray(sets[i]))
            return {
              rows: sets[i] as unknown[][],
              columns: (defs[i] as { name: string }[]).map((f) => f.name),
            };
        }
        return null;
      }
      if (Array.isArray(ran.fields) && Array.isArray(ran.results))
        return {
          rows: ran.results as unknown[][],
          columns: (ran.fields as { name: string }[]).map((f) => f.name),
        };
      return null;
    };
    if (check.setup) await exec(check.setup);
    let found = script.trim() === "" ? null : lastRows(await exec(script));
    if (check.query) found = lastRows(await exec(check.query));
    if (!found) {
      return {
        ok: false,
        error:
          script.trim() === ""
            ? "answer.sql is empty. Write your SQL there."
            : "Your SQL ran, but it didn't return any rows. Did you write a SELECT?",
      };
    }
    return {
      ok: true,
      rows: found.rows.map((row) => row.map((cell) => plain(cell)) as never),
      columns: found.columns,
    };
  } catch (failure) {
    const text = failure instanceof Error ? failure.message : String(failure);
    return { ok: false, error: text.replace(/^[A-Za-z_]+: /, "") };
  } finally {
    await student?.end().catch(() => undefined);
    await admin.query(`drop database if exists \`${database}\``).catch(() => undefined);
    await admin.query(`drop user if exists '${user}'@'localhost'`).catch(() => undefined);
    await admin.end().catch(() => undefined);
  }
}
