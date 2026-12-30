import { DESK_COURSE_IDS, type Block, type DeskCourseId, type SimSource } from "@witness/shared";
import { cutCourse, type CourseTexts } from "../course-file.js";
import { DESK_PREFIX } from "../prefix.js";
import { parseNotes, type NotesModule } from "./parse.js";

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
