/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;

/**
 * The few parts of Node that the course uses besides Express: `process`, and the `path` and
 * `events` modules. As with the other runtimes it is written as a function so it's type-checked,
 * then sent as its own source text, so a student's code behaves the same in the browser and on
 * the server. It must not use anything from outside itself.
 */
function nodeRuntime() {
  const g = globalThis as any;

  /**
   * Timers that only pretend: nothing waits, and "later" comes as soon as everything now has
   * finished, in the order of the times asked for. A route that waits a second is checked in a
   * moment, and always the same way. Student files get these in place of the real ones.
   */
  let clock = 0;
  let serial = 0;
  let queue: {
    id: number;
    at: number;
    fn: (...args: unknown[]) => void;
    args: unknown[];
    every: number | null;
  }[] = [];
  const add = (fn: unknown, ms: unknown, args: unknown[], every: number | null) => {
    if (typeof fn !== "function")
      throw new TypeError("The first argument of setTimeout must be a function.");
    serial += 1;
    queue.push({
      id: serial,
      at: clock + Math.max(0, Number(ms) || 0),
      fn: fn as (...a: unknown[]) => void,
      args,
      every,
    });
    return serial;
  };
  const clear = (id: unknown) => {
    queue = queue.filter((timer) => timer.id !== id);
  };
  const timers = {
    setTimeout: (fn: unknown, ms?: unknown, ...args: unknown[]) => add(fn, ms, args, null),
    setInterval: (fn: unknown, ms?: unknown, ...args: unknown[]) =>
      add(fn, ms, args, Math.max(1, Number(ms) || 1)),
    setImmediate: (fn: unknown, ...args: unknown[]) => add(fn, 0, args, null),
    clearTimeout: clear,
    clearInterval: clear,
    clearImmediate: clear,
  };
  g.__timers = timers;
  /** Fires the next timer; false when there is none. */
  const tick = () => {
    if (queue.length === 0) return false;
    queue.sort((a, b) => a.at - b.at || a.id - b.id);
    const timer = queue.shift();
    if (!timer) return false;
    clock = Math.max(clock, timer.at);
    if (timer.every !== null) queue.push({ ...timer, at: clock + timer.every });
    timer.fn(...timer.args);
    return true;
  };
  /**
   * Lets a promise finish by running promise work, then the next timer, and so on, until it does
   * or nothing is left to wait for.
   */
  g.__settle = <T>(promise: Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      let done = false;
      promise.then(
        (value) => {
          done = true;
          resolve(value);
        },
        (error: unknown) => {
          done = true;
          reject(error);
        },
      );
      const turns = async () => {
        for (let i = 0; i < 100; i += 1) await null;
      };
      void (async () => {
        for (let step = 0; step < 5000; step += 1) {
          await turns();
          if (done) return;
          if (!tick()) {
            await turns();
            if (!done)
              reject(
                new Error(
                  "It never finished: nothing is left to run, but the response was never sent. Does every route end with res.send(...) or res.json(...)?",
                ),
              );
            return;
          }
        }
        reject(new Error("It never finished: timers kept running."));
      })().catch(reject);
    });

  const env: Record<string, string> = { NODE_ENV: "development" };
  /**
   * For checks: sets (or, with null, removes) environment variables as a host would, then calls the
   * named global function, such as `__req`, with the rest of the arguments.
   */
  g.__with = (settings: Record<string, string | null>, fn: string, ...args: unknown[]) => {
    for (const name of Object.keys(settings)) {
      const value = settings[name];
      if (value === null || value === undefined) delete env[name];
      else env[name] = String(value);
    }
    return g[fn](...args);
  };
  g.process = {
    env,
    argv: ["node", "server.js"],
    platform: "linux",
    version: "v22.0.0",
    versions: { node: "22.0.0" },
    pid: 1,
    cwd: () => "/",
    exit: (code?: number) => {
      throw new Error(`process.exit(${code ?? 0}) was called, so the program stopped.`);
    },
    on: () => g.process,
    once: () => g.process,
    off: () => g.process,
    emitWarning: () => undefined,
    nextTick: (fn: (...args: unknown[]) => void, ...args: unknown[]) => {
      Promise.resolve().then(() => fn(...args));
    },
    hrtime: Object.assign(() => [0, 0], { bigint: () => BigInt(0) }),
    memoryUsage: () => ({ rss: 0, heapTotal: 0, heapUsed: 0, external: 0 }),
    uptime: () => 0,
    stdout: {
      write: (text: string) => (globalThis as any).console.log(String(text).replace(/\n$/, "")),
    },
  };

  const normalize = (path: string) => {
    const absolute = path.startsWith("/");
    const out: string[] = [];
    for (const part of path.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") {
        if (out.length && out[out.length - 1] !== "..") out.pop();
        else if (!absolute) out.push("..");
      } else out.push(part);
    }
    const joined = out.join("/");
    return (absolute ? "/" : "") + joined || (absolute ? "/" : ".");
  };
  const path: any = {
    sep: "/",
    delimiter: ":",
    normalize,
    join: (...parts: string[]) => normalize(parts.filter(Boolean).join("/")),
    resolve: (...parts: string[]) => {
      let out = "";
      for (const part of parts.reverse()) {
        out = out ? `${part}/${out}` : part;
        if (part.startsWith("/")) break;
      }
      return normalize(out.startsWith("/") ? out : `/${out}`);
    },
    basename: (p: string, ext?: string) => {
      const base = p.replace(/\/+$/, "").split("/").pop() ?? "";
      return ext && base.endsWith(ext) ? base.slice(0, -ext.length) : base;
    },
    dirname: (p: string) => {
      const at = p.replace(/\/+$/, "").lastIndexOf("/");
      return at < 0 ? "." : at === 0 ? "/" : p.slice(0, at);
    },
    extname: (p: string) => {
      const base = p.split("/").pop() ?? "";
      const at = base.lastIndexOf(".");
      return at <= 0 ? "" : base.slice(at);
    },
    isAbsolute: (p: string) => p.startsWith("/"),
  };
  path.posix = path;
  __builtins.path = path;

  class EventEmitter {
    private events: Record<string, ((...args: unknown[]) => void)[]> = {};
    on(name: string, fn: (...args: unknown[]) => void) {
      (this.events[name] ??= []).push(fn);
      return this;
    }
    addListener(name: string, fn: (...args: unknown[]) => void) {
      return this.on(name, fn);
    }
    once(name: string, fn: (...args: unknown[]) => void) {
      const wrapper = (...args: unknown[]) => {
        this.off(name, wrapper);
        fn(...args);
      };
      return this.on(name, wrapper);
    }
    off(name: string, fn: (...args: unknown[]) => void) {
      this.events[name] = (this.events[name] ?? []).filter((item) => item !== fn);
      return this;
    }
    removeListener(name: string, fn: (...args: unknown[]) => void) {
      return this.off(name, fn);
    }
    emit(name: string, ...args: unknown[]) {
      const list = this.events[name] ?? [];
      for (const fn of [...list]) fn(...args);
      return list.length > 0;
    }
    listenerCount(name: string) {
      return (this.events[name] ?? []).length;
    }
  }
  (EventEmitter as any).EventEmitter = EventEmitter;
  __builtins.events = EventEmitter;
}

export const NODE_RUNTIME = `(${nodeRuntime.toString()})();\n`;
