import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { run } from "@witness/mini";
import { DESK_COURSE_IDS, type Block, type Lesson } from "@witness/shared";
import { Script, createContext } from "node:vm";
import type { Fix, FixKind, FixLanguage, FixVersion } from "../src/desk/fixes/types.js";
import { LESSON_FILES } from "../src/desk/generated/load.js";
import { NOTE_FILES } from "../src/desk/notes/load.js";
import { DESK_PREFIX } from "../src/desk/prefix.js";

/**
 * Makes the quick fixes of every course from the programs in its lessons: one line to write, to
 * repair or to choose, or the output to foretell. Every changed program is run, and only changes
 * that print something else are used, so no wrong option is right by accident.
 */
type Source = { language: FixLanguage; code: string };
type Program = { title: string; lesson?: string; versions: Source[] };
type Ran = { out: string; ok: boolean };

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/* ---------------------------------------------------------------------------------- Running */

const RUNNER = `
import io, json, sys, contextlib, signal
jobs = json.load(sys.stdin)
class Stop(Exception): pass
def watch(most):
    left = [most]
    def trace(frame, event, arg):
        left[0] -= 1
        if left[0] < 0: raise Stop()
        return trace
    return trace
def late(*_): raise Stop()
signal.signal(signal.SIGALRM, late)
out = []
for code in jobs:
    text = io.StringIO()
    ok = True
    try:
        made = compile(code, "main.py", "exec")
        with contextlib.redirect_stdout(text):
            signal.setitimer(signal.ITIMER_REAL, 0.4)
            sys.settrace(watch(8000))
            try: exec(made, {"__name__": "__main__"})
            finally:
                sys.settrace(None)
                signal.setitimer(signal.ITIMER_REAL, 0)
    except BaseException as e:
        ok = False
    got = text.getvalue()
    out.append([got[:4000], ok])
print(json.dumps(out))
`;
function runPython(jobs: string[]): Ran[] {
  const done = spawnSync("python3", ["-I", "-c", RUNNER], {
    input: JSON.stringify(jobs),
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  if (done.status !== 0) throw new Error(done.stderr.slice(-2000));
  return (JSON.parse(done.stdout) as [string, boolean][]).map(([out, ok]) => ({ out, ok }));
}
function runScript(code: string): Ran {
  const lines: string[] = [];
  const show = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value));
  try {
    new Script(code).runInContext(
      createContext({
        console: { log: (...all: unknown[]) => lines.push(all.map(show).join(" ")) },
      }),
      { timeout: 300 },
    );
    return { out: lines.join("\n") + "\n", ok: true };
  } catch {
    return { out: lines.join("\n"), ok: false };
  }
}
function runAll(language: FixLanguage, jobs: string[]): Ran[] {
  if (language === "python") return runPython(jobs);
  if (language === "javascript") return jobs.map(runScript);
  return jobs.map((code) => {
    const got = run(code, language, { limits: { steps: 4_000 } });
    return { out: got.out, ok: !got.error };
  });
}

/* --------------------------------------------------------------------------------- Changing */

const SWAPS: [RegExp, string][] = [
  [/<=/g, "<"],
  [/>=/g, ">"],
  [/(?<![<=>!-])<(?![<=])(?![A-Za-z ,<>*&]*>)/g, "<="],
  [/(?<![<=>\-A-Za-z\]])>(?![>=])/g, ">="],
  [/==/g, "!="],
  [/!=/g, "=="],
  [/\+=/g, "="],
  [/\+=/g, "-="],
  [/-=/g, "+="],
  [/\*=/g, "+="],
  [/ \+ /g, " - "],
  [/ - /g, " + "],
  [/ \* /g, " + "],
  [/ % /g, " / "],
  [/ \/\/ /g, " % "],
  [/\bmax\b/g, "min"],
  [/\bmin\b/g, "max"],
  [/ and /g, " or "],
  [/ or /g, " and "],
  [/&&/g, "||"],
  [/\|\|/g, "&&"],
  [/\bTrue\b/g, "False"],
  [/\bFalse\b/g, "True"],
  [/\btrue\b/g, "false"],
  [/\bfalse\b/g, "true"],
  [/ \+ 1\b/g, ""],
  [/ - 1\b/g, ""],
  [/\+\+/g, "--"],
  [/\bleft\b/g, "right"],
  [/\bright\b/g, "left"],
  [/\blo\b/g, "hi"],
  [/\bhi\b/g, "lo"],
  [/\bnot /g, ""],
  [/ \^ /g, " | "],
  [/ & /g, " | "],
  [/ >> /g, " << "],
  [/\bi\b/g, "j"],
  [/\bfirst\b/g, "second"],
  [/\bfront\(/g, "back("],
  [/\bget\(/g, "getOrDefault("],
];
/** The line with one small thing changed, in every way that's known. */
function changesOf(line: string): string[] {
  const out = new Set<string>();
  const inText = (i: number) => (line.slice(0, i).match(/"/g)?.length ?? 0) % 2 === 1;
  const put = (from: number, length: number, text: string) => {
    if (inText(from)) return;
    const made = line.slice(0, from) + text + line.slice(from + length);
    if (made !== line && made.trim() && !/-0\b/.test(made)) out.add(made);
  };
  for (const [find, text] of SWAPS)
    for (const hit of line.matchAll(find)) put(hit.index, hit[0].length, text);
  for (const hit of line.matchAll(/(?<![\w.])\d+(?![\w.])/g)) {
    const n = Number(hit[0]);
    if (n > 60) continue;
    put(hit.index, hit[0].length, String(n + 1));
    if (n > 0) put(hit.index, hit[0].length, String(n - 1));
  }
  // a - b turned round.
  for (const hit of line.matchAll(/([\w.[\]]+) (-|\/|%|<|>) ([\w.[\]]+)/g))
    put(hit.index, hit[0].length, `${hit[3] ?? ""} ${hit[2] ?? ""} ${hit[1] ?? ""}`);
  return [...out].slice(0, 14);
}

const SKIP =
  /^(?:#|\/\/|\/\*|import\b|from\b|using\b|public class|class\b|struct\b|def main|int main|public static void main|@|[{}();\]]*$|else\b|try\b|except\b|public:|private:|return 0;|pass$|break;?$|continue;?$|global\b|template)/;
const SHOWS = /\b(?:print|cout|printf|System\.out|console\.log)\b/;
/** How much there is to think about in a line. */
function worth(line: string): number {
  const text = line.trim();
  let score = 0;
  if (/\b(?:if|while|elif)\b/.test(text)) score += 4;
  if (/[-+*/%&|^]=|\/\/=/.test(text)) score += 4;
  if (/\bmax|\bmin/.test(text)) score += 4;
  if (/\breturn\b/.test(text)) score += 3;
  if (/\[[^\]]*[-+*%][^\]]*\]/.test(text)) score += 3;
  if (/[^=!<>]=[^=]/.test(text) && /[-+*/%]/.test(text)) score += 2;
  if (/\bfor\b/.test(text)) score += 2;
  if (/^\w+(?:\s\w+)?\s*=\s*[\w."'[{(\]})]+;?$/.test(text)) score -= 2;
  return score;
}

/** `prices = [7, 2, 5]` or `n = 4`: nobody can guess the numbers a program starts from. */
const isData = (text: string) =>
  /^(?:[\w<>,\s*&:[\]]+?\s)?[\w,\s[\]]+\s*(?:=\s*)?[[{(]?[\s\S]*\d/.test(text) &&
  !/[-+*/%]\s?[A-Za-z(]|[A-Za-z)\]]\s?[-+*/%]|\b(?:if|while|for|return|elif)\b|[<>]=?\s|==|\w\(\w+[,)]/.test(
    text.replace(/<[\w\s,<>*]+>/g, ""),
  ) &&
  /=\s*(?:new \w+(?:\[\])?\s*)?[[{("'\d-]/.test(text);

const hash = (text: string) => createHash("sha256").update(text).digest();
const order = <T>(items: T[], seed: string): T[] =>
  items
    .map((item, i) => [hash(`${seed}:${String(i)}`).readUInt32BE(0), item] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, item]) => item);
const STOPS = "It stops with an error.";

type Line = { line: number; score: number; wrongs: { text: string; out: string; ok: boolean }[] };
function study({ language, code }: Source): { out: string; lines: Line[] } | null {
  const [one, two] = runAll(language, [code, code]);
  if (!one?.ok || one.out !== two?.out || !one.out.trim()) return null;
  if (one.out.length > 400) return null;
  const all = code.split("\n");
  const jobs: { line: number; text: string }[] = [];
  all.forEach((text, line) => {
    const trimmed = text.trim();
    if (SKIP.test(trimmed) || SHOWS.test(trimmed) || trimmed.length < 5 || trimmed.length > 76)
      return;
    if (/^(?:def|static|void|int \w+\(|double \w+\(|long \w+\()/.test(trimmed)) return;
    if (isData(trimmed)) return;
    for (const made of changesOf(text)) jobs.push({ line, text: made });
  });
  const ran = runAll(
    language,
    jobs.map(({ line, text }) => all.map((old, i) => (i === line ? text : old)).join("\n")),
  );
  const lines = new Map<number, Line>();
  jobs.forEach(({ line, text }, i) => {
    const got = ran[i];
    if (!got || (got.ok && got.out === one.out)) return;
    const row = lines.get(line) ?? { line, score: worth(all[line] ?? ""), wrongs: [] };
    if (!row.wrongs.some((wrong) => wrong.text === text.trim()))
      row.wrongs.push({ text: text.trim(), out: got.out, ok: got.ok });
    lines.set(line, row);
  });
  return { out: one.out, lines: [...lines.values()] };
}

const brief = (out: string, ok: boolean) =>
  ok ? (out.trim() ? out.trimEnd().slice(0, 300) : "Nothing.") : STOPS;

/** One version of each kind, on four different lines where the program has them. */
function versionsOf(source: Source, seed: string): Partial<Record<FixKind, FixVersion>> {
  const seen = study(source);
  if (!seen) return {};
  const base = { language: source.language, code: source.code, out: seen.out.trimEnd() };
  const best = [...seen.lines].sort((a, b) => b.score - a.score || a.line - b.line);
  const used = new Set<number>();
  const take = (fits: (line: Line) => boolean) => {
    const found = best.find((line) => !used.has(line.line) && fits(line));
    if (found) used.add(found.line);
    return found;
  };
  const made: Partial<Record<FixKind, FixVersion>> = {};
  const repair = take((line) => line.wrongs.some((wrong) => wrong.ok && wrong.out.trim()));
  if (repair) {
    const shown = repair.wrongs.filter((wrong) => wrong.ok && wrong.out.trim());
    const [wrong] = order(shown, `${seed}-r`);
    if (wrong)
      made.repair = {
        ...base,
        line: repair.line,
        wrong: { text: wrong.text, out: brief(wrong.out, wrong.ok) },
      };
  }
  const write = take((line) => line.score > 0) ?? take(() => true);
  if (write) made.write = { ...base, line: write.line };
  // A second question about a line that was used is better than none.
  const choose =
    take((line) => line.wrongs.length >= 3) ?? best.find((line) => line.wrongs.length >= 3);
  if (choose) {
    const right = { text: (source.code.split("\n")[choose.line] ?? "").trim(), out: base.out };
    const sorted = order(choose.wrongs, `${seed}-c`).sort((a, b) => Number(b.ok) - Number(a.ok));
    const options = order(
      [right, ...sorted.slice(0, 3).map((w) => ({ text: w.text, out: brief(w.out, w.ok) }))],
      `${seed}-o`,
    );
    made.choose = { ...base, line: choose.line, options, answer: options.indexOf(right) };
  }
  if (seen.out.trim().split("\n").length <= 4 && seen.out.trim().length <= 120) {
    const right = base.out;
    const others = new Set<string>();
    for (const wrong of order(
      seen.lines.flatMap((line) => line.wrongs),
      `${seed}-p`,
    ))
      if (wrong.ok && wrong.out.trim() && wrong.out.trim() !== right.trim())
        others.add(wrong.out.trimEnd());
    const near = [...others].filter((text) => text.length < right.length * 2 + 12).slice(0, 3);
    if (near.length === 3) {
      const options = order([right, ...near], `${seed}-q`).map((text) => ({ text, out: "" }));
      made.predict = {
        ...base,
        line: 0,
        options,
        answer: options.findIndex((option) => option.text === right),
      };
    }
  }
  return made;
}

/* -------------------------------------------------------------------------------- Programs */

const walk = (blocks: readonly Block[]): Block[] =>
  blocks.flatMap((block) => [
    block,
    ...Object.values(block).flatMap((value: unknown) =>
      Array.isArray(value) &&
      value.every((item) => item && typeof item === "object" && "type" in item)
        ? walk(value as Block[])
        : [],
    ),
  ]);

const PLAIN = new Set([
  "math",
  "collections",
  "heapq",
  "itertools",
  "re",
  "json",
  "bisect",
  "random",
  "functools",
  "string",
  "statistics",
]);
/** A Python cell that needs nothing to be downloaded and prints the same each time. */
function isPlain(code: string): boolean {
  const lines = code.split("\n").filter((line) => line.trim());
  if (lines.length < 3 || lines.length > 30) return false;
  if (/\b(?:input|open|time\.|datetime|sleep|__import__|id\()\b/.test(code)) return false;
  if (/\brandom\b/.test(code) && !/seed\(/.test(code)) return false;
  return [...code.matchAll(/^\s*(?:import|from)\s+([\w.]+)(?:.*)$/gm)].every(
    (hit) =>
      [...hit[0].matchAll(/(?:import|from|,)\s+([a-z_]+)/g)].some((name) =>
        PLAIN.has(name[1] ?? ""),
      ) && PLAIN.has((hit[1] ?? "").split(".")[0] ?? ""),
  );
}

async function programsIn(course: (typeof DESK_COURSE_IDS)[number]): Promise<Program[]> {
  const files = await Promise.all([NOTE_FILES[course]?.(), LESSON_FILES[course]?.()]);
  const lessons = files.flatMap((file) => (file?.LESSONS ?? []) as Lesson[]);
  return lessons.flatMap((lesson) => {
    let cell = 0;
    return walk(lesson.blocks).flatMap((block): Program[] => {
      if (block.type === "sim")
        return [
          {
            title: block.title,
            lesson: lesson.id,
            versions: block.codes
              .filter((program) => !program.typed)
              .map(({ language, code }) => ({ language, code: code.trimEnd() })),
          },
        ];
      if (block.type === "tryit" && block.language === "python" && isPlain(block.code)) {
        cell += 1;
        return [
          {
            title: cell === 1 ? lesson.title : `${lesson.title}, Part ${String(cell)}`,
            lesson: lesson.id,
            versions: [{ language: "python", code: block.code.trimEnd() }],
          },
        ];
      }
      return [];
    });
  });
}
/** Programs that stand in no lesson: `programs/<course>.txt`, each under `=== Title`. */
function extraPrograms(name: string, language: FixLanguage): Program[] {
  const file = at(`../programs/${name}.txt`);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split(/^=== /m)
    .slice(1)
    .map((part) => {
      const [title = "", ...code] = part.split("\n");
      return { title: title.trim(), versions: [{ language, code: code.join("\n").trimEnd() }] };
    });
}

const KINDS: FixKind[] = ["write", "repair", "choose", "predict"];
const counts: Record<string, number> = {};
const only = process.argv.slice(2);
const folder = at("../src/desk/fixes/data/");
const jobs: [string, string, () => Promise<Program[]>][] = [
  ...DESK_COURSE_IDS.map((course): [string, string, () => Promise<Program[]>] => [
    course,
    DESK_PREFIX[course],
    () => programsIn(course),
  ]),
  ["js", "js", () => Promise.resolve(extraPrograms("javascript", "javascript"))],
];
const rest = new Set(readdirSync(folder).filter((name) => name !== "load.ts"));
for (const [course, prefix, programs] of jobs) {
  if (only.length > 0 && !only.includes(course)) continue;
  const list: Fix[] = [];
  const names = new Set<string>();
  for (const program of await programs()) {
    if (names.has(program.title)) program.title = `${program.title} Again`;
    names.add(program.title);
    const key = hash(program.title).toString("hex").slice(0, 6);
    const made = program.versions.map((source) => versionsOf(source, `${course}-${key}`));
    for (const kind of KINDS) {
      const versions = made.flatMap((one) => (one[kind] ? [one[kind]] : []));
      if (versions.length > 0)
        list.push({
          id: `fx-${prefix.replace(/^ai-/, "")}-${key}-${kind[0] ?? ""}`,
          kind,
          title: program.title,
          ...(program.lesson ? { lesson: program.lesson } : {}),
          versions,
        });
    }
  }
  if (list.length === 0) continue;
  if (new Set(list.map((fix) => fix.id)).size !== list.length)
    throw new Error(`${course}: two quick fixes have the same id`);
  counts[course] = list.length;
  rest.delete(`${course}.ts`);
  writeFileSync(
    `${folder}${course}.ts`,
    `/** Written by \`pnpm gen:fixes\`: don't edit. */\n// prettier-ignore\nexport const TEXT = ${JSON.stringify(JSON.stringify(list))};\n`,
  );
  console.log(course, list.length);
}
if (only.length === 0) for (const name of rest) unlinkSync(`${folder}${name}`);
// The list follows from the files, so one course can be made again on its own.
const names = jobs.map(([course]) => course).filter((name) => existsSync(`${folder}${name}.ts`));
const sizeOf = (name: string) =>
  counts[name] ?? (readFileSync(`${folder}${name}.ts`, "utf8").match(/\\"kind\\":/g) ?? []).length;
writeFileSync(
  `${folder}load.ts`,
  `import type { FixCourse } from "../index.js";

/** Written by \`pnpm gen:fixes\`: don't edit. */
export const FIX_COUNTS: Partial<Record<FixCourse, number>> = {
${names.map((name) => `  ${name}: ${String(sizeOf(name))},`).join("\n")}
};
export const FIX_FILES: Partial<Record<FixCourse, () => Promise<{ TEXT: string }>>> = {
${names.map((name) => `  ${name}: () => import("./${name}.js"),`).join("\n")}
};
`,
);
