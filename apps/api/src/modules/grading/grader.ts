import {
  judgeCall,
  judgeHtml,
  judgeOutput,
  show,
  type Check,
  type CheckResult,
  type Files,
} from "@witness/shared";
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
  grade(files: Files, checks: readonly Check[]): Promise<CheckResult[]>;
}

export const LIMITS = {
  memoryBytes: 32 * 1024 * 1024,
  /** Deep enough for any honest recursion; shallow enough that QuickJS stops runaway recursion
   * itself, before the server's own stack is reached. */
  stackBytes: 160 * 1024,
  /** For running the script, then for each function call a check makes. */
  ms: 2_000,
  outputLines: 500,
};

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

/** Runs a script in a fresh QuickJS context and keeps the context for the checks' calls. */
async function runScript(code: string): Promise<Run> {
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

  const readError = (handle: Parameters<typeof vm.dump>[0]) => {
    const error = vm.dump(handle) as { name?: string; message?: string } | string;
    handle.dispose();
    if (typeof error === "string") return error;
    const message = error.message ?? "Error";
    if (/interrupted/i.test(message)) return "Your code ran for too long, so it was stopped.";
    return error.name && error.name !== "Error" ? `${error.name}: ${message}` : message;
  };

  runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + LIMITS.ms));
  let error: string | null = null;
  try {
    const result = vm.evalCode(code, "script.js");
    if (result.error) error = readError(result.error);
    else result.value.dispose();
  } catch (failure) {
    error = engineFailure(failure);
  }

  return {
    printed,
    error,
    call(fn, args) {
      if (!IDENTIFIER.test(fn)) return { ok: false, error: "Not a function name" };
      runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + LIMITS.ms));
      const source = `(() => {
        if (typeof ${fn} !== "function") throw new Error(${JSON.stringify(`${fn} is not a function. Check its name.`)});
        const value = ${fn}(...${JSON.stringify(args)});
        return value === undefined ? { undefined: true } : { value };
      })()`;
      try {
        const outcome = vm.evalCode(source, "check.js");
        if (outcome.error) return { ok: false, error: readError(outcome.error) };
        const box = vm.dump(outcome.value) as { undefined?: boolean; value?: unknown };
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
  async grade(files, checks) {
    const needsScript = checks.some((check) => check.kind === "call" || check.kind === "output");
    const run = needsScript ? await runScript(files["script.js"] ?? "") : null;
    const html = files["index.html"] ?? "";
    // The page is parsed once, with scripts off, for all its checks.
    const needsPage = checks.some((check) => !["call", "output", "doctype"].includes(check.kind));
    const dom = needsPage ? new JSDOM(html, { contentType: "text/html" }) : null;
    try {
      return checks.map((check) => {
        if (check.kind === "output") {
          if (run?.error)
            return {
              label: check.label,
              passed: false,
              expected: check.expected.join("\n"),
              got: `error: ${run.error}`,
            };
          return judgeOutput(check, run?.printed ?? []);
        }
        if (check.kind === "call") {
          if (!run) return judgeCall(check, { ok: false, error: "No script" });
          if (run.error) return judgeCall(check, { ok: false, error: run.error });
          return judgeCall(check, run.call(check.fn, check.args));
        }
        if (check.kind === "doctype")
          return { label: check.label, passed: /^\s*<!doctype html\s*>/i.test(html) };
        if (!dom) return { label: check.label, passed: false };
        return judgeHtml(check, dom.window.document, files["style.css"] ?? "");
      });
    } finally {
      run?.dispose();
      dom?.window.close();
    }
  },
};
