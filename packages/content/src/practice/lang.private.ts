import type { TaskPrivate } from "@witness/shared";
import { practiceId, type PracticeCourse } from "./build.js";
import { LANG_COURSES, langSecret, type LangCourse } from "./lang-build.js";
import { LANG_SPECS } from "./lang.data.js";
import { LANG_SECRETS } from "./lang.data.private.js";

/** Server only: the hidden tests and the reference program, in each course's language. */
export const langPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  (Object.keys(LANG_COURSES) as LangCourse[]).flatMap((course) =>
    LANG_SPECS.map((spec) => {
      const secret = LANG_SECRETS[spec.slug];
      if (!secret) throw new Error(`No hidden side for ${spec.slug}`);
      return [practiceId(course as PracticeCourse, spec.slug), langSecret(course, secret)];
    }),
  ),
);
