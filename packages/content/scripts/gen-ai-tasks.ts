import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AI_PREFIX } from "../src/ai/prefix.js";
import { readNotes, renderNotes, withDeep } from "../src/ai/notes/render.js";
import { renderStudioNotes } from "../src/ai/labs/studio-render.js";
import {
  noTwins,
  problemsOf,
  readWorkbook,
  renderWorkbook,
  unanswered,
  withWorkbook,
  type Answers,
} from "../src/ai/workbook/render.js";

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
const read = (folder: string) => (course: string) => {
  const file = at(`../${folder}/${course}.txt`);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
};

// The workbook first: its problems are part of the bank. Only new or changed ones are run.
const book = readWorkbook(read("workbook"));
// Problems that are only for practice: in the bank, and in no module.
const extra = new Map(readWorkbook(read("practice")));
const bankBook = [
  ...book.map(([course, modules]) => [course, [...modules, ...(extra.get(course) ?? [])]] as const),
  ...[...extra].filter(([course]) => !book.some(([known]) => known === course)),
].map(([course, modules]): (typeof book)[number] => [course, [...modules]]);
const answersFile = "../workbook/answers.json";
const known: Answers = existsSync(at(answersFile))
  ? (JSON.parse(readFileSync(at(answersFile), "utf8")) as Answers)
  : {};
noTwins(problemsOf(bankBook));
const todo = unanswered(bankBook, known);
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
  write(`../src/ai/workbook/${path}`, text);

const { renderAiTasks } = await import("../src/ai/render.js");
write("../src/ai/tasks.generated.ts", renderAiTasks());
const { renderBank } = await import("../src/ai/bank/render.js");
for (const [path, text] of Object.entries(renderBank())) write(`../src/ai/bank/${path}`, text);

const { AI_TASKS_BY_MODULE, levelsIn } = await import("../src/ai/workbook/levels.js");
const notes = readNotes(read("notes"));
const levels = levelsIn(notes, AI_TASKS_BY_MODULE);
const full = withWorkbook(withDeep(notes, read("deep")), book, (course, number) =>
  levels(`${AI_PREFIX[course]}-${number}`),
);
for (const [path, text] of Object.entries(renderNotes(full)))
  write(`../src/ai/notes/${path}`, text);

const studios = existsSync(at("../studios.txt")) ? readFileSync(at("../studios.txt"), "utf8") : "";
write("../src/ai/labs/studio-notes.ts", renderStudioNotes(studios));

// Last, because it reads the files above.
const { renderAiCards } = await import("../src/ai/generated-render.js");
for (const [path, text] of Object.entries(renderAiCards()))
  write(`../src/ai/generated/${path}`, text);

// In a process of its own, so that it reads what was just written.
const counted = spawnSync(process.execPath, [...process.execArgv, at("questions.mts")], {
  stdio: "inherit",
});
if (counted.status !== 0) process.exit(counted.status ?? 1);
