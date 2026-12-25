import {
  isDeskCourseId,
  type DeskCourseId,
  type DeskTrackId,
  type Difficulty,
} from "@witness/shared";
import { DESK_COURSES, QUESTION_COUNTS } from "@witness/content";
import { BANK_CARDS } from "@witness/content/bank";
import { SET_CODES } from "./look";
import { coursesForTrack } from "./model";

/** `ML-P07` for a problem, `ML-Q12` for a question: short, and never the same twice. */
export const codeFor = (course: DeskCourseId, kind: "P" | "Q", number: number) =>
  `${SET_CODES[course]}-${kind}${String(number).padStart(2, "0")}`;

/** One line of the practice list: a problem of a module, or one from the bank. */
export type Problem = {
  id: string;
  /** What the student sees and remembers, such as ML-P07. */
  code: string;
  title: string;
  course: string;
  courseId: string;
  difficulty: Difficulty;
  tags: string[];
};

/**
 * Every practice problem of a track, subject by subject. A module's own tasks stay in Learn: what's
 * here is always new to the student. The number in a problem's ID is its place in its set.
 */
export function problemsFor(track: DeskTrackId): Problem[] {
  const placed = new Set(
    DESK_COURSES.flatMap((course) => course.levels)
      .flatMap((level) => level.modules)
      .flatMap((module) => module.taskIds),
  );
  return coursesForTrack(track).flatMap((course) => {
    const set = course.id as DeskCourseId;
    const of = { course: course.title, courseId: course.id };
    return BANK_CARDS.filter((card) => card.course === course.id && !placed.has(card.id)).map(
      ({ id, title, difficulty, tags }, at) => ({
        id,
        code: codeFor(set, "P", at + 1),
        title,
        difficulty,
        tags,
        ...of,
      }),
    );
  });
}

/** How many questions a set has besides its problems; every set's text is loaded on its own. */
export const questionsIn = (set: string): number =>
  isDeskCourseId(set) ? QUESTION_COUNTS[set] : 0;
