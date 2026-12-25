import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Check, CheckResult, Files, NativeLanguage } from "@witness/shared";
import {
  PY_HARNESS,
  judgeCall,
  judgeOutput,
  pyJob,
  pyResults,
  readPyAnswer,
  usesPyHarness,
  type PyCheck,
} from "@witness/shared";
import { converse, run, type Conversation } from "./sandbox.js";

/**
 * Runs and grades programs in Python, Java, Go, C# and C++. A task is one of two kinds:
 *
 * - a program that reads standard input and prints (checks `__run`: input in, text out), or
 * - a server (checks `__request`: a request in, a status and body out), which a harness boots
 *   from the student's code: FastAPI or Django for Python, `NewHandler()` for Go, Spring
 *   controllers for Java, `App.Configure` for C#.
 */
export const RUN_FN = "__run";
export const REQUEST_FN = "__request";
export const EVAL_FN = "__eval";

const HERE = dirname(fileURLToPath(import.meta.url));
const HARNESS = join(HERE, "harness");

export const NATIVE_LIMITS = {
  /** One run of a program, from start to finish. */
  runMs: 5_000,
  /** Compiling. The first .NET build in a while is the slowest. */
  buildMs: 45_000,
  /** A server booting and saying it is ready. */
  startMs: 25_000,
  /** One request to a booted server. */
  requestMs: 5_000,
  /** A data or machine-learning run: importing pandas and scikit-learn alone takes a second. */
  pyDataMs: 20_000,
  parallel: 2,
  queue: 40,
};

export class NativeBusyError extends Error {
  constructor() {
    super("Grading is busy");
    this.name = "NativeBusyError";
  }
}

let running = 0;
const waiting: (() => void)[] = [];
async function turn<T>(work: () => Promise<T>): Promise<T> {
  if (running >= NATIVE_LIMITS.parallel) {
    if (waiting.length >= NATIVE_LIMITS.queue) throw new NativeBusyError();
    await new Promise<void>((resolve) => waiting.push(resolve));
  } else running += 1;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}

export type NativeRun = {
  results: CheckResult[];
  /** Charts a data run drew, as PNG data URLs. */
  figures?: string[];
  /** What the program printed for its first check, to show as the console. */
  printed: string[];
  /** Why it could not run at all: the compiler's complaint. */
  problems: string[];
};

const SAFE_PATH = /^[A-Za-z0-9_][A-Za-z0-9_./-]*$/;

export const isServerTask = (checks: readonly Check[]) =>
  checks.some(
    (check) => check.kind === "call" && (check.fn === REQUEST_FN || check.fn === EVAL_FN),
  );

export function runNative(
  files: Files,
  checks: readonly Check[],
  language: NativeLanguage,
): Promise<NativeRun> {
  return turn(() => runOne(files, checks, language));
}

const fail = (checks: readonly Check[], problem: string): NativeRun => ({
  results: checks.map((check) => ({
    label: check.label,
    passed: false,
    expected: "expected" in check ? shown(check.expected) : "",
    got: `error: ${problem}`,
  })),
  printed: [],
  problems: [problem],
});

const shown = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value));

async function runOne(
  files: Files,
  checks: readonly Check[],
  language: NativeLanguage,
): Promise<NativeRun> {
  const entries = Object.entries(files).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  if (entries.length > 40) return fail(checks, "Too many files.");
  for (const [name] of entries) {
    if (!SAFE_PATH.test(name) || name.includes(".."))
      return fail(checks, `Unsafe file name: ${name}`);
  }
  const dir = await mkdtemp(join(tmpdir(), "witness-run-"));
  const clean = (text: string) =>
    text
      .split(dir)
      .join(".")
      .replace(/Picked up [A-Z_]+: [^\n]*\n?/g, "")
      .split("\n")
      .slice(0, 40)
      .join("\n")
      .slice(0, 4_000)
      .trim();
  try {
    await mkdir(join(dir, ".tmp"), { recursive: true });
    for (const [name, text] of entries) {
      const target = resolve(dir, name);
      if (!target.startsWith(dir + sep)) return fail(checks, `Unsafe file name: ${name}`);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text);
    }
    if (language === "python" && usesPyHarness(checks))
      return await pyChecks(dir, checks as readonly PyCheck[], entries, clean);
    const server = isServerTask(checks);
    const prepare = PREPARE[language];
    const prepared = await prepare(dir, entries, server, clean);
    if (prepared.problem) return fail(checks, prepared.problem);
    return server
      ? await serveChecks(dir, checks, prepared, clean)
      : await programChecks(dir, checks, prepared, clean);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

type Prepared = {
  problem?: string;
  /** The command and arguments that start the program or the server harness. */
  command: string;
  args: string[];
  env: Record<string, string>;
  memoryMb?: number;
  /** null: no cap on file size (.NET maps a huge sparse file, which any cap kills). */
  fileMb?: number | null;
};

type Prepare = (
  dir: string,
  entries: [string, string][],
  server: boolean,
  clean: (text: string) => string,
) => Promise<Prepared>;

const NONE: Prepared = { command: "", args: [], env: {} };

async function build(
  dir: string,
  command: string,
  args: string[],
  env: Record<string, string>,
  clean: (text: string) => string,
  ms = NATIVE_LIMITS.buildMs,
): Promise<string | null> {
  const done = await run(command, args, {
    cwd: dir,
    timeoutMs: ms,
    env,
    network: true,
    maxOutput: 256 * 1024,
    fileMb: command === "dotnet" ? null : 2048,
  });
  if (done.timedOut) return "The compiler took too long.";
  if (done.code === 0) return null;
  return clean(`${done.stdout}\n${done.stderr}`) || "It did not compile.";
}

const PREPARE: Record<NativeLanguage, Prepare> = {
  python: async (dir, entries, server) => {
    const names = entries.map(([name]) => name);
    if (!server) {
      const entry = names.includes("main.py")
        ? "main.py"
        : (names.find((n) => n.endsWith(".py")) ?? "main.py");
      return {
        command: "python3",
        args: ["-B", entry],
        env: { PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" },
        memoryMb: 768,
      };
    }
    const django = names.some((name) => name.startsWith("shop/"));
    if (django) {
      await mkdir(join(dir, "shop"), { recursive: true });
      if (!names.includes("shop/__init__.py")) await writeFile(join(dir, "shop/__init__.py"), "");
    }
    await cp(join(HARNESS, "harness.py"), join(dir, "_witness_harness.py"));
    return {
      command: "python3",
      args: ["-B", "_witness_harness.py", django ? "django" : "fastapi"],
      env: { PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" },
      memoryMb: 1024,
    };
  },

  go: async (dir, _entries, server, clean) => {
    await writeFile(join(dir, "go.mod"), "module student\n\ngo 1.24\n");
    if (server) await cp(join(HARNESS, "harness.go.txt"), join(dir, "witness_harness.go"));
    const env = {
      GOCACHE: "/tmp/witness-go-cache",
      GOPATH: join(dir, "gopath"),
      GOFLAGS: "-mod=mod",
      GOPROXY: "off",
      GOTOOLCHAIN: "local",
      CGO_ENABLED: "0",
      GOMAXPROCS: "2",
    };
    const problem = await build(dir, "go", ["build", "-o", "prog", "."], env, clean);
    if (problem) return { ...NONE, problem };
    return { command: "./prog", args: [], env: { GOMAXPROCS: "2", GOMEMLIMIT: "300MiB" } };
  },

  java: async (dir, entries, server, clean) => {
    const sources = entries.map(([name]) => name).filter((name) => name.endsWith(".java"));
    if (sources.length === 0) return { ...NONE, problem: "There is no .java file." };
    if (server) await cp(join(HARNESS, "java"), join(dir, "_witness"), { recursive: true });
    const all = server
      ? [...sources, ...(await javaFiles(join(dir, "_witness"), "_witness"))]
      : sources;
    const problem = await build(
      dir,
      "javac",
      ["-parameters", "-encoding", "UTF-8", "-d", "out", ...all],
      { JAVA_TOOL_OPTIONS: "" },
      clean,
    );
    if (problem) return { ...NONE, problem };
    const main = mainClass(entries);
    return {
      command: "java",
      args: [
        "-Xmx192m",
        "-Xss512k",
        "-XX:+UseSerialGC",
        "-XX:TieredStopAtLevel=1",
        "-cp",
        "out",
        ...(server ? ["witness.Harness", "out"] : [main]),
      ],
      env: { JAVA_TOOL_OPTIONS: "" },
    };
  },

  cpp: async (dir, entries, _server, clean) => {
    const sources = entries.map(([name]) => name).filter((name) => name.endsWith(".cpp"));
    // A problem's runner includes the student's file, so that one is compiled through it.
    const units = sources.includes("runner.cpp") ? ["runner.cpp"] : sources;
    if (!units.length) return { ...NONE, problem: "There is no .cpp file." };
    const problem = await build(
      dir,
      "g++",
      ["-std=c++20", "-O1", "-Wall", "-Wno-unused", "-pthread", "-o", "prog", ...units],
      {},
      clean,
    );
    return problem ? { ...NONE, problem } : { command: "./prog", args: [], env: {}, memoryMb: 512 };
  },

  csharp: async (dir, entries, server, clean) => {
    const names = entries.map(([name]) => name);
    if (!names.some((name) => name.endsWith(".cs")))
      return { ...NONE, problem: "There is no .cs file." };
    const sdk = server ? "Microsoft.NET.Sdk.Web" : "Microsoft.NET.Sdk";
    await writeFile(
      join(dir, "app.csproj"),
      `<Project Sdk="${sdk}">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <NuGetAudit>false</NuGetAudit>
    <UseAppHost>false</UseAppHost>
    <InvariantGlobalization>true</InvariantGlobalization>
    <TreatWarningsAsErrors>false</TreatWarningsAsErrors>
    <RestoreSources>${join(tmpdir(), "witness-empty-feed")}</RestoreSources>
    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>
  </PropertyGroup>
  <ItemGroup>
    ${names
      .filter((name) => name.endsWith(".cs"))
      .map((name) => `<Compile Include="${name}" />`)
      .join("\n    ")}
    ${server ? `<Compile Include="_Harness.cs" />` : ""}
  </ItemGroup>
</Project>
`,
    );
    await mkdir(join(tmpdir(), "witness-empty-feed"), { recursive: true });
    if (server) await cp(join(HARNESS, "Harness.cs.txt"), join(dir, "_Harness.cs"));
    const env = {
      DOTNET_CLI_TELEMETRY_OPTOUT: "1",
      DOTNET_NOLOGO: "1",
      DOTNET_SKIP_FIRST_TIME_EXPERIENCE: "1",
      DOTNET_GENERATE_ASPNET_CERTIFICATE: "false",
      DOTNET_CLI_HOME: dir,
      DOTNET_ROOT: "/usr/lib/dotnet",
      MSBUILDDISABLENODEREUSE: "1",
      DOTNET_gcServer: "0",
    };
    const problem = await build(
      dir,
      "dotnet",
      ["build", "-c", "Release", "-o", "out", "--nologo", "-v", "q", "-clp:ErrorsOnly"],
      env,
      clean,
    );
    if (problem) return { ...NONE, problem };
    return {
      command: "dotnet",
      args: ["out/app.dll"],
      env: { ...env, DOTNET_GCHeapHardLimit: "0x14000000", ASPNETCORE_ENVIRONMENT: "Production" },
      fileMb: null,
    };
  },
};

async function javaFiles(root: string, prefix: string): Promise<string[]> {
  const { readdir } = await import("node:fs/promises");
  const out: string[] = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await javaFiles(join(root, entry.name), path)));
    else if (entry.name.endsWith(".java")) out.push(path);
  }
  return out;
}

/** The class with `main`: `Main` if there is one, else the first file that declares it. */
function mainClass(entries: [string, string][]): string {
  const withMain = entries.filter(
    ([name, text]) => name.endsWith(".java") && /static\s+void\s+main\s*\(/.test(text),
  );
  const named =
    withMain.find(([name]) => name === "Runner.java") ??
    withMain.find(([name]) => name === "Main.java") ??
    withMain[0];
  const name = named?.[0] ?? "Main.java";
  const text = named?.[1] ?? "";
  const pkg = /^\s*package\s+([\w.]+)\s*;/m.exec(text)?.[1];
  const cls = name.replace(/^.*\//, "").replace(/\.java$/, "");
  return pkg ? `${pkg}.${cls}` : cls;
}

/** Output compared the way `judgeOutput` does: no trailing spaces, no blank lines at the end. */
function lines(text: string): string[] {
  return text.replace(/\r\n/g, "\n").split("\n");
}

async function programChecks(
  dir: string,
  checks: readonly Check[],
  prepared: Prepared,
  clean: (text: string) => string,
): Promise<NativeRun> {
  const results: CheckResult[] = [];
  let printed: string[] | null = null;
  const cache = new Map<string, Awaited<ReturnType<typeof run>>>();
  const execute = async (stdin: string) => {
    const known = cache.get(stdin);
    if (known) return known;
    const done = await run(prepared.command, prepared.args, {
      cwd: dir,
      stdin,
      timeoutMs: NATIVE_LIMITS.runMs,
      env: prepared.env,
      ...(prepared.memoryMb ? { memoryMb: prepared.memoryMb } : {}),
      ...(prepared.fileMb === null ? { fileMb: null } : {}),
    });
    cache.set(stdin, done);
    return done;
  };
  for (const check of checks) {
    if (check.kind !== "call" && check.kind !== "output") {
      results.push({
        label: check.label,
        passed: false,
        expected: "",
        got: "error: This check does not apply here.",
      });
      continue;
    }
    const first = check.kind === "call" ? check.args[0] : undefined;
    const input = typeof first === "string" ? first : "";
    const done = await execute(input);
    printed ??= shownOutput(done, clean);
    const problem = done.timedOut
      ? `It ran for more than ${NATIVE_LIMITS.runMs / 1000} seconds, so it was stopped.`
      : done.truncated
        ? "It printed too much, so it was stopped."
        : done.code !== 0
          ? clean(done.stderr) || `It stopped with exit code ${done.code}.`
          : null;
    if (check.kind === "output") {
      results.push(
        problem
          ? {
              label: check.label,
              passed: false,
              expected: check.expected.join("\n"),
              got: `error: ${problem}`,
            }
          : judgeOutput(check, lines(done.stdout)),
      );
    } else {
      results.push(
        judgeCall(
          check,
          problem ? { ok: false, error: problem } : { ok: true, value: tidy(done.stdout) },
        ),
      );
    }
  }
  return { results, printed: printed ?? [], problems: [] };
}

/**
 * Python with the data stack: the shared harness runs main.py, then every check in its
 * namespace, and answers with one JSON line. The browser runs the same harness in Pyodide.
 */
async function pyChecks(
  dir: string,
  checks: readonly PyCheck[],
  entries: [string, string][],
  clean: (text: string) => string,
): Promise<NativeRun> {
  const names = entries.map(([name]) => name);
  const entry = names.includes("main.py")
    ? "main.py"
    : (names.find((n) => n.endsWith(".py")) ?? "main.py");
  await writeFile(join(dir, "_witness_py.py"), PY_HARNESS);
  const done = await run("python3", ["-B", "_witness_py.py"], {
    cwd: dir,
    stdin: JSON.stringify(pyJob(checks, true, entry)),
    timeoutMs: NATIVE_LIMITS.pyDataMs,
    env: {
      PYTHONDONTWRITEBYTECODE: "1",
      PYTHONIOENCODING: "utf-8",
      MPLBACKEND: "Agg",
      MPLCONFIGDIR: join(dir, ".tmp"),
      OMP_NUM_THREADS: "1",
      OPENBLAS_NUM_THREADS: "1",
    },
    memoryMb: 2048,
    maxOutput: 2 * 1024 * 1024,
  });
  if (done.timedOut)
    return fail(
      checks,
      `It ran for more than ${NATIVE_LIMITS.pyDataMs / 1000} seconds, so it was stopped.`,
    );
  const answer = readPyAnswer(done.stdout);
  if (!answer) return fail(checks, clean(done.stderr) || "The program did not finish.");
  const printed = lines(answer.printed);
  while (printed.length > 0 && printed.at(-1) === "") printed.pop();
  if (answer.error) printed.push(...answer.error.split("\n"));
  return {
    results: pyResults(checks, answer),
    printed: printed.slice(0, 200),
    problems: answer.error ? [answer.error] : [],
    figures: answer.figures,
  };
}

/** What the console shows for a run: what it printed, then why it stopped, if it did. */
function shownOutput(
  done: Awaited<ReturnType<typeof run>>,
  clean: (text: string) => string,
): string[] {
  const out = lines(done.stdout).slice(0, 200);
  while (out.length > 0 && out.at(-1) === "") out.pop();
  if (done.timedOut) out.push(`(stopped after ${NATIVE_LIMITS.runMs / 1000} seconds)`);
  else if (done.code !== 0 && done.stderr.trim() !== "")
    out.push(...clean(done.stderr).split("\n"));
  return out;
}

/** One string from the output: lines without trailing spaces, and nothing blank at the end. */
function tidy(text: string): string {
  const out = lines(text).map((line) => line.replace(/\s+$/, ""));
  while (out.length > 0 && out.at(-1) === "") out.pop();
  return out.join("\n");
}

async function serveChecks(
  dir: string,
  checks: readonly Check[],
  prepared: Prepared,
  clean: (text: string) => string,
): Promise<NativeRun> {
  const started = await converse(prepared.command, prepared.args, {
    cwd: dir,
    env: prepared.env,
    startMs: NATIVE_LIMITS.startMs,
    ...(prepared.memoryMb ? { memoryMb: prepared.memoryMb } : {}),
    ...(prepared.fileMb === null ? { fileMb: null } : {}),
  });
  if ("failed" in started)
    return fail(checks, clean(started.failed) || "The server did not start.");
  const talk: Conversation = started;
  const results: CheckResult[] = [];
  // Values one request hands to the next: a token from a login, an ETag from a read.
  const saved = new Map<string, string>();
  const fill = (text: string) =>
    text.replace(/\{\{([a-z][a-z0-9_]*)\}\}/gi, (_, name: string) => saved.get(name) ?? "");
  try {
    for (const check of checks) {
      if (check.kind !== "call") {
        results.push({
          label: check.label,
          passed: false,
          expected: "",
          got: "error: This check does not apply here.",
        });
        continue;
      }
      try {
        const spec = check.args[0] as Record<string, unknown> | undefined;
        const request: unknown =
          check.fn === EVAL_FN
            ? { exec: check.args[0] }
            : (JSON.parse(fill(JSON.stringify(spec))) as unknown);
        const raw = await talk.ask(JSON.stringify(request), NATIVE_LIMITS.requestMs);
        const answer = JSON.parse(raw) as { ok: boolean; value?: unknown; error?: string };
        if (!answer.ok) {
          results.push(
            judgeCall(check, { ok: false, error: answer.error ?? "The server failed." }),
          );
          continue;
        }
        let value =
          check.fn === EVAL_FN ? (answer.value as { value: unknown }).value : answer.value;
        if (check.fn === REQUEST_FN) {
          value = tidyResponse(value);
          const keep =
            spec && typeof spec["save"] === "object"
              ? (spec["save"] as { name?: string; from?: string })
              : null;
          if (keep?.name && keep.from) {
            const found = pick(value, keep.from);
            saved.set(keep.name, typeof found === "string" ? found : JSON.stringify(found ?? ""));
          }
          value = shape(value, check.expected);
        }
        results.push(judgeCall(check, { ok: true, value: value as never }));
      } catch (failure) {
        const why = failure instanceof Error ? failure.message : "The server failed.";
        results.push(
          judgeCall(check, { ok: false, error: `${why} ${clean(talk.errors())}`.trim() }),
        );
      }
    }
  } finally {
    talk.close();
  }
  return { results, printed: [], problems: [] };
}

/** A text body without the newline a framework may add; headers by lower-case name. */
function tidyResponse(value: unknown): unknown {
  if (value && typeof value === "object" && "body" in value) {
    const out = { ...(value as Record<string, unknown>) };
    if (typeof out["body"] === "string") out["body"] = out["body"].replace(/\r?\n+$/, "");
    return out;
  }
  return value;
}

/** The value at a dotted path: `body.token`, `headers.etag`. */
function pick(value: unknown, path: string): unknown {
  let here: unknown = value;
  for (const part of path.split(".")) {
    if (here && typeof here === "object") here = (here as Record<string, unknown>)[part];
    else return undefined;
  }
  return here;
}

/**
 * Cuts what came back down to what the check asks about: a check that expects only a status
 * ignores the body, and an expected "<string>" matches any non-empty string, such as a token.
 */
function shape(actual: unknown, expected: unknown): unknown {
  if (typeof expected === "string" && expected.startsWith("contains:"))
    return typeof actual === "string" && actual.includes(expected.slice(9)) ? expected : actual;
  if (expected === "<string>")
    return typeof actual === "string" && actual !== "" ? "<string>" : actual;
  if (Array.isArray(expected) && Array.isArray(actual))
    return actual.map((item, index) => shape(item, expected[index]));
  if (
    expected &&
    typeof expected === "object" &&
    actual &&
    typeof actual === "object" &&
    !Array.isArray(actual)
  ) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(expected)) {
      out[key] = shape(
        (actual as Record<string, unknown>)[key],
        (expected as Record<string, unknown>)[key],
      );
    }
    return out;
  }
  return actual;
}

export const nativeAssetsPresent = () => existsSync(join(HARNESS, "harness.py"));
