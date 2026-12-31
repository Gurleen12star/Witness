import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Course } from "@witness/shared";
import { minutesFor } from "../src/desk/notes/parse.js";
import { findSecret } from "../src/find.private.js";
import { COURSES, openLesson } from "../src/index.js";
import { PRACTICE_TASKS, getPracticeEntry } from "../src/practice/index.js";
import { allocate, solvedBlocks, textOf, type SolvedProblem } from "../src/solved.js";

/**
 * Writes full stack's “Solved Problems”: practice problems that fit a module, solved in full. The
 * courses of a server's language get programs in that language, one theme for each module, since
 * their practice is about the language and their modules are about the server.
 */
const LANGUAGE: Partial<Record<string, string>> = {
  go: "Go",
  spring_boot: "Java",
  aspnet: "C#",
  django: "Python",
  fastapi: "Python",
};
const HEAD = "/** Written by `pnpm gen:solved`: don't edit. */\n";
const folder = fileURLToPath(new URL("../src/chapters/", import.meta.url));
mkdirSync(`${folder}/solved`, { recursive: true });

const problemsOf = (course: string): (SolvedProblem & { section: string })[] =>
  PRACTICE_TASKS.flatMap((task) => {
    const entry = getPracticeEntry(task.id);
    const secret = findSecret(task.id);
    return entry?.courseId === course && secret ? [{ task, secret, section: entry.section }] : [];
  });

type Section = [moduleId: string, title: string, about: string, problems: SolvedProblem[]];
async function sectionsOf(course: Course): Promise<Section[]> {
  const modules = course.levels.flatMap((level) => level.modules).filter(({ ready }) => ready);
  const problems = problemsOf(course.id);
  const language = LANGUAGE[course.id];
  if (language) {
    const themes = [...new Set(problems.map(({ section }) => section))];
    return modules.flatMap(({ id }, i): Section[] => {
      const theme = themes[i];
      if (!theme) return [];
      const mine = problems.filter(({ section }) => section === theme);
      // One of each level, from different ends of the list, so that they aren't three alike.
      const chosen = [mine[1], mine[Math.floor(mine.length / 2)], mine.at(-1)].flatMap(
        (problem) => problem ?? [],
      );
      return [[id, `Solved in ${language}: ${theme}`, `“${theme}”, in plain ${language}`, chosen]];
    });
  }
  const texts = await Promise.all(
    modules.map(async (module) => {
      const lessons = await Promise.all(
        module.lessonIds.filter((id) => !id.endsWith("-solved")).map((id) => openLesson(id)),
      );
      return {
        id: module.id,
        title: `${module.title}\n${module.summary} ${lessons.map((x) => x?.title ?? "").join(" ")}`,
        text: lessons.map((lesson) => textOf(lesson?.blocks ?? [])).join(" "),
      };
    }),
  );
  const found = allocate(texts, problems);
  return modules.flatMap(({ id, title }): Section[] => {
    const mine = found.get(id);
    return mine ? [[id, `Solved Problems: ${title}`, `“${title}”`, mine]] : [];
  });
}

const cards: string[] = [];
const files: string[] = [];
for (const course of COURSES) {
  const sections = await sectionsOf(course);
  const prefix = sections[0]?.[0].split("-")[0];
  if (!prefix) continue;
  const rows = sections.map(([id, title, about, problems], i) => {
    const blocks = solvedBlocks(problems, about, i);
    cards.push(`  ${JSON.stringify([id, title, minutesFor(blocks)])},`);
    return `  ${JSON.stringify(id)}: ${JSON.stringify(blocks)},`;
  });
  files.push(`  ${prefix}: () => import("./solved/${prefix}.js"),`);
  writeFileSync(
    `${folder}/solved/${prefix}.ts`,
    `import type { Block } from "@witness/shared";\n\n${HEAD}// prettier-ignore\nexport const SOLVED: Record<string, Block[]> = {\n${rows.join("\n")}\n};\n`,
  );
  console.log(course.id, sections.length);
}
writeFileSync(
  `${folder}/solved-load.ts`,
  `import type { Block } from "@witness/shared";\n\n${HEAD}// prettier-ignore\nexport const SOLVED_CARDS: [moduleId: string, title: string, minutes: number][] = [\n${cards.join("\n")}\n];\n\nexport const SOLVED_FILES: Record<\n  string,\n  (() => Promise<{ SOLVED: Record<string, Block[]> }>) | undefined\n> = {\n${files.join("\n")}\n};\n`,
);
