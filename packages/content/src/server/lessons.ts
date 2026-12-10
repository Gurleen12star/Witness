import type { Lesson } from "@witness/shared";
import { ADVANCED_LESSONS } from "./lessons-advanced.js";
import { FOUNDATION_LESSONS } from "./lessons-foundation.js";
import { INTERMEDIATE_LESSONS } from "./lessons-intermediate.js";
import { buildLesson } from "./lesson-kit.js";
import { SERVER_LANGS, type ServerLang } from "./kit.js";

const SPECS = [...FOUNDATION_LESSONS, ...INTERMEDIATE_LESSONS, ...ADVANCED_LESSONS];

/** The 18 lessons of one server course. */
export const serverLessons = (lang: ServerLang): Lesson[] =>
  SPECS.map((spec) => buildLesson(lang, spec));

/** Every server course's lessons. */
export const SERVER_LESSONS: Lesson[] = (Object.keys(SERVER_LANGS) as ServerLang[]).flatMap(
  serverLessons,
);

/** The modules' lessons and the level tests' questions of one server course, for its outline. */
export function serverWritten(prefix: string) {
  const test = (kind: string, from: number) =>
    [1, 2, 3].map((n) => `${prefix}-${kind}-${from + n}`);
  return {
    lessons: Array.from({ length: 9 }, (_, index) => [
      `${prefix}-${index + 1}-1`,
      `${prefix}-${index + 1}-2`,
    ]),
    tests: {
      foundation: [test("ft", 0), test("ft", 3)],
      intermediate: [test("it", 0), test("it", 3)],
      advanced: [test("at", 0), test("at", 3)],
    },
  };
}
