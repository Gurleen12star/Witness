import { PAIR_FILE, type PairLanguage, type PairTest } from "@witness/content/pair";
import type { Files } from "@witness/shared";

/** What each test gave: whether it's as wanted, and the value as the language shows it. */
export type PairResult = { name: string; expr: string; want: string; ok: boolean; got: string };
export type PairRun = { results: PairResult[]; printed: string[]; problem: string | null };

type Raw = { ok: boolean; got: string };
const isRaw = (value: unknown): value is Raw =>
  Boolean(value) &&
  typeof (value as Raw).ok === "boolean" &&
  typeof (value as Raw).got === "string";

const named = (tests: readonly PairTest[], raw: readonly (Raw | undefined)[]): PairResult[] =>
  tests.map((test, i) => ({
    ...test,
    ok: raw[i]?.ok ?? false,
    got: raw[i]?.got ?? "It didn't run.",
  }));

/** Python: one check evaluates every test, and hands all answers back in its message. */
const PYTHON = (tests: readonly PairTest[]) => `
import json as _json
_out = []
for _expr, _want in _json.loads(${JSON.stringify(JSON.stringify(tests.map((t) => [t.expr, t.want])))}):
    try:
        _got = eval(_expr)
        _out.append({"ok": not _want.strip() or repr(_got) == repr(eval(_want)) or _got == eval(_want), "got": repr(_got)[:400]})
    except Exception as _problem:
        _out.append({"ok": False, "got": type(_problem).__name__ + ": " + str(_problem)[:300]})
raise Fail(_json.dumps(_out))
`;

/** JavaScript: a function beside the student's code that evaluates the test with that number. */
const JAVASCRIPT = (tests: readonly PairTest[]) => `
function __pairShow(value) {
  if (value === undefined) return "undefined";
  if (typeof value === "number" && !Number.isFinite(value)) return String(value);
  return JSON.stringify(value) ?? String(value);
}
const __pairTests = [
${tests.map(({ expr, want }) => `  [() => (${expr}), () => (${want.trim() || "undefined"}), ${String(!want.trim())}],`).join("\n")}
];
function __pair(at) {
  const [run, want, free] = __pairTests[at];
  try {
    const got = __pairShow(run());
    return { ok: free || got === __pairShow(want()), got: got.slice(0, 400) };
  } catch (problem) {
    return { ok: false, got: String(problem).slice(0, 300) };
  }
}
`;

const parse = (text: string | undefined): unknown => {
  try {
    return JSON.parse((text ?? "").replace(/^error: /, ""));
  } catch {
    return null;
  }
};

/**
 * Whether a JavaScript test can be read at all: it's written into the program, where one typo
 * would stop the others. Python reads each by itself.
 */
export async function readable(language: PairLanguage, expr: string): Promise<boolean> {
  if (!expr.trim()) return false;
  if (language === "python") return true;
  const { parse: read } = await import("acorn");
  try {
    read(`(${expr});`, { ecmaVersion: "latest" });
    return true;
  } catch {
    return false;
  }
}

/** Runs tests on a program, in the browser. Never rejects: what went wrong is in `problem`. */
export async function runPair(
  language: PairLanguage,
  program: string,
  tests: readonly PairTest[],
): Promise<PairRun> {
  try {
    if (language === "python") {
      const { runPython } = await import("../python/runtime");
      const run = await runPython(
        { [PAIR_FILE.python]: program } as Files,
        [{ kind: "py", label: "pair", test: PYTHON(tests) }],
        { limitMs: 20_000, figures: false },
      );
      const raw = parse(run.results[0]?.got);
      const problem = run.error ?? (Array.isArray(raw) ? null : "The program did not finish.");
      return {
        results: named(tests, Array.isArray(raw) ? raw.map((x) => (isRaw(x) ? x : undefined)) : []),
        printed: run.error ? [] : run.printed,
        problem: run.unavailable ? "Python could not start. Check your connection." : problem,
      };
    }
    const { withHiddenRunner } = await import("../workspace/run/headless");
    return await withHiddenRunner(async (runner) => {
      const outcome = await runner.run(
        { [PAIR_FILE.javascript]: `${program}\n${JAVASCRIPT(tests)}` } as Files,
        tests.map((_, i) => ({
          kind: "call" as const,
          label: String(i),
          fn: "__pair",
          args: [i],
          expected: null,
        })),
        PAIR_FILE.javascript,
        "javascript",
      );
      const raw = outcome.results.map((result) => parse(result.got));
      const first = outcome.results[0]?.got ?? "";
      const all = raw.map((value) => (isRaw(value) ? value : undefined));
      return {
        results: named(tests, all),
        printed: [],
        problem: all.some(Boolean) || !tests.length ? null : first.replace(/^error: /, ""),
      };
    });
  } catch (error) {
    return {
      results: named(tests, []),
      printed: [],
      problem: error instanceof Error ? error.message : "The tests didn't run.",
    };
  }
}
