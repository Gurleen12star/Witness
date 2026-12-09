/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;

/**
 * The few parts of Node that the course uses besides Express: `process`, and the `path` and
 * `events` modules. As with the other runtimes it is written as a function so it's type-checked,
 * then sent as its own source text, so a student's code behaves the same in the browser and on
 * the server. It must not use anything from outside itself.
 */
function nodeRuntime() {
  const env: Record<string, string> = { NODE_ENV: "development" };
  (globalThis as any).process = {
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
    on: () => (globalThis as any).process,
    once: () => (globalThis as any).process,
    off: () => (globalThis as any).process,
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
