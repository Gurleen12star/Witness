import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PYTHON_TRACER, run } from "@witness/mini";
import type { DeskCourseId, SimSource } from "@witness/shared";
import { programKey, programsOf, type Traces } from "../src/desk/notes/book.js";
import type { NotesModule } from "../src/desk/notes/parse.js";

/**
 * Runs every program the textbook plays. Python's steps are recorded with CPython and kept in
 * `textbook/traces.json`. C, C++ and Java are compiled once with the real compilers, and the
 * site's own engine must print the same; what passed is remembered by the program's text, so only
 * new or changed programs run again. A program that fails stops the build, with its lesson.
 */
const MOST_STEPS = 260;
type Kept = Traces & { checked?: string[] };

export function recordPrograms(notes: [DeskCourseId, NotesModule[]][], file: string): Traces {
  const kept = (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}) as Kept & {
    "": unknown;
  };
  const passed = new Set((kept[""] as { steps: string[] } | undefined)?.steps ?? []);
  const used = new Map<string, { program: SimSource; lesson: string }>();
  for (const [, modules] of notes)
    for (const module of modules)
      for (const lesson of module.lessons)
        for (const program of programsOf(lesson.blocks))
          used.set(programKey(program), { program, lesson: lesson.id });

  const traces: Traces = {};
  const good: string[] = [];
  const wrong: string[] = [];
  for (const [key, { program, lesson }] of [...used].sort(([a], [b]) => a.localeCompare(b))) {
    if (program.language === "python") {
      const old = kept[key];
      const made = old ?? record(program);
      if ("why" in made) wrong.push(`${lesson}: ${made.why}\n${program.code}`);
      else traces[key] = made;
    } else if (passed.has(key)) good.push(key);
    else {
      const why = compare(program);
      if (why) wrong.push(`${lesson}: ${why}\n${program.code}`);
      else good.push(key);
    }
  }
  if (wrong.length > 0) throw new Error(wrong.join("\n----\n"));
  // The checked programs stand under the empty key, in the same shape as the rest.
  writeFileSync(file, `${JSON.stringify({ "": { steps: good, out: "" }, ...traces })}\n`);
  return traces;
}

type Ran = { steps: unknown[]; out: string };
function record(program: SimSource): Ran | { why: string } {
  const done = spawnSync(
    "python3",
    [
      "-I",
      "-c",
      `import json, sys\njob = json.load(sys.stdin)\nspace = {}\nexec(job["tracer"], space)\nprint(json.dumps(space["record"](job["code"], job["typed"], None, 2000), ensure_ascii=False))`,
    ],
    {
      input: JSON.stringify({
        tracer: PYTHON_TRACER,
        code: program.code,
        typed: program.typed ?? "",
      }),
      encoding: "utf8",
      maxBuffer: 1 << 28,
      timeout: 60_000,
    },
  );
  if (done.status !== 0) return { why: done.stderr };
  const got = JSON.parse(done.stdout) as Ran & { error: { message: string } | null };
  if (got.error) return { why: got.error.message };
  if (got.steps.length > MOST_STEPS || got.steps.length < 2)
    return {
      why: `${String(got.steps.length)} steps: a simulation has 2 to ${String(MOST_STEPS)}`,
    };
  return { steps: got.steps, out: got.out };
}

function compare(program: SimSource): string | null {
  const { language, code, typed = "" } = program;
  if (language === "python" || language === "javascript") return null;
  const mine = run(code, language, { input: typed, record: true, limits: { steps: 4000 } });
  if (mine.error) return `line ${String(mine.error.line)}: ${mine.error.message}`;
  if (mine.steps.length > MOST_STEPS || mine.steps.length < 2)
    return `${String(mine.steps.length)} steps: a simulation has 2 to ${String(MOST_STEPS)}`;
  const dir = mkdtempSync(join(tmpdir(), "witness-sim-"));
  try {
    const name = language === "java" ? "Main.java" : `main.${language}`;
    writeFileSync(join(dir, name), code);
    const [make, args, go, rest] =
      language === "java"
        ? (["javac", [name], "java", ["-Xshare:auto", "Main"]] as const)
        : ([
            language === "c" ? "gcc" : "g++",
            [language === "c" ? "-std=c17" : "-std=c++20", "-o", "main", name, "-lm"],
            join(dir, "main"),
            [],
          ] as const);
    const options = { cwd: dir, encoding: "utf8", timeout: 60_000 } as const;
    const built = spawnSync(make, args, options);
    if (built.status !== 0) return built.stderr.replace(/^Picked up .*\n/gm, "");
    const real = spawnSync(go, rest, { ...options, input: typed });
    if (real.stdout !== mine.out)
      return `the compiler's program prints\n${real.stdout}\nand the site's engine prints\n${mine.out}`;
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
