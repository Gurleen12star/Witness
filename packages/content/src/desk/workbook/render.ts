import { DESK_COURSE_IDS, type DeskCourseId } from "@witness/shared";
import type { NotesModule } from "../notes/parse.js";
import { DESK_PREFIX } from "../prefix.js";
import type { WorkRow } from "./build.js";
import { engineRuns, solveEngineProblem, type ReadGiven } from "./engines.js";
import {
  answerKey,
  parseWorkbook,
  type WorkCall,
  type WorkModule,
  type WorkProblem,
} from "./parse.js";

export type Workbook = [DeskCourseId, WorkModule[]][];
/** The right answer of every call, as Python writes it, with the code it was worked out from. */
export type Answers = Record<string, { code: string; answers: Record<string, string> }>;

export function readWorkbook(
  read: (course: DeskCourseId) => string | null,
  given?: ReadGiven,
): Workbook {
  return DESK_COURSE_IDS.flatMap((course): Workbook => {
    const text = read(course);
    return text === null ? [] : [[course, parseWorkbook(course, DESK_PREFIX[course], text, given)]];
  });
}

export const problemsOf = (book: Workbook): WorkProblem[] =>
  book.flatMap(([, modules]) => modules.flatMap((module) => module.problems));

/** Two problems with one name would share their answers: stops with the name. */
export function noTwins(problems: readonly WorkProblem[]): void {
  const seen = new Set<string>();
  for (const { slug } of problems) {
    if (seen.has(slug)) throw new Error(`Two problems are called ${slug}: rename one`);
    seen.add(slug);
  }
}

/** The problems whose answers aren't worked out yet, or whose code has changed since. */
export const unanswered = (book: Workbook, known: Answers): WorkProblem[] =>
  problemsOf(book).filter((problem) => {
    if (problem.engine && !engineRuns(problem.engine).length) return false;
    const entry = known[problem.slug];
    return (
      !entry ||
      entry.code !== problem.code ||
      [
        ...[...problem.shown, ...problem.hidden].map((call) => call.call),
        ...(problem.engine ? engineRuns(problem.engine) : []),
      ].some((key) => !(key in entry.answers))
    );
  });

export function rowOf(problem: WorkProblem, known: Answers): WorkRow {
  const answers = known[problem.slug]?.answers ?? {};
  const row =
    (name: string) =>
    (call: WorkCall, i: number): [string, string, string, 0 | 1] => {
      const answer = answers[call.call];
      if (answer === undefined)
        throw new Error(`No answer for ${answerKey(problem, call)}: run \`pnpm gen:desk\``);
      return [call.label || `${name} ${i + 1}`, call.call, answer, call.close ? 1 : 0];
    };
  const { course, difficulty, slug, title, tags, statement, hints, mistake } = problem;
  const code = problem.engine ? "" : problem.code;
  return {
    course,
    difficulty,
    slug,
    title,
    tags,
    statement,
    code,
    shown: problem.shown.map(row("Example")),
    hidden: problem.hidden.map(row("Hidden case")),
    hints,
    mistake,
    ...(problem.engine ? { engine: solveEngineProblem(problem.engine, answers) } : {}),
  };
}

const HEAD = "/** Written by `pnpm gen:desk` from packages/content/workbook: don't edit. */\n";

/** The solutions and tests, one file for each course, and the file that gathers them. */
export function renderWorkbook(book: Workbook, known: Answers): Record<string, string> {
  const files: Record<string, string> = {};
  const courses = book.filter(([, modules]) => modules.some((module) => module.problems.length));
  for (const [course, modules] of courses)
    files[`generated/${course}.private.ts`] =
      `import type { WorkRow } from "../build.js";\n\n${HEAD}// prettier-ignore\nexport const ROWS: WorkRow[] = [\n${modules
        .flatMap((module) => module.problems)
        .map((problem) => `  ${JSON.stringify(rowOf(problem, known))},`)
        .join("\n")}\n];\n`;
  files["generated/all.private.ts"] =
    `${courses.map(([course]) => `import { ROWS as ${course} } from "./${course}.private.js";`).join("\n")}\nimport type { WorkRow } from "../build.js";\n\n${HEAD}export const WORK_ROWS: WorkRow[] = [\n${courses.map(([course]) => `  ...${course},`).join("\n")}\n];\n`;
  return files;
}

/** Adds each module's lab, questions and problems of three levels to its notes. */
export function withWorkbook(
  notes: [DeskCourseId, NotesModule[]][],
  book: Workbook,
  /** The problems a module has already, by level. */
  has: (course: DeskCourseId, module: number) => ReadonlySet<string>,
): [DeskCourseId, NotesModule[]][] {
  const work = new Map(book);
  const courses = new Set([...notes.map(([course]) => course), ...work.keys()]);
  const written = new Map(notes);
  return DESK_COURSE_IDS.filter((course) => courses.has(course)).map((course) => {
    const modules = (written.get(course) ?? []).map((module) => ({ ...module }));
    for (const extra of work.get(course) ?? []) {
      let mine = modules.find((module) => module.number === extra.number);
      if (!mine) {
        mine = { number: extra.number, tasks: [], lessons: [] };
        modules.push(mine);
      }
      const levels = new Set(has(course, extra.number));
      const add = (["easy", "medium", "hard"] as const).flatMap((level) => {
        const found = levels.has(level)
          ? undefined
          : extra.problems.find((problem) => problem.difficulty === level);
        return found ? [`pb-${found.slug}`] : [];
      });
      mine.lessons = [...mine.lessons, ...extra.lessons];
      mine.tasks = [...mine.tasks, ...add];
    }
    return [course, modules.sort((a, b) => a.number - b.number)];
  });
}
