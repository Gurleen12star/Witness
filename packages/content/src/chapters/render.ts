import type { Block } from "@witness/shared";
import { parseNotes } from "../desk/notes/parse.js";

export type StackChapter = { number: number; title: string; minutes: number; blocks: Block[] };

/** `for: node spring` and the chapters of a file in `chapters/stack`. */
export function readStackChapters(text: string): { prefixes: string[]; chapters: StackChapter[] } {
  const [, names = ""] = /^for: (.+)$/m.exec(text) ?? [];
  if (!names) throw new Error("a file of chapters starts with “for: ” and its courses");
  const modules = parseNotes(text.replace(/^for: .+$/m, ""), "ch");
  return {
    prefixes: names.trim().split(/\s+/),
    chapters: modules.flatMap(({ number, lessons }) =>
      lessons.slice(0, 1).map(({ title, minutes, blocks }) => ({ number, title, minutes, blocks })),
    ),
  };
}

const HEAD = "/** Written by `pnpm gen:chapters` from packages/content/chapters: don't edit. */\n";

/** The generated files, by path in `src/chapters`. */
export function renderStackChapters(files: [name: string, text: string][]): Record<string, string> {
  const read = files.map(([name, text]) => {
    try {
      return { name, ...readStackChapters(text) };
    } catch (error) {
      throw new Error(`chapters/stack/${name}.txt: ${(error as Error).message}`, { cause: error });
    }
  });
  const out: Record<string, string> = {};
  for (const { name, chapters } of read)
    out[`text/${name}.ts`] =
      `import type { StackChapter } from "../render.js";\n\n${HEAD}// prettier-ignore\nexport const CHAPTERS: StackChapter[] = [\n${chapters.map((chapter) => `  ${JSON.stringify(chapter)},`).join("\n")}\n];\n`;
  out["cards.ts"] =
    `import type { StackChapterCard } from "./index.js";\n\n${HEAD}// prettier-ignore\nexport const STACK_CHAPTERS: StackChapterCard[] = [\n${read
      .flatMap(({ name, prefixes, chapters }) =>
        prefixes.flatMap((prefix) =>
          chapters.map(
            ({ number, title, minutes }) =>
              `  ${JSON.stringify([`${prefix}-${String(number)}`, name, title, minutes])},`,
          ),
        ),
      )
      .join("\n")}\n];\n`;
  out["load.ts"] =
    `import type { StackChapter } from "./render.js";\n\n${HEAD}export const STACK_CHAPTER_FILES: Record<\n  string,\n  (() => Promise<{ CHAPTERS: StackChapter[] }>) | undefined\n> = {\n${read.map(({ name }) => `  ${/^\w+$/.test(name) ? name : JSON.stringify(name)}: () => import("./text/${name}.js"),`).join("\n")}\n};\n`;
  return out;
}
