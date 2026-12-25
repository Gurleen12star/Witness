import {
  ENGINE_GIVEN,
  ENTRY_FILE,
  PY_HELPER_NAMES,
  type DeskCourseId,
  type Block,
  type Difficulty,
  type Lesson,
} from "@witness/shared";
import { h, lesson } from "../kit.js";
import { minutesFor, parseNotes } from "../notes/parse.js";
import { ask } from "../parts.js";
import {
  PROBLEM_LANGUAGES,
  readEngineProblem,
  type EngineProblem,
  type ProblemLanguage,
  type ReadGiven,
} from "./engines.js";

/**
 * The workbook: what a module asks a student to do after its theory. It's written as plain text in
 * `packages/content/workbook/<course>.txt` and turned into lessons and problems by `pnpm gen:desk`.
 *
 *   # 4                              a module, by its number
 *   == Lab: Title                    its lab: anything a note may hold, with a ```run cell
 *   == Questions                     its questions: "? * - =" as in the notes, and
 *   ?? Question                      one answered in the student's own words, with
 *   + idea | phrase, phrase          the ideas a good answer holds, then
 *   = A model answer
 *
 *   @ easy slug | Title | tags       a graded problem of this module
 *   What to write.                   its statement, until the first line of code
 *   def f(a): …                      the solution; the student is given its first def
 *   > f(1) :: What this shows        a call: its right answer is worked out by running the solution
 *   ~ f(2)                           the same, for numbers that may be off by a hair
 *   --                               the calls below this line are hidden
 *   ? First hint | Second hint
 *   ! The mistake people make
 */
export type WorkCall = { call: string; label: string; close: boolean };
export type WorkProblem = {
  course: DeskCourseId;
  module: number;
  difficulty: Difficulty;
  slug: string;
  title: string;
  tags: string[];
  statement: string[];
  code: string;
  shown: WorkCall[];
  hidden: WorkCall[];
  hints: string[];
  mistake: string;
  /** Set when it isn't Python: see engines.ts. */
  engine?: EngineProblem;
};
export type WorkModule = { number: number; lessons: Lesson[]; problems: WorkProblem[] };

const LEVELS: readonly string[] = ["easy", "medium", "hard"] satisfies Difficulty[];

/** One problem from its lines; `at` is the line it starts on, for errors. */
function readProblem(
  course: DeskCourseId,
  module: number,
  lines: string[],
  at: number,
  readGiven: ReadGiven,
): WorkProblem {
  const fail = (why: string): never => {
    throw new Error(`workbook/${course}.txt, line ${at}: ${why}`);
  };
  const [head = "", ...rest] = lines;
  const [first = "", title = "", tags = "", language = ""] = head
    .slice(2)
    .split("|")
    .map((part) => part.trim());
  const [difficulty = "", slug = ""] = first.split(/\s+/);
  if (!LEVELS.includes(difficulty) || !/^[a-z0-9-]+$/.test(slug) || !title || !tags)
    fail(`a problem starts with “@ easy slug | Title | tags”, not “${head}”`);
  if (language) {
    if (!(PROBLEM_LANGUAGES as readonly string[]).includes(language))
      fail(`${slug}: there's no language “${language}” here`);
    const base = {
      course,
      module,
      difficulty: difficulty as Difficulty,
      slug,
      title,
      tags: tags.split(",").map((tag) => tag.trim()),
    };
    const engine = readEngineProblem(
      { ...base, language: language as ProblemLanguage },
      rest,
      fail,
      readGiven,
    );
    const code = JSON.stringify([engine.blocks, engine.extras]);
    const { statement, hints, mistake } = engine;
    return { ...base, statement, code, shown: [], hidden: [], hints, mistake, engine };
  }
  let i = 0;
  const statement: string[] = [];
  let paragraph: string[] = [];
  const end = () => {
    if (paragraph.length) statement.push(paragraph.join(" "));
    paragraph = [];
  };
  while (i < rest.length && !/^(?:def|class|import|from) /.test(rest[i] ?? "")) {
    const line = (rest[i] ?? "").trim();
    if (line) paragraph.push(line);
    else end();
    i++;
  }
  end();
  const code: string[] = [];
  while (i < rest.length && !/^(?:[>~] |--$)/.test(rest[i] ?? "")) code.push(rest[i++] ?? "");
  const shown: WorkCall[] = [];
  const hidden: WorkCall[] = [];
  let hints: string[] = [];
  let mistake = "";
  let below = false;
  for (; i < rest.length; i++) {
    const line = (rest[i] ?? "").trim();
    if (!line) continue;
    if (line === "--") below = true;
    else if (/^[>~] /.test(line)) {
      const [call = "", label = ""] = line.slice(2).split(" :: ");
      (below ? hidden : shown).push({
        call: call.trim(),
        label: label.trim(),
        close: line[0] === "~",
      });
    } else if (line.startsWith("? "))
      hints = line
        .slice(2)
        .split(" | ")
        .map((hint) => hint.trim());
    else if (line.startsWith("! ")) mistake = line.slice(2);
    else fail(`${slug}: can't read “${line}”`);
  }
  if (
    !statement.length ||
    !code.some((line) => line.startsWith("def ") || line.startsWith("class "))
  )
    fail(`${slug}: needs a statement and a solution`);
  // The checks run with these names of their own, so the student's function would never be called.
  const taken = code.map((line) => /^(?:def|class) (\w+)/.exec(line)?.[1] ?? "");
  for (const name of taken)
    if (PY_HELPER_NAMES.includes(name)) fail(`${slug}: the checks have a “${name}” of their own`);
  if (!shown.length || hidden.length < 2) fail(`${slug}: needs one call shown and two hidden`);
  if (hints.length !== 2 || !mistake) fail(`${slug}: needs two hints and a mistake`);
  return {
    course,
    module,
    difficulty: difficulty as Difficulty,
    slug,
    title,
    tags: tags.split(",").map((tag) => tag.trim()),
    statement,
    code: `${code.join("\n").trim()}\n`,
    shown,
    hidden,
    hints,
    mistake,
  };
}

/** A lab or a set of questions, written like a note, with written questions besides. */
function readLesson(id: string, title: string, prefix: string, lines: string[]): Lesson {
  const written: Block[] = [];
  const plain: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (!line.startsWith("?? ")) {
      plain.push(line);
      continue;
    }
    const points: [string, ...string[]][] = [];
    while ((lines[i + 1] ?? "").startsWith("+ ")) {
      const [label = "", any = ""] = (lines[++i] ?? "").slice(2).split("|");
      points.push([label.trim(), ...any.split(",").map((word) => word.trim())]);
    }
    const model = /^= (.+)$/.exec(lines[++i] ?? "")?.[1];
    if (points.length < 2 || !model)
      throw new Error(`${id}: “${line}” needs two ideas and a model answer`);
    written.push(ask(`${id}-w${written.length + 1}`, line.slice(3), points, model));
  }
  // The notes' own reader does the rest; it numbers questions by the lesson they're in.
  const [module] = parseNotes(`# 1\n## 1 | ${title}\n${plain.join("\n")}`, `${prefix}-wb`);
  const blocks = (module?.lessons[0]?.blocks ?? []).map((block) =>
    block.type === "check" ? { ...block, id: block.id.replace(/^.*-q/, `${id}-q`) } : block,
  );
  const all = [...blocks, ...written];
  const minutes = minutesFor(all) + written.length * 2;
  // A lab is worked through in the editor: its first program is the file, and the rest the brief.
  const program = all.findIndex((block) => block.type === "tryit");
  const first = all[program];
  if (id.endsWith("-lab") && first?.type === "tryit")
    return {
      ...lesson(id, title, 1, [
        ...(program ? [h("The situation"), ...all.slice(0, program)] : []),
        ...(all.length > program + 1 ? [h("Work through it"), ...all.slice(program + 1)] : []),
      ]),
      minutes: Math.max(10, minutes * 3),
      practice: {
        goal: first.prompt,
        files: {
          [ENTRY_FILE[first.language]]: first.code,
          ...(first.data ? { [ENGINE_GIVEN]: first.data } : {}),
        },
      },
    };
  return { ...lesson(id, title, 1, all), minutes };
}

const noGiven: ReadGiven = (name) => {
  throw new Error(`there's no file given/${name}.txt here`);
};
export function parseWorkbook(
  course: DeskCourseId,
  prefix: string,
  text: string,
  readGiven: ReadGiven = noGiven,
): WorkModule[] {
  const modules: WorkModule[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let kind: "none" | "lab" | "check" | "problem" = "none";
  let title = "";
  let from = 0;
  const flush = (to: number) => {
    const now = modules.at(-1);
    const part = lines.slice(from, to);
    if (!now || kind === "none") return;
    if (kind === "problem")
      now.problems.push(readProblem(course, now.number, part, from + 1, readGiven));
    else
      now.lessons.push(readLesson(`${prefix}-${now.number}-${kind}`, title, prefix, part.slice(1)));
  };
  let fenced = false;
  lines.forEach((line, i) => {
    if (line.startsWith("```")) fenced = !fenced;
    if (fenced) return;
    const module = /^# (\d+)$/.exec(line);
    const part = /^== (?:Lab: (.+)|Questions)$/.exec(line);
    if (!module && !part && !line.startsWith("@ ")) return;
    flush(i);
    from = i;
    if (module) {
      modules.push({ number: Number(module[1]), lessons: [], problems: [] });
      kind = "none";
    } else if (part) {
      kind = part[1] ? "lab" : "check";
      title = part[1] ?? "Check yourself";
    } else kind = "problem";
  });
  flush(lines.length);
  return modules;
}

/** A call's key among the worked-out answers: it changes when the solution or the call does. */
export const answerKey = (problem: WorkProblem, call: WorkCall) => `${problem.slug} ${call.call}`;
