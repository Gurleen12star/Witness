import { DESK_COURSE_IDS, type DeskCourseId, type Lesson } from "@witness/shared";
import { NOTE_CARDS, NOTE_ORDER } from "./cards.js";
import { NOTE_FILES } from "./load.js";

/** One module's notes as the course map needs them: its lessons' names, never their text. */
export type NoteCard = {
  number: number;
  /** Only for a module that isn't in the outline. */
  title?: string;
  summary?: string;
  tasks: string[];
  /** A 1 at the end: it has something to write, so it opens in the editor. */
  lessons: [id: string, title: string, minutes: number, writes?: number][];
};
export type NoteCards = Partial<Record<DeskCourseId, NoteCard[]>>;

/** Lessons whose text is downloaded with its course, when the first one is opened. */
export const NOTE_LESSONS: Lesson[] = DESK_COURSE_IDS.flatMap((course) =>
  (NOTE_CARDS[course] ?? []).flatMap((module) =>
    module.lessons.map(([id, title, minutes, writes]) => ({
      id,
      title,
      minutes,
      ...(writes ? { practice: { goal: "", files: {} } } : {}),
      blocks: [],
    })),
  ),
);
const courseOf = new Map(
  DESK_COURSE_IDS.flatMap((course) =>
    (NOTE_CARDS[course] ?? []).flatMap((module) =>
      module.lessons.map(([id]) => [id, course] as const),
    ),
  ),
);

/** A lesson of the notes with its text, or undefined when the id isn't one of theirs. */
export async function loadNoteLesson(id: string): Promise<Lesson | undefined> {
  const course = courseOf.get(id);
  const file = course && NOTE_FILES[course];
  return file ? (await file()).LESSONS.find((lesson) => lesson.id === id) : undefined;
}
export { NOTE_CARDS, NOTE_ORDER };
