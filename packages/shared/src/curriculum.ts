/**
 * The shape of the course content, shared by the content package (which holds it), the API
 * (which serves it and grades against it) and the website (which shows it).
 *
 * A course has three levels; a level has modules and a test; a module has lessons and three
 * tasks (easy, medium, hard). Everything the student sees is "public"; hidden tests and reference
 * solutions live apart, on the server only (see `TaskPrivate`).
 */

import type { Flowchart } from "./flowchart.js";

export const LEVEL_IDS = ["foundation", "intermediate", "advanced"] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** The languages the workspace edits and runs in the browser. */
export type RunLanguage = "html" | "javascript";

/** A file in the editor. Front end work is always these three. */
export const FILE_NAMES = ["index.html", "style.css", "script.js"] as const;
export type FileName = (typeof FILE_NAMES)[number];
export type Files = Partial<Record<FileName, string>>;

/* ------------------------------------------------------------------------------- Lessons */

/**
 * A lesson is a list of blocks. Text supports `code` and **bold** inline, nothing else, so
 * content can never inject markup.
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | {
      type: "code";
      language: "html" | "css" | "javascript" | "text";
      code: string;
      caption?: string;
    }
  | { type: "note"; tone: "tip" | "warning"; text: string }
  /** A named figure the website draws (see the lesson figures there). */
  | { type: "figure"; figure: FigureId; caption: string }
  /** A flowchart shown in the lesson, the program as a picture. */
  | { type: "flowchart"; chart: Flowchart; caption: string }
  /** A small runnable snippet in the lesson panel: edit it, run it, see the output there. */
  | { type: "tryit"; language: RunLanguage; code: string; prompt: string }
  /** A check question; answered before the module's tasks open. */
  | { type: "check"; id: string; question: string; options: string[]; answer: number; why: string };

export const FIGURE_IDS = [
  "page-anatomy",
  "tag-anatomy",
  "nesting",
  "link-anatomy",
  "form-flow",
  "css-rule",
  "box-model",
] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

/** What the editor opens with during a lesson: an ungraded "your turn". */
export type Practice = {
  goal: string;
  files: Files;
  /** Lessons give the flowchart, and the student turns it into code. */
  flowchart?: Flowchart;
};

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  blocks: Block[];
  practice?: Practice;
};

/* --------------------------------------------------------------------------------- Checks */

/**
 * One test case. HTML checks read the page the code builds (with scripts off); JavaScript checks
 * call a function the student wrote, or compare what it prints.
 */
export type Check =
  | { kind: "doctype"; label: string }
  | { kind: "exists"; label: string; selector: string }
  | { kind: "count"; label: string; selector: string; min?: number; max?: number }
  | { kind: "text"; label: string; selector: string; equals?: string; includes?: string }
  | {
      kind: "attr";
      label: string;
      selector: string;
      name: string;
      equals?: string;
      present?: boolean;
    }
  | { kind: "order"; label: string; selectors: string[] }
  /**
   * A CSS property on the first element a selector finds, from style.css and <style> tags. The
   * value must be one of `equals` (compared tidied: colours as #rrggbb), or anything when absent;
   * or, with `not`, anything but those, unset included.
   */
  | {
      kind: "style";
      label: string;
      selector: string;
      property: string;
      equals?: string[];
      /** Passes unless the value is one of these: for "and nothing else changed". */
      not?: string[];
    }
  | { kind: "call"; label: string; fn: string; args: JsonValue[]; expected: JsonValue }
  | { kind: "output"; label: string; expected: string[] };

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** What one check found, in words a student can act on. */
export type CheckResult = {
  label: string;
  passed: boolean;
  /** What was expected and what the code gave, when there is something to show. */
  expected?: string;
  got?: string;
  /** Hidden checks report pass or fail only. */
  hidden?: boolean;
};

/* ---------------------------------------------------------------------------------- Tasks */

export type Task = {
  id: string;
  moduleId: string;
  difficulty: Difficulty;
  title: string;
  language: RunLanguage;
  /** The problem statement, as lesson blocks. */
  statement: Block[];
  /** Worked examples: what goes in and what should come out. */
  examples: { input: string; output: string; explanation?: string }[];
  starter: Files;
  /** Shown to the student and run on every Run. */
  visibleChecks: Check[];
  /** Three hints, each costing more than the last. Words only, never code. */
  hints: [string, string, string];
  /** JavaScript tasks ask for a flowchart before the code; HTML and CSS describe structure. */
  flowchartRequired: boolean;
};

/** Server-only: the checks the student never sees, and the reference answer. */
export type TaskPrivate = {
  hiddenChecks: Check[];
  solution: Files;
  /** For the coach: mistakes students commonly make on this task. */
  commonMistakes: string[];
};

/* -------------------------------------------------------------------- Modules and courses */

export type Module = {
  id: string;
  number: number;
  title: string;
  summary: string;
  /** False while the module is still being written: it shows, locked, as coming soon. */
  ready: boolean;
  lessonIds: string[];
  taskIds: string[];
};

export type TestDefinition = {
  id: string;
  title: string;
  minutes: number;
  /** Percentage of the points needed to pass. */
  passMark: number;
  /** Interchangeable question sets: a retake gets the next one. */
  sets: string[][];
};

export type CourseLevel = {
  id: LevelId;
  title: string;
  modules: Module[];
  test: TestDefinition;
};

export type CourseId =
  | "html"
  | "css"
  | "javascript"
  | "react"
  | "nextjs"
  | "angular"
  | "vue"
  | "node_express"
  | "spring_boot"
  | "django"
  | "fastapi"
  | "aspnet"
  | "go"
  | "postgresql"
  | "mysql"
  | "mongodb";

export type Course = {
  id: CourseId;
  title: string;
  summary: string;
  levels: CourseLevel[];
  finalTest: TestDefinition;
};

/** The points a task is worth, by difficulty, like LeetCode. */
export const TASK_POINTS: Record<Difficulty, number> = { easy: 100, medium: 200, hard: 300 };

/** All the modules of a course, in order. */
export const modulesOf = (course: Course): Module[] =>
  course.levels.flatMap((level) => level.modules);

/** The most one file may hold, in characters. */
export const MAX_FILE_LENGTH = 64 * 1024;

/** Checks files sent by a browser: only the known names, text only, none too long. */
export function readFiles(input: unknown): Files | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const files: Files = {};
  for (const [name, text] of Object.entries(input)) {
    if (!(FILE_NAMES as readonly string[]).includes(name)) return null;
    if (typeof text !== "string" || text.length > MAX_FILE_LENGTH) return null;
    files[name as FileName] = text;
  }
  return files;
}
