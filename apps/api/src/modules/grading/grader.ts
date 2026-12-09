import {
  EXPRESS_RUNTIME,
  NODE_RUNTIME,
  bundleModules,
  locateLine,
  judgeCall,
  judgeFiles,
  judgeOutput,
  judgeSql,
  show,
  usesModules,
  type Check,
  type CheckResult,
  type Files,
  type RunLanguage,
} from "@witness/shared";
import { transform } from "sucrase";
import { runSql } from "./sql-runner.js";
import { JSDOM } from "jsdom";
import { newQuickJSWASMModule, shouldInterruptAfterDeadline } from "quickjs-emscripten";

/**
 * Grades a submission on the server, apart from the student's browser:
 *
 * - HTML checks read the page with jsdom, scripts off, the same way the browser's Run does.
 * - JavaScript runs in QuickJS, a separate JavaScript engine compiled to WebAssembly, with no
 *   access to anything outside it (no files, network, timers or Node), limited memory and stack,
 *   and a deadline for each step, so no submission can hurt the server or hang it.
 *
 * Results come back in the order the checks were given.
 */
export interface Grader {
  grade(files: Files, checks: readonly Check[], language?: RunLanguage): Promise<CheckResult[]>;
}

export const LIMITS = {
  memoryBytes: 32 * 1024 * 1024,
  /** Deep enough for any honest recursion; shallow enough that QuickJS stops runaway recursion
   * itself, before the server's own stack is reached. */
  stackBytes: 160 * 1024,
  /** For running the script, then for each function call a check makes. */
  ms: 2_000,
  outputLines: 500,
  /** Timers (and the promise work between them) one run may fire: stops a timer that re-arms itself. */
  ticks: 5_000,
};

/**
 * Timers for an engine that has none. They are virtual: nothing waits, and "later" runs as soon
 * as everything now has finished, in the order of the times asked for, so a task that waits a
 * second is graded in a moment, and always the same way.
 */
const TIMERS = `(function () {
  var now = 0, seq = 0, queue = [];
  function add(fn, ms, args, every) {
    if (typeof fn !== "function") throw new TypeError("The first argument of setTimeout must be a function.");
    var id = ++seq;
    queue.push({ id: id, at: now + Math.max(0, Number(ms) || 0), fn: fn, args: args, every: every });
    return id;
  }
  function clear(id) { queue = queue.filter(function (t) { return t.id !== id; }); }
  globalThis.setTimeout = function (fn, ms) { return add(fn, ms, Array.prototype.slice.call(arguments, 2), null); };
  globalThis.setInterval = function (fn, ms) { return add(fn, ms, Array.prototype.slice.call(arguments, 2), Math.max(1, Number(ms) || 1)); };
  globalThis.setImmediate = function (fn) { return add(fn, 0, Array.prototype.slice.call(arguments, 1), null); };
  globalThis.clearTimeout = globalThis.clearInterval = globalThis.clearImmediate = clear;
  globalThis.queueMicrotask = function (fn) { Promise.resolve().then(fn); };
  globalThis.__tick = function () {
    if (!queue.length) return false;
    queue.sort(function (a, b) { return a.at - b.at || a.id - b.id; });
    var t = queue.shift();
    now = Math.max(now, t.at);
    if (t.every !== null) queue.push({ id: t.id, at: now + t.every, fn: t.fn, args: t.args, every: t.every });
    t.fn.apply(null, t.args);
    return true;
  };
})();
`;

/** A value as console.log prints it: text as it is, anything else as JSON. */
const printable = (value: unknown) => (typeof value === "string" ? value : show(value));

/** The engine itself gave up (recursion too deep for it, memory gone): say so plainly. */
function engineFailure(failure: unknown): string {
  if (failure instanceof RangeError) return "InternalError: too much recursion";
  return "Your code used too much memory, so it was stopped.";
}

type Run = {
  printed: string[];
  error: string | null;
  call: (fn: string, args: unknown[]) => CallOutcome;
  dispose: () => void;
};
type CallOutcome = { ok: true; value: unknown } | { ok: false; error: string };

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** The file a Node task starts from. */
export const NODE_ENTRY = "server.js";

/** Writes the student's files as modules for the engine: `import` and `export` become `require`. */
function nodeBundle(files: Files) {
  const modern = usesModules(files);
  return bundleModules(
    files,
    modern ? (code) => transform(code, { transforms: ["imports"] }).code : undefined,
  );
}

/**
 * Runs the student's code in a fresh QuickJS context and keeps the context for the checks' calls.
 * A web script is `script.js`; a Node task is `server.js` and the files it requires, with Express
 * and a few Node modules supplied.
 */
async function runScript(files: Files, language: RunLanguage): Promise<Run> {
  // Each submission gets its own engine: nothing carries over from one student's code to the
  // next, and code that runs out of memory can't leave a shared engine broken.
  const module = await newQuickJSWASMModule();
  const runtime = module.newRuntime();
  runtime.setMemoryLimit(LIMITS.memoryBytes);
  runtime.setMaxStackSize(LIMITS.stackBytes);
  const vm = runtime.newContext();
  const printed: string[] = [];

  const log = vm.newFunction("log", (...args) => {
    if (printed.length < LIMITS.outputLines) {
      printed.push(
        args
          .map((arg) => printable(vm.dump(arg)))
          .join(" ")
          .slice(0, 2000),
      );
    }
  });
  const consoleObject = vm.newObject();
  for (const name of ["log", "info", "warn", "error", "debug"])
    vm.setProp(consoleObject, name, log);
  vm.setProp(vm.global, "console", consoleObject);
  consoleObject.dispose();
  log.dispose();

  const node = language === "node";
  let bundle: ReturnType<typeof nodeBundle> | null = null;
  const where = (stack: string | undefined) => {
    if (!bundle || !stack) return "";
    const line = /bundle\.js:(\d+)/.exec(stack)?.[1];
    const at = line ? locateLine(bundle, Number(line)) : null;
    return at ? ` (${at.file}, line ${at.line})` : "";
  };

  const readError = (handle: Parameters<typeof vm.dump>[0]) => {
    const error = vm.dump(handle) as { name?: string; message?: string; stack?: string } | string;
    handle.dispose();
    if (typeof error === "string") return error;
    const message = error.message ?? "Error";
    if (/interrupted/i.test(message)) return "Your code ran for too long, so it was stopped.";
    const named = error.name && error.name !== "Error" ? `${error.name}: ${message}` : message;
    return named + where(error.stack);
  };

  const arm = () => {
    runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + LIMITS.ms));
  };

  /** Runs what's waiting (promises, then the next timer, and so on) until `handle` settles. */
  const settle = (handle: Parameters<typeof vm.getPromiseState>[0] | null) => {
    for (let step = 0; step <= LIMITS.ticks; step += 1) {
      const jobs = runtime.executePendingJobs();
      if (jobs.error) return { error: readError(jobs.error) };
      if (handle) {
        const state = vm.getPromiseState(handle);
        if (state.type !== "pending") return { state };
      }
      const tick = vm.evalCode("__tick()", "timers.js");
      if (tick.error) return { error: readError(tick.error) };
      const more = vm.dump(tick.value) === true;
      tick.value.dispose();
      if (!more) {
        const last = runtime.executePendingJobs();
        if (last.error) return { error: readError(last.error) };
        if (!handle) return {};
        const state = vm.getPromiseState(handle);
        return state.type === "pending"
          ? {
              error:
                "It never finished: a promise is still waiting for something that won't happen.",
            }
          : { state };
      }
    }
    return { error: "Your code ran for too long, so it was stopped." };
  };

  let error: string | null = null;
  arm();
  try {
    const shim = vm.evalCode(TIMERS, "timers.js");
    if (shim.error) shim.error.dispose();
    else shim.value.dispose();
    let code = files["script.js"] ?? "";
    let name = "script.js";
    if (node) {
      if (files[NODE_ENTRY] === undefined) {
        error = `There is no ${NODE_ENTRY}. Make a file with that name: it is where the server starts.`;
      } else {
        bundle = nodeBundle(files);
        code = `${bundle.script}${NODE_RUNTIME}${EXPRESS_RUNTIME}__run(${JSON.stringify(NODE_ENTRY)});\n`;
        name = "bundle.js";
      }
    }
    if (error === null) {
      const result = vm.evalCode(code, name);
      if (result.error) error = readError(result.error);
      else {
        result.value.dispose();
        error = settle(null).error ?? null;
      }
    }
  } catch (failure) {
    error = engineFailure(failure);
  }

  return {
    printed,
    error,
    call(fn, args) {
      if (!IDENTIFIER.test(fn)) return { ok: false, error: "Not a function name" };
      arm();
      const source = `(() => {
        if (typeof ${fn} !== "function") throw new Error(${JSON.stringify(`${fn} is not a function. Check its name.`)});
        const value = ${fn}(...${JSON.stringify(args)});
        const box = (v) => (v === undefined ? { undefined: true } : { value: v });
        return value && typeof value.then === "function" ? value.then(box) : box(value);
      })()`;
      try {
        const outcome = vm.evalCode(source, "check.js");
        if (outcome.error) return { ok: false, error: readError(outcome.error) };
        const done = settle(outcome.value);
        if (done.error !== undefined || !done.state) {
          outcome.value.dispose();
          return { ok: false, error: done.error ?? "No result" };
        }
        const { state } = done;
        if (state.type === "rejected") {
          const reason = readError(state.error);
          outcome.value.dispose();
          return { ok: false, error: reason };
        }
        const box = vm.dump(state.value) as { undefined?: boolean; value?: unknown };
        if (!state.notAPromise) state.value.dispose();
        outcome.value.dispose();
        return { ok: true, value: box.undefined ? undefined : box.value };
      } catch (failure) {
        return { ok: false, error: engineFailure(failure) };
      }
    },
    dispose() {
      try {
        vm.dispose();
        runtime.dispose();
      } catch {
        // Code stopped mid-way (time or memory) can leave objects QuickJS won't free; the whole
        // engine is dropped with this submission anyway.
      }
    },
  };
}

export const quickjsGrader: Grader = {
  async grade(files, checks, language = "html") {
    const needsScript = checks.some((check) => check.kind === "call" || check.kind === "output");
    const run = needsScript ? await runScript(files, language) : null;
    // Each page is parsed once, with scripts off, for all its checks.
    const doms = new Map<string, JSDOM>();
    const page = (path: string) => {
      let dom = doms.get(path);
      if (!dom) {
        dom = new JSDOM(files[path] ?? "", { contentType: "text/html" });
        doms.set(path, dom);
      }
      return dom.window.document;
    };
    // All the SQL checks run together, in one PostgreSQL of their own.
    const sqlChecks = checks.filter((check) => check.kind === "sql");
    const sqlOutcomes = sqlChecks.length ? await runSql(files, sqlChecks) : [];
    let sqlAt = 0;
    try {
      const results: CheckResult[] = [];
      for (const check of checks) {
        if (check.kind === "sql") {
          const outcome = sqlOutcomes[sqlAt] ?? { ok: false as const, error: "No result" };
          sqlAt += 1;
          results.push(judgeSql(check, outcome));
          continue;
        }
        if (check.kind === "output") {
          results.push(
            run?.error
              ? {
                  label: check.label,
                  passed: false,
                  expected: check.expected.join("\n"),
                  got: `error: ${run.error}`,
                }
              : judgeOutput(check, run?.printed ?? []),
          );
        } else if (check.kind === "call") {
          if (!run) results.push(judgeCall(check, { ok: false, error: "No script" }));
          else if (run.error) results.push(judgeCall(check, { ok: false, error: run.error }));
          else results.push(judgeCall(check, run.call(check.fn, check.args)));
        } else {
          results.push(judgeFiles(check, files, page));
        }
      }
      return results;
    } finally {
      run?.dispose();
      for (const dom of doms.values()) dom.window.close();
    }
  },
};
