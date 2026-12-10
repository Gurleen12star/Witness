import type { Task } from "@witness/shared";
import {
  PRACTICE_COURSES,
  PRACTICE_SECTIONS,
  practiceModule,
  sectionOf,
  type PracticeCourse,
  type PracticeEntry,
} from "./build.js";
import { cssPractice } from "./css.js";
import { htmlPractice } from "./html.js";
import { jsPractice } from "./javascript.js";
import { jsPractice2 } from "./javascript-2.js";
import { jsPractice3 } from "./javascript-3.js";
import { pgPractice2 } from "./postgres-2.js";
import { pgPractice3 } from "./postgres-3.js";
import { htmlPractice2 } from "./html-2.js";
import { cssPractice2 } from "./css-2.js";
import { cssPractice3 } from "./css-3.js";
import { htmlPractice3 } from "./html-3.js";
import { reactPractice2 } from "./react-2.js";
import { reactPractice3 } from "./react-3.js";
import { nodePractice2 } from "./node-2.js";
import { nodePractice3 } from "./node-3.js";
import { nodePractice } from "./node.js";
import { langPractice } from "./lang.js";
import { mongoPractice } from "./mongo.js";
import { mysqlPractice } from "./mysql.js";
import { pgPractice } from "./postgres.js";
import { reactPractice } from "./react.js";
import { angularPractice, nextPractice, vuePractice } from "./fw.js";

export {
  PRACTICE_COURSES,
  PRACTICE_SECTIONS,
  practiceModule,
  type PracticeCourse,
  type PracticeEntry,
};

const BY_COURSE: Record<PracticeCourse, Task[]> = {
  html: [...htmlPractice, ...htmlPractice2, ...htmlPractice3],
  css: [...cssPractice, ...cssPractice2, ...cssPractice3],
  javascript: [...jsPractice, ...jsPractice2, ...jsPractice3],
  react: [...reactPractice, ...reactPractice2, ...reactPractice3],
  nextjs: nextPractice,
  angular: angularPractice,
  vue: vuePractice,
  node_express: [...nodePractice, ...nodePractice2, ...nodePractice3],
  postgresql: [...pgPractice, ...pgPractice2, ...pgPractice3],
  mysql: mysqlPractice,
  mongodb: mongoPractice,
  go: langPractice.go,
  spring_boot: langPractice.spring_boot,
  aspnet: langPractice.aspnet,
  django: langPractice.django,
  fastapi: langPractice.fastapi,
};

/** Every practice problem, course by course. */
export const PRACTICE_TASKS: Task[] = PRACTICE_COURSES.flatMap((course) => BY_COURSE[course]);

/** The Practice tab's list: what each problem is, without the problem itself. */
export const PRACTICE: PracticeEntry[] = PRACTICE_COURSES.flatMap((courseId) =>
  BY_COURSE[courseId].map((task, index) => ({
    id: task.id,
    courseId,
    number: index + 1,
    title: task.title,
    difficulty: task.difficulty,
    tags: task.tags ?? [],
    section: sectionOf(courseId, task.tags ?? []),
  })),
);

const byId = new Map(PRACTICE_TASKS.map((task) => [task.id, task]));
const entryById = new Map(PRACTICE.map((entry) => [entry.id, entry]));

export const getPracticeTask = (id: string): Task | undefined => byId.get(id);
export const getPracticeEntry = (id: string): PracticeEntry | undefined => entryById.get(id);
export const isPracticeId = (id: string) => byId.has(id);
