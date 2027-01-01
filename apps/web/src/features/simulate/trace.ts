import { narrate, PYTHON_TRACER, type MiniError, type Step } from "@witness/mini";
import {
  camel,
  pythonLiteral,
  solveFiles,
  type Files,
  type JsonValue,
  type PyCheck,
  type SolveFn,
} from "@witness/shared";
import { bundle, entryOf } from "./bundle";
import { runMini } from "./engine";

export type SimLanguage = "python" | "java" | "cpp" | "c" | "javascript";
export const isSimLanguage = (value: string): value is SimLanguage =>
  ["python", "java", "cpp", "c", "javascript"].includes(value);

/** A run, recorded: what the simulation plays. */
export type Trace = {
  code: string;
  language: SimLanguage;
  steps: Step[];
  /** Everything printed; each step says how much of it was there. */
  out: string;
  error: MiniError | null;
  /** The run was longer than what's kept. */
  cut: boolean;
  /** For a problem: what the function gave back. */
  answer?: string;
};

export type Program = {
  language: SimLanguage;
  files: Files;
  /** What's typed at the program. */
  typed?: string;
  /** For a problem: its function and the test to follow. */
  solve?: { fn: SolveFn; args: readonly JsonValue[] };
  /** For a task that asks for a function: the test that calls it. Without it nothing would run. */
  call?: { fn: string; args: readonly JsonValue[] };
};

const OWN: Record<SimLanguage, RegExp> = {
  python: /\.py$/,
  java: /\.java$/,
  cpp: /\.(cpp|cc|h|hpp)$/,
  c: /\.(c|h)$/,
  javascript: /\.js$/,
};
/** The one file a simulation follows. */
export function mainOf(files: Files, language: SimLanguage): string {
  if (language === "java" || language === "cpp" || language === "c")
    return entryOf(files, language);
  const names = Object.keys(files).filter((f) => OWN[language].test(f));
  return names.find((f) => /^(main\.py|script\.js)$/.test(f)) ?? names[0] ?? "";
}

export async function traceProgram(program: Program): Promise<Trace> {
  const { language, files } = program;
  const main = mainOf(files, language);
  const code = files[main] ?? "";
  const done = await (language === "python"
    ? tracePython(program, code)
    : language === "javascript"
      ? traceScript(program, code)
      : traceMini(program, code));
  return { ...done, language };
}
type Done = Omit<Trace, "language">;

async function traceMini({ language, files, typed, solve }: Program, code: string): Promise<Done> {
  const kind = language as "java" | "cpp" | "c";
  if (solve && kind !== "c") {
    const [got] = await runMini({
      do: "solve",
      language: kind,
      code,
      fn: {
        name: camel(solve.fn.name),
        params: solve.fn.params.map(([, type]) => type),
        returns: solve.fn.returns,
      },
      args: [...solve.args] as never[],
    });
    if (!got) throw new Error("It did not run.");
    return { ...got, code, answer: got.error ? "" : JSON.stringify(got.value) };
  }
  const { code: whole } = bundle(files, kind);
  const [got] = await runMini({
    do: "run",
    language: kind,
    code: whole,
    inputs: [typed ?? ""],
    record: true,
  });
  if (!got) throw new Error("It did not run.");
  return { ...got, out: got.out + got.err, code: whole };
}

const quoted = (value: string) =>
  `__import__("json").loads(${JSON.stringify(JSON.stringify(value))})`;

async function tracePython(program: Program, code: string): Promise<Done> {
  const { runPython } = await import("../python/runtime");
  const { solve } = program;
  const asked = solve ? { fn: "_solve", args: solve.args } : program.call;
  // The helpers of a problem stand before the student's code here, and aren't followed.
  const given = solve ? (solveFiles({ "main.py": "" }, solve.fn, "python")["main.py"] ?? "") : "";
  const call = asked ? `_answer = ${asked.fn}(${asked.args.map(pythonLiteral).join(", ")})` : null;
  const check: PyCheck = {
    kind: "py",
    label: "steps",
    test: `
import json as _json
_space = {}
exec(${quoted(PYTHON_TRACER)}, _space)
_got = _space["record"](open("main.py", encoding="utf-8").read(), ${quoted(program.typed ?? "")}, ${call ? quoted(call) : "None"}, 1500, ${quoted(given)})
raise Fail(_json.dumps(_got))
`,
  };
  const run = await runPython({ ...program.files, "_start.py": "" }, [check], {
    limitMs: 40_000,
    figures: false,
    entry: "_start.py",
  });
  const text = run.results[0]?.got ?? "";
  try {
    const got = JSON.parse(text) as {
      steps: Step[];
      out: string;
      error: MiniError | null;
      cut: boolean;
      answer?: unknown;
    };
    return {
      code,
      steps: narrate(got.steps, code),
      out: got.out,
      error: got.error,
      cut: got.cut,
      ...(asked ? { answer: got.error ? "" : JSON.stringify(got.answer ?? null) } : {}),
    };
  } catch {
    throw new Error(text.replace(/^error: /, "").split("\n")[0] || "Python did not start here.");
  }
}

async function traceScript({ solve, call }: Program, code: string): Promise<Done> {
  const [{ instrumentForSteps }, { stepRuntime }, { withHiddenRunner }] = await Promise.all([
    import("./js-instrument"),
    import("./js-runtime"),
    import("../workspace/run/headless"),
  ]);
  const ready = instrumentForSteps(code);
  if (!ready.ok)
    return {
      code,
      steps: [],
      out: "",
      cut: false,
      error: { kind: "syntax", message: ready.message, line: ready.line },
    };
  const around = solve
    ? (solveFiles({ "script.js": "" }, solve.fn, "javascript")["script.js"] ?? "")
    : "";
  const asked = solve ? { fn: "__solve", args: solve.args } : call;
  const safe = (text: string) => text.replace(/<\/(script)/gi, "<\\/$1");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><script>
var __t = (${stepRuntime.toString()})(1500), __error = null, __at = 0;
var __s = __t.s, __q = __t.t; __t.s = function (l, v) { __at = l; return __s(l, v); }; __t.t = function (l, v, x) { __at = l; return __q(l, v, x); };
window.addEventListener("error", function (e) { __error = __error || { kind: "runtime", message: e.error ? e.error.name + ": " + e.error.message : e.message, line: __at }; e.preventDefault(); });
</script></head><body><script>${safe(ready.code)}</script>${
    asked
      ? `<script>${safe(around)}\ntry { var __answer = ${asked.fn}(${asked.args.map((a) => safe(JSON.stringify(a))).join(", ")}); } catch (e) { __error = __error || { kind: "runtime", message: e.name + ": " + e.message, line: __at }; }</script>`
      : ""
  }<script>setTimeout(function () { var a = __t.answer(); a.error = __error; a.answer = JSON.stringify(typeof __answer === "undefined" ? null : __answer); parent.postMessage({ source: "witness-run", type: "done", trace: JSON.stringify(a) }, "*"); }, 30);</script></body></html>`;
  const message = await withHiddenRunner((runner) => runner.page(html, 8_000));
  if (typeof message?.trace !== "string")
    throw new Error(
      "Your code ran for too long, so it was stopped. Is there a loop that never ends?",
    );
  const got = JSON.parse(message.trace) as Omit<Done, "code">;
  return {
    ...got,
    code,
    steps: narrate(got.steps, code),
    ...(asked ? {} : { answer: undefined }),
  } as Done;
}
