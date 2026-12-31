import type { Block } from "@witness/shared";
import { minutesFor, parseNotes } from "../desk/notes/parse.js";
import { withMore } from "../more.js";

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
export function renderStackChapters(
  files: [name: string, text: string][],
  more: [prefix: string, text: string][] = [],
): Record<string, string> {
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
  // What is added to the other sections. `for: spring go` on top: the same text for those courses.
  const added = more.map(([name, text]) => {
    const names = /^for: (.+)$/m.exec(text)?.[1] ?? name;
    const { parts } = withMore(text.replace(/^for: .+$/m, ""), "", `more/stack/${name}.txt`);
    return { name, prefixes: names.trim().split(/\s+/), parts: [...parts] };
  });
  for (const { name, parts } of added)
    out[`more/${name}.ts`] =
      `import type { Block } from "@witness/shared";\n\n${HEAD}/** By the end of a section's id: “-1-2” is the second section of module 1. */\n// prettier-ignore\nexport const MORE: Record<string, Block[]> = {\n${parts.map(([id, blocks]) => `  ${JSON.stringify(id)}: ${JSON.stringify(blocks)},`).join("\n")}\n};\n`;
  const minutes = new Map<string, number>();
  const loads = new Map<string, string[]>();
  for (const { name, prefixes, parts } of added)
    for (const prefix of prefixes) {
      loads.set(prefix, [...(loads.get(prefix) ?? []), `() => import("./more/${name}.js")`]);
      for (const [id, blocks] of parts)
        minutes.set(prefix + id, (minutes.get(prefix + id) ?? 0) + minutesFor(blocks));
    }
  out["more-load.ts"] =
    `import type { Block } from "@witness/shared";\n\n${HEAD}// prettier-ignore\nexport const STACK_MORE_FILES: Record<string, (() => Promise<{ MORE: Record<string, Block[]> }>)[] | undefined> = {\n${[...loads].map(([prefix, files]) => `  ${prefix}: [${files.join(", ")}],`).join("\n")}\n};\n\n/** The minutes that the added text takes. */\n// prettier-ignore\nexport const STACK_MORE_MINUTES: Record<string, number> = {\n${[
      ...minutes,
    ]
      .map(([id, count]) => `  ${JSON.stringify(id)}: ${String(count)},`)
      .join("\n")}\n};\n`;
  out["load.ts"] =
    `import type { StackChapter } from "./render.js";\n\n${HEAD}export const STACK_CHAPTER_FILES: Record<\n  string,\n  (() => Promise<{ CHAPTERS: StackChapter[] }>) | undefined\n> = {\n${read.map(({ name }) => `  ${/^\w+$/.test(name) ? name : JSON.stringify(name)}: () => import("./text/${name}.js"),`).join("\n")}\n};\n`;
  return out;
}
