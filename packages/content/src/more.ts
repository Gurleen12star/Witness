import type { Block, Lesson } from "@witness/shared";
import { longer } from "./longer.js";
import { minutesFor, parseNotes } from "./desk/notes/parse.js";

/** With the minutes that its reading, programs and questions now take. */
export function grown(lesson: Lesson, more: Block[]): Lesson {
  const long = longer(lesson, more);
  return { ...long, minutes: Math.max(lesson.minutes, minutesFor(long.blocks)) };
}

/** Reads a file of `more/`: each part is for the section whose id ends as its title says. */
export function withMore(text: string, prefix: string, file: string) {
  const parts = new Map<string, Block[]>();
  for (const { number, lessons } of parseNotes(text, prefix, "m"))
    for (const { title, blocks } of lessons) {
      const id = `${prefix}-${String(number)}-${title.toLowerCase()}`;
      if (parts.has(id)) throw new Error(`${file}: ${id} stands in it twice`);
      parts.set(id, blocks);
    }
  const left = new Set(parts.keys());
  return {
    parts,
    to(lesson: Lesson): Lesson {
      const more = parts.get(lesson.id);
      if (!more) return lesson;
      left.delete(lesson.id);
      return grown(lesson, more);
    },
    /** The sections that got nothing here: they're in the courses' own code, or misspelled. */
    left: () => [...left],
  };
}
