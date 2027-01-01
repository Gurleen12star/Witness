import { spawn, spawnSync } from "node:child_process";
import { chown, readdir } from "node:fs/promises";
import { join } from "node:path";

/**
 * Runs a program the student wrote. Each run gets its own folder and a scrubbed environment, a
 * clock, a cap on what it may print, and (where the machine allows it) no network. A run that
 * overruns is ended together with everything it started.
 *
 * This is one layer. In production these programs run in a container of their own, with no
 * secrets and no way out (see `deploy/runner.Dockerfile`), so they have nothing to reach.
 */
export type Outcome = {
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  /** Printed more than allowed, and was stopped. */
  truncated: boolean;
};

export type RunOptions = {
  cwd: string;
  stdin?: string;
  timeoutMs: number;
  /** The most it may print, in bytes. */
  maxOutput?: number;
  env?: Record<string, string>;
  /** Allow the network (for nothing a student runs: installing a tool at build time only). */
  network?: boolean;
  /** Virtual memory ceiling in megabytes; for runtimes that reserve a lot (Java, .NET), leave off. */
  memoryMb?: number;
  /** The most one file it writes may hold. Builds need more room than a student program. */
  fileMb?: number | null;
};

/**
 * In the runner's container the server is root and students' programs are somebody with no rights
 * (WITNESS_RUN_UID), so a program can't read what the server holds in its memory or environment.
 * That user needs a real home: .NET keeps its locks there.
 */
function runAs(): number | null {
  const id = Number(process.env["WITNESS_RUN_UID"]);
  return process.getuid?.() === 0 && Number.isInteger(id) && id > 0 ? id : null;
}
/** Put before a command, gives up root's rights for good: the network goes first, as root. */
function drop(): string[] {
  const id = runAs();
  return id === null
    ? []
    : ["setpriv", `--reuid=${id}`, `--regid=${id}`, "--clear-groups", "--no-new-privs", "--"];
}
/** Gives a run's folder, and all in it, to whoever the program will run as. */
export async function own(dir: string): Promise<void> {
  const id = runAs();
  if (id === null) return;
  await chown(dir, id, id);
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true }))
    await chown(join(entry.parentPath, entry.name), id, id);
}

let namespaces: boolean | null = null;
/** Whether this machine lets a process be started with no network. Looked at once. */
function canIsolateNetwork(): boolean {
  namespaces ??= (() => {
    if (process.env["WITNESS_SANDBOX_NET"] === "off") return false;
    try {
      return spawnSync("unshare", ["-n", "true"], { timeout: 3_000 }).status === 0;
    } catch {
      return false;
    }
  })();
  return namespaces;
}

const PATH = "/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin:/usr/lib/dotnet";

/** The environment a student's program sees: nothing of the server's. */
export function cleanEnv(cwd: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    PATH,
    HOME: cwd,
    TMPDIR: `${cwd}/.tmp`,
    LANG: "C.UTF-8",
    LC_ALL: "C.UTF-8",
    ...extra,
  };
}

export function run(command: string, args: string[], options: RunOptions): Promise<Outcome> {
  const limits = [
    options.fileMb === null ? "" : `ulimit -f ${(options.fileMb ?? 20) * 1024}`, // the biggest file it may write
    "ulimit -u 1024", // processes: no fork bombs
    options.memoryMb ? `ulimit -v ${options.memoryMb * 1024}` : "",
  ]
    .filter(Boolean)
    .join("; ");
  const wrapped = !options.network && canIsolateNetwork() ? ["unshare", "-n", "--"] : [];
  const line = `${limits}; exec ${[...wrapped, ...drop(), command, ...args].map(quote).join(" ")}`;
  const child = spawn("bash", ["-c", line], {
    cwd: options.cwd,
    env: cleanEnv(options.cwd, options.env),
    detached: true,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const max = options.maxOutput ?? 64 * 1024;
  let stdout = "";
  let stderr = "";
  let truncated = false;
  let timedOut = false;
  const kill = () => {
    try {
      if (child.pid) process.kill(-child.pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  };
  return new Promise((resolve) => {
    const clock = setTimeout(() => {
      timedOut = true;
      kill();
    }, options.timeoutMs);
    const take = (into: "out" | "err") => (chunk: Buffer) => {
      if (into === "out" ? stdout.length >= max : stderr.length >= max) {
        truncated = true;
        kill();
        return;
      }
      if (into === "out") stdout += chunk.toString("utf8");
      else stderr += chunk.toString("utf8");
    };
    child.stdout.on("data", take("out"));
    child.stderr.on("data", take("err"));
    child.stdin.on("error", () => undefined);
    child.stdin.end(options.stdin ?? "");
    child.once("error", () => {
      clearTimeout(clock);
      resolve({ code: null, stdout, stderr: stderr || "Could not start.", timedOut, truncated });
    });
    child.once("close", (code) => {
      clearTimeout(clock);
      kill();
      resolve({ code, stdout, stderr, timedOut, truncated });
    });
  });
}

/** Inside a fresh network namespace the loopback is down: this brings it up (no `ip` needed). */
const LOOPBACK = `python3 -c "import fcntl,socket,struct;s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);fcntl.ioctl(s,0x8914,struct.pack('16sH14x',b'lo',0x41))" 2>/dev/null;`;

const quote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`;

/** A long-lived program that answers one JSON line with one JSON line (the server harnesses). */
export type Conversation = {
  ask(line: string, timeoutMs: number): Promise<string>;
  /** What it printed to stderr so far. */
  errors(): string;
  close(): void;
};

export function converse(
  command: string,
  args: string[],
  options: Pick<RunOptions, "cwd" | "env" | "memoryMb" | "fileMb"> & { startMs: number },
): Promise<Conversation | { failed: string }> {
  const limits = [
    options.fileMb === null ? "" : `ulimit -f ${(options.fileMb ?? 20) * 1024}`,
    "ulimit -u 1024",
    options.memoryMb ? `ulimit -v ${options.memoryMb * 1024}` : "",
  ]
    .filter(Boolean)
    .join("; ");
  const inner = `${limits}; exec ${[...drop(), command, ...args].map(quote).join(" ")}`;
  const line = canIsolateNetwork()
    ? `exec unshare -n -- bash -c ${quote(`${LOOPBACK} ${inner}`)}`
    : inner;
  const child = spawn("bash", ["-c", line], {
    cwd: options.cwd,
    env: cleanEnv(options.cwd, options.env),
    detached: true,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const kill = () => {
    try {
      if (child.pid) process.kill(-child.pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  };
  let buffer = "";
  let errors = "";
  let exited = false;
  const waiting: ((line: string | null) => void)[] = [];
  const lines: string[] = [];
  const deliver = () => {
    while (lines.length && waiting.length) waiting.shift()?.(lines.shift() ?? null);
  };
  child.stdout.on("data", (chunk: Buffer) => {
    buffer += chunk.toString("utf8");
    if (buffer.length > 4 * 1024 * 1024) {
      kill();
      return;
    }
    let at: number;
    while ((at = buffer.indexOf("\n")) >= 0) {
      lines.push(buffer.slice(0, at));
      buffer = buffer.slice(at + 1);
    }
    deliver();
  });
  child.stderr.on("data", (chunk: Buffer) => {
    if (errors.length < 64 * 1024) errors += chunk.toString("utf8");
  });
  child.stdin.on("error", () => undefined);
  child.once("close", () => {
    exited = true;
    while (waiting.length) waiting.shift()?.(null);
  });
  const next = (ms: number) =>
    new Promise<string | null>((resolve) => {
      if (lines.length) {
        resolve(lines.shift() ?? null);
        return;
      }
      if (exited) {
        resolve(null);
        return;
      }
      const clock = setTimeout(() => {
        const at = waiting.indexOf(done);
        if (at >= 0) waiting.splice(at, 1);
        resolve(null);
        kill();
      }, ms);
      const done = (value: string | null) => {
        clearTimeout(clock);
        resolve(value);
      };
      waiting.push(done);
    });
  return next(options.startMs).then((first) => {
    if (first === null || first.trim() !== "READY") {
      kill();
      return { failed: (errors || first || "The program did not start.").trim() };
    }
    return {
      async ask(request: string, timeoutMs: number) {
        child.stdin.write(`${request}\n`);
        const answer = await next(timeoutMs);
        if (answer === null) throw new Error(exited ? "The program stopped." : "It took too long.");
        return answer;
      },
      errors: () => errors,
      close: kill,
    };
  });
}
