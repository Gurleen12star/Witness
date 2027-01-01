import type { Check, CheckResult } from "./curriculum.js";

/**
 * Python for data and machine learning. One harness, written in Python, runs a student's
 * `main.py` and then each `py` check in the same namespace. The browser runs it in Pyodide and the
 * server runs it in CPython, so a check means the same thing in both places.
 *
 * A job goes in as JSON on standard input; the answer comes back as one line on standard output,
 * after a marker, so nothing the student prints can be mistaken for it.
 */

/**
 * The line the harness's answer starts with. Not a NUL character: the browser's Python drops those
 * from what it prints, and then the answer is never found.
 */
export const PY_MARKER = "\u0001WITNESS-PY\u0001";

/** The most text a run may print before it is cut, in characters. */
export const PY_PRINT_LIMIT = 32_000;

/** The most figures one run hands back, and their size. */
export const PY_FIGURE_LIMIT = 4;

/** What a check can use besides the student's own names: no problem may ask for one of these. */
export const PY_HELPER_NAMES: readonly string[] = [
  "check",
  "close",
  "expect_close",
  "expect_equal",
  "shape_of",
  "shown",
  "Fail",
  "source",
  "imports",
  "printed",
];

export type PyCheck = Extract<Check, { kind: "py" }>;

export type PyJob = {
  /** The file to run first, usually `main.py`. */
  entry: string;
  checks: { label: string; test: string }[];
  /** Send back the figures matplotlib drew, as PNG data URLs. */
  figures: boolean;
};

export type PyAnswer = {
  results: { label: string; passed: boolean; expected?: string; got?: string }[];
  printed: string;
  /** Why the program stopped, in the student's terms, or null. */
  error: string | null;
  figures: string[];
  /** How long the student's code took, in milliseconds. */
  ms: number;
};

export const isPyCheck = (check: Check): check is PyCheck => check.kind === "py";

/** Whether a set of checks is graded by the Python harness. */
export const usesPyHarness = (checks: readonly Check[]): boolean =>
  checks.length > 0 && checks.every(isPyCheck);

/** The job for a set of checks. */
export const pyJob = (checks: readonly PyCheck[], figures = true, entry = "main.py"): PyJob => ({
  entry,
  checks: checks.map(({ label, test }) => ({ label, test })),
  figures,
});

/** Reads the harness's answer from what the process printed; null if there isn't one. */
export function readPyAnswer(stdout: string): PyAnswer | null {
  const at = stdout.lastIndexOf(PY_MARKER);
  if (at < 0) return null;
  try {
    const value: unknown = JSON.parse(stdout.slice(at + PY_MARKER.length).trim());
    if (!value || typeof value !== "object") return null;
    const answer = value as Partial<PyAnswer>;
    if (!Array.isArray(answer.results) || typeof answer.printed !== "string") return null;
    return {
      results: answer.results
        .filter(
          (item): item is PyAnswer["results"][number] =>
            !!item && typeof item.label === "string" && typeof item.passed === "boolean",
        )
        .map((item) => ({
          label: item.label,
          passed: item.passed,
          ...(typeof item.expected === "string" ? { expected: item.expected } : {}),
          ...(typeof item.got === "string" ? { got: item.got } : {}),
        })),
      printed: answer.printed.slice(0, PY_PRINT_LIMIT),
      error: typeof answer.error === "string" ? answer.error : null,
      figures: Array.isArray(answer.figures)
        ? answer.figures
            .filter(
              (src): src is string =>
                typeof src === "string" && src.startsWith("data:image/png;base64,"),
            )
            .slice(0, PY_FIGURE_LIMIT)
        : [],
      ms: typeof answer.ms === "number" && Number.isFinite(answer.ms) ? answer.ms : 0,
    };
  } catch {
    return null;
  }
}

/** The answer as check results, in the order of the checks, whatever the harness sent. */
export function pyResults(checks: readonly PyCheck[], answer: PyAnswer | null): CheckResult[] {
  return checks.map((check, index) => {
    const found = answer?.results[index];
    // What the test wants is known even when the program stops before giving anything back.
    const want = check.want === undefined ? {} : { expected: check.want };
    if (found && found.label === check.label)
      return found.passed || found.expected !== undefined ? found : { ...want, ...found };
    return {
      label: check.label,
      passed: false,
      ...want,
      got: `error: ${answer?.error ?? "The program did not finish."}`,
    };
  });
}

/**
 * The harness. It has no imports a plain CPython lacks, loads numpy and matplotlib only if the
 * student did, and never lets a check see another check's changes to the namespace.
 */
export const PY_HARNESS = String.raw`
import ast, base64, builtins, io, json, math, os, random, sys, time, traceback

MARKER = "\u0001WITNESS-PY\u0001"
LIMIT = ${PY_PRINT_LIMIT}
FIGURES = ${PY_FIGURE_LIMIT}
os.environ.setdefault("MPLBACKEND", "Agg")


class Fail(Exception):
    def __init__(self, message="", expected=None, got=None):
        super().__init__(message)
        self.expected = expected
        self.got = got


class Capped(io.StringIO):
    """Standard output that stops keeping text past the limit."""

    def __init__(self):
        super().__init__()
        self.full = False

    def write(self, text):
        if self.full:
            return len(text)
        room = LIMIT - self.tell()
        if len(text) > room:
            super().write(text[:room])
            self.full = True
            return len(text)
        return super().write(text)


def shown(value, depth=0):
    """A value as a student would read it: short, and never thousands of numbers."""
    try:
        np = sys.modules.get("numpy")
        if np is not None and isinstance(value, np.ndarray):
            text = np.array2string(value, precision=4, threshold=24, edgeitems=3, separator=", ")
            return f"array({text}) shape={tuple(value.shape)}"
        pd = sys.modules.get("pandas")
        if pd is not None and isinstance(value, (pd.DataFrame, pd.Series)):
            return f"{type(value).__name__} shape={tuple(value.shape)}\n{value.head(5).to_string()}"
        if isinstance(value, float):
            return repr(round(value, 6))
        text = repr(value)
        return text if len(text) <= 300 else text[:297] + "..."
    except Exception:
        return "<a value that could not be shown>"


def numpy_or_none():
    try:
        import numpy
        return numpy
    except Exception:
        return None


def as_number_list(value):
    np = numpy_or_none()
    if np is not None:
        try:
            return np.asarray(value, dtype=float)
        except Exception:
            return None
    try:
        if isinstance(value, (int, float)):
            return [float(value)]
        return [float(item) for item in value]
    except Exception:
        return None


def close(got, expected, tol=1e-6):
    """True when two numbers, lists or arrays agree to within tol (absolute or relative)."""
    np = numpy_or_none()
    if isinstance(expected, (int, float)) and isinstance(got, (int, float)) and not isinstance(got, bool):
        return math.isfinite(got) and abs(got - expected) <= tol * max(1.0, abs(expected))
    a, b = as_number_list(got), as_number_list(expected)
    if a is None or b is None:
        return False
    if np is not None:
        if a.shape != b.shape or not np.all(np.isfinite(a)):
            return False
        return bool(np.all(np.abs(a - b) <= tol * np.maximum(1.0, np.abs(b))))
    if len(a) != len(b):
        return False
    return all(math.isfinite(x) and abs(x - y) <= tol * max(1.0, abs(y)) for x, y in zip(a, b))


def shape_of(value):
    shape = getattr(value, "shape", None)
    if shape is not None:
        return tuple(int(n) for n in shape)
    if isinstance(value, (list, tuple)):
        return (len(value),) + (shape_of(value[0]) if value else ())
    return ()


def check(condition, message="", expected=None, got=None):
    if not condition:
        raise Fail(message, expected, got)


def expect_close(got, expected, tol=1e-6, message=""):
    if not close(got, expected, tol):
        raise Fail(message, shown(expected), shown(got))


def expect_equal(got, expected, message=""):
    if got != expected:
        raise Fail(message, shown(expected), shown(got))


def imported_modules(text):
    names = set()
    try:
        tree = ast.parse(text)
    except SyntaxError:
        return names
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            names.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            names.add(node.module.split(".")[0])
    return names


def student_error(error, entry):
    """The error, with only the student's own lines of the traceback: main.py and the files beside it."""
    home = os.getcwd() + os.sep

    def own(name):
        if name == entry:
            return entry
        full = os.path.abspath(name)
        inside = full.startswith(home) and "site-packages" not in full and "python3" not in full[len(home):]
        return full[len(home):] if inside and os.path.exists(full) else None

    lines = []
    for frame in traceback.extract_tb(error.__traceback__):
        name = own(frame.filename)
        if name and frame.line and "harness" not in name:
            where = f"line {frame.lineno}" if name == entry else f"{name}, line {frame.lineno}"
            lines.append(f"{where}: {frame.line}")
    if isinstance(error, SyntaxError) and error.filename and error.filename != entry and own(error.filename):
        lines.append(f"{own(error.filename)}, line {error.lineno}: {(error.text or '').strip()}")
    head = f"{type(error).__name__}: {error}"
    return "\n".join([head] + lines[-4:])


def figures():
    plt_mod = sys.modules.get("matplotlib.pyplot")
    if plt_mod is None:
        return []
    out = []
    for number in plt_mod.get_fignums()[:FIGURES]:
        fig = plt_mod.figure(number)
        buffer = io.BytesIO()
        fig.savefig(buffer, format="png", dpi=80, bbox_inches="tight")
        out.append("data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode())
    return out


def typed_answers():
    """input() without a keyboard: each call takes the next line of input.txt, if there is one."""
    try:
        with open("input.txt", encoding="utf-8") as handle:
            lines = handle.read().splitlines()
    except OSError:
        lines = None

    def typed(prompt=""):
        if lines is None:
            raise EOFError("input() has nobody to ask here. Put the answers into a file called input.txt, one on each line")
        if not lines:
            raise EOFError("input() asked again, but input.txt has no more lines")
        answer = lines.pop(0)
        print(f"{prompt}{answer}")
        return answer

    return typed


def main(job):
    entry = job.get("entry") or "main.py"
    with open(entry, encoding="utf-8") as handle:
        text = handle.read()
    random.seed(0)
    if "numpy" in imported_modules(text):
        try:
            import numpy
            numpy.random.seed(0)
        except Exception:
            pass
    namespace = {"__name__": "__main__", "__file__": entry}
    builtins.input = typed_answers()
    out = Capped()
    real = sys.stdout
    error = None
    started = time.perf_counter()
    sys.stdout = out
    try:
        exec(compile(text, entry, "exec"), namespace)
    except SystemExit:
        pass
    except BaseException as caught:
        error = student_error(caught, entry)
    finally:
        sys.stdout = real
    ms = round((time.perf_counter() - started) * 1000)
    printed = out.getvalue()
    if out.full:
        printed += "\n(the rest of the output was cut)"
    printed_lines = [line.rstrip() for line in printed.splitlines()]
    helpers = {
        "check": check,
        "close": close,
        "expect_close": expect_close,
        "expect_equal": expect_equal,
        "shape_of": shape_of,
        "shown": shown,
        "Fail": Fail,
        "source": text,
        "imports": imported_modules(text),
        "printed": printed_lines,
    }
    results = []
    for item in job.get("checks", []):
        label = item.get("label", "")
        if error is not None:
            results.append({"label": label, "passed": False, "got": "error: " + error.splitlines()[0]})
            continue
        scope = dict(namespace)
        scope.update(helpers)
        quiet = Capped()
        sys.stdout = quiet
        try:
            exec(compile(item.get("test", ""), "<check>", "exec"), scope)
            results.append({"label": label, "passed": True})
        except Fail as failed:
            result = {"label": label, "passed": False}
            if failed.expected is not None:
                result["expected"] = str(failed.expected)
            if failed.got is not None:
                result["got"] = str(failed.got)
            elif str(failed):
                result["got"] = str(failed)
            results.append(result)
        except BaseException as caught:
            results.append({"label": label, "passed": False, "got": f"error: {type(caught).__name__}: {caught}"})
        finally:
            sys.stdout = real
    try:
        pictures = figures() if job.get("figures") else []
    except Exception:
        pictures = []
    answer = {"results": results, "printed": printed, "error": error, "figures": pictures, "ms": ms}
    real.write("\n" + MARKER + json.dumps(answer) + "\n")
    real.flush()


# In the browser this text runs with the job already set and main() is called after it. Without the
# second test, the student's program would run twice there: once for nothing, then for real.
if __name__ == "__main__" and "_witness_job" not in globals():
    main(json.loads(sys.stdin.read() or "{}"))
`;
