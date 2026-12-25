/**
 * Turns `college/*.txt` into `src/desk/college/data.ts`. Every program is run with its inputs, so
 * the outputs a student compares with are what the program really prints. SQL is only read.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readQuestions } from "../src/desk/answers/read.js";
import { wordsOf } from "../src/desk/college/words.js";
import type { Experiment } from "../src/desk/college/types.js";

const here = fileURLToPath(new URL(".", import.meta.url));
const work = mkdtempSync(join(tmpdir(), "college-"));

function runner(
  language: Experiment["language"],
  code: string,
): ((input: string) => string) | null {
  const sh = (file: string, args: string[], input = "") =>
    execFileSync(file, args, {
      input,
      cwd: work,
      timeout: 20_000,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });
  switch (language) {
    case "c":
      writeFileSync(join(work, "main.c"), code);
      sh("gcc", ["-O1", "-o", "main", "main.c", "-lm"]);
      return (input) => sh(join(work, "main"), [], input);
    case "java":
      writeFileSync(join(work, "Main.java"), code);
      sh("javac", ["Main.java"]);
      return (input) => sh("java", ["-cp", work, "Main"], input);
    case "python":
      writeFileSync(join(work, "main.py"), code);
      return (input) => sh("python3", ["main.py"], input);
    default:
      return null;
  }
}

const all: Experiment[] = [];
for (const file of readdirSync(join(here, "../college")).sort()) {
  const text = readFileSync(join(here, "../college", file), "utf8");
  for (const part of text.split(/^=== /m).slice(1)) {
    const [head = "", ...rest] = part.split("\n");
    const [id = "", title = "", subject = "", language = ""] = head.split("|").map((s) => s.trim());
    const body = rest.join("\n");
    const field = (name: string) =>
      new RegExp(`^${name}: (.+)$`, "m").exec(body)?.[1]?.trim() ?? "";
    const code = /^code:\n([\s\S]*?)^end$/m.exec(body)?.[1] ?? "";
    const split = (value: string) =>
      value
        .split(" | ")
        .map((item) => item.trim())
        .filter(Boolean);
    const run = runner(language as Experiment["language"], code);
    const experiment: Experiment = {
      id,
      title,
      subject,
      language: language as Experiment["language"],
      keys: field("keys").split("|"),
      aim: field("aim"),
      theory: field("theory"),
      steps: split(field("steps")),
      cost: field("cost"),
      code,
      tries: run
        ? field("try")
            .split(";;")
            .map((input) => `${input.trim().replaceAll(" | ", "\n")}\n`)
            .map((input) => ({ input, output: run(input) }))
        : [],
      learn: split(field("learn")),
      viva: readQuestions(body.slice(body.search(/^\? /m))),
    };
    for (const [key, value] of Object.entries(experiment))
      if (!value || (value as string).length === 0)
        if (!(key === "tries" && language === "sql")) throw new Error(`${id}: ${key} is missing`);
    all.push(experiment);
  }
}
if (new Set(all.map((entry) => entry.id)).size !== all.length)
  throw new Error("An id is used twice.");
writeFileSync(
  join(here, "../src/desk/college/data.ts"),
  `import type { Experiment } from "./types.js";\n\n/** Written by \`pnpm gen:college\` from packages/content/college: don't edit. */\nexport const EXPERIMENTS: Experiment[] = ${JSON.stringify(all)};\n`,
);
console.log(`${all.length} experiments.`);

/* The textbook's index: what each lesson is about, to find a syllabus's topics in it. */
const { NOTE_FILES } = await import("../src/desk/notes/load.js");
const { DESK_COURSES } = await import("../src/desk/generated/cards.js");
const PLAIN =
  /^(the situation|work through it|try it|before you start|what you need|in short|check yourself)/i;
const topics: [string, string, string, string, string][] = [];
for (const course of DESK_COURSES) {
  const lessons = (await NOTE_FILES[course.id]?.())?.LESSONS ?? [];
  const known = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  for (const module of course.levels.flatMap((level) => level.modules))
    for (const id of module.lessonIds) {
      const lesson = known.get(id);
      if (!lesson || /-(lab|check)$/.test(id)) continue;
      const words = lesson.blocks.flatMap((block) =>
        block.type === "define"
          ? [block.term]
          : block.type === "h"
            ? [block.text]
            : block.type === "algorithm"
              ? [block.title]
              : block.type === "compare"
                ? block.names
                : [],
      );
      // Words from exam questions, revision points and bold terms: what else a syllabus may call it.
      const text = lesson.blocks
        .flatMap((block) =>
          block.type === "exam"
            ? block.items.map((item) => item.question)
            : block.type === "recap"
              ? block.points
              : block.type === "p" || block.type === "note"
                ? [...block.text.matchAll(/\*\*(.+?)\*\*/g)].map((found) => found[1] ?? "")
                : [],
        )
        .join(" ");
      const already = new Set(wordsOf([module.title, lesson.title, ...words].join(" ")));
      const more = [...new Set(wordsOf(text))].filter((word) => !already.has(word));
      const unique = [...new Set(words.filter((word) => !PLAIN.test(word)))];
      topics.push([
        course.id,
        id,
        `${module.title} | ${lesson.title}`,
        unique.join(" | "),
        more.join(" "),
      ]);
    }
}
writeFileSync(
  join(here, "../src/desk/college/topics.ts"),
  `/** Written by \`pnpm gen:college\`: a lesson's course, its id, its titles, what it explains, and other words in it. */\nexport const TOPICS: readonly (readonly [string, string, string, string, string])[] = ${JSON.stringify(topics)};\n`,
);
console.log(`${topics.length} lessons in the index.`);
