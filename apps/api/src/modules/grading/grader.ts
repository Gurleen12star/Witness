import {
  EXPRESS_RUNTIME,
  isNativeLanguage,
  MONGO_RUNTIME,
  NODE_RUNTIME,
  REACT_ENTRY,
  NEXT_ENTRY,
  ANGULAR_ENTRY,
  angularRuntimeSource,
  hasNextPage,
  isFrameworkLanguage,
  isFullStack,
  joinParts,
  stackParts,
  nextRuntimeSource,
  SCENARIO_RUNTIME,
  splitPage,
  exposeExports,
  usesModules,
  bundleStack,
  locateLine,
  reactRuntimeSource,
  vueRuntimeSource,
  VUE_ENTRY,
  judgeCall,
  judgeFiles,
  judgeOutput,
  judgeScenario,
  judgeSql,
  scenarioArgs,
  show,
  type Check,
  type CheckResult,
  type Files,
  type ApiMock,
  type RunLanguage,
  type ScenarioOutcome,
} from "@witness/shared";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { transform } from "sucrase";
import { runSql } from "./sql-runner.js";
import { runMysql } from "./native/mysql.js";
import { runNative } from "./native/run.js";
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

/** What a React task needs: its libraries and a small DOM are loaded into the engine first. */
const REACT_LIMITS = { memoryBytes: 192 * 1024 * 1024, stackBytes: 512 * 1024, loadMs: 8_000 };

const require = createRequire(import.meta.url);
const asset = (path: string) => readFileSync(path, "utf8");
let libraries: { dom: string; react: string; reactDom: string } | null = null;
let vueLibrary: string | null = null;
/** Vue 3's full browser build (it includes the template compiler), read once. */
const vueSource = () => {
  vueLibrary ??= asset(
    join(dirname(require.resolve("vue/package.json")), "dist/vue.global.prod.js"),
  );
  return vueLibrary;
};
/** React 18, and linkedom (a small DOM, bundled by `pnpm vendor`), read once. */
function reactLibraries() {
  libraries ??= {
    dom: asset(new URL("./vendor/dom.iife.js", import.meta.url).pathname),
    react: asset(
      join(dirname(require.resolve("react18/package.json")), "umd/react.production.min.js"),
    ),
    reactDom: asset(
      join(dirname(require.resolve("react-dom18/package.json")), "umd/react-dom.production.min.js"),
    ),
  };
  return libraries;
}

/** The parts of a browser that React and the DOM expect and the engine doesn't have. */
const BROWSER_SHIMS = `var window = globalThis, self = globalThis;
globalThis.Intl = globalThis.Intl || { DateTimeFormat: function () { return { format: function (d) { return String(d); } }; }, NumberFormat: function () { return { format: function (n) { return String(n); } }; } };
globalThis.Buffer = globalThis.Buffer || { from: function () { return { toString: function () { return ""; } }; }, isBuffer: function () { return false; } };
globalThis.process = globalThis.process || { env: { NODE_ENV: "production" }, nextTick: function (fn) { Promise.resolve().then(fn); } };
globalThis.navigator = { userAgent: "witness" };
`;
const BLANK_PAGE = "<!doctype html><html><head></head><body><div id='root'></div></body></html>";
/** Makes `document` from a page, with the few things linkedom leaves to a real browser. */
const makeDocument = (page: string) => `var __page = __parseHTML(${JSON.stringify(page)});
globalThis.document = __page.document;
// React asks the document whether it knows the "input" event, to choose how to watch typing.
__page.document.oninput = null;
__page.document.onchange = null;
["Node", "Element", "HTMLElement", "Event", "CustomEvent", "MouseEvent", "KeyboardEvent", "InputEvent", "HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement", "HTMLFormElement", "HTMLIFrameElement", "DocumentFragment", "Text", "Comment"].forEach(function (name) {
  globalThis[name] = __page[name] || (name === "MouseEvent" || name === "KeyboardEvent" || name === "InputEvent" ? __page.Event : function () {});
});
// linkedom leaves a few things to a real browser: an input's default type, a checkbox's checked
// state, and what a click does to one. React relies on all three.
(function () {
  var input = __page.HTMLInputElement && __page.HTMLInputElement.prototype;
  if (input) {
    Object.defineProperty(input, "type", {
      configurable: true,
      get: function () { return (this.getAttribute("type") || "text").toLowerCase(); },
      set: function (value) { this.setAttribute("type", value); },
    });
    if (!Object.getOwnPropertyDescriptor(input, "checked")) {
      Object.defineProperty(input, "checked", {
        configurable: true,
        get: function () { return this.__checked === undefined ? this.hasAttribute("checked") : this.__checked; },
        set: function (value) { this.__checked = Boolean(value); },
      });
    }
  }
  var element = __page.HTMLElement.prototype;
  element.click = function () {
    if (this.disabled) return;
    if (this.tagName === "INPUT" && this.type === "checkbox") this.checked = !this.checked;
    else if (this.tagName === "INPUT" && this.type === "radio") this.checked = true;
    this.dispatchEvent(new __page.Event("click", { bubbles: true, cancelable: true }));
  };
})();
globalThis.getComputedStyle = function () { return { getPropertyValue: function () { return ""; } }; };
`;
const MAKE_DOCUMENT = makeDocument(BLANK_PAGE);

/** What a page's scripts expect of `window`: listening for events, and the page finishing loading. */
const PAGE_EVENTS = `(function () {
  var listeners = {};
  globalThis.addEventListener = function (type, fn) { (listeners[type] = listeners[type] || []).push(fn); };
  globalThis.removeEventListener = function (type, fn) { listeners[type] = (listeners[type] || []).filter(function (f) { return f !== fn; }); };
  globalThis.dispatchEvent = function (event) { (listeners[event.type] || []).slice().forEach(function (fn) { fn.call(globalThis, event); }); return true; };
  globalThis.__loaded = function () {
    document.dispatchEvent(new Event("DOMContentLoaded", { bubbles: true }));
    globalThis.dispatchEvent(new Event("load"));
  };
})();
`;
/** Runs after the page's scripts, as a browser does when the page has been built. */
const PAGE_LOADED = "__loaded();\n";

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

/** Writes the student's files as modules for the engine (see `bundleStack`). */
function bundleFor(files: Files, language: RunLanguage) {
  const { bundle, problems } = bundleStack(files, language, transform);
  return { ...bundle, problems };
}

/**
 * Runs the student's code in a fresh QuickJS context and keeps the context for the checks' calls.
 * A web script is `script.js`; a Node task is `server.js` and the files it requires, with Express
 * and a few Node modules supplied.
 */
async function runScript(
  files: Files,
  language: RunLanguage,
  web: false | { api?: ApiMock } = false,
): Promise<Run> {
  // Each submission gets its own engine: nothing carries over from one student's code to the
  // next, and code that runs out of memory can't leave a shared engine broken.
  const module = await newQuickJSWASMModule();
  const runtime = module.newRuntime();
  const big = isFrameworkLanguage(language) || web !== false;
  runtime.setMemoryLimit(big ? REACT_LIMITS.memoryBytes : LIMITS.memoryBytes);
  runtime.setMaxStackSize(big ? REACT_LIMITS.stackBytes : LIMITS.stackBytes);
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
  const modular = !web && language === "javascript" && usesModules(files);
  const react = language === "react" || language === "nextjs";
  const vue = language === "vue";
  const next = language === "nextjs";
  const ng = language === "angular";
  let bundle: ReturnType<typeof bundleFor> | null = null;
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

  const arm = (ms: number = LIMITS.ms) => {
    runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + ms));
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
  arm(big ? REACT_LIMITS.loadMs : LIMITS.ms);
  /** Runs a piece of the engine's own set-up; a failure there is ours, not the student's. */
  const evalSetup = (source: string, name: string) => {
    const done = vm.evalCode(source, name);
    if (done.error) throw new Error(`${name}: ${readError(done.error)}`);
    done.value.dispose();
  };
  try {
    evalSetup(TIMERS, "timers.js");
    // MongoDB tasks are plain JavaScript with an in-memory `db` in front of it.
    if (language === "mongo") evalSetup(MONGO_RUNTIME, "mongo.js");
    let code = files["script.js"] ?? "";
    let name = "script.js";
    if (web) {
      // A page with scripts: built first, then every script runs, as in the browser's preview.
      const split = splitPage(files);
      evalSetup(BROWSER_SHIMS, "shims.js");
      evalSetup(reactLibraries().dom, "dom.js");
      evalSetup(makeDocument(split.html), "document.js");
      evalSetup(PAGE_EVENTS, "events.js");
      // The runtime first, so a script that asks the server for its data at once is answered.
      const setup = `globalThis.__pageMode = true;\nglobalThis.__holdFetch = true;\nglobalThis.__pageFixtures = ${JSON.stringify(web.api ?? {})};\n`;
      code = `${setup}${SCENARIO_RUNTIME}${split.scripts.map((script) => script.code).join("\n;\n")}\n;${PAGE_LOADED}`;
      name = "page.js";
    } else if (modular) {
      // Plain JavaScript written as modules: the entry file runs, and what it exports is global.
      if (files["script.js"] === undefined) {
        error = "There is no script.js. Make a file with that name: it is where your code starts.";
      } else {
        bundle = bundleFor(files, language);
        const broken = bundle.problems[0];
        if (broken) throw new Error(`${broken.file}: ${broken.message}`);
        code = `${bundle.script}${exposeExports("script.js")}`;
        name = "bundle.js";
      }
    } else if (node || react || vue || ng) {
      const entry = ng
        ? ANGULAR_ENTRY
        : next
          ? NEXT_ENTRY
          : react
            ? REACT_ENTRY
            : vue
              ? VUE_ENTRY
              : NODE_ENTRY;
      if (
        next
          ? !hasNextPage(files)
          : ng
            ? files[ANGULAR_ENTRY] === undefined && files["main.ts"] === undefined
            : files[entry] === undefined
      ) {
        error = `There is no ${entry}. Make a file with that name: it is where ${react || vue || ng ? "the app" : "the server"} starts.`;
      } else {
        bundle = bundleFor(files, language);
        const broken = bundle.problems[0];
        if (broken) throw new Error(`${broken.file}: ${broken.message}`);
        if (vue) {
          evalSetup(BROWSER_SHIMS, "shims.js");
          evalSetup(reactLibraries().dom, "dom.js");
          evalSetup(MAKE_DOCUMENT, "document.js");
          // Vue asks `instanceof SVGElement` when it sets attributes, and `instanceof Document` when it
          // updates an input; the small DOM has neither class.
          evalSetup(
            "globalThis.SVGElement = globalThis.SVGElement || function SVGElement() {}; globalThis.MathMLElement = globalThis.MathMLElement || function MathMLElement() {}; globalThis.Document = globalThis.Document || Object.getPrototypeOf(document).constructor; globalThis.ShadowRoot = globalThis.ShadowRoot || function ShadowRoot() {};",
            "vue-shims.js",
          );
          evalSetup(vueSource(), "vue.js");
          code = `${bundle.script}${SCENARIO_RUNTIME}${vueRuntimeSource()}`;
        } else if (react || ng) {
          const libs = reactLibraries();
          evalSetup(BROWSER_SHIMS, "shims.js");
          evalSetup(libs.dom, "dom.js");
          evalSetup(MAKE_DOCUMENT, "document.js");
          evalSetup(libs.react, "react.js");
          evalSetup(libs.reactDom, "react-dom.js");
          code = `globalThis.__grading = true;\n${bundle.script}${SCENARIO_RUNTIME}${ng ? angularRuntimeSource() : next ? nextRuntimeSource() : reactRuntimeSource()}`;
        } else {
          code = `${bundle.script}${NODE_RUNTIME}${EXPRESS_RUNTIME}__run(${JSON.stringify(NODE_ENTRY)});\n`;
        }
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
    error =
      failure instanceof Error && !(failure instanceof RangeError)
        ? failure.message
        : engineFailure(failure);
  }
  arm();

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
    if (isNativeLanguage(language)) return (await runNative(files, checks, language)).results;
    // A repository with a server and an app is two programs, each with its own checks.
    if (isFullStack(files, language)) {
      const parts = stackParts(files, checks);
      const answers: CheckResult[][] = [];
      for (const part of parts)
        answers.push(await quickjsGrader.grade(part.files, part.checks, part.language));
      return joinParts(parts, answers);
    }
    const web = language === "html" && checks.some((check) => check.kind === "scenario");
    // A page used by scenarios is built afresh for each one, so the clicks of one can't spoil the next.
    const needsMain = checks.some(
      (check) =>
        check.kind === "call" || check.kind === "output" || (check.kind === "scenario" && !web),
    );
    const run = needsMain ? await runScript(files, language, web ? {} : false) : null;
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
    const sqlOutcomes = sqlChecks.length
      ? language === "mysql"
        ? await runMysql(files, sqlChecks)
        : await runSql(files, sqlChecks)
      : [];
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
        } else if (check.kind === "scenario") {
          const own = web
            ? await runScript(files, language, check.api ? { api: check.api } : {})
            : run;
          try {
            if (!own) results.push(judgeScenario(check, { ok: false, error: "No app" }));
            else if (own.error) results.push(judgeScenario(check, { ok: false, error: own.error }));
            else {
              const done = own.call("__scenario", scenarioArgs(check));
              results.push(
                judgeScenario(
                  check,
                  done.ok ? (done.value as ScenarioOutcome) : { ok: false, error: done.error },
                ),
              );
            }
          } finally {
            if (web) own?.dispose();
          }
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
