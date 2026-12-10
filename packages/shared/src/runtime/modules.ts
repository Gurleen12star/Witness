import type { FilePath, Files } from "../curriculum.js";

/** Turns a file's source into plain JavaScript (JSX and `import` into calls and `require`). */
export type Transform = (code: string, file: FilePath) => string;

export type Bundle = {
  /** One script: the module runtime, then every file as a module. Run it, then call `__run`. */
  script: string;
  /** Which lines of `script` belong to which file, to say where an error really is. */
  lines: { file: FilePath; from: number; to: number }[];
};

const SCRIPT_FILE = /\.(?:js|jsx|ts|tsx|vue)$/;

/**
 * The files a student wrote, as modules a page or an engine can run without a file system:
 * `require("./routes/users")` finds `routes/users.js` among them. Packages (express, react, …)
 * are supplied by the runtime that goes with the task.
 *
 * Nothing here uses `eval` or `new Function`, so it runs in a sandbox that forbids them: each
 * file is written into the script as a function.
 */
export function bundleModules(files: Files, transform?: Transform): Bundle {
  const lines: Bundle["lines"] = [];
  let script = MODULE_RUNTIME;
  let line = script.split("\n").length;
  for (const path of Object.keys(files).sort()) {
    const source = files[path];
    if (source === undefined || !SCRIPT_FILE.test(path)) continue;
    const code = transform ? transform(source, path) : source;
    const head = `__defs[${JSON.stringify(path)}] = function (module, exports, require, __filename, __dirname, setTimeout, setInterval, setImmediate, clearTimeout, clearInterval, clearImmediate) {\n`;
    script += head;
    line += 1;
    const count = code.split("\n").length;
    lines.push({ file: path, from: line, to: line + count - 1 });
    script += `${code}\n};\n`;
    line += count + 1;
  }
  return { script, lines };
}

/** Where a line of the bundled script really is, as a file and line of the student's own. */
export function locateLine(bundle: Bundle, line: number): { file: FilePath; line: number } | null {
  const hit = bundle.lines.find((entry) => line >= entry.from && line <= entry.to);
  return hit ? { file: hit.file, line: line - hit.from + 1 } : null;
}

/** Whether any file is written as an ES module (`import` or `export` at the start of a line). */
export const usesModules = (files: Files) =>
  Object.values(files).some((code) => /^\s*(?:import|export)\s/m.test(code ?? ""));

/**
 * The module system, as source text. `__builtins` holds the packages a task provides; a file is
 * run once, the first time it's required, and its `module.exports` kept.
 */
export const MODULE_RUNTIME = `var __defs = Object.create(null);
var __timers = globalThis;
var __builtins = Object.create(null);
var __cache = Object.create(null);
function __dir(path) { var i = path.lastIndexOf("/"); return i < 0 ? "" : path.slice(0, i); }
function __join(dir, request) {
  var parts = dir ? dir.split("/") : [];
  var bits = request.split("/");
  for (var i = 0; i < bits.length; i++) {
    if (bits[i] === "" || bits[i] === ".") continue;
    if (bits[i] === "..") parts.pop(); else parts.push(bits[i]);
  }
  return parts.join("/");
}
function __find(path) {
  var tries = [path, path + ".js", path + ".jsx", path + ".ts", path + ".tsx", path + ".vue", path + "/index.js", path + "/index.jsx", path + "/index.ts", path + "/index.tsx"];
  for (var i = 0; i < tries.length; i++) if (tries[i] in __defs) return tries[i];
  return null;
}
function __load(path) {
  if (path in __cache) return __cache[path].exports;
  var module = { exports: {} };
  __cache[path] = module;
  var t = __timers;
  __defs[path].call(module.exports, module, module.exports, __requireFrom(path), path, __dir(path), t.setTimeout, t.setInterval, t.setImmediate, t.clearTimeout, t.clearInterval, t.clearImmediate);
  return module.exports;
}
function __requireFrom(from) {
  return function require(request) {
    var name = String(request).replace(/^node:/, "");
    if (name in __builtins) return __builtins[name];
    if (/\\.(?:css|svg|png|jpe?g|gif|webp)$/.test(name)) return {};
    if (name.charAt(0) === "." || name.charAt(0) === "/") {
      var base = name.charAt(0) === "/" ? "" : __dir(from);
      var found = __find(__join(base, name));
      if (!found) throw new Error("Cannot find module '" + request + "' from '" + from + "'");
      return __load(found);
    }
    throw new Error("Cannot find module '" + request + "'. Only your own files and the packages this task provides can be used.");
  };
}
function __run(entry) { return __load(entry); }
`;

/**
 * Runs a JavaScript task's entry file as a module and makes what it exports global, so the checks
 * can call the functions by name. What a file keeps to itself (not exported) stays private.
 */
export const exposeExports = (entry: string) =>
  `(function () { var e = __run(${JSON.stringify(entry)}); for (var k in e) { if (k !== "__esModule") globalThis[k] = e[k]; } })();\n`;
