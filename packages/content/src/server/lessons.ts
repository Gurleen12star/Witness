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
