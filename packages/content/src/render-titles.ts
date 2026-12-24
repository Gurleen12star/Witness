import { COURSES, LESSONS, TASKS } from "./index.js";
import { PRACTICE } from "./practice/index.js";

/** The text of stack-titles.ts: run `pnpm gen:titles` after changing a full stack course. */
export function renderTitles(): string {
  const wanted = new Set(
    COURSES.flatMap((course) => course.levels)
      .flatMap((level) => level.modules)
      .flatMap((module) => [...module.lessonIds, ...module.taskIds]),
  );
  const rows = [...LESSONS, ...TASKS]
    .filter((item) => wanted.has(item.id))
    .map((item) => [item.id, "difficulty" in item ? [item.title, item.difficulty] : [item.title]]);
  return `import type { Task } from "@witness/shared";

/** Written by \`pnpm gen:titles\` from the courses: don't edit. */
// prettier-ignore
export const STACK_TITLES: Record<string, [title: string, difficulty?: Task["difficulty"]]> = {
${rows.map(([id, value]) => `  ${JSON.stringify(id)}: ${JSON.stringify(value)},`).join("\n")}
};
`;
}

/** The text of practice/list.ts: the Practice tab's list, apart from the problems themselves. */
export const renderPracticeList = (): string => `import type { PracticeEntry } from "./build.js";

/** Written by \`pnpm gen:titles\` from the problems: don't edit. */
type Row = [
  id: string,
  courseId: PracticeEntry["courseId"],
  number: number,
  title: string,
  difficulty: PracticeEntry["difficulty"],
  tags: string[],
  section: PracticeEntry["section"],
];
// prettier-ignore
const ROWS: Row[] = [
${PRACTICE.map((e) => `  ${JSON.stringify([e.id, e.courseId, e.number, e.title, e.difficulty, e.tags, e.section])},`).join("\n")}
];

export const PRACTICE_LIST: PracticeEntry[] = ROWS.map(
  ([id, courseId, number, title, difficulty, tags, section]) => ({
    id,
    courseId,
    number,
    title,
    difficulty,
    tags,
    section,
  }),
);
`;
