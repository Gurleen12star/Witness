import type { Files, Task } from "@witness/shared";
import { p } from "../helpers.js";
import { practiceId, practiceModule, type PracticeCourse } from "./build.js";
import { ANGULAR_STARTERS, ANGULAR_TEXT, VUE_STARTERS, VUE_TEXT } from "./fw.data.js";
import { extraTasks } from "./fw-extra.js";
import { reactPractice } from "./react.js";
import { reactPractice2 } from "./react-2.js";
import { reactPractice3 } from "./react-3.js";

/**
 * Vue, Next.js and Angular practice: the same problems as React practice (a page that must behave
 * a certain way), written for each framework. The checks are the same, since they look at the page;
 * the starters, hints and reference answers are each framework's own.
 */
export const REACT_PRACTICE: Task[] = [...reactPractice, ...reactPractice2, ...reactPractice3];

const reactSlug = (task: Task) => task.id.slice("p-re-".length);

type Data = {
  starters: Record<string, Record<string, string>>;
  text: Record<string, { statement: readonly string[]; hints: readonly string[] }>;
};

function port(courseId: PracticeCourse, language: Task["language"], data: Data): Task[] {
  return REACT_PRACTICE.flatMap((task) => {
    const slug = reactSlug(task);
    const starter = data.starters[slug];
    const text = data.text[slug];
    if (!starter || !text) return [];
    return [
      {
        ...task,
        id: practiceId(courseId, slug),
        moduleId: practiceModule(courseId),
        language,
        statement: text.statement.map(p),
        starter: { ...starter },
        hints: [text.hints[0] ?? "", text.hints[1] ?? "", text.hints[2] ?? ""] as [
          string,
          string,
          string,
        ],
      },
    ];
  });
}

export const vuePractice: Task[] = [
  ...port("vue", "vue", { starters: VUE_STARTERS, text: VUE_TEXT }),
  ...extraTasks("vue"),
];
export const angularPractice: Task[] = [
  ...port("angular", "angular", { starters: ANGULAR_STARTERS, text: ANGULAR_TEXT }),
  ...extraTasks("ng"),
];

/** Next.js: the React problems as client components of an app, one `page.jsx` each. */
export const nextPractice: Task[] = REACT_PRACTICE.map((task) => ({
  ...task,
  id: practiceId("nextjs", reactSlug(task)),
  moduleId: practiceModule("nextjs"),
  language: "nextjs",
  starter: nextFiles(task.starter),
}));

export function nextFiles(files: Files): Files {
  const code = Object.values(files)[0] ?? "";
  return { "app/page.jsx": `"use client";\n\n${code}` };
}
