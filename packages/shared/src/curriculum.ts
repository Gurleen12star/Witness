/**
 * The shape of the course content, shared by the content package (which holds it), the API
 * (which serves it and grades against it) and the website (which shows it).
 *
 * A course has three levels; a level has modules and a test; a module has lessons and three
 * tasks (easy, medium, hard). Everything the student sees is "public"; hidden tests and reference
 * solutions live apart, on the server only (see `TaskPrivate`).
 */

import type { PictureId } from "./pictures.js";
import type { PlayId } from "./play.js";
import type { ApiMock, DomExpect, ScenarioStep, SentRequest } from "./runtime/scenario.js";
import type { Flowchart } from "./flowchart.js";
import type { DeskCourseId } from "./desk/index.js";
import { ENGINE_FILE, ENGINE_LANGUAGES, type EngineLanguage } from "./engines/language.js";
import type { DaxModelId } from "./engines/models.js";
import type { SolveCase, SolveFn } from "./solve.js";
import type { ShellSetup } from "./engines/shell.js";
import type { NetGoal, Network } from "./engines/net.js";
import type { Board, BoardNeed } from "./sim.js";

export const LEVEL_IDS = ["foundation", "intermediate", "advanced"] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** The languages the workspace edits and runs in the browser. */
/**
 * How a task or snippet runs: a web page, plain JavaScript, a React app, an Express server, or
 * PostgreSQL.
 */
/** The languages a lesson shows code in. */
export type CodeLanguage =
  | "html"
  | "css"
  | "javascript"
  | "jsx"
  | "sql"
  | "python"
  | "java"
  | "go"
  | "csharp"
  | "cpp"
  | "c"
  | "excel"
  | "dax"
  | "shell"
  | "text";

/** `mongo` is JavaScript with a `db` in front of it: an in-memory MongoDB, as in mongosh. */
export type RunLanguage =
  | "html"
  | "javascript"
  | "react"
  | "vue"
  | "nextjs"
  | "angular"
  | "node"
  | "sql"
  | "mongo"
  | "python"
  | "java"
  | "go"
  | "csharp"
  | "cpp"
  | "mysql"
  | EngineLanguage;

/** Languages that run on a Witness server, not in the browser: a compiler or interpreter for each. */
export const NATIVE_LANGUAGES = ["python", "java", "go", "csharp", "cpp"] as const;
export type NativeLanguage = (typeof NATIVE_LANGUAGES)[number];
export const isNativeLanguage = (language: string): language is NativeLanguage =>
  (NATIVE_LANGUAGES as readonly string[]).includes(language);
/** Languages whose answers are worked out on the server: the native ones, and MySQL. */
export const isServerLanguage = (language: string): boolean =>
  isNativeLanguage(language) || language === "mysql";

/** What a set of files is for, from the files themselves (a snippet in a lesson has no task). */
export function languageOfFiles(files: Files): RunLanguage {
  if (files[ENTRY_FILE.mysql] !== undefined) return "mysql";
  if (files[ENTRY_FILE.python] !== undefined) return "python";
  if (files[ENTRY_FILE.java] !== undefined) return "java";
  if (files[ENTRY_FILE.go] !== undefined) return "go";
  if (files[ENTRY_FILE.csharp] !== undefined) return "csharp";
  if (files[ENTRY_FILE.cpp] !== undefined) return "cpp";
  for (const language of ENGINE_LANGUAGES)
    if (files[ENTRY_FILE[language]] !== undefined) return language;
  if (files[ENTRY_FILE.sql] !== undefined) return "sql";
  if (files[ENTRY_FILE.vue] !== undefined) return "vue";
  if (files[ENTRY_FILE.nextjs] !== undefined) return "nextjs";
  if (files[ENTRY_FILE.angular] !== undefined) return "angular";
  if (files[ENTRY_FILE.react] !== undefined) return "react";
  if (files[ENTRY_FILE.node] !== undefined) return "node";
  return files[ENTRY_FILE.html] !== undefined || files["script.js"] === undefined
    ? "html"
    : "javascript";
}

/** A file in the editor. Front end work is always these three. */
export const FILE_NAMES = ["index.html", "style.css", "script.js"] as const;
/**
 * The file a snippet or task starts from, by language: a web page, a script, an Express server,
 * a React component, a SQL script.
 */
export const ENTRY_FILE: Record<RunLanguage, FilePath> = {
  html: "index.html",
  javascript: "script.js",
  node: "server.js",
  react: "App.jsx",
  vue: "App.vue",
  nextjs: "app/page.jsx",
  angular: "app.component.ts",
  sql: "answer.sql",
  mongo: "script.js",
  python: "main.py",
  java: "Main.java",
  go: "main.go",
  csharp: "Program.cs",
  mysql: "mysql.sql",
  cpp: "main.cpp",
  ...ENGINE_FILE,
};
export type FileName = (typeof FILE_NAMES)[number];
/**
 * A file's path in a student's work. Lessons and most tasks use the three names above; a project
 * task has the student make their own folders and files, such as `pages/about.html`.
 */
export type FilePath = string;
export type Files = { [path: FilePath]: string | undefined };

/**
 * Lower-case folder names, at most five deep. A Next.js route folder may be `[id]` or a catch-all
 * `[...slug]`.
 */
const DIR = String.raw`(?:(?:[a-z0-9\[][a-z0-9_\[\]-]{0,31}|\[\.\.\.[a-z0-9_-]{1,24}\])\/){0,5}`;

/** A name that starts lower-case (camelCase is fine) and ends in a known extension. */
const FILE_PATH = new RegExp(
  `^${DIR}[a-z0-9][A-Za-z0-9_.-]{0,47}\\.(?:html|css|js|jsx|ts|sql|py|go|txt|json|md|csv|yml|yaml|toml|cpp|h|sh|xl|dax)$`,
);
/** A repository's README, the one capitalised name every codebase has. */
const README_PATH = new RegExp(`^${DIR}README\\.md$`);
/** A container's recipe has no extension, and its name is always spelled this way. */
const DOCKERFILE_PATH = new RegExp(`^${DIR}Dockerfile$`);
/** Components are the exception: a capital letter first, as in `components/Card.jsx` or `Card.vue`. */
const COMPONENT_PATH = new RegExp(`^${DIR}[A-Z][A-Za-z0-9]{0,47}\\.(?:jsx|tsx|vue)$`);

/** Java and C# name a file after the class in it, so capitals are allowed: `Main.java`. */
const CLASS_PATH = /^(?:[a-z0-9][a-z0-9_-]{0,31}\/){0,3}[A-Za-z][A-Za-z0-9_]{0,47}\.(?:java|cs)$/;

export function isFilePath(path: string): boolean {
  return (
    (FILE_PATH.test(path) ||
      COMPONENT_PATH.test(path) ||
      CLASS_PATH.test(path) ||
      README_PATH.test(path) ||
      DOCKERFILE_PATH.test(path)) &&
    // ".." climbs out of the project; a Next.js catch-all folder `[...slug]` is the one exception.
    !path.replace(/\[\.\.\.[a-z0-9_-]+\]/g, "x").includes("..") &&
    !path.replace(/\[\.\.\.[a-z0-9_-]+\]/g, "x").includes("./")
  );
}

/** The app frameworks, whose tasks are several files that run as one app and show a preview. */
export const FRAMEWORK_LANGUAGES = ["react", "vue", "nextjs", "angular"] as const;
export type FrameworkLanguage = (typeof FRAMEWORK_LANGUAGES)[number];
export const isFrameworkLanguage = (language: string): language is FrameworkLanguage =>
  (FRAMEWORK_LANGUAGES as readonly string[]).includes(language);

/** The language a file is written in, from its extension. */
export function languageOf(
  path: FilePath,
):
  | "html"
  | "css"
  | "javascript"
  | "sql"
  | "python"
  | "java"
  | "go"
  | "csharp"
  | "cpp"
  | EngineLanguage {
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".sql")) return "sql";
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".java")) return "java";
  if (path.endsWith(".go")) return "go";
  if (path.endsWith(".cs")) return "csharp";
  if (/\.(?:cpp|h)$/.test(path)) return "cpp";
  if (path.endsWith(".xl")) return "excel";
  if (path.endsWith(".dax")) return "dax";
  if (path.endsWith(".sh")) return "shell";
  return /\.(?:js|jsx|ts|tsx)$/.test(path) ? "javascript" : "html";
}

/** Where a link in a page points, as a path among the student's files (null for other sites). */
export function resolvePath(from: FilePath, href: string): FilePath | null {
  const target = href.split(/[?#]/)[0]?.trim() ?? "";
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("//")) return null;
  const parts = target.startsWith("/") ? [] : from.split("/").slice(0, -1);
  for (const part of target.replace(/^\//, "").split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join("/") || null;
}

/* ------------------------------------------------------------------------------- Lessons */

/**
 * A lesson is a list of blocks. Text supports `code` and **bold** inline, nothing else, so
 * content can never inject markup.
 */
export type Block =
  | { type: "p"; text: string }
  /** A heading. `kind` marks a part of an AI lesson, so theory, worked numbers and limits look apart. */
  | { type: "h"; text: string; kind?: SectionKind }
  /** Reading a graph in plain words: what you see on the left, what it means on the right. */
  | { type: "meaning"; items: { see: string; means: string }[] }
  /** A question answered in the student's own words, marked on the ideas it should hold. */
  | WrittenBlock
  /** Videos to watch as well: one in English, one in Hindi, each labelled with its language. */
  | { type: "videos"; items: VideoLink[] }
  | { type: "list"; items: string[]; ordered?: boolean }
  | {
      type: "code";
      language: CodeLanguage;
      code: string;
      caption?: string;
    }
  | { type: "note"; tone: "tip" | "warning"; text: string }
  /** A named figure the website draws (see the lesson figures there). */
  | { type: "figure"; figure: FigureId; caption: string }
  /** A flowchart shown in the lesson, the program as a picture. */
  | { type: "flowchart"; chart: Flowchart; caption: string }
  /** A small runnable snippet in the lesson panel: edit it, run it, see the output there. */
  | {
      type: "tryit";
      language: RunLanguage;
      code: string;
      prompt: string;
      /** For a sheet or a terminal: the cells, or the files, it starts from. */
      data?: string;
    }
  /**
   * A terminal with Git, on a small project: the student types the commands. `goal` says what to
   * do; `done` lists what the repository must show for it to be done.
   */
  | {
      type: "terminal";
      prompt: string;
      files: Files;
      /** Commands already run when it opens, so an exercise can start with history. */
      setup?: string[];
      /** What the setup did, in a sentence, shown instead of the commands. */
      setupNote?: string;
      done: TerminalGoal[];
    }
  /**
   * A small network to put in order: addresses, gateways and routes, tested with ping. With `build`
   * the student may also add devices and cables. `answer` is one way to meet every goal.
   */
  | {
      type: "network";
      title: string;
      prompt: string;
      network: Network;
      goals: NetGoal[];
      build?: boolean;
      answer?: Network;
    }
  /** A whiteboard in the lesson: draw the tables, the classes or the parts of a system. */
  | {
      type: "board";
      id: string;
      prompt: string;
      subject: "system" | "tables" | "classes";
      needs: BoardNeed[];
      model: Board;
    }
  /** A check question; answered before the module's tasks open. */
  | { type: "check"; id: string; question: string; options: string[]; answer: number; why: string }
  /**
   * An interactive lab the website draws: sliders and a live graph for an idea in maths or ML.
   * `goal` is what to try ("Find a learning rate that overshoots").
   */
  | { type: "lab"; lab: LabId; goal: string; caption: string }
  /** A formula, set apart and read aloud as written. Plain text with Unicode maths symbols. */
  | { type: "formula"; text: string; caption?: string }
  /** A table to compare or look things up: a header row, then rows of the same length. */
  | { type: "table"; head: string[]; rows: string[][]; caption?: string }
  /**
   * A picture of how parts connect: a pipeline, a decision or a system. The website lays it out,
   * across on a wide screen and down on a phone.
   */
  | { type: "diagram"; nodes: DiagramNode[]; edges: DiagramEdge[]; caption: string }
  /** A term three ways: as a textbook has it, in easy words, and in an example. */
  | { type: "define"; term: string; formal: string; simple: string; example?: string }
  /** A short sequence of named steps: how an algorithm or a workflow goes. */
  | { type: "steps"; items: { title: string; text: string }[] }
  | TextbookBlock;

/** A program in one language, for a simulation or beside the same program in other languages. */
export type SimSource = {
  language: "python" | "cpp" | "java" | "c" | "javascript";
  code: string;
  /** What's typed at the program. */
  typed?: string;
  /** Python's steps, recorded when the lesson was built: nothing is downloaded to play them. */
  trace?: { steps: unknown[]; out: string };
};

/** The parts a textbook chapter is made of, beyond text, tables and pictures. */
export type TextbookBlock =
  /** A program played line by line, with what's in memory drawn beside it. */
  | { type: "sim"; title: string; codes: SimSource[] }
  /** A line of code taken apart: what each word, bracket and sign in it means. */
  | {
      type: "syntax";
      language: CodeLanguage;
      code: string;
      parts: { text: string; means: string }[];
      caption: string;
    }
  /** An algorithm as a book writes it: input, output, numbered steps, and what it costs. */
  | {
      type: "algorithm";
      title: string;
      input?: string;
      output?: string;
      /** A step's indent says what it belongs to: 0, 1, 2. */
      steps: { indent: number; text: string }[];
      time?: string;
      space?: string;
    }
  /** A numerical solved in full: what's given, each step with its sum, and the answer. */
  | {
      type: "worked";
      title: string;
      given: string[];
      find: string;
      steps: { text: string; sum?: string }[];
      answer: string;
    }
  /** Things side by side, point by point, and what they share. */
  | { type: "compare"; names: string[]; rows: { point: string; cells: string[] }[]; same: string[] }
  /** An idea in a place the student knows from outside the computer. */
  | { type: "life"; title: string; text: string }
  /**
   * The idea in pictures of things everybody knows: `flow` has arrows between them, `parts` shows
   * what stands for what. A picture is named as in `pictures.ts`.
   */
  | {
      type: "picture";
      kind: "flow" | "parts";
      caption: string;
      items: { icon: PictureId; name: string; text: string }[];
    }
  /** An idea to play with: a picture to move beside its formula, its code and the output. */
  | { type: "play"; ids: PlayId[] }
  /** The same program in several languages, to read. */
  | {
      type: "tabs";
      title: string;
      codes: { language: CodeLanguage; code: string; note?: string }[];
    }
  /** Questions as an exam asks them, by marks, each with an answer of the right length. */
  | { type: "exam"; items: { id: string; marks: number; question: string; answer: Block[] }[] }
  /** How bits or bytes are laid out: a packet's header, an address, a record. */
  | {
      type: "fields";
      caption: string;
      /** Each row's fields; `size` in the unit named by `unit`, such as "bits". */
      rows: { name: string; size: number }[][];
      unit: string;
    }
  /** Who runs when: a row for each worker, with its stretches of time. */
  | {
      type: "gantt";
      caption: string;
      lanes: { name: string; bars: { label: string; from: number; to: number }[] }[];
    }
  /** Messages between parts, from top to bottom. */
  | {
      type: "sequence";
      caption: string;
      actors: string[];
      messages: { from: string; to: string; text: string; back?: boolean }[];
    }
  /** Layers on top of each other, the highest first. */
  | { type: "layers"; caption: string; items: { name: string; text: string }[] }
  /** Lines on a graph, from points the text gives. */
  | {
      type: "plot";
      caption: string;
      x: string;
      y: string;
      lines: { name: string; points: [number, number][] }[];
    }
  /** What to know by heart the evening before: points, and the formulas with their meaning. */
  | { type: "recap"; points: string[]; formulas: { text: string; means: string }[] };

export const DIAGRAM_SHAPES = ["box", "round", "choice", "store"] as const;
export type DiagramNode = { id: string; text: string; shape: (typeof DIAGRAM_SHAPES)[number] };
/** `both`: the line works in both directions, as between friends. */
export type DiagramEdge = { from: string; to: string; label?: string; both?: true };

/** Who a lesson is written for: everybody, someone at work, or someone who reads papers. */
export const LESSON_DEPTHS = ["start", "core", "deep"] as const;
export type LessonDepth = (typeof LESSON_DEPTHS)[number];
/** A lesson's depth, from its id: only the courses' longer lessons carry one. */
export const depthOf = (lessonId: string): LessonDepth | undefined =>
  LESSON_DEPTHS.find((depth) => lessonId.endsWith(`-${depth}`));

/** The parts of an AI lesson, in the order it teaches. */
export const SECTION_KINDS = [
  "question",
  "simple",
  "hand",
  "graph",
  "maths",
  "code",
  "limits",
  "interview",
  "notes",
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export type VideoLink = {
  language: "English" | "Hindi";
  title: string;
  /** Who teaches it, such as "Stanford CS229". */
  by: string;
  url: string;
};

/** One idea a written answer should hold: found when any of its phrases is there. */
export type WrittenPoint = { label: string; any: string[] };
export type WrittenBlock = {
  type: "written";
  id: string;
  question: string;
  points: WrittenPoint[];
  /** A good answer, shown after the student has marked their own. */
  model: string;
};

/** The interactive labs. Each is drawn by the website; content only names one. */
export const LAB_IDS = [
  "vectors",
  "matrix-transform",
  "dot-product",
  "derivative",
  "gradient-descent",
  "linear-fit",
  "distribution",
  "central-limit",
  "bayes",
  "bias-variance",
  "logistic",
  "knn",
  "kmeans",
  "pca",
  "regularization",
  "threshold",
  "neuron",
  "softmax",
  "attention",
  "convolution",
  "momentum-race",
  "descent-3d",
  "tree-split",
  "random-forest",
  "boosting",
  "svm-margin",
  "forward-pass",
  "backprop",
  "vanishing-gradient",
  "dropout",
  "batch-norm",
  "tokenizer",
  "embeddings",
  "attention-matrix",
  "transformer-block",
  "sampling",
  "kv-cache",
  "lora",
  "preferences",
  "quantization",
  "mixture-of-experts",
  "autoencoder",
  "diffusion",
  "vit-patches",
  "bandit",
  "q-learning",
  "policy-gradient",
  "chunking",
  "vector-search",
  "rerank",
  "agent-loop",
  "agent-memory",
  "mcp",
  "multi-agent",
  "data-leakage",
  "ci-pipeline",
  "autoscaling",
  "feature-store",
  "drift",
  "ab-test",
  "canary",
  "gpu-memory",
  "batching",
  "backtest",
  "matrix-factorization",
  "loop-trace",
  "growth",
  "log-scale",
  "expected-value",
  "poisson",
  "correlation",
  "confidence-interval",
  "p-value",
  "entropy",
  "cross-entropy",
  "kl-divergence",
  "learning-curve",
  "lr-schedule",
  "class-imbalance",
  "calibration",
  "expected-cost",
  "activations",
  "weight-init",
  "gradient-clipping",
  "conv-size",
  "positional-encoding",
  "perplexity",
  "context-cost",
  "speculative-decoding",
  "scaling-law",
  "queue-wait",
  "cache-hit",
  "error-budget",
  "model-routing",
] as const;
export type LabId = (typeof LAB_IDS)[number];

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

/** What a terminal exercise checks in the repository. */
export type TerminalGoal =
  | { kind: "initialised"; label: string }
  | { kind: "commits"; label: string; min: number }
  | { kind: "clean"; label: string }
  | { kind: "branch"; label: string; name: string }
  | { kind: "pushed"; label: string }
  /** The branch (or `origin/main`) is part of the checked-out branch's history. */
  | { kind: "merged"; label: string; name: string }
  /** The history has a commit that joins two branches. */
  | { kind: "mergeCommit"; label: string }
  /** No merge commits: a straight line, as after a rebase. */
  | { kind: "linear"; label: string }
  /** A merge finished: nothing half-done and no conflict lines left in any file. */
  | { kind: "resolved"; label: string }
  /** The latest commit's message includes this text. */
  | { kind: "headMessage"; label: string; includes: string }
  /** A file in the folder includes, or leaves out, some text. */
  | { kind: "file"; label: string; path: string; includes?: string; excludes?: string }
  | { kind: "stashed"; label: string }
  /** This branch is on GitHub, at the same commit as here. */
  | { kind: "pushedBranch"; label: string; name: string }
  /** The branch has been deleted. */
  | { kind: "deleted"; label: string; name: string }
  | { kind: "tagged"; label: string; name: string; pushed?: boolean }
  /** Your branch and GitHub's are on the same commit. */
  | { kind: "synced"; label: string };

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
/**
 * A check. Page checks look at index.html unless `page` names another page of a project; a
 * `file` check asks that a file exists and isn't empty.
 */
export type Check = (
  | { kind: "file"; label: string; path: FilePath }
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
      /** Asks about the page where a condition holds, such as `@media (max-width: 600px)`. */
      at?: string;
    }
  /**
   * The stylesheet as written must match this regular expression (case does not matter, spaces
   * are squashed): for what a cascade cannot be asked, such as `@keyframes` or `:has()`.
   */
  | { kind: "sheet"; label: string; pattern: string }
  | { kind: "call"; label: string; fn: string; args: JsonValue[]; expected: JsonValue }
  /**
   * A page used like a person would, then checked: clicks and typing, then what it shows. For
   * React tasks, where the page is made by code.
   */
  | {
      kind: "scenario";
      label: string;
      steps: ScenarioStep[];
      expect: DomExpect[];
      /** The server the app talks to (answers are held until a `respond` step). */
      api?: ApiMock;
      /** Requests the app must have sent by the end. */
      sent?: SentRequest[];
      /** The page the app starts on, as a path such as `/students/2` (default `/`). */
      at?: string;
    }
  /**
   * PostgreSQL: the student's script runs (after `setup`), then `query` runs (it may be several
   * statements, such as a test that an insert is refused) and its last rows must be `rows`; without
   * a `query`, the rows of the script's last SELECT are checked. Row order
   * only matters when `ordered`.
   */
  | {
      kind: "sql";
      label: string;
      setup?: string;
      query?: string;
      rows: JsonValue[][];
      ordered?: boolean;
    }
  | { kind: "output"; label: string; expected: string[] }
  /** A spreadsheet: the student's formulas on this data (a table from A1) must give these values. */
  | { kind: "cells"; label: string; data: string; expected: Record<string, JsonValue> }
  /** DAX: a report by these columns must show these rows, the total last. */
  | {
      kind: "dax";
      label: string;
      model: DaxModelId;
      by: [string, string][];
      measures: string[];
      expected: JsonValue[][];
    }
  /**
   * A terminal: after the script, what it printed (or what `after` prints), and what files and
   * processes must be like. A fact that's null must be gone.
   */
  | {
      kind: "shell";
      label: string;
      setup: ShellSetup;
      after?: string;
      stdout?: string;
      facts?: Record<string, string | null>;
    }
  /**
   * Python with the data stack: after the student's `main.py` runs, `test` runs in the same
   * namespace with the Witness helpers (`check`, `close`, `shape_of`, `imports`, `printed`,
   * `source`). It passes unless it raises. The same harness runs in the browser and on the server.
   */
  | { kind: "py"; label: string; test: string; /** The answer it wants, to show. */ want?: string }
) & { page?: FilePath };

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
  /**
   * A project: the student makes these folders and files themselves, from an empty editor, and
   * the checks may look at any of them.
   */
  project?: { files: FilePath[] };
  /** The skills a practice problem works on, such as "arrays" or "joins". */
  tags?: string[];
  /** Set when the student chooses the language: its function, and the tests they may see. */
  solve?: { fn: SolveFn; cases: SolveCase[] };
};

/** Server-only: the checks the student never sees, and the reference answer. */
export type TaskPrivate = {
  hiddenChecks: Check[];
  solution: Files;
  /** For the coach: mistakes students commonly make on this task. */
  commonMistakes: string[];
  /** The hidden tests of a problem that may be solved in any language. */
  hiddenCases?: SolveCase[];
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
  | "git"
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
  | "mongodb"
  | DeskCourseId;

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

/** A project holds at most this many files, and this much text in all. */
export const MAX_FILES = 24;
export const MAX_TOTAL_LENGTH = 192 * 1024;

/** Checks files sent by a browser: well-formed paths, text only, none too long, not too many. */
export function readFiles(input: unknown): Files | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const entries = Object.entries(input);
  if (entries.length > MAX_FILES) return null;
  const files: Files = {};
  let total = 0;
  for (const [name, text] of entries) {
    if (!isFilePath(name)) return null;
    if (typeof text !== "string" || text.length > MAX_FILE_LENGTH) return null;
    total += text.length;
    files[name] = text;
  }
  return total > MAX_TOTAL_LENGTH ? null : files;
}
