import type { ExecResult } from "@witness/content";
import {
  EVAL_FN,
  askServer,
  isPyCheck,
  isServerTask,
  judgeCall,
  judgeOutput,
  wanted,
  type Check,
  type CheckResult,
  type Files,
  type PyCheck,
  type ServerAnswer,
} from "@witness/shared";
import { runPython, type PyRun } from "./runtime";
import WEB_HARNESS from "./web-harness.py?raw";

const lines = (text: string) => text.replace(/\r/g, "").split("\n");
/** As the server compares: no spaces at the ends of lines, no blank lines at the end. */
const tidy = (text: string) =>
  lines(text)
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();

/** Reads a value in Python: a JSON text is also a Python string once it is quoted. */
const literal = (value: string) =>
  `__import__("json").loads(${JSON.stringify(JSON.stringify(value))})`;

/**
 * Runs the student's program once for each thing typed at it, as a separate program each time,
 * and hands back what it printed. Used for tasks checked by what a program reads and prints.
 */
const RUN_PROGRAM = (typed: string) => `
import builtins, io, json, sys, traceback
_typed = ${literal(typed)}
_in, _out, _ask = sys.stdin, sys.stdout, builtins.input
sys.stdin, sys.stdout = io.StringIO(_typed), io.StringIO()
def _input(prompt=""):
    sys.stdout.write(str(prompt))
    _line = sys.stdin.readline()
    if not _line:
        raise EOFError("EOF when reading a line")
    return _line.rstrip("\\n")
builtins.input = _input
_error = None
try:
    exec(compile(open("main.py", encoding="utf-8").read(), "main.py", "exec"), {"__name__": "__main__"})
except SystemExit as _stop:
    if _stop.code not in (None, 0):
        _error = "It stopped with exit code " + str(_stop.code) + "."
except BaseException as _caught:
    _where = [f"line {_f.lineno}: {_f.line}" for _f in traceback.extract_tb(_caught.__traceback__) if _f.filename == "main.py"]
    _error = "\\n".join([f"{type(_caught).__name__}: {_caught}"] + _where[-3:])
_printed = sys.stdout.getvalue()
sys.stdin, sys.stdout, builtins.input = _in, _out, _ask
raise Fail(json.dumps({"printed": _printed, "error": _error}))
`;

type Ran = { printed: string; error: string | null };

function readRan(result: CheckResult | undefined): Ran {
  try {
    const value = JSON.parse(result?.got ?? "") as Partial<Ran>;
    return {
      printed: typeof value.printed === "string" ? value.printed : "",
      error: typeof value.error === "string" ? value.error : null,
    };
  } catch {
    return {
      printed: "",
      error: (result?.got ?? "The program did not finish.").replace(/^error: /, ""),
    };
  }
}

const failed = (run: PyRun, checks: readonly Check[], why: string): ExecResult => ({
  results: checks.map((check) => ({
    label: check.label,
    passed: false,
    ...wanted(check),
    got: `error: ${why.split("\n")[0] ?? why}`,
  })),
  printed: run.printed,
  problems: [why],
  table: null,
});

/**
 * A FastAPI or Django app. It's called in place, request after request, as `web-harness.py` says;
 * the answers are judged by the same code as the server's.
 */
async function execWebApp(files: Files, checks: readonly Check[]): Promise<ExecResult> {
  const requests = checks.map((check) => {
    const first = check.kind === "call" ? check.args[0] : null;
    return check.kind === "call" && check.fn === EVAL_FN ? { exec: first } : first;
  });
  // Named here, Django's own parts are downloaded for a Django app only.
  const needs = Object.keys(files).some((name) => name.startsWith("shop/"))
    ? "import django, sqlite3"
    : "import _witness_web, fastapi, pydantic";
  const run = await runPython(
    { ...files, "_witness_web.py": WEB_HARNESS, "_witness_start.py": needs },
    [
      {
        kind: "py",
        label: "requests",
        test: `import json, _witness_web\n_done = _witness_web.main(${literal(JSON.stringify(requests))})\nraise Fail(json.dumps(_done, default=str))`,
      },
    ],
    { limitMs: 60_000, figures: false, entry: "_witness_start.py" },
  );
  if (run.unavailable || run.timedOut || run.error)
    return failed(run, checks, run.error ?? "It stopped.");
  const got = run.results[0]?.got ?? "";
  let done: { answers: ServerAnswer[]; printed: string };
  try {
    done = JSON.parse(got) as typeof done;
  } catch {
    return failed(run, checks, got.replace(/^error: /, "") || "The app did not start.");
  }
  return {
    results: await askServer(checks, (_, index) =>
      Promise.resolve(done.answers[index] ?? { ok: false, error: "The app stopped." }),
    ),
    printed: done.printed ? tidy(done.printed).split("\n") : [],
    problems: [],
    table: null,
  };
}

/** Runs a Python task's files and checks in the browser, as the server's Run button does. */
export async function execPython(files: Files, checks: readonly Check[]): Promise<ExecResult> {
  if (checks.length === 0 || checks.every(isPyCheck)) {
    const run = await runPython(files, checks.filter(isPyCheck), { limitMs: 60_000 });
    if (run.unavailable || run.timedOut) return failed(run, checks, run.error ?? "It stopped.");
    return {
      results: run.results,
      printed: run.printed,
      problems: [],
      table: null,
      figures: run.figures,
    };
  }
  if (isServerTask(checks)) return execWebApp(files, checks);
  // A program is given text and prints text.
  const isProgram = (check: Check): check is Extract<Check, { kind: "call" | "output" }> =>
    check.kind === "output" ||
    (check.kind === "call" && (check.args.length === 0 || typeof check.args[0] === "string"));
  if (!checks.every(isProgram)) throw new Error("These checks need Witness's servers.");

  const typed = checks.map((check) => {
    const first = check.kind === "call" ? check.args[0] : undefined;
    return typeof first === "string" ? first : "";
  });
  const inputs = [...new Set(typed)];
  const programs: PyCheck[] = inputs.map((input, i) => ({
    kind: "py",
    label: `run ${String(i)}`,
    test: RUN_PROGRAM(input),
  }));
  // The harness runs its entry file first; the student's program must only run with its input.
  const run = await runPython({ ...files, "_witness_start.py": "" }, programs, {
    limitMs: 30_000,
    figures: false,
    entry: "_witness_start.py",
  });
  if (run.unavailable || run.timedOut) return failed(run, checks, run.error ?? "It stopped.");
  const ran = new Map(inputs.map((input, i) => [input, readRan(run.results[i])]));
  const results = checks.map((check, i): CheckResult => {
    const { printed, error } = ran.get(typed[i] ?? "") ?? { printed: "", error: "It did not run." };
    if (check.kind === "output")
      return error
        ? {
            label: check.label,
            passed: false,
            expected: check.expected.join("\n"),
            got: `error: ${error}`,
          }
        : judgeOutput(check, lines(printed));
    return judgeCall(check, error ? { ok: false, error } : { ok: true, value: tidy(printed) });
  });
  const first = ran.get(inputs[0] ?? "");
  return {
    results,
    printed: [
      ...(first?.printed ? tidy(first.printed).split("\n") : []),
      ...(first?.error ? first.error.split("\n") : []),
    ],
    problems: [],
    table: null,
  };
}
