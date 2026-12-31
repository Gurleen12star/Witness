import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DESK_COURSE_IDS, type DeskCourseId } from "@witness/shared";
import { parseAsked } from "../src/desk/asked/parse.js";
import { parseDesigns } from "../src/desk/designs/parse.js";
import { readSolved, solvedProblem } from "../src/solved-read.js";
import type { SolvedProblem } from "../src/solved.js";
import { DESK_PREFIX } from "../src/desk/prefix.js";
import { courseReader } from "../src/desk/course-file.js";
import {
  addChapters,
  addLong,
  addMore,
  addSolved,
  inBookOrder,
  putTraces,
  readOrder,
  renderMore,
  withBook,
} from "../src/desk/notes/book.js";
import { recordPrograms } from "./record-programs.js";
import { cutGiven, type ReadGiven } from "../src/desk/workbook/engines.js";
import { runAll } from "./run-engines.js";
import { readNotes, renderNotes, withDeep } from "../src/desk/notes/render.js";
import { renderStudioNotes } from "../src/desk/labs/studio-render.js";
import {
  noTwins,
  problemsOf,
  readWorkbook,
  renderWorkbook,
  unanswered,
  withWorkbook,
  type Answers,
} from "../src/desk/workbook/render.js";

/**
 * Writes everything the AI courses generate: the public half of the tasks and the problem bank
 * (solutions stay on the server), the notes, the workbook, and the lists the website opens with.
 */
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const write = (path: string, text: string) => {
  const target = at(path);
  mkdirSync(fileURLToPath(new URL(".", new URL(path, import.meta.url))), { recursive: true });
  if (existsSync(target) && readFileSync(target, "utf8") === text) return;
  writeFileSync(target, text);
  console.log(`Wrote ${path.replace("../", "")}`);
};
const text = (folder: string, course: string) => {
  const file = at(`../${folder}/${course}.txt`);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
};
/** The three texts of a course: from its own file, or from the older folders. */
const readOwn = courseReader(text);
/** The textbook's chapters and modules, in files of their own beside the courses. */
const chapters = (course: DeskCourseId) => text("textbook", course);
const withChapters = withBook(readOwn, chapters);
const read = (folder: "notes" | "deep" | "workbook") =>
  folder === "notes" ? readOwn("notes") : withChapters(folder);
/** A sheet, tables or a folder that several problems start from. */
const given: ReadGiven = (name, language) => {
  const file = at(`../given/${name}.txt`);
  if (!existsSync(file)) throw new Error(`there's no given/${name}.txt`);
  return cutGiven(readFileSync(file, "utf8"), language);
};

// Before anything reads the courses: what is added to their sections.
write(
  "../src/desk/more.generated.ts",
  renderMore((course) => text("more", course)),
);

// The workbook first: its problems are part of the bank. Only new or changed ones are run.
const book = readWorkbook(read("workbook"), given);
// Problems that are only for practice: in the bank, and in no module.
const extra = new Map(readWorkbook((course) => text("practice", course), given));
const bankBook = [
  ...book.map(([course, modules]) => [course, [...modules, ...(extra.get(course) ?? [])]] as const),
  ...[...extra].filter(([course]) => !book.some(([known]) => known === course)),
].map(([course, modules]): (typeof book)[number] => [course, [...modules]]);
const answersFile = "../workbook/answers.json";
const known: Answers = existsSync(at(answersFile))
  ? (JSON.parse(readFileSync(at(answersFile), "utf8")) as Answers)
  : {};
noTwins(problemsOf(bankBook));
const waiting = unanswered(bankBook, known);
for (const problem of waiting)
  if (problem.engine)
    known[problem.slug] = { code: problem.code, answers: await runAll(problem.engine) };
const todo = waiting.filter((problem) => !problem.engine);
if (todo.length) {
  const done = spawnSync("python3", ["-I", at("answers.py")], {
    input: JSON.stringify(
      todo.map(({ slug, code, shown, hidden }) => ({
        slug,
        code,
        calls: [...shown, ...hidden].map(({ call, close }) => [call, close]),
      })),
    ),
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  const found = JSON.parse(done.stdout || "{}") as Record<string, Record<string, string>>;
  for (const problem of todo) {
    const answers = found[problem.slug];
    if (answers) known[problem.slug] = { code: problem.code, answers };
  }
  if (done.status !== 0) {
    console.error(done.stderr);
    process.exit(1);
  }
}
const slugs = new Set(problemsOf(bankBook).map((problem) => problem.slug));
const kept = Object.fromEntries(
  Object.entries(known)
    .filter(([slug]) => slugs.has(slug))
    .sort(([a], [b]) => a.localeCompare(b)),
);
write(answersFile, `${JSON.stringify(kept, null, 1)}\n`);
for (const [path, text] of Object.entries(renderWorkbook(bankBook, kept)))
  write(`../src/desk/workbook/${path}`, text);

const { renderDeskTasks } = await import("../src/desk/render.js");
write("../src/desk/tasks.generated.ts", renderDeskTasks());
const { renderBank } = await import("../src/desk/bank/render.js");
for (const [path, text] of Object.entries(renderBank())) write(`../src/desk/bank/${path}`, text);

const { DESK_TASKS_BY_MODULE, levelsIn } = await import("../src/desk/workbook/levels.js");
const notes = addChapters(readNotes(read("notes")), chapters);
const levels = levelsIn(notes, DESK_TASKS_BY_MODULE);
const titles = new Map(
  (await import("../src/desk/index.js")).DESK_COURSES.flatMap(({ levels }) =>
    levels.flatMap(({ modules }) => modules.map(({ id, title }) => [id, title] as const)),
  ),
);
const { getFoundrySecret, getFoundryTask } = await import("../src/foundry/private.js");
const written = new Map<string, SolvedProblem[]>();
for (const file of ["dsa", "hft"])
  for (const entry of readSolved(readFileSync(at(`../solved/${file}.txt`), "utf8"), file)) {
    const [task, secret] = [getFoundryTask(entry.id), getFoundrySecret(entry.id)];
    if (!task || !secret) throw new Error(`solved/${file}.txt: there's no ${entry.id}`);
    const id = `${DESK_PREFIX[entry.course as DeskCourseId]}-${String(entry.module)}`;
    written.set(id, [...(written.get(id) ?? []), solvedProblem(entry, task, secret)]);
  }
const { BANK_BUILT } = await import("../src/desk/bank/private.js");
const whole = addSolved(
  addMore(
    addLong(inBookOrder(withDeep(notes, read("deep")), chapters), (course) =>
      text("chapters", course),
    ),
    (course) => text("more", course),
  ),
  (course) => BANK_BUILT.filter((problem) => problem.course === course),
  written,
  (await import("../src/desk/more.generated.js")).MORE,
  (course, number) => titles.get(`${DESK_PREFIX[course]}-${String(number)}`),
);
putTraces(whole, recordPrograms(whole, at("../textbook/traces.json")));
const full = withWorkbook(whole, book, (course, number) =>
  levels(`${DESK_PREFIX[course]}-${number}`),
);
for (const [path, text] of Object.entries(renderNotes(full, readOrder(chapters))))
  write(`../src/desk/notes/${path}`, text);

const studios = existsSync(at("../studios.txt")) ? readFileSync(at("../studios.txt"), "utf8") : "";
write("../src/desk/labs/studio-notes.ts", renderStudioNotes(studios));

// Last, because it reads the files above.
const { renderDeskCards } = await import("../src/desk/generated-render.js");
const { DESK_LESSONS: everyLesson } = await import("../src/desk/index.js");
const { MORE } = await import("../src/desk/more.generated.js");
const lost = Object.keys(MORE).filter((id) => !everyLesson.some((lesson) => lesson.id === id));
if (lost.length) throw new Error(`more/: there's no section ${lost.join(", ")}`);
for (const [path, text] of Object.entries(renderDeskCards()))
  write(`../src/desk/generated/${path}`, text);

// The questions that are only in Practice, a file for each course.
// `questions/made` holds those that `scripts/made_questions.py` computes.
const asked = DESK_COURSE_IDS.flatMap((course) => {
  const lines = [text("questions", course), text("questions/made", course)].filter(
    (part) => part !== null,
  );
  return lines.length ? [[course, parseAsked(course, lines.join("\n"))] as const] : [];
});
const HEAD = "/** Written by `pnpm gen:desk`: don't edit. */\n";
for (const [course, rows] of asked)
  write(
    `../src/desk/asked/text/${course}.ts`,
    `import type { AskedRow } from "../parse.js";\n\n${HEAD}// prettier-ignore\nexport const ASKED: AskedRow[] = [\n${rows.map((row) => `  ${JSON.stringify(row)},`).join("\n")}\n];\n`,
  );
write(
  "../src/desk/asked/load.ts",
  `import type { DeskCourseId } from "@witness/shared";\nimport type { AskedRow } from "./parse.js";\n\n${HEAD}export const ASKED_FILES: Partial<\n  Record<DeskCourseId, () => Promise<{ ASKED: AskedRow[] }>>\n> = {\n${asked.map(([course]) => `  ${course}: () => import("./text/${course}.js"),`).join("\n")}\n};\n`,
);

// The design problems: a list for the cards, and a file with everything for the design room.
const designs = ["easy", "medium", "hard"].flatMap((level) =>
  parseDesigns(readFileSync(at(`../designs/${level}.txt`), "utf8")),
);
write(
  "../src/desk/generated/design-cards.ts",
  `import type { DesignCard } from "../designs/types.js";\n\n${HEAD}// prettier-ignore\nexport const DESIGN_CARDS: DesignCard[] = [\n${designs.map(({ id, title, level, tags }) => `  ${JSON.stringify({ id, title, level, tags })},`).join("\n")}\n];\n`,
);
write(
  "../src/desk/generated/designs.ts",
  `import type { Design } from "../designs/types.js";\n\n${HEAD}// prettier-ignore\nexport const DESIGNS: Design[] = [\n${designs.map((design) => `  ${JSON.stringify(design)},`).join("\n")}\n];\n`,
);

// In a process of its own, so that it reads what was just written.
const counted = spawnSync(process.execPath, [...process.execArgv, at("questions.mts")], {
  stdio: "inherit",
});
if (counted.status !== 0) process.exit(counted.status ?? 1);
