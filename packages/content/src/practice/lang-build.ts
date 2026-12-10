import type { RunLanguage, Task, TaskPrivate } from "@witness/shared";
import { stdio } from "../server/kit.js";
import { p } from "../helpers.js";
import { practiceId, practiceModule, type PracticeCourse } from "./build.js";
import {
  CS_HEAD,
  CS_TAIL,
  GO_HEAD_END,
  GO_HEAD_START,
  GO_TAIL,
  JAVA_HEAD,
  JAVA_TAIL,
  PY_HEAD,
  PY_TAIL,
  STUB,
} from "./lang.prelude.js";

/** One stdin → stdout problem, the same in every language. The answers come from the reference run. */
export type LangSpec = {
  slug: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  text: string[];
  examples: [input: string, output: string][];
  hints: [string, string, string];
};

export type LangSecret = {
  hidden: [input: string, output: string][];
  solution: { python: string; go: string; java: string; csharp: string; goImports: string[] };
  mistakes: string[];
};

/** The courses that share this bank, and the language and file each solves it in. */
export const LANG_COURSES = {
  go: { language: "go", file: "main.go" },
  spring_boot: { language: "java", file: "Main.java" },
  aspnet: { language: "csharp", file: "Program.cs" },
  django: { language: "python", file: "main.py" },
  fastapi: { language: "python", file: "main.py" },
} as const satisfies Record<string, { language: RunLanguage; file: string }>;
export type LangCourse = keyof typeof LANG_COURSES;

const goHead = (imports: string[]) =>
  GO_HEAD_START + imports.map((name) => `\t"${name}"\n`).join("") + GO_HEAD_END;

/** The program's full text: the given reading code, the body, and the printing code. */
export function program(course: LangCourse, body: string, goImports: string[] = []): string {
  switch (LANG_COURSES[course].language) {
    case "go":
      return `${goHead(goImports)}${body}\n${GO_TAIL}`;
    case "java":
      return `${JAVA_HEAD}${body}\n${JAVA_TAIL}`;
    case "csharp":
      return `${CS_HEAD}${body}\n${CS_TAIL}`;
    default:
      return `${PY_HEAD}${body}${PY_TAIL}`;
  }
}

export function langTask(course: LangCourse, spec: LangSpec): Task {
  const { language, file } = LANG_COURSES[course];
  return {
    id: practiceId(course as PracticeCourse, spec.slug),
    moduleId: practiceModule(course as PracticeCourse),
    difficulty: spec.difficulty,
    title: spec.title,
    language,
    statement: spec.text.map(p),
    examples: spec.examples.map(([input, output]) => ({ input, output })),
    starter: { [file]: program(course, STUB[language as keyof typeof STUB]) },
    visibleChecks: spec.examples.map(([input, output]) => stdio(input, output)),
    hints: spec.hints,
    flowchartRequired: false,
    tags: spec.tags,
  };
}

export function langSecret(course: LangCourse, secret: LangSecret): TaskPrivate {
  const { language, file } = LANG_COURSES[course];
  const body = secret.solution[language as keyof typeof secret.solution] as string;
  return {
    hiddenChecks: secret.hidden.map(([input, output]) => stdio(input, output)),
    solution: { [file]: program(course, body, secret.solution.goImports) },
    commonMistakes: secret.mistakes,
  };
}
