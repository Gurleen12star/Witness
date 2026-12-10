import type { Task } from "@witness/shared";
import { LANG_COURSES, langTask, type LangCourse } from "./lang-build.js";
import { LANG_SPECS } from "./lang.data.js";

/** The stdin → stdout bank, built once for each course that shares it. */
const forCourse = (course: LangCourse): Task[] => LANG_SPECS.map((spec) => langTask(course, spec));

export const langPractice = Object.fromEntries(
  (Object.keys(LANG_COURSES) as LangCourse[]).map((course) => [course, forCourse(course)]),
) as Record<LangCourse, Task[]>;
