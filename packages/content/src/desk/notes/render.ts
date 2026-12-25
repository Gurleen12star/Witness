import { DESK_COURSE_IDS, type DeskCourseId } from "@witness/shared";
import { DESK_PREFIX } from "../prefix.js";
import { parseDeep, parseNotes, type NotesModule } from "./parse.js";

/** Every course's notes. `read` gives a course's text file, or null when it has none. */
export function readNotes(
  read: (course: DeskCourseId) => string | null,
): [DeskCourseId, NotesModule[]][] {
  return DESK_COURSE_IDS.flatMap((course): [DeskCourseId, NotesModule[]][] => {
    const text = read(course);
    return text === null ? [] : [[course, parseNotes(text, DESK_PREFIX[course])]];
  });
}

/** The notes with each course's longer lessons added to their modules. */
export function withDeep(
  notes: [DeskCourseId, NotesModule[]][],
  read: (course: DeskCourseId) => string | null,
): [DeskCourseId, NotesModule[]][] {
  const all = new Map(notes);
  for (const course of DESK_COURSE_IDS) {
    const text = read(course);
    if (text === null) continue;
    const modules = (all.get(course) ?? []).map((module) => ({ ...module }));
    for (const { module, lesson } of parseDeep(text, DESK_PREFIX[course])) {
      const known = modules.find((entry) => entry.number === module);
      if (known) known.lessons = [...known.lessons, lesson];
      else modules.push({ number: module, tasks: [], lessons: [lesson] });
    }
    all.set(
      course,
      modules.sort((a, b) => a.number - b.number),
    );
  }
  return DESK_COURSE_IDS.flatMap((course): [DeskCourseId, NotesModule[]][] => {
    const modules = all.get(course);
    return modules ? [[course, modules]] : [];
  });
}

const HEAD = "/** Written by `pnpm gen:desk` from packages/content/notes: don't edit. */\n";

/** The generated files, by path: one with each course's lessons, and the cards of them all. */
export function renderNotes(
  notes: [DeskCourseId, NotesModule[]][],
  order: Partial<Record<DeskCourseId, number[][]>> = {},
): Record<string, string> {
  const files: Record<string, string> = {};
  for (const [course, modules] of notes)
    files[`text/${course}.ts`] =
      `import type { Lesson } from "@witness/shared";\n\n${HEAD}// prettier-ignore\nexport const LESSONS: Lesson[] = [\n${modules
        .flatMap((module) => module.lessons)
        .map((lesson) => `  ${JSON.stringify(lesson)},`)
        .join("\n")}\n];\n`;
  const cards = notes.map(([course, modules]) => {
    const rows = modules.map(({ number, title, summary, tasks, lessons }) =>
      JSON.stringify({
        number,
        ...(title && summary ? { title, summary } : {}),
        tasks,
        lessons: lessons.map(({ id, title, minutes, practice }) => [
          id,
          title,
          minutes,
          ...(practice ? [1] : []),
        ]),
      }),
    );
    return `  ${course}: [\n${rows.map((row) => `    ${row},`).join("\n")}\n  ],`;
  });
  files["cards.ts"] =
    `import type { DeskCourseId } from "@witness/shared";\nimport type { NoteCards } from "./index.js";\n\n${HEAD}// prettier-ignore\nexport const NOTE_CARDS: NoteCards = {\n${cards.join("\n")}\n};\n\n/** For courses with a textbook: the modules of each level, in the order they're taught. */\nexport const NOTE_ORDER: Partial<Record<DeskCourseId, number[][]>> = ${JSON.stringify(order)};\n`;
  files["load.ts"] =
    `import type { DeskCourseId, Lesson } from "@witness/shared";\n\n${HEAD}export const NOTE_FILES: Partial<\n  Record<DeskCourseId, () => Promise<{ LESSONS: Lesson[] }>>\n> = {\n${notes.map(([course]) => `  ${course}: () => import("./text/${course}.js"),`).join("\n")}\n};\n`;
  return files;
}
