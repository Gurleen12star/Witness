import type { Course, Lesson, Task } from "@witness/shared";
import { htmlLessons } from "./html/lessons.js";
import { htmlTasks } from "./html/tasks.js";
import { jsLessons, jsTasks } from "./javascript/content.js";

export { COURSES, coursePath, findModule, getCourse } from "./outlines.js";
export { EXPLAIN } from "./explain.js";

/** Everything a student may see. Hidden checks and solutions are in `@witness/content/private`. */
export const LESSONS: Lesson[] = [...htmlLessons, ...jsLessons];
export const TASKS: Task[] = [...htmlTasks, ...jsTasks];

const lessonById = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));
const taskById = new Map(TASKS.map((task) => [task.id, task]));

export const getLesson = (id: string): Lesson | undefined => lessonById.get(id);
export const getTask = (id: string): Task | undefined => taskById.get(id);

/** A course as the drawer shows it: every module, and each test's size but not its questions. */
export type CourseOutline = Omit<Course, "levels" | "finalTest"> & {
  levels: (Omit<Course["levels"][number], "test"> & { test: TestSummary })[];
  finalTest: TestSummary;
};
export type TestSummary = {
  id: string;
  title: string;
  minutes: number;
  passMark: number;
  ready: boolean;
  questions: number;
};

const summarise = (test: Course["finalTest"]): TestSummary => ({
  id: test.id,
  title: test.title,
  minutes: test.minutes,
  passMark: test.passMark,
  ready: test.sets.length > 0,
  questions: test.sets[0]?.length ?? 0,
});

export const outlineOf = (course: Course): CourseOutline => ({
  id: course.id,
  title: course.title,
  summary: course.summary,
  levels: course.levels.map((level) => ({ ...level, test: summarise(level.test) })),
  finalTest: summarise(course.finalTest),
});
