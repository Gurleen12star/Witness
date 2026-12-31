import { DESK_COURSE_IDS, type Block, type DeskCourseId, type SimSource } from "@witness/shared";
import { cutCourse, type CourseTexts } from "../course-file.js";
import { titleCase } from "../title-case.js";
import { DESK_PREFIX } from "../prefix.js";
import { allocate, solvedBlocks, textOf, type SolvedProblem } from "../../solved.js";
import { withMore } from "../../more.js";
import { minutesFor, parseNotes, type NotesModule } from "./parse.js";

/**
 * The textbook: `packages/content/textbook/<course>.txt`. Under `# 3` stand the chapters of a
 * module the course already has, each `## 12 | Title`; `# 7 | Title | Summary` starts a module of
 * the textbook's own, with its lab, questions and tasks in the marks of a course's file.
 *
 * A module then opens with its easy start, goes on with the chapters, and ends with the longer
 * lesson; a chapter called “Revision …” comes last of all.
 */
type Read = (course: DeskCourseId) => string | null;

/** A course's own texts with the textbook's added, for the folder that's asked for. */
export function withBook(read: (folder: keyof CourseTexts) => Read, book: Read) {
  return (folder: "deep" | "workbook"): Read =>
    (course) => {
      const own = read(folder)(course);
      const more = book(course);
      if (more === null) return own;
      // A module that gets nothing in this folder isn't named there.
      const cut = cutCourse(course, more, true)
        [folder].split(/^(?=# \d+$)/m)
        .filter((part) => part.replace(/^# \d+$/m, "").trim())
        .join("");
      return own === null ? cut : `${own}\n${cut}`;
    };
}

/** `order: 7 1 | 2 4 | 3 5` on a textbook's first line: the modules of each level, in order. */
export function readOrder(book: Read): Partial<Record<DeskCourseId, number[][]>> {
  const out: Partial<Record<DeskCourseId, number[][]>> = {};
  for (const course of DESK_COURSE_IDS) {
    const line = /^order: (.+)$/m.exec(book(course) ?? "")?.[1];
    if (line) out[course] = line.split("|").map((part) => part.trim().split(/\s+/).map(Number));
  }
  return out;
}

/** The notes with the textbook's chapters added to their modules, and its own modules after them. */
export function addChapters(
  notes: [DeskCourseId, NotesModule[]][],
  book: Read,
): [DeskCourseId, NotesModule[]][] {
  const all = new Map(notes);
  for (const course of DESK_COURSE_IDS) {
    const text = book(course);
    if (text === null) continue;
    const modules = [...(all.get(course) ?? [])];
    for (const chapter of parseNotes(
      cutCourse(course, text, true).notes.replace(/^order: .+$/m, ""),
      DESK_PREFIX[course],
      "t",
    )) {
      const at = modules.findIndex((module) => module.number === chapter.number);
      const known = modules[at];
      if (known)
        modules[at] = {
          ...known,
          tasks: [...known.tasks, ...chapter.tasks],
          lessons: [...known.lessons, ...chapter.lessons],
        };
      else modules.push(chapter);
    }
    all.set(course, modules);
  }
  return DESK_COURSE_IDS.flatMap((course): [DeskCourseId, NotesModule[]][] => {
    const modules = all.get(course);
    return modules ? [[course, modules]] : [];
  });
}

/**
 * The long chapters: `packages/content/chapters/<course>.txt`, one or more under each module's
 * `# number`, in the notes' marks. They're read right after a module's easy start.
 */
export function addLong(
  notes: [DeskCourseId, NotesModule[]][],
  long: Read,
): [DeskCourseId, NotesModule[]][] {
  return notes.map(([course, modules]) => {
    const text = long(course);
    if (text === null) return [course, modules];
    const chapters = parseNotes(text, DESK_PREFIX[course], "c");
    for (const { number } of chapters)
      if (!modules.some((module) => module.number === number))
        throw new Error(`chapters/${course}.txt: there's no module ${String(number)}`);
    return [
      course,
      modules.map((module) => {
        const more = chapters
          .filter(({ number }) => number === module.number)
          .flatMap(({ lessons }) => lessons);
        const at = module.lessons.findIndex(({ id }) => id.endsWith("-start")) + 1;
        return {
          ...module,
          lessons: [...module.lessons.slice(0, at), ...more, ...module.lessons.slice(at)],
        };
      }),
    ];
  });
}

/**
 * More text for sections a course already has: `packages/content/more/<course>.txt`. Under a
 * module's `# number` stands `## 10 | start`, the end of the section's id, and what is added to it.
 */
export function addMore(
  notes: [DeskCourseId, NotesModule[]][],
  more: Read,
): [DeskCourseId, NotesModule[]][] {
  return notes.map(([course, modules]) => {
    const text = more(course);
    if (text === null) return [course, modules];
    const added = withMore(text, DESK_PREFIX[course], `more/${course}.txt`);
    const lessons = modules.map((module) => ({
      ...module,
      lessons: module.lessons.map((lesson) => added.to(lesson)),
    }));
    // Sections named l1, l2 … may stand in the courses' own code: `renderMore` is for those.
    const lost = added.left().filter((id) => !/-l\d+$/.test(id));
    if (lost.length) throw new Error(`more/${course}.txt: there's no section ${lost.join(", ")}`);
    return [course, lessons];
  });
}

/** The same for the sections that are written in the courses' own code, as a file of its own. */
export function renderMore(more: Read): string {
  const rows = DESK_COURSE_IDS.flatMap((course) => {
    const text = more(course);
    if (text === null) return [];
    return [...withMore(text, DESK_PREFIX[course], `more/${course}.txt`).parts].filter(([id]) =>
      /-l\d+$/.test(id),
    );
  });
  return `import type { Block } from "@witness/shared";\n\n/** Written by \`pnpm gen:desk\` from packages/content/more: don't edit. */\n// prettier-ignore\nexport const MORE: Record<string, Block[]> = {\n${rows
    .map(([id, blocks]) => `  ${JSON.stringify(id)}: ${JSON.stringify(blocks)},`)
    .join("\n")}\n};\n`;
}

/** The order a module is read in: the easy start, the chapters, the longer lesson, the revision. */
export function inBookOrder(
  notes: [DeskCourseId, NotesModule[]][],
  book: Read,
): [DeskCourseId, NotesModule[]][] {
  const rank = (id: string, title: string) =>
    /-start$/.test(id)
      ? 0
      : /-t\d+$/.test(id)
        ? /^Revision/.test(title)
          ? 9
          : 1
        : /-l\d+$/.test(id)
          ? 2
          : /-(core|deep)$/.test(id)
            ? 3
            : 4;
  return notes.map(([course, modules]) =>
    book(course) === null
      ? [course, modules]
      : [
          course,
          modules.map((module) => ({
            ...module,
            lessons: module.lessons
              .map((lesson, i) => ({ lesson, i, at: rank(lesson.id, lesson.title) }))
              .sort((a, b) => a.at - b.at || a.i - b.i)
              .map((x) => x.lesson),
          })),
        ],
  );
}

/** Every program of a lesson that is played or shown in languages. */
export function programsOf(blocks: Block[]): SimSource[] {
  return blocks.flatMap((block) =>
    block.type === "sim"
      ? block.codes
      : block.type === "exam"
        ? block.items.flatMap((item) => programsOf(item.answer))
        : [],
  );
}

/** A program's name in the files of recorded runs: a short sum of its text. */
export function programKey({ language, code, typed = "" }: SimSource): string {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (const letter of `${language}\n${typed}\n${code}`) {
    const at = letter.codePointAt(0) ?? 0;
    a = Math.imul(a ^ at, 0x01000193) >>> 0;
    b = Math.imul(b ^ (at + 7), 0x85ebca6b) >>> 0;
  }
  return `${a.toString(36)}${b.toString(36)}`;
}

/** Python's recorded steps, put into the simulations that play them. */
export type Traces = Record<string, { steps: unknown[]; out: string }>;
export function putTraces(notes: [DeskCourseId, NotesModule[]][], traces: Traces) {
  for (const [, modules] of notes)
    for (const module of modules)
      for (const lesson of module.lessons)
        for (const program of programsOf(lesson.blocks)) {
          if (program.language !== "python") continue;
          const trace = traces[programKey(program)];
          if (!trace) throw new Error(`${lesson.id}: a simulation has no recorded steps yet`);
          program.trace = trace;
        }
  return notes;
}

/** “Solved Problems” in each module that has problems of its own, before the revision and the lab. */
export function addSolved(
  notes: [DeskCourseId, NotesModule[]][],
  problemsOf: (course: DeskCourseId) => SolvedProblem[],
  /** Problems that were written for a module, by the module's id. */
  written: ReadonlyMap<string, SolvedProblem[]>,
  more: Record<string, Block[]>,
  titleOf: (course: DeskCourseId, number: number) => string | undefined,
): [DeskCourseId, NotesModule[]][] {
  return notes.map(([course, modules]) => {
    const named = (module: NotesModule) =>
      titleCase(module.title ?? titleOf(course, module.number) ?? "This module");
    const idOf = (module: NotesModule) => `${DESK_PREFIX[course]}-${String(module.number)}`;
    const found = allocate(
      modules.map((module) => ({
        id: idOf(module),
        title: `${named(module)}\n${module.lessons.map(({ title }) => title).join(" ")}`,
        text: module.lessons
          .flatMap(({ id, blocks }) => [textOf(blocks), textOf(more[id] ?? [])])
          .join(" "),
      })),
      problemsOf(course),
    );
    return [
      course,
      modules.map((module) => {
        const problems = written.get(idOf(module)) ?? found.get(idOf(module));
        if (!problems) return module;
        const blocks = solvedBlocks(problems, `“${named(module)}”`, module.number);
        const end = module.lessons.findIndex(
          (lesson) => /-(?:lab|check)$/.test(lesson.id) || /^Revision/.test(lesson.title),
        );
        const at = end < 0 ? module.lessons.length : end;
        const solved = {
          id: `${idOf(module)}-solved`,
          title: `Solved Problems: ${named(module)}`,
          minutes: minutesFor(blocks),
          blocks,
        };
        return {
          ...module,
          lessons: [...module.lessons.slice(0, at), solved, ...module.lessons.slice(at)],
        };
      }),
    ];
  });
}
