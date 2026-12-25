import type { Block, Check, Difficulty, LabId, Lesson, Task, TaskPrivate } from "@witness/shared";

import { titleCase } from "./title-case.js";

/**
 * Small builders for the AI and data courses, so a lesson reads like the lesson and a task like
 * the task. Every task is Python with the data stack, graded by `py` checks: the same harness runs
 * in the browser (Pyodide) and on the server (CPython).
 */

export const p = (text: string): Block => ({ type: "p", text });
export const h = (text: string): Block => ({ type: "h", text });
export const list = (items: string[], ordered = false): Block => ({
  type: "list",
  items,
  ...(ordered ? { ordered: true } : {}),
});
export const py = (code: string, caption?: string): Block => ({
  type: "code",
  language: "python",
  code: code.replace(/^\n/, ""),
  ...(caption ? { caption } : {}),
});
export const tip = (text: string): Block => ({ type: "note", tone: "tip", text });
export const warn = (text: string): Block => ({ type: "note", tone: "warning", text });
export const lab = (id: LabId, goal: string, caption: string): Block => ({
  type: "lab",
  lab: id,
  goal,
  caption,
});
export const formula = (text: string, caption?: string): Block => ({
  type: "formula",
  text,
  ...(caption ? { caption } : {}),
});
export const steps = (...items: [title: string, text: string][]): Block => ({
  type: "steps",
  items: items.map(([title, text]) => ({ title, text })),
});
/** A runnable Python cell in the lesson: edit it, run it, see the output and charts below. */
export const cell = (code: string, prompt: string): Block => ({
  type: "tryit",
  language: "python",
  code: code.replace(/^\n/, ""),
  prompt,
});
export const quiz = (
  id: string,
  question: string,
  options: string[],
  answer: number,
  why: string,
): Block => ({ type: "check", id, question, options, answer, why });

export const lesson = (id: string, title: string, minutes: number, blocks: Block[]): Lesson => ({
  id,
  title: titleCase(title),
  minutes,
  blocks,
});

/** A check, written as Python run after the student's code (see the harness's helpers). */
export type PyTest = [label: string, test: string];
const toChecks = (tests: PyTest[]): Check[] =>
  tests.map(([label, test]) => ({ kind: "py", label, test: test.replace(/^\n/, "") }));

export type PyTaskSpec = {
  id: string;
  moduleId: string;
  difficulty: Difficulty;
  title: string;
  statement: Block[];
  examples?: Task["examples"];
  starter: string;
  /** Shown and run on every Run. */
  visible: PyTest[];
  /** Run on Submit only; the student sees pass or fail. */
  hidden: PyTest[];
  hints: [string, string, string];
  solution: string;
  mistakes: string[];
  tags?: string[];
};

export type Built = { task: Task; secret: TaskPrivate };

export function pyTask(spec: PyTaskSpec): Built {
  return {
    task: {
      id: spec.id,
      moduleId: spec.moduleId,
      difficulty: spec.difficulty,
      title: titleCase(spec.title),
      language: "python",
      statement: spec.statement,
      examples: spec.examples ?? [],
      starter: { "main.py": spec.starter.replace(/^\n/, "") },
      visibleChecks: toChecks(spec.visible),
      hints: spec.hints,
      flowchartRequired: false,
      ...(spec.tags ? { tags: spec.tags } : {}),
    },
    secret: {
      hiddenChecks: toChecks(spec.hidden),
      solution: { "main.py": spec.solution.replace(/^\n/, "") },
      commonMistakes: spec.mistakes,
    },
  };
}

/** Collects built tasks into the public list and the server-only record. */
export function collect(built: Built[]): { tasks: Task[]; secrets: Record<string, TaskPrivate> } {
  return {
    tasks: built.map((item) => item.task),
    secrets: Object.fromEntries(built.map((item) => [item.task.id, item.secret])),
  };
}
